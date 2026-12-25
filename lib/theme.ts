// The app's design is the photo album (Marco, 2026-12-25: "nur noch
// Fotoalbum"): a set of colour tokens, fonts and its own frame in index.css
// (data-theme="retro-warm" plus data-album). Retro Warm, Classic and Night
// Shift can no longer be chosen (_removed_content/design-auswahl.tsx.txt); the
// colour of the Stube can (lib/stubeStyle.ts).

export type ThemeId = 'fotoalbum' | 'retro-warm' | 'klassisch' | 'nachtschicht';

const BROWSER_COLOR = '#f6eedf';

if (typeof document !== 'undefined') {
  const root = document.documentElement;
  root.dataset.theme = 'retro-warm';
  root.dataset.album = '';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_COLOR);
}

export const getTheme = (): ThemeId => 'fotoalbum';
export const useTheme = getTheme;
/** The frame of Retro Warm, which the photo album builds on. */
export const useWarmChrome = (): boolean => true;
/** The photo album look (components/album/). */
export const useAlbum = (): boolean => true;
