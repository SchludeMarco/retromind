import React, { useCallback, useEffect, useRef, useState } from 'react';
import { tr } from '../lib/i18n';
import { getInitials, useInitials } from '../lib/initials';
import { vibrate } from '../lib/haptics';
import { celebrate, firework } from '../lib/microFx';
import { gas } from '../lib/speedo';
import { playChime, playPop, playStamp, playTone } from '../lib/uiSounds';
import { better, challengeById, dare, dareText, finish, nextToday, openChallenge, recordTable, useChallenges, type Challenge, type ChallengeId, type Result, type Row } from '../lib/challenges';
import { Stars } from './ChallengeSpot';
import { InitialsForm, RecordRows } from './ChallengeRows';
import { GAMES } from './ChallengeGames';
import './challenge.css';

// One challenge from start to finish (lib/challenges.ts): what to do and what
// there is to beat, 3-2-1, the game (components/ChallengeGames.tsx), then the
// stars, the record table, and on to the next one or a dare for a friend.

const COUNT_MS = 650;

export const ChallengePlay: React.FC<{ id: ChallengeId; onClose: () => void }> = ({ id, onClose }) => {
  const c = challengeById(id);
  const [stage, setStage] = useState<'intro' | 'count' | 'play' | 'done'>('intro');
  const [count, setCount] = useState(3);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Before the sheets below hear it: they stay open.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      closeRef.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prev;
      before?.focus?.();
    };
  }, []);

  useEffect(() => {
    if (stage !== 'count') return;
    if (count === 0) return setStage('play');
    playTone(count === 1 ? 880 : 587, 0.16);
    const t = window.setTimeout(() => setCount((n) => n - 1), COUNT_MS);
    return () => window.clearTimeout(t);
  }, [stage, count]);

  const start = () => {
    setCount(3);
    setRun((n) => n + 1);
    setStage('count');
  };
  const done = useCallback((value: number) => {
    const r = finish(c, Math.round(value));
    gas('challenge');
    setResult(r);
    setStage('done');
    ref.current?.scrollTo({ top: 0 });
  }, [c]);

  const Game = GAMES[id];
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={`Challenge: ${c.title}`} tabIndex={-1} className={`rm-ch rm-fixed is-${stage}`} style={{ ['--cc' as string]: c.color }} data-no-reveal>
      <div className="rm-ch-top">
        <span>{c.icon} {c.title}</span>
        <button type="button" onClick={onClose} aria-label={tr('Close', 'Schließen')}>✕</button>
      </div>
      <div className="rm-ch-main">
        {stage === 'intro' && <Intro c={c} onStart={start} />}
        {stage === 'count' && <p key={count} className="rm-ch-count" aria-live="assertive">{count || tr('Go!', 'Los!')}</p>}
        {stage === 'play' && <div className="rm-ch-game" data-quiet data-no-firework><Game key={run} onDone={done} /></div>}
        {stage === 'done' && result && <Done c={c} result={result} onAgain={start} onClose={onClose} />}
      </div>
    </div>
  );
};

/** The friends' records; undefined while loading, null when there is no table. */
function useTable(c: Challenge) {
  const initials = useInitials();
  const [rows, setRows] = useState<Row[] | null | undefined>(undefined);
  useEffect(() => {
    let gone = false;
    void recordTable(c, initials).then((r) => !gone && setRows(r));
    return () => { gone = true; };
  }, [c, initials]);
  return rows;
}

const Intro: React.FC<{ c: Challenge; onStart: () => void }> = ({ c, onStart }) => {
  const { best } = useChallenges();
  const rows = useTable(c);
  const mine = best[c.id];
  // Whom to beat: the friend who dared you, else the next one ahead on the table.
  const ahead = rows?.filter((r) => !r.me && (mine === undefined || better(c, r.score, mine))).pop();
  const target = dare?.id === c.id ? { name: dare.name || tr('Your friend', 'Dein Freund'), score: dare.value } : ahead;
  return (
    <>
      <span className="rm-ch-big" aria-hidden="true">{c.icon}</span>
      <h2>{c.title}</h2>
      <p className="rm-ch-how">{c.how}</p>
      <ul className="rm-ch-goals">
        {c.stars.map((s, i) => <li key={i}><Stars n={i + 1} /> {c.show(s)}</li>)}
      </ul>
      {mine !== undefined && <p className="rm-ch-line">{tr('Your best:', 'Dein Rekord:')} <b>{c.show(mine)}</b></p>}
      {target && <p className="rm-ch-line is-target">⚔️ {tr('To beat:', 'Zu schlagen:')} <b>{target.name}, {c.show(target.score)}</b></p>}
      <button type="button" className="rm-ch-go" onClick={onStart} autoFocus>{tr('Start', 'Start')}</button>
    </>
  );
};

