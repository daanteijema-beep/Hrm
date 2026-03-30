'use client'

import { useState } from 'react'
import {
  CheckCircle, XCircle, Pencil, Mail, Users, User, FileText,
  ChevronDown, ChevronUp, Bot, Clock, Send, Search, Megaphone,
  BarChart2, Linkedin, ArrowRight, ExternalLink,
} from 'lucide-react'
import clsx from 'clsx'

type ApprovalType =
  | 'email_rejection' | 'email_hm_update' | 'email_agency' | 'email_candidate'
  | 'email_followup' | 'content_job_post' | 'content_marketing'
  | 'sourced_candidate' | 'marketing_plan' | 'marketing_materials'

type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'sent'

interface Approval {
  id: string
  type: ApprovalType
  title: string
  recipient_name: string | null
  recipient_email: string | null
  subject: string | null
  body: string
  created_by_agent: string
  vacancy_title: string | null
  candidate_name: string | null
  status: ApprovalStatus
  created_at: string
  metadata?: Record<string, unknown>
}

// ─── Mock data (real Hegeman vacancies + realistic agent output) ───────────────

const MOCK_APPROVALS: Approval[] = [
  // ── MARKETING PLAN: fase 1 ───────────────────────────────────────────────────
  {
    id: 'mp1',
    type: 'marketing_plan',
    title: 'Mediaplan: Uitvoerder Renovatie & Transformatie — Zwolle',
    recipient_name: null,
    recipient_email: null,
    subject: null,
    body: '',
    created_by_agent: 'marketing-agent',
    vacancy_title: 'Uitvoerder Renovatie & Transformatie',
    candidate_name: null,
    status: 'pending',
    created_at: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
    metadata: {
      phase: 1,
      plan_summary: 'Mix van Meta Ads (breed bereik uitvoerders) + Indeed (actieve zoekers) + interne referral. LinkedIn niet aanbevolen voor operationele functie.',
      target_profile: 'Ervaren uitvoerder bouw of renovatie, 30-50 jaar, woonachtig in Zwolle of Overijssel. Werkt waarschijnlijk al bij een aannemer en is open voor een overstap.',
      urgency: 'hoog',
      urgency_reason: 'Rijksvastgoed-project start Q3 — kandidaat moet uiterlijk mei aan boord zijn.',
      tone_direction: 'Nuchter en vakkundig. Nadruk op het project (rijksvastgoed, concreet werk) en de regio. Geen corporate taal.',
      total_budget_per_week: 480,
      channels: [
        { name: 'Meta Ads', recommended: true, budget_per_week: 250, audience: 'Mannen 30-55 jaar, werkzaam in bouw/installatietechniek, regio Zwolle/Overijssel', rationale: 'Bereikt passieve kandidaten die niet actief zoeken maar wel openstaan voor iets beters.' },
        { name: 'Indeed', recommended: true, budget_per_week: 150, audience: 'Actieve zoekers op trefwoorden "uitvoerder renovatie", "uitvoerder bouw Zwolle"', rationale: 'Standaard voor technische functies. Laag CPC, hoge intentie.' },
        { name: 'Interne referral', recommended: true, budget_per_week: 0, audience: 'Alle Hegeman medewerkers via e-mail', rationale: 'Altijd meenemen. Gratis en levert vaak de beste kandidaten op.' },
        { name: 'LinkedIn', recommended: false, budget_per_week: 0, audience: 'Professionals 30-50 jaar, bouwsector', rationale: 'Niet aanbevolen voor operationele uitvoerder. Duur en verkeerde doelgroep. Overweeg wel als eerste ronde faalt.' },
        { name: 'Google Search Ads', recommended: false, budget_per_week: 0, audience: '', rationale: 'Weinig zoekvolume op deze specifieke functie in Zwolle.' },
      ],
    },
  },

  // ── SOURCED CANDIDATES: batch ─────────────────────────────────────────────────
  {
    id: 'sc1',
    type: 'sourced_candidate',
    title: 'Gesourcede kandidaten: Tendermanager Infra — Nijverdal (7 kandidaten)',
    recipient_name: null,
    recipient_email: null,
    subject: null,
    body: '',
    created_by_agent: 'sourcing-agent',
    vacancy_title: 'Tendermanager Infra',
    candidate_name: null,
    status: 'pending',
    created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    metadata: {
      candidates: [
        { id: 'c1', name: 'Jan de Vries', title: 'Senior Tendermanager', company: 'Dura Vermeer Infra', location: 'Deventer', score: 9, linkedin: 'linkedin.com/in/jandevries', email: 'j.devries@duravermeer.nl', pitch: 'Directe match: 9 jaar tendermanager bij vergelijkbare aannemer, infra-focus, regio klopt perfect. Waarschijnlijk open voor gesprek.' },
        { id: 'c2', name: 'Sofie Hendriks', title: 'Tendermanager Civiel', company: 'BAM Infra', location: 'Zwolle', score: 8, linkedin: 'linkedin.com/in/sofiehendriks', email: null, pitch: 'Sterke infra-achtergrond bij BAM, 6 jaar ervaring. Zwolle → Nijverdal is goed te doen.' },
        { id: 'c3', name: 'Marco van den Berg', title: 'Projectleider Infra', company: 'Heijmans', location: 'Apeldoorn', score: 7, linkedin: 'linkedin.com/in/marcovandenberg', email: 'm.vandenberg@heijmans.nl', pitch: 'Geen directe tenderervaring maar sterke infra-projectachtergrond. Kan doorgroeien.' },
        { id: 'c4', name: 'Roos Jansen', title: 'Verwerving Infra', company: 'Gemeente Enschede', location: 'Enschede', score: 6, linkedin: 'linkedin.com/in/roosjansen', email: null, pitch: 'Publieke sector verwerving — andere context maar transferable skills. Locatie goed.' },
        { id: 'c5', name: 'Tom Bakker', title: 'Calculator Civiel', company: 'Van Oord', location: 'Rotterdam', score: 6, linkedin: 'linkedin.com/in/tombakker', email: 't.bakker@vanoord.com', pitch: 'Calculator-achtergrond kan doorgroeien naar tender. Locatie is probleem: Rotterdam.' },
        { id: 'c6', name: 'Iris Smit', title: 'Tendermanager GWW', company: 'Strukton', location: 'Utrecht', score: 7, linkedin: 'linkedin.com/in/iriss', email: null, pitch: 'GWW-tender ervaring bij Strukton, 5 jaar. Locatie iets ver maar niet onmogelijk.' },
        { id: 'c7', name: 'Peter de Boer', title: 'Senior Calculator Infra', company: 'TBI', location: 'Nijverdal', score: 8, linkedin: 'linkedin.com/in/peterdeboer', email: 'p.deboer@tbi.nl', pitch: 'Loopt om de hoek. Sterke calculator-achtergrond, wil doorgroeien naar tender. TBI-concurrent.' },
      ],
    },
  },

  // ── EMAIL REJECTION ───────────────────────────────────────────────────────────
  {
    id: 'er1',
    type: 'email_rejection',
    title: 'Afwijzing: Sandra Bakker',
    recipient_name: 'Sandra Bakker',
    recipient_email: 'sandra.bakker@gmail.com',
    subject: 'Bedankt voor je sollicitatie bij Hegeman',
    body: `Beste Sandra,

Hartelijk dank voor je interesse in de functie Senior Bouwkundig Werkvoorbereider bij Hegeman.

Na zorgvuldige overweging hebben we besloten met andere kandidaten verder te gaan die qua profiel beter aansluiten bij wat wij momenteel zoeken.

We waarderen je de tijd die je in je sollicitatie hebt gestoken en wensen je veel succes in je verdere zoektocht.

Met vriendelijke groet,
Daan Teijema
Recruiter | Hegeman`,
    created_by_agent: 'communication-agent',
    vacancy_title: 'Senior Bouwkundig Werkvoorbereider Renovatie & Utiliteit',
    candidate_name: 'Sandra Bakker',
    status: 'pending',
    created_at: new Date(Date.now() - 34 * 60 * 1000).toISOString(),
  },

  // ── EMAIL HM UPDATE ───────────────────────────────────────────────────────────
  {
    id: 'hm1',
    type: 'email_hm_update',
    title: 'Wekelijkse update: Pieter van Dam',
    recipient_name: 'Pieter van Dam',
    recipient_email: 'p.vandam@hegeman.nl',
    subject: 'Recruitment update — week 14',
    body: `Beste Pieter,

Hierbij een overzicht van de voortgang op jouw vacatures deze week.

**BIM-coördinator — Amersfoort**
• 4 nieuwe kandidaten · 2 gepland voor telefonisch gesprek
• Top kandidaat: Thomas Hendriks (fit score 8/10)
• Status: 2 in screening, 1 afgewezen, 1 wacht op jouw input

**Kostendeskundige — Amersfoort**
• 2 nieuwe kandidaten · wacht op jouw input over senioriteit
• ❗ Vraag: is er ook ruimte voor een junior/medior kandidaat?

**Senior Ontwikkelmanager — Amersfoort**
• Bureau Yacht heeft interesse — briefing verstuurd na goedkeuring
• Nog geen kandidaten van bureaus ontvangen

Laat me weten als je ergens meer info over wil.

Groeten,
Daan`,
    created_by_agent: 'hm-update-agent',
    vacancy_title: 'Meerdere vacatures',
    candidate_name: null,
    status: 'pending',
    created_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
  },

  // ── BUREAU BRIEFING ───────────────────────────────────────────────────────────
  {
    id: 'ab1',
    type: 'email_agency',
    title: 'Bureau-briefing: Yacht Groep',
    recipient_name: 'Marleen Visser (Yacht)',
    recipient_email: 'marleen.visser@yacht.nl',
    subject: 'Nieuwe opdracht: Senior Ontwikkelmanager — Hegeman Amersfoort',
    body: `Beste Marleen,

Graag briefen we jullie op een nieuwe vacature waar we ondersteuning bij zoeken.

**Functie:** Senior Ontwikkelmanager
**Locatie:** Amersfoort (hybride werken bespreekbaar)
**Dienstverband:** 32-40 uur, vast

**Profiel:**
- HBO/WO Bouwkunde, Civiele Techniek of vergelijkbaar
- Minimaal 8 jaar ervaring in gebiedsontwikkeling of vastgoed
- Ervaring met modulaire en industriële bouwconcepten
- Sterk netwerk in de bouwsector

**Tijdlijn:** We willen graag binnen 4 weken een eerste selectie kunnen presenteren.

Kandidaten kunnen worden aangemeld via ons Recruitee portaal of door een CV te sturen naar recruitment@hegeman.nl.

Met vriendelijke groet,
Daan Teijema
Recruiter | Hegeman`,
    created_by_agent: 'agency-agent',
    vacancy_title: 'Senior Ontwikkelmanager',
    candidate_name: null,
    status: 'pending',
    created_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  },
]

