import { Decode } from './fx/Decode';
import { Odometer } from './fx/Odometer';
import React, { useEffect, useState } from 'react';
import { tr } from '../lib/i18n';
import { dayKey } from '../lib/dailyQuestion';
import { cleanInitials, setInitials, useInitials, INITIALS_LENGTH } from '../lib/initials';
import { playChime, playPop, playTap } from '../lib/uiSounds';
import { celebrate } from '../lib/microFx';
import { yearOf } from '../lib/yearFacts';
import {
  MAX_TRIES, MIN_YEAR, MAX_YEAR, POINTS, RIDDLE_GAME,
  addGuess, bounds, everPlayed, isFinished, isSolved, markPosted, pointsOf, riddleDay, riddleHints,
  riddleNumber, riddleYear, shareText, square, streak, useRiddle,
} from '../lib/yearRiddle';

// "Welches Jahr ist das?" – the year riddle of the day (lib/yearRiddle.ts),
// under the Stube above the question of the day. Built to catch the eye
// (Marco, 2026-12-17: "dass die Neuerungen direkt ins Auge springen"): a
// glowing time-machine display, a "New" badge until the first game, the
// streak, the day's table with the other guests and a share button that
// drops the result into WhatsApp.

interface Row {
  name: string;
  score: number;
  me?: boolean;
}

