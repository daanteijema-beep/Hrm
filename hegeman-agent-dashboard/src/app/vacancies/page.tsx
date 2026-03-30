import Link from 'next/link'
import { MapPin, Clock, Users, TrendingUp, AlertCircle, CheckCircle, Zap, Bot } from 'lucide-react'

// Real Hegeman vacancies from hegeman.com/werken-bij-ons
const vacancies = [
  { id: 'v001', title: 'Uitvoerder Renovatie & Transformatie', location: 'Zwolle', department: 'Services', hours: '32-40 uur', daysOpen: 3, candidates: 4, stage: 'screening', urgency: 'hoog', agentActions: 2, sourcingRuns: 1 },
  { id: 'v002', title: 'Werkvoorbereider Civiel', location: 'Nijverdal / Enschede', department: 'Infra', hours: '32-40 uur', daysOpen: 12, candidates: 7, stage: 'actief', urgency: 'normaal', agentActions: 5, sourcingRuns: 2 },
  { id: 'v003', title: 'Senior Bouwkundig Werkvoorbereider Renovatie & Utiliteit', location: 'Amersfoort / Den Haag', department: 'Services', hours: '32-40 uur', daysOpen: 8, candidates: 3, stage: 'screening', urgency: 'normaal', agentActions: 3, sourcingRuns: 1 },
  { id: 'v004', title: 'Senior Ontwikkelmanager', location: 'Amersfoort', department: 'Industrieel Bouwen', hours: '32-40 uur', daysOpen: 21, candidates: 2, stage: 'gesprek', urgency: 'hoog', agentActions: 8, sourcingRuns: 3 },
  { id: 'v005', title: 'Senior Werkvoorbereider Houtbouw', location: 'Amersfoort', department: 'Bouw', hours: '32-40 uur', daysOpen: 14, candidates: 5, stage: 'actief', urgency: 'normaal', agentActions: 4, sourcingRuns: 2 },
  { id: 'v006', title: 'Kostendeskundige', location: 'Amersfoort', department: 'Tender', hours: '32-40 uur', daysOpen: 6, candidates: 9, stage: 'screening', urgency: 'normaal', agentActions: 6, sourcingRuns: 2 },
  { id: 'v007', title: 'BIM-coördinator', location: 'Amersfoort', department: 'Engineering', hours: '36-40 uur', daysOpen: 18, candidates: 6, stage: 'gesprek', urgency: 'normaal', agentActions: 7, sourcingRuns: 2 },
  { id: 'v008', title: 'Contractmanager', location: 'Amersfoort', department: 'Management', hours: '32-40 uur', daysOpen: 30, candidates: 1, stage: 'actief', urgency: 'kritisch', agentActions: 9, sourcingRuns: 4 },
  { id: 'v009', title: 'Bouwteammanager Modulaire Projecten', location: 'Amersfoort', department: 'Bouw', hours: '32-40 uur', daysOpen: 45, candidates: 3, stage: 'aanbod', urgency: 'hoog', agentActions: 12, sourcingRuns: 4 },
  { id: 'v010', title: 'Uitvoerder Service & Onderhoud', location: 'Den Haag', department: 'Services', hours: '32-40 uur', daysOpen: 5, candidates: 11, stage: 'screening', urgency: 'normaal', agentActions: 4, sourcingRuns: 1 },
  { id: 'v011', title: 'Tendermanager Infra', location: 'Nijverdal', department: 'Infra', hours: '32-40 uur', daysOpen: 9, candidates: 8, stage: 'actief', urgency: 'hoog', agentActions: 5, sourcingRuns: 2 },
  { id: 'v012', title: 'Uitvoerder Houtbouw', location: 'Amsterdam', department: 'Bouw', hours: '32-40 uur', daysOpen: 4, candidates: 3, stage: 'actief', urgency: 'normaal', agentActions: 2, sourcingRuns: 1 },
  { id: 'v013', title: 'Tendermanager', location: 'Amersfoort / Nijverdal', department: 'Procurement', hours: '32-40 uur', daysOpen: 22, candidates: 4, stage: 'gesprek', urgency: 'normaal', agentActions: 8, sourcingRuns: 3 },
  { id: 'v014', title: 'Werkvoorbereider Service en Onderhoud', location: 'Amersfoort', department: 'Services', hours: '32-40 uur', daysOpen: 11, candidates: 6, stage: 'actief', urgency: 'normaal', agentActions: 4, sourcingRuns: 1 },
]

