/**
 * Agency Agent
 *
 * Manages communication with external recruitment agencies.
 *
 * Mode 1 — Brief agencies on a new vacancy (triggered by `job_published` webhook):
 *   - Finds relevant agencies in Supabase
 *   - Agencies using Recruitee portal: creates a task for recruiter to invite via Agency Hub
 *   - Agencies not using portal: drafts a briefing email via Claude Sonnet
 *
 * Mode 2 — Process inbound agency CV via email (triggered by /webhook/email):
 *   - Parses the email and CV attachment
 *   - Checks if agency is known
 *   - Creates or looks up candidate in Recruitee
 *   - Adds a note "Ingediend via bureau: {name}"
 *   - Creates a recruiter task
 *
 * NEVER auto-advances or scores agency candidates differently than direct applicants.
 * NEVER sends briefing emails without recruiter review.
 */

import { readFile } from "fs/promises";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import {
  getVacancy,
  searchCandidates,
  createCandidate,
  addNote,
  uploadAttachment,
} from "../lib/recruitee.js";
import { sonnet } from "../lib/claude.js";
import { type ParsedEmail, type ParsedAttachment, decodeAttachment } from "../lib/mailer.js";
import {
  getActiveAgencies,
  getAgencyByEmail,
  createAgencyAssignment,
  getVacancyByRecruiteeId,
  logCommunication,
  createTask,
  logAgentActivity,
  type DbAgency,
  type InsertCommunicationsLog,
} from "../lib/supabase.js";

// ─── Skill prompt loader ──────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function loadAgencySkill(): Promise<string> {
  const skillPath = join(__dirname, "../skills/agency.md");
  return readFile(skillPath, "utf-8");
}

// ─── Mode 1: Brief agencies on a new vacancy ─────────────────────────────────

/**
 * Called when a vacancy is published in Recruitee.
 * Finds relevant agencies and either:
 *   - Creates a task for the recruiter to invite portal agencies via Recruitee Agency Hub
 *   - Drafts a briefing email for non-portal agencies
 *
 * @param vacancyRecruiteeId  The Recruitee offer ID from the job_published webhook
 */
