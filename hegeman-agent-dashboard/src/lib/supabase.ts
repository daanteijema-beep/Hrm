/**
 * Supabase client + typed helpers for all agent-hegeman tables.
 *
 * Uses the service role key so the agent has full read/write access
 * regardless of Row Level Security policies (which gate public access).
 */

import { createClient, SupabaseClient } from "@supabase/supabase-js";

// ─── Database schema types ────────────────────────────────────────────────────

export interface DbVacancy {
  id: string;
  recruitee_id: string;
  title: string;
  department: string | null;
  location: string | null;
  status: "published" | "unpublished" | "archived";
  hm_name: string | null;
  hm_email: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbCandidate {
  id: string;
  recruitee_id: string;
  vacancy_id: string | null;
  full_name: string;
  email: string | null;
  phone: string | null;
  stage: string | null;
  score: number | null;
  summary: string | null;
  enriched_data: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface DbCommunicationsLog {
  id: string;
  candidate_id: string | null;
  vacancy_id: string | null;
  direction: "inbound" | "outbound";
  type: "email" | "note" | "call";
  subject: string | null;
  body: string | null;
  sent_at: string | null;
  sent_by: "agent" | "recruiter";
  auto_sent: boolean;
}

export interface DbAgentActivity {
  id: string;
  agent_name: string;
  trigger_event: string;
  entity_id: string | null;
  action_taken: string;
  output_preview: string | null;
  requires_review: boolean;
  reviewed: boolean;
  created_at: string;
}

export type TaskPriority = "high" | "medium" | "low";

export interface DbTask {
  id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  vacancy_id: string | null;
  candidate_id: string | null;
  due_date: string | null;
  completed: boolean;
  created_at: string;
}

export interface DbAgency {
  id: string;
  name: string;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  uses_recruitee_portal: boolean;
  specializations: string[];
  active: boolean;
}

export interface DbAgencyAssignment {
  id: string;
  agency_id: string;
  vacancy_id: string;
  briefed_at: string | null;
  candidates_submitted: number;
  notes: string | null;
}

export interface DbHmContact {
  id: string;
  vacancy_id: string;
  name: string;
  email: string;
  department: string | null;
  last_updated_at: string;
}

// ─── Insert input types (omit auto-generated fields) ─────────────────────────

export type InsertVacancy = Omit<DbVacancy, "id" | "created_at" | "updated_at">;
export type InsertCandidate = Omit<DbCandidate, "id" | "created_at" | "updated_at">;
export type InsertCommunicationsLog = Omit<DbCommunicationsLog, "id">;
export type InsertAgentActivity = Omit<DbAgentActivity, "id" | "created_at">;
export type InsertTask = Omit<DbTask, "id" | "created_at">;
export type InsertAgency = Omit<DbAgency, "id">;
export type InsertAgencyAssignment = Omit<DbAgencyAssignment, "id">;
export type InsertHmContact = Omit<DbHmContact, "id">;

// ─── Client singleton ─────────────────────────────────────────────────────────

let _client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (_client) return _client;

  const url = process.env["NEXT_PUBLIC_SUPABASE_URL"] ?? process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];

  if (!url) throw new Error("Missing required environment variable: NEXT_PUBLIC_SUPABASE_URL");
  if (!key) throw new Error("Missing required environment variable: SUPABASE_SERVICE_ROLE_KEY");

  _client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return _client;
}

// ─── Generic helper ───────────────────────────────────────────────────────────

async function insert<T extends object>(table: string, row: T): Promise<T> {
  const { data, error } = await getClient()
    .from(table)
    .insert(row)
    .select()
    .single();

  if (error) throw new Error(`Supabase insert error on ${table}: ${error.message}`);
  return data as T;
}

async function upsert<T extends object>(table: string, row: T, onConflict: string): Promise<T> {
  const { data, error } = await getClient()
    .from(table)
    .upsert(row, { onConflict })
    .select()
    .single();

  if (error) throw new Error(`Supabase upsert error on ${table}: ${error.message}`);
  return data as T;
}

// ─── Vacancies ────────────────────────────────────────────────────────────────

/**
 * Upserts a vacancy record. Conflict key: recruitee_id.
 */
export async function upsertVacancy(row: InsertVacancy): Promise<DbVacancy> {
  return upsert<InsertVacancy>("vacancies", row, "recruitee_id") as Promise<DbVacancy>;
}

