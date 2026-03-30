/**
 * Communication Agent
 *
 * Drafts and (in one specific case) auto-sends emails for the recruiter.
 *
 * Auto-send policy:
 *   - `acknowledgment`: ALWAYS auto-send within ~5 min of application. Uses Haiku.
 *   - ALL other types: save as draft in communications_log + create recruiter task. NEVER auto-send.
 *
 * All emails: Dutch, licht professioneel, signed as the recruiter, never mentioning AI.
 */

import { readFile } from "fs/promises";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import { getCandidate, getVacancy, sendEmailToCandidate } from "../lib/recruitee.js";
import { sonnet, haiku } from "../lib/claude.js";
import {
  logCommunication,
  createTask,
  logAgentActivity,
  getCandidateByRecruiteeId,
  getVacancyByRecruiteeId,
  type InsertCommunicationsLog,
} from "../lib/supabase.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export type EmailType =
  | "acknowledgment"
  | "invite_phone_screen"
  | "invite_interview"
  | "rejection_early"
  | "rejection_late"
  | "scheduling_request"
  | "status_update";

export interface CommunicationRequest {
  type: EmailType;
  candidateRecruiteeId: string;
  vacancyRecruiteeId?: string;
  /** Extra context to pass to Claude (e.g. stage name, interview date placeholder) */
  context?: Record<string, string>;
}

// ─── Skill prompt loader ──────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function loadCommunicationSkill(): Promise<string> {
  const skillPath = join(__dirname, "../skills/communication.md");
  return readFile(skillPath, "utf-8");
}

// ─── Main entry point ─────────────────────────────────────────────────────────

/**
 * Generates a communication (email draft or auto-send) for a candidate.
 *
 * @param request  What kind of email, for which candidate, with what extra context
 */
