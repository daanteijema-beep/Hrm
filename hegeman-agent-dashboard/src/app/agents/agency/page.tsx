import AgentDetailLayout from '@/components/AgentDetailLayout'

export default function AgencyAgentPage() {
  return (
    <AgentDetailLayout
      id="agency"
      label="Bureau Agent"
      color="rose"
      status="active"
      trigger="Vacature gepubliceerd in Recruitee"
      triggerType="webhook"
      description="Brieft uitzend- en wervingsbureaus automatisch zodra een passende vacature live gaat. Selecteert relevante bureaus op basis van specialisatie, stelt een gepersonaliseerde briefing op, en verwerkt ook inkomende CV's van bureaus — die direct als kandidaten in Recruitee worden gezet."
      workflow={[
        {
          label: 'Webhook: job_published',
          description: 'Recruitee meldt dat een vacature gepubliceerd is. De agent ontvangt volledige vacaturedata inclusief functie, locatie en afdeling.',
          tool: 'Recruitee',
          auto: true,
        },
        {
          label: 'Relevante bureaus selecteren',
          description: 'Supabase-database met actieve bureaus doorzoeken op specialisatie die matcht met de vacature. Bureaus die al actief zijn voor deze vacature worden overgeslagen.',
          tool: 'Supabase',
          auto: true,
        },
        {
          label: 'Bureau-briefing opstellen via Claude Sonnet',
          description: 'Per bureau schrijft Claude een gepersonaliseerde briefing: vacatureomschrijving, functie-eisen, Hegeman-context, en een duidelijk verzoek om kandidaten aan te leveren.',
          tool: 'Claude Sonnet',
          auto: true,
        },
        {
          label: 'Briefing naar approval queue',
          description: 'Elke briefing verschijnt als losse kaart per bureau. Jij leest, past eventueel aan, en keurt goed.',
          tool: 'Supabase',
          auto: true,
        },
        {
          label: 'Na goedkeuring: e-mail versturen',
          description: 'Bureau-briefing verstuurd via Power Automate naar het bureau-contactpersoon. Agency assignment aangemaakt in Supabase.',
          tool: 'Power Automate',
        },
        {
          label: 'Inkomende CV\'s verwerken',
          description: 'Stuurt een bureau een CV-reply? De agent herkent het bureau op e-mailadres, haalt de CV-tekst op, en maakt automatisch een kandidaat aan in Recruitee in de stage "Bureau-aanlevering".',
          tool: 'Power Automate + Recruitee API',
          auto: true,
        },
      ]}
      stats={[
        { label: 'Acties vandaag', value: 2 },
        { label: 'Aktieve bureaus', value: 6 },
        { label: 'Briefings deze week', value: 3 },
        { label: 'Goedkeuringsrate', value: '85%' },
        { label: 'Inkomende CV\'s deze week', value: 4 },
      ]}
      recentActivity={[
        {
          action: 'Bureau-briefing opgesteld: Yacht Groep',
          detail: 'Vacature: Senior Ontwikkelmanager · Wacht op goedkeuring',
          time: '1 uur geleden',
          type: 'pending',
        },
        {
          action: 'Inkomende CV verwerkt — bureau Tempo-Team',
          detail: 'Kandidaat aangemaakt in Recruitee: Mark van Dijk · Stage: Bureau-aanlevering',
          time: 'Gisteren 11:34',
          type: 'ok',
        },
        {
          action: 'Bureau-briefing verstuurd: Randstad',
          detail: 'Vacature: Uitvoerder Nijverdal · Goedgekeurd door Daan',
          time: 'Gisteren 09:05',
          type: 'ok',
        },
      ]}
      settingsSection={
        <div className="space-y-3">
          <div>
            <p className="text-xs font-medium text-slate-600 mb-2">Aktieve bureaus (6)</p>
            <div className="space-y-1">
              {['Yacht Groep', 'Randstad', 'Tempo-Team', 'Michael Page', 'Brunel', 'YER'].map(b => (
                <div key={b} className="flex items-center justify-between">
                  <span className="text-xs text-slate-600">{b}</span>
                  <div className="h-1.5 w-1.5 rounded-full bg-green-400" />
                </div>
              ))}
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 text-xs text-slate-400">
            Bureaus beheren via Instellingen → Bureaus
          </div>
        </div>
      }
    />
  )
}
