-- ================================================================
-- Hegeman Recruitment Agent — Supabase schema
-- Paste in: https://supabase.com/dashboard/project/_/sql/new
-- ================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Vacancies (synced from Recruitee) ───────────────────────────────────────

CREATE TABLE IF NOT EXISTS vacancies (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recruitee_id     TEXT NOT NULL UNIQUE,
  title            TEXT NOT NULL,
  department       TEXT,
  location         TEXT,
  status           TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'unpublished', 'archived')),
  hm_name          TEXT,
  hm_email         TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Candidates (synced from Recruitee) ──────────────────────────────────────

CREATE TABLE IF NOT EXISTS candidates (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recruitee_id     TEXT NOT NULL UNIQUE,
  vacancy_id       UUID REFERENCES vacancies(id) ON DELETE SET NULL,
  full_name        TEXT NOT NULL,
  email            TEXT,
  phone            TEXT,
  stage            TEXT,
  score            INT CHECK (score BETWEEN 1 AND 10),
  summary          TEXT,
  enriched_data    JSONB DEFAULT '{}',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Approvals (agent drafts waiting for recruiter review) ───────────────────

CREATE TABLE IF NOT EXISTS approvals (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type              TEXT NOT NULL CHECK (type IN (
                      'email_candidate', 'email_agency', 'email_hm_update',
                      'email_rejection', 'content_job_post', 'content_marketing',
                      'email_interview_invite', 'email_confirmation',
                      'email_followup', 'sourced_candidate',
                      'marketing_plan', 'marketing_materials'
                    )),
  title             TEXT NOT NULL,
  recipient_name    TEXT,
  recipient_email   TEXT,
  subject           TEXT,
  body              TEXT NOT NULL,
  metadata          JSONB DEFAULT '{}',
  status            TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'sent')),
  created_by_agent  TEXT NOT NULL,
  vacancy_id        UUID REFERENCES vacancies(id) ON DELETE SET NULL,
  candidate_id      UUID REFERENCES candidates(id) ON DELETE SET NULL,
  vacancy_title     TEXT,
  candidate_name    TEXT,
  reviewed_at       TIMESTAMPTZ,
  sent_at           TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_approvals_status ON approvals(status);
CREATE INDEX IF NOT EXISTS idx_approvals_created ON approvals(created_at DESC);

