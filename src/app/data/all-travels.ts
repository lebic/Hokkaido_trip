import { hokkaidoData } from './hokkaido/index';
import { munichData } from './munich/index';
import { taiwanData } from './taiwan/index';
import { taiwanSudData } from './taiwan-sud/index';

export type TravelTheme = Record<string, string>;

export interface TravelMeta {
  id: string;
  name: string;
  /** Nom en anglais (par défaut : `name`). */
  nameEn?: string;
  subtitle: string;
  subtitleEn: string;
  dates: string;
  datesEn: string;
  /** Premier jour du voyage (AAAA-MM-JJ) : sert au compte à rebours de l'accueil. */
  startDate: string;
  /** Dernier jour du voyage (AAAA-MM-JJ) : sert au filtre terminés / à venir. */
  endDate: string;
  duration: string;
  durationEn: string;
  description: string;
  descriptionEn: string;
  image: string;
  imagePosition?: string;
  color: string;
  /** Variables CSS d'ambiance appliquées quand ce voyage est actif. */
  theme: TravelTheme;
}

export const TRAVELS_REGISTRY: TravelMeta[] = [
  {
    id: 'hokkaido',
    name: 'Tokyo & Hokkaido',
    subtitle: 'Japon',
    subtitleEn: 'Japan',
    dates: '24 Oct – 10 Nov 2026',
    datesEn: 'Oct 24 – Nov 10, 2026',
    startDate: '2026-10-24',
    endDate: '2026-11-10',
    duration: '18 jours / 17 nuits',
    durationEn: '18 days / 17 nights',
    description: 'Tokyo, ferry de nuit vers Hokkaido, Sapporo, lacs, lavandes de Furano...',
    descriptionEn: 'Tokyo, overnight ferry to Hokkaido, Sapporo, lakes, lavender fields of Furano...',
    image: '/images/header-card/japan/tokyo.avif',
    imagePosition: 'center 10%',
    color: 'from-emerald-500 to-teal-400',
    theme: {
      '--tb-canvas': '#faf6f1',
      '--tb-ink': '#1c1613',
      '--tb-muted': '#6b625b',
      '--tb-accent': '#d2402a',
      '--tb-accent-strong': '#a82f1c',
      '--tb-accent-soft': '#fbe6df',
      '--tb-glow-a': '240 120 84',
      '--tb-glow-b': '74 92 168',
      '--tb-hero-tint': '24 14 10',
    },
  },
  {
    id: 'taiwan',
    name: 'Taipei & Hsinchu',
    subtitle: 'Taïwan',
    subtitleEn: 'Taiwan',
    dates: '27 Août – 7 Sept 2026',
    datesEn: 'Aug 27 – Sep 7, 2026',
    startDate: '2026-08-27',
    endDate: '2026-09-07',
    duration: '12 jours / 11 nuits',
    durationEn: '12 days / 11 nights',
    description: 'Première fois à Taïwan : Taipei et ses marchés de nuit, puis une semaine à Hsinchu en excursions à la journée.',
    descriptionEn: 'First time in Taiwan: Taipei and its night markets, then a week in Hsinchu with day trips all around.',
    image: '/images/header-card/taiwan/taipei.svg',
    imagePosition: 'center 50%',
    color: 'from-rose-500 to-amber-400',
    theme: {
      '--tb-canvas': '#f5f8f4',
      '--tb-ink': '#131a17',
      '--tb-muted': '#5a6660',
      '--tb-accent': '#0a7f69',
      '--tb-accent-strong': '#076453',
      '--tb-accent-soft': '#d8f0e8',
      '--tb-glow-a': '244 114 100',
      '--tb-glow-b': '16 140 120',
      '--tb-hero-tint': '8 22 18',
    },
  },
  {
    id: 'munich',
    name: 'Munich',
    subtitle: 'Bavière, Allemagne',
    subtitleEn: 'Bavaria, Germany',
    dates: '5 – 9 Fév 2027',
    datesEn: 'Feb 5 – 9, 2027',
    startDate: '2027-02-05',
    endDate: '2027-02-09',
    duration: '5 jours / 4 nuits',
    durationEn: '5 days / 4 nights',
    description: 'Munich avec Victoria : Nymphenburg, Olympiapark, Dachau, la Route romantique jusqu’à Rothenburg et les châteaux de Louis II.',
    descriptionEn: 'Munich with Victoria: Nymphenburg, the Olympiapark, Dachau, the Romantic Road to Rothenburg and King Ludwig II’s castles.',
    image: '/images/header-card/munich/munich.avif',
    imagePosition: 'center 40%',
    color: 'from-blue-500 to-indigo-400',
    theme: {
      '--tb-canvas': '#f6f6f9',
      '--tb-ink': '#161821',
      '--tb-muted': '#5d6070',
      '--tb-accent': '#2f55c4',
      '--tb-accent-strong': '#213f99',
      '--tb-accent-soft': '#e1e8fb',
      '--tb-glow-a': '226 178 96',
      '--tb-glow-b': '92 124 214',
      '--tb-hero-tint': '12 14 28',
    },
  },
  {
    id: 'taiwan-sud',
    name: 'Tour de Taïwan par le sud',
    nameEn: 'Southern Taiwan loop',
    subtitle: 'Taïwan',
    subtitleEn: 'Taiwan',
    dates: '25 Fév – 9 Mars 2027',
    datesEn: 'Feb 25 – Mar 9, 2027',
    startDate: '2027-02-25',
    endDate: '2027-03-09',
    duration: '13 jours / 12 nuits',
    durationEn: '13 days / 12 nights',
    description: 'Retour à Taïwan pour un tour de l’île : Hsinchu, Tainan, Kaohsiung, Green Island, Taitung et Hualien.',
    descriptionEn: 'Back to Taiwan for a loop around the island: Hsinchu, Tainan, Kaohsiung, Green Island, Taitung and Hualien.',
    image: '/images/header-card/taiwan/tainan.svg',
    imagePosition: 'center 50%',
    color: 'from-teal-500 to-orange-400',
    theme: {
      '--tb-canvas': '#fbf7f0',
      '--tb-ink': '#16201f',
      '--tb-muted': '#5c6665',
      '--tb-accent': '#bf520c',
      '--tb-accent-strong': '#94400a',
      '--tb-accent-soft': '#fde9d6',
      '--tb-glow-a': '250 150 80',
      '--tb-glow-b': '24 150 160',
      '--tb-hero-tint': '10 28 30',
    },
  },
];

export const ALL_TRAVEL_DATA = {
  hokkaido: hokkaidoData,
  taiwan: taiwanData,
  munich: munichData,
  'taiwan-sud': taiwanSudData,
};
