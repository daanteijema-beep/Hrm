'use client'

import { useState } from 'react'
import { FileText, Mail, Send, CheckCircle, Clock, Eye, Copy, Search, Briefcase } from 'lucide-react'
import clsx from 'clsx'

interface ContentItem {
  id: string
  type: 'job_post' | 'rejection' | 'hm_update' | 'agency_briefing' | 'interview_invite' | 'confirmation'
  title: string
  preview: string
  status: 'draft' | 'approved' | 'sent'
  vacancy_title: string | null
  recipient: string | null
  created_by_agent: string
  created_at: string
  sent_at: string | null
}

const MOCK_CONTENT: ContentItem[] = [
  { id: '1', type: 'interview_invite', title: 'Gespreksinvitatie Thomas Hendriks', preview: 'Beste Thomas, na het lezen van je CV zijn we enthousiast...', status: 'sent', vacancy_title: 'BIM-coördinator', recipient: 'thomas.hendriks@hotmail.com', created_by_agent: 'communication-agent', created_at: new Date(Date.now() - 32 * 60000).toISOString(), sent_at: new Date(Date.now() - 20 * 60000).toISOString() },
  { id: '2', type: 'rejection', title: 'Afwijzing Sandra Bakker', preview: 'Beste Sandra, hartelijk dank voor je interesse in de functie Werkvoorbereider...', status: 'draft', vacancy_title: 'Werkvoorbereider Renovatie', recipient: 'sandra.bakker@gmail.com', created_by_agent: 'communication-agent', created_at: new Date(Date.now() - 14 * 60000).toISOString(), sent_at: null },
  { id: '3', type: 'agency_briefing', title: 'Bureau-briefing Yacht Groep', preview: 'Beste Marleen, graag briefen we jullie op een nieuwe vacature: Senior Ontwikkelmanager...', status: 'draft', vacancy_title: 'Senior Ontwikkelmanager', recipient: 'marleen.visser@yacht.nl', created_by_agent: 'agency-agent', created_at: new Date(Date.now() - 60 * 60000).toISOString(), sent_at: null },
  { id: '4', type: 'hm_update', title: 'Wekelijkse update Pieter van Dam', preview: 'Beste Pieter, hierbij een overzicht van de voortgang op jouw vacatures...', status: 'draft', vacancy_title: 'Meerdere vacatures', recipient: 'p.vandam@hegeman.nl', created_by_agent: 'hm-update-agent', created_at: new Date(Date.now() - 2 * 3600000).toISOString(), sent_at: null },
  { id: '5', type: 'confirmation', title: 'Ontvangstbevestiging Rens de Boer', preview: 'Beste Rens, bedankt voor je sollicitatie op de functie Timmerman...', status: 'sent', vacancy_title: 'Timmerman Amsterdam', recipient: 'rens.deboer@outlook.com', created_by_agent: 'communication-agent', created_at: new Date(Date.now() - 5 * 3600000).toISOString(), sent_at: new Date(Date.now() - 5 * 3600000).toISOString() },
  { id: '6', type: 'job_post', title: 'Vacaturetekst: Kostendeskundige Nijverdal', preview: 'Ben jij een analytische professional met een passie voor bouw? Hegeman zoekt een Kostendeskundige...', status: 'approved', vacancy_title: 'Kostendeskundige', recipient: null, created_by_agent: 'content-agent', created_at: new Date(Date.now() - 24 * 3600000).toISOString(), sent_at: null },
  { id: '7', type: 'confirmation', title: 'Ontvangstbevestiging Kevin Smits', preview: 'Beste Kevin, bedankt voor je aanmelding via Manpower voor de functie Betontimmerman...', status: 'sent', vacancy_title: 'Betontimmerman', recipient: 'k.smits@email.nl', created_by_agent: 'communication-agent', created_at: new Date(Date.now() - 6 * 3600000).toISOString(), sent_at: new Date(Date.now() - 6 * 3600000).toISOString() },
]

