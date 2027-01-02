import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DEEP_ATTR, type Look } from './StubeWind';
import { isPowerMode } from '../lib/powerMode';

// Swiping through the Stube (Marco, 2026-12-23: "ich dachte ich kann im Raum
// rumswipen"). The room is larger than its frame: a sideways swipe moves the
// view, which runs on softly and stays where it is left. Moving the view is a
// plain CSS transform, so it works on every phone and in every room; in rooms
// with depth it also is the look (StubeWind), so near things move much more
// than far ones. Tilting the phone or the mouse adds a little to that.
//
// Until someone takes over, the view drifts through the room by itself, very
// slowly to one side and back (Marco, 2026-12-23: "automatisch hin und her,
// ganz langsam scrollen. Bis ich selbst … wohin steuere"). A tap, a swipe, an
// arrow, the keyboard or an open area ends it; scrolling the page past does not.

/** Where the view sits: 0 … 1 across what lies outside the frame. */
interface Pan { x: number; y: number }
const START_Y = 0.3;
/** A swipe starts here (px); below it is still a tap. */
const SLOP = 8;
/** How long a flick runs on (ms). */
const GLIDE = 320;
/** The drift: when it starts (ms), how fast it goes (frame widths per second),
 *  how softly it sets off and turns round (s). */
const DRIFT_AFTER = 2500;
const DRIFT_SPEED = 0.03;
const DRIFT_SOFT = 1.6;

/** The way to the pub's door is hard going (Marco, 2026-12-30: "wenn der Weg ins
 *  Kneiple ein bisschen schwerfällig ist"): from where a quarter of the hall shows,
 *  the view follows only this much of a swipe towards the door, and everything that
 *  runs by itself takes longer. Back into the Stube it is as light as ever. */
const HEAVY = 0.55;
const HEAVY_SLOW = 3;
/** A step every so often (in frame widths), the view dipping by so much (px). */
const STRIDE = 0.2;
const DIP = 7;
/** A step on the street, in heights of the frame. */
const PACE = 0.17;

/** Tilting counts from about 0.6 degrees on: a hand is never quite still, and every tremble
 *  had the whole room drawn anew (Marco, 2027-01-02: "ruckelt das von vorne bis hinten"). */
const TILT_STEP = 0.03;

const WHOLE = { from: 0, to: 1 };
/** So far past an edge (px), and it is meant. */
const PULL = 90;

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));

/** What of the room lies outside the frame: a share of its width on each side. */
export interface PanView { left: number; right: number }

/** room: a new one starts afresh, with `middle` (a share of its width) in the frame's middle.
 *  busy: an area is open, which ends the drift.
 *  still: no drifting (eco).
 *  main: how much of the width is the Stube itself; the rest are the rooms next to it.
 *  hall: where the hall with the pub's door begins.
 *  zone: the part of the width one can look around in (from, to); a new one jumps there,
 *  to its `at` (0 … 1 between its edges). Pulling on past an edge calls onPull.
 *  onStep: one trudges a step nearer to the door; without it the way is not heavy.
 *  street: the part of the width that is the street to the pub (components/Street.tsx). One walks
 *  there: the view bobs and onWalk hears every step, with how far along it one is (0 … 1). The
 *  view never drifts out onto it by itself.
 *  led: the landing leads the view (lib/landing.ts), the drift waits. */
