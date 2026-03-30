import AgentDetailLayout from '@/components/AgentDetailLayout'

export default function RediscoveryAgentPage() {
  return (
    <AgentDetailLayout
      id="rediscovery"
      label="Herontdekking Agent"
      color="teal"
      status="idle"
      trigger="Vacature gepubliceerd in Recruitee"
      triggerType="webhook"
      description="Matcht nieuwe vacatures aan vroegere kandidaten die eerder zijn afgewezen of gearchiveerd. Stelt gepersonaliseerde re-engagement e-mails op voor veelbelovende matches. Verbetert de time-to-hire door slim gebruik van het bestaande kandidatenbestand."
      workflow={[
        {
          label: 'Webhook: job_published',
          description: 'Recruitee stuurt een webhook zodra een vacature online gaat — inclusief vacature-ID en omschrijving.',
          tool: 'Recruitee',
          auto: true,
        },
        {
          label: 'Archief doorzoeken',
          description: 'Vroegere kandidaten ophalen uit Supabase: score ≥ 5, max 2 jaar geleden, niet al gekoppeld aan deze vacature.',
          tool: 'Supabase',
          auto: true,
        },
        {
          label: 'Matches scoren via Claude',
          description: 'Claude beoordeelt elke vroegere kandidaat op de nieuwe vacature: functie-match, locatie, senioriteit en tijd sinds laatste contact.',
          tool: 'Claude Sonnet',
          auto: true,
        },
        {
          label: 'Re-engagement e-mail opstellen',
          description: 'Gepersonaliseerde e-mail opstellen per match: verwijst naar eerdere sollicitatie, legt nieuwe kans uit, informeel en warm van toon.',
          tool: 'Claude Sonnet',
          auto: true,
        },
        {
          label: 'Approval queue',
          description: 'Alle re-engagement e-mails verschijnen in de approval queue. Recruiter keurt goed voor verzending — nooit automatisch verstuurd.',
          tool: 'Supabase',
          auto: false,
        },
      ]}
      stats={[
        { label: 'Acties vandaag', value: 0 },
        { label: 'Kandidaten gematcht', value: 0 },
        { label: 'Goedkeuringen in queue', value: 0 },
        { label: 'Responspercentage', value: 'n.v.t.' },
        { label: 'Status', value: 'Wacht op vacature' },
      ]}
      recentActivity={[]}
      settingsSection={
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Minimale kandidaatscore (≥)</label>
            <div className="flex items-center gap-2">
              <div className="h-8 w-16 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center text-sm font-semibold text-slate-700">5</div>
              <span className="text-xs text-slate-400">Alleen kwaliteitskandidaten</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Max. leeftijd kandidaat (dagen)</label>
            <div className="flex items-center gap-2">
              <div className="h-8 w-16 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center text-sm font-semibold text-slate-700">730</div>
              <span className="text-xs text-slate-400">2 jaar terug</span>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-400">Instellingen zijn hier straks aanpasbaar. Nu via code.</p>
          </div>
        </div>
      }
    />
  )
}
