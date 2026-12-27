import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getLang, tr } from '../lib/i18n';
import { vibrate } from '../lib/haptics';
import { MIN_TRAVEL_DATE, yearOf } from '../lib/travelDate';
import { playPop, playTap } from '../lib/uiSounds';
import './yearPicker.css';

// "To another time" (Marco, 2026-12-25: one should choose oneself where the
// time jump goes, instead of always a surprise year): decade, year, go. Opened
// by the speedometer below the Stube at 88 MPH and, at any time, by the button
// at the top left (Marco, 2026-12-27: travel to another date). Day and month
// start on the birthday and can be changed.

export interface JumpProps {
  /** The year one is in now. */
  now: number;
  /** The day one is in now, "YYYY-MM-DD". */
  date: string;
  /** The day a year starts out with (the birthday). */
  dateIn: (year: number) => string;
  birthYear: number | null;
  /** A year for "Surprise me". */
  surprise: () => number;
  /** A year is chosen: its films may load. */
  ready: (year: number) => void;
  go: (date: string) => void;
}

const FIRST = yearOf(MIN_TRAVEL_DATE);
const decadeOf = (y: number) => Math.floor(y / 10) * 10;

export const YearPicker: React.FC<JumpProps & { onClose: () => void }> = ({ now, date, dateIn, birthYear, surprise, ready, go, onClose }) => {
  // The birthday of this year may still lie ahead, so last year is the latest stop.
  const last = new Date().getFullYear() - 1;
  const [decade, setDecade] = useState(() => decadeOf(Math.min(last, Math.max(FIRST, now))));
  const [year, setYear] = useState<number | null>(null);
  const [month, setMonth] = useState(() => Number(dateIn(now).slice(5, 7)));
  const [day, setDay] = useState(() => Number(dateIn(now).slice(8, 10)));
  // 31 March, then February: the last day there is. A leap year while none is chosen.
  const days = new Date(year ?? 2000, month, 0).getDate();
  const dayShown = Math.min(day, days);
  const target = year === null ? null : `${year}-${String(month).padStart(2, '0')}-${String(dayShown).padStart(2, '0')}`;
  const here = target === date;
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
    if (target === null || here) return;
    vibrate([60, 30, 200]);
    onClose();
    go(target);
  };

  const decades: number[] = [];
  for (let d = decadeOf(FIRST); d <= last; d += 10) decades.push(d);
  const age = year !== null && birthYear !== null ? year - birthYear : null;
  const lang = getLang() === 'de' ? 'de-DE' : 'en-US';
  const note =
    year === null
      ? tr('Pick a decade, then a year', 'Wähl ein Jahrzehnt, dann ein Jahr')
      : here
      ? tr('You are here right now', 'Da bist du gerade')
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
            <button key={y} type="button" aria-pressed={y === year} disabled={y > last || y < FIRST} onClick={() => choose(y)}>
              {y}
            </button>
          ))}
        </div>
        <div className="rm-yearpick-day">
          <label>
            <span>{tr('Day', 'Tag')}</span>
            <select value={dayShown} onChange={(e) => { playTap(); setDay(Number(e.target.value)); }}>
              {Array.from({ length: days }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label>
            <span>{tr('Month', 'Monat')}</span>
            <select value={month} onChange={(e) => { playTap(); setMonth(Number(e.target.value)); }}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>{new Date(2000, m - 1, 1).toLocaleDateString(lang, { month: 'long' })}</option>
              ))}
            </select>
          </label>
        </div>
        <button type="button" className="rm-yearpick-go" disabled={target === null || here} onClick={start}>
          {year === null ? tr('Choose a year', 'Jahr auswählen') : here ? tr('Choose another date', 'Anderes Datum auswählen') : tr(`⚡ Off to ${year}`, `⚡ Ab ins Jahr ${year}`)}
        </button>
        <button type="button" className="rm-yearpick-dice" onClick={() => choose(surprise())}>
          <span aria-hidden="true">🎲</span> {tr('Surprise me', 'Überrasch mich')}
        </button>
      </div>
    </div>,
    document.body
  );
};
