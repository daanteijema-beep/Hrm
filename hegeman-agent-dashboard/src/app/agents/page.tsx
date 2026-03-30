import Link from 'next/link'
import { Bot, Zap, CheckCircle, Clock, AlertCircle, ChevronRight, Play, Pause } from 'lucide-react'

const agents = [
  {
    id: 'intake',
    label: 'Intake Agent',
    description: 'Scoort nieuwe kandidaten automatisch zodra ze binnenkomen in Recruitee. Voegt een gestructureerde note toe en maakt een recruiter-taak aan bij hoge fit.',
    trigger: 'Kandidaat aangemeld in Recruitee',
    triggerType: 'webhook',
    status: 'active',
    actionsToday: 8,
    lastRun: '5 minuten geleden',
    approvalRate: 92,
    color: 'blue',
    steps: ['Webhook ontvangen', 'Kandidaat ophalen', 'Claude scoring', 'Note Recruitee', 'Taak aanmaken'],
  },
  {
    id: 'communication',
    label: 'Communicatie Agent',
    description: 'Stelt e-mails op voor elke fase in het wervingsproces — van ontvangstbevestiging tot uitnodiging en afwijzing. Stuurt alleen ontvangstbevestigingen automatisch.',
    trigger: 'Kandidaat verplaatst naar nieuwe fase',
    triggerType: 'webhook',
    status: 'active',
    actionsToday: 5,
    lastRun: '14 minuten geleden',
    approvalRate: 88,
    color: 'green',
    steps: ['Fase-trigger', 'Template kiezen', 'Claude draft', 'Approval queue', 'Versturen'],
  },
  {
    id: 'sourcing',
    label: 'Sourcing Agent',
    description: 'Zoekt actief passieve kandidaten via Apollo.io zodra een vacature wordt gepubliceerd. Matcht op functie, sector, locatie en senioriteit. Top kandidaten verschijnen in de approval queue.',
    trigger: 'Vacature gepubliceerd in Recruitee',
    triggerType: 'webhook',
    status: 'active',
    actionsToday: 3,
    lastRun: '1 uur geleden',
    approvalRate: 71,
    color: 'purple',
    steps: ['Vacature gepubliceerd', 'Zoekstrategie (Claude)', 'Apollo.io search', 'Kandidaten scoren', 'Approval queue'],
  },
  {
    id: 'marketing',
    label: 'Marketing Agent',
    description: 'Stelt een marketingadvies op bij elke nieuwe vacature: welke kanalen, welk budget, welke boodschap. Na goedkeuring: campagnes aanmaken op Meta, Google of Indeed.',
    trigger: 'Vacature gepubliceerd in Recruitee',
    triggerType: 'webhook',
    status: 'idle',
    actionsToday: 0,
    lastRun: 'Nog niet actief',
    approvalRate: null,
    color: 'orange',
    steps: ['Vacature gepubliceerd', 'Kanaaladvies (Claude)', 'Approval queue', 'Campagnes aanmaken', 'Rapportage'],
  },
  {
    id: 'hm-update',
    label: 'HM Update Agent',
    description: 'Stuurt hiring managers wekelijks een overzicht van hun vacatures: hoeveel kandidaten, in welke fase, wat de volgende actie is. Altijd ter goedkeuring voordat het verstuurd wordt.',
    trigger: 'Wekelijks (elke maandag 09:00)',
    triggerType: 'cron',
    status: 'idle',
    actionsToday: 1,
    lastRun: 'Maandag 09:00',
    approvalRate: 95,
    color: 'amber',
    steps: ['Weekelijkse cron', 'Vacatures ophalen', 'Kandidaatstatus per vacature', 'Overzicht opstellen', 'Approval queue'],
  },
  {
    id: 'agency',
    label: 'Bureau Agent',
    description: 'Brieft uitzend- en wervingsbureaus zodra een vacature die bij hen past online gaat. Verwerkt ook inkomende CV\'s van bureaus en voegt ze toe aan Recruitee.',
    trigger: 'Vacature gepubliceerd in Recruitee',
    triggerType: 'webhook',
    status: 'active',
    actionsToday: 2,
    lastRun: '2 uur geleden',
    approvalRate: 85,
    color: 'rose',
    steps: ['Vacature gepubliceerd', 'Bureaus matchen', 'Briefing opstellen', 'Approval queue', 'Inkomende CV\'s verwerken'],
  },
  {
    id: 'insights',
    label: 'Insights Agent',
    description: 'Analyseert wekelijks de gezondheid van alle pipelines: waar zitten bottlenecks, welke vacatures stagneren, wat is de aanbevolen actie per vacature.',
    trigger: 'Wekelijks (elke maandag 08:00)',
    triggerType: 'cron',
    status: 'idle',
    actionsToday: 0,
    lastRun: 'Maandag 08:00',
    approvalRate: null,
    color: 'cyan',
    steps: ['Weekelijkse cron', 'Alle pipelines ophalen', 'Claude analyse', 'Bottlenecks identificeren', 'Rapport versturen'],
  },
  {
    id: 'rediscovery',
    label: 'Herontdekking Agent',
    description: 'Matcht nieuwe vacatures aan vroegere kandidaten die eerder afgewezen of gearchiveerd zijn. Stelt gepersonaliseerde re-engagement e-mails op voor veelbelovende matches.',
    trigger: 'Vacature gepubliceerd in Recruitee',
    triggerType: 'webhook',
    status: 'idle',
    actionsToday: 0,
    lastRun: 'Nog niet actief',
    approvalRate: null,
    color: 'teal',
    steps: ['Vacature gepubliceerd', 'Archief doorzoeken', 'Matches scoren', 'Re-engagement draft', 'Approval queue'],
  },
]