export const YearRiddle: React.FC = () => {
  useRiddle();
  const day = dayKey();
  const year = riddleYear(day);
  const d = riddleDay(day);
  const hints = riddleHints(year);
  const solved = isSolved(d, year);
  const finished = isFinished(d, year);
  const [lo, hi] = bounds(d.guesses, year);
  const [pick, setPick] = useState(() => Math.round((lo + hi) / 2));
  const [shake, setShake] = useState(false);
  const [copied, setCopied] = useState(false);
  const isNew = !everPlayed();
  const s = streak(day);
  const shown = finished ? hints.length : Math.min(hints.length, d.guesses.length + 1);
  const last = d.guesses[d.guesses.length - 1];

  // Keep the dial inside what is still possible.
  useEffect(() => {
    setPick((p) => Math.min(hi, Math.max(lo, p)));
  }, [lo, hi]);

  const guess = () => {
    if (finished) return;
    if (pick === year) {
      playChime();
      celebrate();
    } else {
      playPop();
      setShake(true);
      window.setTimeout(() => setShake(false), 450);
    }
    addGuess(pick, day);
  };

  const nudge = (by: number) => {
    playTap();
    setPick((p) => Math.min(hi, Math.max(lo, p + by)));
  };

  const share = async () => {
    const text = shareText(day);
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
    } catch {
      /* closed or not allowed: fall through to WhatsApp */
    }
    try {
      await navigator.clipboard?.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      /* no clipboard */
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  return (
    <section aria-labelledby="rm-riddle-title" className={`rm-riddle${finished ? ' is-finished' : ' is-open'}`}>
      <div className="rm-riddle-top">
        <span className="rm-riddle-kicker">
          🕰️ {tr('Year riddle', 'Jahresrätsel')} #{riddleNumber(day)}
        </span>
        {isNew && <span className="rm-riddle-new">{tr('New', 'Neu')}</span>}
        {s > 0 && (
          <span className="rm-riddle-streak" title={tr('Days in a row', 'Tage in Folge')}>
            🔥 {s} {s === 1 ? tr('day', 'Tag') : tr('days', 'Tage')}
          </span>
        )}
      </div>
      <h2 id="rm-riddle-title" className="rm-riddle-title">
        {finished
          ? solved
            ? tr('Solved! It was', 'Gelöst! Es war')
            : tr('So close. It was', 'Knapp daneben. Es war')
          : tr('Which year is this?', 'Welches Jahr ist das?')}
        {finished && <span className="rm-riddle-year"> <Decode text={String(year)} ms={900} /></span>}
      </h2>
      {!finished && (
        <p className="rm-riddle-sub">
          {tr(
            `${MAX_TRIES - d.guesses.length} of ${MAX_TRIES} tries left. Every miss reveals a new hint. The quicker, the more points.`,
            `Noch ${MAX_TRIES - d.guesses.length} von ${MAX_TRIES} Versuchen. Jeder Fehlversuch deckt einen neuen Hinweis auf. Je schneller, desto mehr Punkte.`
          )}
        </p>
      )}

      <ol className="rm-riddle-hints">
        {hints.slice(0, shown).map((h, i) => (
          <li key={i} className={i === shown - 1 && !finished ? 'is-fresh' : ''}>
            <span aria-hidden="true">{h.emoji}</span> <span>{h.text}</span>
          </li>
        ))}
        {!finished && shown < hints.length && (
          <li className="is-locked" aria-label={tr('More hints after a wrong guess', 'Weitere Hinweise nach einem Fehlversuch')}>
            🔒 {tr(`${hints.length - shown} more hint${hints.length - shown === 1 ? '' : 's'} hidden`, `${hints.length - shown} weitere${hints.length - shown === 1 ? 'r' : ''} Hinweis${hints.length - shown === 1 ? '' : 'e'} verdeckt`)}
          </li>
        )}
      </ol>

      {d.guesses.length > 0 && (
        <div className="rm-riddle-guesses" aria-label={tr('Your guesses', 'Deine Tipps')}>
          {d.guesses.map((g) => (
            <span key={g} className="rm-riddle-guess">
              {square(g, year)} {g}
              {g !== year && <small>{g < year ? tr(' ↑ later', ' ↑ später') : tr(' ↓ earlier', ' ↓ früher')}</small>}
            </span>
          ))}
        </div>
      )}

      {!finished && (
        <div className={`rm-riddle-dial${shake ? ' is-shake' : ''}`}>
          {last !== undefined && last !== year && (
            <p className="rm-riddle-hint-line" role="status">
              {last < year
                ? tr(`Later than ${last}! Somewhere between ${lo} and ${hi}.`, `Später als ${last}! Irgendwo zwischen ${lo} und ${hi}.`)
                : tr(`Earlier than ${last}! Somewhere between ${lo} and ${hi}.`, `Früher als ${last}! Irgendwo zwischen ${lo} und ${hi}.`)}
            </p>
          )}
          <div className="rm-riddle-row">
            <button type="button" onClick={() => nudge(-10)} aria-label={tr('10 years earlier', '10 Jahre früher')}>−10</button>
            <button type="button" onClick={() => nudge(-1)} aria-label={tr('One year earlier', 'Ein Jahr früher')}>−1</button>
            <output className="rm-riddle-pick" aria-live="polite"><Odometer value={pick} /></output>
            <button type="button" onClick={() => nudge(1)} aria-label={tr('One year later', 'Ein Jahr später')}>+1</button>
            <button type="button" onClick={() => nudge(10)} aria-label={tr('10 years later', '10 Jahre später')}>+10</button>
          </div>
          <input
            type="range"
            min={lo}
            max={hi}
            value={pick}
            onChange={(e) => setPick(Number(e.target.value))}
            aria-label={tr('Pick a year', 'Jahr wählen')}
            className="rm-riddle-range"
          />
          <button type="button" className="rm-riddle-go" onClick={guess}>
            {tr(`Lock in ${pick}`, `${pick} einloggen`)} · {POINTS[d.guesses.length]} {tr('pts', 'Pkt.')}
          </button>
        </div>
      )}

      {finished && (
        <>
          <p className="rm-riddle-line">
            {yearOf(year) ? tr(`${year}, ${yearOf(year)}.`, `${year}, ${yearOf(year)}.`) : year}
            {' '}
            {solved
              ? tr(`You got it on try ${d.guesses.indexOf(year) + 1}: ${pointsOf(d, year)} points.`, `Im ${d.guesses.indexOf(year) + 1}. Versuch: ${pointsOf(d, year)} Punkte.`)
              : tr('No points today, tomorrow’s another chance.', 'Heute keine Punkte, morgen die nächste Chance.')}
          </p>
          <button type="button" className="rm-riddle-share" onClick={share}>
            📲 {copied ? tr('Copied! Paste it in your chat', 'Kopiert! Im Chat einfügen') : tr('Challenge your friends', 'Freunde herausfordern')}
          </button>
          <DayTable day={day} solved={solved} points={pointsOf(d, year)} posted={!!d.posted} />
          <p className="rm-riddle-tomorrow">⏰ {tr('Tomorrow there’s a new year to guess.', 'Morgen wartet ein neues Jahr zum Raten.')}</p>
        </>
      )}
      <p className="rm-riddle-range-note">
        {tr(`Years from ${MIN_YEAR} to ${MAX_YEAR}.`, `Jahre von ${MIN_YEAR} bis ${MAX_YEAR}.`)}
      </p>
    </section>
  );
};

/** Today's table with the other guests (api/highscores.js, game "jahr"). */
const DayTable: React.FC<{ day: string; solved: boolean; points: number; posted: boolean }> = ({ day, solved, points, posted }) => {
  const initials = useInitials();
  const [draft, setDraft] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [ready, setReady] = useState(true);

  // Your score goes onto the table once, as soon as initials exist.
  useEffect(() => {
    let gone = false;
    const load = async () => {
      try {
        if (solved && !posted && initials.length === INITIALS_LENGTH) {
          const res = await fetch('/api/highscores', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ game: RIDDLE_GAME, name: initials, score: points, day }),
          });
          const data = await res.json();
          if (data.ready !== false) markPosted(day);
          if (!gone) {
            setRows(data.day ?? []);
            setReady(data.ready !== false);
          }
          return;
        }
        const res = await fetch(`/api/highscores?game=${RIDDLE_GAME}&day=${day}`);
        const data = await res.json();
        if (!gone) {
          setRows(data.scores ?? []);
          setReady(data.ready !== false);
        }
      } catch {
        if (!gone) setReady(false);
      }
    };
    void load();
    return () => { gone = true; };
  }, [day, solved, posted, initials, points]);

  if (!ready) return null;
  return (
    <div className="rm-riddle-table">
      <p className="rm-riddle-table-title">🏆 {tr('Today’s table', 'Tabelle von heute')}</p>
      {solved && initials.length !== INITIALS_LENGTH && (
        <form
          className="rm-riddle-initials"
          onSubmit={(e) => {
            e.preventDefault();
            if (cleanInitials(draft).length === INITIALS_LENGTH) setInitials(draft);
          }}
        >
          <label htmlFor="rm-riddle-ini">{tr('Your initials for the table:', 'Dein Kürzel für die Tabelle:')}</label>
          <input id="rm-riddle-ini" value={draft} maxLength={3} onChange={(e) => setDraft(cleanInitials(e.target.value))} placeholder="ABC" autoCapitalize="characters" />
          <button type="submit" disabled={cleanInitials(draft).length !== INITIALS_LENGTH}>{tr('Enter', 'Eintragen')}</button>
        </form>
      )}
      {rows && rows.length > 0 ? (
        <ol>
          {rows.map((r, i) => (
            <li key={i} className={r.me ? 'is-me' : ''}>
              <span>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}</span>
              <b>{r.name}</b>
              <span>{r.score}</span>
            </li>
          ))}
        </ol>
      ) : (
        rows && <p className="rm-riddle-empty">{tr('Nobody on it yet. Send the riddle to your friends!', 'Noch niemand drauf. Schick das Rätsel an deine Freunde!')}</p>
      )}
    </div>
  );
};
