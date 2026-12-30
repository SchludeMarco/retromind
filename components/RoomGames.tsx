import React, { Suspense, useEffect, useRef, useState } from 'react';
import { vibrate } from '../lib/haptics';
import { tr } from '../lib/i18n';
import { INITIALS_LENGTH, cleanInitials, setInitials, useInitials } from '../lib/initials';
import { lazyLoad } from '../lib/lazyLoad';
import { celebrate } from '../lib/microFx';
import { countPool, fanfare, keepResult, kickerStreak, poolStreak, ROOM_GAMES, roomTable, setKickerStreak, setPoolStreak, useRoomGames, type RoomGameId, type Row } from '../lib/roomGames';
import { playPop } from '../lib/uiSounds';
import type { KickerMode } from './roomgames/Kicker';
import { MusicBar, musicPanelOpen } from './MusicBar';
import './roomGames.css';

// Pinball, table football, darts and pool of the hobby room (components/HobbyRoom.tsx),
// played over everything: how it goes, the game, then the result and the
// friends' table (lib/roomGames.ts).

const Flipper = lazyLoad(() => import('./roomgames/Flipper').then((m) => m.Flipper));
const Kicker = lazyLoad(() => import('./roomgames/Kicker').then((m) => m.Kicker));
const Billard = lazyLoad(() => import('./roomgames/Billard').then((m) => m.Billard));
const Darts = lazyLoad(() => import('./roomgames/Darts').then((m) => m.Darts));

export const GamePlay: React.FC<{ id: RoomGameId; onClose: () => void }> = ({ id, onClose }) => {
  const game = ROOM_GAMES[id];
  const { best } = useRoomGames();
  const [stage, setStage] = useState<'intro' | 'play' | 'done'>('intro');
  const [run, setRun] = useState(0);
  const [mode, setMode] = useState<KickerMode>('house');
  const [end, setEnd] = useState<{ title: string; line?: string; record: boolean; won: boolean } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || musicPanelOpen()) return;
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

  const start = (m: KickerMode = mode) => {
    playPop();
    setMode(m);
    setEnd(null);
    setRun((n) => n + 1);
    setStage('play');
  };
  const finish = (title: string, value: number | null, won = true, line?: string) => {
    const record = value !== null && keepResult(id, value);
    setEnd({ title, record, won, line });
    setStage('done');
    if (won) {
      fanfare();
      celebrate({ x: window.innerWidth / 2, y: window.innerHeight * 0.3 });
    }
    vibrate(won ? [30, 40, 60] : 60);
  };
  // Table football and pool: against the house a run of wins counts.
  const row = id === 'billard' ? { get: poolStreak, set: setPoolStreak } : { get: kickerStreak, set: setKickerStreak };
  const twoSided = id === 'kicker' || id === 'billard';
  const played = (won: boolean, line?: string) => {
    if (mode === 'two' && id === 'billard') return finish(won ? tr('Player 1 wins!', 'Spieler 1 gewinnt!') : tr('Player 2 wins!', 'Spieler 2 gewinnt!'), null, true, line);
    if (mode === 'two') return finish(won ? tr('Red wins!', 'Rot gewinnt!') : tr('Blue wins!', 'Blau gewinnt!'), null);
    if (id === 'billard') countPool(won);
    const streak = won ? row.get() + 1 : 0;
    const lost = row.get();
    row.set(streak);
    if (won) finish(tr('Won!', 'Gewonnen!'), streak, true, game.show(streak));
    else finish(tr('Lost', 'Verloren'), null, false, line ?? (lost ? tr(`Your run ends after ${lost}.`, `Deine Serie endet nach ${lost}.`) : tr('Revenge?', 'Revanche?')));
  };

  const streak = twoSided && row.get();
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={game.title} tabIndex={-1} className={`rm-rg rm-fixed is-${stage}`} style={{ ['--gc' as string]: game.color }} data-no-reveal>
      <div className="rm-rg-top">
        <span>{game.icon} {game.title}</span>
        <button type="button" onClick={onClose} aria-label={tr('Close', 'Schließen')}>✕</button>
      </div>
      {/* At the top, away from the fingers that play. */}
      <MusicBar className="rm-rg-music" />
      {stage === 'play' && (
        <div className="rm-rg-play" data-quiet data-no-firework>
          <Suspense fallback={<p className="rm-rg-line">…</p>}>
            {id === 'flipper' && <Flipper key={run} onDone={(n) => finish(game.show(n), n)} />}
            {id === 'kicker' && <Kicker key={run} mode={mode} onDone={played} />}
            {id === 'billard' && <Billard key={run} mode={mode} onDone={played} />}
            {id === 'dart' && <Darts key={run} onDone={(n) => finish(tr(`Out in ${n} darts!`, `Aus mit ${n} Pfeilen!`), n)} />}
          </Suspense>
        </div>
      )}
      {stage !== 'play' && (
        <div className="rm-rg-card">
          {stage === 'intro' ? (
            <>
              <span className="rm-rg-big" aria-hidden="true">{game.icon}</span>
              <h2>{game.title}</h2>
              <p className="rm-rg-how">{game.how}</p>
            </>
          ) : (
            <>
              <h2 className={`rm-rg-end${end?.won ? '' : ' is-lost'}`}>{end?.title}</h2>
              {end?.line && <p className="rm-rg-line">{end.line}</p>}
              {end?.record && <p className="rm-rg-record">★ {tr('New personal best!', 'Neuer persönlicher Rekord!')} ★</p>}
            </>
          )}
          {best[id] !== undefined && !end?.record && <p className="rm-rg-line">{tr('Your best:', 'Dein Rekord:')} <b>{game.show(best[id]!)}</b></p>}
          {stage === 'intro' && !!streak && <p className="rm-rg-line">🔥 {game.show(streak)}</p>}
          <button type="button" className="rm-rg-go" onClick={() => start(stage === 'intro' ? 'house' : mode)}>
            {stage === 'done' ? tr('Again', 'Nochmal') : twoSided ? tr('Against the house', 'Gegen den Computer') : tr('Start', 'Los geht’s')}
          </button>
          {twoSided && stage === 'intro' && <button type="button" className="rm-rg-soft" onClick={() => start('two')}>{tr('Two players on one phone', 'Zu zweit an einem Handy')}</button>}
          <button type="button" className="rm-rg-soft" onClick={onClose}>{tr('Back to the room', 'Zurück ins Zimmer')}</button>
          <Friends key={`${stage}-${run}`} id={id} />
        </div>
      )}
    </div>
  );
};

