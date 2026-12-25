import React, { useEffect, useRef, useState } from 'react';
import { tr } from '../lib/i18n';
import { vibrate } from '../lib/haptics';
import { celebrate } from '../lib/microFx';
import { missionQuestions } from '../lib/mission';
import { playChime, playPop } from '../lib/uiSounds';
import type { SpeedTask } from './Speedometer';
import './blitzMission.css';

// The lightning mission (Marco, 2026-12-25: "Mega start, mit der Musik und
// dann langweiliges geplätscher und suchen nach Aufgaben. Ich möchte gleich
// nach der Ankunft in der Stube eine Aufgabe (am besten zum klicken)"). Right
// after the landing (lib/landing.ts, stage "mission") three questions, one tap
// each; then one big button leads on to the next thing. The X puts it away.

const RIGHT_MS = 1100;
/** A wrong tap leaves time to read which one it was. */
const WRONG_MS = 2300;

export const BlitzMission: React.FC<{
  year: number;
  /** What the big button at the end leads to. */
  next: SpeedTask | null;
  /** Straight on into Back to the Future. */
  onFuture: (e: React.MouseEvent<HTMLElement>) => void;
  /** All questions are answered. */
  onDone: () => void;
  onClose: () => void;
}> = ({ year, next, onFuture, onDone, onClose }) => {
  const [questions] = useState(() => missionQuestions(year));
  const [at, setAt] = useState(0);
  const [tapped, setTapped] = useState<number | null>(null);
  const [hits, setHits] = useState<boolean[]>([]);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // The greeting makes room (landing.css).
  useEffect(() => {
    document.documentElement.classList.add('rm-mission-on');
    return () => document.documentElement.classList.remove('rm-mission-on');
  }, []);

  const q = questions[at];
  const score = hits.filter(Boolean).length;
  const total = questions.length;

  const tap = (i: number) => {
    if (tapped !== null) return;
    const right = i === q.right;
    setTapped(i);
    setHits((h) => [...h, right]);
    if (right) {
      playChime();
      celebrate();
      vibrate([30, 30, 90]);
    } else {
      playPop();
      vibrate(160);
    }
    const last = at + 1 >= total;
    timer.current = window.setTimeout(() => {
      setTapped(null);
      setAt(at + 1);
      if (last) onDone();
    }, right ? RIGHT_MS : WRONG_MS);
  };

  const verdict = score === total ? tr('Full throttle!', 'Volle Power!') : score > 1 ? tr('Good run!', 'Guter Lauf!') : tr('Hang in there!', 'Dranbleiben!');

  return (
    <div className="rm-mission" role="group" aria-label={tr('Lightning mission', 'Blitz-Mission')}>
      <div className="rm-mission-head">
        <span className="rm-mission-kicker">⚡ {tr('Lightning mission', 'Blitz-Mission')}</span>
        <span className="rm-mission-lamps" role="img" aria-label={tr(`${score} of ${total} right`, `${score} von ${total} richtig`)}>
          {questions.map((_, i) => (
            <i key={i} className={i < hits.length ? (hits[i] ? 'is-right' : 'is-wrong') : i === at ? 'is-now' : ''} />
          ))}
        </span>
        <button type="button" className="rm-mission-x" onClick={onClose} aria-label={tr('Close the mission', 'Mission schließen')}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
      </div>
      {q ? (
        <div key={at} className="rm-mission-card">
          <h2>{q.text}</h2>
          {q.options.map((o, i) => (
            <button
              key={i}
              type="button"
              data-quiet
              className={`rm-mission-option${tapped === null ? '' : i === q.right ? ' is-right' : i === tapped ? ' is-wrong' : ' is-off'}`}
              aria-disabled={tapped !== null}
              onClick={() => tap(i)}
            >
              <span aria-hidden="true">{o.icon}</span>
              <span>{o.text}</span>
              {tapped !== null && <b>{o.year}</b>}
            </button>
          ))}
          <p className="sr-only" role="status">
            {tapped === null ? '' : tapped === q.right ? tr('Right!', 'Richtig!') : tr(`Wrong. Right: ${q.options[q.right].text}`, `Falsch. Richtig: ${q.options[q.right].text}`)}
          </p>
        </div>
      ) : (
        <div className="rm-mission-card is-end" role="status">
          <h2>{verdict}</h2>
          <p>{tr(`${score} of ${total} right`, `${score} von ${total} richtig`)}</p>
          {next && (
            <button
              type="button"
              className="rm-mission-next"
              onClick={(e) => {
                onClose();
                next.run(e);
              }}
            >
              <small>{tr('Keep going', 'Weiter geht’s')}</small>
              <strong><span aria-hidden="true">{next.icon}</span> {next.text}</strong>
            </button>
          )}
          <button
            type="button"
            className="rm-mission-future"
            onClick={(e) => {
              onClose();
              onFuture(e);
            }}
          >
            <img src="/bttf-emblem-metal.webp" alt="" width={34} height={34} />
            {tr('Off into the future', 'Ab in die Zukunft')}
          </button>
          <button type="button" className="rm-mission-room" onClick={onClose}>{tr('Look around the room', 'Im Zimmer umsehen')}</button>
        </div>
      )}
    </div>
  );
};
