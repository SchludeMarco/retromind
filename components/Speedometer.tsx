import React, { useEffect, useRef, useState } from 'react';
import { windDown, windUp } from '../lib/afterburner';
import { vibrate } from '../lib/haptics';
import { tr } from '../lib/i18n';
import { FULL_SPEED, speedOf, speedShown, useSpeedo } from '../lib/speedo';
import { Odometer } from './fx/Odometer';
import './speedometer.css';

// The speedometer in the room (lib/speedo.ts). It names one next thing to do;
// at 88 it turns into the button of the next time jump. The needle only climbs
// when someone sees it: after a sheet, the arcade or the train ride has closed.

export interface SpeedTask {
  icon: string;
  text: string;
  run: (e: React.MouseEvent<HTMLElement>) => void;
}

const CLIMB_MS = 1300;
const SMALL_KEY = 'retromind.speedo.small';
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Runs `then` once nothing lies over the dial any more; returns how to call it off. */
function whenSeen(dial: React.RefObject<HTMLElement | null>, then: () => void): () => void {
  const timer = window.setInterval(() => {
    const r = dial.current?.getBoundingClientRect();
    if (!r || document.hidden) return;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!top || !dial.current!.contains(top)) return;
    window.clearInterval(timer);
    then();
  }, 350);
  return () => window.clearInterval(timer);
}

/** Sparks fly from the thing that gave gas to the dial. */
function sparks(card: HTMLElement, from: HTMLElement | null, to: HTMLElement) {
  const c = card.getBoundingClientRect();
  const a = from?.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const inside = (v: number, max: number) => Math.max(10, Math.min(max - 10, v));
  const x0 = a ? inside(a.left + a.width / 2 - c.left, c.width) : c.width / 2;
  const y0 = a ? inside(a.top + a.height / 2 - c.top, c.height) : c.height * 0.7;
  const x1 = b.left + b.width / 2 - c.left;
  const y1 = b.top + b.height / 2 - c.top;
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('i');
    s.className = 'rm-speedo-spark';
    card.appendChild(s);
    const mx = (x0 + x1) / 2 + (Math.random() - 0.5) * 180;
    const my = (y0 + y1) / 2 + (Math.random() - 0.5) * 140;
    s.animate(
      [
        { transform: `translate(${x0}px, ${y0}px) scale(0.4)`, opacity: 0 },
        { transform: `translate(${mx}px, ${my}px) scale(1.3)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${x1}px, ${y1}px) scale(0.5)`, opacity: 0.9 },
      ],
      { duration: 620 + Math.random() * 260, delay: i * 35, easing: 'cubic-bezier(0.5, 0, 0.7, 1)', fill: 'both' }
    ).onfinish = () => s.remove();
  }
}

