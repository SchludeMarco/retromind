import React, { useEffect, useRef } from 'react';
import { tr } from '../lib/i18n';

// Back from the time machine and standing in the Stube: a big glowing
// "Welcome back to your youth" over the thawing room (Marco, 2026-12-22:
// "Nach der Reise in die Stube soll ‚Willkommen zurück in deiner Jugend'
// kommen!"). It never takes a tap and goes away by itself.
const SHOW_MS = 5000;

// From starting school to 21: the years people call their youth. A journey to
// any other year gets no such greeting, it wouldn't be true there.
const YOUTH_FROM = 6;
const YOUTH_TO = 21;

export const isYouthYear = (year: number, birthYear: number | null) =>
  !!birthYear && year >= birthYear + YOUTH_FROM && year <= birthYear + YOUTH_TO;

export const YouthGreeting: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t = window.setTimeout(() => done.current(), SHOW_MS);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className="rm-youth" role="status" style={{ animationDuration: `${SHOW_MS}ms` }}>
      <p className="rm-youth-text">
        <span>{tr('Welcome back', 'Willkommen zurück')}</span>{' '}
        <strong>{tr('to your youth', 'in deiner Jugend')}</strong>
      </p>
    </div>
  );
};
