/**
 * Orchestrator
 *
 * Central routing layer for all incoming Recruitee webhooks.
 * Receives a parsed webhook event, determines which agent to invoke,
 * and delegates — always logging to agent_activity regardless of outcome.
 *
 * Webhook events handled:
 *   - candidate_created   → intake agent
 *   - move_on_pipeline    → communication agent (if stage triggers an email)
 *   - job_published       → agency agent (brief agencies)
 *   - job_updated         → log to Supabase (informational)
 *   - candidate_deleted   → log to Supabase (informational)
 *
 * This function NEVER throws. All errors are caught and logged.
 */

import { runIntake } from "./intake.js";
import { runCommunication } from "./communication.js";
import { briefAgenciesOnVacancy } from "./agency.js";
import { runRediscovery } from "./rediscovery.js";
import { logAgentActivity, upsertVacancy } from "../lib/supabase.js";
import { getVacancy } from "../lib/recruitee.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RecruiteeWebhookPayload {
  event: string;
  data: Record<string, unknown>;
  created_at?: string;
  company_id?: string | number;
}

// Stage names that automatically trigger a communication draft
// when a candidate moves into them.
// Adjust these to match the exact stage names in Recruitee pipelines.
const AUTO_COMMUNICATION_STAGES: Record<string, "invite_phone_screen" | "invite_interview" | "scheduling_request"> = {
  "Telefonisch gesprek": "invite_phone_screen",
  "Telefoon": "invite_phone_screen",
  "Phone Screen": "invite_phone_screen",
  "Eerste gesprek": "invite_interview",
  "Interview": "invite_interview",
  "Tweede gesprek": "invite_interview",
  "Gesprek": "invite_interview",
  "Beschikbaarheid peilen": "scheduling_request",
};

// ─── Main orchestrator ────────────────────────────────────────────────────────

/**
 * Routes a Recruitee webhook event to the appropriate agent.
 * Called from server.ts after the webhook signature has been verified.
 *
 * @param payload  The parsed JSON body of the incoming Recruitee webhook
 */
