import { getLang } from './i18n';

// RetroMind Timetravel (repo SchludeMarco/retromind---timetravel, 2026-12-11):
// the Zeitachse as its own app next to RetroMind Gaming (Marco: "ein eigenes
// Modul … so ähnlich wie RetroMind Gaming"). It uses the shared guest list, so
// the way in goes through this domain's door (api/admin.js "?view=pass"),
// which hands the guest over with a one-time code. It opens in a new tab, so
// the music here keeps playing. The language rides along as ?lang=, an area
// of the app as #zukunft / #damals / #kapsel.

export const TIMETRAVEL_URL = 'https://retromind-timetravel.vercel.app/';

export type TimetravelArea = 'jetzt' | 'zukunft' | 'damals' | 'kapsel';

export function timetravelHref(area?: TimetravelArea): string {
  const to = `${TIMETRAVEL_URL}?lang=${getLang()}`;
  return `/api/admin?view=pass&to=${encodeURIComponent(to)}${area ? `#${area}` : ''}`;
}

const OPENED_KEY = 'retromind.timetravel.opened';

/** Whether it has been opened from here before (the "New" marks). */
export function timetravelOpened(): boolean {
  try {
    return localStorage.getItem(OPENED_KEY) === '1';
  } catch {
    return true;
  }
}

/** Remembers that it was opened (for links that open it themselves). */
export function markTimetravelOpened() {
  try {
    localStorage.setItem(OPENED_KEY, '1');
  } catch {
    /* ignore */
  }
}

/** Opens it in a new tab and remembers that it was opened. */
export function openTimetravel(area?: TimetravelArea) {
  markTimetravelOpened();
  window.open(timetravelHref(area), '_blank', 'noopener');
}
