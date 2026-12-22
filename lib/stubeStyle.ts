import { useSyncExternalStore } from 'react';
import { eraStyle } from './roomEra';
import { lifeStage, type LifeStage } from './lifeStage';

// The Stube fits the year you travelled to and how old you were then (Marco,
// 2026-12-22: "dass das Zuhause dem eigenen Alter und dem Jahr entsprechend
// farblich und ordnungsmäßig gestaltet ist"). The age picks the room and with
// it the order (lib/stubeRoom.ts: 13-21 the messy teen room, else the tidy
// living room); year and age pick the colours of wallpaper, curtains and
// armchairs. App.tsx sets the time once a journey begins, so the room changes
// behind the time machine and not under your eyes.

export interface StubeTime {
  destination: string;
  year: number;
  stage: LifeStage;
}

/** Colours laid over the photo; null keeps the photo's own. */
export interface StubeTints {
  wall: string | null;
  curtain: string | null;
  seat: string | null;
}

// Wallpaper by decade: cheerful for children, bold for teenagers, and what
// living rooms wore for grown-ups. The photo itself is the early 80s.
const WALLS: Record<string, Record<LifeStage, string | null>> = {
  '1950': { childhood: '#ee9fae', youth: '#74b3cc', later: '#8fc2b0' },
  '1960': { childhood: '#f0c02e', youth: '#d67f42', later: '#b3ab45' },
  '1970': { childhood: '#86bd48', youth: '#9159a3', later: '#dd742a' },
  '1980': { childhood: '#64b4ea', youth: '#3fb3bd', later: null },
  '1990': { childhood: '#4cc6ad', youth: '#7a78d6', later: '#dd9c82' },
  '2000': { childhood: '#a386e2', youth: '#83b84a', later: '#c4b8a6' },
  '2010': { childhood: '#f192ab', youth: '#5a90b6', later: '#b4bbbf' },
  '2020': { childhood: '#72c4ca', youth: '#ae88c6', later: '#9bb086' },
};

export function stubeTints(time: StubeTime | null): StubeTints {
  if (!time) return { wall: null, curtain: null, seat: null };
  const decade = String(Math.min(2020, Math.max(1950, Math.floor(time.year / 10) * 10)));
  const wall = WALLS[decade][time.stage];
  const era = eraStyle(decade);
  return { wall, curtain: wall && era ? era.curtain[0] : null, seat: wall && era ? era.couch[0] : null };
}

let current: StubeTime | null = null;
const listeners = new Set<() => void>();

export function getStubeTime(): StubeTime | null {
  return current;
}

export function setStubeTime(destination: string, birthDate: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(destination) || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return;
  const stage = lifeStage(destination, birthDate);
  if (current?.destination === destination && current.stage === stage) return;
  current = { destination, year: Number(destination.slice(0, 4)), stage };
  listeners.forEach((l) => l());
}

export function onStubeTime(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useStubeTime(): StubeTime | null {
  return useSyncExternalStore(onStubeTime, getStubeTime, () => null);
}
