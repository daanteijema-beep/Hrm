import AgentDetailLayout from '@/components/AgentDetailLayout'

export default function CommunicationAgentPage() {
  return (
    <AgentDetailLayout
      id="communication"
      label="Communicatie Agent"
      color="green"
      status="active"
      trigger="Kandidaat verplaatst naar nieuwe fase in Recruitee"
      triggerType="webhook"
      description="Stelt e-mails op voor elke fase in het wervingsproces — van ontvangstbevestiging tot uitnodiging voor gesprek en afwijzing. De agent schrijft altijd in de naam van de recruiter. Alleen ontvangstbevestigingen worden automatisch verstuurd; alle andere e-mails wachten op goedkeuring."
      workflow={[
        {
          label: 'Trigger: fase-overgang of nieuwe aanmelding',
          description: 'Webhook van Recruitee bij candidate_created (→ bevestiging) of move_on_pipeline (→ uitnodiging / afwijzing).',
          tool: 'Recruitee',
          auto: true,
        },
        {
          label: 'E-mailtype bepalen',
          description: 'Op basis van de fase-naam wordt bepaald welk type e-mail past: ontvangstbevestiging, uitnodiging telefonisch, uitnodiging gesprek, afwijzing vroeg/laat, of planningsverzoek.',
          auto: true,
        },
        {
          label: 'Kandidaat- en vacaturedata ophalen',
          description: 'Naam, e-mail, vacaturetitel en context ophalen uit Recruitee en Supabase voor gepersonaliseerde inhoud.',
          tool: 'Recruitee + Supabase',
          auto: true,
        },
        {
          label: 'E-mail opstellen via Claude',
          description: 'Claude Sonnet schrijft de e-mail in Hegeman-stijl: warm, direct, respectvol. Nooit AI-taal, nooit salarisbeloftes, altijd ondertekend als de recruiter.',
          tool: 'Claude Sonnet',
          auto: true,
        },
        {
          label: 'Ontvangstbevestiging: auto-versturen',
          description: 'Alleen dit type wordt direct verstuurd via de mailkoppeling (Power Automate → Outlook). Geen goedkeuring nodig.',
          tool: 'Power Automate',
          auto: true,
        },
        {
          label: 'Alle andere e-mails: approval queue',
          description: 'Afwijzingen, uitnodigingen en planningsverzoeken gaan naar de approval queue. Jij leest, past eventueel aan, en keurt goed.',
          tool: 'Supabase',
        },
        {
          label: 'Na goedkeuring: versturen',
          description: 'E-mail wordt verstuurd via Power Automate, log aangemaakt, kandidaatstatus bijgewerkt.',
          tool: 'Power Automate',
        },
      ]}
      stats={[
        { label: 'Acties vandaag', value: 5 },
        { label: 'Auto-verstuurd', value: 3 },
        { label: 'Wacht op goedkeuring', value: 2 },
        { label: 'Goedkeuringsrate', value: '88%' },
        { label: 'Verwerkt deze week', value: 14 },
      ]}
      recentActivity={[
        {
          action: 'Ontvangstbevestiging verstuurd — Thomas Hendriks',
          detail: 'Vacature: BIM-coördinator · Auto-verstuurd',
          time: '32 min geleden',
          type: 'ok',
        },
        {
          action: 'Afwijzingsmail opgesteld — Sandra Bakker',
          detail: 'Vacature: Werkvoorbereider Renovatie · Wacht op goedkeuring',
          time: '14 min geleden',
          type: 'pending',
        },
        {
          action: 'Uitnodiging telefonisch gesprek — Peter Smit',
          detail: 'Vacature: Senior Uitvoerder · Goedgekeurd en verstuurd',
          time: 'Gisteren 14:11',
          type: 'ok',
        },
      ]}
      settingsSection={
        <div className="space-y-3">
          <div>
            <p className="text-xs font-medium text-slate-600 mb-2">Auto-versturen ingeschakeld voor:</p>
            <div className="space-y-1">
              {['Ontvangstbevestiging'].map(t => (
                <div key={t} className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded bg-green-100 flex items-center justify-center">
                    <span className="text-green-600 text-xs">✓</span>
                  </div>
                  <span className="text-xs text-slate-600">{t}</span>
                </div>
              ))}
              {['Uitnodiging gesprek', 'Afwijzing', 'Planningsverzoek'].map(t => (
                <div key={t} className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded bg-slate-100 flex items-center justify-center">
                    <span className="text-slate-400 text-xs">—</span>
                  </div>
                  <span className="text-xs text-slate-400">{t} · approval vereist</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      }
    />
  )
}
