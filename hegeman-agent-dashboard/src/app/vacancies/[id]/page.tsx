import Link from 'next/link'
import { ArrowLeft, MapPin, Clock, Users, Bot, Zap, Mail, Phone, CheckCircle, AlertCircle, TrendingUp, FileText, Search, Megaphone, ChevronRight } from 'lucide-react'

// Shared vacancy data — in production: fetch from Supabase by id
const VACANCIES: Record<string, {
  id: string; title: string; location: string; department: string; hours: string
  description: string; requirements: string[]; daysOpen: number; urgency: string
  hmName: string; hmEmail: string
}> = {
  v001: {
    id: 'v001', title: 'Uitvoerder Renovatie & Transformatie', location: 'Zwolle',
    department: 'Services', hours: '32-40 uur', daysOpen: 3, urgency: 'hoog',
    hmName: 'Pieter van Dam', hmEmail: 'p.vandam@hegeman.nl',
    description: 'Als Uitvoerder Renovatie & Transformatie ben je verantwoordelijk voor de dagelijkse aansturing op de bouwplaats. Je werkt aan renovatieprojecten voor rijksvastgoed in de regio Zwolle/Overijssel.',
    requirements: ['5+ jaar ervaring als uitvoerder bouw of renovatie', 'Ervaring met projecten voor opdrachtgevers als Rijksvastgoedbedrijf of gemeenten', 'Woonachtig in regio Zwolle of Overijssel', 'VCA-diploma (of bereid te behalen)', 'Communicatief sterk naar onderaannemers en opdrachtgevers'],
  },
  v004: {
    id: 'v004', title: 'Senior Ontwikkelmanager', location: 'Amersfoort',
    department: 'Industrieel Bouwen', hours: '32-40 uur', daysOpen: 21, urgency: 'hoog',
    hmName: 'Karin Janssen', hmEmail: 'k.janssen@hegeman.nl',
    description: 'Als Senior Ontwikkelmanager ben je verantwoordelijk voor de ontwikkeling van nieuwe modulaire bouwprojecten. Je werkt samen met architecten, opdrachtgevers en het interne projectteam.',
    requirements: ['HBO/WO Bouwkunde of Civiele Techniek', 'Minimaal 8 jaar ervaring in gebiedsontwikkeling of vastgoed', 'Ervaring met modulaire en industriële bouwconcepten', 'Sterk netwerk in de bouwsector', 'Onderhandelen en presenteren op directieniveau'],
  },
  v007: {
    id: 'v007', title: 'BIM-coördinator', location: 'Amersfoort',
    department: 'Engineering', hours: '36-40 uur', daysOpen: 18, urgency: 'normaal',
    hmName: 'Pieter van Dam', hmEmail: 'p.vandam@hegeman.nl',
    description: 'Als BIM-coördinator ben je de spil in de digitale bouwomgeving. Je coördineert de BIM-processen tussen engineering, uitvoering en opdrachtgevers en zorgt voor een foutloze informatieoverdracht.',
    requirements: ['HBO Bouwkunde, Bouwtechnische Informatica of vergelijkbaar', 'Minimaal 3 jaar BIM-coördinatie-ervaring', 'Revit of Archicad (gevorderd)', 'Bekend met IFC, NL/SfB, BIM-protocol', 'Communicatief en analytisch sterk'],
  },
  v011: {
    id: 'v011', title: 'Tendermanager Infra', location: 'Nijverdal',
    department: 'Infra', hours: '32-40 uur', daysOpen: 9, urgency: 'hoog',
    hmName: 'Marc de Boer', hmEmail: 'm.deboer@hegeman.nl',
    description: 'Als Tendermanager Infra ben je verantwoordelijk voor het complete aanbestedingsproces van infrastructurele projecten. Van strategiebepaling tot en met het indienen van de inschrijving.',
    requirements: ['HBO/WO Civiele Techniek, Bouwkunde of vergelijkbaar', 'Minimaal 5 jaar tenderervaring in de GWW/infra-sector', 'Kennis van UAV-gc en DBFM-contracten', 'Sterk in samenwerken met multidisciplinaire teams', 'Woonachtig in Oost-Nederland'],
  },
}

// Mock analytics per vacancy
function getMockAnalytics(id: string) {
  const seed = parseInt(id.replace('v', ''), 10) || 1
  return {
    views: 120 + seed * 47,
    applications: 4 + seed * 2,
    avgScore: (5 + (seed % 4) * 0.7).toFixed(1),
    conversionRate: (8 + seed * 2) + '%',
    sourcingCandidates: seed * 5 + 3,
    emailsSent: seed * 3 + 1,
    agentActionsThisWeek: seed * 2 + 1,
    pipeline: [
      { stage: 'Nieuw', count: 2 + (seed % 3) },
      { stage: 'Screening', count: 1 + (seed % 2) },
      { stage: 'Telefonisch', count: seed % 3 },
      { stage: 'Gesprek', count: seed % 2 },
      { stage: 'Aanbod', count: seed > 3 ? 1 : 0 },
    ],
  }
}

