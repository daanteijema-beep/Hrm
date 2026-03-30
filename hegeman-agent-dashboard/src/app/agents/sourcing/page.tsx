import AgentDetailLayout from '@/components/AgentDetailLayout'

export default function SourcingAgentPage() {
  return (
    <AgentDetailLayout
      id="sourcing"
      label="Sourcing Agent"
      color="purple"
      status="active"
      trigger="Vacature gepubliceerd in Recruitee"
      triggerType="webhook"
      description="Zoekt actief passieve kandidaten via Apollo.io zodra een vacature live gaat. Claude vertaalt de vacature naar gerichte zoekparameters, Apollo levert kandidatenprofielen, en Claude scoort elke kandidaat op fit. Alleen kandidaten met score ≥ 6 verschijnen in jouw approval queue."
      workflow={[
        {
          label: 'Webhook: job_published',
          description: 'Recruitee stuurt een webhook zodra een vacature gepubliceerd wordt — inclusief volledige vacaturedata.',
          tool: 'Recruitee',
          auto: true,
        },
        {
          label: 'Zoekstrategie genereren via Claude Sonnet',
          description: 'Claude analyseert de vacature en stelt Apollo.io zoekparameters op: functietitels (NL + EN), locaties, senioriteit, sector-keywords. Output is een JSON-object klaar voor de Apollo API.',
          tool: 'Claude Sonnet',
          auto: true,
        },
        {
          label: 'Kandidaten ophalen via Apollo.io',
          description: 'Apollo People Search API aangeroepen met de gegenereerde parameters. Haalt maximaal 25 profielen op per run: naam, huidige functie, bedrijf, locatie, LinkedIn-URL, e-mail (indien beschikbaar).',
          tool: 'Apollo.io API',
          auto: true,
        },
        {
          label: 'Kandidaten scoren via Claude Haiku',
          description: 'Claude Haiku scoort elke kandidaat op vier dimensies: functie-match (40%), sector-ervaring (30%), locatie (20%), senioriteit (10%). Score 1–10. Drempel: 6.',
          tool: 'Claude Haiku',
          auto: true,
        },
        {
          label: 'Top-kandidaten naar approval queue',
          description: 'Kandidaten met score ≥ 6 krijgen een approval-kaart in het dashboard. Elke kaart toont: naam, huidige functie, bedrijf, locatie, LinkedIn, e-mail, score en pitch van Claude.',
          tool: 'Supabase',
          auto: true,
        },
        {
          label: 'Jij beslist: Goedkeuren of Afwijzen',
          description: 'Goedkeuren → kandidaat aangemaakt in Recruitee in de stage "Gesourced". Afwijzen → kaart gesloten, kandidaat bewaard voor toekomstige vacatures.',
        },
        {
          label: 'Kandidaat aanmaken in Recruitee',
          description: 'Na goedkeuring: kandidaatprofiel aangemaakt via Recruitee API met LinkedIn-URL, huidige functie en de sourcing-note van Claude.',
          tool: 'Recruitee API',
        },
      ]}
      stats={[
        { label: 'Acties vandaag', value: 3 },
        { label: 'Gesourced deze week', value: 47 },
        { label: 'Goedgekeurd', value: 11 },
        { label: 'Goedkeuringsrate', value: '71%' },
        { label: 'Gem. score top-kandidaten', value: '7.4 / 10' },
      ]}
      recentActivity={[
        {
          action: '12 kandidaten gesourced — Senior Projectleider Nijverdal',
          detail: '8 boven drempel (score ≥6) · In approval queue',
          time: '1 uur geleden',
          type: 'pending',
        },
        {
          action: 'Jan de Vries goedgekeurd → Recruitee',
          detail: 'Score: 9/10 · Senior Projectleider @ Dura Vermeer',
          time: 'Gisteren 15:44',
          type: 'ok',
        },
        {
          action: '8 kandidaten gesourced — BIM-coördinator Amsterdam',
          detail: '5 boven drempel · 2 goedgekeurd, 3 afgewezen',
          time: 'Gisteren 09:12',
          type: 'ok',
        },
      ]}
      settingsSection={
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Scoredrempel (min. voor approval queue)</label>
            <div className="flex items-center gap-2">
              <div className="h-8 w-16 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center text-sm font-semibold text-slate-700">6</div>
              <span className="text-xs text-slate-400">/ 10</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Kandidaten per run</label>
            <div className="flex items-center gap-2">
              <div className="h-8 w-16 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center text-sm font-semibold text-slate-700">25</div>
              <span className="text-xs text-slate-400">Apollo max per call</span>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-400 font-medium mb-1">Apollo.io</p>
            <div className="flex items-center gap-1.5">
              <div className="h-1.5 w-1.5 rounded-full bg-green-400" />
              <span className="text-xs text-slate-500">API key geconfigureerd</span>
            </div>
          </div>
        </div>
      }
    />
  )
}
