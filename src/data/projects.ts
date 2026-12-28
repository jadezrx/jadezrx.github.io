import type { ImageMetadata } from 'astro';
import lakeErieBefore from '../assets/real-shots/lake-erie-before.webp';
import lakeErieBloom from '../assets/real-shots/lake-erie-bloom.webp';
import lakeErieResult from '../assets/real-shots/lake-erie-result.webp';

/** Each Piece needs its drawing in the Landscape and in its Scene. */
export type Piece = 'the lake' | 'the field' | 'the lanterns' | 'the stars' | 'the house';

/** The actual results. The four answers hold in 100 words, and every figure comes from the project. */
export interface RealShot {
  /** One to three, in the order of the story. `alt` gives the result to someone who cannot see it. */
  images: { src: ImageMetadata; caption: string; alt: string }[];
  question: string;
  did: string;
  found: string;
  next: string;
  /** Required by the source of the images, if any. */
  credit?: string;
}

export interface Project {
  /** Two digits. Also gives the Scene its address: "01" is at #sc-01. */
  number: string;
  piece: Piece;
  place: string;
  /** Camera note in the corner of the Scene's drawing. */
  camera: string;
  title: string;
  action: string;
  tools: string[];
  /** Only links a visitor can open: no private repository. */
  links?: { demo?: string; code?: string };
  /** Without it, the Scene has no "See the real shot" button. */
  realShot?: RealShot;
}

export const projects: Project[] = [
  {
    number: '01',
    piece: 'the lake',
    place: 'Lake Erie',
    camera: 'PAN →',
    title: 'Spotting algae blooms from space',
    action:
      'Compared Sentinel-2 images of Lake Erie before and during the 2022 bloom, and mapped 1,693 km² of rising chlorophyll.',
    tools: ['Python', 'Sentinel-2', 'NDCI'],
    realShot: {
      images: [
        {
          src: lakeErieBefore,
          caption: 'June 28, 2022: before the bloom',
          alt: 'Satellite view of western Lake Erie on June 28, 2022, before the bloom: the water is dark blue, slightly turquoise in the shallow west.',
        },
        {
          src: lakeErieBloom,
          caption: 'September 1, 2022: during the bloom',
          alt: 'The same view on September 1, 2022, during the bloom: bright green water spreads from Maumee Bay, at the western end of the lake.',
        },
        {
          src: lakeErieResult,
          caption: 'Rise in chlorophyll: moderate in orange, severe in red',
          alt: 'Map of the change between the two dates: a large red area of severe chlorophyll increase around Maumee Bay, edged with orange, and scattered orange areas of moderate increase further east.',
        },
      ],
      question: 'Can satellite images show where algae bloomed in Lake Erie in 2022, and how far?',
      did: "I compared Sentinel-2 images from June 28 and September 1 with NDCI, an index of chlorophyll, and masked the land so crops wouldn't count as algae.",
      found:
        "Chlorophyll rose over 1,693 km², 19% of the water analyzed, including a sharp rise across 350 km². The strongest signal is near Maumee Bay, which matches NOAA's bulletins.",
      next: 'Use several dates instead of two, so one cloudy or windy day matters less, and check my thresholds against real water samples.',
      credit: 'Contains modified Copernicus Sentinel data (2022)',
    },
  },
  {
    number: '02',
    piece: 'the field',
    place: 'US liquor stores',
    camera: 'ZOOM',
    title: 'Forecasting a year of liquor sales',
    action:
      'Predicted monthly US liquor store sales for 2019 with two methods, each about 1.8% off on average.',
    tools: ['Python', 'ETS + ARIMA', 'Prophet'],
  },
  {
    number: '03',
    piece: 'the lanterns',
    place: 'Stack Overflow',
    camera: 'TRACK ↑',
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
    camera: 'STATIC SHOT',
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
    camera: 'PAN ←',
    title: 'A home for everything I watch and read',
    action: 'Designed and built a web app that tracks my books, webtoons, shows, anime and films.',
    tools: ['TypeScript', 'Next.js', 'Supabase'],
  },
];
