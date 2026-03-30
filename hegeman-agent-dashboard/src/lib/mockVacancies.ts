/**
 * Real vacancies scraped from hegeman.com/werken-bij-ons
 * Used as mock data throughout the dashboard until Supabase is wired up.
 */

export interface MockVacancy {
  id: string
  title: string
  location: string
  department: string
  hours: string
  description: string
}

export const mockVacancies: MockVacancy[] = [
  { id: 'v001', title: 'Uitvoerder Renovatie & Transformatie', location: 'Zwolle', department: 'Services', hours: '32-40 uur', description: 'Uitvoerder voor renovatieprojecten binnen rijksvastgoed.' },
  { id: 'v002', title: 'Werkvoorbereider Civiel', location: 'Nijverdal / Goor / Enschede', department: 'Infra', hours: '32-40 uur', description: 'Civiele werkvoorbereiding voor rioolwaterrenovaties.' },
  { id: 'v003', title: 'Senior Bouwkundig Werkvoorbereider Renovatie & Utiliteit', location: 'Amersfoort / Den Haag', department: 'Services', hours: '32-40 uur', description: 'Senior werkvoorbereider voor renovatie- en utiliteitprojecten.' },
  { id: 'v004', title: 'Senior Ontwikkelmanager', location: 'Amersfoort', department: 'Industrieel Bouwen', hours: '32-40 uur', description: 'Ontwikkelmanager voor innovatieve modulaire bouwprojecten.' },
  { id: 'v005', title: 'Senior Werkvoorbereider Houtbouw', location: 'Amersfoort', department: 'Bouw', hours: '32-40 uur', description: 'Senior specialist werkvoorbereiding houtbouw voor innovatieve houtbouwprojecten.' },
  { id: 'v006', title: 'Kostendeskundige', location: 'Amersfoort', department: 'Tender', hours: '32-40 uur', description: 'Kostendeskundige voor modulaire bouwoplossingen en tendertrajecten.' },
  { id: 'v007', title: 'BIM-coördinator', location: 'Amersfoort', department: 'Engineering', hours: '36-40 uur', description: 'BIM-coördinator ter ondersteuning van projectengineering en ontwerpfase.' },
  { id: 'v008', title: 'Contractmanager', location: 'Amersfoort', department: 'Management', hours: '32-40 uur', description: 'Contractmanager voor heldere afspraken en risicomanagement.' },
  { id: 'v009', title: 'Bouwteammanager Modulaire Projecten', location: 'Amersfoort', department: 'Bouw', hours: '32-40 uur', description: 'Bouwteammanager voor definitie- en ontwerpfase van modulaire projecten.' },
  { id: 'v010', title: 'Uitvoerder Service & Onderhoud', location: 'Den Haag', department: 'Services', hours: '32-40 uur', description: 'Uitvoerder voor meerdere onderhouds- en serviceprojecten.' },
  { id: 'v011', title: 'Tendermanager Infra', location: 'Nijverdal', department: 'Infra', hours: '32-40 uur', description: 'Tendermanager voor infrastructuurprojecten en aanbestedingen.' },
  { id: 'v012', title: 'Uitvoerder Houtbouw', location: 'Amsterdam', department: 'Bouw', hours: '32-40 uur', description: 'Uitvoerder voor duurzame en circulaire houtbouwprojecten.' },
  { id: 'v013', title: 'Tendermanager', location: 'Amersfoort / Nijverdal', department: 'Procurement', hours: '32-40 uur', description: 'Tendermanager voor complete aanbestedingstrajecten.' },
  { id: 'v014', title: 'BIM-coördinator Infra', location: 'Nijverdal', department: 'Infra', hours: '32-40 uur', description: 'BIM-coördinator voor infrastructuurprojecten.' },
]

/** Subset used as "recently published" for agent activity mock data */
export const recentlyPublished = mockVacancies.slice(0, 5)
