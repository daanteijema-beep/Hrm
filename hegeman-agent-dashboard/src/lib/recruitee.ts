/**
 * Recruitee API tool layer
 *
 * Full typed wrapper around the Recruitee REST API.
 * Base URL: https://api.recruitee.com/c/{RECRUITEE_COMPANY_ID}/
 * Auth:     Authorization: Bearer {token}
 * Rate:     1000 req/min
 *
 * Webhook verification uses HMAC-SHA256 with the header X-Recruitee-Signature.
 */

import crypto from "crypto";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Vacancy {
  id: string;
  title: string;
  status: "published" | "unpublished" | "archived";
  department: string | null;
  location: string | null;
  description: string | null;
  requirements: string | null;
  created_at: string;
  updated_at: string;
  remote_work_allowed: boolean;
  salary_min: number | null;
  salary_max: number | null;
  employment_type: string | null;
  pipeline_template_id: string | null;
}

export interface PipelineStage {
  id: string;
  name: string;
  position: number;
  stage_type: "lead" | "applied" | "phone_screen" | "interview" | "offer" | "hired" | "rejected" | string;
  vacancy_id: string;
}

export interface CandidateProfile {
  name: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  cover_letter: string | null;
  source: string | null;
}

export interface Candidate {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  stage_id: string | null;
  stage_name: string | null;
  vacancy_id: string | null;
  vacancy_title: string | null;
  created_at: string;
  updated_at: string;
  disqualified: boolean;
  disqualify_reason: string | null;
  profile: CandidateProfile;
  tags: string[];
  source: string | null;
  linkedin_url: string | null;
  cv_url: string | null;
  photo_url: string | null;
  placement_id: string | null;
}

export interface Note {
  id: string;
  candidate_id: string;
  body: string;
  created_at: string;
  author_id: string | null;
  author_name: string | null;
}

export interface Attachment {
  id: string;
  candidate_id: string;
  filename: string;
  content_type: string;
  url: string;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
}

export interface Location {
  id: string;
  city: string;
  country: string;
  street: string | null;
  postal_code: string | null;
}

export interface CreateCandidateInput {
  name: string;
  email?: string;
  phone?: string;
  vacancy_id?: string;
  stage_id?: string;
  source?: string;
  linkedin_url?: string;
  cover_letter?: string;
  tags?: string[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

class RecruiteeError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly recruiteeMessage: string
  ) {
    super(message);
    this.name = "RecruiteeError";
  }
}

function getEnv(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required environment variable: ${key}`);
  return val;
}

function baseUrl(): string {
  return `https://api.recruitee.com/c/${getEnv("RECRUITEE_COMPANY_ID")}`;
}

