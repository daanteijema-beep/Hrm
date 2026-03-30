'use client'

import { useState } from 'react'
import { Bot, Clock, CheckCircle, AlertCircle, Zap, Filter } from 'lucide-react'
import clsx from 'clsx'

interface ActivityItem {
  id: string
  agent: string
  trigger: string
  action: string
  detail: string | null
  requiresReview: boolean
  reviewed: boolean
  created_at: string
}

// Mock data — replace with: supabase.from('agent_activity').select('*').order('created_at', {ascending: false}).limit(100)
const MOCK_ACTIVITY: ActivityItem[] = [
  { id: '1', agent: 'intake-agent', trigger: 'candidate_created', action: 'Kandidaat gescoord: Martijn de Vries', detail: 'Vacature: Uitvoerder Civiel · Fit score: 8/10 · Note toegevoegd in Recruitee', requiresReview: false, reviewed: true, created_at: new Date(Date.now() - 5 * 60000).toISOString() },
  { id: '2', agent: 'communication-agent', trigger: 'manual_request', action: 'Afwijzingsmail opgesteld voor Sandra Bakker', detail: 'Wacht op goedkeuring recruiter', requiresReview: true, reviewed: false, created_at: new Date(Date.now() - 14 * 60000).toISOString() },
  { id: '3', agent: 'communication-agent', trigger: 'candidate_created', action: 'Ontvangstbevestiging automatisch verstuurd', detail: 'Aan: Thomas Hendriks · thomas.hendriks@hotmail.com', requiresReview: false, reviewed: true, created_at: new Date(Date.now() - 32 * 60000).toISOString() },
  { id: '4', agent: 'agency-agent', trigger: 'job_published', action: 'Bureau-briefing opgesteld: Yacht Groep', detail: 'Vacature: Senior Ontwikkelmanager · Wacht op goedkeuring recruiter', requiresReview: true, reviewed: false, created_at: new Date(Date.now() - 60 * 60000).toISOString() },
  { id: '5', agent: 'hm-update-agent', trigger: 'weekly_cron', action: 'HM-update opgesteld voor Pieter van Dam', detail: '3 vacatures samengevat · Wacht op goedkeuring recruiter', requiresReview: true, reviewed: false, created_at: new Date(Date.now() - 2 * 3600000).toISOString() },
  { id: '6', agent: 'intake-agent', trigger: 'candidate_created', action: 'Kandidaat gescoord: Lisa Vermeer', detail: 'Vacature: Kostendeskundige · Fit score: 5/10 · Note toegevoegd', requiresReview: false, reviewed: true, created_at: new Date(Date.now() - 3 * 3600000).toISOString() },
  { id: '7', agent: 'intake-agent', trigger: 'candidate_created', action: 'Kandidaat gescoord: Bas Jansen', detail: 'Vacature: Timmerman Amsterdam · Fit score: 3/10 · Laag — geen taak aangemaakt', requiresReview: false, reviewed: true, created_at: new Date(Date.now() - 4 * 3600000).toISOString() },
  { id: '8', agent: 'communication-agent', trigger: 'pipeline_stage_change', action: 'Uitnodigingsmail opgesteld voor Rens de Boer', detail: 'Gesprek 1 → verstuurd na goedkeuring', requiresReview: false, reviewed: true, created_at: new Date(Date.now() - 5 * 3600000).toISOString() },
  { id: '9', agent: 'agency-agent', trigger: 'email_received', action: 'Inkomend CV verwerkt van bureau Manpower', detail: 'Kandidaat: Kevin Smits · Toegevoegd aan Recruitee · Vacature: Betontimmerman', requiresReview: false, reviewed: true, created_at: new Date(Date.now() - 6 * 3600000).toISOString() },
  { id: '10', agent: 'intake-agent', trigger: 'candidate_created', action: 'Kandidaat gescoord: Anna Koopman', detail: 'Vacature: BIM-coördinator · Fit score: 9/10 · Taak aangemaakt voor recruiter', requiresReview: false, reviewed: true, created_at: new Date(Date.now() - 8 * 3600000).toISOString() },
]

