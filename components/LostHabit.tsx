import { DrawnCheck } from './fx/DrawnCheck';
import React, { useEffect, useState } from 'react';
import { tr } from '../lib/i18n';
import { dayKey, weekKey } from '../lib/dailyQuestion';
import { cleanInitials, setInitials, useInitials, INITIALS_LENGTH } from '../lib/initials';
import { playChime, playTap } from '../lib/uiSounds';
import { celebrate } from '../lib/microFx';
import { HABIT_GAME, everDone, habitNumber, habitOfDay, isDone, markPosted, postedFor, say, toggleDone, useHabits, weekCount } from '../lib/lostHabits';

// "Lost Habit of the Day" (lib/lostHabits.ts), right under the year riddle:
// something we all used to do and hardly do any more, why it is still worth
// it, and a small challenge. Tick it off when you did it; the week's count
// goes onto a table the other guests see (Marco, 2026-12-19).

interface Row {
  name: string;
  score: number;
  me?: boolean;
}

export const LostHabit: React.FC = () => {
  useHabits();
  const day = dayKey();
  const week = weekKey();
  const h = habitOfDay(day);
  const done = isDone(day);
  const count = weekCount(day);
  const isNew = !everDone();

  const toggle = () => {
    if (!done) {
      playChime();
      celebrate();
    } else {
      playTap();
    }
    toggleDone(day);
  };

  return (
    <section aria-labelledby="rm-habit-title" className={`rm-habit${done ? ' is-done' : ' is-open'}`}>
      <div className="rm-habit-top">
        <span className="rm-habit-kicker">
          {h.hobby ? `🛹 ${tr('Old hobby of the day', 'Hobby von früher')}` : `🕯️ ${tr('Lost habit of the day', 'Vergessene Gewohnheit des Tages')}`} #{habitNumber(day)}
        </span>
        {isNew && <span className="rm-habit-new">{tr('New', 'Neu')}</span>}
        {count > 0 && (
          <span className="rm-habit-count" title={tr('Done this week', 'Diese Woche geschafft')}>
            ✅ {count} {tr('this week', 'diese Woche')}
          </span>
        )}
      </div>
      <h2 id="rm-habit-title" className="rm-habit-title">
        <span aria-hidden="true" className="rm-habit-emoji">{h.emoji}</span> {say(h.title)}
      </h2>
      <dl className="rm-habit-facts">
        <div>
          <dt>📼 {tr('Back then', 'Früher')}</dt>
          <dd>{say(h.then)}</dd>
        </div>
        <div>
          <dt>💡 {tr('Why it’s still good', 'Warum es noch heute gut ist')}</dt>
          <dd>{say(h.why)}</dd>
        </div>
      </dl>
      <p className="rm-habit-try">
        <b>🎯 {tr('Your challenge:', 'Deine Challenge:')}</b> {say(h.try)}
      </p>
      <button type="button" className={`rm-habit-go${done ? ' is-done' : ''}`} onClick={toggle} aria-pressed={done}>
        {done ? <><DrawnCheck /> {tr('Done! Tap to undo', 'Geschafft! Antippen zum Zurücknehmen')}</> : tr('I did it', 'Hab ich gemacht')}
      </button>
      <WeekTable week={week} count={count} />
      <p className="rm-habit-tomorrow">⏰ {tr('Tomorrow the next thing from back then comes back.', 'Morgen kommt das Nächste von früher zurück.')}</p>
    </section>
  );
};

/** This week's table: who did the most lost habits (api/highscores.js, game "habit"). */
const WeekTable: React.FC<{ week: string; count: number }> = ({ week, count }) => {
  const initials = useInitials();
  const [draft, setDraft] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [ready, setReady] = useState(true);
  const needsPost = count > 0 && count > postedFor(week);

  useEffect(() => {
    let gone = false;
    const load = async () => {
      try {
        let data: { scores?: Row[]; week?: Row[]; ready?: boolean };
        if (needsPost && initials.length === INITIALS_LENGTH) {
          const res = await fetch('/api/highscores', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ game: HABIT_GAME, name: initials, score: count, week }),
          });
          data = await res.json();
          if (data.ready !== false) markPosted(week, count);
          data = { scores: data.week ?? [], ready: data.ready };
        } else {
          const res = await fetch(`/api/highscores?game=${HABIT_GAME}&week=${week}`);
          data = await res.json();
        }
        if (!gone) {
          setRows(bestPerName(data.scores ?? []));
          setReady(data.ready !== false);
        }
      } catch {
        if (!gone) setReady(false);
      }
    };
    void load();
    return () => { gone = true; };
  }, [week, count, needsPost, initials]);

  if (!ready) return null;
  return (
    <div className="rm-habit-table">
      <p className="rm-habit-table-title">🏅 {tr('Old-school heroes this week', 'Old-School-Helden dieser Woche')}</p>
      {count > 0 && initials.length !== INITIALS_LENGTH && (
        <form
          className="rm-habit-initials"
          onSubmit={(e) => {
            e.preventDefault();
            if (cleanInitials(draft).length === INITIALS_LENGTH) setInitials(draft);
          }}
        >
          <label htmlFor="rm-habit-ini">{tr('Your initials, so friends see you:', 'Dein Kürzel, damit Freunde dich sehen:')}</label>
          <input id="rm-habit-ini" value={draft} maxLength={3} onChange={(e) => setDraft(cleanInitials(e.target.value))} placeholder="ABC" autoCapitalize="characters" />
          <button type="submit" disabled={cleanInitials(draft).length !== INITIALS_LENGTH}>{tr('Enter', 'Eintragen')}</button>
        </form>
      )}
      {rows && rows.length > 0 ? (
        <ol>
          {rows.map((r, i) => (
            <li key={r.name} className={r.me ? 'is-me' : ''}>
              <span>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}</span>
              <b>{r.name}</b>
              <span>{r.score} ✅</span>
            </li>
          ))}
        </ol>
      ) : (
        rows && <p className="rm-habit-empty">{tr('Nobody yet this week. Be the first!', 'Diese Woche noch niemand. Sei die oder der Erste!')}</p>
      )}
    </div>
  );
};

/** Each tick posts the new week count, so keep only everyone's best line. */
function bestPerName(rows: Row[]): Row[] {
  const seen = new Map<string, Row>();
  for (const r of rows) {
    const had = seen.get(r.name);
    if (!had || r.score > had.score) seen.set(r.name, { ...r, me: r.me || had?.me });
    else if (r.me) had.me = true;
  }
  return [...seen.values()].sort((a, b) => b.score - a.score);
}
