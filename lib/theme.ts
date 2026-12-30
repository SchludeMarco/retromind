// The app's design is the photo album (Marco, 2026-12-25: "nur noch
// Fotoalbum"): a set of colour tokens, fonts and its own frame in index.css
// (data-theme="retro-warm" plus data-album). Retro Warm, Classic and Night
// Shift can no longer be chosen (_removed_content/design-auswahl.tsx.txt); the
// colour of the Stube can (lib/stubeStyle.ts).

export type ThemeId = 'fotoalbum' | 'retro-warm' | 'klassisch' | 'nachtschicht';

const BROWSER_COLOR = '#f6eedf';
const DARK_COLOR = '#1b1109';

if (typeof document !== 'undefined') {
  const root = document.documentElement;
  root.dataset.theme = 'retro-warm';
  root.dataset.album = '';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_COLOR);
}

/** Around the Stube the page stays as dark as the start (Marco, 2026-12-30:
 * "Es sollte aber bei dunkel bleiben"); the other stops keep their paper. */
export function setDarkPage(on: boolean) {
  document.documentElement.classList.toggle('rm-dark-page', on);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? DARK_COLOR : BROWSER_COLOR);
}

export const getTheme = (): ThemeId => 'fotoalbum';
export const useTheme = getTheme;
/** The frame of Retro Warm, which the photo album builds on. */
export const useWarmChrome = (): boolean => true;
/** The photo album look (components/album/). */
export const useAlbum = (): boolean => true;
