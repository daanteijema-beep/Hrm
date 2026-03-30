import AgentDetailLayout from '@/components/AgentDetailLayout'

export default function InsightsAgentPage() {
  return (
    <AgentDetailLayout
      id="insights"
      label="Insights Agent"
      color="cyan"
      status="idle"
      trigger="Wekelijks (elke maandag 08:00)"
      triggerType="cron"
      description="Analyseert wekelijks de gezondheid van alle actieve pipelines. Identificeert bottlenecks, stagnerende vacatures en vroege uitval. Stuurt een rapport met concrete aanbevelingen naar het recruitmentteam."
      workflow={[
        {
          label: 'Weekelijkse cron (maandag 08:00)',
          description: 'Vercel triggert automatisch het insights-endpoint elke maandagochtend om 08:00.',
          tool: 'Vercel Cron',
          auto: true,
        },
        {
          label: 'Alle actieve vacatures ophalen',
          description: 'Alle gepubliceerde vacatures ophalen uit Supabase inclusief pipeline-data per fase.',
          tool: 'Supabase',
          auto: true,
        },
        {
          label: 'Pipeline-analyse via Claude Sonnet',
          description: 'Claude analyseert per vacature: doorlooptijd, uitvalpercentage per fase, tijd-tot-invulling. Identificeert bottlenecks en stagnaties.',
          tool: 'Claude Sonnet',
          auto: true,
        },
        {
          label: 'Inzichten opslaan in Supabase',
          description: 'Gegenereerde inzichten (gezondheid, bottleneck, aanbeveling) per vacature opgeslagen voor het analytics-dashboard.',
          tool: 'Supabase',
          auto: true,
        },
        {
          label: 'Rapport versturen',
          description: 'Overzichtsrapport met alle pipeline-inzichten en aanbevolen acties verstuurd naar het recruitmentteam via e-mail.',
          tool: 'Power Automate',
          auto: true,
        },
      ]}
      stats={[
        { label: 'Acties vandaag', value: 0 },
        { label: 'Vacatures geanalyseerd', value: 14 },
        { label: 'Bottlenecks gevonden', value: 3 },
        { label: 'Laatste run', value: 'Maandag 08:00' },
        { label: 'Volgende run', value: 'Maandag 08:00' },
      ]}
      recentActivity={[
        {
          action: 'Pipeline-analyse afgerond — 14 vacatures geanalyseerd',
          detail: '3 bottlenecks geïdentificeerd · Rapport verstuurd naar team',
          time: 'Maandag 08:02',
          type: 'ok',
        },
        {
          action: 'Pipeline-analyse afgerond — 12 vacatures geanalyseerd',
          detail: '2 stagnerende vacatures · Aanbeveling: sourcing verhogen',
          time: 'Vorige week maandag',
          type: 'ok',
        },
      ]}
      settingsSection={
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Schema</label>
            <div className="h-8 px-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center text-sm text-slate-700">
              Elke maandag om 08:00
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-400">Schema aanpassen via vercel.json in de codebase.</p>
          </div>
        </div>
      }
    />
  )
}
