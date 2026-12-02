import { tr } from './i18n';
import { InterviewChapter } from './interview';

// "Die Zeitreise als Zugfahrt" (Marco, 2026-12-02): the life interview is a
// train ride. Every chapter is a station with its own made-up name, a time on
// the station clock, weather and mood, and its own landscape outside the
// window (components/train/TrainParts.tsx). Design from Lovable (project
// "Stationen der Erinnerung"), ported here.

export interface TrainStation {
  /** 0–6, also the scene in TrainParts. */
  index: number;
  chapter: InterviewChapter | null;
  name: () => string;
  phase: () => string;
  time: string;
  weatherIcon: string;
  weather: () => string;
  mood: () => string;
  /** Years relative to the birth year, for the heading. */
  span?: [number, number | null];
}

export const STATIONS: TrainStation[] = [
  { index: 0, chapter: 'arrive', name: () => tr('Daybreak Station', 'Bahnhof Morgenrot'), phase: () => tr('Arriving', 'Ankommen'), time: '06:40', weatherIcon: '🌫️', weather: () => tr('Morning mist', 'Morgennebel'), mood: () => tr('setting off', 'Aufbruch') },
  { index: 1, chapter: 'child', name: () => tr('Kids’ Meadow', 'Kinderwiese'), phase: () => tr('Childhood', 'Kindheit'), time: '15:20', weatherIcon: '☀️', weather: () => tr('Summer sun, 79 °F', 'Sommersonne, 26 Grad'), mood: () => tr('carefree', 'unbeschwert'), span: [0, 12] },
  { index: 2, chapter: 'teen', name: () => tr('Rainbow Avenue', 'Regenbogenallee'), phase: () => tr('Youth', 'Jugend'), time: '19:50', weatherIcon: '🌧️', weather: () => tr('Rain at dusk', 'Regen in der Dämmerung'), mood: () => tr('excited', 'aufgeregt'), span: [13, 19] },
  { index: 3, chapter: null, name: () => tr('Star City', 'Sternenstadt'), phase: () => tr('Young years', 'Junge Jahre'), time: '23:30', weatherIcon: '✨', weather: () => tr('Starry night', 'Sternennacht'), mood: () => tr('free', 'frei'), span: [20, 30] },
  { index: 4, chapter: null, name: () => tr('Autumnville', 'Herbsthausen'), phase: () => tr('Later on', 'Später'), time: '11:00', weatherIcon: '🍂', weather: () => tr('Autumn wind', 'Herbstwind'), mood: () => tr('calm', 'ruhig'), span: [31, 55] },
  { index: 5, chapter: null, name: () => tr('Snowy Bliss', 'Schneeglück'), phase: () => tr('Today', 'Heute'), time: '22:10', weatherIcon: '❄️', weather: () => tr('Snow on a winter night', 'Schnee in der Winternacht'), mood: () => tr('arrived', 'angekommen'), span: [56, null] },
  { index: 6, chapter: null, name: () => tr('The Bindery', 'Buchbinderei'), phase: () => tr('Last stop', 'Endstation'), time: '20:00', weatherIcon: '🕯️', weather: () => tr('Candlelight', 'Kerzenlicht'), mood: () => tr('grateful', 'dankbar') },
];

export const stationOf = (ch: InterviewChapter): TrainStation => STATIONS.find((s) => s.chapter === ch) ?? STATIONS[0];

/** "1975–1987", or "" while the birth year is unknown. */
export function stationYears(s: TrainStation, birthYear: number | null): string {
  if (!birthYear || !s.span) return '';
  const [a, b] = s.span;
  return b === null ? `${birthYear + a}–${tr('today', 'heute')}` : `${birthYear + a}–${birthYear + b}`;
}
