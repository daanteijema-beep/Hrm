/**
 * Talent Rediscovery Agent
 *
 * Triggered when a new vacancy is published (job_published webhook).
 *
 * Problem it solves:
 *   Direct inflow at Hegeman is low (~5-10 per vacancy). But there is a growing
 *   database of past candidates — people who applied for previous roles, were
 *   scored, but not hired. For hard-to-fill roles like werkvoorbereiders, these
 *   past candidates are a valuable and often overlooked talent pool.
 *
 * What it does:
 * 1. Loads all past candidates from Supabase (score ≥ 5, not yet contacted for this vacancy)
 * 2. Loads the new vacancy description from Recruitee
 * 3. Uses Claude Sonnet to match candidates against the new vacancy
 * 4. For each candidate scoring ≥ 7: creates an approval with a suggested outreach message
 * 5. Recruiter reviews → approves → contacts candidate directly
 *
 * NEVER contacts candidates automatically. Always requires recruiter approval.
 */

import { readFile } from "fs/promises";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import { getVacancy, type Vacancy } from "../lib/recruitee.js";
import { sonnet, extractJson } from "../lib/claude.js";
import {
  getCandidatesForRediscovery,
  createApproval,
  createTask,
  logAgentActivity,
  type DbCandidate,
} from "../lib/supabase.js";

// ─── Types ────────────────────────────────────────────────────────────────────

interface RediscoveryMatch {
  candidate_recruitee_id: string;
  rediscovery_score: number;
  match_reasoning: string;
  suggested_outreach: string;
  key_overlap: string[];
}

interface RediscoveryResult {
  matches: RediscoveryMatch[];
}

// ─── Skill loader ─────────────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function loadRediscoverySkill(): Promise<string> {
  const skillPath = join(__dirname, "../skills/rediscovery.md");
  return readFile(skillPath, "utf-8");
}

// ─── Main entry point ─────────────────────────────────────────────────────────

/**
 * Runs talent rediscovery for a newly published vacancy.
 *
 * @param vacancyRecruiteeId  The Recruitee offer ID from the webhook
 */
