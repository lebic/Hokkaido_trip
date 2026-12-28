import { hokkaidoData } from './hokkaido/index';
import { munichData } from './munich/index';
import { taiwanData } from './taiwan/index';
import { taiwanSudData } from './taiwan-sud/index';

export type TravelTheme = Record<string, string>;

export interface TravelMeta {
  id: string;
  name: string;
  subtitle: string;
  subtitleEn: string;
  dates: string;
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
    endDate: '2026-11-10',
    duration: '18 jours / 17 nuits',
    durationEn: '18 days / 17 nights',
    description: 'Tokyo, ferry de nuit vers Hokkaido, Sapporo, lacs, lavandes de Furano...',
    descriptionEn: 'Tokyo, overnight ferry to Hokkaido, Sapporo, lakes, lavender fields of Furano...',
    image: '/images/header-card/japan/tokyo.avif',
    imagePosition: 'center 10%',
    color: 'from-emerald-500 to-teal-400',
    theme: {
      '--tb-canvas': '#f4ede2',
      '--tb-ink': '#241b16',
      '--tb-muted': '#6f6259',
      '--tb-accent': '#c14a2b',
      '--tb-accent-strong': '#9c3a1f',
      '--tb-accent-soft': '#f6e1d5',
      '--tb-glow-a': '226 116 74',
      '--tb-glow-b': '66 84 138',
      '--tb-hero-tint': '32 19 12',
    },
  },
  {
    id: 'taiwan',
    name: 'Taipei & Hsinchu',
    subtitle: 'Taïwan',
    subtitleEn: 'Taiwan',
    dates: '27 Août – 7 Sept 2026',
    endDate: '2026-09-07',
    duration: '12 jours / 11 nuits',
    durationEn: '12 days / 11 nights',
    description: 'Première fois à Taïwan : Taipei et ses marchés de nuit, puis une semaine à Hsinchu en excursions à la journée.',
    descriptionEn: 'First time in Taiwan: Taipei and its night markets, then a week in Hsinchu with day trips all around.',
    image: '/images/header-card/taiwan/taipei.svg',
    imagePosition: 'center 50%',
    color: 'from-rose-500 to-amber-400',
    theme: {
      '--tb-canvas': '#eef0e9',
      '--tb-ink': '#1d211f',
      '--tb-muted': '#5f6a64',
      '--tb-accent': '#0e7a6a',
      '--tb-accent-strong': '#0a5f53',
      '--tb-accent-soft': '#d9ede6',
      '--tb-glow-a': '214 69 69',
      '--tb-glow-b': '20 122 106',
      '--tb-hero-tint': '12 26 22',
    },
  },
  {
    id: 'munich',
    name: 'Munich',
    subtitle: 'Bavière, Allemagne',
    subtitleEn: 'Bavaria, Germany',
    dates: '5 – 9 Feb 2027',
    endDate: '2027-02-09',
    duration: '5 jours / 4 nuits',
    durationEn: '5 days / 4 nights',
    description: 'Munich avec Victoria : Nymphenburg, Olympiapark, Dachau, la Route romantique jusqu’à Rothenburg et les châteaux de Louis II.',
    descriptionEn: 'Munich with Victoria: Nymphenburg, the Olympiapark, Dachau, the Romantic Road to Rothenburg and King Ludwig II’s castles.',
    image: '/images/header-card/munich/munich.avif',
    imagePosition: 'center 40%',
    color: 'from-blue-500 to-indigo-400',
    theme: {
      '--tb-canvas': '#f1ede6',
      '--tb-ink': '#211d24',
      '--tb-muted': '#655e66',
      '--tb-accent': '#9a2f3e',
      '--tb-accent-strong': '#7c2333',
      '--tb-accent-soft': '#f0e4d3',
      '--tb-glow-a': '198 160 92',
      '--tb-glow-b': '96 118 158',
      '--tb-hero-tint': '20 18 28',
    },
  },
  {
    id: 'taiwan-sud',
    name: 'Tour de Taïwan par le sud',
    subtitle: 'Taïwan',
    subtitleEn: 'Taiwan',
    dates: '25 Fév – 9 Mars 2027',
    endDate: '2027-03-09',
    duration: '13 jours / 12 nuits',
    durationEn: '13 days / 12 nights',
    description: 'Retour à Taïwan pour un tour de l’île : Hsinchu, Tainan, Kaohsiung, Green Island, Taitung et Hualien.',
    descriptionEn: 'Back to Taiwan for a loop around the island: Hsinchu, Tainan, Kaohsiung, Green Island, Taitung and Hualien.',
    image: '/images/header-card/taiwan/tainan.svg',
    imagePosition: 'center 50%',
    color: 'from-teal-500 to-orange-400',
    theme: {
      '--tb-canvas': '#f3eee4',
      '--tb-ink': '#1f2224',
      '--tb-muted': '#62696a',
      '--tb-accent': '#b4512f',
      '--tb-accent-strong': '#8f3d21',
      '--tb-accent-soft': '#f5e2d3',
      '--tb-glow-a': '226 132 86',
      '--tb-glow-b': '47 126 130',
      '--tb-hero-tint': '18 30 32',
    },
  },
];

export const ALL_TRAVEL_DATA = {
  hokkaido: hokkaidoData,
  taiwan: taiwanData,
  munich: munichData,
  'taiwan-sud': taiwanSudData,
};