// Mock agent activity per vacancy
function getMockActivity(title: string) {
  return [
    { type: 'intake', text: `Kandidaat gescoord: Ahmed Karim — score 8/10`, time: '2 uur geleden', status: 'done' },
    { type: 'sourcing', text: `14 kandidaten gesourced via Apollo.io`, time: '8 uur geleden', status: 'pending' },
    { type: 'communication', text: `Ontvangstbevestiging verstuurd naar Lisa Vermeer`, time: 'Gisteren 14:22', status: 'done' },
    { type: 'agency', text: `Bureau-briefing verstuurd naar Yacht Groep`, time: 'Gisteren 09:05', status: 'done' },
    { type: 'marketing', text: `Mediaplan opgesteld — wacht op goedkeuring`, time: '3 dagen geleden', status: 'pending' },
  ]
}

const agentTypeColor: Record<string, string> = {
  intake: 'bg-blue-100 text-blue-700',
  sourcing: 'bg-purple-100 text-purple-700',
  communication: 'bg-green-100 text-green-700',
  agency: 'bg-amber-100 text-amber-700',
  marketing: 'bg-orange-100 text-orange-700',
}

// Recommended agent actions per vacancy
const RECOMMENDED_ACTIONS = [
  { id: 'ra1', icon: Search, label: 'Nieuwe sourcing run starten', description: 'Apollo.io opnieuw afzoeken op basis van huidige vacature', agent: 'sourcing-agent', color: 'text-purple-600', bg: 'bg-purple-50 border-purple-100' },
  { id: 'ra2', icon: Megaphone, label: 'Marketingcampagne starten', description: 'Mediaplan opstellen voor Meta Ads + Indeed', agent: 'marketing-agent', color: 'text-orange-600', bg: 'bg-orange-50 border-orange-100' },
  { id: 'ra3', icon: FileText, label: 'Bureau-briefing opstellen', description: 'Relevante bureaus automatisch briefen op deze vacature', agent: 'agency-agent', color: 'text-amber-600', bg: 'bg-amber-50 border-amber-100' },
]