export function useStubePan(roomRef: React.RefObject<HTMLDivElement | null>, panRef: React.RefObject<HTMLDivElement | null>, room: string, middle: number, busy: boolean, led = false, still = false, main = 1, hall = main, zone: { from: number; to: number; at?: number } = WHOLE, onPull?: (side: 'left' | 'right') => void, onStep?: () => void, street?: { from: number; to: number }, onWalk?: (at: number) => void) {
  const stepRef = useRef(onStep);
  stepRef.current = onStep;
  const walkRef = useRef(onWalk);
  walkRef.current = onWalk;
  const streetFrom = street?.from ?? 2;
  const streetTo = street?.to ?? 2;
  const zoneRef = useRef(zone);
  const pullRef = useRef(onPull);
  pullRef.current = onPull;
  const enter = useRef<() => void>(() => {});
  const look = useRef<Look>({ x: 0, y: 0 });
  const go = useRef<(way: -1 | 1) => void>(() => {});
  const settle = useRef<() => void>(() => {});
  const lead = useRef<(on: boolean) => void>(() => {});
  const aim = useRef<(share: number, ms: number, y?: number, past?: boolean) => void>(() => {});
  // In steps, for the arrows at the edges: no render on every frame.
  const [view, setView] = useState<PanView>({ left: 0, right: 0 });

  useEffect(() => {
    const el = roomRef.current;
    const layer = panRef.current;
    if (!el || !layer) return;
    const calm = reduceMotion();
    // Where the look is written: not on the whole room, or every picture of the street and the pub gets new styles, too.
    const stube = el.querySelector<HTMLElement>('.rm-stube-main') ?? el;
    let placed = '';
    const pan: Pan = { x: 0, y: START_Y };
    const tilt: Look = { x: 0, y: 0 };
    const mouse: Look = { x: 0, y: 0 };
    let spare = { x: 0, y: 0 }; // px of the room outside the frame
    let spareMain = 0; // the same for the Stube alone
    let width = 1;
    let raf = 0;
    let shown = '';
    let moved = false;
    let drift: 'on' | 'held' | 'off' = calm || still ? 'off' : 'on';
    let driftRaf = 0;
    let inSight = true;
    let set: Look = { x: 9, y: 9 }; // the look last given to the page

    // How far the view goes, in pan's own measure.
    let lo = 0;
    let hi = 1;
    const within = (x: number) => clamp(x, lo, hi);
    // How far (px) the view is into the heavy part of the way; 0 or less: not yet.
    const deep = (x = pan.x) => (stepRef.current ? x * spare.x - (width * hall - 0.75 * el.clientWidth) : 0);
    const slower = (to: number) => (to > pan.x && deep(to) > 0 ? HEAVY_SLOW : 1);
    let strides = 0;
    const trudge = () => {
      const at = Math.max(0, Math.floor(deep() / (STRIDE * el.clientWidth)));
      if (at > strides && drift !== 'on' && along() > 1) stepRef.current?.();
      strides = at;
    };
    // How far along the street one is; outside 0 … 1 one is not on it.
    const along = () => ((pan.x * spare.x + el.clientWidth / 2) / width - streetFrom) / (streetTo - streetFrom);
    const strideOf = () => PACE * el.clientHeight;
    let steps = 0;
    let stepped = 0;
    const stroll = () => {
      const at = along();
      const n = Math.floor((pan.x * spare.x) / strideOf());
      if (n === steps) return;
      steps = n;
      const now = performance.now();
      if (drift === 'on' || at < 0 || at > 1 || now - stepped < 210) return;
      stepped = now;
      walkRef.current?.(at);
    };
    const limits = () => {
      const { from, to } = zoneRef.current;
      lo = spare.x ? clamp((from * width) / spare.x, 0, 1) : 0;
      hi = spare.x ? clamp((to * width - el.clientWidth) / spare.x, lo, 1) : 1;
    };
    enter.current = () => {
      limits();
      const { at } = zoneRef.current;
      halt();
      if (at === undefined) return;
      endDrift();
      moved = true;
      drag = null;
      pan.x = lo + (hi - lo) * at;
      strides = 99;
      update();
    };

    const update = () => {
      trudge();
      stroll();
      const at = along();
      const dip = calm || drift === 'on' ? 0 : at >= 0 && at <= 1 ? (2 + 5 * at) * Math.abs(Math.sin((Math.PI * pan.x * spare.x) / strideOf())) : deep() <= 0 ? 0 : DIP * Math.abs(Math.sin((Math.PI * deep()) / (STRIDE * el.clientWidth)));
      const to = `translate3d(${(-pan.x * spare.x).toFixed(2)}px, ${(-clamp(pan.y * spare.y + dip, 0, spare.y)).toFixed(1)}px, 0)`;
      if (to !== placed) layer.style.transform = placed = to;
      const left = Math.round((pan.x * spare.x * 50) / width) / 50;
      const right = Math.round(((1 - pan.x) * spare.x * 50) / width) / 50;
      if (`${left}|${right}` !== shown) {
        shown = `${left}|${right}`;
        setView({ left, right });
      }
      // The look and what is drawn (StubeWind) belong to the Stube alone.
      const from = (pan.x * spare.x) / (width * main);
      const seen = { from: Math.min(1, from), to: Math.min(1, from + el.clientWidth / (width * main)) };
      // Eco shows no depth, so nothing has to follow the look.
      if (calm || still) return;
      look.current = { ...seen, drift: drift === 'on', x: clamp((spareMain ? Math.min(1, (pan.x * spare.x) / spareMain) * 2 - 1 : 0) + tilt.x + mouse.x), y: clamp(tilt.y + mouse.y) };
      if (el.hasAttribute(DEEP_ATTR)) return;
      // Drifting, tiny steps are enough: the scene eases between them (stubeHub.css).
      if (drift === 'on' && Math.abs(look.current.x - set.x) + Math.abs(look.current.y - set.y) < 0.02) return;
      set = look.current;
      stube.style.setProperty('--rm-look-x', look.current.x.toFixed(4));
      stube.style.setProperty('--rm-look-y', look.current.y.toFixed(4));
    };
    const measure = () => {
      width = layer.offsetWidth || 1;
      spare = { x: Math.max(0, layer.offsetWidth - el.clientWidth), y: Math.max(0, layer.offsetHeight - el.clientHeight) };
      spareMain = Math.max(0, width * main - el.clientWidth);
      limits();
      if (!moved) pan.x = spare.x ? (middle * width - el.clientWidth / 2) / spare.x : 0.5;
      pan.x = within(pan.x);
      update();
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    sizes.observe(layer);
    measure();

    const halt = () => cancelAnimationFrame(raf);

    let way = 1;
    let pace = 0; // px per second
    let driftAt = 0;
    const drifting = (now: number) => {
      driftRaf = requestAnimationFrame(drifting);
      // So slow that half the pictures are plenty.
      if (!isPowerMode() && now - driftAt < 30) return;
      const dt = Math.max(0, Math.min(100, now - driftAt)) / 1000;
      driftAt = now;
      if (drift !== 'on' || !inSight || spare.x < 1) return;
      moved = true;
      const top = DRIFT_SPEED * el.clientWidth;
      const at = pan.x * spare.x;
      // Turning takes this much way, so it comes to rest right at the edge.
      const turn = Math.min(top * DRIFT_SOFT * (1 - Math.LN2), ((hi - lo) * spare.x) / 3);
      const end = Math.max(lo * spare.x + 2 * turn, Math.min(hi * spare.x, streetFrom * width - el.clientWidth));
      if (way > 0 ? at >= end - turn : at <= lo * spare.x + turn) way = -way;
      pace += (way * top - pace) * (1 - Math.exp(-dt / DRIFT_SOFT));
      pan.x = within((at + pace * dt) / spare.x);
      update();
    };
    const endDrift = () => {
      drift = 'off';
      look.current = { ...look.current, drift: false };
      window.clearTimeout(driftSoon);
      cancelAnimationFrame(driftRaf);
    };
    const driftSoon = window.setTimeout(() => {
      driftAt = performance.now();
      if (drift !== 'off') driftRaf = requestAnimationFrame(drifting);
    }, DRIFT_AFTER);
    settle.current = endDrift;
    const sight = new IntersectionObserver(([e]) => (inSight = e.isIntersecting));
    sight.observe(el);

    const glideTo = (x: number, ms: number) => {
      halt();
      endDrift();
      moved = true;
      const from = pan.x;
      const to = within(x);
      ms *= slower(to);
      if (calm) {
        pan.x = to;
        return update();
      }
      const t0 = performance.now();
      const step = (now: number) => {
        // Runs out like something pushed: fast first, then ever slower.
        const t = Math.max(0, now - t0) / ms;
        const k = t >= 5 ? 1 : 1 - Math.exp(-t);
        pan.x = from + (to - from) * k;
        update();
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    // One step: most of what the frame shows.
    go.current = (way) => {
      if (!spare.x) return;
      const step = (0.75 * el.clientWidth) / spare.x;
      const to = pan.x + way * step;
      // Hardly anything left after it: right to the edge.
      glideTo(to < lo + step * 0.4 ? lo : to > hi - step * 0.4 ? hi : to, 170);
    };

    // The landing: a spot (a share of the room's width) comes to the middle.
    aim.current = (share, ms, y, past) => {
      if (drag || !spare.x) return;
      halt();
      moved = true;
      if (y !== undefined) pan.y = y;
      const from = pan.x;
      // A spot in the Stube never pulls the next room into the picture, unless it has to
      // stand in the middle (`past`: the red thread).
      const last = share < main && !past ? Math.min(hi, spareMain / spare.x) : hi;
      const to = clamp((share * width - el.clientWidth / 2) / spare.x, share < main ? lo : Math.max(lo, Math.min(last, spareMain / spare.x)), last);
      endDriftIf(share >= main);
      const t0 = performance.now();
      const step = (now: number) => {
        const t = ms ? Math.min(1, Math.max(0, now - t0) / ms) : 1;
        // Sets off and comes to rest softly.
        pan.x = from + (to - from) * t * t * (3 - 2 * t);
        update();
        if (t < 1) raf = requestAnimationFrame(step);
      };
      step(t0);
    };
    const endDriftIf = (over: boolean) => over && endDrift();
    lead.current = (on) => {
      if (on && drift === 'on') drift = 'held';
      else if (!on && drift === 'held' && !drag) {
        halt();
        pace = 0;
        drift = 'on';
      }
    };

    let drag: { id: number; x: number; y: number; at: Pan; wish: number; last: number; on: boolean; pulled?: boolean; trail: { t: number; x: number }[] } | null = null;
    let swiped = false;
    const onDown = (e: PointerEvent) => {
      // The landing's own buttons lie over the room (components/LandingCall.tsx).
      if (drag || e.button !== 0 || (e.target as HTMLElement).closest('.rm-land-call, .rm-land-skip')) return;
      swiped = false;
      halt();
      // Held still under the finger, so a tap hits what it aimed at.
      if (drift === 'on') {
        drift = 'held';
        pace = 0;
      }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: { ...pan }, wish: pan.x, last: e.clientX, on: false, trail: [] };
    };
    const onMove = (e: PointerEvent) => {
      if (drag?.id === e.pointerId) {
        const dx = e.clientX - drag.x;
        if (!drag.on) {
          if (Math.abs(dx) < SLOP) return;
          drag.on = true;
          moved = true;
          swiped = true;
          drag.x += Math.sign(dx) * SLOP; // no jump when it starts
          drag.last = drag.x;
          el.setPointerCapture?.(e.pointerId);
        }
        drag.trail = [...drag.trail.filter((p) => e.timeStamp - p.t < 100), { t: e.timeStamp, x: e.clientX }];
        // The room follows the finger, up and down too once it is a swipe.
        const by = (drag.last - e.clientX) / (spare.x || 1);
        drag.last = e.clientX;
        drag.wish += by > 0 && drag.wish < hi && deep(drag.wish) > 0 ? by * HEAVY : by;
        const wish = drag.wish;
        if (spare.x) pan.x = within(wish);
        const past = wish < lo ? (lo - wish) * spare.x : (wish - hi) * spare.x;
        if (past > PULL && !drag.pulled) {
          drag.pulled = true;
          pullRef.current?.(wish < lo ? 'left' : 'right');
          if (!drag) return;
        }
        if (spare.y) pan.y = clamp(drag.at.y - (e.clientY - drag.y) / spare.y, 0, 1);
        return update();
      }
      if (e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect();
      mouse.x = (((e.clientX - r.left) / r.width) * 2 - 1) * 0.3;
      mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      update();
    };
    const onEnd = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      const { on, trail } = drag;
      drag = null;
      // The page was scrolled past the room, nobody steered in it: go on.
      if (e.type === 'pointercancel' && !on) {
        if (drift === 'held') drift = 'on';
        return;
      }
      endDrift();
      const first = trail.find((p) => e.timeStamp - p.t < 100);
      const end = trail[trail.length - 1];
      if (!on || e.type !== 'pointerup' || calm || !spare.x || !first || end.t - first.t < 10) return;
      const speed = (end.x - first.x) / (end.t - first.t); // px per ms
      if (Math.abs(speed) > 0.05) glideTo(pan.x - (speed * GLIDE * (speed < 0 && deep() > 0 ? HEAVY : 1)) / spare.x, GLIDE);
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      // Let go outside before the swipe had begun.
      if (drag?.id === e.pointerId && !drag.on) {
        drag = null;
        if (drift === 'held') drift = 'on';
      }
      mouse.x = 0;
      mouse.y = 0;
      update();
    };
    // A swipe across a thing is no tap on it (a key press on it still is).
    const onClick = (e: MouseEvent) => {
      if (!swiped || e.detail === 0) return;
      swiped = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const noDrag = (e: Event) => e.preventDefault();
    // With the keyboard: what gets the focus comes into view.
    const onFocus = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      if (!layer.contains(t) || !t.matches(':focus-visible')) return;
      endDrift();
      if (!spare.x) return;
      const r = t.getBoundingClientRect();
      const l = layer.getBoundingClientRect();
      glideTo((r.left + r.width / 2 - l.left - el.clientWidth / 2) / spare.x, 170);
    };

    let base: { b: number; g: number; at: number } | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      base ??= { b: e.beta, g: e.gamma, at: e.timeStamp };
      // However the phone is held becomes the middle again after a while.
      const k = 1 - Math.exp(-Math.max(0, Math.min(1000, e.timeStamp - base.at)) / 12000);
      base = { b: base.b + (e.beta - base.b) * k, g: base.g + (e.gamma - base.g) * k, at: e.timeStamp };
      const x = clamp((e.gamma - base.g) / 20);
      const y = clamp((e.beta - base.b) / 20);
      if (Math.abs(x - tilt.x) < TILT_STEP && Math.abs(y - tilt.y) < TILT_STEP) return;
      tilt.x = x;
      tilt.y = y;
      update();
    };

    if (!calm && !still) window.addEventListener('deviceorientation', onTilt);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onEnd);
    el.addEventListener('pointercancel', onEnd);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('click', onClick, true);
    el.addEventListener('dragstart', noDrag);
    el.addEventListener('focusin', onFocus);
    return () => {
      halt();
      endDrift();
      sight.disconnect();
      sizes.disconnect();
      window.removeEventListener('deviceorientation', onTilt);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onEnd);
      el.removeEventListener('pointercancel', onEnd);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('click', onClick, true);
      el.removeEventListener('dragstart', noDrag);
      el.removeEventListener('focusin', onFocus);
    };
  }, [roomRef, panRef, room, middle, still, main, hall, streetFrom, streetTo]);
  useEffect(() => {
    if (busy) settle.current();
  }, [busy]);
  const { from, to, at } = zone;
  useLayoutEffect(() => {
    zoneRef.current = { from, to, at };
    enter.current();
  }, [from, to, at]);
  useEffect(() => lead.current(led), [led, room]);

  const step = useCallback((way: -1 | 1) => go.current(way), []);
  const lookAt = useCallback((share: number, ms: number, y?: number, past?: boolean) => aim.current(share, ms, y, past), []);
  return { lookRef: look, view, step, lookAt };
}
