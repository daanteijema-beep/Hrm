import AgentDetailLayout from '@/components/AgentDetailLayout'

export default function MarketingAgentPage() {
  return (
    <AgentDetailLayout
      id="marketing"
      label="Marketing Agent"
      color="orange"
      status="idle"
      trigger="Vacature gepubliceerd in Recruitee"
      triggerType="webhook"
      description="Stelt een compleet marketingadvies op zodra een vacature live gaat: welke kanalen, welk budget, welke doelgroep, welke boodschap. Na goedkeuring voert de agent de campagnes daadwerkelijk uit — op Meta, Google, Indeed, of via interne referrals."
      workflow={[
        {
          label: 'Webhook: job_published',
          description: 'Recruitee meldt dat een nieuwe vacature gepubliceerd is. De marketing agent ontvangt vacaturetitel, locatie, afdeling en omschrijving.',
          tool: 'Recruitee',
          auto: true,
        },
        {
          label: 'Kanaaladvies genereren via Claude Sonnet',
          description: 'Claude analyseert de vacature en stelt een mediaplan op: welke kanalen zijn geschikt (Meta, Google, Indeed, interne referral, LinkedIn), wat is het aanbevolen budget per kanaal, en wat is de doelgroep.',
          tool: 'Claude Sonnet',
          auto: true,
        },
        {
          label: 'Campagneteksten en advertenties schrijven',
          description: 'Per kanaal schrijft Claude de juiste content: een korte Meta-advertentie, een Google Ads-tekst, een Indeed-jobomschrijving, en een interne referral-mail.',
          tool: 'Claude Sonnet',
          auto: true,
        },
        {
          label: 'Mediaplan naar approval queue',
          description: 'Het volledige plan — kanalen, budgetten, teksten — verschijnt als één approval-kaart. Jij beslist welke kanalen je activeert en past eventueel budgetten aan.',
          tool: 'Supabase',
          auto: true,
        },
        {
          label: 'Jij keurt goed (per kanaal aan/uit)',
          description: 'Per kanaal kun je kiezen: activeren, budget aanpassen of overslaan. Na goedkeuring voert de agent uit.',
        },
        {
          label: 'Meta Ads: campagne aanmaken',
          description: 'Via de Meta Marketing API wordt een campagne aangemaakt met de goedgekeurde doelgroep, budget en advertentietekst. Ad set + ad worden gepubliceerd.',
          tool: 'Meta Ads API',
        },
        {
          label: 'Google Ads / Indeed / Interne referral',
          description: 'Google Ads via API, Indeed via job-posting API, interne referral via Power Automate (e-mail naar alle medewerkers).',
          tool: 'Google / Indeed / Power Automate',
        },
        {
          label: 'Wekelijkse rapportage',
          description: 'Agent rapporteert wekelijks: impressies, clicks, kosten per click, sollicitaties per kanaal. Komt in de activiteitenfeed.',
          tool: 'Meta + Google API',
          auto: true,
        },
      ]}
      stats={[
        { label: 'Acties vandaag', value: 0 },
        { label: 'Status', value: 'Binnenkort actief' },
        { label: 'Kanalen ondersteund', value: '4' },
        { label: 'Meta, Google, Indeed, Referral', value: '—' },
      ]}
      recentActivity={[]}
      settingsSection={
        <div className="space-y-3">
          <div>
            <p className="text-xs font-medium text-slate-600 mb-2">Kanalen</p>
            <div className="space-y-1.5">
              {[
                { name: 'Meta Ads', status: 'Nog niet gekoppeld' },
                { name: 'Google Ads', status: 'Nog niet gekoppeld' },
                { name: 'Indeed', status: 'Nog niet gekoppeld' },
                { name: 'Interne referral', status: 'Via Power Automate' },
              ].map(c => (
                <div key={c.name} className="flex items-center justify-between">
                  <span className="text-xs text-slate-600">{c.name}</span>
                  <span className="text-xs text-slate-400">{c.status}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100">
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-100 px-2 py-0.5 text-xs font-medium text-orange-600">
              Binnenkort beschikbaar
            </span>
          </div>
        </div>
      }
    />
  )
}