/**
 * Returns a vacancy by its Recruitee ID.
 */
export async function getVacancyByRecruiteeId(recruiteeId: string): Promise<DbVacancy | null> {
  const { data, error } = await getClient()
    .from("vacancies")
    .select("*")
    .eq("recruitee_id", recruiteeId)
    .maybeSingle();

  if (error) throw new Error(`Supabase error fetching vacancy ${recruiteeId}: ${error.message}`);
  return data as DbVacancy | null;
}

/**
 * Returns all published vacancies.
 */
export async function getActiveVacancies(): Promise<DbVacancy[]> {
  const { data, error } = await getClient()
    .from("vacancies")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Supabase error fetching active vacancies: ${error.message}`);
  return (data ?? []) as DbVacancy[];
}

// ─── Candidates ───────────────────────────────────────────────────────────────

/**
 * Upserts a candidate record. Conflict key: recruitee_id.
 */
export async function upsertCandidate(row: InsertCandidate): Promise<DbCandidate> {
  return upsert<InsertCandidate>("candidates", row, "recruitee_id") as Promise<DbCandidate>;
}

/**
 * Returns a candidate by their Recruitee ID.
 */
export async function getCandidateByRecruiteeId(recruiteeId: string): Promise<DbCandidate | null> {
  const { data, error } = await getClient()
    .from("candidates")
    .select("*")
    .eq("recruitee_id", recruiteeId)
    .maybeSingle();

  if (error) throw new Error(`Supabase error fetching candidate ${recruiteeId}: ${error.message}`);
  return data as DbCandidate | null;
}

/**
 * Returns all candidates for a given vacancy (by Supabase vacancy UUID).
 */
export async function getCandidatesForVacancy(vacancyId: string): Promise<DbCandidate[]> {
  const { data, error } = await getClient()
    .from("candidates")
    .select("*")
    .eq("vacancy_id", vacancyId)
    .order("score", { ascending: false });

  if (error) throw new Error(`Supabase error fetching candidates for vacancy ${vacancyId}: ${error.message}`);
  return (data ?? []) as DbCandidate[];
}

/**
 * Updates specific fields on a candidate row.
 */
export async function updateCandidate(
  id: string,
  fields: Partial<Omit<DbCandidate, "id" | "created_at">>
): Promise<void> {
  const { error } = await getClient()
    .from("candidates")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw new Error(`Supabase error updating candidate ${id}: ${error.message}`);
}

// ─── Communications log ───────────────────────────────────────────────────────

/**
 * Inserts a new communications log entry.
 */
export async function logCommunication(row: InsertCommunicationsLog): Promise<DbCommunicationsLog> {
  return insert<InsertCommunicationsLog>("communications_log", row) as Promise<DbCommunicationsLog>;
}

/**
 * Returns the most recent communication entries for a candidate.
 */
export async function getCommunicationsForCandidate(
  candidateId: string,
  limit = 20
): Promise<DbCommunicationsLog[]> {
  const { data, error } = await getClient()
    .from("communications_log")
    .select("*")
    .eq("candidate_id", candidateId)
    .order("sent_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Supabase error fetching communications for candidate ${candidateId}: ${error.message}`);
  return (data ?? []) as DbCommunicationsLog[];
}

// ─── Agent activity ───────────────────────────────────────────────────────────

/**
 * Logs an agent action to the activity table.
 * Every agent action must be logged here, even on error.
 */
export async function logAgentActivity(row: InsertAgentActivity): Promise<DbAgentActivity> {
  return insert<InsertAgentActivity>("agent_activity", row) as Promise<DbAgentActivity>;
}

/**
 * Returns recent agent activity entries, optionally filtered to unreviewed ones.
 */
export async function getRecentActivity(
  limit = 50,
  requiresReviewOnly = false
): Promise<DbAgentActivity[]> {
  let query = getClient()
    .from("agent_activity")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (requiresReviewOnly) {
    query = query.eq("requires_review", true).eq("reviewed", false);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Supabase error fetching agent activity: ${error.message}`);
  return (data ?? []) as DbAgentActivity[];
}

// ─── Tasks ────────────────────────────────────────────────────────────────────

/**
 * Creates a new task for the recruiter.
 */
export async function createTask(row: InsertTask): Promise<DbTask> {
  return insert<InsertTask>("tasks", row) as Promise<DbTask>;
}

/**
 * Returns all open (non-completed) tasks, ordered by priority and date.
 */
export async function getOpenTasks(): Promise<DbTask[]> {
  const { data, error } = await getClient()
    .from("tasks")
    .select("*")
    .eq("completed", false)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Supabase error fetching open tasks: ${error.message}`);
  return (data ?? []) as DbTask[];
}

