/**
 * HM Update Agent
 *
 * Generates weekly pipeline update emails for hiring managers.
 * Can be triggered:
 *   - On a schedule (cron, weekly)
 *   - On demand (via API call from dashboard or recruiter)
 *
 * What it does per vacancy:
 * 1. Fetches all active candidates and their pipeline stages from Recruitee
 * 2. Fetches the hiring manager contact from hm_contacts in Supabase
 * 3. Uses Claude Sonnet to write a concise Dutch update email
 * 4. Saves the draft to communications_log
 * 5. Creates a recruiter task to review and send
 *
 * NEVER auto-sends HM update emails. Always requires recruiter approval.
 */

import { readFile } from "fs/promises";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import { getCandidates } from "../lib/recruitee.js";
import { sonnet } from "../lib/claude.js";
import {
  getActiveVacancies,
  getHmContact,
  getCandidatesForVacancy,
  logCommunication,
  createTask,
  logAgentActivity,
  type DbVacancy,
  type DbCandidate,
  type DbHmContact,
  type InsertCommunicationsLog,
} from "../lib/supabase.js";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PipelineSummary {
  stageName: string;
  count: number;
}

// ─── Skill prompt loader ──────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function loadHmUpdateSkill(): Promise<string> {
  const skillPath = join(__dirname, "../skills/hm-update.md");
  return readFile(skillPath, "utf-8");
}

// ─── Main entry point ─────────────────────────────────────────────────────────

/**
 * Runs the weekly HM update for all active vacancies that have a HM contact configured.
 * Skips vacancies without a hiring manager contact.
 */
/** Alias used by server.ts */
export const runAllHmUpdates = runWeeklyHmUpdates;

