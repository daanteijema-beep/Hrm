/**
 * Power Automate Outlook bridge.
 *
 * Hegeman uses Outlook. Rather than connecting directly via the Graph API,
 * emails are sent through a Power Automate HTTP-trigger flow that holds the
 * Outlook connection. The agent POSTs a JSON payload to POWER_AUTOMATE_EMAIL_WEBHOOK_URL
 * and Power Automate delivers the email.
 *
 * Inbound emails arrive when Power Automate forwards incoming Outlook messages
 * (matching configured rules) to POST /webhook/email on this server.
 */

export interface SendEmailOptions {
  /** Primary recipient email address */
  to: string;
  /** Email subject line */
  subject: string;
  /** HTML body. Plain text is also fine — Power Automate will pass it through. */
  body: string;
  /** Optional CC addresses, comma-separated */
  cc?: string;
  /** Optional Reply-To address (defaults to recruiter's email in Power Automate) */
  replyTo?: string;
}

export interface ParsedEmail {
  from: string;
  fromName: string | null;
  to: string;
  subject: string;
  body: string;
  bodyHtml: string | null;
  receivedAt: string;
  attachments: ParsedAttachment[];
  rawPayload: unknown;
}

export interface ParsedAttachment {
  filename: string;
  contentType: string;
  /** Base64-encoded content */
  contentBase64: string;
}

// ─── Outbound ─────────────────────────────────────────────────────────────────

/**
 * Sends an email via the Power Automate → Outlook bridge.
 *
 * The Power Automate flow must be configured with an HTTP trigger that accepts
 * { to, subject, body, cc, replyTo } and calls the "Send an email (V2)" action.
 *
 * Throws if the Power Automate webhook call fails.
 */
export async function sendEmail(options: SendEmailOptions): Promise<void> {
  const webhookUrl = process.env["POWER_AUTOMATE_EMAIL_WEBHOOK_URL"];
  if (!webhookUrl) {
    throw new Error("Missing required environment variable: POWER_AUTOMATE_EMAIL_WEBHOOK_URL");
  }

  const payload: Record<string, string | undefined> = {
    to: options.to,
    subject: options.subject,
    body: options.body,
    cc: options.cc,
    replyTo: options.replyTo,
  };

  // Remove undefined keys so Power Automate doesn't choke
  for (const key of Object.keys(payload)) {
    if (payload[key] === undefined) delete payload[key];
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  // Optionally attach a shared secret for Power Automate to validate
  const secret = process.env["POWER_AUTOMATE_SECRET"];
  if (secret) {
    headers["X-Agent-Secret"] = secret;
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const text = await response.text();
      if (text) detail = text;
    } catch {
      // ignore
    }
    throw new Error(
      `Power Automate email delivery failed: HTTP ${response.status} — ${detail}`
    );
  }
}

// ─── Inbound ──────────────────────────────────────────────────────────────────

/**
 * Parses an inbound email payload forwarded by Power Automate.
 *
 * Power Automate's "When a new email arrives" → HTTP action typically sends a
 * body shaped like this (field names may vary slightly by connector version):
 *
 * {
 *   "from":        "Jane Doe <jane.doe@bureau.nl>",
 *   "to":          "recruitment@hegeman.nl",
 *   "subject":     "CV Kandidaat: Jan Jansen – Timmerman",
 *   "body":        "Geachte ...",
 *   "bodyHtml":    "<html>...",
 *   "receivedAt":  "2026-03-29T10:00:00Z",
 *   "attachments": [
 *     {
 *       "name":           "Jan_Jansen_CV.pdf",
 *       "contentType":    "application/pdf",
 *       "contentBytes":   "base64..."
 *     }
 *   ]
 * }
 *
 * This function normalises variations in field names and always returns a
 * `ParsedEmail` — falling back to empty strings rather than throwing so the
 * server never crashes on a malformed payload.
 */
export function parseInboundEmail(payload: unknown): ParsedEmail {
  if (!payload || typeof payload !== "object") {
    return emptyEmail(payload);
  }

  const p = payload as Record<string, unknown>;

  // Parse "from" which may be "Name <email>" or just "email"
  const rawFrom = stringField(p, ["from", "From", "sender"]);
  const { email: fromEmail, name: fromName } = parseEmailAddress(rawFrom);

  const attachments: ParsedAttachment[] = [];
  const rawAttachments = p["attachments"] ?? p["Attachments"];
  if (Array.isArray(rawAttachments)) {
    for (const att of rawAttachments) {
      if (!att || typeof att !== "object") continue;
      const a = att as Record<string, unknown>;
      attachments.push({
        filename: stringField(a, ["name", "Name", "filename", "fileName"]) || "attachment",
        contentType:
          stringField(a, ["contentType", "ContentType", "content_type"]) ||
          "application/octet-stream",
        contentBase64:
          stringField(a, ["contentBytes", "ContentBytes", "content", "data"]) || "",
      });
    }
  }

  return {
    from: fromEmail,
    fromName,
    to: stringField(p, ["to", "To", "recipient"]),
    subject: stringField(p, ["subject", "Subject"]),
    body: stringField(p, ["body", "Body", "bodyText", "BodyText", "text"]),
    bodyHtml: stringField(p, ["bodyHtml", "BodyHtml", "bodyHTML", "html"]) || null,
    receivedAt:
      stringField(p, ["receivedAt", "ReceivedAt", "received_at", "dateTimeReceived"]) ||
      new Date().toISOString(),
    attachments,
    rawPayload: payload,
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function emptyEmail(rawPayload: unknown): ParsedEmail {
  return {
    from: "",
    fromName: null,
    to: "",
    subject: "",
    body: "",
    bodyHtml: null,
    receivedAt: new Date().toISOString(),
    attachments: [],
    rawPayload,
  };
}

function stringField(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" && val.length > 0) return val;
  }
  return "";
}

/**
 * Parses "Display Name <email@domain.com>" or just "email@domain.com".
 */
function parseEmailAddress(raw: string): { email: string; name: string | null } {
  if (!raw) return { email: "", name: null };

  const match = raw.match(/^(.*?)\s*<([^>]+)>\s*$/);
  if (match) {
    const name = match[1]?.trim() || null;
    const email = match[2]?.trim() ?? "";
    return { email, name: name || null };
  }

  return { email: raw.trim(), name: null };
}

/**
 * Decodes a base64-encoded attachment to a Node.js Buffer.
 * Useful for passing CV content to the Recruitee attachment upload function.
 */
export function decodeAttachment(att: ParsedAttachment): Buffer {
  return Buffer.from(att.contentBase64, "base64");
}
