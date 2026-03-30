/**
 * Hegeman Brand Kit
 *
 * Used by the marketing agent and content agent to generate
 * on-brand material. Eventually loaded from Supabase brand_kit table;
 * for now hardcoded based on Hegeman's identity.
 */

export interface BrandKit {
  companyName: string
  tagline: string
  about: string
  primaryColor: string
  secondaryColor: string
  tone: string[]
  doList: string[]
  dontList: string[]
  targetAudience: string
  sectors: string[]
  locations: string[]
  usps: string[]
  socialProof: string
}

export const hegemanBrandKit: BrandKit = {
  companyName: 'Hegeman Bouwbedrijven',
  tagline: 'Wij bouwen aan de toekomst',
  about:
    'Hegeman Bouwbedrijven is een middelgroot, innovatief aannemingsbedrijf in Nederland. We werken aan uiteenlopende bouwprojecten: van renovatie van rijksvastgoed tot modulaire houtbouw en civiele infra. We zijn trots op onze vakmanschap, ons team en onze duurzame aanpak.',
  primaryColor: '#e8520a',
  secondaryColor: '#1f2937',
  tone: ['direct', 'warm', 'vakkundig', 'nuchter', 'ambitieus'],
  doList: [
    'Spreek mensen aan op hun vakmanschap — ze zijn trots op wat ze kunnen',
    'Gebruik "je/jij" — geen "u"',
    'Benoem concrete projecten en locaties (Nijverdal, Amersfoort, Amsterdam)',
    'Noem doorgroeimogelijkheden en innovatie (houtbouw, modulair)',
    'Wees eerlijk over het werk — het is soms zwaar, maar betekenisvol',
  ],
  dontList: [
    'Geen corporate bullshit ("dynamische omgeving", "resultaatgerichte cultuur")',
    'Geen salarisbeloftes zonder concrete getallen',
    'Niet te formeel of afstandelijk',
    'Geen generieke zinnen die bij elk bedrijf passen',
  ],
  targetAudience:
    'Vakkundige bouwprofessionals in Nederland, 25-55 jaar, met directe bouw- of infra-ervaring. Vaak al werkzaam bij een concurrent of aannemer. Ze kiezen voor Hegeman vanwege de projecten, de sfeer en de doorgroeimogelijkheden.',
  sectors: ['Bouw', 'Infra', 'Services', 'Industrieel Bouwen', 'Utiliteit', 'Houtbouw'],
  locations: ['Amersfoort', 'Nijverdal', 'Nieuwleusen', 'Groningen', 'Amsterdam', 'Den Haag', 'Zwolle'],
  usps: [
    'Innovatieve projecten — modulaire bouw, houtbouw, circulaire renovatie',
    'Stabiele werkgever met jarenlange projecten',
    'Korte lijnen, echte verantwoordelijkheid',
    'Ruimte om te groeien — van uitvoerder naar projectleider',
    'Werken aan maatschappelijk relevante gebouwen (scholen, rijksvastgoed)',
  ],
  socialProof:
    'Meer dan 800 medewerkers, actief in heel Nederland. Bekende opdrachtgevers: Rijksvastgoedbedrijf, gemeenten, woningcorporaties.',
}