export async function runWeeklyHmUpdates(): Promise<void> {
  console.log("[hm-update] Starten wekelijkse HM-updates...");

  let processed = 0;
  let skipped = 0;
  let errors = 0;

  try {
    const vacancies = await getActiveVacancies();
    console.log(`[hm-update] ${vacancies.length} actieve vacatures gevonden`);

    for (const vacancy of vacancies) {
      try {
        const hmContact = await getHmContact(vacancy.id);

        if (!hmContact) {
          console.log(`[hm-update] Geen HM contact voor vacature ${vacancy.title} — overgeslagen`);
          skipped++;
          continue;
        }

        await generateHmUpdateForVacancy(vacancy, hmContact);
        processed++;
      } catch (err) {
        errors++;
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[hm-update] ✗ Fout bij vacature ${vacancy.title}:`, message);

        await logAgentActivity({
          agent_name: "hm-update",
          trigger_event: "weekly_update_error",
          entity_id: vacancy.id,
          action_taken: `HM-update MISLUKT voor vacature: ${vacancy.title}`,
          output_preview: message.slice(0, 500),
          requires_review: true,
          reviewed: false,
        });
      }
    }

    console.log(
      `[hm-update] Klaar: ${processed} updates aangemaakt, ${skipped} overgeslagen, ${errors} fouten`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[hm-update] ✗ Kritieke fout in weekly HM update run:", message);

    await logAgentActivity({
      agent_name: "hm-update",
      trigger_event: "weekly_update_critical_error",
      entity_id: null,
      action_taken: "Wekelijkse HM-update run MISLUKT",
      output_preview: message.slice(0, 500),
      requires_review: true,
      reviewed: false,
    });
  }
}

/**
 * Generates a single HM update for a specific vacancy.
 * Can be called directly for on-demand updates.
 *
 * @param vacancyId  Supabase vacancy UUID
 */
export async function runHmUpdateForVacancy(vacancyId: string): Promise<void> {
  const vacancy = await getActiveVacancies().then((vs) =>
    vs.find((v) => v.id === vacancyId) ?? null
  );

  if (!vacancy) {
    throw new Error(`Vacature ${vacancyId} niet gevonden of niet actief`);
  }

  const hmContact = await getHmContact(vacancyId);
  if (!hmContact) {
    throw new Error(`Geen HM contact geconfigureerd voor vacature ${vacancyId}`);
  }

  await generateHmUpdateForVacancy(vacancy, hmContact);
}

// ─── Core generation ──────────────────────────────────────────────────────────

async function generateHmUpdateForVacancy(
  vacancy: DbVacancy,
  hmContact: DbHmContact
): Promise<void> {
  // ── Fetch pipeline data ──────────────────────────────────────────────────
  const recruiteeId = vacancy.recruitee_id;
  let recruiteeCandidates: Awaited<ReturnType<typeof getCandidates>> = [];

  try {
    recruiteeCandidates = await getCandidates(recruiteeId);
  } catch (err) {
    console.warn(
      `[hm-update] Kon Recruitee kandidaten niet ophalen voor ${vacancy.title}:`,
      err
    );
  }

  // Also fetch enriched candidates from Supabase (with scores)
  const dbCandidates = await getCandidatesForVacancy(vacancy.id);

  // ── Build pipeline summary ───────────────────────────────────────────────
  const pipelineSummary = buildPipelineSummary(recruiteeCandidates);
  const highlights = buildHighlights(dbCandidates);

  // ── Build prompt ─────────────────────────────────────────────────────────
  const systemPrompt = await loadHmUpdateSkill();
  const userMessage = buildHmUpdateUserMessage(
    vacancy,
    hmContact,
    pipelineSummary,
    highlights,
    recruiteeCandidates.length
  );

  // ── Generate email with Sonnet ───────────────────────────────────────────
  const draft = await sonnet(systemPrompt, userMessage, 1500);
  const { subject, body } = parseHmDraft(draft, vacancy.title);

  // ── Save as draft in communications_log ──────────────────────────────────
  const logRow: InsertCommunicationsLog = {
    candidate_id: null,
    vacancy_id: vacancy.id,
    direction: "outbound",
    type: "email",
    subject,
    body,
    sent_at: null,
    sent_by: "agent",
    auto_sent: false,
  };
  await logCommunication(logRow);

  // ── Create recruiter task ────────────────────────────────────────────────
  await createTask({
    title: `HM-update versturen: ${vacancy.title} → ${hmContact.name}`,
    description: `Concept wekelijkse update klaarstaat voor ${hmContact.name} (${hmContact.email}). Bekijk, pas aan indien nodig, en verzend.\n\nVacature: ${vacancy.title}\nKandidaten in pipeline: ${recruiteeCandidates.length}`,
    priority: "medium",
    vacancy_id: vacancy.id,
    candidate_id: null,
    due_date: null,
    completed: false,
  });

  // ── Log activity ─────────────────────────────────────────────────────────
  await logAgentActivity({
    agent_name: "hm-update",
    trigger_event: "weekly_hm_update",
    entity_id: vacancy.id,
    action_taken: `HM-update concept aangemaakt voor ${vacancy.title} → ${hmContact.name}`,
    output_preview: `${subject}\n\n${body.slice(0, 300)}`,
    requires_review: true,
    reviewed: false,
  });

  console.log(
    `[hm-update] ✓ Concept aangemaakt voor ${vacancy.title} → ${hmContact.name} (${hmContact.email})`
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildPipelineSummary(
  candidates: Awaited<ReturnType<typeof getCandidates>>
): PipelineSummary[] {
  const stageMap = new Map<string, number>();

  for (const c of candidates) {
    const stage = c.stage_name ?? "Onbekende fase";
    stageMap.set(stage, (stageMap.get(stage) ?? 0) + 1);
  }

  return Array.from(stageMap.entries()).map(([stageName, count]) => ({ stageName, count }));
}

function buildHighlights(dbCandidates: DbCandidate[]): DbCandidate[] {
  // Return up to 3 candidates with the highest scores
  return dbCandidates
    .filter((c) => c.score !== null && c.score >= 6)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, 3);
}

function buildHmUpdateUserMessage(
  vacancy: DbVacancy,
  hmContact: DbHmContact,
  pipelineSummary: PipelineSummary[],
  highlights: DbCandidate[],
  totalCandidates: number
): string {
  const recruiterName = process.env["RECRUITER_NAME"] ?? "[Naam recruiter]";
  const recruiterEmail = process.env["RECRUITER_EMAIL"] ?? "[Email recruiter]";
  const today = new Date().toLocaleDateString("nl-NL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const lines: string[] = [
    "## Taak: Schrijf de wekelijkse HM-update",
    "",
    `**Datum:** ${today}`,
    `**Vacature:** ${vacancy.title}`,
    `**Locatie:** ${vacancy.location ?? "Niet opgegeven"}`,
    `**HM naam:** ${hmContact.name}`,
    `**HM e-mail:** ${hmContact.email}`,
    `**Recruiter naam:** ${recruiterName}`,
    `**Recruiter e-mail:** ${recruiterEmail}`,
    "",
    `## Pipeline (${totalCandidates} kandidaten totaal)`,
    "",
  ];

  if (pipelineSummary.length === 0) {
    lines.push("Geen actieve kandidaten in de pipeline.");
  } else {
    for (const { stageName, count } of pipelineSummary) {
      lines.push(`- ${stageName}: ${count} kandidaat${count !== 1 ? "en" : ""}`);
    }
  }

  if (highlights.length > 0) {
    lines.push("");
    lines.push("## Uitgelichte kandidaten (hoge scores)");
    lines.push("");
    for (const c of highlights) {
      const initials = toInitials(c.full_name);
      lines.push(`- **${initials}** — Score: ${c.score}/10`);
      if (c.summary) {
        lines.push(`  ${c.summary.split(" | ")[0] ?? ""}`);
      }
    }
  }

  lines.push("");
  lines.push(
    "Schrijf de HM-update e-mail op basis van bovenstaande data. Gebruik het gevraagde formaat met pipeline-tabel, uitgelichte kandidaten en actiepunten."
  );
  lines.push(
    "Geef de e-mail terug in dit formaat:\n\nONDERWERP: [onderwerpregel]\n\n[body van de e-mail]"
  );

  return lines.join("\n");
}

function parseHmDraft(draft: string, vacancyTitle: string): { subject: string; body: string } {
  const lines = draft.trim().split("\n");
  let subject = "";
  let bodyStart = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (line.toUpperCase().startsWith("ONDERWERP:")) {
      subject = line.replace(/^ONDERWERP:\s*/i, "").trim();
      bodyStart = i + 1;
      while (bodyStart < lines.length && lines[bodyStart]?.trim() === "") {
        bodyStart++;
      }
      break;
    }
  }

  const body = lines.slice(bodyStart).join("\n").trim();

  if (!subject) {
    const today = new Date().toLocaleDateString("nl-NL");
    subject = `Wekelijkse update recruitment – ${vacancyTitle} – ${today}`;
  }

  return { subject, body: body || draft.trim() };
}

/**
 * Converts "Jan de Vries" → "J. de V." for privacy in HM emails.
 */
function toInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return "Onbekend";
  if (parts.length === 1) return `${parts[0]![0]}.`;

  const first = `${parts[0]![0]}.`;
  const last = parts[parts.length - 1]!;
  const lastInitial = `${last[0]}.`;

  // Preserve tussenvoegsel (de, van, van de, etc.)
  if (parts.length === 2) {
    return `${first} ${lastInitial}`;
  }

  const middle = parts.slice(1, -1).join(" ");
  return `${first} ${middle} ${lastInitial}`;
}