export async function runRediscovery(vacancyRecruiteeId: string): Promise<void> {
  try {
    // ── 1. Fetch vacancy ─────────────────────────────────────────────────────
    const vacancy = await getVacancy(vacancyRecruiteeId);
    console.log(`[rediscovery] Start voor vacature: ${vacancy.title}`);

    // ── 2. Load past candidates from Supabase ────────────────────────────────
    // Only candidates with score ≥ 5, created in the last 2 years
    const pastCandidates = await getCandidatesForRediscovery({
      minScore: 5,
      maxAgeDays: 730,
      excludeVacancyRecruiteeId: vacancyRecruiteeId,
    });

    if (pastCandidates.length === 0) {
      console.log("[rediscovery] Geen geschikte eerdere kandidaten gevonden");
      await logAgentActivity({
        agent_name: "rediscovery",
        trigger_event: "job_published",
        entity_id: vacancyRecruiteeId,
        action_taken: `Geen eerdere kandidaten (score ≥5, <2 jaar oud) voor ${vacancy.title}`,
        output_preview: null,
        requires_review: false,
        reviewed: true,
      });
      return;
    }

    console.log(`[rediscovery] ${pastCandidates.length} eerdere kandidaten geladen`);

    // ── 3. Build prompt and call Claude ─────────────────────────────────────
    const systemPrompt = await loadRediscoverySkill();
    const userMessage = buildRediscoveryMessage(vacancy, pastCandidates);
    const claudeResponse = await sonnet(systemPrompt, userMessage, 2048);
    const result = extractJson<RediscoveryResult>(claudeResponse);

    if (!result || !Array.isArray(result.matches)) {
      throw new Error("Claude gaf geen geldig JSON terug voor rediscovery");
    }

    const strongMatches = result.matches.filter((m) => m.rediscovery_score >= 7);

    console.log(
      `[rediscovery] ${result.matches.length} matches gevonden, ${strongMatches.length} sterk (≥7)`
    );

    if (strongMatches.length === 0) {
      await logAgentActivity({
        agent_name: "rediscovery",
        trigger_event: "job_published",
        entity_id: vacancyRecruiteeId,
        action_taken: `Geen sterke matches (≥7) voor ${vacancy.title} onder ${pastCandidates.length} eerdere kandidaten`,
        output_preview: null,
        requires_review: false,
        reviewed: true,
      });
      return;
    }

    // ── 4. Create approvals for each strong match ────────────────────────────
    for (const match of strongMatches) {
      const candidate = pastCandidates.find(
        (c) => c.recruitee_id === match.candidate_recruitee_id
      );
      if (!candidate) continue;

      await createApproval({
        type: "sourced_candidate",
        title: `Herontdekt: ${candidate.full_name} voor ${vacancy.title}`,
        recipient_name: candidate.full_name,
        recipient_email: candidate.email,
        subject: null,
        body: match.suggested_outreach,
        metadata: {
          rediscovery_score: match.rediscovery_score,
          match_reasoning: match.match_reasoning,
          key_overlap: match.key_overlap,
          original_score: candidate.score,
          original_vacancy_id: candidate.vacancy_id,
          vacancy_recruitee_id: vacancyRecruiteeId,
          vacancy_title: vacancy.title,
        },
        status: "pending",
        created_by_agent: "rediscovery",
        vacancy_id: null,
        candidate_id: candidate.id,
        vacancy_title: vacancy.title,
        candidate_name: candidate.full_name,
      });
    }

    // ── 5. Create recruiter task ─────────────────────────────────────────────
    await createTask({
      title: `🔄 ${strongMatches.length} herontdekte kandidaat(en) voor ${vacancy.title}`,
      description:
        `Rediscovery agent heeft ${strongMatches.length} eerdere kandidaat(en) gevonden die matchen met de nieuwe vacature ${vacancy.title}. ` +
        `Bekijk de goedkeuringen en besluit wie je benadert.`,
      priority: "high",
      vacancy_id: null,
      candidate_id: null,
      due_date: null,
      completed: false,
    });

    // ── 6. Log activity ──────────────────────────────────────────────────────
    await logAgentActivity({
      agent_name: "rediscovery",
      trigger_event: "job_published",
      entity_id: vacancyRecruiteeId,
      action_taken: `${strongMatches.length} sterke matches gevonden voor ${vacancy.title}`,
      output_preview: strongMatches
        .map((m) => `${m.candidate_recruitee_id}: score ${m.rediscovery_score}/10`)
        .join(" | ")
        .slice(0, 500),
      requires_review: true,
      reviewed: false,
    });

    console.log(
      `[rediscovery] ✓ ${strongMatches.length} goedkeuringen aangemaakt voor ${vacancy.title}`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[rediscovery] ✗ Fout:", message);

    try {
      await logAgentActivity({
        agent_name: "rediscovery",
        trigger_event: "job_published",
        entity_id: vacancyRecruiteeId,
        action_taken: `Rediscovery MISLUKT voor vacature ${vacancyRecruiteeId}`,
        output_preview: message.slice(0, 500),
        requires_review: true,
        reviewed: false,
      });
    } catch {
      // swallow
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildRediscoveryMessage(vacancy: Vacancy, candidates: DbCandidate[]): string {
  const lines: string[] = [
    "## Nieuwe vacature",
    "",
    `**Functie:** ${vacancy.title}`,
    `**Afdeling:** ${vacancy.department ?? "Niet opgegeven"}`,
    `**Locatie:** ${vacancy.location ?? "Niet opgegeven"}`,
    `**Dienstverband:** ${vacancy.employment_type ?? "Niet opgegeven"}`,
    "",
  ];

  if (vacancy.description) {
    lines.push("**Omschrijving:**");
    lines.push(vacancy.description.slice(0, 800));
    lines.push("");
  }

  if (vacancy.requirements) {
    lines.push("**Vereisten:**");
    lines.push(vacancy.requirements.slice(0, 600));
    lines.push("");
  }

  lines.push("## Eerdere kandidaten (te matchen)");
  lines.push("");

  for (const c of candidates.slice(0, 40)) {
    // Cap at 40 to stay within token limits
    const enriched = c.enriched_data as Record<string, unknown> | null;
    const skills = Array.isArray(enriched?.key_skills) ? (enriched!.key_skills as string[]).join(", ") : "Niet bekend";
    const fn = typeof enriched?.current_function === "string" ? enriched.current_function : "Onbekend";
    const yoe = typeof enriched?.years_experience === "number" ? `${enriched.years_experience} jaar` : "Onbekend";

    lines.push(`**ID: ${c.recruitee_id}** — ${c.full_name}`);
    lines.push(`  Functie: ${fn} | Ervaring: ${yoe} | Score destijds: ${c.score ?? "?"}/10`);
    lines.push(`  Vaardigheden: ${skills}`);
    if (c.summary) lines.push(`  Samenvatting: ${c.summary.slice(0, 150)}`);
    lines.push("");
  }

  lines.push("Analyseer welke kandidaten het best matchen met de nieuwe vacature en geef de JSON terug.");

  return lines.join("\n");
}
