import { tr } from '../lib/i18n';

// "Damals dachte man …" (Marco, 2026-12-11): what people once expected of
// the future, and how it turned out. Only well-documented expectations, each
// with where it came from, so the game rests on real history.

export type Verdict = 'hit' | 'half' | 'miss';

export interface Prediction {
  id: string;
  year: number;
  claim: string;
  origin: string;
  today: string;
  verdict: Verdict;
}

export const predictions = (): Prediction[] => [
  {
    id: 'atomauto',
    year: 1958,
    claim: tr('Soon cars will run on nuclear power.', 'Autos fahren bald mit Atomkraft.'),
    origin: tr('Ford presented the Nucleon concept car in 1958.', 'Ford stellte 1958 die Studie Nucleon vor.'),
    today: tr('No nuclear car was ever built; cars run on fuel or batteries.', 'Gebaut wurde nie eines; Autos fahren mit Sprit oder Akku.'),
    verdict: 'miss',
  },
  {
    id: 'bildtelefon',
    year: 1964,
    claim: tr('Soon everyone will make phone calls with a picture.', 'Bald telefoniert jeder mit Bild.'),
    origin: tr('AT&T showed its Picturephone at the 1964 World’s Fair.', 'AT&T zeigte 1964 auf der Weltausstellung das Picturephone.'),
    today: tr('Video calls are everyday life on every smartphone.', 'Videotelefonie ist auf jedem Smartphone Alltag.'),
    verdict: 'hit',
  },
  {
    id: 'papierlos',
    year: 1975,
    claim: tr('The paperless office is coming.', 'Das papierlose Büro kommt.'),
    origin: tr('BusinessWeek described “The Office of the Future” in 1975.', 'BusinessWeek beschrieb 1975 das „Büro der Zukunft“.'),
    today: tr('There is far less paper, but it never disappeared.', 'Papier wurde deutlich weniger, verschwunden ist es nie.'),
    verdict: 'half',
  },
  {
    id: 'hoverboard',
    year: 1989,
    claim: tr('By 2015 we’ll ride hoverboards and drive flying cars.', 'Bis 2015 fahren wir Hoverboard und fliegende Autos.'),
    origin: tr('That is how “Back to the Future Part II” (1989) pictured 2015.', 'So zeigte „Zurück in die Zukunft II“ (1989) das Jahr 2015.'),
    today: tr('The streets and the sky are still quiet.', 'Straßen und Himmel sind weiter ruhig.'),
    verdict: 'miss',
  },
  {
    id: 'vrhelm',
    year: 1995,
    claim: tr('Soon everyone will play with a VR headset in the living room.', 'Bald spielen alle mit VR-Helm im Wohnzimmer.'),
    origin: tr('The VR wave of the 90s; Nintendo released the Virtual Boy in 1995.', 'Die VR-Welle der 90er; Nintendo brachte 1995 den Virtual Boy.'),
    today: tr('VR headsets exist, but most people still play on a screen.', 'VR-Brillen gibt es, die meisten spielen aber weiter am Bildschirm.'),
    verdict: 'half',
  },
  {
    id: 'musiknetz',
    year: 1999,
    claim: tr('Soon nobody will buy music on CD, it will come from the internet.', 'Musik kauft man bald nicht mehr auf CD, sie kommt aus dem Netz.'),
    origin: tr('MP3 spread fast, and Napster started in 1999.', 'MP3 verbreitete sich rasant, 1999 startete Napster.'),
    today: tr('Streaming is the normal way to listen to music today.', 'Streaming ist heute der Normalfall beim Musikhören.'),
    verdict: 'hit',
  },
];

export const verdictLabel = (v: Verdict) =>
  v === 'hit' ? tr('Came true', 'Eingetroffen') : v === 'half' ? tr('Halfway', 'Halb') : tr('Missed', 'Daneben');
