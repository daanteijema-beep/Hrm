/**
 * Marketing Agent
 *
 * Two-phase recruitment marketing pipeline, triggered when a vacancy is published.
 *
 * Phase 1 — Media plan
 *   Claude analyses the vacancy + brand kit → generates channel advice + budget
 *   → written to approvals table as type 'marketing_plan'
 *   → recruiter reviews and approves/edits
 *
 * Phase 2 — Materials
 *   Triggered when a 'marketing_plan' approval is approved
 *   Claude generates actual ad copy, job post texts, visual briefs per channel
 *   → written to approvals table as type 'marketing_materials'
 *   → recruiter reviews, then execution happens (Meta API, Indeed, etc.)
 *
 * NEVER publishes anything without recruiter approval.
 */

import { readFile } from 'fs/promises'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

import { getVacancy, type Vacancy } from '../lib/recruitee.js'
import { sonnet, extractJson } from '../lib/claude.js'
import { hegemanBrandKit, type BrandKit } from '../lib/brandKit.js'
import {
  createApproval,
  logAgentActivity,
  getVacancyByRecruiteeId,
  type DbApproval,
} from '../lib/supabase.js'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChannelPlan {
  name: string
  recommended: boolean
  budget_per_week: number
  rationale: string
  audience: string
}

interface MarketingPlan {
  plan_summary: string
  target_profile: string
  channels: ChannelPlan[]
  total_budget_per_week: number
  urgency: 'normaal' | 'hoog' | 'kritisch'
  urgency_reason: string
  tone_direction: string
}

interface MetaAds { primary_text: string; headline: string; description: string; visual_brief: string }
interface LinkedIn { intro: string; post_text: string; hashtags: string[] }
interface GoogleAds { headlines: string[]; descriptions: string[] }
interface InternalReferral { subject: string; body: string }

interface MarketingMaterials {
  vacancy_title: string
  vacancy_location: string
  materials: {
    meta_ads?: MetaAds
    linkedin?: LinkedIn
    indeed?: { full_text: string }
    google_ads?: GoogleAds
    internal_referral?: InternalReferral
  }
}

// ─── Skill loader ─────────────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

async function loadMarketingSkill(): Promise<string> {
  return readFile(join(process.cwd(), 'src/skills/marketing.md'), 'utf-8')
}

// ─── Phase 1: Generate media plan ────────────────────────────────────────────

export async function runMarketingPlan(vacancyRecruiteeId: string): Promise<void> {
  console.log(`[marketing] ▶ Fase 1 gestart voor vacature ${vacancyRecruiteeId}`)

  try {
    const [vacancy, skill] = await Promise.all([
      getVacancy(vacancyRecruiteeId),
      loadMarketingSkill(),
    ])

    const dbVacancy = await getVacancyByRecruiteeId(vacancyRecruiteeId)

    const brandContext = formatBrandKit(hegemanBrandKit)
    const vacancyContext = formatVacancy(vacancy)

    const userMessage = `
Maak een mediaplan (Fase 1) voor de volgende vacature:

${vacancyContext}

Brand kit Hegeman:
${brandContext}

Geef alleen het JSON-object terug, geen uitleg eromheen.
`.trim()

    const raw = await sonnet(skill, userMessage, 1500)
    const plan = extractJson<MarketingPlan>(raw)

    if (!plan) {
      throw new Error('Claude gaf geen geldig JSON-mediaplan terug')
    }

    const recommendedChannels = plan.channels
      .filter(c => c.recommended)
      .map(c => `${c.name} (€${c.budget_per_week}/week)`)
      .join(', ')

    const body = formatPlanForApproval(plan, vacancy)

    await createApproval({
      type: 'marketing_plan',
      title: `Mediaplan: ${vacancy.title} — ${vacancy.location ?? 'Nederland'}`,
      recipient_name: null,
      recipient_email: null,
      subject: null,
      body,
      metadata: {
        plan,
        vacancy_recruitee_id: vacancyRecruiteeId,
        phase: 1,
      },
      status: 'pending',
      created_by_agent: 'marketing-agent',
      vacancy_id: dbVacancy?.id ?? null,
      candidate_id: null,
      vacancy_title: vacancy.title,
      candidate_name: null,
    })

    await logAgentActivity({
      agent_name: 'marketing-agent',
      trigger_event: 'job_published',
      entity_id: vacancyRecruiteeId,
      action_taken: `Mediaplan opgesteld voor "${vacancy.title}"`,
      output_preview: `Kanalen: ${recommendedChannels} · Budget: €${plan.total_budget_per_week}/week · Urgentie: ${plan.urgency}`,
      requires_review: true,
      reviewed: false,
    })

    console.log(`[marketing] ✓ Mediaplan klaar → approval queue`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`[marketing] ✗ Fase 1 mislukt voor vacature ${vacancyRecruiteeId}:`, message)

    await logAgentActivity({
      agent_name: 'marketing-agent',
      trigger_event: 'job_published',
      entity_id: vacancyRecruiteeId,
      action_taken: 'Mediaplan kon niet worden opgesteld — fout',
      output_preview: message.slice(0, 500),
      requires_review: true,
      reviewed: false,
    }).catch(() => {})
  }
}

