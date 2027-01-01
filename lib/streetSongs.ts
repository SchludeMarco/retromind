import { useSyncExternalStore } from 'react';
import { sharedAudioContext } from './clockSounds';
import { whenRunning } from './startupFade';
import { bandsOf, GENRES, genreName, youthMusic, youthYears } from './youthBands';

// The songs of one's youth on the street to the corner pub. Marco, 2027-01-01: "Da mir
// persönlich Musik so extrem wichtig ist, sowieso was meine Jugend betrifft (Emo Musik,
// Slipknot, Corey Taylor, Christian Älvestam, Silverstein, ...) sollte das auch Teil der
// Reise zur Kneipe sein". The way has three parts with a boom box each
// (components/StreetRadio.tsx): emo by the new houses, Slipknot by the video shop, and by
// the pub what became of it, Corey Taylor and the bands Christian Älvestam sang in. What
// plays is a 30-second clip from our own server (api/spotify-preview), by chance each time;
// favorite bands from the profile turn up in between. Without a clip the song "Iron House"
// plays on (lib/streetSound.ts). That is the mix for whoever skipped the question: since
// 2027-01-02 one is asked for the genres and bands of one's youth on leaving the house
// (lib/youthBands.ts), and then only those play, with songs from the years of one's youth.

export type Part = 0 | 1 | 2;
export interface StreetSong {
  artist: string;
  /** Empty for a favorite band: its best-known song, which the server names. */
  title: string;
  year?: number;
  /** What to say about the band, [English, German]. */
  about?: [string, string];
  /** Its clip on Deezer, when the server named it. */
  clip?: number;
  /** One of the chosen bands. */
  chosen?: boolean;
}

const ABOUT: Record<string, [string, string]> = {
  Silverstein: ['Sing along softly, then scream along.', 'Erst leise mitsingen, dann laut mitschreien.'],
  Slipknot: ['Nine men, nine masks, one wall of noise.', 'Neun Mann, neun Masken, eine Wand aus Krach.'],
  'Stone Sour': ['Corey Taylor without the mask.', 'Corey Taylor ohne Maske.'],
  'Corey Taylor': ['That voice. With the mask, without it, alone.', 'Diese Stimme. Mit Maske, ohne Maske, allein.'],
  'Scar Symmetry': ['Christian Älvestam: growl and clean voice from one throat.', 'Christian Älvestam: Growls und Klargesang aus einer Kehle.'],
  'Solution .45': ['Christian Älvestam’s next chapter after Scar Symmetry.', 'Das nächste Kapitel von Christian Älvestam nach Scar Symmetry.'],
  'My Chemical Romance': ['Black eyeliner, and the hair over one eye.', 'Schwarzer Kajal und die Haare über einem Auge.'],
  'Hawthorne Heights': ['Was in every status line back then.', 'Stand damals in jeder Statuszeile.'],
};
const EMO: [string, string] = ['Headphones on, door shut, world off.', 'Kopfhörer auf, Tür zu, Welt aus.'];
const by = (artist: string, ...songs: [string, number][]): StreetSong[] => songs.map(([title, year]) => ({ artist, title, year, about: ABOUT[artist] ?? EMO }));

/** What he named comes more often than the rest. */
const PARTS: { named: StreetSong[]; rest: StreetSong[] }[] = [
  {
    named: by('Silverstein', ['Smile in Your Sleep', 2005], ['My Heroine', 2005], ['Smashed into Pieces', 2003], ['Discovering the Waterfront', 2005], ['If You Could See Into My Soul', 2007]),
    rest: [
      ...by('My Chemical Romance', ['Helena', 2004], ["I'm Not Okay (I Promise)", 2004]),
      ...by('Hawthorne Heights', ['Ohio Is for Lovers', 2004]),
      ...by('The Used', ['The Taste of Ink', 2002], ["All That I've Got", 2004]),
      ...by('Taking Back Sunday', ['MakeDamnSure', 2006]),
      ...by('Senses Fail', ["Can't Be Saved", 2006]),
      ...by('Story of the Year', ['Until the Day I Die', 2003]),
      ...by('Funeral for a Friend', ['Streetcar', 2005]),
      ...by('Finch', ['What It Is to Burn', 2002]),
      ...by('Underoath', ['Writing on the Walls', 2006]),
    ],
  },
  {
    named: by('Slipknot', ['Duality', 2004], ['Wait and Bleed', 1999], ['Before I Forget', 2004], ['Psychosocial', 2008], ['Left Behind', 2001], ['Spit It Out', 1999]),
    rest: [
      ...by('Bullet for My Valentine', ["Tears Don't Fall", 2005]),
      ...by('Alexisonfire', ['This Could Be Anywhere in the World', 2006]),
      ...by('Atreyu', ["Ex's and Oh's", 2006]),
      ...by('Silverstein', ['Bleeds No More', 2003]),
    ],
  },
  {
    named: [
      ...by('Scar Symmetry', ['The Illusionist', 2006], ['Pitch Black Progress', 2006], ['Chaosweaver', 2005], ['Morphogenesis', 2008]),
      ...by('Solution .45', ['Gravitational Lensing', 2010], ['The Close Beyond', 2010]),
      ...by('Stone Sour', ['Through Glass', 2006], ['Bother', 2002], ["Say You'll Haunt Me", 2010]),
      ...by('Corey Taylor', ['Black Eyes Blue', 2020]),
    ],
    rest: by('Slipknot', ['Snuff', 2008], ['Vermilion', 2004]),
  },
];

