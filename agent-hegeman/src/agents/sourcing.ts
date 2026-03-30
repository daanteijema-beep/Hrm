/**
 * Sourcing Agent
 *
 * Finds external candidates for hard-to-fill vacancies via Apollo.io.
 *
 * What it does:
 * 1. Takes a vacancy ID and generates Apollo.io search parameters using Claude
 * 2. Searches Apollo.io for matching profiles
 * 3. Scores each result against the vacancy using Claude
 * 4. For each candidate scoring ≥ 6: creates an approval with suggested outreach
 * 5. Recruiter reviews → approves → reaches out via LinkedIn or email
 *
 * Trigger: on-demand (POST /agents/sourcing) or called from orchestrator.
 * NOT triggered automatically on job_published — requires recruiter to decide
 * which vacancies need external sourcing (to avoid unnecessary Apollo usage).
 *
 * NEVER contacts candidates. All outreach requires recruiter approval.
 * NEVER scrapes LinkedIn directly (RSC handles LinkedIn sync via Recruitee).
 */

import { readFile } from "fs/promises";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import { getVacancy } from "../lib/recruitee.js";
import { sonnet, extractJson } from "../lib/claude.js";
import { searchPeople, formatEmploymentHistory, type ApolloPerson } from "../lib/apollo.js";
import {
  createApproval,
  createTask,
  logAgentActivity,
} from "../lib/supabase.js";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ApolloSearchParams {
  person_titles: string[];
  person_locations: string[];
  person_seniorities: string[];
  q_keywords: string;
  per_page: number;
  search_reasoning: string;
}

interface ScoredCandidate {
  apollo_id: string;
  score: number;
  score_reasoning: string;
  pitch: string;
  recommend: boolean;
}

interface SourcingResult {
  candidates: ScoredCandidate[];
}

// ─── Skill loader ─────────────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function loadSourcingSkill(): Promise<string> {
  const skillPath = join(__dirname, "../skills/sourcing.md");
  return readFile(skillPath, "utf-8");
}

// ─── Main entry point ─────────────────────────────────────────────────────────

/**
 * Runs sourcing for a vacancy via Apollo.io.
 *
 * @param vacancyRecruiteeId  Recruitee offer ID
 * @param maxResults          Max candidates to surface (default 10)
 */