export const Speedometer: React.FC<{
  roomRef: React.RefObject<HTMLDivElement | null>;
  task: SpeedTask | null;
  /** The thing in the room that gave the last gas. */
  source: () => HTMLElement | null;
  /** 88 is reached: the next stop is chosen and its films load. */
  onReady: () => void;
  onJump: () => void;
}> = ({ roomRef, task, source, onReady, onJump }) => {
  const round = useSpeedo();
  const target = speedOf(round);
  const [mph, setMph] = useState(round.shown);
  const [small, setSmall] = useState(() => {
    try {
      return localStorage.getItem(SMALL_KEY) === '1';
    } catch {
      return false;
    }
  });
  const dial = useRef<HTMLButtonElement>(null);
  const jumping = useRef(false);
  const ready = target >= FULL_SPEED;
  const at88 = ready && mph >= FULL_SPEED;

  const readyRef = useRef(onReady);
  readyRef.current = onReady;
  useEffect(() => {
    if (ready) return whenSeen(dial, () => readyRef.current());
  }, [ready]);

  const sourceRef = useRef(source);
  sourceRef.current = source;
  useEffect(() => {
    if (mph === target) return;
    if (target < mph) return setMph(target); // a new round
    const room = roomRef.current;
    const timers: number[] = [];
    let raf = 0;
    const climb = () => {
      speedShown(target);
      if (calm() || !room || !dial.current) return setMph(target);
      sparks(room, sourceRef.current(), dial.current);
      timers.push(
        window.setTimeout(() => {
          setMph(target);
          room.classList.add('is-revving');
          const t0 = performance.now();
          const step = (now: number) => {
            const t = Math.min(1, (now - t0) / CLIMB_MS);
            const push = Math.sin(Math.PI * Math.sqrt(t)) * (target >= FULL_SPEED ? 1 : 0.4 + target / 220);
            room.style.setProperty('--rm-crank', (push * 0.7).toFixed(3));
            windUp(push * 0.6);
            if (t < 1) raf = requestAnimationFrame(step);
            else stop();
          };
          raf = requestAnimationFrame(step);
          vibrate(target >= FULL_SPEED ? [40, 30, 60, 30, 300] : [20, 40, 60]);
        }, 700)
      );
    };
    const stop = () => {
      if (!room?.classList.contains('is-revving')) return;
      room.classList.remove('is-revving');
      room.style.removeProperty('--rm-crank');
      windDown();
    };
    const unseen = whenSeen(dial, climb);
    return () => {
      unseen();
      timers.forEach((t) => window.clearTimeout(t));
      cancelAnimationFrame(raf);
      stop();
    };
    // mph follows target; setting it must not cut the climb short.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, roomRef]);

  const fold = () => {
    const next = !small;
    setSmall(next);
    try {
      localStorage.setItem(SMALL_KEY, next ? '1' : '0');
    } catch {
      /* only for now */
    }
  };
  const jump = () => {
    if (jumping.current) return;
    jumping.current = true;
    vibrate([60, 30, 200]);
    onJump();
  };

  const k = mph / FULL_SPEED;
  const face = (
    <>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="47" fill="#0c0806" stroke="#c9ab78" strokeWidth="3" />
        <path d="M22 78A40 40 0 1 1 78 78" fill="none" stroke="#4a382a" strokeWidth="7" strokeLinecap="round" />
        <path className="rm-speedo-arc" d="M22 78A40 40 0 1 1 78 78" fill="none" stroke="url(#rm-speedo-fire)" strokeWidth="7" strokeLinecap="round" pathLength="100" style={{ strokeDashoffset: 100 - k * 100 }} />
        <defs>
          <linearGradient id="rm-speedo-fire">
            <stop offset="0" stopColor="#ffc21f" />
            <stop offset="1" stopColor="#ff3b1f" />
          </linearGradient>
        </defs>
        <g className="rm-speedo-needle" style={{ transform: `rotate(${-135 + k * 270}deg)` }}>
          <path d="M50 14l3 14h-6z" fill="#fff3dc" />
        </g>
      </svg>
      <span className="rm-speedo-mph">
        <b><Odometer value={mph} /></b>
        <i aria-hidden="true">MPH</i>
      </span>
    </>
  );

  return (
    <div className={`rm-speedo${at88 ? ' is-88' : ''}${small && !at88 ? ' is-small' : ''}`}>
      <button
        ref={dial}
        type="button"
        className="rm-speedo-dial"
        onClick={at88 ? jump : fold}
        aria-expanded={at88 ? undefined : !small}
        aria-label={at88 ? tr('88 miles per hour: on to a surprise year', '88 Meilen pro Stunde: weiter in ein Überraschungsjahr') : tr(`Speedometer: ${mph} of 88 miles per hour`, `Tacho: ${mph} von 88 Meilen pro Stunde`)}
      >
        {face}
      </button>
      {at88 ? (
        <button type="button" className="rm-speedo-go" onClick={jump}>
          <strong>{tr('Time jump!', 'Zeitsprung!')}</strong>
          <small>{tr('Into a surprise year', 'In ein Überraschungsjahr')}</small>
        </button>
      ) : (
        task && !small && (
          <button type="button" className="rm-speedo-go" onClick={task.run}>
            <small>{tr('Step on the gas', 'Gib Gas')}</small>
            <strong><span aria-hidden="true">{task.icon}</span> {task.text}</strong>
          </button>
        )
      )}
    </div>
  );
};
