import { CheckSquare, Activity, ListTodo, Bot, Clock, TrendingUp, Zap } from 'lucide-react'
import Link from 'next/link'

// Mock data based on real Hegeman vacancies — replace with Supabase queries once wired up
const stats = [
  {
    label: 'Wacht op goedkeuring',
    value: '6',
    icon: CheckSquare,
    color: 'text-orange-500',
    bg: 'bg-orange-50',
    href: '/approvals',
    description: '3 sourcing-batches, 2 afwijzingen, 1 bureau-briefing',
  },
  {
    label: 'Openstaande taken',
    value: '9',
    icon: ListTodo,
    color: 'text-blue-500',
    bg: 'bg-blue-50',
    href: '/tasks',
    description: '4 hoog prioriteit',
  },
  {
    label: 'Acties vandaag',
    value: '18',
    icon: Activity,
    color: 'text-green-500',
    bg: 'bg-green-50',
    href: '/activity',
    description: 'Door 4 agents uitgevoerd',
  },
  {
    label: 'Auto-verstuurd',
    value: '4',
    icon: Zap,
    color: 'text-purple-500',
    bg: 'bg-purple-50',
    href: '/activity',
    description: 'Ontvangstbevestigingen',
  },
]

const recentActivity = [
  {
    id: '1',
    agent: 'sourcing-agent',
    action: '14 kandidaten gesourced — Uitvoerder Renovatie & Transformatie (Zwolle)',
    detail: '9 boven drempel (score ≥6) · Wacht op jouw review',
    time: '8 minuten geleden',
    type: 'score',
    requiresReview: false,
  },
  {
    id: '2',
    agent: 'intake-agent',
    action: 'Kandidaat gescoord: Martijn de Vries — BIM-coördinator Amersfoort',
    detail: 'Fit score: 8/10 · Note toegevoegd in Recruitee · Hoge prioriteit taak aangemaakt',
    time: '22 minuten geleden',
    type: 'score',
    requiresReview: false,
  },
  {
    id: '3',
    agent: 'communication-agent',
    action: 'Afwijzingsmail opgesteld voor Sandra Bakker',
    detail: 'Vacature: Senior Bouwkundig Werkvoorbereider · Wacht op jouw goedkeuring',
    time: '34 minuten geleden',
    type: 'approval',
    requiresReview: true,
  },
  {
    id: '4',
    agent: 'communication-agent',
    action: 'Ontvangstbevestiging automatisch verstuurd',
    detail: 'Aan: Thomas Hendriks · Vacature: Kostendeskundige Amersfoort',
    time: '51 minuten geleden',
    type: 'sent',
    requiresReview: false,
  },
  {
    id: '5',
    agent: 'agency-agent',
    action: 'Bureau-briefing opgesteld: Yacht Groep',
    detail: 'Vacature: Senior Ontwikkelmanager Amersfoort · Wacht op jouw goedkeuring',
    time: '1 uur geleden',
    type: 'approval',
    requiresReview: true,
  },
  {
    id: '6',
    agent: 'sourcing-agent',
    action: '11 kandidaten gesourced — Tendermanager Infra (Nijverdal)',
    detail: '7 boven drempel · Wacht op jouw review',
    time: '2 uur geleden',
    type: 'approval',
    requiresReview: true,
  },
  {
    id: '7',
    agent: 'intake-agent',
    action: 'Kandidaat gescoord: Lisa Vermeer — Kostendeskundige Amersfoort',
    detail: 'Fit score: 5/10 · Note toegevoegd in Recruitee',
    time: '3 uur geleden',
    type: 'score',
    requiresReview: false,
  },
]

const agentStatus = [
  { name: 'intake-agent', label: 'Intake', actionsToday: 8, status: 'active' },
  { name: 'communication-agent', label: 'Communicatie', actionsToday: 5, status: 'active' },
  { name: 'sourcing-agent', label: 'Sourcing', actionsToday: 3, status: 'active' },
  { name: 'hm-update-agent', label: 'HM-updates', actionsToday: 1, status: 'idle' },
  { name: 'agency-agent', label: 'Bureaus', actionsToday: 2, status: 'active' },
  { name: 'marketing-agent', label: 'Marketing', actionsToday: 0, status: 'idle' },
  { name: 'insights-agent', label: 'Insights', actionsToday: 0, status: 'idle' },
  { name: 'rediscovery-agent', label: 'Herontdekking', actionsToday: 0, status: 'idle' },
]

