'use client'

import { useState } from 'react'
import {
  CheckCircle, Circle, Clock, AlertCircle, ChevronDown, ChevronUp,
  Database, Server, Webhook, Mail, Search, Megaphone, Settings,
  Shield, Bot, Zap, Code2, Globe, Lock, BarChart2, ExternalLink
} from 'lucide-react'
import clsx from 'clsx'

// ─── Types ────────────────────────────────────────────────────────────────────

type TaskStatus = 'done' | 'ready' | 'blocked' | 'later'
type Effort = 'klein' | 'middel' | 'groot'

interface Task {
  id: string
  title: string
  description: string
  status: TaskStatus
  effort: Effort
  blocker?: string
  link?: string
  technical?: string
}

interface Phase {
  id: string
  number: number
  title: string
  subtitle: string
  icon: React.ElementType
  color: string
  bg: string
  border: string
  tasks: Task[]
}

// ─── Roadmap data ─────────────────────────────────────────────────────────────

const phases: Phase[] = [
  {
    id: 'foundation',
    number: 1,
    title: 'Fundament',
    subtitle: 'Infrastructuur op orde — alles staat klaar om live te gaan',
    icon: Database,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    tasks: [
      {
        id: 'f1',
        title: 'Supabase project + schema deployed',
        description: 'Project knagzemkqtjuenlmkeff aangemaakt, schema.sql uitgevoerd. Alle tabellen (candidates, vacancies, approvals, tasks, agent_activity, insights) staan klaar.',
        status: 'done',
        effort: 'klein',
      },
      {
        id: 'f2',
        title: 'Dashboard live op Vercel',
        description: 'Next.js dashboard deployed op hegeman-agent-dashboard.vercel.app. Supabase anon key en URL zijn ingesteld als Vercel env vars. Mock data toont hoe het systeem eruitziet.',
        status: 'done',
        effort: 'klein',
      },
      {
        id: 'f3',
        title: 'GitHub repo opgezet',
        description: 'Code staat op github.com/daanteijema-beep/agent-hegeman. Vercel deploys automatisch bij elke push naar master.',
        status: 'done',
        effort: 'klein',
      },
      {
        id: 'f4',
        title: 'SUPABASE_SERVICE_ROLE_KEY toevoegen aan Vercel',
        description: 'De service role key (niet de anon key) in Vercel env vars zetten voor server-side agent operaties. Te vinden in: Supabase Dashboard → Project Settings → API → service_role.',
        status: 'ready',
        effort: 'klein',
        technical: 'Vercel → hegeman-agent-dashboard → Settings → Environment Variables → Add: SUPABASE_SERVICE_ROLE_KEY',
      },
      {
        id: 'f5',
        title: 'Webhook server deployen op Vercel (tweede project)',
        description: 'De Hono webhook server deployen als tweede Vercel project vanuit dezelfde GitHub repo. Geeft een publieke URL voor Recruitee webhooks. Gratis op Vercel hobby plan.',
        status: 'ready',
        effort: 'middel',
        technical: 'vercel.com → New Project → Import agent-hegeman repo → Root Directory: . (root, niet dashboard/) → stel alle env vars in: RECRUITEE_*, ANTHROPIC_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY',
      },
      {
        id: 'f6',
        title: 'Recruitee API token + webhook configureren',
        description: 'API token aanmaken in Recruitee en instellen als Vercel env var. Webhook URL instellen naar de Vercel server. Events: candidate_created, candidate_moved, job_published.',
        status: 'blocked',
        effort: 'klein',
        blocker: 'Wacht op webhook server deploy (f5)',
        technical: 'Recruitee → Settings → API Tokens → Create. Daarna: Settings → Webhooks → Add → URL: https://[vercel-server-url]/webhook/recruitee. Sla secret op als RECRUITEE_WEBHOOK_SECRET.',
      },
      {
        id: 'f7',
        title: 'Setup agent draaien (POST /agents/setup)',
        description: 'Eénmalig de setup agent aanroepen. Importeert alle bestaande Recruitee vacatures naar Supabase, controleert pipeline stages, vlagt ontbrekende HM-contacten.',
        status: 'blocked',
        effort: 'klein',
        blocker: 'Wacht op Vercel server + Recruitee koppeling (f5 + f6)',
        technical: 'curl -X POST https://[vercel-server-url]/agents/setup -H "Content-Type: application/json" -d \'{"mode":"full"}\'',
      },
    ],
  },
  {
    id: 'core-agents',
    number: 2,
    title: 'Core agents live',
    subtitle: 'Intake, communicatie en goedkeuringsflow echt werkend',
    icon: Bot,
    color: 'text-green-600',
    bg: 'bg-green-50',
    border: 'border-green-200',
    tasks: [
      {
        id: 'ca1',
        title: 'ANTHROPIC_API_KEY instellen in Railway',
        description: 'Claude Sonnet 4.6 en Haiku 4.5 zijn het brein achter alle agents. API key ophalen bij Anthropic en instellen als Railway env var.',
        status: 'ready',
        effort: 'klein',
        link: 'https://console.anthropic.com/settings/keys',
      },
      {
        id: 'ca2',
        title: 'Intake agent end-to-end testen',
        description: 'Test: maak een kandidaat aan in Recruitee → webhook → intake agent scoort → note zichtbaar op kandidaatprofiel → taak aangemaakt in dashboard. Controleer Railway logs.',
        status: 'blocked',
        effort: 'klein',
        blocker: 'Wacht op fundament (f6 + f7) + Anthropic key (ca1)',
      },
      {
        id: 'ca3',
        title: 'Power Automate flow bouwen voor HM e-mails',
        description: 'De HM-update agent stuurt updates via Outlook. Bouwen in Power Automate: HTTP trigger → Outlook → Send email namens Daan. URL instellen als POWER_AUTOMATE_EMAIL_WEBHOOK_URL in Railway.',
        status: 'ready',
        effort: 'middel',
        technical: 'Power Automate → New Flow → "When an HTTP request is received" → Outlook "Send an email" → body: triggerBody(). Kopieer de trigger URL naar Railway env vars.',
      },
      {
        id: 'ca4',
        title: 'Approval knoppen werkend maken in dashboard',
        description: 'Goedkeuren/afwijzen knoppen schrijven naar Supabase en triggeren de vervolgactie (e-mail versturen, kandidaat pushen naar Recruitee). Dashboard API routes aanmaken.',
        status: 'blocked',
        effort: 'middel',
        blocker: 'Wacht op echte data in Supabase (ca2)',
        technical: 'dashboard/src/app/api/approvals/[id]/route.ts: PATCH approval status → trigger action via Railway webhook of direct Recruitee API',
      },
      {
        id: 'ca5',
        title: 'Dashboard wires koppelen aan Supabase',
        description: 'Mock data vervangen door echte Supabase queries zodra de agents data produceren. Pagina\'s: approvals, tasks, activity, vacancies, analytics.',
        status: 'blocked',
        effort: 'groot',
        blocker: 'Wacht op echte agent-data (ca2 + ca4)',
        technical: 'Per pagina: MOCK_... arrays vervangen door useEffect + supabase.from(...).select(). Realtime subscriptions voor live updates.',
      },
      {
        id: 'ca6',
        title: 'Wekelijkse HM-update cron instellen',
        description: 'Elke maandag om 09:00 stuurt de HM-update agent een samenvatting per hiring manager. Instellen als Railway cron.',
        status: 'blocked',
        effort: 'klein',
        blocker: 'Wacht op Power Automate (ca3) + fundament',
        technical: 'Vercel crons zijn al geconfigureerd in vercel.json (maandag 08:00 insights, 09:00 hm-update). Worden automatisch actief na deploy.',
      },
    ],
  },
  {
    id: 'sourcing',
    number: 3,
    title: 'Outbound sourcing live',
    subtitle: 'Automatisch kandidaten vinden via Apollo.io + talent rediscovery',
    icon: Search,
    color: 'text-purple-600',
    bg: 'bg-purple-50',
    border: 'border-purple-200',
    tasks: [
      {
        id: 's1',
        title: 'Apollo.io API key instellen',
        description: 'API key kopiëren uit Apollo.io account en instellen als APOLLO_API_KEY in Railway. Apollo is de bron voor outbound kandidaatprofielen.',
        status: 'ready',
        effort: 'klein',
        link: 'https://app.apollo.io/#/settings/integrations/api',
      },
      {
        id: 's2',
        title: 'Sourcing agent testen op één vacature',
        description: 'Handmatig triggeren voor één Hegeman vacature (bijv. Werkvoorbereider Civiel). Claude genereert zoekstrategie → Apollo geeft 25 profielen → Haiku scoort → top matches verschijnen in approval queue.',
        status: 'blocked',
        effort: 'klein',
        blocker: 'Wacht op fundament (f6) + Apollo key (s1)',
        technical: 'curl -X POST https://[railway-url]/agents/sourcing -d \'{"vacancyId":"[supabase-vacancy-id]"}\'',
      },
      {
        id: 's3',
        title: 'Talent rediscovery testen bij vacaturepublicatie',
        description: 'Bij job_published triggert de rediscovery agent automatisch: kijkt naar kandidaten ≥5/10 uit de afgelopen 2 jaar en matcht ze op de nieuwe vacature. Meest waardevol voor werkvoorbereiders.',
        status: 'blocked',
        effort: 'klein',
        blocker: 'Wacht op fundament + echte kandidaten in Supabase',
      },
      {
        id: 's4',
        title: '"Push naar Recruitee" knop in sourcing approvals',
        description: 'Goedgekeurde sourcing kandidaten met één klik aanmaken in Recruitee. Dashboard API route aanmaken die createCandidate() aanroept via Recruitee API.',
        status: 'blocked',
        effort: 'middel',
        blocker: 'Wacht op approval flow (ca4)',
        technical: 'dashboard/src/app/api/sourcing/push/route.ts → recruitee.createCandidate() → update approval.status = "sent"',
      },
    ],
  },
  {
    id: 'marketing',
    number: 4,
    title: 'Marketing live',
    subtitle: 'Automatische mediaplanning + advertentie-uitvoering',
    icon: Megaphone,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    tasks: [
      {
        id: 'm1',
        title: 'Marketing fase 1 testen (mediaplan bij publicatie)',
        description: 'Bij elke job_published maakt de marketing agent een mediaplan met kanaaladvies + budget. Test met het publiceren van een Hegeman vacature in Recruitee.',
        status: 'blocked',
        effort: 'klein',
        blocker: 'Wacht op fundament (f6) + Anthropic key (ca1)',
      },
      {
        id: 'm2',
        title: 'Marketing fase 2 testen (advertentiemateriaal)',
        description: 'Na goedkeuring mediaplan genereert agent automatisch ad copy, LinkedIn post, Indeed-tekst en interne referral e-mail. Review in dashboard approval card.',
        status: 'blocked',
        effort: 'klein',
        blocker: 'Wacht op m1 + approval flow (ca4)',
      },
      {
        id: 'm3',
        title: 'Interne referral automatiseren via Power Automate',
        description: 'Bij goedkeuring fase 2 stuurt een Power Automate flow de referral-mail naar alle Hegeman medewerkers via Outlook.',
        status: 'blocked',
        effort: 'klein',
        blocker: 'Wacht op ca3 + m2',
      },
      {
        id: 'm4',
        title: 'Meta Ads API koppelen',
        description: 'Na goedkeuring advertentiemateriaal automatisch een Meta campagne aanmaken. Vereist Meta Business Manager API access.',
        status: 'later',
        effort: 'groot',
        technical: 'META_ACCESS_TOKEN + META_AD_ACCOUNT_ID in Railway. lib/meta.ts bouwen: campaign + adset + ad create endpoints.',
        link: 'https://developers.facebook.com/docs/marketing-apis',
      },
      {
        id: 'm5',
        title: 'Canva API voor visuele vacature-assets',
        description: 'Vacature-afbeeldingen automatisch genereren in Canva op basis van brand kit template. Slaat visuele assets op per vacature.',
        status: 'later',
        effort: 'groot',
        technical: 'CANVA_API_KEY in Railway. lib/canva.ts: template invullen met vacaturetitel + locatie + Hegeman branding.',
        link: 'https://www.canva.com/developers',
      },
    ],
  },
  {
    id: 'settings',
    number: 5,
    title: 'Instellingen & beheer',
    subtitle: 'Alles instelbaar zonder in de code te gaan',
    icon: Settings,
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    tasks: [
      {
        id: 'st1',
        title: 'Agents-pagina aanklikbaar maken',
        description: 'Elke agent in /agents krijgt een detailpagina: aan/uit toggle, scoredrempel instellen, skill-prompt bekijken + aanpassen, recente activiteit.',
        status: 'ready',
        effort: 'groot',
        technical: 'Vertrekt vanuit AgentDetailLayout.tsx. Agent config lezen/schrijven via Supabase agent_config tabel (al aangemaakt in schema).',
      },
      {
        id: 'st2',
        title: 'Bureau beheer pagina',
        description: 'Bureaus toevoegen, bewerken, specialisaties toewijzen. Agency agent laadt bureauprofiel in bij briefing opstellen. Nu hardcoded in brandKit.ts.',
        status: 'ready',
        effort: 'middel',
      },
      {
        id: 'st3',
        title: 'Hiring manager contacten beheren',
        description: 'Per vacature een HM-naam + e-mailadres koppelen. Nu onmogelijk zonder directe Supabase SQL. Aparte beheerpagina bouwen.',
        status: 'ready',
        effort: 'middel',
      },
      {
        id: 'st4',
        title: 'Brand kit beheerpagina',
        description: 'Logo uploaden, bedrijfskleuren instellen, toon/USPs aanpassen. Marketing agent laadt dit in bij elke campagne. Nu hardcoded in src/lib/brandKit.ts.',
        status: 'blocked',
        effort: 'middel',
        blocker: 'Wacht op Supabase service role key (f4)',
        technical: 'Supabase Storage voor logo. brand_kit tabel al aangemaakt. Dashboard form schrijft naar brand_kit tabel.',
      },
    ],
  },
  {
    id: 'production',
    number: 6,
    title: 'Productie-klaar',
    subtitle: 'Beveiliging, monitoring en meerdere gebruikers',
    icon: Shield,
    color: 'text-slate-600',
    bg: 'bg-slate-50',
    border: 'border-slate-200',
    tasks: [
      {
        id: 'p1',
        title: 'Dashboard wachtwoord instellen',
        description: 'Dashboard is nu publiek toegankelijk. Vercel Password Protection instellen zodat alleen Hegeman-gebruikers erin kunnen.',
        status: 'ready',
        effort: 'klein',
        technical: 'Vercel → hegeman-agent-dashboard → Settings → Deployment Protection → Password Protection → stel een wachtwoord in.',
      },
      {
        id: 'p2',
        title: 'Custom domein koppelen',
        description: 'Dashboard een herkenbaar adres geven, bijv. agent.hegeman.nl of recruitment.hegeman.nl. Vercel maakt het SSL-certificaat automatisch aan.',
        status: 'ready',
        effort: 'klein',
        technical: 'Vercel → hegeman-agent-dashboard → Settings → Domains → Add → voeg DNS CNAME record toe bij je domeinhoster.',
      },
      {
        id: 'p3',
        title: 'Error monitoring instellen (Sentry)',
        description: 'Automatische melding als een agent crasht of een webhook mislukt. Koppelen aan zowel Railway (backend) als Vercel (dashboard).',
        status: 'later',
        effort: 'middel',
        link: 'https://sentry.io',
      },
      {
        id: 'p4',
        title: 'Collega toegang via Supabase Auth',
        description: 'Andere recruiters of managers toegang geven met eigen login. Supabase Auth toevoegen met uitnodigingen per e-mail. Nu werkt het systeem voor één gebruiker (Daan).',
        status: 'later',
        effort: 'groot',
      },
      {
        id: 'p5',
        title: 'GDPR: automatische data-opruiming',
        description: 'Kandidaatdata ouder dan 12 maanden automatisch verwijderen. Vercel cron job die maandelijks draait.',
        status: 'later',
        effort: 'middel',
        technical: 'dashboard/src/app/api/cron/gdpr/route.ts → vercel.json cron: "0 0 1 * *"',
      },
    ],
  },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

const statusConfig = {
  done:    { label: 'Klaar',     icon: CheckCircle, color: 'text-green-500',  bg: 'bg-green-50 border-green-100',  dot: 'bg-green-400' },
  ready:   { label: 'Klaar om te starten', icon: Zap,         color: 'text-blue-500',   bg: 'bg-blue-50 border-blue-100',    dot: 'bg-blue-400' },
  blocked: { label: 'Geblokkeerd', icon: AlertCircle, color: 'text-orange-500', bg: 'bg-orange-50 border-orange-100', dot: 'bg-orange-400' },
  later:   { label: 'Later',     icon: Clock,       color: 'text-slate-400',  bg: 'bg-slate-50 border-slate-200',  dot: 'bg-slate-300' },
}

const effortConfig = {
  klein:  { label: '~1 uur',  color: 'text-green-600 bg-green-50' },
  middel: { label: '~halve dag', color: 'text-amber-600 bg-amber-50' },
  groot:  { label: '~1-2 dagen', color: 'text-red-600 bg-red-50' },
}

function TaskRow({ task }: { task: Task }) {
  const [open, setOpen] = useState(false)
  const sc = statusConfig[task.status]
  const ec = effortConfig[task.effort]

  return (
    <div className={clsx('rounded-lg border transition-all', task.status === 'done' ? 'opacity-60' : '')}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-start gap-3 w-full p-4 text-left hover:bg-slate-50/50 transition-colors rounded-lg"
      >
        <sc.icon size={16} className={`${sc.color} mt-0.5 flex-shrink-0`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className={clsx('text-sm font-medium', task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-800')}>
              {task.title}
            </p>
            <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${ec.color}`}>
              {ec.label}
            </span>
            <span className={clsx('text-xs px-2 py-0.5 rounded-full border font-medium', sc.bg, sc.color)}>
              {sc.label}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{task.description}</p>
        </div>
        {open ? <ChevronUp size={14} className="text-slate-300 flex-shrink-0 mt-0.5" /> : <ChevronDown size={14} className="text-slate-300 flex-shrink-0 mt-0.5" />}
      </button>

      {open && (
        <div className="px-4 pb-4 pt-0 space-y-2 border-t border-slate-100">
          <p className="text-sm text-slate-600 mt-3">{task.description}</p>
          {task.blocker && (
            <div className="flex items-start gap-2 rounded-lg bg-orange-50 border border-orange-100 px-3 py-2">
              <AlertCircle size={13} className="text-orange-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-orange-700"><span className="font-medium">Geblokkeerd door:</span> {task.blocker}</p>
            </div>
          )}
          {task.technical && (
            <div className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
              <Code2 size={13} className="text-slate-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-slate-600 font-mono leading-relaxed">{task.technical}</p>
            </div>
          )}
          {task.link && (
            <a href={task.link} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-blue-500 hover:underline">
              <ExternalLink size={11} /> {task.link}
            </a>
          )}
        </div>
      )}
    </div>
  )
}

function PhaseCard({ phase, defaultOpen = false }: { phase: Phase; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const done = phase.tasks.filter(t => t.status === 'done').length
  const ready = phase.tasks.filter(t => t.status === 'ready').length
  const total = phase.tasks.length
  const pct = Math.round((done / total) * 100)

  return (
    <div className={clsx('rounded-xl border bg-white overflow-hidden', phase.border)}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-start gap-4 w-full p-5 text-left hover:bg-slate-50/30 transition-colors"
      >
        <div className={clsx('h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0', phase.bg)}>
          <phase.icon size={20} className={phase.color} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-xs font-bold text-slate-400">FASE {phase.number}</span>
            <h3 className="font-bold text-slate-900">{phase.title}</h3>
          </div>
          <p className="text-sm text-slate-500">{phase.subtitle}</p>
          <div className="flex items-center gap-3 mt-2">
            <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden max-w-32">
              <div className="h-full rounded-full bg-orange-400 transition-all" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs text-slate-400">{done}/{total} klaar</span>
            {ready > 0 && (
              <span className="text-xs text-blue-500 font-medium">{ready} klaar om te starten</span>
            )}
          </div>
        </div>
        {open ? <ChevronUp size={16} className="text-slate-300 mt-1" /> : <ChevronDown size={16} className="text-slate-300 mt-1" />}
      </button>

      {open && (
        <div className="px-5 pb-5 border-t border-slate-100 pt-4 space-y-2">
          {phase.tasks.map(task => <TaskRow key={task.id} task={task} />)}
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function RoadmapPage() {
  const allTasks = phases.flatMap(p => p.tasks)
  const done = allTasks.filter(t => t.status === 'done').length
  const ready = allTasks.filter(t => t.status === 'ready').length
  const blocked = allTasks.filter(t => t.status === 'blocked').length
  const later = allTasks.filter(t => t.status === 'later').length
  const total = allTasks.length

  return (
    <div className="p-8 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Roadmap</h1>
        <p className="text-slate-500 text-sm mt-1">
          Van mock dashboard naar volledig werkend recruitment agent platform — {total} taken in 6 fases
        </p>
      </div>

      {/* Progress overview */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-8">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-slate-700">Voortgang</p>
          <p className="text-sm text-slate-500">{done}/{total} taken voltooid</p>
        </div>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden mb-4">
          <div className="h-full rounded-full bg-orange-400 transition-all" style={{ width: `${Math.round((done / total) * 100)}%` }} />
        </div>
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Klaar', value: done, color: 'text-green-500', bg: 'bg-green-50' },
            { label: 'Klaar om te starten', value: ready, color: 'text-blue-500', bg: 'bg-blue-50' },
            { label: 'Geblokkeerd', value: blocked, color: 'text-orange-500', bg: 'bg-orange-50' },
            { label: 'Later', value: later, color: 'text-slate-400', bg: 'bg-slate-50' },
          ].map(s => (
            <div key={s.label} className={clsx('rounded-lg p-3 text-center', s.bg)}>
              <p className={clsx('text-xl font-bold', s.color)}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Next steps callout */}
      <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 mb-8">
        <p className="text-sm font-semibold text-blue-800 mb-2">⚡ Volgende stappen om live te gaan</p>
        <ol className="space-y-1.5">
          {[
            { step: 'Supabase service_role key toevoegen in Vercel (fase 1, f4) — 2 min', done: false },
            { step: 'Railway account aanmaken, webhook server deployen + alle API keys instellen (fase 1, f5) — 30 min', done: false },
            { step: 'Recruitee API token + webhook URL instellen (fase 1, f6) — 5 min', done: false },
            { step: 'Setup agent aanroepen: POST /agents/setup (fase 1, f7) — 1 min', done: false },
            { step: 'Test: maak kandidaat aan in Recruitee → check Railway logs + dashboard (fase 2, ca2)', done: false },
            { step: 'Daarna: agents draaien automatisch. Approval knoppen wiren, dashboard live data (fase 2, ca4 + ca5)', done: false },
          ].map(({ step, done }, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-blue-700">
              <span className={`flex-shrink-0 font-bold mt-0.5 ${done ? 'text-green-500' : ''}`}>{done ? '✓' : `${i + 1}.`}</span>
              <span className={`text-xs px-1.5 py-0.5 rounded ${done ? 'bg-green-100 text-green-700 line-through' : 'bg-blue-100'}`}>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Phases */}
      <div className="space-y-4">
        {phases.map((phase, i) => (
          <PhaseCard key={phase.id} phase={phase} defaultOpen={i === 0} />
        ))}
      </div>

      {/* Footer note */}
      <div className="mt-8 rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-start gap-3">
        <Globe size={15} className="text-slate-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-slate-500">
          Dashboard live op <a href="https://hegeman-agent-dashboard.vercel.app" target="_blank" rel="noopener noreferrer" className="text-orange-500 hover:underline">hegeman-agent-dashboard.vercel.app</a> ·
          Code op <a href="https://github.com/daanteijema-beep/agent-hegeman" target="_blank" rel="noopener noreferrer" className="text-orange-500 hover:underline">github.com/daanteijema-beep/agent-hegeman</a> ·
          Webhook server: tweede Vercel project (fase 1, f5) · Supabase: knagzemkqtjuenlmkeff
        </p>
      </div>
    </div>
  )
}