const colorMap: Record<string, { dot: string; bg: string; text: string; border: string; badge: string }> = {
  blue:   { dot: 'bg-blue-500',   bg: 'bg-blue-50',   text: 'text-blue-700',   border: 'border-blue-100', badge: 'bg-blue-100 text-blue-700' },
  green:  { dot: 'bg-green-500',  bg: 'bg-green-50',  text: 'text-green-700',  border: 'border-green-100', badge: 'bg-green-100 text-green-700' },
  purple: { dot: 'bg-purple-500', bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-100', badge: 'bg-purple-100 text-purple-700' },
  orange: { dot: 'bg-orange-500', bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-100', badge: 'bg-orange-100 text-orange-700' },
  amber:  { dot: 'bg-amber-500',  bg: 'bg-amber-50',  text: 'text-amber-700',  border: 'border-amber-100', badge: 'bg-amber-100 text-amber-700' },
  rose:   { dot: 'bg-rose-500',   bg: 'bg-rose-50',   text: 'text-rose-700',   border: 'border-rose-100', badge: 'bg-rose-100 text-rose-700' },
  cyan:   { dot: 'bg-cyan-500',   bg: 'bg-cyan-50',   text: 'text-cyan-700',   border: 'border-cyan-100', badge: 'bg-cyan-100 text-cyan-700' },
  teal:   { dot: 'bg-teal-500',   bg: 'bg-teal-50',   text: 'text-teal-700',   border: 'border-teal-100', badge: 'bg-teal-100 text-teal-700' },
}

export default function AgentsPage() {
  const activeCount = agents.filter(a => a.status === 'active').length
  const totalToday = agents.reduce((sum, a) => sum + a.actionsToday, 0)

  return (
    <div className="p-8 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Agents</h1>
        <p className="text-slate-500 text-sm mt-1">Overzicht van alle recruitment agents — klik op een agent voor details en instellingen</p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-green-50 flex items-center justify-center">
            <CheckCircle size={18} className="text-green-500" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{activeCount}</p>
            <p className="text-xs text-slate-500">Agents actief</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-blue-50 flex items-center justify-center">
            <Zap size={18} className="text-blue-500" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{totalToday}</p>
            <p className="text-xs text-slate-500">Acties vandaag</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-slate-50 flex items-center justify-center">
            <Bot size={18} className="text-slate-500" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{agents.length}</p>
            <p className="text-xs text-slate-500">Agents totaal</p>
          </div>
        </div>
      </div>

      {/* Agent cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {agents.map((agent) => {
          const c = colorMap[agent.color]!
          return (
            <Link
              key={agent.id}
              href={`/agents/${agent.id}`}
              className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-all group"
            >
              {/* Top row */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`h-10 w-10 rounded-xl ${c.bg} ${c.border} border flex items-center justify-center`}>
                    <Bot size={18} className={c.text} />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{agent.label}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={`h-1.5 w-1.5 rounded-full ${agent.status === 'active' ? 'bg-green-400 animate-pulse' : 'bg-slate-300'}`} />
                      <span className="text-xs text-slate-400">{agent.status === 'active' ? 'Actief' : 'Idle'}</span>
                    </div>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:text-slate-400 transition-colors mt-1" />
              </div>

              {/* Description */}
              <p className="text-sm text-slate-600 mb-4 line-clamp-2">{agent.description}</p>

              {/* Workflow steps */}
              <div className="flex items-center gap-1 mb-4 overflow-hidden">
                {agent.steps.map((step, i) => (
                  <div key={i} className="flex items-center gap-1 min-w-0">
                    <span className={`text-xs px-2 py-0.5 rounded-full whitespace-nowrap ${c.badge}`}>
                      {step}
                    </span>
                    {i < agent.steps.length - 1 && (
                      <span className="text-slate-300 flex-shrink-0">→</span>
                    )}
                  </div>
                ))}
              </div>

              {/* Bottom stats */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-50">
                <div className="flex items-center gap-1 text-xs text-slate-400">
                  <Clock size={11} />
                  {agent.lastRun}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">{agent.actionsToday} acties vandaag</span>
                  {agent.approvalRate !== null && (
                    <span className="text-xs text-slate-400">
                      {agent.approvalRate}% goedgekeurd
                    </span>
                  )}
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                    ${agent.triggerType === 'webhook' ? 'bg-slate-100 text-slate-500' : 'bg-amber-50 text-amber-600'}`}>
                    {agent.triggerType === 'webhook' ? 'webhook' : 'cron'}
                  </span>
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      {/* Info footer */}
      <div className="mt-8 rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-start gap-3">
        <AlertCircle size={16} className="text-slate-400 mt-0.5 flex-shrink-0" />
        <p className="text-sm text-slate-500">
          Agents draaien automatisch op basis van webhooks en geplande crons. Ze nemen nooit zelfstandig beslissingen — alles wat goedkeuring vereist, komt in jouw approval queue. Je kunt per agent de instellingen aanpassen via de detailpagina.
        </p>
      </div>
    </div>
  )
}
