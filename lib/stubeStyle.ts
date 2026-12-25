import { useSyncExternalStore } from 'react';
import { tr } from './i18n';
import { eraStyle } from './roomEra';
import { lifeStage, type LifeStage } from './lifeStage';

// The Stube fits the year you travelled to and how old you were then (Marco,
// 2026-12-22: "dass das Zuhause dem eigenen Alter und dem Jahr entsprechend
// farblich und ordnungsmäßig gestaltet ist"). The age picks the room and with
// it the order (lib/stubeRoom.ts: children's room, messy teen room or tidy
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
  '1970': { childhood: '#86bd48', youth: '#e09a3c', later: '#dd742a' },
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

// The colour of the Stube, picked by hand in the settings (Marco, 2026-12-25:
// the only thing about the look one can still change). Like a room picked by
// hand (lib/stubeRoom.ts) it holds until the next journey: another time brings
// its own colours and decoration.
export const STUBE_COLORS = [
  { id: 'sky', color: '#64b4ea', name: tr('Sky blue', 'Himmelblau') },
  { id: 'petrol', color: '#3f9aa6', name: tr('Petrol', 'Petrol') },
  { id: 'green', color: '#86bd48', name: tr('Apple green', 'Apfelgrün') },
  { id: 'yellow', color: '#f0c02e', name: tr('Sunny yellow', 'Sonnengelb') },
  { id: 'orange', color: '#dd742a', name: tr('70s orange', '70er-Orange') },
  { id: 'pink', color: '#f192ab', name: tr('Pink', 'Rosa') },
  { id: 'violet', color: '#a386e2', name: tr('Violet', 'Violett') },
  { id: 'sand', color: '#c4b8a6', name: tr('Sand', 'Sand') },
] as const;
export type StubeColorId = (typeof STUBE_COLORS)[number]['id'];

const COLOR_KEY = 'retromind.stubeColor.pick';
let colorPick: { color: StubeColorId; destination: string } | null = (() => {
  try {
    const p = JSON.parse(localStorage.getItem(COLOR_KEY) || 'null');
    return STUBE_COLORS.some((c) => c.id === p?.color) ? p : null;
  } catch {
    return null;
  }
})();

const getStubeColor = (): StubeColorId | null => (colorPick && colorPick.destination === (current?.destination ?? '') ? colorPick.color : null);

/** null: the colour of the time again. */
export function setStubeColor(color: StubeColorId | null) {
  colorPick = color && { color, destination: current?.destination ?? '' };
  try {
    if (colorPick) localStorage.setItem(COLOR_KEY, JSON.stringify(colorPick));
    else localStorage.removeItem(COLOR_KEY);
  } catch {
    /* private mode: the choice lasts until reload */
  }
  listeners.forEach((l) => l());
}

export const useStubeColor = (): StubeColorId | null => useSyncExternalStore(onStubeTime, getStubeColor, () => null);

/** The colours the room wears now. */
export function useStubeTints(): StubeTints {
  const own = stubeTints(useStubeTime());
  const id = useStubeColor();
  return id ? { ...own, wall: STUBE_COLORS.find((c) => c.id === id)!.color } : own;
}
