import AgentDetailLayout from '@/components/AgentDetailLayout'

export default function HmUpdateAgentPage() {
  return (
    <AgentDetailLayout
      id="hm-update"
      label="HM Update Agent"
      color="amber"
      status="idle"
      trigger="Wekelijks — elke maandag om 09:00"
      triggerType="cron"
      description="Houdt hiring managers automatisch op de hoogte van de status van hun vacatures. Elke week een overzichtelijk bericht: hoeveel kandidaten, in welke fase, en wat de aanbevolen volgende actie is. Altijd ter goedkeuring voordat het verstuurd wordt."
      workflow={[
        {
          label: 'Cron: maandag 09:00',
          description: 'Wekelijkse cron job start de HM Update Agent. Haalt alle actieve vacatures op met een gekoppelde hiring manager.',
          tool: 'Cron',
          auto: true,
        },
        {
          label: 'Vacatures + kandidaten ophalen',
          description: 'Per vacature: alle actieve kandidaten ophalen uit Recruitee, gesorteerd op fase. Alleen kandidaten in actieve stages worden meegenomen.',
          tool: 'Recruitee API',
          auto: true,
        },
        {
          label: 'HM-update opstellen via Claude Sonnet',
          description: 'Per vacature schrijft Claude een beknopte update voor de hiring manager: pipeline-overzicht in tabel, highlights, en een aanbevolen actie (bijv. "3 kandidaten klaar voor gesprek").',
          tool: 'Claude Sonnet',
          auto: true,
        },
        {
          label: 'Update naar approval queue',
          description: 'Elke HM-update verschijnt als losse approval-kaart, gesorteerd per vacature. Jij leest de tekst, past eventueel aan, en keurt goed.',
          tool: 'Supabase',
          auto: true,
        },
        {
          label: 'Jij keurt goed',
          description: 'Na goedkeuring wordt de update verstuurd via Power Automate naar het e-mailadres van de hiring manager.',
        },
        {
          label: 'E-mail versturen naar hiring manager',
          description: 'Verstuurd via Outlook (Power Automate), ondertekend als de recruiter. Log aangemaakt in Supabase.',
          tool: 'Power Automate',
        },
      ]}
      stats={[
        { label: 'Acties vandaag', value: 1 },
        { label: 'Updates deze week', value: 4 },
        { label: 'Goedkeuringsrate', value: '95%' },
        { label: 'Actieve HM-contacten', value: 3 },
        { label: 'Volgende run', value: 'Maandag 09:00' },
      ]}
      recentActivity={[
        {
          action: 'HM-update opgesteld voor Pieter van Dam',
          detail: 'Overzicht 3 vacatures · Wacht op goedkeuring',
          time: '2 uur geleden',
          type: 'pending',
        },
        {
          action: 'HM-update verstuurd naar Karin Janssen',
          detail: 'Vacature: Senior Projectleider Enschede · Goedgekeurd',
          time: 'Vorige week ma',
          type: 'ok',
        },
      ]}
    />
  )
}