// ─── Phase 2: Generate materials ─────────────────────────────────────────────

/**
 * Called after a 'marketing_plan' approval is approved.
 * Reads the approved plan from the approval metadata and generates actual ad copy.
 */
export async function runMarketingMaterials(
  approvedPlanApproval: DbApproval
): Promise<void> {
  const vacancyRecruiteeId = approvedPlanApproval.metadata?.['vacancy_recruitee_id'] as string | undefined
  const plan = approvedPlanApproval.metadata?.['plan'] as MarketingPlan | undefined

  if (!vacancyRecruiteeId || !plan) {
    console.error('[marketing] Fase 2 kan niet starten: ontbrekende metadata in goedgekeurd plan')
    return
  }

  console.log(`[marketing] ▶ Fase 2 gestart — materiaal maken voor "${approvedPlanApproval.vacancy_title}"`)

  try {
    const [vacancy, skill] = await Promise.all([
      getVacancy(vacancyRecruiteeId),
      loadMarketingSkill(),
    ])

    const activeChannels = plan.channels
      .filter(c => c.recommended)
      .map(c => c.name)

    const userMessage = `
Maak het advertentiemateriaal (Fase 2) voor de volgende goedgekeurde kanalen: ${activeChannels.join(', ')}.

Vacature:
${formatVacancy(vacancy)}

Brand kit:
${formatBrandKit(hegemanBrandKit)}

Goedgekeurd mediaplan:
- Doelgroep: ${plan.target_profile}
- Toon: ${plan.tone_direction}
- Urgentie: ${plan.urgency}

Maak alleen materiaal voor de kanalen in de goedgekeurde lijst.
Geef alleen het JSON-object terug (Fase 2 schema), geen uitleg.
`.trim()

    const raw = await sonnet(skill, userMessage, 3000)
    const materials = extractJson<MarketingMaterials>(raw)

    if (!materials) {
      throw new Error('Claude gaf geen geldig JSON-materiaal terug')
    }

    const body = formatMaterialsForApproval(materials, plan)

    await createApproval({
      type: 'marketing_materials',
      title: `Advertentiemateriaal: ${vacancy.title} — ${vacancy.location ?? 'Nederland'}`,
      recipient_name: null,
      recipient_email: null,
      subject: null,
      body,
      metadata: {
        materials,
        plan,
        vacancy_recruitee_id: vacancyRecruiteeId,
        phase: 2,
        source_approval_id: approvedPlanApproval.id,
      },
      status: 'pending',
      created_by_agent: 'marketing-agent',
      vacancy_id: approvedPlanApproval.vacancy_id,
      candidate_id: null,
      vacancy_title: vacancy.title,
      candidate_name: null,
    })

    await logAgentActivity({
      agent_name: 'marketing-agent',
      trigger_event: 'marketing_plan_approved',
      entity_id: vacancyRecruiteeId,
      action_taken: `Advertentiemateriaal gemaakt voor "${vacancy.title}" op ${activeChannels.join(', ')}`,
      output_preview: `${activeChannels.length} kanalen · Klaar voor uitvoering na goedkeuring`,
      requires_review: true,
      reviewed: false,
    })

    console.log(`[marketing] ✓ Materiaal klaar → approval queue`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`[marketing] ✗ Fase 2 mislukt:`, message)
    await logAgentActivity({
      agent_name: 'marketing-agent',
      trigger_event: 'marketing_plan_approved',
      entity_id: vacancyRecruiteeId,
      action_taken: 'Advertentiemateriaal kon niet worden gemaakt — fout',
      output_preview: message.slice(0, 500),
      requires_review: true,
      reviewed: false,
    }).catch(() => {})
  }
}