// ─── Type config ──────────────────────────────────────────────────────────────

const typeConfig: Record<ApprovalType, {
  label: string; icon: React.ElementType; color: string; bg: string; approveLabel: string
}> = {
  email_rejection:     { label: 'Afwijzing',        icon: XCircle,    color: 'text-red-600',    bg: 'bg-red-50 border-red-100',    approveLabel: 'Goedkeuren & versturen' },
  email_hm_update:     { label: 'HM-update',        icon: Users,      color: 'text-purple-600', bg: 'bg-purple-50 border-purple-100', approveLabel: 'Goedkeuren & versturen' },
  email_agency:        { label: 'Bureau-briefing',  icon: Send,       color: 'text-amber-600',  bg: 'bg-amber-50 border-amber-100',  approveLabel: 'Goedkeuren & versturen' },
  email_candidate:     { label: 'Kandidaat-mail',   icon: User,       color: 'text-blue-600',   bg: 'bg-blue-50 border-blue-100',   approveLabel: 'Goedkeuren & versturen' },
  email_followup:      { label: 'Follow-up mail',   icon: Mail,       color: 'text-teal-600',   bg: 'bg-teal-50 border-teal-100',   approveLabel: 'Goedkeuren & versturen' },
  content_job_post:    { label: 'Vacaturetekst',    icon: FileText,   color: 'text-green-600',  bg: 'bg-green-50 border-green-100',  approveLabel: 'Goedkeuren & publiceren' },
  content_marketing:   { label: 'Marketing',        icon: Megaphone,  color: 'text-indigo-600', bg: 'bg-indigo-50 border-indigo-100', approveLabel: 'Goedkeuren' },
  sourced_candidate:   { label: 'Sourcing',         icon: Search,     color: 'text-purple-600', bg: 'bg-purple-50 border-purple-100', approveLabel: 'Push naar Recruitee' },
  marketing_plan:      { label: 'Mediaplan fase 1', icon: BarChart2,  color: 'text-orange-600', bg: 'bg-orange-50 border-orange-100', approveLabel: 'Goedkeuren → materiaal maken' },
  marketing_materials: { label: 'Advertenties fase 2', icon: Megaphone, color: 'text-rose-600', bg: 'bg-rose-50 border-rose-100',  approveLabel: 'Goedkeuren → campagnes uitvoeren' },
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 2) return 'zojuist'
  if (mins < 60) return `${mins} minuten geleden`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} uur geleden`
  return `${Math.floor(hrs / 24)} dagen geleden`
}

// ─── Specialized card bodies ──────────────────────────────────────────────────

function MarketingPlanBody({ metadata }: { metadata: Record<string, unknown> }) {
  const channels = metadata['channels'] as Array<{
    name: string; recommended: boolean; budget_per_week: number; audience: string; rationale: string
  }>
  return (
    <div className="p-5 space-y-4 border-t border-slate-100">
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-400 mb-0.5">Strategie</p>
          <p className="text-slate-700">{metadata['plan_summary'] as string}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-400 mb-0.5">Doelgroep</p>
          <p className="text-slate-700">{metadata['target_profile'] as string}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className={clsx('rounded-full px-2.5 py-0.5 text-xs font-semibold',
          metadata['urgency'] === 'hoog' ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600')}>
          Urgentie: {metadata['urgency'] as string}
        </span>
        <span className="text-slate-400 text-xs">{metadata['urgency_reason'] as string}</span>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Kanalen</p>
        {channels.map(ch => (
          <div key={ch.name} className={clsx(
            'flex items-start gap-3 rounded-lg p-3 border',
            ch.recommended ? 'border-green-100 bg-green-50' : 'border-slate-100 bg-slate-50 opacity-60'
          )}>
            <span className={clsx('mt-0.5 text-sm', ch.recommended ? 'text-green-500' : 'text-slate-300')}>
              {ch.recommended ? '✅' : '❌'}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-slate-800">{ch.name}</p>
                {ch.recommended && (
                  <span className="text-xs font-semibold text-green-700 bg-green-100 px-1.5 py-0.5 rounded">
                    €{ch.budget_per_week}/week
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{ch.rationale}</p>
              {ch.recommended && <p className="text-xs text-slate-400 mt-0.5">Doelgroep: {ch.audience}</p>}
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-end pt-2 border-t border-slate-100">
        <span className="text-sm font-bold text-slate-900">
          Totaal: €{metadata['total_budget_per_week'] as number}/week
        </span>
      </div>
    </div>
  )
}

function SourcingCandidatesBody({ metadata, onPushToRecruitee }: {
  metadata: Record<string, unknown>
  onPushToRecruitee: (candidateId: string) => void
}) {
  const [pushed, setPushed] = useState<Set<string>>(new Set())
  const [rejected, setRejected] = useState<Set<string>>(new Set())

  const candidates = metadata['candidates'] as Array<{
    id: string; name: string; title: string; company: string; location: string
    score: number; linkedin: string; email: string | null; pitch: string
  }>

  function push(id: string) {
    setPushed(prev => new Set([...prev, id]))
    onPushToRecruitee(id)
  }
  function reject(id: string) {
    setRejected(prev => new Set([...prev, id]))
  }

  return (
    <div className="border-t border-slate-100">
      <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
        <p className="text-xs text-slate-500">{candidates.length} kandidaten · selecteer wie naar Recruitee gaat</p>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span>{pushed.size} gepushed</span>
          <span>{rejected.size} afgewezen</span>
        </div>
      </div>
      <div className="divide-y divide-slate-50">
        {candidates.map(c => {
          const isPushed = pushed.has(c.id)
          const isRejected = rejected.has(c.id)
          return (
            <div key={c.id} className={clsx(
              'flex items-start gap-4 px-5 py-4 transition-all',
              isPushed && 'bg-green-50',
              isRejected && 'opacity-40'
            )}>
              {/* Score badge */}
              <div className={clsx(
                'flex-shrink-0 h-10 w-10 rounded-xl flex items-center justify-center text-sm font-bold text-white',
                c.score >= 8 ? 'bg-green-500' : c.score >= 6 ? 'bg-blue-500' : 'bg-slate-400'
              )}>
                {c.score}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.title} · {c.company}</p>
                    <p className="text-xs text-slate-400">{c.location}</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {c.linkedin && (
                      <a href={`https://${c.linkedin}`} target="_blank" rel="noopener noreferrer"
                        className="text-blue-500 hover:text-blue-700">
                        <Linkedin size={14} />
                      </a>
                    )}
                    {c.email && (
                      <a href={`mailto:${c.email}`} className="text-slate-400 hover:text-slate-600">
                        <Mail size={14} />
                      </a>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 italic">"{c.pitch}"</p>
              </div>
              {!isPushed && !isRejected && (
                <div className="flex-shrink-0 flex flex-col gap-1.5">
                  <button onClick={() => push(c.id)}
                    className="flex items-center gap-1 rounded-lg bg-green-500 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-green-600 transition-colors whitespace-nowrap">
                    <ArrowRight size={11} />
                    Push →
                  </button>
                  <button onClick={() => reject(c.id)}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 transition-colors">
                    <XCircle size={11} />
                    Skip
                  </button>
                </div>
              )}
              {isPushed && (
                <span className="flex-shrink-0 flex items-center gap-1 text-xs text-green-600 font-medium">
                  <CheckCircle size={13} /> In Recruitee
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Main card ────────────────────────────────────────────────────────────────

function ApprovalCard({ approval, onAction }: {
  approval: Approval
  onAction: (id: string, action: 'approve' | 'reject') => void
}) {
  const [expanded, setExpanded] = useState(approval.type === 'marketing_plan' || approval.type === 'sourced_candidate')
  const [editing, setEditing] = useState(false)
  const [editBody, setEditBody] = useState(approval.body)
  const [editSubject, setEditSubject] = useState(approval.subject ?? '')
  const cfg = typeConfig[approval.type]
  const isEmail = approval.type.startsWith('email')
  const isSpecial = ['marketing_plan', 'marketing_materials', 'sourced_candidate'].includes(approval.type)

  return (
    <div className={clsx('rounded-xl border bg-white overflow-hidden',
      approval.status === 'pending' ? 'border-slate-200' : 'border-slate-100 opacity-60')}>

      {/* Header */}
      <div className="flex items-start gap-4 p-5">
        <div className={clsx('flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border', cfg.bg)}>
          <cfg.icon size={16} className={cfg.color} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={clsx('rounded-full px-2 py-0.5 text-xs font-medium border', cfg.bg, cfg.color)}>
              {cfg.label}
            </span>
            {approval.status === 'pending' && (
              <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700">
                Wacht op goedkeuring
              </span>
            )}
            {approval.type === 'marketing_plan' && (
              <span className="rounded-full bg-blue-50 border border-blue-100 px-2 py-0.5 text-xs text-blue-600 flex items-center gap-1">
                Stap 1/2 <ArrowRight size={10} /> materiaal volgt na goedkeuring
              </span>
            )}
          </div>
          <h3 className="font-semibold text-slate-900">{approval.title}</h3>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            {approval.recipient_email && (
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Mail size={11} /> {approval.recipient_email}
              </span>
            )}
            {approval.vacancy_title && (
              <span className="text-xs text-slate-400">· {approval.vacancy_title}</span>
            )}
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Bot size={11} /> {approval.created_by_agent}
            </span>
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Clock size={11} /> {timeAgo(approval.created_at)}
            </span>
          </div>
        </div>
        <button onClick={() => setExpanded(!expanded)}
          className="flex-shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {/* Expanded body */}
      {expanded && (
        <>
          {/* Marketing plan */}
          {approval.type === 'marketing_plan' && approval.metadata && (
            <MarketingPlanBody metadata={approval.metadata} />
          )}

          {/* Sourced candidates */}
          {approval.type === 'sourced_candidate' && approval.metadata && (
            <SourcingCandidatesBody
              metadata={approval.metadata}
              onPushToRecruitee={(cid) => console.log('push candidate', cid)}
            />
          )}

          {/* Email types */}
          {isEmail && (
            <div className="px-5 pb-4 border-t border-slate-100">
              {approval.subject && (
                <div className="mt-3 mb-2">
                  {editing ? (
                    <input value={editSubject} onChange={e => setEditSubject(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-400" />
                  ) : (
                    <p className="text-sm font-medium text-slate-700">
                      <span className="text-slate-400 font-normal">Onderwerp: </span>{editSubject}
                    </p>
                  )}
                </div>
              )}
              {editing ? (
                <textarea value={editBody} onChange={e => setEditBody(e.target.value)} rows={12}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 font-mono focus:outline-none focus:ring-2 focus:ring-orange-400 resize-y" />
              ) : (
                <pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans leading-relaxed bg-slate-50 rounded-lg p-4 border border-slate-100 max-h-64 overflow-y-auto">
                  {editBody}
                </pre>
              )}
            </div>
          )}
        </>
      )}

      {/* Actions */}
      {approval.status === 'pending' && (
        <div className="flex items-center gap-2 px-5 py-3 border-t border-slate-100 bg-slate-50">
          {approval.type !== 'sourced_candidate' && (
            <button onClick={() => onAction(approval.id, 'approve')}
              className="flex items-center gap-1.5 rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-green-600 transition-colors">
              <CheckCircle size={14} />
              {cfg.approveLabel}
            </button>
          )}
          {isEmail && (
            <button onClick={() => { setExpanded(true); setEditing(!editing) }}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
              <Pencil size={14} />
              {editing ? 'Klaar' : 'Bewerken'}
            </button>
          )}
          <button onClick={() => onAction(approval.id, 'reject')}
            className="ml-auto flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-500 hover:bg-red-50 transition-colors">
            <XCircle size={14} />
            Afwijzen
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<Approval[]>(MOCK_APPROVALS)
  const [filter, setFilter] = useState<'all' | ApprovalType>('all')

  const pending = approvals.filter(a => a.status === 'pending')
  const processed = approvals.filter(a => a.status !== 'pending')
  const filtered = filter === 'all' ? pending : pending.filter(a => a.type === filter)

  function handleAction(id: string, action: 'approve' | 'reject') {
    setApprovals(prev => prev.map(a => {
      if (a.id !== id) return a
      const newStatus: ApprovalStatus = action === 'approve' ? 'sent' : 'rejected'
      return { ...a, status: newStatus }
    }))
    // TODO: supabase.from('approvals').update({ status, reviewed_at }).eq('id', id)
    // TODO: if marketing_plan approved → trigger runMarketingMaterials()
    // TODO: if marketing_materials approved → trigger campaign execution (Meta API, etc.)
    // TODO: if email approved → trigger Power Automate send webhook
  }

  const typeFilters = [
    { key: 'all', label: 'Alles' },
    { key: 'marketing_plan', label: 'Mediaplan' },
    { key: 'marketing_materials', label: 'Advertenties' },
    { key: 'sourced_candidate', label: 'Sourcing' },
    { key: 'email_rejection', label: 'Afwijzingen' },
    { key: 'email_hm_update', label: 'HM-updates' },
    { key: 'email_agency', label: 'Bureaus' },
    { key: 'email_candidate', label: 'Kandidaat-mails' },
  ] as const

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Goedkeuringen</h1>
        <p className="text-slate-500 text-sm mt-1">
          {pending.length} items wachten op jouw review — agents handelen nooit zelfstandig
        </p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1.5 flex-wrap mb-6">
        {typeFilters.map(({ key, label }) => (
          <button key={key} onClick={() => setFilter(key as typeof filter)}
            className={clsx('rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
              filter === key ? 'bg-orange-500 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50')}>
            {label}
            {key !== 'all' && (
              <span className="ml-1.5 opacity-60">{pending.filter(a => a.type === key).length || ''}</span>
            )}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-16 text-center">
          <CheckCircle size={32} className="mx-auto text-green-400 mb-3" />
          <p className="text-slate-600 font-medium">Alles goedgekeurd</p>
          <p className="text-slate-400 text-sm mt-1">Geen openstaande goedkeuringen</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(a => <ApprovalCard key={a.id} approval={a} onAction={handleAction} />)}
        </div>
      )}

      {processed.length > 0 && (
        <div className="mt-10">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">Eerder verwerkt</h2>
          <div className="space-y-2 opacity-70">
            {processed.map(a => <ApprovalCard key={a.id} approval={a} onAction={handleAction} />)}
          </div>
        </div>
      )}
    </div>
  )
}