/** The friends' table; asks once for the three letters. */
const Friends: React.FC<{ id: RoomGameId }> = ({ id }) => {
  const initials = useInitials();
  const { best } = useRoomGames();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [draft, setDraft] = useState('');
  useEffect(() => {
    let gone = false;
    void roomTable(id, initials).then((r) => !gone && setRows(r));
    return () => {
      gone = true;
    };
  }, [id, initials]);
  if (!rows) return null;
  const ok = cleanInitials(draft).length === INITIALS_LENGTH;
  if (!rows.length && (initials || best[id] === undefined)) return null;
  return (
    <div className="rm-rg-friends">
      <h3>{tr('Best of all friends', 'Bestenliste')}</h3>
      {!initials && best[id] !== undefined && (
        <form onSubmit={(e) => { e.preventDefault(); if (ok) setInitials(draft); }}>
          <label>
            {tr('Your three letters:', 'Dein Kürzel:')}
            <input value={draft} maxLength={3} placeholder="ABC" autoCapitalize="characters" autoComplete="off" onChange={(e) => setDraft(cleanInitials(e.target.value))} />
          </label>
          <button type="submit" disabled={!ok}>{tr('Enter', 'Eintragen')}</button>
        </form>
      )}
      <ol>
        {rows.slice(0, 5).map((r, i) => (
          <li key={r.p ?? r.name} className={r.me ? 'is-me' : ''}><span>{['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`}</span><b>{r.nick ?? r.name}</b><span>{ROOM_GAMES[id].show(r.score)}</span></li>
        ))}
      </ol>
    </div>
  );
};