function authHeaders(): Record<string, string> {
  return {
    Authorization: `Bearer ${getEnv("RECRUITEE_API_TOKEN")}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

async function apiRequest<T>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  body?: unknown
): Promise<T> {
  const url = `${baseUrl()}${path}`;
  const options: RequestInit = {
    method,
    headers: authHeaders(),
  };
  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);

  if (!response.ok) {
    let recruiteeMessage = response.statusText;
    try {
      const errorBody = (await response.json()) as { message?: string; error?: string };
      recruiteeMessage = errorBody.message ?? errorBody.error ?? recruiteeMessage;
    } catch {
      // ignore parse failures
    }
    throw new RecruiteeError(
      `Recruitee API error on ${method} ${path}: ${response.status} ${recruiteeMessage}`,
      response.status,
      recruiteeMessage
    );
  }

  // Some endpoints return 204 No Content
  if (response.status === 204) {
    return undefined as unknown as T;
  }

  return response.json() as Promise<T>;
}

// ─── Vacancy operations ───────────────────────────────────────────────────────

/**
 * Returns all vacancies for this company.
 */
export async function getVacancies(): Promise<Vacancy[]> {
  const data = await apiRequest<{ offers: Vacancy[] }>("GET", "/offers");
  return data.offers ?? [];
}

/**
 * Returns a single vacancy by its Recruitee offer ID.
 */
export async function getVacancy(id: string): Promise<Vacancy> {
  const data = await apiRequest<{ offer: Vacancy }>("GET", `/offers/${id}`);
  return data.offer;
}

/**
 * Publishes a vacancy so it becomes visible externally.
 */
export async function publishVacancy(id: string): Promise<void> {
  await apiRequest<void>("PATCH", `/offers/${id}`, { offer: { status: "published" } });
}

/**
 * Unpublishes a vacancy (hides it from candidates without archiving it).
 */
export async function unpublishVacancy(id: string): Promise<void> {
  await apiRequest<void>("PATCH", `/offers/${id}`, { offer: { status: "unpublished" } });
}

// ─── Candidate operations ─────────────────────────────────────────────────────

/**
 * Returns all candidates for a specific vacancy.
 */
export async function getCandidates(vacancyId: string): Promise<Candidate[]> {
  const data = await apiRequest<{ candidates: Candidate[] }>(
    "GET",
    `/offers/${vacancyId}/candidates`
  );
  return data.candidates ?? [];
}

/**
 * Returns full details for a single candidate.
 */
export async function getCandidate(id: string): Promise<Candidate> {
  const data = await apiRequest<{ candidate: Candidate }>("GET", `/candidates/${id}`);
  return data.candidate;
}

/**
 * Creates a new candidate in Recruitee, optionally linked to a vacancy.
 */
export async function createCandidate(data: CreateCandidateInput): Promise<Candidate> {
  const payload: Record<string, unknown> = {
    candidate: {
      name: data.name,
      emails: data.email ? [{ value: data.email }] : [],
      phones: data.phone ? [{ value: data.phone }] : [],
      source: data.source ?? "agent",
      tags: data.tags ?? [],
    },
  };

  if (data.vacancy_id) {
    payload["offer_id"] = data.vacancy_id;
  }
  if (data.stage_id) {
    payload["stage_id"] = data.stage_id;
  }

  const result = await apiRequest<{ candidate: Candidate }>("POST", "/candidates", payload);
  return result.candidate;
}

/**
 * Moves a candidate to a different pipeline stage.
 */
export async function moveCandidate(candidateId: string, stageId: string): Promise<void> {
  await apiRequest<void>("PATCH", `/candidates/${candidateId}`, {
    candidate: { stage_id: stageId },
  });
}

/**
 * Disqualifies (rejects) a candidate. Optionally records a reason.
 * NOTE: Only use this for system-level actions; final reject decisions belong to the recruiter.
 */
export async function disqualifyCandidate(
  candidateId: string,
  reason?: string
): Promise<void> {
  await apiRequest<void>("POST", `/candidates/${candidateId}/disqualify`, {
    reason: reason ?? "",
  });
}

/**
 * Requalifies a previously disqualified candidate (un-rejects them).
 */
export async function requalifyCandidate(candidateId: string): Promise<void> {
  await apiRequest<void>("POST", `/candidates/${candidateId}/requalify`, {});
}

// ─── Communication ────────────────────────────────────────────────────────────

/**
 * Adds an internal note to a candidate profile in Recruitee.
 * Visible to the recruitment team inside the ATS.
 */
export async function addNote(
  candidateId: string,
  note: string,
  authorId?: string
): Promise<void> {
  const payload: Record<string, unknown> = {
    note: { body: note },
  };
  if (authorId) {
    payload["note"] = { ...(payload["note"] as object), author_id: authorId };
  }
  await apiRequest<void>("POST", `/candidates/${candidateId}/notes`, payload);
}

/**
 * Sends an email to a candidate directly through the Recruitee messaging API.
 * The email is logged in the candidate's activity feed.
 */
export async function sendEmailToCandidate(
  candidateId: string,
  subject: string,
  body: string
): Promise<void> {
  await apiRequest<void>("POST", `/candidates/${candidateId}/emails`, {
    email: {
      subject,
      body,
    },
  });
}

// ─── Pipeline ─────────────────────────────────────────────────────────────────

/**
 * Returns all pipeline stages for a given vacancy (in order).
 */
export async function getStages(vacancyId: string): Promise<PipelineStage[]> {
  const data = await apiRequest<{ stages: PipelineStage[] }>(
    "GET",
    `/offers/${vacancyId}/pipeline_stages`
  );
  return data.stages ?? [];
}

// ─── Attachments ──────────────────────────────────────────────────────────────

/**
 * Uploads a file attachment to a candidate profile.
 * Uses multipart/form-data so we bypass the normal JSON helper.
 */
export async function uploadAttachment(
  candidateId: string,
  filename: string,
  content: Buffer
): Promise<void> {
  const url = `${baseUrl()}/candidates/${candidateId}/attachments`;

  const formData = new FormData();
  const blob = new Blob([content as unknown as BlobPart]);
  formData.append("file", blob, filename);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getEnv("RECRUITEE_API_TOKEN")}`,
      // Do NOT set Content-Type — let fetch set the multipart boundary
    },
    body: formData,
  });

  if (!response.ok) {
    let recruiteeMessage = response.statusText;
    try {
      const errorBody = (await response.json()) as { message?: string };
      recruiteeMessage = errorBody.message ?? recruiteeMessage;
    } catch {
      // ignore
    }
    throw new RecruiteeError(
      `Recruitee upload error for candidate ${candidateId}: ${response.status} ${recruiteeMessage}`,
      response.status,
      recruiteeMessage
    );
  }
}

