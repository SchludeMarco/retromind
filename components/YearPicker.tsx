import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../lib/i18n';
import { vibrate } from '../lib/haptics';
import { MIN_TRAVEL_DATE, yearOf } from '../lib/travelDate';
import { playPop, playTap } from '../lib/uiSounds';
import './yearPicker.css';

// "To another time" (Marco, 2026-12-25: one should choose oneself where the
// time jump goes, instead of always a surprise year): decade, year, go. Opened
// by the speedometer below the Stube at 88 MPH.

export interface JumpProps {
  /** The year one is in now. */
  now: number;
  birthYear: number | null;
  /** A year for "Surprise me". */
  surprise: () => number;
  /** A year is chosen: its films may load. */
  ready: (year: number) => void;
  go: (year: number) => void;
}

const FIRST = yearOf(MIN_TRAVEL_DATE);
const decadeOf = (y: number) => Math.floor(y / 10) * 10;

export const YearPicker: React.FC<JumpProps & { onClose: () => void }> = ({ now, birthYear, surprise, ready, go, onClose }) => {
  // The birthday of this year may still lie ahead, so last year is the latest stop.
  const last = new Date().getFullYear() - 1;
  const [decade, setDecade] = useState(() => decadeOf(Math.min(last, Math.max(FIRST, now))));
  const [year, setYear] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    playPop();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      before?.focus?.();
    };
  }, []);

  const choose = (y: number) => {
    playTap();
    vibrate(20);
    setDecade(decadeOf(y));
    setYear(y);
    ready(y);
  };
  const start = () => {
    if (year === null) return;
    vibrate([60, 30, 200]);
    onClose();
    go(year);
  };

  const decades: number[] = [];
  for (let d = decadeOf(FIRST); d <= last; d += 10) decades.push(d);
  const age = year !== null && birthYear !== null ? year - birthYear : null;
  const note =
    year === null
      ? tr('Pick a decade, then a year', 'Wähl ein Jahrzehnt, dann ein Jahr')
      : age === null
      ? ''
      : age < 0
      ? tr('Before you were born', 'Vor deiner Geburt')
      : age === 0
      ? tr('The year you were born', 'Dein Geburtsjahr')
      : tr(`You turned ${age}`, `Du wurdest ${age}`);

  return createPortal(
    <div className="rm-yearpick-wrap rm-fixed" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="rm-yearpick-title" tabIndex={-1} className="rm-yearpick">
        <div className="rm-yearpick-head">
          <h2 id="rm-yearpick-title">{tr('To another time', 'In eine andere Zeit')}</h2>
          <button type="button" className="rm-yearpick-x" onClick={onClose} aria-label={tr('Close', 'Schließen')}>✕</button>
        </div>
        <div className="rm-yearpick-show" aria-live="polite">
          <b key={year ?? 0}>{year ?? '– – – –'}</b>
          <span>{note}</span>
        </div>
        <div className="rm-yearpick-decades" role="group" aria-label={tr('Decade', 'Jahrzehnt')}>
          {decades.map((d) => (
            <button key={d} type="button" aria-pressed={d === decade} onClick={() => { playTap(); setDecade(d); }}>
              {tr(`${d}s`, `${d}er`)}
            </button>
          ))}
        </div>
        <div className="rm-yearpick-years" role="group" aria-label={tr('Year', 'Jahr')}>
          {Array.from({ length: 10 }, (_, i) => decade + i).map((y) => (
            <button key={y} type="button" aria-pressed={y === year} disabled={y > last || y < FIRST || y === now} onClick={() => choose(y)}>
              {y}
            </button>
          ))}
        </div>
        <button type="button" className="rm-yearpick-go" disabled={year === null} onClick={start}>
          {year === null ? tr('Choose a year', 'Jahr auswählen') : tr(`⚡ Off to ${year}`, `⚡ Ab ins Jahr ${year}`)}
        </button>
        <button type="button" className="rm-yearpick-dice" onClick={() => choose(surprise())}>
          <span aria-hidden="true">🎲</span> {tr('Surprise me', 'Überrasch mich')}
        </button>
      </div>
    </div>,
    document.body
  );
};
