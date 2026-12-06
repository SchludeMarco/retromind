import { useSyncExternalStore } from 'react';
import { tr } from './i18n';

// The app's selectable designs ("Design" in the settings). A design is
// mostly a set of colour tokens: index.css redefines the --color-retro-*
// variables under html[data-theme="…"], so every component re-tints without
// changes. "klassisch" (the original vintage-paper look) is the base the CSS
// is written for and needs no overrides. "retro-warm" (designed with Google
// Stitch) goes further: own fonts, rounded cards and its own app frame (top
// bar, bottom navigation, journey stepper, see components/WarmChrome.tsx).
// Like the mute switch (lib/mute.ts) the choice is one localStorage key.
//
// To add a design: add it to THEMES and give it a [data-theme] block in
// index.css.

export const THEMES = [
  {
    // The new look (Marco, 2026-12-06: "3", a whole new surface): a photo
    // album from the living-room cupboard, one style throughout, four areas
    // in a bar at the bottom (components/album/). Builds on Retro Warm's
    // CSS (data-theme="retro-warm") with its own colours, fonts and frame
    // (data-album, index.css).
    id: 'fotoalbum',
    name: tr('Photo album', 'Fotoalbum'),
    description: tr(
      'Cream paper, petrol and 70s orange, very readable type, four areas at the bottom.',
      'Cremefarbenes Papier, Petrol und 70er-Orange, sehr gut lesbare Schrift, vier Bereiche unten.'
    ),
    swatches: ['#f6eedf', '#1f4e5a', '#d9642b'],
    browserColor: '#f6eedf',
  },
  {
    id: 'retro-warm',
    name: 'Retro Warm',
    description: tr(
      'A cozy living room: warm lamplight, caramel and terracotta, large type.',
      'Eine gemütliche Stube: warmes Lampenlicht, Karamell und Terrakotta, große Schrift.'
    ),
    swatches: ['#f6eddd', '#d95d39', '#e8a838'],
    browserColor: '#f6eddd',
  },
  {
    id: 'klassisch',
    name: tr('Classic', 'Klassisch'),
    description: tr('Yellowed paper, ink and amber.', 'Vergilbtes Papier, Tinte und Bernstein.'),
    swatches: ['#f4e4bc', '#2c1810', '#d97706'],
    browserColor: '#f4e4bc',
  },
  {
    id: 'nachtschicht',
    name: tr('Night Shift', 'Nachtschicht'),
    description: tr(
      'Dark as a living room at midnight, with a warm tube glow.',
      'Dunkel wie ein Wohnzimmer um Mitternacht, mit warmem Röhrenglühen.'
    ),
    swatches: ['#1a120c', '#f3e3c3', '#f59e0b'],
    browserColor: '#1a120c',
  },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

const KEY = 'retromind.theme';
const DEFAULT: ThemeId = 'fotoalbum';
/** Once: whoever had the old default (Retro Warm) stored gets the new look. */
const ALBUM_MOVED = 'retromind.theme.album';
/** The design the CSS is written for; it needs no data-theme attribute. */
const BASE: ThemeId = 'klassisch';

const listeners = new Set<() => void>();
let current: ThemeId = readInitial();
apply(current);

function isThemeId(v: unknown): v is ThemeId {
  return THEMES.some((t) => t.id === v);
}

function readInitial(): ThemeId {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === 'retro-warm' && !localStorage.getItem(ALBUM_MOVED)) {
      localStorage.setItem(ALBUM_MOVED, '1');
      localStorage.setItem(KEY, 'fotoalbum');
      return 'fotoalbum';
    }
    if (isThemeId(stored)) return stored;
  } catch {
    /* storage unavailable — default design */
  }
  return DEFAULT;
}

function apply(id: ThemeId) {
  try {
    const root = document.documentElement;
    if (id === BASE) delete root.dataset.theme;
    else root.dataset.theme = id === 'fotoalbum' ? 'retro-warm' : id;
    if (id === 'fotoalbum') root.dataset.album = '';
    else delete root.dataset.album;
    const color = THEMES.find((t) => t.id === id)?.browserColor;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && color) meta.setAttribute('content', color);
  } catch {
    /* no DOM — nothing to tint */
  }
}

function emit() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  // Another tab of the same origin picked a design.
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    const next = isThemeId(e.newValue) ? e.newValue : DEFAULT;
    if (next === current) return;
    current = next;
    apply(current);
    emit();
  });
}

export function getTheme(): ThemeId {
  return current;
}

/** React binding for the Stitch design's own app frame. */
export function useWarmChrome(): boolean {
  const t = useTheme();
  return t === 'retro-warm' || t === 'fotoalbum';
}

/** React binding for the photo album look (components/album/). */
export function useAlbum(): boolean {
  return useTheme() === 'fotoalbum';
}

export function setTheme(id: ThemeId) {
  if (id === current) return;
  current = id;
  apply(id);
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* storage unavailable — still applies for this visit */
  }
  emit();
}

export function subscribeTheme(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** React binding: re-renders when the design changes. */
export function useTheme(): ThemeId {
  return useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT);
}