/** Which part of the way that is; a little further on before it changes. */
export const partAt = (v: number, now: Part | null = null): Part => {
  const e = (from: Part) => (now === null ? 0 : now <= from ? 0.02 : -0.02);
  return v < 0.42 + e(0) ? 0 : v < 0.74 + e(1) ? 1 : 2;
};

let favorites: string[] = [];
export const setStreetFavorites = (bands: string[]) => { favorites = bands; };
let birthYear: number | null = null;
export const setStreetBirthYear = (y: number | null) => { birthYear = y; };

/** The chosen genres of each part of the way: in turn, so that each box has its own. */
export function partGenres(part: Part): string[] {
  const v = youthMusic();
  const names = [...GENRES.filter((g) => v?.genres.includes(g.id)).map(genreName), ...(v?.ownGenres ?? [])];
  return names.length ? names.filter((_, i) => (names.length < 3 ? i === part % names.length : i % 3 === part)) : [];
}
/** The chosen bands for a part: those of its genres, and the ones of the visitor's own. */
function partBands(part: Part): string[] {
  const v = youthMusic();
  if (!v?.bands.length) return [];
  const mine = partGenres(part);
  const known = GENRES.filter((g) => v.genres.includes(g.id));
  const here = new Set(known.filter((g) => mine.includes(genreName(g))).flatMap((g) => bandsOf(g, null)));
  const anywhere = new Set(known.flatMap((g) => bandsOf(g, null)));
  const list = v.bands.filter((b) => here.has(b) || !anywhere.has(b));
  return list.length ? list : v.bands;
}

/** Songs of a band from the years of one's youth; asked for once. */
const songLists = new Map<string, Promise<StreetSong[]>>();
function songsOf(band: string): Promise<StreetSong[]> {
  const y = youthYears(birthYear);
  const key = `${band}|${y?.[0] ?? ''}`;
  const known = songLists.get(key);
  if (known) return known;
  const asked = fetch(`/api/spotify-preview?band=${encodeURIComponent(band.replace(/’/g, "'"))}${y ? `&from=${y[0]}&to=${y[1]}` : ''}`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((d: { songs?: { id: number; title: string; year: number | null }[] }) => (d.songs ?? []).map((s): StreetSong => ({ artist: band, title: s.title, year: s.year ?? undefined, clip: s.id, about: ABOUT[band], chosen: true })));
  songLists.set(key, asked);
  asked.catch(() => songLists.delete(key));
  return asked;
}
/** The band that played longest ago, then a song of it that did not play lately. */
let bandsLately: string[] = [];
async function chosenSong(part: Part): Promise<StreetSong | null> {
  const bands = partBands(part).filter((b) => !missing.has(b));
  if (!bands.length) return null;
  const ago = (b: string) => bandsLately.lastIndexOf(b);
  const least = Math.min(...bands.map(ago));
  const band = any(bands.filter((b) => ago(b) === least));
  bandsLately = [...bandsLately, band].slice(-40);
  const list = (await songsOf(band)).filter((s) => !missing.has(keyOf(s)));
  if (!list.length) {
    missing.add(band);
    return chosenSong(part);
  }
  const fresh = list.filter((s) => !lately.includes(keyOf(s)));
  return any(fresh.length ? fresh : list);
}

const keyOf = (s: StreetSong) => `${s.title}|${s.artist}`;
let lately: string[] = [];
/** No clip of these was found. */
const missing = new Set<string>();
const any = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
function pickSong(part: Part): StreetSong | null {
  const ok = (s: StreetSong) => !missing.has(keyOf(s));
  const { named, rest } = PARTS[part];
  const own = favorites.filter((b) => !PARTS.some((p) => [...p.named, ...p.rest].some((s) => s.artist.toLowerCase() === b.toLowerCase()))).map((artist): StreetSong => ({ artist, title: '' }));
  const dice = Math.random();
  const order = dice < 0.2 ? [own, named, rest] : dice < 0.75 ? [named, rest, own] : [rest, named, own];
  const pools = order.map((l) => l.filter(ok)).filter((l) => l.length);
  const fresh = pools.map((l) => l.filter((s) => !lately.includes(keyOf(s)))).find((l) => l.length);
  const list = fresh ?? pools[0];
  return list ? any(list) : null;
}

interface Playing { part: Part; song: StreetSong; src: AudioBufferSourceNode; gain: GainNode; low: BiquadFilterNode; high: BiquadFilterNode; ears: AnalyserNode }
let cur: Playing | null = null;
let at: number | null = null;
let loud = 0;
let run = 0;
let loadingPart: Part | null = null;
let wait = 0;
let onChange = () => {};
/** The street's own music makes room as soon as a clip plays. */
export const onStreetSong = (f: () => void) => { onChange = f; };

const listeners = new Set<() => void>();
let shown: { part: Part; song: StreetSong } | null = null;
const show = () => {
  shown = cur ? { part: cur.part, song: cur.song } : null;
  listeners.forEach((l) => l());
  onChange();
};
/** What plays on the street, and at which of the three boxes. */
export const useStreetSong = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => shown, () => null);
export const songPlays = () => cur !== null;