function AgentBadge({ agent }: { agent: string }) {
  const colors: Record<string, string> = {
    'intake-agent': 'bg-blue-100 text-blue-700',
    'communication-agent': 'bg-green-100 text-green-700',
    'sourcing-agent': 'bg-purple-100 text-purple-700',
    'hm-update-agent': 'bg-amber-100 text-amber-700',
    'agency-agent': 'bg-rose-100 text-rose-700',
  }
  const labels: Record<string, string> = {
    'intake-agent': 'Intake',
    'communication-agent': 'Communicatie',
    'sourcing-agent': 'Sourcing',
    'hm-update-agent': 'HM-update',
    'agency-agent': 'Bureau',
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${colors[agent] ?? 'bg-slate-100 text-slate-600'}`}>
      <Bot size={10} />
      {labels[agent] ?? agent}
    </span>
  )
}

export default function OverviewPage() {
  const now = new Date()
  const timeStr = now.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="p-8 max-w-6xl">
      {/* Header */}
      <div className="mb-8 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-100 px-3 py-1 text-xs font-medium text-orange-700">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-pulse" />
              Agents actief
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Goedemorgen, Daan</h1>
          <p className="text-slate-500 text-sm mt-1 capitalize">{timeStr} · Hier is wat de agents voor je hebben gedaan</p>
        </div>
        <div className="hidden lg:flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2.5">
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-sm font-bold">D</div>
          <div>
            <p className="text-xs font-semibold text-slate-700">Daan Teijema</p>
            <p className="text-xs text-slate-400">Recruiter · Hegeman</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow group"
          >
            <div className="flex items-start justify-between mb-3">
              <div className={`rounded-lg p-2 ${s.bg}`}>
                <s.icon size={18} className={s.color} />
              </div>
              <span className="text-2xl font-bold text-slate-900">{s.value}</span>
            </div>
            <p className="text-sm font-medium text-slate-700">{s.label}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.description}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent activity */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Recente activiteit</h2>
            <Link href="/activity" className="text-xs text-orange-500 hover:underline">Alles zien →</Link>
          </div>
          <div className="divide-y divide-slate-50">
            {recentActivity.map((item) => (
              <div key={item.id} className="flex items-start gap-3 px-5 py-3.5">
                <div className={`mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-white text-xs
                  ${item.type === 'approval' ? 'bg-orange-400' : item.type === 'sent' ? 'bg-green-400' : 'bg-blue-400'}`}>
                  {item.type === 'approval' ? '!' : item.type === 'sent' ? '✓' : '★'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm text-slate-800">{item.action}</p>
                    {item.requiresReview && (
                      <span className="flex-shrink-0 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700">
                        Jouw review nodig
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <AgentBadge agent={item.agent} />
                    <p className="text-xs text-slate-400">{item.detail}</p>
                  </div>
                </div>
                <div className="flex-shrink-0 flex items-center gap-1 text-xs text-slate-400">
                  <Clock size={10} />
                  {item.time}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Agent status */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">Agent status</h2>
            </div>
            <div className="divide-y divide-slate-50">
              {agentStatus.map((a) => (
                <div key={a.name} className="flex items-center justify-between px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className={`h-2 w-2 rounded-full ${a.status === 'active' ? 'bg-green-400' : 'bg-slate-300'}`} />
                    <div>
                      <p className="text-sm font-medium text-slate-800">{a.label}</p>
                      <p className="text-xs text-slate-400">{a.actionsToday} acties vandaag</p>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                    ${a.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                    {a.status === 'active' ? 'Actief' : 'Idle'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div className="bg-orange-50 border border-orange-100 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp size={14} className="text-orange-500" />
              <p className="text-sm font-semibold text-orange-800">4 wacht op jou</p>
            </div>
            <p className="text-xs text-orange-700 mb-3">
              Agents hebben berichten klaarstaan die jouw goedkeuring nodig hebben voor verzending.
            </p>
            <Link
              href="/approvals"
              className="block w-full rounded-lg bg-orange-500 px-3 py-2 text-center text-xs font-medium text-white hover:bg-orange-600 transition-colors"
            >
              Goedkeuringen bekijken →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