const typeConfig: Record<ContentItem['type'], { label: string; icon: React.ElementType; color: string }> = {
  job_post: { label: 'Vacaturetekst', icon: FileText, color: 'text-indigo-600' },
  rejection: { label: 'Afwijzing', icon: Mail, color: 'text-red-500' },
  hm_update: { label: 'HM-update', icon: Mail, color: 'text-purple-600' },
  agency_briefing: { label: 'Bureau-briefing', icon: Send, color: 'text-amber-600' },
  interview_invite: { label: 'Gespreksinvitatie', icon: Mail, color: 'text-blue-600' },
  confirmation: { label: 'Bevestiging', icon: CheckCircle, color: 'text-green-600' },
}

const statusConfig = {
  draft: { label: 'Concept', bg: 'bg-orange-100', color: 'text-orange-700' },
  approved: { label: 'Goedgekeurd', bg: 'bg-blue-100', color: 'text-blue-700' },
  sent: { label: 'Verstuurd', bg: 'bg-green-100', color: 'text-green-700' },
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m geleden`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}u geleden`
  return `${Math.floor(hrs / 24)}d geleden`
}

export default function ContentPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'approved' | 'sent'>('all')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  const filtered = MOCK_CONTENT.filter(c => {
    if (statusFilter !== 'all' && c.status !== statusFilter) return false
    if (search && !c.title.toLowerCase().includes(search.toLowerCase()) && !c.preview.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  function copyContent(id: string, text: string) {
    navigator.clipboard.writeText(text)
    setCopied(id)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Content bibliotheek</h1>
        <p className="text-slate-500 text-sm mt-1">Alle content die agents hebben gegenereerd — mails, teksten, briefings</p>
      </div>

      {/* Search + filter */}
      <div className="flex gap-3 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Zoek op naam of inhoud..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
        </div>
        {(['all', 'draft', 'approved', 'sent'] as const).map(key => (
          <button
            key={key}
            onClick={() => setStatusFilter(key)}
            className={clsx(
              'rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap',
              statusFilter === key ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            )}
          >
            {key === 'all' ? 'Alles' : statusConfig[key].label}
            <span className="ml-1.5 opacity-60">
              {key === 'all' ? MOCK_CONTENT.length : MOCK_CONTENT.filter(c => c.status === key).length}
            </span>
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map(item => {
          const tCfg = typeConfig[item.type]
          const sCfg = statusConfig[item.status]
          const isExpanded = expanded === item.id
          return (
            <div key={item.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="flex items-start gap-3 p-4">
                <tCfg.icon size={16} className={clsx('mt-0.5 flex-shrink-0', tCfg.color)} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-xs text-slate-400">{tCfg.label}</span>
                    <span className={clsx('rounded-full px-2 py-0.5 text-xs font-medium', sCfg.bg, sCfg.color)}>
                      {sCfg.label}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-800">{item.title}</p>
                  {!isExpanded && (
                    <p className="text-xs text-slate-400 mt-0.5 truncate">{item.preview}</p>
                  )}
                  <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                    {item.vacancy_title && (
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <Briefcase size={10} /> {item.vacancy_title}
                      </span>
                    )}
                    {item.recipient && (
                      <span className="text-xs text-slate-400">→ {item.recipient}</span>
                    )}
                    <span className="flex items-center gap-1 text-xs text-slate-400">
                      <Clock size={10} /> {timeAgo(item.created_at)}
                    </span>
                    {item.sent_at && (
                      <span className="flex items-center gap-1 text-xs text-green-500">
                        <Send size={10} /> Verstuurd {timeAgo(item.sent_at)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    onClick={() => copyContent(item.id, item.preview)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                    title="Kopieer inhoud"
                  >
                    {copied === item.id ? <CheckCircle size={14} className="text-green-500" /> : <Copy size={14} />}
                  </button>
                  <button
                    onClick={() => setExpanded(isExpanded ? null : item.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                    title="Bekijken"
                  >
                    <Eye size={14} />
                  </button>
                </div>
              </div>
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-slate-100">
                  <pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans leading-relaxed bg-slate-50 rounded-lg p-4 mt-3 max-h-72 overflow-y-auto">
                    {item.preview}
                  </pre>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
