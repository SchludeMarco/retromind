import React, { useEffect, useRef, useState } from 'react';
import { tr } from '../lib/i18n';
import type { LifeStage } from '../lib/lifeStage';

// Back from the time machine and standing in the Stube: a big greeting over
// the room that fits how old you were then (Marco, 2026-12-22): 0-12
// "Welcome back to your childhood!" in many colours, 13-21 "… to your youth!"
// in blues, any other time simply "Welcome back!" in light tones. Each letter
// bobs up and down on its own. It never takes a tap and goes away by itself.
const SHOW_MS = 5000;
/** After the landing: shorter, bobbing on the beat, higher up. */
const QUICK_MS = 2600;

const COLORS: Record<LifeStage, string[]> = {
  childhood: ['#ff5a5f', '#ffa62b', '#ffe14d', '#6be36b', '#4cc9ff', '#b98cff', '#ff7ac8'],
  youth: ['#8fd8ff', '#5bb8ff', '#3f97ff', '#6fa8ff', '#4fd6f5', '#a9c8ff'],
  later: ['#ffffff', '#fff6dc', '#ffeec2', '#fdf3e7'],
};

const LINES: Record<LifeStage, () => [string, string]> = {
  childhood: () => [tr('Welcome back', 'Willkommen zurück'), tr('to your childhood!', 'in deiner Kindheit!')],
  youth: () => [tr('Welcome back', 'Willkommen zurück'), tr('to your youth!', 'in deiner Jugend!')],
  later: () => ['', tr('Welcome back!', 'Willkommen zurück!')],
};

export const YouthGreeting: React.FC<{ stage: LifeStage; onDone: () => void; quick?: boolean }> = ({ stage, onDone, quick: quickNow }) => {
  // It stays as it came, even if the landing ends meanwhile.
  const [quick] = useState(quickNow);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t = window.setTimeout(() => done.current(), quick ? QUICK_MS : SHOW_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [small, big] = LINES[stage]();
  const colors = COLORS[stage];
  let n = 0;
  // Words stay whole, so a line only breaks between them.
  const letters = (text: string) =>
    text.split(' ').map((word, w) => (
      <React.Fragment key={w}>
        {w > 0 && ' '}
        <span className="rm-youth-word">
          {[...word].map((letter, i) => {
            const k = n++;
            return (
              <span
                key={i}
                className="rm-youth-letter"
                // All at the same pace but a third of a bob apart, so neighbours
                // never move together.
                style={{ color: colors[k % colors.length], animationDelay: `${-((k * 0.37) % 1.1)}s` }}
              >
                {letter}
              </span>
            );
          })}
        </span>
      </React.Fragment>
    ));
  return (
    <div className={`rm-youth is-${stage}${quick ? ' is-quick' : ''}`} role="status" style={{ animationDuration: `${quick ? QUICK_MS : SHOW_MS}ms` }}>
      <span className="sr-only">{`${small} ${big}`.trim()}</span>
      <p className="rm-youth-text" aria-hidden="true">
        {small && <span className="rm-youth-small">{letters(small)}</span>}
        <strong>{letters(big)}</strong>
      </p>
    </div>
  );
};
