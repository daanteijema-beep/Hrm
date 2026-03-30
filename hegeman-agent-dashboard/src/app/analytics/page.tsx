import Link from 'next/link'
import { TrendingUp, Users, Zap, Search, Mail, CheckCircle, Clock, BarChart2, ArrowUpRight, MapPin } from 'lucide-react'

// Real vacancies with mock analytics data
const vacancyAnalytics = [
  { id: 'v001', title: 'Uitvoerder Renovatie & Transformatie', location: 'Zwolle', department: 'Services', views: 312, applications: 4, avgScore: 6.8, sourced: 18, emailsSent: 7, daysOpen: 3, convRate: 1.3 },
  { id: 'v002', title: 'Werkvoorbereider Civiel', location: 'Nijverdal', department: 'Infra', views: 187, applications: 7, avgScore: 7.1, sourced: 23, emailsSent: 12, daysOpen: 12, convRate: 3.7 },
  { id: 'v003', title: 'Senior Bouwkundig Werkvoorbereider', location: 'Amersfoort', department: 'Services', views: 144, applications: 3, avgScore: 5.9, sourced: 11, emailsSent: 5, daysOpen: 8, convRate: 2.1 },
  { id: 'v004', title: 'Senior Ontwikkelmanager', location: 'Amersfoort', department: 'Industrieel Bouwen', views: 98, applications: 2, avgScore: 7.4, sourced: 31, emailsSent: 9, daysOpen: 21, convRate: 2.0 },
  { id: 'v005', title: 'Senior Werkvoorbereider Houtbouw', location: 'Amersfoort', department: 'Bouw', views: 201, applications: 5, avgScore: 6.5, sourced: 19, emailsSent: 8, daysOpen: 14, convRate: 2.5 },
  { id: 'v006', title: 'Kostendeskundige', location: 'Amersfoort', department: 'Tender', views: 278, applications: 9, avgScore: 6.2, sourced: 22, emailsSent: 14, daysOpen: 6, convRate: 3.2 },
  { id: 'v007', title: 'BIM-coördinator', location: 'Amersfoort', department: 'Engineering', views: 233, applications: 6, avgScore: 7.0, sourced: 24, emailsSent: 10, daysOpen: 18, convRate: 2.6 },
  { id: 'v008', title: 'Contractmanager', location: 'Amersfoort', department: 'Management', views: 67, applications: 1, avgScore: 5.0, sourced: 38, emailsSent: 6, daysOpen: 30, convRate: 1.5 },
  { id: 'v009', title: 'Bouwteammanager Modulaire Projecten', location: 'Amersfoort', department: 'Bouw', views: 88, applications: 3, avgScore: 7.8, sourced: 42, emailsSent: 11, daysOpen: 45, convRate: 3.4 },
  { id: 'v010', title: 'Uitvoerder Service & Onderhoud', location: 'Den Haag', department: 'Services', views: 344, applications: 11, avgScore: 6.4, sourced: 16, emailsSent: 16, daysOpen: 5, convRate: 3.2 },
  { id: 'v011', title: 'Tendermanager Infra', location: 'Nijverdal', department: 'Infra', views: 156, applications: 8, avgScore: 7.2, sourced: 27, emailsSent: 13, daysOpen: 9, convRate: 5.1 },
  { id: 'v012', title: 'Uitvoerder Houtbouw', location: 'Amsterdam', department: 'Bouw', views: 198, applications: 3, avgScore: 6.9, sourced: 14, emailsSent: 5, daysOpen: 4, convRate: 1.5 },
  { id: 'v013', title: 'Tendermanager', location: 'Amersfoort', department: 'Procurement', views: 134, applications: 4, avgScore: 6.7, sourced: 29, emailsSent: 9, daysOpen: 22, convRate: 3.0 },
  { id: 'v014', title: 'Werkvoorbereider Service en Onderhoud', location: 'Amersfoort', department: 'Services', views: 169, applications: 6, avgScore: 6.1, sourced: 17, emailsSent: 10, daysOpen: 11, convRate: 3.6 },
]

const agentStats = [
  { agent: 'Intake', actionsTotal: 68, approvalRate: 92, color: 'bg-blue-500', light: 'bg-blue-50 text-blue-700' },
  { agent: 'Communicatie', actionsTotal: 41, approvalRate: 88, color: 'bg-green-500', light: 'bg-green-50 text-green-700' },
  { agent: 'Sourcing', actionsTotal: 14, approvalRate: 71, color: 'bg-purple-500', light: 'bg-purple-50 text-purple-700' },
  { agent: 'Marketing', actionsTotal: 2, approvalRate: null, color: 'bg-orange-500', light: 'bg-orange-50 text-orange-700' },
  { agent: 'HM Updates', actionsTotal: 8, approvalRate: 95, color: 'bg-amber-500', light: 'bg-amber-50 text-amber-700' },
  { agent: 'Bureaus', actionsTotal: 19, approvalRate: 85, color: 'bg-rose-500', light: 'bg-rose-50 text-rose-700' },
]

