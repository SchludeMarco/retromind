// Where the quick tour (components/QuickTour.tsx) stands: the stop to show
// next, or TOUR_IDS.length once it was seen to the end.

export const TOUR_IDS = ['train', 'calendar', 'tv', 'radio', 'pc', 'window', 'board', 'shelf', 'phone', 'album', 'pub'] as const;
export type TourId = (typeof TOUR_IDS)[number];

const KEY = 'retromind.quickTour';

export function readTour(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    return Number.isInteger(n) && n > 0 ? Math.min(n, TOUR_IDS.length) : 0;
  } catch {
    return 0;
  }
}

export function saveTour(n: number) {
  try {
    localStorage.setItem(KEY, String(n));
  } catch {
    /* no storage: the tour starts from the beginning */
  }
}