export default async function VacancyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const vacancy = VACANCIES[id] ?? {
    id: id,
    title: 'Vacature',
    location: 'Nederland',
    department: 'Hegeman',
    hours: '32-40 uur',
    daysOpen: 0,
    urgency: 'normaal',
    hmName: 'Onbekend',
    hmEmail: '',
    description: 'Geen omschrijving beschikbaar.',
    requirements: [],
  }

  const analytics = getMockAnalytics(id)
  const activity = getMockActivity(vacancy.title)
  const pipelineTotal = analytics.pipeline.reduce((s, p) => s + p.count, 0)

  return (
    <div className="p-8 max-w-6xl">
      {/* Back */}
      <Link href="/vacancies" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-600 mb-6">
        <ArrowLeft size={14} /> Alle vacatures
      </Link>

      {/* Header */}
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-orange-50 border border-orange-100 text-orange-700">
              {vacancy.department}
            </span>
            {vacancy.urgency !== 'normaal' && (
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${vacancy.urgency === 'kritisch' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-amber-50 text-amber-600 border border-amber-100'}`}>
                Urgentie: {vacancy.urgency}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{vacancy.title}</h1>
          <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
            <span className="flex items-center gap-1"><MapPin size={13} />{vacancy.location}</span>
            <span className="flex items-center gap-1"><Clock size={13} />{vacancy.hours}</span>
            <span className="flex items-center gap-1"><Clock size={13} />{vacancy.daysOpen} dagen open</span>
          </div>
        </div>
        {/* HM contact */}
        <div className="flex-shrink-0 bg-white border border-slate-200 rounded-xl p-4 min-w-48">
          <p className="text-xs text-slate-400 mb-1">Hiring Manager</p>
          <p className="text-sm font-semibold text-slate-800">{vacancy.hmName}</p>
          <a href={`mailto:${vacancy.hmEmail}`} className="text-xs text-orange-500 hover:underline flex items-center gap-1 mt-1">
            <Mail size={11} /> Mailen
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: main content */}
        <div className="lg:col-span-2 space-y-6">

          {/* Analytics strip */}
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Paginaweergaven', value: analytics.views, icon: TrendingUp, color: 'text-blue-500' },
              { label: 'Sollicitaties', value: analytics.applications, icon: Users, color: 'text-green-500' },
              { label: 'Gem. fit score', value: analytics.avgScore + '/10', icon: CheckCircle, color: 'text-orange-500' },
              { label: 'Gesourced', value: analytics.sourcingCandidates, icon: Search, color: 'text-purple-500' },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-3 text-center">
                <s.icon size={16} className={`${s.color} mx-auto mb-1`} />
                <p className="text-lg font-bold text-slate-900">{s.value}</p>
                <p className="text-xs text-slate-400">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Pipeline */}
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">Pipeline ({pipelineTotal} kandidaten)</h2>
            </div>
            <div className="p-5">
              <div className="flex items-end gap-3">
                {analytics.pipeline.map((p, i) => {
                  const pct = pipelineTotal > 0 ? Math.round((p.count / pipelineTotal) * 100) : 0
                  const height = Math.max(p.count * 20, p.count > 0 ? 20 : 8)
                  return (
                    <div key={p.stage} className="flex-1 flex flex-col items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{p.count}</span>
                      <div className="w-full rounded-t-lg transition-all" style={{
                        height: `${height}px`,
                        backgroundColor: i === 0 ? '#e8520a' : i === 1 ? '#f97316' : i === 2 ? '#fb923c' : i === 3 ? '#fdba74' : '#fed7aa',
                      }} />
                      <p className="text-xs text-slate-500 text-center leading-tight">{p.stage}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Agent activity */}
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">Agent activiteit</h2>
              <Link href="/activity" className="text-xs text-orange-500 hover:underline">Alles →</Link>
            </div>
            <div className="divide-y divide-slate-50">
              {activity.map((item, i) => (
                <div key={i} className="flex items-start gap-3 px-5 py-3.5">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 mt-0.5 ${agentTypeColor[item.type] ?? 'bg-slate-100 text-slate-600'}`}>
                    {item.type}
                  </span>
                  <div className="flex-1">
                    <p className="text-sm text-slate-800">{item.text}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{item.time}</p>
                  </div>
                  {item.status === 'pending' && (
                    <span className="flex-shrink-0 text-xs text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">review</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Vacancy description */}
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">Vacatureomschrijving</h2>
            </div>
            <div className="p-5">
              <p className="text-sm text-slate-700 leading-relaxed mb-4">{vacancy.description}</p>
              {vacancy.requirements.length > 0 && (
                <>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Vereisten</p>
                  <ul className="space-y-1.5">
                    {vacancy.requirements.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                        <span className="text-orange-400 mt-0.5 flex-shrink-0">•</span>
                        {r}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* HM Actions */}
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">Acties</h2>
            </div>
            <div className="p-4 space-y-2">
              <a href={`mailto:${vacancy.hmEmail}?subject=Update ${vacancy.title}`}
                className="flex items-center gap-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                <Mail size={14} className="text-slate-400" />
                Hiring manager mailen
              </a>
              <Link href="/approvals"
                className="flex items-center gap-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                <CheckCircle size={14} className="text-slate-400" />
                Openstaande goedkeuringen
              </Link>
              <a href={`https://app.recruitee.com/o/hegeman/jobs`} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                <Users size={14} className="text-slate-400" />
                Bekijk in Recruitee ↗
              </a>
            </div>
          </div>

          {/* Recommended agent actions */}
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <Bot size={14} className="text-slate-400" />
              <h2 className="font-semibold text-slate-900">Aanbevolen agent-acties</h2>
            </div>
            <div className="p-4 space-y-2">
              {RECOMMENDED_ACTIONS.map(action => (
                <button key={action.id}
                  className={`flex items-start gap-3 w-full rounded-lg border p-3 text-left hover:opacity-80 transition-opacity ${action.bg}`}>
                  <action.icon size={16} className={`${action.color} flex-shrink-0 mt-0.5`} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800">{action.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{action.description}</p>
                    <p className="text-xs text-slate-400 mt-1">via {action.agent}</p>
                  </div>
                  <ChevronRight size={14} className="text-slate-300 flex-shrink-0 mt-1" />
                </button>
              ))}
            </div>
          </div>

          {/* Quick stats */}
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">Week statistieken</h2>
            </div>
            <div className="divide-y divide-slate-50">
              {[
                { label: 'Agent acties', value: analytics.agentActionsThisWeek },
                { label: 'E-mails verstuurd', value: analytics.emailsSent },
                { label: 'Conversie', value: analytics.conversionRate },
                { label: 'Apollo runs', value: analytics.sourcingCandidates > 0 ? Math.ceil(analytics.sourcingCandidates / 15) : 0 },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between px-5 py-2.5">
                  <span className="text-xs text-slate-500">{s.label}</span>
                  <span className="text-sm font-semibold text-slate-900">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
