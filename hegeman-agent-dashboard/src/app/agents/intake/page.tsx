import AgentDetailLayout from '@/components/AgentDetailLayout'

export default function IntakeAgentPage() {
  return (
    <AgentDetailLayout
      id="intake"
      label="Intake Agent"
      color="blue"
      status="active"
      trigger="Kandidaat aangemeld in Recruitee"
      triggerType="webhook"
      description="Scoort nieuwe kandidaten automatisch zodra ze binnenkomen in Recruitee. Geeft een score van 1–10 op vier dimensies, voegt een gestructureerde note toe die het hele team kan zien, en maakt een recruiter-taak aan bij een hoge fit."
      workflow={[
        {
          label: 'Webhook: candidate_created',
          description: 'Recruitee stuurt een webhook zodra een nieuwe kandidaat binnenkomt — inclusief kandidaat-ID en vacature-ID.',
          tool: 'Recruitee',
          auto: true,
        },
        {
          label: 'Kandidaat ophalen',
          description: 'Volledige kandidaatdata ophalen via de Recruitee API: naam, e-mail, CV-tekst, motivatie, huidige functie.',
          tool: 'Recruitee API',
          auto: true,
        },
        {
          label: 'Vacature ophalen',
          description: 'Vacatureomschrijving, vereisten en locatie ophalen zodat Claude de fit goed kan beoordelen.',
          tool: 'Recruitee API',
          auto: true,
        },
        {
          label: 'Scoring via Claude Sonnet',
          description: 'Claude beoordeelt op functie-match, sector-ervaring, locatie en senioriteit. Output: score 1–10, samenvatting, key skills, directe actie.',
          tool: 'Claude Sonnet',
          auto: true,
        },
        {
          label: 'Note toevoegen in Recruitee',
          description: 'Gestructureerde note toegevoegd op het kandidaatprofiel: score, samenvatting, key skills en aanbevolen actie. Zichtbaar voor het hele team.',
          tool: 'Recruitee API',
          auto: true,
        },
        {
          label: 'Kandidaat opslaan in Supabase',
          description: 'Verrijkte kandidaatdata (score, samenvatting, skills) opgeslagen voor dashboard en toekomstige analyse.',
          tool: 'Supabase',
          auto: true,
        },
        {
          label: 'Taak aanmaken voor recruiter',
          description: 'Bij score ≥ 7: hoge prioriteit taak aangemaakt met naam, score en vacature. Bij score ≤ 2: lage prioriteit notitie.',
          tool: 'Supabase',
          auto: true,
        },
      ]}
      stats={[
        { label: 'Acties vandaag', value: 8 },
        { label: 'Gemiddelde score', value: '6.4 / 10' },
        { label: 'Hoge prioriteit (≥7)', value: 3 },
        { label: 'Verwerkt deze week', value: 21 },
        { label: 'Gem. verwerkingstijd', value: '~12 sec' },
      ]}
      recentActivity={[
        {
          action: 'Kandidaat gescoord: Martijn de Vries — Uitvoerder Nijverdal',
          detail: 'Fit score: 8/10 · Hoge prioriteit taak aangemaakt',
          time: '5 min geleden',
          type: 'ok',
        },
        {
          action: 'Kandidaat gescoord: Lisa Vermeer — Kostendeskundige',
          detail: 'Fit score: 5/10 · Note toegevoegd in Recruitee',
          time: '3 uur geleden',
          type: 'ok',
        },
        {
          action: 'Kandidaat gescoord: Ahmed Karim — Senior Projectleider',
          detail: 'Fit score: 9/10 · Hoge prioriteit taak aangemaakt',
          time: 'Gisteren 16:22',
          type: 'ok',
        },
      ]}
      settingsSection={
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Drempel hoge prioriteit (score ≥)</label>
            <div className="flex items-center gap-2">
              <div className="h-8 w-16 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center text-sm font-semibold text-slate-700">7</div>
              <span className="text-xs text-slate-400">Taak aanmaken + alert</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Drempel lage prioriteit (score ≤)</label>
            <div className="flex items-center gap-2">
              <div className="h-8 w-16 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center text-sm font-semibold text-slate-700">2</div>
              <span className="text-xs text-slate-400">Notitie aanmaken</span>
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
