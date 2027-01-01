import { useEffect, useState } from 'react';
import { useWeatherPlace } from './weather';

// The light in the Stube (components/StubeHub.tsx), Marco 2026-12-20: "mach
// auch einen Tag/Nacht Wechsel im Stundentakt. Optional auch am tatsächlichen
// Licht angelehnt". The room changes its light once an hour, on the full
// hour, and follows the real sun: sunrise and sunset are worked out for
// today at the place of the window weather (lib/weather.ts), or the middle of
// Germany when none is set. No network, no location prompt.

export interface SunTimes {
  /** Local hours (e.g. 7.75 = 07:45); null when the sun does not rise or set today. */
  rise: number | null;
  set: number | null;
}

const RAD = Math.PI / 180;

/** Sunrise and sunset in local time (NOAA's short formula, a minute or two off at most). */
export function sunTimes(date: Date, lat: number, lon: number): SunTimes {
  const start = new Date(date.getFullYear(), 0, 0);
  const n = Math.floor((date.getTime() - start.getTime()) / 86400000);
  const g = ((2 * Math.PI) / 365) * (n - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosHa = Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl);
  if (cosHa > 1 || cosHa < -1) return { rise: null, set: null };
  const ha = Math.acos(cosHa) / RAD;
  const offset = -date.getTimezoneOffset();
  const toLocal = (utcMin: number) => (((utcMin + offset) / 60) % 24 + 24) % 24;
  return { rise: toLocal(720 - 4 * (lon + ha) - eq), set: toLocal(720 - 4 * (lon - ha) - eq) };
}

export type LightPhase = 'night' | 'dawn' | 'morning' | 'day' | 'golden' | 'dusk';

export interface Daylight {
  /** -1 deep night … 0 at the horizon … 1 midday. */
  sun: number;
  phase: LightPhase;
  /** The sky in the window. */
  sky: [string, string];
  /** How dark the room is (0 bright, up to about 0.6). */
  dark: number;
  /** Whether the lamp is on. */
  lamp: boolean;
  /** Where the sun or moon stands in the window, 0 left … 1 right. */
  arc: number;
  times: SunTimes;
  hour: number;
}

const mix = (a: string, b: string, t: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

// Sky stops by sun height: [sun, top, bottom].
const STOPS: [number, string, string][] = [
  [-1, '#0b1030', '#1a1f4a'],
  [-0.35, '#1d1f4d', '#3b2f63'],
  [-0.08, '#3a3270', '#e0795a'],
  [0.08, '#6f8fc7', '#f6b26b'],
  [0.35, '#7fb5e3', '#f7dca0'],
  [1, '#5fa8e0', '#cfeaf7'],
];

function skyFor(sun: number): [string, string] {
  for (let i = 1; i < STOPS.length; i++) {
    const [s1, t1, b1] = STOPS[i];
    const [s0, t0, b0] = STOPS[i - 1];
    if (sun <= s1) {
      const t = (sun - s0) / (s1 - s0);
      return [mix(t0, t1, t), mix(b0, b1, t)];
    }
  }
  return [STOPS[STOPS.length - 1][1], STOPS[STOPS.length - 1][2]];
}

/** The light for one hour of the day (sampled in the middle of the hour). */
export function daylightAt(hour: number, times: SunTimes, polarDay = false): Daylight {
  const h = hour + 0.5;
  const { rise, set } = times;
  let sun: number;
  let arc: number;
  if (rise == null || set == null) {
    sun = polarDay ? 0.6 : -1;
    arc = h / 24;
  } else if (h >= rise && h <= set) {
    const f = (h - rise) / (set - rise);
    sun = Math.sin(Math.PI * f);
    arc = f;
  } else {
    const away = h < rise ? rise - h : h - set;
    sun = -Math.min(away / 4.5, 1);
    const nightLen = 24 - (set - rise);
    const sinceSet = (h - set + 24) % 24;
    arc = sinceSet / nightLen;
  }
  let phase: LightPhase;
  if (sun < -0.3) phase = 'night';
  else if (sun < 0.12) phase = rise != null && h < (rise + (set ?? 24)) / 2 ? 'dawn' : 'dusk';
  else if (sun < 0.45) phase = rise != null && h < (rise + (set ?? 24)) / 2 ? 'morning' : 'golden';
  else phase = 'day';
  return {
    sun,
    phase,
    sky: skyFor(sun),
    dark: sun >= 0.15 ? 0 : Math.min(0.6, (0.15 - sun) * 0.55),
    lamp: sun < 0.15,
    arc: Math.min(1, Math.max(0, arc)),
    times,
    hour,
  };
}

const DEFAULT_PLACE = { lat: 51.2, lon: 10.4 };

/** The Stube's light, recomputed on every full hour and when the app comes back. */
export function useDaylight(): Daylight {
  const place = useWeatherPlace();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let t: number;
    const arm = () => {
      const d = new Date();
      const next = new Date(d);
      next.setHours(d.getHours() + 1, 0, 2, 0);
      t = window.setTimeout(() => {
        setNow(new Date());
        arm();
      }, next.getTime() - d.getTime());
    };
    arm();
    const onShow = () => {
      if (document.visibilityState === 'visible') setNow(new Date());
    };
    document.addEventListener('visibilitychange', onShow);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('visibilitychange', onShow);
    };
  }, []);
  const p = place ?? DEFAULT_PLACE;
  const times = sunTimes(now, p.lat, p.lon);
  const polarDay = times.rise == null && Math.abs(p.lat) > 60 && (p.lat > 0) === (now.getMonth() >= 3 && now.getMonth() <= 8);
  return daylightAt(now.getHours(), times, polarDay);
}