const totalViews = vacancyAnalytics.reduce((s, v) => s + v.views, 0)
const totalApplications = vacancyAnalytics.reduce((s, v) => s + v.applications, 0)
const totalSourced = vacancyAnalytics.reduce((s, v) => s + v.sourced, 0)
const totalEmails = vacancyAnalytics.reduce((s, v) => s + v.emailsSent, 0)
const avgConv = (vacancyAnalytics.reduce((s, v) => s + v.convRate, 0) / vacancyAnalytics.length).toFixed(1)
const avgScore = (vacancyAnalytics.reduce((s, v) => s + v.avgScore, 0) / vacancyAnalytics.length).toFixed(1)

export default function AnalyticsPage() {
  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
        <p className="text-slate-500 text-sm mt-1">Overzicht van alle recruitment-activiteit — vacatures, kandidaten, agent-prestaties</p>
      </div>

      {/* Top KPIs */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
        {[
          { label: 'Vacatureweergaven', value: totalViews.toLocaleString('nl-NL'), icon: TrendingUp, color: 'text-blue-500', bg: 'bg-blue-50' },
          { label: 'Sollicitaties', value: totalApplications, icon: Users, color: 'text-green-500', bg: 'bg-green-50' },
          { label: 'Gem. fit score', value: avgScore + '/10', icon: CheckCircle, color: 'text-orange-500', bg: 'bg-orange-50' },
          { label: 'Gesourced', value: totalSourced, icon: Search, color: 'text-purple-500', bg: 'bg-purple-50' },
          { label: 'E-mails verstuurd', value: totalEmails, icon: Mail, color: 'text-teal-500', bg: 'bg-teal-50' },
          { label: 'Gem. conversie', value: avgConv + '%', icon: BarChart2, color: 'text-rose-500', bg: 'bg-rose-50' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className={`h-8 w-8 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
              <s.icon size={16} className={s.color} />
            </div>
            <p className="text-xl font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5 leading-tight">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Agent performance */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Agent prestaties</h2>
          </div>
          <div className="divide-y divide-slate-50">
            {agentStats.map(a => (
              <div key={a.agent} className="px-5 py-3.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium text-slate-800">{a.agent}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${a.light}`}>
                    {a.approvalRate !== null ? `${a.approvalRate}% goed` : 'Binnenkort'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full ${a.color}`}
                      style={{ width: `${Math.min((a.actionsTotal / 70) * 100, 100)}%` }} />
                  </div>
                  <span className="text-xs text-slate-400 w-16 text-right">{a.actionsTotal} acties</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Best performing vacancies */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Beste conversie</h2>
            <span className="text-xs text-slate-400">sollicitaties / weergaven</span>
          </div>
          <div className="divide-y divide-slate-50">
            {[...vacancyAnalytics]
              .sort((a, b) => b.convRate - a.convRate)
              .slice(0, 6)
              .map(v => (
                <Link key={v.id} href={`/vacancies/${v.id}`}
                  className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors group">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate group-hover:text-orange-600 transition-colors">
                      {v.title}
                    </p>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                      <MapPin size={10} /> {v.location}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-slate-900">{v.convRate}%</p>
                    <p className="text-xs text-slate-400">{v.applications} van {v.views}</p>
                  </div>
                  <div className="w-20 flex-shrink-0">
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-orange-400"
                        style={{ width: `${Math.min(v.convRate * 15, 100)}%` }} />
                    </div>
                  </div>
                </Link>
              ))}
          </div>
        </div>
      </div>

      {/* Full vacancy table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Alle vacatures — analytics</h2>
          <span className="text-xs text-slate-400">Klik op een vacature voor details</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Vacature</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500">Views</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500">Sollicitaties</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500">Conversie</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500">Gem. score</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500">Gesourced</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500">Dagen open</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {vacancyAnalytics.map(v => (
                <tr key={v.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-800 group-hover:text-orange-600 transition-colors truncate max-w-64">
                      {v.title}
                    </p>
                    <p className="text-xs text-slate-400">{v.location} · {v.department}</p>
                  </td>
                  <td className="text-right px-4 py-3 text-slate-700 font-medium">{v.views}</td>
                  <td className="text-right px-4 py-3 text-slate-700 font-medium">{v.applications}</td>
                  <td className="text-right px-4 py-3">
                    <span className={`font-semibold ${v.convRate >= 4 ? 'text-green-600' : v.convRate >= 2 ? 'text-slate-700' : 'text-red-500'}`}>
                      {v.convRate}%
                    </span>
                  </td>
                  <td className="text-right px-4 py-3">
                    <span className={`font-semibold ${v.avgScore >= 7 ? 'text-green-600' : v.avgScore >= 5.5 ? 'text-slate-700' : 'text-red-500'}`}>
                      {v.avgScore}
                    </span>
                  </td>
                  <td className="text-right px-4 py-3 text-purple-600 font-medium">{v.sourced}</td>
                  <td className="text-right px-4 py-3">
                    <span className={`font-medium ${v.daysOpen > 30 ? 'text-red-500' : v.daysOpen > 14 ? 'text-orange-500' : 'text-slate-600'}`}>
                      {v.daysOpen}d
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/vacancies/${v.id}`}
                      className="text-slate-300 group-hover:text-orange-400 transition-colors">
                      <ArrowUpRight size={15} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
