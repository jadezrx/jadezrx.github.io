import type { ImageMetadata } from 'astro';
import films2dTo3d from '../assets/real-shots/films-2d-to-3d.webp';
import filmsPerDecade from '../assets/real-shots/films-per-decade.webp';
import lakeErieBefore from '../assets/real-shots/lake-erie-before.webp';
import lakeErieBloom from '../assets/real-shots/lake-erie-bloom.webp';
import lakeErieResult from '../assets/real-shots/lake-erie-result.webp';
import liquorErrors from '../assets/real-shots/liquor-errors.webp';
import liquorForecast from '../assets/real-shots/liquor-forecast.webp';
import tagMysql from '../assets/real-shots/tag-mysql.webp';
import yuunHome from '../assets/real-shots/yuun-home.webp';
import yuunLibrary from '../assets/real-shots/yuun-library.webp';
import yuunTitle from '../assets/real-shots/yuun-title.webp';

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

/** Where the page finds a project's Scene. */
export const sceneAddress = ({ number }: Project) => `sc-${number}`;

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
    realShot: {
      images: [
        {
          src: liquorForecast,
          caption: '2019: both forecasts against actual sales',
          alt: 'Line chart of monthly sales from 2017 to 2019, in billions of dollars, with a peak every December. In 2019 the two forecasts, ETS + ARIMA and Prophet, stay close to actual sales, and both go slightly above the December peak of about 6.2 billion.',
        },
        {
          src: liquorErrors,
          caption: 'Forecast error, month by month',
          alt: 'Bar chart of the monthly forecast errors in 2019. Both methods forecast too low in August and November, by 3 to 4%, and too high in September and December, by 2 to 5%. The other months are within about 2%.',
        },
      ],
      question: 'Can a year of US liquor store sales be forecast, month by month?',
      did: "I trained two methods on 1992–2018, then compared their 2019 forecasts with actual sales: trend and seasons plus ARIMA, and Prophet.",
      found:
        "Both were about 1.8% off on average. The first came within 0.01% of the year's total, thanks to the trend and seasons: ARIMA added nothing. Both missed the same four months.",
      next: 'Count the weekends in each month, which probably explain those misses, and test on several years instead of one.',
    },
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
    realShot: {
      images: [
        {
          src: tagMysql,
          caption: 'The app (in French) predicting the tag of a question',
          alt: 'The app in use, with a starry night design and French labels. For the question "SELECT with JOIN in MySQL", its first choice is mysql at 97%, then sql at 3% and php at 0%.',
        },
      ],
      question: 'Can a model find the main tag of a Stack Overflow question from its title alone?',
      did: 'I compared a simple word-based model with a fine-tuned BERT on the 20 most common tags, then put the project online with an app, an API and automatic retraining.',
      found:
        'On the first 2,289 questions, the two were tied. Trained on 17,509, the simple model finds the right tag 63% of the time, and has it in its top three 83% of the time. A lighter BERT does barely better.',
      next: "Read the question's text too: a title alone often can't tell sql from mysql.",
    },
  },
  {
    number: '04',
    piece: 'the stars',
    place: 'TMDB',
    camera: 'STATIC SHOT',
    title: '130 years of animated films',
    action:
      'Explored 20,991 films to show how animation boomed, and how 3D overtook 2D in about a decade.',
    tools: ['Python', 'pandas', 'seaborn'],
    links: { code: 'https://github.com/jadezrx/animation-movies-data-viz' },
    realShot: {
      images: [
        {
          src: films2dTo3d,
          caption: 'From 2D to 3D, decade by decade',
          alt: 'Area chart of animated films per decade, split between 2D and 3D. Almost all are 2D until the 1980s. 3D appears in the 1990s, passes 2D in the 2000s, and makes up nearly all films in the 2010s and 2020s.',
        },
        {
          src: filmsPerDecade,
          caption: 'Animated films released per decade',
          alt: 'Bar chart of animated films released per decade: 6 in the 1890s, around 1,000 from the 1930s to the 1970s, 2,045 in the 1990s, a peak of 5,133 in the 2010s, and 3,388 so far in the 2020s.',
        },
      ],
      question: 'How did animated film grow, and when did 3D overtake 2D?',
      did: 'I cleaned a public dataset built from TMDB, left out stop-motion and motion capture, and charted the films by decade, style, length, country, studio and budget.',
      found:
        'Releases went from about 1,000 films in the 1970s to more than 5,000 in the 2010s. 3D appeared in the 1990s and passed 2D in the 2000s, about a decade later.',
      next: 'Check how the dataset labels 2D and 3D: it counts almost no 2D films after 2010, which looks too low given all the anime made since.',
    },
  },
  {
    number: '05',
    piece: 'the house',
    place: 'Yuun',
    camera: 'PAN ←',
    title: 'A home for everything I watch and read',
    action: 'Designed and built a web app that tracks my books, webtoons, shows, anime and films.',
    tools: ['TypeScript', 'Next.js', 'Supabase'],
    realShot: {
      images: [
        {
          src: yuunLibrary,
          caption: 'The Library, filtered to completed animated films',
          alt: 'The Library page of Yuun, a dark blue app. Filters for status, type and genre narrow it to 22 completed animated films, shown as a grid of posters: Cars, Zootopia, Ratatouille, Hotel Transylvania, Finding Dory and Grave of the Fireflies.',
        },
        {
          src: yuunHome,
          caption: 'Home: what I am on, and a +1 to move forward',
          alt: 'The Home page of Yuun. Six large cards show series and webtoons in progress, each with its poster, how far it has got and a +1 button. Below are two rows of posters: up next, and recently completed.',
        },
        {
          src: yuunTitle,
          caption: 'One series, with its status and episodes',
          alt: 'The page of one series, When Life Gives You Tangerines: its poster, origin, status set to Completed, 16 of 16 episodes watched, and one favorite episode.',
        },
      ],
      question: 'Can one app replace the messy spreadsheet where I tracked everything I watch and read?',
      did: 'I designed and built a private web app for phone and computer. It finds titles and their posters in public catalogs, and one tap moves my progress forward.',
      found:
        'The hard part is that nothing is counted the same way: books have pages, webtoons have chapters, shows have seasons and episodes, films have nothing. One library now handles all five types.',
      next: 'Add a year in review: the start and finish dates are already saved for it.',
      credit: 'Posters belong to their owners and come from public catalogs: every.film, TVmaze and AniList.',
    },
  },
];
