'use client'

import { useState } from 'react'
import { CheckCircle, Circle, AlertTriangle, Clock, User, Briefcase, Bot } from 'lucide-react'
import clsx from 'clsx'

interface Task {
  id: string
  title: string
  description: string | null
  priority: 'high' | 'medium' | 'low'
  vacancy_title: string | null
  candidate_name: string | null
  due_date: string | null
  completed: boolean
  created_by_agent: string
  created_at: string
}

// Mock data — replace with: supabase.from('tasks').select('*').eq('completed', false).order('created_at')
const MOCK_TASKS: Task[] = [
  {
    id: '1',
    title: 'Bel Anna Koopman terug — sterke BIM kandidaat',
    description: 'Fit score 9/10. Ze heeft 6 jaar BIM-ervaring bij een vergelijkbaar bouwbedrijf. Snel handelen — ze oriënteert zich breed.',
    priority: 'high',
    vacancy_title: 'BIM-coördinator',
    candidate_name: 'Anna Koopman',
    due_date: new Date(Date.now() + 24 * 3600000).toISOString(),
    completed: false,
    created_by_agent: 'intake-agent',
    created_at: new Date(Date.now() - 8 * 3600000).toISOString(),
  },
  {
    id: '2',
    title: 'Geef input aan HM-update agent: Recruitee requirements BIM',
    description: 'Agent vraagt: kunnen BIM-coördinator kandidaten ook vanuit Zwolle werken? Bevestig dit zodat de HM-update correct is.',
    priority: 'high',
    vacancy_title: 'BIM-coördinator',
    candidate_name: null,
    due_date: new Date(Date.now() + 12 * 3600000).toISOString(),
    completed: false,
    created_by_agent: 'hm-update-agent',
    created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
  {
    id: '3',
    title: 'Pipeline inrichten in Recruitee voor Uitvoerder-type vacatures',
    description: 'Nog geen standaard pipeline voor uitvoerders. Agent kan kandidaten niet correct doorsturen. Minimaal: Nieuw → Telefonisch → Gesprek → Aanbieding.',
    priority: 'high',
    vacancy_title: 'Uitvoerder Civiel',
    candidate_name: null,
    due_date: new Date(Date.now() + 48 * 3600000).toISOString(),
    completed: false,
    created_by_agent: 'intake-agent',
    created_at: new Date(Date.now() - 1 * 3600000).toISOString(),
  },
  {
    id: '4',
    title: 'Voeg Hiring Manager in voor Senior Ontwikkelmanager',
    description: 'Geen HM-contact bekend voor deze vacature. Voeg naam + e-mail toe zodat de HM-update agent updates kan sturen.',
    priority: 'medium',
    vacancy_title: 'Senior Ontwikkelmanager',
    candidate_name: null,
    due_date: new Date(Date.now() + 72 * 3600000).toISOString(),
    completed: false,
    created_by_agent: 'hm-update-agent',
    created_at: new Date(Date.now() - 3 * 3600000).toISOString(),
  },
  {
    id: '5',
    title: 'Controleer en bevestig bureau-briefing Yacht voordat je verstuurt',
    description: 'Bureau-briefing voor Senior Ontwikkelmanager staat klaar. Bekijk inhoud en keur goed in de Goedkeuringen-pagina.',
    priority: 'medium',
    vacancy_title: 'Senior Ontwikkelmanager',
    candidate_name: null,
    due_date: null,
    completed: false,
    created_by_agent: 'agency-agent',
    created_at: new Date(Date.now() - 60 * 60000).toISOString(),
  },
  {
    id: '6',
    title: 'Voeg Manpower toe als detacheerder in bureau-lijst',
    description: 'Inkomend CV ontvangen van Manpower voor Betontimmerman. Niet als officieel bureau geregistreerd — voeg toe met specialisaties.',
    priority: 'low',
    vacancy_title: null,
    candidate_name: null,
    due_date: null,
    completed: false,
    created_by_agent: 'agency-agent',
    created_at: new Date(Date.now() - 6 * 3600000).toISOString(),
  },
  {
    id: '7',
    title: 'Bevestig beschikbaarheid Martijn de Vries',
    description: 'Hoge scorer (8/10) voor Uitvoerder Civiel. Wanneer kan hij starten? Check dit voor de gespreksinvitatie.',
    priority: 'medium',
    vacancy_title: 'Uitvoerder Civiel',
    candidate_name: 'Martijn de Vries',
    due_date: new Date(Date.now() + 2 * 24 * 3600000).toISOString(),
    completed: false,
    created_by_agent: 'intake-agent',
    created_at: new Date(Date.now() - 5 * 60000).toISOString(),
  },
]

const priorityConfig = {
  high: { label: 'Hoog', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' },
  medium: { label: 'Middel', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
  low: { label: 'Laag', color: 'text-slate-500', bg: 'bg-slate-50', border: 'border-slate-100' },
}

function formatDue(iso: string | null) {
  if (!iso) return null
  const diff = new Date(iso).getTime() - Date.now()
  const hrs = Math.floor(diff / 3600000)
  if (hrs < 0) return { label: 'Verlopen', urgent: true }
  if (hrs < 24) return { label: `Over ${hrs}u`, urgent: hrs < 4 }
  const days = Math.floor(hrs / 24)
  return { label: `Over ${days} dag${days !== 1 ? 'en' : ''}`, urgent: false }
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>(MOCK_TASKS)
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all')

  const open = tasks.filter(t => !t.completed)
  const filtered = open.filter(t => filter === 'all' || t.priority === filter)
  const done = tasks.filter(t => t.completed)

  function complete(id: string) {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: true } : t))
    // TODO: supabase.from('tasks').update({ completed: true }).eq('id', id)
  }

  const highCount = open.filter(t => t.priority === 'high').length

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Mijn taken</h1>
        <p className="text-slate-500 text-sm mt-1">
          {open.length} openstaand{highCount > 0 && ` · ${highCount} hoog prioriteit`} — aangemaakt door agents
        </p>
      </div>

      {/* Priority filter */}
      <div className="flex gap-1.5 mb-5">
        {(['all', 'high', 'medium', 'low'] as const).map(key => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={clsx(
              'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
              filter === key ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            )}
          >
            {key === 'all' ? 'Alles' : priorityConfig[key].label}
            {key !== 'all' && (
              <span className="ml-1.5 opacity-60">{open.filter(t => t.priority === key).length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Tasks */}
      <div className="space-y-2">
        {filtered.map(task => {
          const pCfg = priorityConfig[task.priority]
          const due = formatDue(task.due_date)
          return (
            <div key={task.id} className={clsx('bg-white rounded-xl border p-4 flex items-start gap-3', pCfg.border)}>
              <button
                onClick={() => complete(task.id)}
                className="mt-0.5 flex-shrink-0 text-slate-300 hover:text-green-500 transition-colors"
              >
                <Circle size={18} />
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-slate-900">{task.title}</p>
                  <span className={clsx('flex-shrink-0 rounded-full px-2 py-0.5 text-xs font-medium border', pCfg.bg, pCfg.color, pCfg.border)}>
                    {pCfg.label}
                  </span>
                </div>
                {task.description && (
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{task.description}</p>
                )}
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  {task.vacancy_title && (
                    <span className="flex items-center gap-1 text-xs text-slate-400">
                      <Briefcase size={10} />
                      {task.vacancy_title}
                    </span>
                  )}
                  {task.candidate_name && (
                    <span className="flex items-center gap-1 text-xs text-slate-400">
                      <User size={10} />
                      {task.candidate_name}
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <Bot size={10} />
                    {task.created_by_agent}
                  </span>
                  {due && (
                    <span className={clsx('flex items-center gap-1 text-xs font-medium', due.urgent ? 'text-red-500' : 'text-slate-400')}>
                      {due.urgent && <AlertTriangle size={10} />}
                      <Clock size={10} />
                      {due.label}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white py-16 text-center">
          <CheckCircle size={32} className="mx-auto text-green-400 mb-3" />
          <p className="text-slate-600 font-medium">Geen openstaande taken</p>
        </div>
      )}

      {/* Completed */}
      {done.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Afgerond ({done.length})</h2>
          <div className="space-y-2">
            {done.map(task => (
              <div key={task.id} className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3 opacity-50">
                <CheckCircle size={18} className="text-green-400 flex-shrink-0" />
                <p className="text-sm text-slate-500 line-through">{task.title}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
