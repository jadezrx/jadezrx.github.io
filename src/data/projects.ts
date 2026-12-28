/** Each Piece needs its drawing in the Landscape. */
export type Piece = 'the lake' | 'the field' | 'the lanterns' | 'the stars' | 'the house';

export interface Project {
  /** Two digits. Also gives the Scene its address: "01" is at #sc-01. */
  number: string;
  piece: Piece;
  place: string;
  title: string;
  action: string;
  tools: string[];
  /** Only links a visitor can open: no private repository. */
  links?: { demo?: string; code?: string };
}

export const projects: Project[] = [
  {
    number: '01',
    piece: 'the lake',
    place: 'Lake Erie',
    title: 'Spotting algae blooms from space',
    action:
      'Compared Sentinel-2 images of Lake Erie before and during the 2022 bloom, and mapped 1,693 km² of rising chlorophyll.',
    tools: ['Python', 'Sentinel-2', 'NDCI'],
  },
  {
    number: '02',
    piece: 'the field',
    place: 'US liquor stores',
    title: 'Forecasting a year of liquor sales',
    action:
      'Predicted monthly US liquor store sales for 2019 with two methods, each about 1.8% off on average.',
    tools: ['Python', 'ETS + ARIMA', 'Prophet'],
  },
  {
    number: '03',
    piece: 'the lanterns',
    place: 'Stack Overflow',
    title: 'Finding the right tag for every question',
    action:
      'Trained models to predict the main tag of a Stack Overflow post, then put them online with an app and an API.',
    tools: ['Python', 'BERT', 'Docker', 'CI/CD'],
    links: {
      demo: 'https://tag-prediction-zhang-jade-app.onrender.com',
      code: 'https://github.com/jadezrx/ZHANG_Jade_poc_tag_prediction',
    },
  },
  {
    number: '04',
    piece: 'the stars',
    place: 'TMDB',
    title: '130 years of animated films',
    action:
      'Explored 15,456 films to show how animation boomed, and how 3D overtook 2D in about a decade.',
    tools: ['Python', 'pandas', 'seaborn'],
    links: { code: 'https://github.com/jadezrx/animation-movies-data-viz' },
  },
  {
    number: '05',
    piece: 'the house',
    place: 'Yuun',
    title: 'A home for everything I watch and read',
    action: 'Designed and built a web app that tracks my books, webtoons, shows, anime and films.',
    tools: ['TypeScript', 'Next.js', 'Supabase'],
  },
];
