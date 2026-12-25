import { useSyncExternalStore } from 'react';
import { dayKey } from './dailyQuestion';

// Skipping one of today's four cards (Marco, 2026-12-25: "die Möglichkeit
// geben, die Frage zu überspringen"). A skipped card no longer counts as open
// for today, but not as done either: no tick, no points, no place on a table.
// It can still be done later the same day; tomorrow everything starts fresh,
// so only today's skips are kept (`retromind.todaySkip`, synced by lib/sync.ts).

export type TodayId = 'riddle' | 'habit' | 'poll' | 'daily';

const KEY = 'retromind.todaySkip';

interface Store {
  day: string;
  ids: TodayId[];
}

const NONE: TodayId[] = [];
const listeners = new Set<() => void>();
let current: Store = read();

function read(): Store {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw.day === 'string' && Array.isArray(raw.ids)) return { day: raw.day, ids: raw.ids };
  } catch {
    /* fresh start */
  }
  return { day: '', ids: [] };
}

if (typeof window !== 'undefined') {
  const reread = () => {
    const fresh = read();
    if (JSON.stringify(fresh) !== JSON.stringify(current)) {
      current = fresh;
      listeners.forEach((fn) => fn());
    }
  };
  window.addEventListener('focus', reread);
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) reread();
  });
}

const skippedToday = () => (current.day === dayKey() ? current.ids : NONE);

/** The cards skipped today. */
export function useTodaySkipped(): TodayId[] {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    skippedToday,
    skippedToday
  );
}

export function skipToday(id: TodayId) {
  current = { day: dayKey(), ids: [...new Set([...skippedToday(), id])] };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* still applies for this visit */
  }
  listeners.forEach((fn) => fn());
}
