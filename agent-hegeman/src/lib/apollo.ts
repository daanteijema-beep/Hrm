/**
 * Apollo.io API wrapper
 *
 * Docs: https://apolloio.github.io/apollo-api-docs/
 * Endpoint: POST https://api.apollo.io/api/v1/mixed_people/api_search
 *
 * Requires: APOLLO_API_KEY environment variable
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ApolloSearchParams {
  /** Free-text keywords (mapped from vacancy title + requirements) */
  q_keywords?: string;
  /** Job titles to match (e.g. ["Projectleider", "Project Manager"]) */
  person_titles?: string[];
  /** Locations to target (e.g. ["Netherlands", "Amsterdam"]) */
  person_locations?: string[];
  /** Seniority levels (e.g. ["senior", "manager", "director"]) */
  person_seniorities?: string[];
  /** Industry keywords (e.g. ["construction", "real estate"]) */
  q_organization_industry_tag_ids?: string[];
  /** Results per page — max 25 on most plans */
  per_page?: number;
  /** Page number (1-indexed) */
  page?: number;
}

export interface ApolloPerson {
  id: string;
  name: string;
  first_name: string | null;
  last_name: string | null;
  title: string | null;
  organization_name: string | null;
  linkedin_url: string | null;
  email: string | null;
  sanitized_phone: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  headline: string | null;
  employment_history: ApolloEmployment[];
  photo_url: string | null;
}

export interface ApolloEmployment {
  title: string | null;
  organization_name: string | null;
  start_date: string | null;
  end_date: string | null;
  current: boolean;
}

export interface ApolloSearchResult {
  people: ApolloPerson[];
  pagination: {
    page: number;
    per_page: number;
    total_entries: number;
    total_pages: number;
  };
}

// ─── Client ───────────────────────────────────────────────────────────────────

function getApiKey(): string {
  const key = process.env["APOLLO_API_KEY"];
  if (!key) throw new Error("Missing required environment variable: APOLLO_API_KEY");
  return key;
}

/**
 * Search Apollo.io for people matching the given criteria.
 * Returns up to `per_page` results (default 20).
 *
 * @throws if the API key is missing or the request fails
 */
export async function searchPeople(params: ApolloSearchParams): Promise<ApolloSearchResult> {
  const apiKey = getApiKey();

  const body = {
    api_key: apiKey,
    per_page: params.per_page ?? 20,
    page: params.page ?? 1,
    ...(params.q_keywords && { q_keywords: params.q_keywords }),
    ...(params.person_titles?.length && { person_titles: params.person_titles }),
    ...(params.person_locations?.length && { person_locations: params.person_locations }),
    ...(params.person_seniorities?.length && { person_seniorities: params.person_seniorities }),
    ...(params.q_organization_industry_tag_ids?.length && {
      q_organization_industry_tag_ids: params.q_organization_industry_tag_ids,
    }),
  };

  const response = await fetch("https://api.apollo.io/api/v1/mixed_people/api_search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-cache",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Apollo API error ${response.status}: ${text.slice(0, 300)}`);
  }

  const data = (await response.json()) as {
    people?: ApolloPerson[];
    pagination?: ApolloSearchResult["pagination"];
  };

  return {
    people: data.people ?? [],
    pagination: data.pagination ?? { page: 1, per_page: 20, total_entries: 0, total_pages: 0 },
  };
}

/**
 * Formats an Apollo person's work history as a readable string for Claude.
 */
export function formatEmploymentHistory(person: ApolloPerson): string {
  if (!person.employment_history?.length) return "Geen werkgeschiedenis beschikbaar";

  return person.employment_history
    .slice(0, 4) // last 4 jobs
    .map((e) => {
      const period = e.current
        ? `${e.start_date ?? "?"} – heden`
        : `${e.start_date ?? "?"} – ${e.end_date ?? "?"}`;
      return `${e.title ?? "Onbekende functie"} bij ${e.organization_name ?? "Onbekend bedrijf"} (${period})`;
    })
    .join("\n");
}

/**
 * Returns a short one-line summary of a person for logging/preview.
 */
export function personSummary(person: ApolloPerson): string {
  const location = [person.city, person.country].filter(Boolean).join(", ");
  return `${person.name} · ${person.title ?? "?"} @ ${person.organization_name ?? "?"} · ${location || "Locatie onbekend"}`;
}
