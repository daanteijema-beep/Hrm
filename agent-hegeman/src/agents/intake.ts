/**
 * Intake Agent
 *
 * Triggered when a new candidate is created in Recruitee (webhook: candidate_created).
 *
 * What it does:
 * 1. Fetches full candidate + vacancy data from Recruitee
 * 2. Calls Claude Sonnet with the intake skill prompt to score and summarise the candidate
 * 3. Adds a structured note to the candidate in Recruitee (visible to the whole team)
 * 4. Saves the enriched candidate record to Supabase
 * 5. Creates a recruiter task (high priority if score ≥ 7; also if score ≤ 2 for awareness)
 * 6. Logs the activity to agent_activity
 *
 * NEVER auto-rejects or auto-advances candidates.
 * All decisions remain with the recruiter.
 */

import { readFile } from "fs/promises";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import {
  getCandidate,
  getVacancy,
  addNote,
  type Candidate,
  type Vacancy,
} from "../lib/recruitee.js";
import { sonnet, extractJson } from "../lib/claude.js";
import {
  upsertCandidate,
  getVacancyByRecruiteeId,
  createTask,
  logAgentActivity,
  type InsertCandidate,
} from "../lib/supabase.js";

// ─── Types ────────────────────────────────────────────────────────────────────

interface IntakeResult {
  score: number;
  score_reasoning: string;
  summary: [string, string, string];
  key_skills: string[];
  location_ok: boolean | null;
  current_function: string | null;
  years_experience: number | null;
  immediate_action: "none" | "high_priority_review" | "verify_profile" | "possible_duplicate";
  immediate_action_reason: string | null;
}

// ─── Skill prompt loader ──────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function loadIntakeSkill(): Promise<string> {
  const skillPath = join(__dirname, "../skills/intake.md");
  return readFile(skillPath, "utf-8");
}

// ─── Main entry point ─────────────────────────────────────────────────────────

/**
 * Processes a newly created candidate through the intake pipeline.
 *
 * @param candidateRecruiteeId  The Recruitee candidate ID from the webhook payload
 * @param vacancyRecruiteeId    The Recruitee vacancy (offer) ID the candidate applied to
 */