/** "07:43" */
export function clock(hours: number | null): string {
  if (hours == null) return '–';
  const m = Math.round(hours * 60);
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** The four photos of the Stube (public/stube/, made with ChatGPT, Marco 2026-12-20). */
export type RoomShot = 'morning' | 'day' | 'evening' | 'night';

/**
 * Which two photos the room shows this hour and how far it has faded from
 * the first to the second (0 … 1). Before midday: night → sunrise → day;
 * after it: day → low sun (the sunrise photo, the sun stands low in the
 * window either way) → dusk with the lamp on → night.
 */
export function roomShots(d: Daylight): { from: RoomShot; to: RoomShot; t: number } {
  const { sun } = d;
  const { rise, set } = d.times;
  const noon = rise != null && set != null ? (rise + set) / 2 : 12;
  const morning = d.hour + 0.5 < noon;
  const lerp = (a: number, b: number) => Math.min(1, Math.max(0, (sun - a) / (b - a)));
  if (sun >= 0.5) return { from: 'day', to: 'day', t: 0 };
  if (morning) {
    if (sun <= -0.45) return { from: 'night', to: 'night', t: 0 };
    if (sun < 0) return { from: 'night', to: 'morning', t: lerp(-0.45, 0) };
    return { from: 'morning', to: 'day', t: lerp(0, 0.5) };
  }
  if (sun >= 0.1) return { from: 'day', to: 'morning', t: 1 - lerp(0.1, 0.5) };
  if (sun >= -0.25) return { from: 'morning', to: 'evening', t: 1 - lerp(-0.25, 0.1) };
  if (sun >= -0.65) return { from: 'evening', to: 'night', t: 1 - lerp(-0.65, -0.25) };
  return { from: 'night', to: 'night', t: 0 };
}

/** The light outdoors, on the street to the pub: always the real time, every few minutes
 *  anew, whatever light is picked in the Stube (Marco, 2027-01-01: "das licht sich
 *  entsprechend der echten Tageszeit verhalten"). */
export function useStreetLight(): { shots: ReturnType<typeof roomShots>; weight: (s: RoomShot) => number } {
  const p = useWeatherPlace() ?? DEFAULT_PLACE;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => { if (document.visibilityState === 'visible') setNow(new Date()); };
    const t = window.setInterval(tick, 180000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  const times = sunTimes(now, p.lat, p.lon);
  const polarDay = times.rise == null && Math.abs(p.lat) > 60 && (p.lat > 0) === (now.getMonth() >= 3 && now.getMonth() <= 8);
  // daylightAt looks at the middle of an hour; here it is the minute that counts.
  const shots = roomShots(daylightAt(now.getHours() + now.getMinutes() / 60 - 0.5, times, polarDay));
  return { shots, weight: (s) => (shots.from === s ? 1 - shots.t : 0) + (shots.to === s ? shots.t : 0) };
}