export async function briefAgenciesOnVacancy(vacancyRecruiteeId: string): Promise<void> {
  try {
    // ── Fetch vacancy details ────────────────────────────────────────────────
    const vacancy = await getVacancy(vacancyRecruiteeId);
    const dbVacancy = await getVacancyByRecruiteeId(vacancyRecruiteeId);

    // ── Find relevant agencies ───────────────────────────────────────────────
    // Match by department if we can, otherwise use all active agencies
    const department = vacancy.department ?? "";
    let agencies = await getActiveAgencies(department);

    if (agencies.length === 0 && department) {
      // Fallback: all active agencies
      agencies = await getActiveAgencies();
    }

    if (agencies.length === 0) {
      console.log(
        `[agency] Geen actieve bureaus gevonden voor vacature ${vacancy.title} — overgeslagen`
      );
      await logAgentActivity({
        agent_name: "agency",
        trigger_event: "job_published",
        entity_id: vacancyRecruiteeId,
        action_taken: `Geen bureaus gevonden voor vacature: ${vacancy.title}`,
        output_preview: null,
        requires_review: false,
        reviewed: true,
      });
      return;
    }

    const systemPrompt = await loadAgencySkill();
    let portalCount = 0;
    let emailDraftCount = 0;

    for (const agency of agencies) {
      try {
        if (agency.uses_recruitee_portal) {
          // ── Portal agency: create task for recruiter to invite manually ──
          await createTask({
            title: `Bureau uitnodigen via Agency Hub: ${agency.name}`,
            description: `Vacature "${vacancy.title}" is gepubliceerd. Nodig ${agency.name} uit via de Recruitee Agency Hub om kandidaten in te dienen.\n\nContactpersoon: ${agency.contact_name ?? "onbekend"}\nE-mail: ${agency.contact_email ?? "onbekend"}\nTelefoon: ${agency.contact_phone ?? "onbekend"}`,
            priority: "medium",
            vacancy_id: dbVacancy?.id ?? null,
            candidate_id: null,
            due_date: null,
            completed: false,
          });

          // Record assignment
          if (dbVacancy) {
            await createAgencyAssignment({
              agency_id: agency.id,
              vacancy_id: dbVacancy.id,
              briefed_at: null, // Not yet actually briefed; recruiter will do it
              candidates_submitted: 0,
              notes: "Wacht op uitnodiging via Recruitee Agency Hub door recruiter",
            });
          }

          portalCount++;
        } else {
          // ── Non-portal agency: draft briefing email ──────────────────────
          const userMessage = buildBriefingUserMessage(vacancy, agency);
          const draft = await sonnet(systemPrompt, userMessage, 1500);
          const { subject, body } = parseBriefingDraft(draft, vacancy.title, agency.name);

          const logRow: InsertCommunicationsLog = {
            candidate_id: null,
            vacancy_id: dbVacancy?.id ?? null,
            direction: "outbound",
            type: "email",
            subject,
            body,
            sent_at: null,
            sent_by: "agent",
            auto_sent: false,
          };
          await logCommunication(logRow);

          await createTask({
            title: `Bureau briefing versturen: ${agency.name}`,
            description: `Concept vacature-briefing klaarstaat voor ${agency.name}.\nVacature: ${vacancy.title}\nVerstuur naar: ${agency.contact_email ?? "e-mail onbekend"}`,
            priority: "medium",
            vacancy_id: dbVacancy?.id ?? null,
            candidate_id: null,
            due_date: null,
            completed: false,
          });

          // Record assignment
          if (dbVacancy) {
            await createAgencyAssignment({
              agency_id: agency.id,
              vacancy_id: dbVacancy.id,
              briefed_at: null,
              candidates_submitted: 0,
              notes: "Briefing concept aangemaakt — wacht op verzending door recruiter",
            });
          }

          emailDraftCount++;
        }
      } catch (agencyErr) {
        const msg = agencyErr instanceof Error ? agencyErr.message : String(agencyErr);
        console.error(`[agency] Fout bij bureau ${agency.name}:`, msg);
      }
    }

    await logAgentActivity({
      agent_name: "agency",
      trigger_event: "job_published",
      entity_id: vacancyRecruiteeId,
      action_taken: `Bureaus verwerkt voor vacature "${vacancy.title}": ${portalCount} portal-taken, ${emailDraftCount} e-mail concepten`,
      output_preview: agencies.map((a) => a.name).join(", "),
      requires_review: portalCount + emailDraftCount > 0,
      reviewed: false,
    });

    console.log(
      `[agency] ✓ Vacature ${vacancy.title}: ${portalCount} portal-taken, ${emailDraftCount} briefing concepten aangemaakt`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[agency] ✗ Fout bij briefen bureaus voor vacature ${vacancyRecruiteeId}:`, message);

    await logAgentActivity({
      agent_name: "agency",
      trigger_event: "job_published",
      entity_id: vacancyRecruiteeId,
      action_taken: "Bureau briefing MISLUKT",
      output_preview: message.slice(0, 500),
      requires_review: true,
      reviewed: false,
    });
  }
}

// ─── Mode 2: Process inbound agency CV via email ──────────────────────────────

/**
 * Processes an inbound CV email from a recruitment agency.
 * Called when Power Automate forwards an incoming email to /webhook/email.
 *
 * @param email  The parsed inbound email from Power Automate
 */
export async function processInboundAgencyCv(email: ParsedEmail): Promise<void> {
  const senderEmail = email.from;
  const subject = email.subject;

  try {
    // ── Check if sender is a known agency ────────────────────────────────────
    const agency = await getAgencyByEmail(senderEmail);
    const agencyName = agency?.name ?? `Onbekend bureau (${senderEmail})`;

    // ── Try to extract candidate name from subject or body ───────────────────
    const candidateName = extractCandidateNameFromEmail(email);
    const vacancyHint = extractVacancyHintFromEmail(email);

    // ── Check if candidate already exists in Recruitee ───────────────────────
    let recruiteeId: string | null = null;
    if (candidateName) {
      try {
        const existing = await searchCandidates(candidateName);
        if (existing.length > 0 && existing[0]) {
          recruiteeId = existing[0].id;
          console.log(
            `[agency] Kandidaat "${candidateName}" gevonden in Recruitee (ID: ${recruiteeId})`
          );
        }
      } catch {
        // Non-fatal — we'll create a new candidate
      }
    }

    // ── Create new candidate in Recruitee if not found ───────────────────────
    if (!recruiteeId && candidateName) {
      const newCandidate = await createCandidate({
        name: candidateName,
        email: extractEmailFromBody(email.body),
        phone: extractPhoneFromBody(email.body),
        source: `bureau:${agencyName}`,
        tags: ["bureau-indiening"],
      });
      recruiteeId = newCandidate.id;
      console.log(
        `[agency] Nieuwe kandidaat aangemaakt in Recruitee: "${candidateName}" (ID: ${recruiteeId})`
      );
    }

    // ── Upload CV attachment if present ───────────────────────────────────────
    const cvAttachments = email.attachments.filter((a) =>
      isCvAttachment(a)
    );

    if (recruiteeId && cvAttachments.length > 0) {
      for (const att of cvAttachments) {
        try {
          const buffer = decodeAttachment(att);
          await uploadAttachment(recruiteeId, att.filename, buffer);
          console.log(`[agency] CV bijlage geüpload: ${att.filename}`);
        } catch (uploadErr) {
          console.warn(`[agency] Upload van bijlage ${att.filename} mislukt:`, uploadErr);
        }
      }
    }

    // ── Add note to candidate in Recruitee ────────────────────────────────────
    if (recruiteeId) {
      const note = buildAgencyNote(agencyName, subject, email, vacancyHint, agency === null);
      await addNote(recruiteeId, note);
    }

    // ── Log communication ─────────────────────────────────────────────────────
    await logCommunication({
      candidate_id: null, // We don't have a Supabase candidate ID yet
      vacancy_id: null,
      direction: "inbound",
      type: "email",
      subject: email.subject,
      body: email.body.slice(0, 2000),
      sent_at: email.receivedAt,
      sent_by: "recruiter", // From external party — attribute as external
      auto_sent: false,
    });

    // ── Create recruiter task ─────────────────────────────────────────────────
    await createTask({
      title: `Bureau CV verwerkt: ${candidateName ?? "Onbekende kandidaat"} van ${agencyName}`,
      description: [
        `Inkomend CV van bureau: ${agencyName}`,
        `Afzender: ${senderEmail}`,
        `Onderwerp e-mail: ${subject}`,
        vacancyHint ? `Mogelijke vacature: ${vacancyHint}` : null,
        recruiteeId ? `Kandidaat aangemaakt in Recruitee (ID: ${recruiteeId})` : "⚠️ Kandidaatnaam niet herkenbaar — handmatig verwerken",
        agency === null ? "⚠️ Bureau NIET herkend in database — check of dit een nieuw bureau is" : null,
        cvAttachments.length > 0
          ? `${cvAttachments.length} CV bijlage(n) geüpload`
          : "⚠️ Geen CV-bijlage gevonden in e-mail",
      ]
        .filter(Boolean)
        .join("\n"),
      priority: "medium",
      vacancy_id: null,
      candidate_id: null,
      due_date: null,
      completed: false,
    });

    await logAgentActivity({
      agent_name: "agency",
      trigger_event: "inbound_agency_email",
      entity_id: recruiteeId,
      action_taken: `Bureau CV verwerkt: ${candidateName ?? "onbekend"} van ${agencyName}`,
      output_preview: `Vacature hint: ${vacancyHint ?? "n.v.t."} | CV bijlagen: ${cvAttachments.length}`,
      requires_review: true,
      reviewed: false,
    });

    console.log(
      `[agency] ✓ Inkomend bureau CV verwerkt van ${agencyName}: kandidaat "${candidateName ?? "onbekend"}"`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[agency] ✗ Fout bij verwerken inkomend bureau CV van ${senderEmail}:`, message);

    // Still create a task so the recruiter can handle it manually
    try {
      await createTask({
        title: `⚠️ Bureau e-mail handmatig verwerken (automatische verwerking mislukt)`,
        description: `E-mail van: ${senderEmail}\nOnderwerp: ${subject}\nFout: ${message}`,
        priority: "high",
        vacancy_id: null,
        candidate_id: null,
        due_date: null,
        completed: false,
      });

      await logAgentActivity({
        agent_name: "agency",
        trigger_event: "inbound_agency_email_error",
        entity_id: null,
        action_taken: `Verwerking bureau CV MISLUKT — handmatige actie vereist`,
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

function buildBriefingUserMessage(
  vacancy: Awaited<ReturnType<typeof getVacancy>>,
  agency: DbAgency
): string {
  const recruiterName = process.env["RECRUITER_NAME"] ?? "[Naam recruiter]";
  const recruiterEmail = process.env["RECRUITER_EMAIL"] ?? "[Email recruiter]";

  const lines: string[] = [
    "## Taak: Schrijf een vacature-briefing voor een recruitmentbureau",
    "",
    `**Bureau naam:** ${agency.name}`,
    `**Contactpersoon:** ${agency.contact_name ?? "Niet opgegeven"}`,
    `**Bureau e-mail:** ${agency.contact_email ?? "Niet opgegeven"}`,
    "",
    "## Vacaturegegevens",
    "",
    `**Functietitel:** ${vacancy.title}`,
    `**Locatie:** ${vacancy.location ?? "Niet opgegeven"}`,
    `**Afdeling:** ${vacancy.department ?? "Niet opgegeven"}`,
    `**Dienstverband:** ${vacancy.employment_type ?? "Niet opgegeven"}`,
    `**Startdatum:** Zo snel mogelijk`,
    `**Referentie:** ${vacancy.id}`,
    "",
  ];

  if (vacancy.description) {
    lines.push("**Functiebeschrijving:**");
    lines.push(vacancy.description.slice(0, 1000));
    lines.push("");
  }

  if (vacancy.requirements) {
    lines.push("**Vereisten:**");
    lines.push(vacancy.requirements.slice(0, 800));
    lines.push("");
  }

  lines.push(`**Recruiter naam:** ${recruiterName}`);
  lines.push(`**Recruiter e-mail:** ${recruiterEmail}`);
  lines.push("");
  lines.push("Schrijf de briefing-e-mail in het gevraagde formaat:");
  lines.push("ONDERWERP: [onderwerpregel]");
  lines.push("");
  lines.push("[body van de briefing]");

  return lines.join("\n");
}

function parseBriefingDraft(
  draft: string,
  vacancyTitle: string,
  _agencyName: string
): { subject: string; body: string } {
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
    subject = `Vacature-briefing: ${vacancyTitle} bij Hegeman`;
  }

  return { subject, body: body || draft.trim() };
}

function buildAgencyNote(
  agencyName: string,
  emailSubject: string,
  email: ParsedEmail,
  vacancyHint: string | null,
  unknownAgency: boolean
): string {
  const lines = [
    `📨 INGEDIEND VIA BUREAU — ${new Date().toLocaleDateString("nl-NL")}`,
    "",
    `Bureau: ${agencyName}`,
    `Afzender: ${email.from}`,
    `E-mail onderwerp: ${emailSubject}`,
  ];

  if (vacancyHint) {
    lines.push(`Ingediend voor: ${vacancyHint}`);
  }

  if (email.attachments.length > 0) {
    lines.push(`Bijlagen: ${email.attachments.map((a) => a.filename).join(", ")}`);
  }

  if (unknownAgency) {
    lines.push("");
    lines.push("⚠️ ATTENTIE: Dit bureau is niet geregistreerd in onze bureaudatabase.");
    lines.push("Controleer of er een overeenkomst is en voeg het bureau toe indien nodig.");
  }

  lines.push("");
  lines.push("─ Automatisch verwerkt door recruitment agent");

  return lines.join("\n");
}

function extractCandidateNameFromEmail(email: ParsedEmail): string | null {
  // Try subject patterns like "CV Jan Jansen", "Kandidaat: Jan Jansen", "CV – Jan Jansen"
  const subjectPatterns = [
    /\bkandidaat[:\s–-]+([A-Z][a-z]+(?:\s+(?:de|van|den|der|te|ter|ten|van\s+de|van\s+den|van\s+der)?\s*[A-Z][a-z]+)+)/i,
    /\bCV[:\s–-]+([A-Z][a-z]+(?:\s+(?:de|van|den|der|te|ter|ten|van\s+de|van\s+den|van\s+der)?\s*[A-Z][a-z]+)+)/i,
    /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\s*[-–]/,
  ];

  for (const pattern of subjectPatterns) {
    const match = email.subject.match(pattern);
    if (match?.[1]) return match[1].trim();
  }

  // Try attachment filename
  for (const att of email.attachments) {
    const nameMatch = att.filename.replace(/\.[^.]+$/, "").replace(/[_-]/g, " ");
    if (nameMatch.match(/^[A-Z][a-z]+\s+[A-Z]/)) {
      return nameMatch.trim();
    }
  }

  return null;
}

function extractVacancyHintFromEmail(email: ParsedEmail): string | null {
  const text = `${email.subject} ${email.body.slice(0, 500)}`;
  const patterns = [
    /voor\s+(?:de\s+)?(?:functie\s+)?(?:van\s+)?([A-Z][a-z]+(?:\s+[A-Za-z]+){0,4})/,
    /vacature[:\s]+([A-Z][a-z]+(?:\s+[A-Za-z]+){0,4})/i,
    /positie[:\s]+([A-Z][a-z]+(?:\s+[A-Za-z]+){0,4})/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1].trim();
  }

  return null;
}

function extractEmailFromBody(body: string): string | undefined {
  const match = body.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
  return match?.[0];
}

function extractPhoneFromBody(body: string): string | undefined {
  const match = body.match(/(?:\+31|0)[1-9][0-9\s\-]{7,11}/);
  return match?.[0]?.replace(/\s/g, "");
}

function isCvAttachment(att: ParsedAttachment): boolean {
  const cvTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];
  const name = att.filename.toLowerCase();

  return (
    cvTypes.includes(att.contentType) ||
    name.includes("cv") ||
    name.includes("curriculum") ||
    name.includes("resume") ||
    name.endsWith(".pdf") ||
    name.endsWith(".doc") ||
    name.endsWith(".docx")
  );
}