/** 0 … 1: the bass just now, for the speakers. */
const bins = new Uint8Array(64);
export function streetBeat(): number {
  if (!cur) return 0;
  cur.ears.getByteFrequencyData(bins);
  return Math.max(0, (bins[1] + bins[2] + bins[3]) / 765 - 0.45) / 0.55;
}

function tune() {
  if (!cur || at === null) return;
  const t = cur.src.context.currentTime;
  // New speakers, then a worn tape, then an old radio; it always stays a pleasure.
  cur.low.frequency.setTargetAtTime(16000 * 0.36 ** at, t, 0.2);
  cur.high.frequency.setTargetAtTime(30 + 210 * at * at, t, 0.2);
  cur.gain.gain.setTargetAtTime(loud, t, 0.22);
}
function drop(fade: number) {
  const p = cur;
  if (!p) return;
  cur = null;
  p.src.onended = () => p.ears.disconnect();
  const t = p.src.context.currentTime;
  p.gain.gain.cancelScheduledValues(t);
  p.gain.gain.setTargetAtTime(0, t, fade / 4);
  p.src.stop(t + fade);
}

async function begin(part: Part) {
  const mine = ++run;
  loadingPart = part;
  const c = sharedAudioContext();
  if (!c) return;
  for (let i = 0; i < 5; i++) {
    let song: StreetSong | null;
    try {
      song = youthMusic()?.bands.length ? await chosenSong(part) : pickSong(part);
    } catch {
      continue; // the server could not say just now: another band
    }
    if (mine !== run) return;
    if (!song) break;
    let buffer: AudioBuffer | null = null;
    let named: StreetSong = song;
    try {
      const q = song.title ? `${song.title} · ${song.artist}` : song.artist;
      const res = await fetch(song.clip ? `/api/spotify-preview?deezer=${song.clip}` : `/api/spotify-preview?strict=1&q=${encodeURIComponent(q)}`);
      if (mine !== run) return;
      if (res.status === 404) {
        missing.add(keyOf(song));
        continue;
      }
      if (!res.ok) break;
      const title = decodeURIComponent(res.headers.get('X-Song-Title') ?? '');
      if (!song.title && title) named = { ...song, title };
      buffer = await c.decodeAudioData(await res.arrayBuffer());
    } catch {
      break;
    }
    if (mine !== run) return;
    lately = [...lately, keyOf(song)].slice(-30);
    const ready = buffer;
    whenRunning(c, () => {
      if (mine !== run || at === null) return;
      drop(1.4);
      const src = c.createBufferSource();
      src.buffer = ready;
      const [low, high, gain, ears] = [c.createBiquadFilter(), c.createBiquadFilter(), c.createGain(), c.createAnalyser()];
      low.type = 'lowpass';
      high.type = 'highpass';
      gain.gain.value = 0;
      ears.fftSize = 512;
      ears.smoothingTimeConstant = 0.55;
      src.connect(low).connect(high).connect(gain).connect(ears).connect(c.destination);
      cur = { part, song: named, src, gain, low, high, ears };
      loadingPart = null;
      const me = cur;
      // The clip is over: the next one of the same kind.
      src.onended = () => {
        ears.disconnect();
        if (cur !== me) return;
        cur = null;
        show();
        sync();
      };
      src.start();
      // The next one fades in over its end.
      window.setTimeout(() => { if (cur === me && at !== null && loadingPart === null) void begin(me.part); }, Math.max(4, ready.duration - 4) * 1000);
      tune();
      show();
    });
    return;
  }
  // Nothing came (no connection, or none found): again in a while.
  if (mine !== run) return;
  window.clearTimeout(wait);
  wait = window.setTimeout(() => {
    loadingPart = null;
    sync();
  }, 20000);
}

function sync() {
  if (at === null) return;
  const part = partAt(at, cur?.part ?? loadingPart);
  if (cur?.part === part || loadingPart === part) return;
  window.clearTimeout(wait);
  // Not for somebody who only runs past.
  wait = window.setTimeout(() => { if (at !== null && partAt(at, cur?.part ?? null) === part) void begin(part); }, cur ? 450 : 150);
}

/** So far along the street, and how loud; null: no music there now. */
export function streetSongs(next: number | null, volume: number) {
  at = next;
  loud = volume;
  if (at === null) {
    run++;
    loadingPart = null;
    window.clearTimeout(wait);
    if (cur) {
      drop(1);
      show();
    }
    return;
  }
  tune();
  sync();
}

/** Other bands were chosen: start with those. */
export function restartStreetSongs() {
  lately = [];
  missing.clear();
  nextStreetSong();
}

/** Another one, at once. */
export function nextStreetSong() {
  if (at !== null) void begin(partAt(at, cur?.part ?? null));
}