const Done: React.FC<{ c: Challenge; result: Result; onAgain: () => void; onClose: () => void }> = ({ c, result, onAgain, onClose }) => {
  const rows = useTable(c);
  const [copied, setCopied] = useState(false);
  const { value, stars, record, today, before } = result;
  const next = nextToday(c.id);
  const beatDare = dare?.id === c.id ? better(c, value, dare.value) : null;

  useEffect(() => {
    const timers: number[] = [];
    for (let i = 0; i < stars; i++) {
      timers.push(window.setTimeout(() => {
        playPop();
        vibrate(25);
        firework(window.innerWidth * (0.3 + i * 0.2), window.innerHeight * 0.3, 1.2);
      }, 350 + i * 320));
    }
    timers.push(window.setTimeout(() => {
      if (record && before !== undefined) playStamp(0);
      else if (stars) playChime();
      if (stars === 3 || (record && before !== undefined)) celebrate({ x: window.innerWidth / 2, y: window.innerHeight * 0.3 });
    }, 450 + stars * 320));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [stars, record, before]);

  const send = async () => {
    const text = dareText(c, value, getInitials());
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return; // closed again
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    }
  };

  return (
    <>
      <p className="rm-ch-won" role="img" aria-label={tr(`${stars} of 3 stars`, `${stars} von 3 Sternen`)}>
        {[0, 1, 2].map((i) => <i key={i} className={i < stars ? 'is-on' : ''} style={{ ['--i' as string]: i }} aria-hidden="true">★</i>)}
      </p>
      <h2 className="rm-ch-value">{c.show(value)}</h2>
      {record && before !== undefined && <p className="rm-ch-record">{tr('New personal best!', 'Neuer persönlicher Rekord!')}</p>}
      {beatDare !== null && (
        <p className="rm-ch-line is-target">
          ⚔️ {beatDare ? tr('Dare won! You beat', 'Herausforderung gewonnen! Du schlägst') : tr('Not yet. Still to beat:', 'Noch nicht. Zu schlagen:')} <b>{dare!.name} {c.show(dare!.value)}</b>
        </p>
      )}
      {stars < 3 && <p className="rm-ch-line">{tr('For the next star:', 'Für den nächsten Stern:')} <b>{c.show(c.stars[stars])}</b></p>}
      {today && <p className="rm-ch-line">{tr('Today’s stars count for the week. Your best run counts.', 'Die Sterne von heute zählen für die Woche. Dein bester Lauf gilt.')}</p>}
      <div className="rm-ch-buttons">
        {next ? (
          <>
            <button type="button" className="rm-ch-go" onClick={() => openChallenge(next.id)}>{tr('Next:', 'Weiter:')} {next.icon} {next.title}</button>
            <button type="button" className="rm-ch-soft" onClick={onAgain}>{tr('Again', 'Nochmal')}</button>
          </>
        ) : (
          <button type="button" className="rm-ch-go" onClick={onAgain}>{tr('Again', 'Nochmal')}</button>
        )}
        {(c.low || value > 0) && <button type="button" className="rm-ch-soft" onClick={send}>{copied ? tr('Copied, now paste it', 'Kopiert, jetzt einfügen') : tr('Dare a friend', 'Freund herausfordern')}</button>}
        <button type="button" className="rm-ch-soft is-back" onClick={onClose}>{tr('Back', 'Zurück')}</button>
      </div>
      {rows && (
        <div className="rm-ch-week">
          <h3>{tr('Records', 'Bestenliste')}</h3>
          <InitialsForm />
          <RecordRows rows={rows.slice(0, 5)} show={c.show} />
        </div>
      )}
    </>
  );
};