/**
 * Marks a task as completed.
 */
export async function completeTask(id: string): Promise<void> {
  const { error } = await getClient()
    .from("tasks")
    .update({ completed: true })
    .eq("id", id);

  if (error) throw new Error(`Supabase error completing task ${id}: ${error.message}`);
}

// ─── Agencies ─────────────────────────────────────────────────────────────────

/**
 * Returns all active agencies, optionally filtered by specialization keyword.
 */
export async function getActiveAgencies(specialization?: string): Promise<DbAgency[]> {
  let query = getClient()
    .from("agencies")
    .select("*")
    .eq("active", true);

  if (specialization) {
    query = query.contains("specializations", [specialization]);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Supabase error fetching agencies: ${error.message}`);
  return (data ?? []) as DbAgency[];
}

/**
 * Looks up an agency by their contact email address.
 * Used when processing inbound CVs from agencies via email.
 */
export async function getAgencyByEmail(email: string): Promise<DbAgency | null> {
  const { data, error } = await getClient()
    .from("agencies")
    .select("*")
    .eq("contact_email", email)
    .maybeSingle();

  if (error) throw new Error(`Supabase error fetching agency by email ${email}: ${error.message}`);
  return data as DbAgency | null;
}

/**
 * Inserts a new agency assignment (vacancy ↔ agency briefing record).
 */
export async function createAgencyAssignment(
  row: InsertAgencyAssignment
): Promise<DbAgencyAssignment> {
  return insert<InsertAgencyAssignment>("agency_assignments", row) as Promise<DbAgencyAssignment>;
}

/**
 * Returns all assignments for a vacancy.
 */
export async function getAgencyAssignmentsForVacancy(
  vacancyId: string
): Promise<DbAgencyAssignment[]> {
  const { data, error } = await getClient()
    .from("agency_assignments")
    .select("*")
    .eq("vacancy_id", vacancyId);

  if (error) throw new Error(`Supabase error fetching agency assignments for vacancy ${vacancyId}: ${error.message}`);
  return (data ?? []) as DbAgencyAssignment[];
}

// ─── HM Contacts ──────────────────────────────────────────────────────────────

/**
 * Returns the hiring manager contact for a vacancy.
 */
export async function getHmContact(vacancyId: string): Promise<DbHmContact | null> {
  const { data, error } = await getClient()
    .from("hm_contacts")
    .select("*")
    .eq("vacancy_id", vacancyId)
    .maybeSingle();

  if (error) throw new Error(`Supabase error fetching HM contact for vacancy ${vacancyId}: ${error.message}`);
  return data as DbHmContact | null;
}

/**
 * Upserts a hiring manager contact. Conflict key: vacancy_id.
 */
export async function upsertHmContact(row: InsertHmContact): Promise<DbHmContact> {
  return upsert<InsertHmContact>("hm_contacts", row, "vacancy_id") as Promise<DbHmContact>;
}

// ─── Approvals ────────────────────────────────────────────────────────────────

export type ApprovalType =
  | "email_candidate"
  | "email_agency"
  | "email_hm_update"
  | "email_rejection"
  | "content_job_post"
  | "content_marketing"
  | "email_interview_invite"
  | "email_confirmation"
  | "email_followup"
  | "sourced_candidate"
  | "marketing_plan"
  | "marketing_materials";

export type ApprovalStatus = "pending" | "approved" | "rejected" | "sent";

export interface DbApproval {
  id: string;
  type: ApprovalType;
  title: string;
  recipient_name: string | null;
  recipient_email: string | null;
  subject: string | null;
  body: string;
  metadata: Record<string, unknown>;
  status: ApprovalStatus;
  created_by_agent: string;
  vacancy_id: string | null;
  candidate_id: string | null;
  vacancy_title: string | null;
  candidate_name: string | null;
  reviewed_at: string | null;
  sent_at: string | null;
  created_at: string;
}

export type InsertApproval = Omit<DbApproval, "id" | "created_at" | "reviewed_at" | "sent_at">;

/**
 * Creates a new approval record (agent draft waiting for recruiter review).
 */
export async function createApproval(row: InsertApproval): Promise<DbApproval> {
  return insert<InsertApproval>("approvals", row) as Promise<DbApproval>;
}

/**
 * Returns all pending approvals, most recent first.
 */
export async function getPendingApprovals(): Promise<DbApproval[]> {
  const { data, error } = await getClient()
    .from("approvals")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Supabase error fetching pending approvals: ${error.message}`);
  return (data ?? []) as DbApproval[];
}