export async function runIntake(
  candidateRecruiteeId: string,
  vacancyRecruiteeId: string | null
): Promise<void> {
  let candidateName = "Onbekende kandidaat";

  try {
    // ── 1. Fetch candidate data ──────────────────────────────────────────────
    const candidate = await getCandidate(candidateRecruiteeId);
    candidateName = candidate.name;

    let vacancy: Vacancy | null = null;
    let vacancyTitle = "Onbekende vacature";

    if (vacancyRecruiteeId) {
      try {
        vacancy = await getVacancy(vacancyRecruiteeId);
        vacancyTitle = vacancy.title;
      } catch (err) {
        console.warn(`[intake] Could not fetch vacancy ${vacancyRecruiteeId}:`, err);
      }
    }

    // ── 2. Build user message for Claude ────────────────────────────────────
    const userMessage = buildIntakeUserMessage(candidate, vacancy);

    // ── 3. Call Claude Sonnet ────────────────────────────────────────────────
    const systemPrompt = await loadIntakeSkill();
    const claudeResponse = await sonnet(systemPrompt, userMessage, 1024);
    const result = extractJson<IntakeResult>(claudeResponse);

    if (!result) {
      throw new Error(
        `Claude did not return valid JSON for candidate ${candidateRecruiteeId}. Response: ${claudeResponse.slice(0, 200)}`
      );
    }

    // ── 4. Add structured note to Recruitee ─────────────────────────────────
    const recruiteeNote = buildRecruiteeNote(result, candidate);
    await addNote(candidateRecruiteeId, recruiteeNote);

    // ── 5. Look up Supabase vacancy ID ───────────────────────────────────────
    let supabaseVacancyId: string | null = null;
    if (vacancyRecruiteeId) {
      const dbVacancy = await getVacancyByRecruiteeId(vacancyRecruiteeId);
      supabaseVacancyId = dbVacancy?.id ?? null;
    }

    // ── 6. Upsert candidate in Supabase ──────────────────────────────────────
    const candidateRow: InsertCandidate = {
      recruitee_id: candidateRecruiteeId,
      vacancy_id: supabaseVacancyId,
      full_name: candidate.name,
      email: candidate.email ?? null,
      phone: candidate.phone ?? null,
      stage: candidate.stage_name ?? null,
      score: result.score,
      summary: result.summary.join(" | "),
      enriched_data: {
        key_skills: result.key_skills,
        location_ok: result.location_ok,
        current_function: result.current_function,
        years_experience: result.years_experience,
        score_reasoning: result.score_reasoning,
        immediate_action: result.immediate_action,
        immediate_action_reason: result.immediate_action_reason,
        intake_completed_at: new Date().toISOString(),
      },
    };

    const dbCandidate = await upsertCandidate(candidateRow);

    // ── 7. Create recruiter task if needed ───────────────────────────────────
    await maybeCreateTask(result, dbCandidate.id, supabaseVacancyId, candidateName, vacancyTitle);

    // ── 8. Log activity ──────────────────────────────────────────────────────
    await logAgentActivity({
      agent_name: "intake",
      trigger_event: "candidate_created",
      entity_id: candidateRecruiteeId,
      action_taken: `Intake voltooid: score ${result.score}/10, actie: ${result.immediate_action}`,
      output_preview: result.summary.join(" | ").slice(0, 500),
      requires_review: result.immediate_action !== "none",
      reviewed: false,
    });

    console.log(
      `[intake] ✓ ${candidateName} (${candidateRecruiteeId}) — score ${result.score}/10, actie: ${result.immediate_action}`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[intake] ✗ Fout bij intake van kandidaat ${candidateRecruiteeId}:`, message);

    // Log error to Supabase so the recruiter sees it
    try {
      await logAgentActivity({
        agent_name: "intake",
        trigger_event: "candidate_created",
        entity_id: candidateRecruiteeId,
        action_taken: `Intake MISLUKT voor ${candidateName}`,
        output_preview: message.slice(0, 500),
        requires_review: true,
        reviewed: false,
      });
    } catch (logError) {
      console.error("[intake] Could not log error to Supabase:", logError);
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildIntakeUserMessage(candidate: Candidate, vacancy: Vacancy | null): string {
  const lines: string[] = [
    "## Nieuwe sollicitant",
    "",
    `**Naam:** ${candidate.name}`,
    `**E-mail:** ${candidate.email ?? "Niet opgegeven"}`,
    `**Telefoon:** ${candidate.phone ?? "Niet opgegeven"}`,
    `**LinkedIn:** ${candidate.linkedin_url ?? "Niet opgegeven"}`,
    `**Bron:** ${candidate.source ?? "Onbekend"}`,
    `**Tags:** ${candidate.tags.length > 0 ? candidate.tags.join(", ") : "Geen"}`,
    "",
  ];

  if (candidate.profile.cover_letter) {
    lines.push("**Motivatiebrief:**");
    lines.push(candidate.profile.cover_letter.slice(0, 1500));
    lines.push("");
  } else {
    lines.push("**Motivatiebrief:** Niet aanwezig");
    lines.push("");
  }

  if (vacancy) {
    lines.push("## Vacature");
    lines.push("");
    lines.push(`**Functietitel:** ${vacancy.title}`);
    lines.push(`**Afdeling:** ${vacancy.department ?? "Niet opgegeven"}`);
    lines.push(`**Locatie:** ${vacancy.location ?? "Niet opgegeven"}`);
    lines.push(`**Dienstverband:** ${vacancy.employment_type ?? "Niet opgegeven"}`);
    if (vacancy.description) {
      lines.push("");
      lines.push("**Functiebeschrijving:**");
      lines.push(vacancy.description.slice(0, 1000));
    }
    if (vacancy.requirements) {
      lines.push("");
      lines.push("**Vereisten:**");
      lines.push(vacancy.requirements.slice(0, 800));
    }
  } else {
    lines.push("## Vacature");
    lines.push("Vacaturegegevens niet beschikbaar.");
  }

  lines.push("");
  lines.push(
    "Beoordeel deze kandidaat en geef de intake JSON terug volgens het gevraagde schema."
  );

  return lines.join("\n");
}

function buildRecruiteeNote(result: IntakeResult, _candidate: Candidate): string {
  const scoreEmoji =
    result.score >= 7 ? "🟢" : result.score >= 5 ? "🟡" : result.score >= 3 ? "🟠" : "🔴";

  const lines: string[] = [
    `🤖 AUTOMATISCHE INTAKE — ${new Date().toLocaleDateString("nl-NL")}`,
    "",
    `${scoreEmoji} Fitsscore: ${result.score}/10`,
    "",
    "📋 Samenvatting:",
    ...result.summary.map((b) => `• ${b}`),
    "",
    `💼 Huidige functie: ${result.current_function ?? "Onbekend"}`,
    `📅 Werkervaring: ${result.years_experience != null ? `${result.years_experience} jaar` : "Onbekend"}`,
    `📍 Locatie OK: ${result.location_ok === true ? "Ja" : result.location_ok === false ? "Nee" : "Onbekend"}`,
    `🔑 Vaardigheden: ${result.key_skills.join(", ") || "Geen gedetecteerd"}`,
    "",
    `📊 Onderbouwing score: ${result.score_reasoning}`,
  ];

  if (result.immediate_action !== "none") {
    lines.push("");
    lines.push(`⚠️ Aandacht vereist: ${result.immediate_action}`);
    if (result.immediate_action_reason) {
      lines.push(`   Reden: ${result.immediate_action_reason}`);
    }
  }

  lines.push("");
  lines.push("─ Dit is een geautomatiseerde intake. Beslissingen liggen bij de recruiter.");

  return lines.join("\n");
}

async function maybeCreateTask(
  result: IntakeResult,
  dbCandidateId: string,
  dbVacancyId: string | null,
  candidateName: string,
  vacancyTitle: string
): Promise<void> {
  if (result.score >= 7) {
    await createTask({
      title: `Sterke kandidaat bekijken: ${candidateName}`,
      description: `Score ${result.score}/10 voor ${vacancyTitle}. ${result.score_reasoning}`,
      priority: "high",
      vacancy_id: dbVacancyId,
      candidate_id: dbCandidateId,
      due_date: null,
      completed: false,
    });
  } else if (result.score <= 2) {
    await createTask({
      title: `Zwakke match controleren: ${candidateName}`,
      description: `Score ${result.score}/10 voor ${vacancyTitle}. Overweeg of afwijzing van toepassing is. ${result.score_reasoning}`,
      priority: "low",
      vacancy_id: dbVacancyId,
      candidate_id: dbCandidateId,
      due_date: null,
      completed: false,
    });
  } else if (result.immediate_action === "verify_profile") {
    await createTask({
      title: `Profiel controleren: ${candidateName}`,
      description: `Intake agent meldt onvolledig of tegenstrijdig profiel. ${result.immediate_action_reason ?? ""}`,
      priority: "medium",
      vacancy_id: dbVacancyId,
      candidate_id: dbCandidateId,
      due_date: null,
      completed: false,
    });
  } else if (result.immediate_action === "possible_duplicate") {
    await createTask({
      title: `Mogelijk duplicaat: ${candidateName}`,
      description: `Intake agent meldt dat deze kandidaat mogelijk al bekend is. Controleer op duplicaten in Recruitee.`,
      priority: "medium",
      vacancy_id: dbVacancyId,
      candidate_id: dbCandidateId,
      due_date: null,
      completed: false,
    });
  }
}
