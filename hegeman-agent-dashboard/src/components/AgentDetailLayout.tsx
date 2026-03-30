'use client'

import Link from 'next/link'
import { ArrowLeft, Bot, Clock, Zap, CheckCircle, XCircle, Settings } from 'lucide-react'
import { ReactNode } from 'react'

export interface WorkflowStep {
  label: string
  description: string
  tool?: string
  auto?: boolean
}

export interface AgentDetailLayoutProps {
  id: string
  label: string
  description: string
  trigger: string
  triggerType: 'webhook' | 'cron'
  status: 'active' | 'idle' | 'coming_soon'
  color: string
  workflow: WorkflowStep[]
  stats: { label: string; value: string | number }[]
  recentActivity: { action: string; detail: string; time: string; type: 'ok' | 'pending' | 'error' }[]
  settingsSection?: ReactNode
}

const colorMap: Record<string, { bg: string; text: string; border: string; pill: string; icon: string }> = {
  blue:   { bg: 'bg-blue-50',   text: 'text-blue-700',   border: 'border-blue-200', pill: 'bg-blue-100 text-blue-700', icon: 'bg-blue-500' },
  green:  { bg: 'bg-green-50',  text: 'text-green-700',  border: 'border-green-200', pill: 'bg-green-100 text-green-700', icon: 'bg-green-500' },
  purple: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', pill: 'bg-purple-100 text-purple-700', icon: 'bg-purple-500' },
  orange: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', pill: 'bg-orange-100 text-orange-700', icon: 'bg-orange-500' },
  amber:  { bg: 'bg-amber-50',  text: 'text-amber-700',  border: 'border-amber-200', pill: 'bg-amber-100 text-amber-700', icon: 'bg-amber-500' },
  rose:   { bg: 'bg-rose-50',   text: 'text-rose-700',   border: 'border-rose-200', pill: 'bg-rose-100 text-rose-700', icon: 'bg-rose-500' },
}

export default function AgentDetailLayout({
  label, description, trigger, triggerType, status, color, workflow, stats, recentActivity, settingsSection
}: AgentDetailLayoutProps) {
  const c = colorMap[color] ?? colorMap['blue']!

  return (
    <div className="p-8 max-w-5xl">
      {/* Back */}
      <Link href="/agents" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-600 mb-6">
        <ArrowLeft size={14} />
        Alle agents
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div className="flex items-start gap-4">
          <div className={`h-12 w-12 rounded-xl ${c.bg} ${c.border} border flex items-center justify-center flex-shrink-0`}>
            <Bot size={22} className={c.text} />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold text-slate-900">{label}</h1>
              {status === 'coming_soon' ? (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">Binnenkort</span>
              ) : status === 'active' ? (
                <span className="rounded-full bg-green-50 border border-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
                  Actief
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">Idle</span>
              )}
            </div>
            <p className="text-slate-500 text-sm max-w-xl">{description}</p>
            <div className="flex items-center gap-2 mt-2">
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${triggerType === 'webhook' ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-600'}`}>
                {triggerType === 'webhook' ? '⚡ Webhook' : '⏰ Cron'}
              </span>
              <span className="text-xs text-slate-400">{trigger}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Workflow */}
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">Workflow</h2>
            </div>
            <div className="p-5">
              <div className="space-y-3">
                {workflow.map((step, i) => (
                  <div key={i} className="flex gap-4">
                    {/* Step number + connector */}
                    <div className="flex flex-col items-center">
                      <div className={`h-7 w-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${c.icon}`}>
                        {i + 1}
                      </div>
                      {i < workflow.length - 1 && (
                        <div className="w-px flex-1 bg-slate-100 mt-1 mb-1 min-h-4" />
                      )}
                    </div>
                    {/* Content */}
                    <div className="pb-3">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-medium text-slate-800">{step.label}</p>
                        {step.auto && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-green-50 text-green-600 font-medium">auto</span>
                        )}
                        {step.tool && (
                          <span className={`text-xs px-1.5 py-0.5 rounded ${c.pill} font-medium`}>{step.tool}</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent activity */}
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">Recente activiteit</h2>
              <Link href="/activity" className="text-xs text-orange-500 hover:underline">Alles zien →</Link>
            </div>
            {recentActivity.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-slate-400">Nog geen activiteit</div>
            ) : (
              <div className="divide-y divide-slate-50">
                {recentActivity.map((item, i) => (
                  <div key={i} className="flex items-start gap-3 px-5 py-3.5">
                    <div className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-white text-xs
                      ${item.type === 'ok' ? 'bg-green-400' : item.type === 'pending' ? 'bg-orange-400' : 'bg-red-400'}`}>
                      {item.type === 'ok' ? '✓' : item.type === 'pending' ? '!' : '✗'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-800">{item.action}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{item.detail}</p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-400 flex-shrink-0">
                      <Clock size={10} />
                      {item.time}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Stats */}
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">Statistieken</h2>
            </div>
            <div className="divide-y divide-slate-50">
              {stats.map((s, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3">
                  <span className="text-xs text-slate-500">{s.label}</span>
                  <span className="text-sm font-semibold text-slate-900">{s.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Settings */}
          {settingsSection ? (
            <div className="bg-white rounded-xl border border-slate-200">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
                <Settings size={14} className="text-slate-400" />
                <h2 className="font-semibold text-slate-900">Instellingen</h2>
              </div>
              <div className="p-5">
                {settingsSection}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center">
              <Settings size={16} className="text-slate-300 mx-auto mb-2" />
              <p className="text-xs text-slate-400">Instellingen komen binnenkort</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