export async function runCommunication(request: CommunicationRequest): Promise<void> {
  const { type, candidateRecruiteeId, vacancyRecruiteeId, context } = request;
  let candidateName = "Onbekende kandidaat";

  try {
    // ── 1. Fetch candidate + vacancy data ────────────────────────────────────
    const candidate = await getCandidate(candidateRecruiteeId);
    candidateName = candidate.name;

    const candidateEmail = candidate.email;
    if (!candidateEmail) {
      throw new Error(
        `Kandidaat ${candidateRecruiteeId} heeft geen e-mailadres — communicatie niet mogelijk.`
      );
    }

    let vacancyTitle = "Onbekende vacature";
    if (vacancyRecruiteeId) {
      try {
        const vacancy = await getVacancy(vacancyRecruiteeId);
        vacancyTitle = vacancy.title;
      } catch {
        // non-fatal
      }
    }

    // ── 2. Build prompt ──────────────────────────────────────────────────────
    const systemPrompt = await loadCommunicationSkill();
    const userMessage = buildCommunicationUserMessage(
      type,
      candidate.name,
      candidateEmail,
      vacancyTitle,
      context
    );

    // ── 3. Generate draft with appropriate model ─────────────────────────────
    let draft: string;

    if (type === "acknowledgment" || type === "rejection_early" || type === "scheduling_request") {
      draft = await haiku(systemPrompt, userMessage, 1024);
    } else {
      // Sonnet for: invite_phone_screen, invite_interview, rejection_late, status_update
      draft = await sonnet(systemPrompt, userMessage, 1024);
    }

    // ── 4. Parse subject + body from draft ───────────────────────────────────
    const { subject, body } = parseDraft(draft, type, candidateName, vacancyTitle);

    // ── 5. Look up Supabase IDs ───────────────────────────────────────────────
    const dbCandidate = await getCandidateByRecruiteeId(candidateRecruiteeId);
    const dbVacancy = vacancyRecruiteeId
      ? await getVacancyByRecruiteeId(vacancyRecruiteeId)
      : null;

    // ── 6. Handle auto-send vs. draft ────────────────────────────────────────
    //
    // Auto-send policy (revised):
    // - acknowledgment: Recruitee handles natively via auto-confirmation feature.
    //   Configure in Recruitee: Settings → Jobs → Auto-confirmation email.
    //   We still generate an AI draft here as backup for vacancies without auto-conf.
    // - ALL emails: sent via Recruitee email API (logged in candidate profile, not Power Automate).
    //   Only HM emails (not to candidates) still use Power Automate.
    //
    if (type === "acknowledgment") {
      // Send via Recruitee API — logged directly in the candidate's activity feed
      await sendEmailToCandidate(candidateRecruiteeId, subject, body);

      const logRow: InsertCommunicationsLog = {
        candidate_id: dbCandidate?.id ?? null,
        vacancy_id: dbVacancy?.id ?? null,
        direction: "outbound",
        type: "email",
        subject,
        body,
        sent_at: new Date().toISOString(),
        sent_by: "agent",
        auto_sent: true,
      };
      await logCommunication(logRow);

      await logAgentActivity({
        agent_name: "communication",
        trigger_event: "acknowledgment_sent",
        entity_id: candidateRecruiteeId,
        action_taken: `Ontvangstbevestiging verzonden via Recruitee API naar ${candidateEmail}`,
        output_preview: subject,
        requires_review: false,
        reviewed: true,
      });

      console.log(`[communication] ✓ Ontvangstbevestiging verzonden aan ${candidateName}`);
    } else {
      // Save as draft — recruiter reviews and sends manually
      const autoSent = false;
      const logRow: InsertCommunicationsLog = {
        candidate_id: dbCandidate?.id ?? null,
        vacancy_id: dbVacancy?.id ?? null,
        direction: "outbound",
        type: "email",
        subject,
        body,
        sent_at: null,
        sent_by: "agent",
        auto_sent: autoSent,
      };
      await logCommunication(logRow);

      // Create a recruiter task
      const isLateRejection = type === "rejection_late";
      const priority = isLateRejection ? "high" : "medium";

      const taskTitleMap: Record<EmailType, string> = {
        acknowledgment: "Ontvangstbevestiging (auto)",
        invite_phone_screen: `Uitnodiging telefonisch gesprek versturen: ${candidateName}`,
        invite_interview: `Uitnodiging gesprek versturen: ${candidateName}`,
        rejection_early: `Afwijzing versturen: ${candidateName}`,
        rejection_late: `⚠️ PERSOONLIJKE afwijzing versturen: ${candidateName}`,
        scheduling_request: `Beschikbaarheid opvragen: ${candidateName}`,
        status_update: `Statusupdate versturen: ${candidateName}`,
      };

      const taskDescMap: Record<EmailType, string> = {
        acknowledgment: "",
        invite_phone_screen: `Concept klaarstaat in het communicatielogboek. Controleer en verzend.`,
        invite_interview: `Concept klaarstaat. Vul datum/tijd/locatie in en verzend.`,
        rejection_early: `Concept afwijzing klaarstaat. Bekijk en verzend.`,
        rejection_late: `Late afwijzing na uitgebreid sollicitatieproces. Stuur persoonlijk — concept klaarstaat maar aanpassing wordt sterk aanbevolen.`,
        scheduling_request: `Vraag om beschikbaarheid klaarstaat. Bekijk en verzend.`,
        status_update: `Statusupdate concept klaarstaat. Controleer en verzend.`,
      };

      await createTask({
        title: taskTitleMap[type],
        description: `${taskDescMap[type]}\nVacature: ${vacancyTitle}\nAan: ${candidateEmail}`,
        priority,
        vacancy_id: dbVacancy?.id ?? null,
        candidate_id: dbCandidate?.id ?? null,
        due_date: null,
        completed: false,
      });

      await logAgentActivity({
        agent_name: "communication",
        trigger_event: `draft_${type}`,
        entity_id: candidateRecruiteeId,
        action_taken: `Concept ${type} aangemaakt voor ${candidateName} — wacht op recruiter`,
        output_preview: `${subject}\n\n${body.slice(0, 300)}`,
        requires_review: true,
        reviewed: false,
      });

      console.log(`[communication] ✓ Concept ${type} aangemaakt voor ${candidateName}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(
      `[communication] ✗ Fout bij ${type} voor kandidaat ${candidateRecruiteeId}:`,
      message
    );

    try {
      await logAgentActivity({
        agent_name: "communication",
        trigger_event: `error_${type}`,
        entity_id: candidateRecruiteeId,
        action_taken: `Communicatie MISLUKT: ${type} voor ${candidateName}`,
        output_preview: message.slice(0, 500),
        requires_review: true,
        reviewed: false,
      });
    } catch {
      // swallow secondary failure
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildCommunicationUserMessage(
  type: EmailType,
  candidateName: string,
  candidateEmail: string,
  vacancyTitle: string,
  context?: Record<string, string>
): string {
  const recruiterName = process.env["RECRUITER_NAME"] ?? "[Naam recruiter]";
  const recruiterEmail = process.env["RECRUITER_EMAIL"] ?? "[Email recruiter]";

  const typeInstructions: Record<EmailType, string> = {
    acknowledgment: `Schrijf een ontvangstbevestiging (type: acknowledgment). Kort en vriendelijk.`,
    invite_phone_screen: `Schrijf een uitnodiging voor een telefonisch kennismakingsgesprek (type: invite_phone_screen).`,
    invite_interview: `Schrijf een uitnodiging voor een sollicitatiegesprek (type: invite_interview).`,
    rejection_early: `Schrijf een vroeg-stadium afwijzing (type: rejection_early). Warm en respectvol.`,
    rejection_late: `Schrijf een persoonlijke afwijzing na een uitgebreid process (type: rejection_late). Echt persoonlijk, gebruik de naam van de kandidaat meerdere keren.`,
    scheduling_request: `Schrijf een verzoek om beschikbaarheid op te geven (type: scheduling_request).`,
    status_update: `Schrijf een statusupdate (type: status_update).`,
  };

  const lines: string[] = [
    `## Taak: ${typeInstructions[type]}`,
    "",
    `**Kandidaat:** ${candidateName}`,
    `**E-mail kandidaat:** ${candidateEmail}`,
    `**Vacature:** ${vacancyTitle}`,
    `**Recruiter naam:** ${recruiterName}`,
    `**Recruiter e-mail:** ${recruiterEmail}`,
  ];

  if (context && Object.keys(context).length > 0) {
    lines.push("");
    lines.push("**Extra context:**");
    for (const [key, value] of Object.entries(context)) {
      lines.push(`- ${key}: ${value}`);
    }
  }

  lines.push("");
  lines.push(
    "Geef de e-mail terug in dit formaat:\n\nONDERWERP: [onderwerpregel]\n\n[body van de e-mail]"
  );

  return lines.join("\n");
}

/**
 * Parses Claude's response into subject + body.
 * Expects format: "ONDERWERP: ...\n\n[body]"
 * Falls back gracefully if the format is off.
 */
function parseDraft(
  draft: string,
  type: EmailType,
  _candidateName: string,
  vacancyTitle: string
): { subject: string; body: string } {
  const lines = draft.trim().split("\n");
  let subject = "";
  let bodyStart = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (line.toUpperCase().startsWith("ONDERWERP:")) {
      subject = line.replace(/^ONDERWERP:\s*/i, "").trim();
      bodyStart = i + 1;
      // Skip blank lines after subject
      while (bodyStart < lines.length && lines[bodyStart]?.trim() === "") {
        bodyStart++;
      }
      break;
    }
  }

  const body = lines.slice(bodyStart).join("\n").trim();

  // Fallback subjects if Claude didn't include one
  if (!subject) {
    const fallbacks: Record<EmailType, string> = {
      acknowledgment: `Bevestiging ontvangst sollicitatie – ${vacancyTitle}`,
      invite_phone_screen: `Uitnodiging kennismakingsgesprek – ${vacancyTitle}`,
      invite_interview: `Uitnodiging sollicitatiegesprek – ${vacancyTitle}`,
      rejection_early: `Je sollicitatie bij Hegeman – ${vacancyTitle}`,
      rejection_late: `Je sollicitatie bij Hegeman – ${vacancyTitle}`,
      scheduling_request: `Wanneer ben jij beschikbaar? – ${vacancyTitle}`,
      status_update: `Update over je sollicitatie – ${vacancyTitle}`,
    };
    subject = fallbacks[type];
  }

  return {
    subject,
    body: body || draft.trim(),
  };
}