// ─── Formatters ───────────────────────────────────────────────────────────────

function formatVacancy(v: Vacancy): string {
  return [
    `Titel: ${v.title}`,
    `Locatie: ${v.location ?? 'Niet opgegeven'}`,
    `Afdeling: ${v.department ?? 'Niet opgegeven'}`,
    v.description ? `Omschrijving:\n${v.description.slice(0, 1500)}` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

function formatBrandKit(b: BrandKit): string {
  return [
    `Bedrijf: ${b.companyName}`,
    `Tagline: ${b.tagline}`,
    `Over Hegeman: ${b.about}`,
    `Toon: ${b.tone.join(', ')}`,
    `Doelgroep: ${b.targetAudience}`,
    `USPs:\n${b.usps.map(u => `- ${u}`).join('\n')}`,
    `Wel doen:\n${b.doList.map(d => `- ${d}`).join('\n')}`,
    `Niet doen:\n${b.dontList.map(d => `- ${d}`).join('\n')}`,
  ].join('\n\n')
}

function formatPlanForApproval(plan: MarketingPlan, vacancy: Vacancy): string {
  const lines: string[] = [
    `## Mediaplan: ${vacancy.title}`,
    '',
    `**Strategie:** ${plan.plan_summary}`,
    `**Doelgroep:** ${plan.target_profile}`,
    `**Urgentie:** ${plan.urgency.toUpperCase()} — ${plan.urgency_reason}`,
    `**Toon:** ${plan.tone_direction}`,
    '',
    '### Kanalen',
    '',
  ]

  for (const ch of plan.channels) {
    const status = ch.recommended ? '✅' : '❌'
    lines.push(`**${status} ${ch.name}** — €${ch.budget_per_week}/week`)
    lines.push(`Doelgroep: ${ch.audience}`)
    lines.push(`Reden: ${ch.rationale}`)
    lines.push('')
  }

  lines.push(`**Totaalbudget: €${plan.total_budget_per_week}/week**`)

  return lines.join('\n')
}

function formatMaterialsForApproval(m: MarketingMaterials, _plan: MarketingPlan): string {
  const lines: string[] = [
    `## Advertentiemateriaal: ${m.vacancy_title} — ${m.vacancy_location}`,
    '',
  ]

  if (m.materials.meta_ads) {
    lines.push('### Meta Ads')
    lines.push(`**Primaire tekst:** ${m.materials.meta_ads.primary_text}`)
    lines.push(`**Headline:** ${m.materials.meta_ads.headline}`)
    lines.push(`**Beschrijving:** ${m.materials.meta_ads.description}`)
    lines.push(`**Visual brief:** ${m.materials.meta_ads.visual_brief}`)
    lines.push('')
  }

  if (m.materials.linkedin) {
    lines.push('### LinkedIn')
    lines.push(`**Intro:** ${m.materials.linkedin.intro}`)
    lines.push(`**Post:**\n${m.materials.linkedin.post_text}`)
    lines.push(`**Hashtags:** ${m.materials.linkedin.hashtags.join(' ')}`)
    lines.push('')
  }

  if (m.materials.indeed) {
    lines.push('### Indeed vacaturetekst')
    lines.push(m.materials.indeed.full_text)
    lines.push('')
  }

  if (m.materials.google_ads) {
    lines.push('### Google Search Ads')
    m.materials.google_ads.headlines.forEach((h, i) => lines.push(`Headline ${i + 1}: ${h}`))
    m.materials.google_ads.descriptions.forEach((d, i) => lines.push(`Description ${i + 1}: ${d}`))
    lines.push('')
  }

  if (m.materials.internal_referral) {
    lines.push('### Interne referral e-mail')
    lines.push(`**Onderwerp:** ${m.materials.internal_referral.subject}`)
    lines.push(m.materials.internal_referral.body)
    lines.push('')
  }

  return lines.join('\n')
}