// ─── Search ───────────────────────────────────────────────────────────────────

/**
 * Searches candidates by query string (name, email, or keyword).
 */
export async function searchCandidates(query: string): Promise<Candidate[]> {
  const encoded = encodeURIComponent(query);
  const data = await apiRequest<{ candidates: Candidate[] }>(
    "GET",
    `/candidates?query=${encoded}`
  );
  return data.candidates ?? [];
}

/**
 * Returns all candidates created after a given date.
 * Used by the intake agent for batch processing or catch-up.
 */
export async function getNewCandidates(since: Date): Promise<Candidate[]> {
  const iso = since.toISOString();
  const encoded = encodeURIComponent(iso);
  const data = await apiRequest<{ candidates: Candidate[] }>(
    "GET",
    `/candidates?created_after=${encoded}`
  );
  return data.candidates ?? [];
}

// ─── Departments & Locations ──────────────────────────────────────────────────

/**
 * Returns all departments configured in Recruitee.
 */
export async function getDepartments(): Promise<Department[]> {
  const data = await apiRequest<{ departments: Department[] }>("GET", "/departments");
  return data.departments ?? [];
}

/**
 * Returns all office locations configured in Recruitee.
 */
export async function getLocations(): Promise<Location[]> {
  const data = await apiRequest<{ locations: Location[] }>("GET", "/locations");
  return data.locations ?? [];
}

// ─── Tags ─────────────────────────────────────────────────────────────────────

/**
 * Adds one or more tags to a candidate.
 */
export async function addTags(candidateId: string, tags: string[]): Promise<void> {
  await apiRequest<void>("POST", `/candidates/${candidateId}/tags`, { tags });
}

// ─── Notes ────────────────────────────────────────────────────────────────────

/**
 * Returns all notes on a candidate profile.
 */
export async function getCandidateNotes(candidateId: string): Promise<Note[]> {
  const data = await apiRequest<{ notes: Note[] }>("GET", `/candidates/${candidateId}/notes`);
  return data.notes ?? [];
}

// ─── Disqualify reasons ───────────────────────────────────────────────────────

export interface DisqualifyReason {
  id: string;
  name: string;
  position: number;
}

/**
 * Returns all configured disqualification reasons for this company.
 */
export async function getDisqualifyReasons(): Promise<DisqualifyReason[]> {
  const data = await apiRequest<{ disqualify_reasons: DisqualifyReason[] }>(
    "GET",
    "/disqualify_reasons"
  );
  return data.disqualify_reasons ?? [];
}

// ─── Advanced search ──────────────────────────────────────────────────────────

export interface CandidateSearchParams {
  limit?: number;
  page?: number;
  /** Serialized JSON array of filter objects */
  filters?: {
    field: string;
    operator: string;
    value: string | string[];
  }[];
  sort_by?:
    | "created_at_asc"
    | "created_at_desc"
    | "candidate_name_asc"
    | "candidate_name_desc"
    | "candidate_rating_asc"
    | "candidate_rating_desc";
}

export interface CandidateSearchResult {
  hits: Candidate[];
  total: number;
}