-- ─── Agent activity log ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS agent_activity (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_name       TEXT NOT NULL,
  trigger_event    TEXT NOT NULL,
  entity_id        TEXT,
  action_taken     TEXT NOT NULL,
  output_preview   TEXT,
  requires_review  BOOLEAN NOT NULL DEFAULT FALSE,
  reviewed         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_activity_created ON agent_activity(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_activity_review ON agent_activity(requires_review, reviewed);

-- ─── Tasks (created by agents for the recruiter) ─────────────────────────────

CREATE TABLE IF NOT EXISTS tasks (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title            TEXT NOT NULL,
  description      TEXT,
  priority         TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  vacancy_id       UUID REFERENCES vacancies(id) ON DELETE SET NULL,
  candidate_id     UUID REFERENCES candidates(id) ON DELETE SET NULL,
  vacancy_title    TEXT,
  candidate_name   TEXT,
  due_date         TIMESTAMPTZ,
  completed        BOOLEAN NOT NULL DEFAULT FALSE,
  created_by_agent TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_completed ON tasks(completed);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority, completed);

-- ─── Communications log ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS communications_log (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  candidate_id     UUID REFERENCES candidates(id) ON DELETE SET NULL,
  vacancy_id       UUID REFERENCES vacancies(id) ON DELETE SET NULL,
  direction        TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  type             TEXT NOT NULL CHECK (type IN ('email', 'note', 'call')),
  subject          TEXT,
  body             TEXT,
  sent_at          TIMESTAMPTZ DEFAULT NOW(),
  sent_by          TEXT NOT NULL DEFAULT 'agent' CHECK (sent_by IN ('agent', 'recruiter')),
  auto_sent        BOOLEAN NOT NULL DEFAULT FALSE
);

-- ─── Agencies ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS agencies (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                  TEXT NOT NULL,
  contact_name          TEXT,
  contact_email         TEXT,
  contact_phone         TEXT,
  uses_recruitee_portal BOOLEAN NOT NULL DEFAULT FALSE,
  specializations       TEXT[] DEFAULT '{}',
  active                BOOLEAN NOT NULL DEFAULT TRUE
);

-- ─── Agency assignments (vacancy ↔ agency briefing) ──────────────────────────

CREATE TABLE IF NOT EXISTS agency_assignments (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id            UUID NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  vacancy_id           UUID NOT NULL REFERENCES vacancies(id) ON DELETE CASCADE,
  briefed_at           TIMESTAMPTZ,
  candidates_submitted INT NOT NULL DEFAULT 0,
  notes                TEXT,
  UNIQUE(agency_id, vacancy_id)
);

-- ─── Hiring manager contacts ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS hm_contacts (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vacancy_id   UUID NOT NULL REFERENCES vacancies(id) ON DELETE CASCADE UNIQUE,
  name         TEXT NOT NULL,
  email        TEXT NOT NULL,
  department   TEXT,
  last_updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Pipeline insights (generated by insights agent) ─────────────────────────

CREATE TABLE IF NOT EXISTS insights (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vacancy_id            UUID REFERENCES vacancies(id) ON DELETE CASCADE,
  vacancy_recruitee_id  TEXT NOT NULL UNIQUE,
  health                TEXT NOT NULL CHECK (health IN ('on_track', 'needs_attention', 'stalled', 'strong_pipeline')),
  health_reason         TEXT NOT NULL,
  bottleneck            TEXT,
  recommended_action    TEXT NOT NULL,
  headline              TEXT NOT NULL,
  pipeline_data         JSONB DEFAULT '{}',
  generated_at          TIMESTAMPTZ NOT NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_insights_health ON insights(health);
CREATE INDEX IF NOT EXISTS idx_insights_generated ON insights(generated_at DESC);

-- ─── Agent config ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS agent_config (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_name   TEXT NOT NULL UNIQUE,
  enabled      BOOLEAN NOT NULL DEFAULT TRUE,
  settings     JSONB DEFAULT '{}',
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default config for each agent
INSERT INTO agent_config (agent_name, enabled) VALUES
  ('intake', true),
  ('communication', true),
  ('agency', true),
  ('hm_update', true),
  ('marketing', true),
  ('sourcing', false),
  ('rediscovery', true),
  ('insights', true),
  ('setup', false)
ON CONFLICT (agent_name) DO NOTHING;

-- ─── Brand kit ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS brand_kit (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_name     TEXT NOT NULL DEFAULT 'Hegeman Bouwbedrijven',
  primary_color    TEXT DEFAULT '#e8520a',
  secondary_color  TEXT DEFAULT '#1a1a2e',
  logo_url         TEXT,
  tagline          TEXT DEFAULT 'Het leukste bouwbedrijf van Nederland',
  tone_keywords    TEXT[] DEFAULT ARRAY['direct', 'warm', 'vakkundig', 'nuchter', 'ambitieus'],
  about_text       TEXT,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed brand kit
INSERT INTO brand_kit (company_name) VALUES ('Hegeman Bouwbedrijven')
ON CONFLICT DO NOTHING;

-- ─── Row Level Security ───────────────────────────────────────────────────────
-- Dashboard uses anon key (read-only for display)
-- Agent server uses service role key (full access, bypasses RLS)

ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE communications_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE vacancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE agencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE agency_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE hm_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE brand_kit ENABLE ROW LEVEL SECURITY;

-- Allow anon read (dashboard is password-protected via Vercel or Basic Auth)
CREATE POLICY "anon read approvals" ON approvals FOR SELECT USING (true);
CREATE POLICY "anon read agent_activity" ON agent_activity FOR SELECT USING (true);
CREATE POLICY "anon read tasks" ON tasks FOR SELECT USING (true);
CREATE POLICY "anon read vacancies" ON vacancies FOR SELECT USING (true);
CREATE POLICY "anon read candidates" ON candidates FOR SELECT USING (true);
CREATE POLICY "anon read agencies" ON agencies FOR SELECT USING (true);
CREATE POLICY "anon read communications_log" ON communications_log FOR SELECT USING (true);
CREATE POLICY "anon read agency_assignments" ON agency_assignments FOR SELECT USING (true);
CREATE POLICY "anon read hm_contacts" ON hm_contacts FOR SELECT USING (true);
CREATE POLICY "anon read insights" ON insights FOR SELECT USING (true);
CREATE POLICY "anon read agent_config" ON agent_config FOR SELECT USING (true);
CREATE POLICY "anon read brand_kit" ON brand_kit FOR SELECT USING (true);

-- Allow anon to update approvals status (approve/reject from dashboard)
CREATE POLICY "anon update approvals" ON approvals FOR UPDATE USING (true);

-- Allow anon to update tasks (mark complete from dashboard)
CREATE POLICY "anon update tasks" ON tasks FOR UPDATE USING (true);

SELECT 'Schema created successfully' AS result;