const departmentColors: Record<string, string> = {
  'Services': 'bg-blue-50 text-blue-700',
  'Infra': 'bg-amber-50 text-amber-700',
  'Bouw': 'bg-orange-50 text-orange-700',
  'Industrieel Bouwen': 'bg-purple-50 text-purple-700',
  'Tender': 'bg-green-50 text-green-700',
  'Procurement': 'bg-green-50 text-green-700',
  'Engineering': 'bg-cyan-50 text-cyan-700',
  'Management': 'bg-rose-50 text-rose-700',
}

const urgencyConfig = {
  normaal: { label: 'Normaal', color: 'text-slate-400' },
  hoog: { label: 'Hoog', color: 'text-orange-500' },
  kritisch: { label: 'Kritisch', color: 'text-red-500' },
}

const stageOrder = ['actief', 'screening', 'gesprek', 'aanbod']
const stageLabel: Record<string, string> = {
  actief: 'Actief', screening: 'In screening', gesprek: 'Gesprek', aanbod: 'Aanbod fase',
}

export default function VacanciesPage() {
  const totalCandidates = vacancies.reduce((s, v) => s + v.candidates, 0)
  const totalActions = vacancies.reduce((s, v) => s + v.agentActions, 0)
  const urgent = vacancies.filter(v => v.urgency !== 'normaal').length

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Vacatures</h1>
        <p className="text-slate-500 text-sm mt-1">
          {vacancies.length} actieve vacatures · gesynchroniseerd vanuit Recruitee
        </p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Actieve vacatures', value: vacancies.length, icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-50' },
          { label: 'Kandidaten totaal', value: totalCandidates, icon: Users, color: 'text-blue-500', bg: 'bg-blue-50' },
          { label: 'Agent acties totaal', value: totalActions, icon: Bot, color: 'text-purple-500', bg: 'bg-purple-50' },
          { label: 'Urgente vacatures', value: urgent, icon: AlertCircle, color: 'text-orange-500', bg: 'bg-orange-50' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className={`h-9 w-9 rounded-lg ${s.bg} flex items-center justify-center`}>
              <s.icon size={18} className={s.color} />
            </div>
            <div>
              <p className="text-xl font-bold text-slate-900">{s.value}</p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Vacancies table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Alle vacatures</h2>
          <p className="text-xs text-slate-400">Klik voor details, analytics en agent-acties</p>
        </div>
        <div className="divide-y divide-slate-50">
          {vacancies.map(v => {
            const urg = urgencyConfig[v.urgency as keyof typeof urgencyConfig]
            const deptColor = departmentColors[v.department] ?? 'bg-slate-100 text-slate-600'
            return (
              <Link
                key={v.id}
                href={`/vacancies/${v.id}`}
                className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-colors group"
              >
                {/* Urgency dot */}
                <div className={`h-2 w-2 rounded-full flex-shrink-0 ${
                  v.urgency === 'kritisch' ? 'bg-red-500 animate-pulse' :
                  v.urgency === 'hoog' ? 'bg-orange-400' : 'bg-slate-200'
                }`} />

                {/* Main info */}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 group-hover:text-orange-600 transition-colors truncate">
                    {v.title}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <span className="flex items-center gap-1 text-xs text-slate-400">
                      <MapPin size={10} /> {v.location}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-slate-400">
                      <Clock size={10} /> {v.daysOpen} dagen open
                    </span>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${deptColor}`}>
                      {v.department}
                    </span>
                  </div>
                </div>

                {/* Stage */}
                <div className="hidden md:block flex-shrink-0 text-center w-28">
                  <p className="text-xs font-medium text-slate-700">{stageLabel[v.stage]}</p>
                  <div className="flex items-center gap-0.5 mt-1">
                    {stageOrder.map(s => (
                      <div key={s} className={`h-1.5 flex-1 rounded-full ${
                        stageOrder.indexOf(s) <= stageOrder.indexOf(v.stage) ? 'bg-orange-400' : 'bg-slate-100'
                      }`} />
                    ))}
                  </div>
                </div>

                {/* Candidates */}
                <div className="flex-shrink-0 text-center w-20">
                  <div className="flex items-center gap-1 justify-center">
                    <Users size={13} className="text-slate-400" />
                    <span className="text-sm font-semibold text-slate-900">{v.candidates}</span>
                  </div>
                  <p className="text-xs text-slate-400">kandidaten</p>
                </div>

                {/* Agent activity */}
                <div className="flex-shrink-0 text-center w-20">
                  <div className="flex items-center gap-1 justify-center">
                    <Zap size={13} className="text-purple-400" />
                    <span className="text-sm font-semibold text-slate-900">{v.agentActions}</span>
                  </div>
                  <p className="text-xs text-slate-400">agent acties</p>
                </div>

                {/* Urgency */}
                <div className="flex-shrink-0 w-16 text-right">
                  <span className={`text-xs font-medium ${urg.color}`}>{urg.label}</span>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