export async function handleWebhookEvent(payload: RecruiteeWebhookPayload): Promise<void> {
  const { event, data } = payload;

  console.log(`[orchestrator] Webhook ontvangen: ${event}`);

  try {
    switch (event) {
      case "candidate_created":
        await handleCandidateCreated(data);
        break;

      // Recruitee sends "candidate_moved", not "move_on_pipeline"
      // event_subtype: "stage_changed" | "disqualified" | "requalified"
      case "candidate_moved":
      case "move_on_pipeline": // keep for backwards compatibility
        await handleCandidateMoved(data);
        break;

      // Fired when a candidate is linked to a job or talent pool (e.g. Agency Hub submission)
      case "candidate_assigned":
        await handleCandidateAssigned(data);
        break;

      case "job_published":
        await handleJobPublished(data);
        break;

      case "job_updated":
        await handleJobUpdated(data);
        break;

      case "job_unpublished":
        await handleJobUnpublished(data);
        break;

      case "candidate_deleted":
        await handleCandidateDeleted(data);
        break;

      default:
        console.log(`[orchestrator] Onbekend event type: ${event} — genegeerd`);
        await logAgentActivity({
          agent_name: "orchestrator",
          trigger_event: event,
          entity_id: null,
          action_taken: `Onbekend webhook event genegeerd: ${event}`,
          output_preview: JSON.stringify(data).slice(0, 200),
          requires_review: false,
          reviewed: true,
        });
    }
  } catch (error) {
    // The orchestrator itself should never throw, but just in case
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[orchestrator] ✗ Onverwachte fout bij event ${event}:`, message);

    try {
      await logAgentActivity({
        agent_name: "orchestrator",
        trigger_event: event,
        entity_id: null,
        action_taken: `Orchestrator fout bij event: ${event}`,
        output_preview: message.slice(0, 500),
        requires_review: true,
        reviewed: false,
      });
    } catch {
      // Can't log either — at least we printed to console
    }
  }
}

// ─── Event handlers ───────────────────────────────────────────────────────────

async function handleCandidateCreated(data: Record<string, unknown>): Promise<void> {
  const candidateId = extractStringId(data, ["candidate_id", "id"]);
  const vacancyId = extractStringId(data, ["offer_id", "vacancy_id", "job_id"]);

  if (!candidateId) {
    console.warn("[orchestrator] candidate_created event mist candidate_id — overgeslagen");
    await logAgentActivity({
      agent_name: "orchestrator",
      trigger_event: "candidate_created",
      entity_id: null,
      action_taken: "candidate_id ontbreekt in webhook payload — overgeslagen",
      output_preview: JSON.stringify(data).slice(0, 200),
      requires_review: true,
      reviewed: false,
    });
    return;
  }

  // Dispatch to intake agent (non-blocking in terms of this function's error handling)
  await runIntake(candidateId, vacancyId);

  // Also trigger acknowledgment email
  await runCommunication({
    type: "acknowledgment",
    candidateRecruiteeId: candidateId,
    vacancyRecruiteeId: vacancyId ?? undefined,
  });
}

/**
 * Handles candidate_moved — the real Recruitee event name.
 *
 * Payload structure (nested under data):
 *   data.candidate.id  — candidate ID
 *   data.offer.id      — vacancy ID
 *   data.to_stage.name — new stage name
 *   data.to_stage.id   — new stage ID
 *   data.event_subtype — "stage_changed" | "disqualified" | "requalified"
 *
 * NOTE: Recruitee wraps everything in a "payload" key in the webhook body.
 * server.ts should pass body.payload as `data` to this function.
 */
async function handleCandidateMoved(data: Record<string, unknown>): Promise<void> {
  // Support both flat (legacy) and nested (Recruitee actual) payload shapes
  const candidateObj = (data["candidate"] as Record<string, unknown> | undefined);
  const offerObj = (data["offer"] as Record<string, unknown> | undefined);
  const toStageObj = (data["to_stage"] as Record<string, unknown> | undefined);

  const candidateId =
    extractStringId(candidateObj ?? {}, ["id"]) ??
    extractStringId(data, ["candidate_id", "id"]);

  const vacancyId =
    extractStringId(offerObj ?? {}, ["id"]) ??
    extractStringId(data, ["offer_id", "vacancy_id", "job_id"]);

  const stageName =
    (typeof toStageObj?.["name"] === "string" ? toStageObj["name"] : null) ??
    (typeof data["stage_name"] === "string" ? data["stage_name"] : null);

  const stageId =
    extractStringId(toStageObj ?? {}, ["id"]) ??
    extractStringId(data, ["stage_id", "pipeline_stage_id"]);

  const subtype = typeof data["event_subtype"] === "string" ? data["event_subtype"] : null;

  if (!candidateId) {
    console.warn("[orchestrator] candidate_moved event mist candidate_id — overgeslagen");
    return;
  }

  // Recruitee native handles: acknowledgments, basic disqualification emails via templates.
  // We only draft AI-personalised communications that Recruitee templates can't provide.
  if (stageName && AUTO_COMMUNICATION_STAGES[stageName]) {
    const emailType = AUTO_COMMUNICATION_STAGES[stageName]!;
    console.log(`[orchestrator] ${candidateId} → "${stageName}" → draft ${emailType}`);

    await runCommunication({
      type: emailType,
      candidateRecruiteeId: candidateId,
      vacancyRecruiteeId: vacancyId ?? undefined,
      context: {
        "Nieuwe fase": stageName,
        "Fase ID": stageId ?? "onbekend",
        ...(subtype ? { "Subtype": subtype } : {}),
      },
    });
  } else {
    await logAgentActivity({
      agent_name: "orchestrator",
      trigger_event: "candidate_moved",
      entity_id: candidateId,
      action_taken: `Fase "${stageName ?? "onbekend"}"${subtype ? ` (${subtype})` : ""} — geen AI-communicatie vereist`,
      output_preview: null,
      requires_review: false,
      reviewed: true,
    });
  }
}

/**
 * Handles candidate_assigned — fired when Agency Hub (or recruiter) links a candidate to a job.
 * Runs the intake agent so agency submissions are also scored.
 */
async function handleCandidateAssigned(data: Record<string, unknown>): Promise<void> {
  const candidateObj = data["candidate"] as Record<string, unknown> | undefined;
  const offerObj = data["offer"] as Record<string, unknown> | undefined;

  const candidateId =
    extractStringId(candidateObj ?? {}, ["id"]) ??
    extractStringId(data, ["candidate_id", "id"]);

  const vacancyId =
    extractStringId(offerObj ?? {}, ["id"]) ??
    extractStringId(data, ["offer_id", "vacancy_id", "job_id"]);

  if (!candidateId) {
    console.warn("[orchestrator] candidate_assigned mist candidate_id — overgeslagen");
    return;
  }

  console.log(`[orchestrator] Agency Hub kandidaat ${candidateId} assigned → intake`);
  await runIntake(candidateId, vacancyId);
}

async function handleJobPublished(data: Record<string, unknown>): Promise<void> {
  const offerObj = data["offer"] as Record<string, unknown> | undefined;
  const vacancyId =
    extractStringId(offerObj ?? {}, ["id"]) ??
    extractStringId(data, ["offer_id", "id", "job_id"]);

  if (!vacancyId) {
    console.warn("[orchestrator] job_published event mist offer_id — overgeslagen");
    return;
  }

  // Sync vacancy to Supabase
  await syncVacancyToSupabase(vacancyId, "published");

  // Run agents in parallel — each is independent
  await Promise.allSettled([
    briefAgenciesOnVacancy(vacancyId),
    runRediscovery(vacancyId),
  ]);
}

async function handleJobUpdated(data: Record<string, unknown>): Promise<void> {
  const vacancyId = extractStringId(data, ["offer_id", "id", "job_id"]);

  if (!vacancyId) return;

  await syncVacancyToSupabase(vacancyId, null);

  await logAgentActivity({
    agent_name: "orchestrator",
    trigger_event: "job_updated",
    entity_id: vacancyId,
    action_taken: "Vacature bijgewerkt in Supabase",
    output_preview: null,
    requires_review: false,
    reviewed: true,
  });
}

async function handleJobUnpublished(data: Record<string, unknown>): Promise<void> {
  const vacancyId = extractStringId(data, ["offer_id", "id", "job_id"]);

  if (!vacancyId) return;

  await syncVacancyToSupabase(vacancyId, "unpublished");

  await logAgentActivity({
    agent_name: "orchestrator",
    trigger_event: "job_unpublished",
    entity_id: vacancyId,
    action_taken: "Vacature offline gezet — Supabase bijgewerkt",
    output_preview: null,
    requires_review: false,
    reviewed: true,
  });
}

async function handleCandidateDeleted(data: Record<string, unknown>): Promise<void> {
  const candidateId = extractStringId(data, ["candidate_id", "id"]);

  await logAgentActivity({
    agent_name: "orchestrator",
    trigger_event: "candidate_deleted",
    entity_id: candidateId,
    action_taken: `Kandidaat verwijderd in Recruitee${candidateId ? ` (ID: ${candidateId})` : ""}`,
    output_preview: JSON.stringify(data).slice(0, 200),
    requires_review: false,
    reviewed: true,
  });

  console.log(`[orchestrator] Kandidaat verwijderd: ${candidateId ?? "onbekend"}`);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function extractStringId(
  data: Record<string, unknown>,
  keys: string[]
): string | null {
  for (const key of keys) {
    const val = data[key];
    if (typeof val === "string" && val.length > 0) return val;
    if (typeof val === "number") return String(val);
  }
  return null;
}

/**
 * Fetches a vacancy from Recruitee and syncs it to Supabase.
 * If the Recruitee API fails, logs the error but doesn't throw.
 */
async function syncVacancyToSupabase(
  vacancyRecruiteeId: string,
  overrideStatus: "published" | "unpublished" | "archived" | null
): Promise<void> {
  try {
    const vacancy = await getVacancy(vacancyRecruiteeId);

    await upsertVacancy({
      recruitee_id: vacancyRecruiteeId,
      title: vacancy.title,
      department: vacancy.department ?? null,
      location: vacancy.location ?? null,
      status: overrideStatus ?? vacancy.status,
      hm_name: null,   // Set manually by recruiter
      hm_email: null,  // Set manually by recruiter
    });
  } catch (err) {
    console.warn(
      `[orchestrator] Kon vacature ${vacancyRecruiteeId} niet synchroniseren:`,
      err instanceof Error ? err.message : String(err)
    );
  }
}
