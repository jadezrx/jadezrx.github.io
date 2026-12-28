export interface Episode {
  /** Two digits, in story order. */
  number: string;
  title: string;
  /** Left out for an Episode that has not happened yet. */
  years?: string;
  summary: string;
}

export const episodes: Episode[] = [
  {
    number: '01',
    title: 'Foundations',
    years: '2022 – 2025',
    summary: 'Three-year general engineering cycle.',
  },
  {
    number: '02',
    title: 'Hong Kong',
    years: 'Fall 2025',
    summary: 'Exchange semester at PolyU.',
  },
  {
    number: '03',
    title: 'Data & AI',
    years: '2025 – 2027',
    summary: 'Specialisation at EPF.',
  },
  {
    number: '04',
    title: 'INRAE · SELMET',
    years: '2026',
    summary: 'Plant classification with machine learning.',
  },
  {
    number: '05',
    title: 'Thales',
    years: '2026 – now',
    summary: 'Business Data Analyst apprentice, Value & Pricing.',
  },
  {
    number: '06',
    title: 'Coming soon…',
    summary: 'A new job or an adventure abroad. Your team, maybe?',
  },
];