const agentConfig: Record<string, { label: string; color: string; bg: string }> = {
  'intake-agent': { label: 'Intake', color: 'text-blue-700', bg: 'bg-blue-100' },
  'communication-agent': { label: 'Communicatie', color: 'text-green-700', bg: 'bg-green-100' },
  'hm-update-agent': { label: 'HM-update', color: 'text-purple-700', bg: 'bg-purple-100' },
  'agency-agent': { label: 'Bureau', color: 'text-amber-700', bg: 'bg-amber-100' },
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m geleden`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}u geleden`
  return `${Math.floor(hrs / 24)}d geleden`
}

export default function ActivityPage() {
  const [agentFilter, setAgentFilter] = useState<string>('all')
  const [reviewFilter, setReviewFilter] = useState<'all' | 'review' | 'auto'>('all')

  const filtered = MOCK_ACTIVITY.filter(item => {
    if (agentFilter !== 'all' && item.agent !== agentFilter) return false
    if (reviewFilter === 'review' && !item.requiresReview) return false
    if (reviewFilter === 'auto' && item.requiresReview) return false
    return true
  })

  const todayCount = MOCK_ACTIVITY.length
  const autoCount = MOCK_ACTIVITY.filter(a => !a.requiresReview).length
  const pendingReview = MOCK_ACTIVITY.filter(a => a.requiresReview && !a.reviewed).length

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Agent activiteit</h1>
        <p className="text-slate-500 text-sm mt-1">
          Alles wat agents vandaag hebben gedaan — volledig transparant
        </p>
      </div>

      {/* Mini stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: 'Acties vandaag', value: todayCount, icon: Bot, color: 'text-slate-600' },
          { label: 'Automatisch verstuurd', value: autoCount, icon: Zap, color: 'text-green-500' },
          { label: 'Wacht op review', value: pendingReview, icon: AlertCircle, color: 'text-orange-500' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <s.icon size={18} className={s.color} />
            <div>
              <p className="text-xl font-bold text-slate-900">{s.value}</p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap mb-5">
        <Filter size={14} className="text-slate-400" />
        {['all', 'intake-agent', 'communication-agent', 'hm-update-agent', 'agency-agent'].map(key => (
          <button
            key={key}
            onClick={() => setAgentFilter(key)}
            className={clsx(
              'rounded-full px-3 py-1 text-xs font-medium transition-colors',
              agentFilter === key ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            )}
          >
            {key === 'all' ? 'Alle agents' : agentConfig[key]?.label ?? key}
          </button>
        ))}
        <div className="w-px h-4 bg-slate-200 mx-1" />
        {(['all', 'review', 'auto'] as const).map(key => (
          <button
            key={key}
            onClick={() => setReviewFilter(key)}
            className={clsx(
              'rounded-full px-3 py-1 text-xs font-medium transition-colors',
              reviewFilter === key ? 'bg-orange-500 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            )}
          >
            {key === 'all' ? 'Alles' : key === 'review' ? 'Jouw review' : 'Automatisch'}
          </button>
        ))}
      </div>

      {/* Activity list */}
      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-50">
        {filtered.map(item => {
          const cfg = agentConfig[item.agent]
          return (
            <div key={item.id} className="flex items-start gap-4 px-5 py-4">
              <div className={clsx('flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold mt-0.5', cfg?.bg, cfg?.color)}>
                <Bot size={13} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-medium text-slate-800">{item.action}</p>
                  {item.requiresReview && !item.reviewed && (
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700">
                      Wacht op review
                    </span>
                  )}
                  {!item.requiresReview && (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 flex items-center gap-1">
                      <Zap size={9} />
                      Automatisch
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  <span className={clsx('rounded-full px-2 py-0.5 text-xs font-medium', cfg?.bg, cfg?.color)}>
                    {cfg?.label}
                  </span>
                  <span className="text-xs text-slate-400">trigger: {item.trigger}</span>
                  {item.detail && <span className="text-xs text-slate-500">· {item.detail}</span>}
                </div>
              </div>
              <div className="flex-shrink-0 flex items-center gap-1 text-xs text-slate-400">
                <Clock size={11} />
                {timeAgo(item.created_at)}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
