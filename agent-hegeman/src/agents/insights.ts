/**
 * Recruitment Insights Agent
 *
 * Generates a weekly overview of pipeline health across all active vacancies.
 *
 * What it does:
 * 1. Fetches all published vacancies from Supabase
 * 2. For each vacancy: fetches full pipeline overview from Recruitee
 * 3. Uses Claude Haiku to write a concise pipeline health summary
 * 4. Stores the insights in Supabase (insights table)
 * 5. Creates a recruiter task with a high-level summary
 *
 * Trigger: weekly schedule (configure in Railway cron or Supabase cron).
 * Also callable on-demand via POST /agents/insights.
 *
 * Purpose: quickly see which vacancies are stalling, which have momentum,
 * and where the bottleneck is — without manually clicking through each pipeline.
 */

import { readFile } from "fs/promises";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import { getVacancyPipelineOverview, type PipelineOverview } from "../lib/recruitee.js";
import { haiku, extractJson } from "../lib/claude.js";
import {
  getActiveVacancies,
  upsertInsights,
  createTask,
  logAgentActivity,
  type DbVacancy,
} from "../lib/supabase.js";

// ─── Types ────────────────────────────────────────────────────────────────────

interface VacancyInsight {
  health: "on_track" | "needs_attention" | "stalled" | "strong_pipeline";
  health_reason: string;
  bottleneck: string | null;
  recommended_action: string;
  /** Short 1-line summary for the overall report */
  headline: string;
}

// ─── Skill loader ─────────────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function loadInsightsSkill(): Promise<string> {
  const skillPath = join(__dirname, "../skills/insights.md");
  return readFile(skillPath, "utf-8");
}

// ─── Main entry point ─────────────────────────────────────────────────────────

export async function runInsights(): Promise<void> {
  try {
    console.log("[insights] Start wekelijkse pipeline-analyse");

    // ── 1. Fetch active vacancies from Supabase ──────────────────────────────
    const vacancies = await getActiveVacancies();

    if (vacancies.length === 0) {
      console.log("[insights] Geen actieve vacatures");
      return;
    }

    const systemPrompt = await loadInsightsSkill();
    const results: { vacancy: DbVacancy; insight: VacancyInsight; overview: PipelineOverview }[] = [];

    // ── 2. Analyse each vacancy ──────────────────────────────────────────────
    for (const vacancy of vacancies) {
      try {
        const overview = await getVacancyPipelineOverview(vacancy.recruitee_id);
        const userMessage = buildInsightsMessage(overview);
        const response = await haiku(systemPrompt, userMessage, 512);
        const insight = extractJson<VacancyInsight>(response);

        if (!insight) {
          console.warn(`[insights] Geen geldige JSON voor vacature ${vacancy.title}`);
          continue;
        }

        // Store per-vacancy insights in Supabase
        await upsertInsights({
          vacancy_id: vacancy.id,
          vacancy_recruitee_id: vacancy.recruitee_id,
          health: insight.health,
          health_reason: insight.health_reason,
          bottleneck: insight.bottleneck,
          recommended_action: insight.recommended_action,
          headline: insight.headline,
          pipeline_data: {
            stageBreakdown: overview.stageBreakdown,
            totalActive: overview.totalActive,
            totalDisqualified: overview.totalDisqualified,
          },
          generated_at: new Date().toISOString(),
        });

        results.push({ vacancy, insight, overview });
      } catch (err) {
        console.warn(`[insights] Fout bij ${vacancy.title}:`, err instanceof Error ? err.message : err);
      }
    }

    if (results.length === 0) {
      console.log("[insights] Geen vacatures succesvol geanalyseerd");
      return;
    }

    // ── 3. Build summary task ────────────────────────────────────────────────
    const needsAttention = results.filter(
      (r) => r.insight.health === "needs_attention" || r.insight.health === "stalled"
    );
    const strong = results.filter((r) => r.insight.health === "strong_pipeline");

    const taskLines: string[] = [
      `Wekelijkse pipeline-analyse: ${results.length} vacatures geanalyseerd.`,
      "",
    ];

    if (needsAttention.length > 0) {
      taskLines.push(`⚠️ Aandacht vereist (${needsAttention.length}):`);
      for (const r of needsAttention) {
        taskLines.push(`• ${r.vacancy.title}: ${r.insight.headline}`);
      }
      taskLines.push("");
    }

    if (strong.length > 0) {
      taskLines.push(`✅ Sterke pipeline (${strong.length}):`);
      for (const r of strong) {
        taskLines.push(`• ${r.vacancy.title}: ${r.insight.headline}`);
      }
    }

    const onTrack = results.filter((r) => r.insight.health === "on_track");
    if (onTrack.length > 0) {
      taskLines.push("");
      taskLines.push(`🟡 Op schema (${onTrack.length}): ${onTrack.map((r) => r.vacancy.title).join(", ")}`);
    }

    await createTask({
      title: `📊 Pipeline inzichten — ${new Date().toLocaleDateString("nl-NL")}`,
      description: taskLines.join("\n"),
      priority: needsAttention.length > 0 ? "high" : "medium",
      vacancy_id: null,
      candidate_id: null,
      due_date: null,
      completed: false,
    });

    // ── 4. Log activity ──────────────────────────────────────────────────────
    await logAgentActivity({
      agent_name: "insights",
      trigger_event: "weekly_schedule",
      entity_id: null,
      action_taken: `Pipeline-analyse voltooid: ${results.length} vacatures, ${needsAttention.length} aandachtspunten`,
      output_preview: taskLines.join("\n").slice(0, 500),
      requires_review: needsAttention.length > 0,
      reviewed: false,
    });

    console.log(
      `[insights] ✓ ${results.length} vacatures geanalyseerd, ${needsAttention.length} aandachtspunten`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[insights] ✗ Fout:", message);

    try {
      await logAgentActivity({
        agent_name: "insights",
        trigger_event: "weekly_schedule",
        entity_id: null,
        action_taken: "Insights MISLUKT",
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

function buildInsightsMessage(overview: PipelineOverview): string {
  const stageLines = Object.entries(overview.stageBreakdown)
    .sort(([, a], [, b]) => b - a)
    .map(([stage, count]) => `  - ${stage}: ${count}`)
    .join("\n");

  return [
    `**Vacature:** ${overview.vacancy.title}`,
    `**Locatie:** ${overview.vacancy.location ?? "Niet opgegeven"}`,
    `**Status:** ${overview.vacancy.status}`,
    "",
    `**Pipeline overzicht:**`,
    `- Totaal actief: ${overview.totalActive}`,
    `- Totaal afgewezen: ${overview.totalDisqualified}`,
    "",
    `**Verdeling per fase:**`,
    stageLines || "  Geen kandidaten",
    "",
    "Analyseer de pipelinegezondheid en geef de JSON terug.",
  ].join("\n");
}