/**
 * Optimised candidate search endpoint — faster than GET /candidates for large volumes.
 * Supports pagination, filtering, and sorting.
 */
export async function searchCandidatesAdvanced(
  params: CandidateSearchParams = {}
): Promise<CandidateSearchResult> {
  const { limit = 60, page = 1, filters, sort_by = "created_at_desc" } = params;

  let path = `/search/new/candidates?limit=${limit}&page=${page}&sort_by=${sort_by}`;
  if (filters && filters.length > 0) {
    path += `&filters_json=${encodeURIComponent(JSON.stringify(filters))}`;
  }

  const data = await apiRequest<CandidateSearchResult>("GET", path);
  return { hits: data.hits ?? [], total: data.total ?? 0 };
}

// ─── Custom fields ────────────────────────────────────────────────────────────

/**
 * Sets a custom field value on a candidate.
 * The field_id must match a configured custom field in Recruitee.
 */
export async function setCustomField(
  candidateId: string,
  fieldId: string,
  value: unknown
): Promise<void> {
  await apiRequest<void>("POST", `/custom_fields/candidates/${candidateId}/fields`, {
    field: { id: fieldId, values: [{ value }] },
  });
}

// ─── Campaign analytics ───────────────────────────────────────────────────────

export interface CampaignAnalytics {
  utm_campaign: string;
  active: number;
  disqualified: number;
  unique_visits: number;
  total_visits: number;
}

/**
 * Returns analytics for a list of UTM campaign IDs.
 * Used by the insights agent to track channel performance.
 */
export async function getCampaignAnalytics(
  campaignIds: string[]
): Promise<CampaignAnalytics[]> {
  const data = await apiRequest<{ campaigns: CampaignAnalytics[] }>("POST", "/analytics", {
    utm_campaigns: campaignIds,
  });
  return data.campaigns ?? [];
}

// ─── Pipeline overview ────────────────────────────────────────────────────────

export interface PipelineOverview {
  vacancy: Vacancy;
  stages: PipelineStage[];
  candidates: Candidate[];
  /** Count per stage name */
  stageBreakdown: Record<string, number>;
  totalActive: number;
  totalDisqualified: number;
}

/**
 * Builds a full pipeline overview for a vacancy — useful for HM updates and insights.
 * Single function to avoid multiple round-trips in agents.
 */
export async function getVacancyPipelineOverview(vacancyId: string): Promise<PipelineOverview> {
  const [vacancy, stages, candidates] = await Promise.all([
    getVacancy(vacancyId),
    getStages(vacancyId),
    getCandidates(vacancyId),
  ]);

  const active = candidates.filter((c) => !c.disqualified);
  const disqualified = candidates.filter((c) => c.disqualified);

  const stageBreakdown: Record<string, number> = {};
  for (const c of active) {
    const name = c.stage_name ?? "Onbekend";
    stageBreakdown[name] = (stageBreakdown[name] ?? 0) + 1;
  }

  return {
    vacancy,
    stages,
    candidates,
    stageBreakdown,
    totalActive: active.length,
    totalDisqualified: disqualified.length,
  };
}

// ─── Webhook verification ─────────────────────────────────────────────────────

/**
 * Verifies the HMAC-SHA256 signature on an incoming Recruitee webhook.
 *
 * Recruitee signs each webhook payload with the shared secret you configure
 * in Settings → Webhooks, and sends it as the X-Recruitee-Signature header.
 *
 * @param body      The raw request body string (NOT parsed JSON)
 * @param signature The value of the X-Recruitee-Signature header
 * @returns         true if the signature matches, false otherwise
 */
export function verifyWebhookSignature(body: string, signature: string): boolean {
  const secret = process.env["RECRUITEE_WEBHOOK_SECRET"];
  if (!secret) {
    console.error("RECRUITEE_WEBHOOK_SECRET is not set — cannot verify webhook signature");
    return false;
  }
  const expected = crypto
    .createHmac("sha256", secret)
    .update(body, "utf8")
    .digest("hex");

  // Constant-time comparison to prevent timing attacks
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(signature.replace(/^sha256=/, ""), "hex")
    );
  } catch {
    return false;
  }
}