export async function runSourcing(
  vacancyRecruiteeId: string,
  maxResults = 10
): Promise<void> {
  try {
    // ── 1. Fetch vacancy ─────────────────────────────────────────────────────
    const vacancy = await getVacancy(vacancyRecruiteeId);
    console.log(`[sourcing] Start voor: ${vacancy.title}`);

    // ── 2. Generate Apollo search params via Claude ──────────────────────────
    const systemPrompt = await loadSourcingSkill();
    const searchMessage = buildSearchParamMessage(vacancy);
    const searchResponse = await sonnet(systemPrompt, searchMessage, 512);
    const searchParams = extractJson<ApolloSearchParams>(searchResponse);

    if (!searchParams) {
      throw new Error("Claude gaf geen geldige zoekparameters terug");
    }

    console.log(
      `[sourcing] Zoekstrategie: ${searchParams.search_reasoning}`
    );

    // ── 3. Search Apollo.io ──────────────────────────────────────────────────
    const apolloResult = await searchPeople({
      person_titles: searchParams.person_titles,
      person_locations: searchParams.person_locations,
      person_seniorities: searchParams.person_seniorities,
      q_keywords: searchParams.q_keywords,
      per_page: searchParams.per_page ?? 25,
    });

    const people = apolloResult.people ?? [];

    if (people.length === 0) {
      console.log("[sourcing] Apollo gaf geen resultaten terug");
      await logAgentActivity({
        agent_name: "sourcing",
        trigger_event: "on_demand",
        entity_id: vacancyRecruiteeId,
        action_taken: `Apollo zoekactie voor ${vacancy.title} gaf geen resultaten`,
        output_preview: `Params: ${JSON.stringify(searchParams).slice(0, 200)}`,
        requires_review: false,
        reviewed: true,
      });
      return;
    }

    console.log(`[sourcing] ${people.length} Apollo profielen gevonden`);

    // ── 4. Score candidates via Claude ───────────────────────────────────────
    const scoreMessage = buildScoringMessage(vacancy, people);
    const scoreResponse = await sonnet(systemPrompt, scoreMessage, 2048);
    const scoreResult = extractJson<SourcingResult>(scoreResponse);

    if (!scoreResult || !Array.isArray(scoreResult.candidates)) {
      throw new Error("Claude gaf geen geldige scoring terug");
    }

    const recommended = scoreResult.candidates.filter((c) => c.recommend && c.score >= 6);
    const top = recommended.slice(0, maxResults);

    console.log(
      `[sourcing] ${recommended.length} aanbevolen, ${top.length} geselecteerd (max ${maxResults})`
    );

    if (top.length === 0) {
      await logAgentActivity({
        agent_name: "sourcing",
        trigger_event: "on_demand",
        entity_id: vacancyRecruiteeId,
        action_taken: `Geen aanbevolen kandidaten (≥6) voor ${vacancy.title}`,
        output_preview: `${people.length} profielen bekeken`,
        requires_review: false,
        reviewed: true,
      });
      return;
    }

    // ── 5. Create approvals for each recommended candidate ───────────────────
    for (const scored of top) {
      const person = people.find((p) => p.id === scored.apollo_id);
      if (!person) continue;

      const employmentSummary = formatEmploymentHistory(person);
      const fullName = [person.first_name, person.last_name].filter(Boolean).join(" ");

      await createApproval({
        type: "sourced_candidate",
        title: `Gesourcet: ${fullName} voor ${vacancy.title}`,
        recipient_name: fullName,
        recipient_email: person.email ?? null,
        subject: null,
        body: scored.pitch,
        metadata: {
          apollo_id: person.id,
          score: scored.score,
          score_reasoning: scored.score_reasoning,
          linkedin_url: person.linkedin_url ?? null,
          current_title: person.title ?? null,
          current_company: person.organization_name ?? null,
          location: person.city ? `${person.city}, ${person.country}` : null,
          employment_history: employmentSummary,
          search_params: searchParams,
          vacancy_recruitee_id: vacancyRecruiteeId,
          vacancy_title: vacancy.title,
        },
        status: "pending",
        created_by_agent: "sourcing",
        vacancy_id: null,
        candidate_id: null,
        vacancy_title: vacancy.title,
        candidate_name: fullName,
      });
    }

    // ── 6. Create recruiter task ─────────────────────────────────────────────
    await createTask({
      title: `🔍 ${top.length} gesourcete kandidaat(en) voor ${vacancy.title}`,
      description:
        `Sourcing agent heeft via Apollo.io ${top.length} profiel(en) gevonden voor ${vacancy.title}. ` +
        `Bekijk de goedkeuringen en kies wie je benadert via LinkedIn of e-mail.`,
      priority: "medium",
      vacancy_id: null,
      candidate_id: null,
      due_date: null,
      completed: false,
    });

    // ── 7. Log activity ──────────────────────────────────────────────────────
    await logAgentActivity({
      agent_name: "sourcing",
      trigger_event: "on_demand",
      entity_id: vacancyRecruiteeId,
      action_taken: `${top.length} sourcing-goedkeuringen aangemaakt voor ${vacancy.title}`,
      output_preview: top
        .map((c) => `${c.apollo_id}: ${c.score}/10`)
        .join(" | ")
        .slice(0, 500),
      requires_review: true,
      reviewed: false,
    });

    console.log(`[sourcing] ✓ ${top.length} goedkeuringen aangemaakt voor ${vacancy.title}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[sourcing] ✗ Fout:", message);

    try {
      await logAgentActivity({
        agent_name: "sourcing",
        trigger_event: "on_demand",
        entity_id: vacancyRecruiteeId,
        action_taken: `Sourcing MISLUKT voor vacature ${vacancyRecruiteeId}`,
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

function buildSearchParamMessage(vacancy: { title: string; description: string | null; requirements: string | null; location: string | null; department: string | null }): string {
  return [
    "## Stap 1 — Genereer Apollo zoekparameters",
    "",
    `**Functietitel:** ${vacancy.title}`,
    `**Afdeling:** ${vacancy.department ?? "Niet opgegeven"}`,
    `**Locatie:** ${vacancy.location ?? "Niet opgegeven"}`,
    "",
    vacancy.description ? `**Omschrijving:**\n${vacancy.description.slice(0, 600)}` : "",
    "",
    vacancy.requirements ? `**Vereisten:**\n${vacancy.requirements.slice(0, 500)}` : "",
    "",
    "Geef de Apollo.io zoekparameters terug als JSON.",
  ]
    .filter(Boolean)
    .join("\n");
}

function buildScoringMessage(
  vacancy: { title: string; description: string | null; requirements: string | null; location: string | null },
  people: ApolloPerson[]
): string {
  const candidateList = people
    .slice(0, 25)
    .map((p) => {
      const name = [p.first_name, p.last_name].filter(Boolean).join(" ");
      const location = p.city ? `${p.city}, ${p.country ?? ""}` : "Onbekend";
      const history = formatEmploymentHistory(p).slice(0, 200);
      return `**ID: ${p.id}** — ${name}\nFunctie: ${p.title ?? "?"} bij ${p.organization_name ?? "?"}\nLocatie: ${location}\nErvaring: ${history}`;
    })
    .join("\n\n");

  return [
    "## Stap 2 — Score kandidaten",
    "",
    `**Vacature:** ${vacancy.title}`,
    `**Locatie:** ${vacancy.location ?? "Niet opgegeven"}`,
    vacancy.requirements ? `**Vereisten:** ${vacancy.requirements.slice(0, 400)}` : "",
    "",
    "## Kandidaten",
    "",
    candidateList,
    "",
    "Geef de scoring terug als JSON array.",
  ]
    .filter(Boolean)
    .join("\n");
}