// ─── Agent config ─────────────────────────────────────────────────────────────

export interface DbAgentConfig {
  id: string;
  agent_name: string;
  enabled: boolean;
  settings: Record<string, unknown>;
  updated_at: string;
}

/**
 * Returns the config for a specific agent. Returns null if not yet configured.
 */
export async function getAgentConfig(agentName: string): Promise<DbAgentConfig | null> {
  const { data, error } = await getClient()
    .from("agent_config")
    .select("*")
    .eq("agent_name", agentName)
    .maybeSingle();

  if (error) throw new Error(`Supabase error fetching agent config for ${agentName}: ${error.message}`);
  return data as DbAgentConfig | null;
}

/**
 * Upserts agent configuration. Conflict key: agent_name.
 */
export async function upsertAgentConfig(
  agentName: string,
  settings: Record<string, unknown>,
  enabled = true
): Promise<DbAgentConfig> {
  return upsert<Omit<DbAgentConfig, "id">>(
    "agent_config",
    { agent_name: agentName, enabled, settings, updated_at: new Date().toISOString() },
    "agent_name"
  ) as Promise<DbAgentConfig>;
}

// ─── Rediscovery helpers ──────────────────────────────────────────────────────

export interface RediscoveryFilter {
  minScore?: number;
  maxAgeDays?: number;
  /** Exclude candidates who already have this vacancy as their vacancy_id */
  excludeVacancyRecruiteeId?: string;
}

/**
 * Returns past candidates suitable for talent rediscovery matching.
 * Filters by minimum score and max age.
 */
export async function getCandidatesForRediscovery(
  filter: RediscoveryFilter = {}
): Promise<DbCandidate[]> {
  const { minScore = 5, maxAgeDays = 730 } = filter;

  const since = new Date();
  since.setDate(since.getDate() - maxAgeDays);

  let query = getClient()
    .from("candidates")
    .select("*")
    .gte("score", minScore)
    .gte("created_at", since.toISOString())
    .order("score", { ascending: false });

  const { data, error } = await query;
  if (error) throw new Error(`Supabase error in getCandidatesForRediscovery: ${error.message}`);
  return (data ?? []) as DbCandidate[];
}

// ─── Insights ─────────────────────────────────────────────────────────────────

export interface DbInsight {
  id: string;
  vacancy_id: string;
  vacancy_recruitee_id: string;
  health: "on_track" | "needs_attention" | "stalled" | "strong_pipeline";
  health_reason: string;
  bottleneck: string | null;
  recommended_action: string;
  headline: string;
  pipeline_data: Record<string, unknown>;
  generated_at: string;
  created_at: string;
}

export type InsertInsight = Omit<DbInsight, "id" | "created_at">;

/**
 * Upserts a pipeline insight for a vacancy. Conflict key: vacancy_recruitee_id.
 */
export async function upsertInsights(row: InsertInsight): Promise<DbInsight> {
  return upsert<InsertInsight>("insights", row, "vacancy_recruitee_id") as Promise<DbInsight>;
}

/**
 * Returns the latest insight for each active vacancy.
 */
export async function getLatestInsights(): Promise<DbInsight[]> {
  const { data, error } = await getClient()
    .from("insights")
    .select("*")
    .order("generated_at", { ascending: false });

  if (error) throw new Error(`Supabase error fetching insights: ${error.message}`);
  return (data ?? []) as DbInsight[];
}

// ─── Brand kit ────────────────────────────────────────────────────────────────

export interface DbBrandKit {
  id: string;
  company_name: string;
  primary_color: string | null;
  secondary_color: string | null;
  logo_url: string | null;
  tagline: string | null;
  tone_keywords: string[];
  about_text: string | null;
  updated_at: string;
}

/**
 * Returns the brand kit (single row per deployment).
 */
export async function getBrandKit(): Promise<DbBrandKit | null> {
  const { data, error } = await getClient()
    .from("brand_kit")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Supabase error fetching brand kit: ${error.message}`);
  return data as DbBrandKit | null;
}
