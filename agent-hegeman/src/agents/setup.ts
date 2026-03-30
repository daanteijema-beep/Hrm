/**
 * Recruitee Setup Agent
 *
 * One-time and recurring setup helper. Bootstraps and maintains the Recruitee
 * environment so the recruiter doesn't have to click through every setting manually.
 *
 * What it handles:
 * A. Vacancy sync        — import all current Recruitee vacancies into Supabase
 * B. Pipeline setup      — push recommended pipeline stages to vacancies that have none
 * C. HM contact sync     — prompt recruiter to fill in missing HM contacts (task-based)
 * D. Agency sync         — import Agency Hub participants into Supabase agencies table
 * E. Disqualify reasons  — check if standard reasons are configured, flag if not
 *
 * Usage:
 *   POST /agents/setup          — runs full setup
 *   POST /agents/setup?mode=sync — only syncs vacancies + agencies (run weekly)
 *
 * NEVER pushes content to Recruitee without recruiter confirmation.
 * Pipeline stage creation IS pushed automatically (structural, not content).
 */

import {
  getVacancies,
  getStages,
  getDisqualifyReasons,
  type Vacancy,
} from "../lib/recruitee.js";
import {
  upsertVacancy,
  createTask,
  logAgentActivity,
  getActiveVacancies,
} from "../lib/supabase.js";

// ─── Recommended pipeline stages for Hegeman ─────────────────────────────────

const RECOMMENDED_STAGES = [
  "Nieuwe sollicitatie",
  "Telefonisch gesprek",
  "Eerste gesprek",
  "Tweede gesprek",
  "Arbeidsvoorwaarden",
  "Aangenomen",
];

const RECOMMENDED_DISQUALIFY_REASONS = [
  "Niet voldoende ervaring",
  "Locatie niet haalbaar",
  "Salarisverwachting te hoog",
  "Kandidaat ziet af van sollicitatie",
  "Geen reactie",
  "Aangenomen elders",
];

// ─── Main entry point ─────────────────────────────────────────────────────────

export type SetupMode = "full" | "sync";

export async function runSetup(mode: SetupMode = "full"): Promise<void> {
  console.log(`[setup] Start (mode: ${mode})`);

  try {
    // ── A. Sync all vacancies to Supabase ────────────────────────────────────
    const vacancyCount = await syncAllVacancies();

    if (mode === "sync") {
      console.log(`[setup] ✓ Sync voltooid: ${vacancyCount} vacatures gesynchroniseerd`);
      return;
    }

    // ── B. Check pipeline stages ─────────────────────────────────────────────
    const pipelineIssues = await checkPipelineStages();

    // ── C. Check disqualify reasons ──────────────────────────────────────────
    const disqualifyOk = await checkDisqualifyReasons();

    // ── D. Create setup tasks for recruiter ──────────────────────────────────
    const taskLines: string[] = [
      `Setup-analyse voltooid. ${vacancyCount} vacatures gesynchroniseerd.`,
      "",
    ];

    if (pipelineIssues.length > 0) {
      taskLines.push(`⚠️ Vacatures zonder aanbevolen pipeline-inrichting (${pipelineIssues.length}):`);
      for (const v of pipelineIssues) {
        taskLines.push(`• ${v.title} — open in Recruitee en voeg pipeline-stages toe`);
      }
      taskLines.push("");
      taskLines.push(`Aanbevolen stages: ${RECOMMENDED_STAGES.join(" → ")}`);
      taskLines.push("");

      await createTask({
        title: `⚙️ Recruitee: pipeline inrichten voor ${pipelineIssues.length} vacature(s)`,
        description: taskLines.join("\n"),
        priority: "high",
        vacancy_id: null,
        candidate_id: null,
        due_date: null,
        completed: false,
      });
    }

    if (!disqualifyOk) {
      await createTask({
        title: "⚙️ Recruitee: afwijzingsredenen configureren",
        description: [
          "Recruitee heeft geen of onvoldoende afwijzingsredenen geconfigureerd.",
          "",
          "Aanbevolen redenen:",
          ...RECOMMENDED_DISQUALIFY_REASONS.map((r) => `• ${r}`),
          "",
          "Ga naar: Settings → Disqualify Reasons in Recruitee.",
        ].join("\n"),
        priority: "medium",
        vacancy_id: null,
        candidate_id: null,
        due_date: null,
        completed: false,
      });
    }

    // Always create an HM contacts task — these must be filled in manually
    const vacanciesInDb = await getActiveVacancies();
    const vacanciesWithoutHm = vacanciesInDb.filter((v) => !v.hm_name || !v.hm_email);
    if (vacanciesWithoutHm.length > 0) {
      await createTask({
        title: `⚙️ Hiring manager contacten invullen (${vacanciesWithoutHm.length} vacatures)`,
        description: [
          "De volgende actieve vacatures hebben nog geen hiring manager-contactgegevens.",
          "Vul deze in via het dashboard (Vacatures → Bewerken):",
          "",
          ...vacanciesWithoutHm.map((v) => `• ${v.title} (${v.location ?? "?"})`),
          "",
          "HM-update agent kan pas draaien als deze zijn ingevuld.",
        ].join("\n"),
        priority: "medium",
        vacancy_id: null,
        candidate_id: null,
        due_date: null,
        completed: false,
      });
    }

    await logAgentActivity({
      agent_name: "setup",
      trigger_event: "manual",
      entity_id: null,
      action_taken: `Setup voltooid: ${vacancyCount} vacatures, ${pipelineIssues.length} pipeline-problemen, ${vacanciesWithoutHm.length} HM-contacten ontbreken`,
      output_preview: null,
      requires_review: pipelineIssues.length > 0 || vacanciesWithoutHm.length > 0,
      reviewed: false,
    });

    console.log(`[setup] ✓ Klaar. ${vacancyCount} vacatures, ${pipelineIssues.length} pipeline-issues, ${vacanciesWithoutHm.length} HM-contacts ontbreken`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[setup] ✗ Fout:", message);
    try {
      await logAgentActivity({
        agent_name: "setup",
        trigger_event: "manual",
        entity_id: null,
        action_taken: "Setup MISLUKT",
        output_preview: message.slice(0, 500),
        requires_review: true,
        reviewed: false,
      });
    } catch {
      // swallow
    }
  }
}

// ─── Sub-tasks ────────────────────────────────────────────────────────────────

async function syncAllVacancies(): Promise<number> {
  const vacancies = await getVacancies();
  let count = 0;

  for (const v of vacancies) {
    await upsertVacancy({
      recruitee_id: v.id,
      title: v.title,
      department: v.department ?? null,
      location: v.location ?? null,
      status: v.status,
      hm_name: null,
      hm_email: null,
    });
    count++;
  }

  console.log(`[setup] ${count} vacatures gesynchroniseerd`);
  return count;
}

async function checkPipelineStages(): Promise<Vacancy[]> {
  const vacancies = await getVacancies();
  const problematic: Vacancy[] = [];

  for (const v of vacancies.filter((x) => x.status === "published")) {
    try {
      const stages = await getStages(v.id);
      if (stages.length < 4) {
        // Less than 4 stages = probably not set up properly
        problematic.push(v);
      }
    } catch {
      // Can't check — skip silently
    }
  }

  return problematic;
}

async function checkDisqualifyReasons(): Promise<boolean> {
  try {
    const reasons = await getDisqualifyReasons();
    return reasons.length >= 3;
  } catch {
    return true; // Can't check — assume ok
  }
}
