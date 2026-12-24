import { useEffect, useRef, useState } from 'react';
import { sharedAudioContext } from '../lib/clockSounds';
import { isMuted } from '../lib/mute';
import { playTvOn } from '../lib/roomSounds';

// Calm that is alive (Marco's plan "Der Schwung bleibt", stage 5, 2026-12-24:
// calm is fine, but it ends with a call to the next thing). When nobody has
// touched anything for a while, something in the room makes itself heard: the
// phone rings, the TV flickers, the model railway whistles. At most three
// times a visit, and only while one really stands in the room: never while
// reading, writing or playing. Any touch ends it.

export type Caller = 'phone' | 'tv' | 'train';

const IDLE_MS = 20_000;
const CALL_MS = 7000;
const PER_VISIT = 3;
let made = 0;
const heard = new Set<Caller>();

function out(level: number): { c: AudioContext; g: GainNode; t: number } | null {
  const c = isMuted() ? null : sharedAudioContext();
  if (!c || c.state !== 'running') return null;
  const g = c.createGain();
  g.gain.value = level;
  g.connect(c.destination);
  window.setTimeout(() => g.disconnect(), 6000);
  return { c, g, t: c.currentTime + 0.05 };
}

/** An old bell: two tones the clapper strikes in turn, twice. */
function ring() {
  const o = out(0.13);
  if (!o) return;
  for (const at of [0, 1.5]) {
    for (const [hz, off] of [[1330, 0], [1680, 0.025]] as const) {
      for (let i = 0; i < 18; i++) {
        const t = o.t + at + i * 0.05 + off;
        const s = o.c.createOscillator();
        const g = o.c.createGain();
        s.type = 'triangle';
        s.frequency.value = hz;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(1, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (i === 17 ? 0.5 : 0.09));
        s.connect(g).connect(o.g);
        s.start(t);
        s.stop(t + 0.52);
      }
    }
  }
}

/** A little steam whistle: short, then long. */
function whistle() {
  const o = out(0.07);
  if (!o) return;
  for (const [at, len] of [[0, 0.22], [0.4, 0.8]]) {
    for (const hz of [740, 932, 1109]) {
      const t = o.t + at;
      const s = o.c.createOscillator();
      const g = o.c.createGain();
      s.type = 'triangle';
      s.frequency.setValueAtTime(hz * 0.94, t);
      s.frequency.exponentialRampToValueAtTime(hz, t + 0.07);
      s.frequency.setValueAtTime(hz, t + len);
      s.frequency.exponentialRampToValueAtTime(hz * 0.9, t + len + 0.2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.7, t + 0.05);
      g.gain.setValueAtTime(0.7, t + len);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.2);
      s.connect(g).connect(o.g);
      s.start(t);
      s.stop(t + len + 0.22);
    }
  }
}

const SOUND: Record<Caller, () => void> = { phone: ring, tv: playTvOn, train: whistle };

/** Nothing lies over the room, and nobody writes. */
function inRoom(room: HTMLElement | null): boolean {
  const r = room?.getBoundingClientRect();
  if (!r || document.hidden || document.querySelector('[aria-modal="true"]')) return false;
  if (document.activeElement?.matches('input, textarea, select, iframe')) return false;
  const top = Math.max(0, r.top);
  const bottom = Math.min(window.innerHeight, r.bottom);
  if (bottom - top < Math.min(260, r.height / 2)) return false;
  return room!.contains(document.elementFromPoint(r.left + r.width / 2, (top + bottom) / 2));
}

/** `ready`: no landing, no party, nothing open. `callers`: what may call, the best one first. */
export function useRoomCall(roomRef: React.RefObject<HTMLElement | null>, ready: boolean, callers: Caller[]): Caller | null {
  const [call, setCall] = useState<Caller | null>(null);
  const callersRef = useRef(callers);
  callersRef.current = callers;
  useEffect(() => {
    if (!ready || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let since = performance.now();
    let over: number | undefined;
    const touched = () => {
      since = performance.now();
      window.clearTimeout(over);
      setCall(null);
    };
    const timer = window.setInterval(() => {
      if (made >= PER_VISIT) return;
      if (!inRoom(roomRef.current)) return touched();
      if (performance.now() - since < IDLE_MS) return;
      const next = callersRef.current.find((id) => !heard.has(id));
      if (!next) return;
      made++;
      heard.add(next);
      setCall(next);
      SOUND[next]();
      over = window.setTimeout(touched, CALL_MS);
      since = performance.now() + CALL_MS;
    }, 1000);
    const events = ['pointerdown', 'keydown', 'wheel'] as const;
    events.forEach((e) => window.addEventListener(e, touched, { capture: true, passive: true }));
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(over);
      events.forEach((e) => window.removeEventListener(e, touched, { capture: true }));
      setCall(null);
    };
  }, [ready, roomRef]);
  return call;
}
