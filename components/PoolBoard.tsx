import React, { useCallback, useEffect, useState } from 'react';
import { vibrate } from '../lib/haptics';
import { getLang, tr } from '../lib/i18n';
import { cleanInitials, INITIALS_LENGTH, setInitials, useInitials } from '../lib/initials';
import { fanfare, NICK_MAX, poolStreak, ROOM_GAMES, roomTable, saveNick, useRoomGames, type Row } from '../lib/roomGames';
import { playTap } from '../lib/uiSounds';
import { Modal } from './Modal';
import { MusicBar } from './MusicBar';
import './poolBoard.css';

// The slate behind the pool table (Marco, 2026-12-30: "Hinter dem Billardfeld
// sollte eine Bestenliste aufgehängt sein. Da sollen wirklich … die
// tatsächlichen Nicknames und Scores eingetragen sein. Für genauere Infos soll
// man das anklicken können"). Only what the server has (api/highscores.js):
// nobody is made up, and an empty slate says so.

export interface PoolTable {
  /** null: not there yet, or not reachable (`failed`). */
  rows: Row[] | null;
  failed: boolean;
  reload: () => void;
}

/** Read whenever one comes in, and after every game. */
export function usePoolTable(wanted: boolean): PoolTable {
  const initials = useInitials();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!wanted) return;
    let gone = false;
    void roomTable('billard', initials).then((r) => {
      if (gone) return;
      // What was read before stays up when the connection is gone.
      if (r) setRows(r);
      setFailed(!r);
    });
    return () => {
      gone = true;
    };
  }, [wanted, initials, n]);
  const reload = useCallback(() => setN((k) => k + 1), []);
  return { rows, failed, reload };
}

const nameOf = (r: Row) => r.nick ?? r.name;

// Written by hand and not too well (Marco, 2026-12-30: "handschriftlich … mit
// Kreide geschrieben und auch gerne ein bisschen schlecht"): every letter sits a
// little askew, always the same way for the same word, so nothing jumps.
const Chalk: React.FC<{ children: string; wild?: number }> = ({ children, wild = 1 }) => {
  let h = 7;
  for (const c of children) h = (h * 31 + c.codePointAt(0)!) >>> 0;
  const next = () => (h = (h * 1664525 + 1013904223) >>> 0) / 2 ** 32 - 0.5;
  return (
    <>
      {Array.from(children, (c, i) => c === ' ' ? ' ' : (
        <s key={i} style={{ transform: `translateY(${(next() * 0.16 * wild).toFixed(3)}em) rotate(${(next() * 13 * wild).toFixed(1)}deg) scale(${(1 + next() * 0.2 * wild).toFixed(2)})`, opacity: +(0.93 + next() * 0.14).toFixed(2) }}>{c}</s>
      ))}
    </>
  );
};

/** On the wall: the first five in chalk. */
export const PoolBoard: React.FC<{ table: PoolTable; style: React.CSSProperties }> = ({ table: { rows, failed }, style }) => (
  <div className="rm-poolboard" style={style} aria-hidden="true">
    {/* Chalk: a wobbly edge, and the slate showing through. */}
    <svg width="0" height="0"><filter id="rm-chalk" x="-2%" y="-2%" width="104%" height="104%">
      <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" seed="4" result="edge" />
      <feDisplacementMap in="SourceGraphic" in2="edge" scale="1.8" result="line" />
      <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="9" />
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 4" result="grain" />
      <feComposite in="line" in2="grain" operator="in" />
    </filter></svg>
    <div>
    <b><Chalk>{tr('Best players', 'Bestenliste')}</Chalk></b>
    <small><Chalk>{tr('wins in a row', 'Siege in Folge')}</Chalk></small>
    <svg className="rm-poolboard-line" viewBox="0 0 100 4" preserveAspectRatio="none"><path d="M1 2.6 C20 0.8 36 3.4 55 1.9 S86 2.9 99 1.1" /></svg>
    {rows?.length ? (
      <ol>
        {rows.slice(0, 5).map((r, i) => (
          <li key={r.p ?? r.name} className={r.me ? 'is-me' : ''}><i><Chalk>{`${i + 1}.`}</Chalk></i><span className={nameOf(r).length > 11 ? 'is-long' : ''}><Chalk>{nameOf(r)}</Chalk></span><em><Chalk>{String(r.score)}</Chalk></em></li>
        ))}
      </ol>
    ) : (
      <p><Chalk>{rows ? tr('Nobody yet. Be the first!', 'Noch niemand. Sei der Erste!') : failed ? tr('No connection', 'Keine Verbindung') : '…'}</Chalk></p>
    )}
    </div>
  </div>
);

const day = (at: number) => new Date(at).toLocaleDateString(getLang() === 'de' ? 'de-DE' : 'en-US', { day: 'numeric', month: 'numeric' });
const details = (r: Row) => {
  if (!r.games) return tr('Games not counted yet', 'Spiele noch nicht gezählt');
  const wins = r.wins ?? 0;
  const rate = Math.round((wins / r.games) * 100);
  return [
    r.games === 1 ? tr('1 game', '1 Spiel') : tr(`${r.games} games`, `${r.games} Spiele`),
    wins === 1 ? tr('1 win', '1 Sieg') : tr(`${wins} wins`, `${wins} Siege`),
    `${rate} %`,
    ...(r.at ? [tr(`last on ${day(r.at)}`, `zuletzt ${day(r.at)}`)] : []),
  ].join(' · ');
};

/** Tapped: everyone, how much they played, and one's own nickname. */
export const PoolBoardSheet: React.FC<{ table: PoolTable; onClose: () => void; onPlay: () => void }> = ({ table: { rows, failed, reload }, onClose, onPlay }) => {
  const { best } = useRoomGames();
  const me = rows?.find((r) => r.me);
  const streak = poolStreak();
  return (
    <Modal onClose={onClose} label={tr('Best pool players', 'Bestenliste Billard')}>
      <div className="rm-poolsheet">
        <h2>🎱 {tr('Best pool players', 'Bestenliste Billard')}</h2>
        <p>{tr('What counts is how many games in a row you win against the landlord.', 'Es zählt, wie viele Spiele du in Folge gegen den Wirt gewinnst.')}</p>
        <MusicBar />
        {rows?.length ? (
          <ol>
            {rows.slice(0, 20).map((r, i) => (
              <li key={r.p ?? r.name} className={r.me ? 'is-me' : ''}>
                <span>{['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`}</span>
                <div><b>{nameOf(r)}{r.me ? tr(' (you)', ' (du)') : ''}</b><small>{details(r)}</small></div>
                <em aria-label={ROOM_GAMES.billard.show(r.score)}>{r.score}<small>{tr('in a row', 'in Folge')}</small></em>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rm-poolsheet-none">
            {rows ? tr('Nobody has beaten the landlord yet. First place is yours to take!', 'Noch hat niemand den Wirt geschlagen. Platz 1 ist frei!') : failed ? tr('The table can’t be reached right now.', 'Die Bestenliste ist gerade nicht erreichbar.') : '…'}
            {failed && !rows && <button type="button" className="rm-poolsheet-soft" onClick={() => { playTap(); reload(); }}>{tr('Try again', 'Nochmal versuchen')}</button>}
          </p>
        )}
        <p className="rm-poolsheet-own">
          {best.billard !== undefined ? <>{tr('Your best:', 'Dein Rekord:')} <b>{ROOM_GAMES.billard.show(best.billard)}</b></> : tr('Win once, and you are on the board.', 'Gewinn einmal, dann stehst du auf der Tafel.')}
          {streak > 0 && <> · 🔥 {tr(`running: ${streak}`, `läuft: ${streak}`)}</>}
        </p>
        <button type="button" className="rm-poolsheet-go" onClick={() => { playTap(); onPlay(); }}>{tr('Play now', 'Jetzt spielen')}</button>
        <Nick now={me?.nick ?? ''} onSaved={reload} />
        <button type="button" className="rm-poolsheet-soft" onClick={onClose}>{tr('Close', 'Schließen')}</button>
        <small>{tr('Games and wins are counted since December 30, 2026.', 'Spiele und Siege werden seit dem 30.12.2026 gezählt.')}</small>
      </div>
    </Modal>
  );
};

/** One's name on the slate. Without initials, which the server's table needs, they are made from it. */
const Nick: React.FC<{ now: string; onSaved: () => void }> = ({ now, onSaved }) => {
  const initials = useInitials();
  const [draft, setDraft] = useState(now);
  const [state, setState] = useState<'' | 'busy' | 'ok' | 'bad'>('');
  useEffect(() => setDraft(now), [now]);
  const clean = draft.trim();
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === 'busy' || clean === now || clean.length === 1) return;
    setState('busy');
    const ok = await saveNick(clean);
    setState(ok ? 'ok' : 'bad');
    if (!ok) return;
    if (!initials && clean) setInitials(cleanInitials(clean).padEnd(INITIALS_LENGTH, 'X'));
    fanfare();
    vibrate([60, 40, 120]);
    onSaved();
  };
  return (
    <form onSubmit={send}>
      <label>
        {tr('Your nickname on the board', 'Dein Nickname auf der Tafel')}
        <input value={draft} maxLength={NICK_MAX} autoComplete="nickname" placeholder={initials || 'Liquidizer'} onChange={(e) => { setDraft(e.target.value); setState(''); }} />
      </label>
      <button type="submit" disabled={state === 'busy' || clean === now || clean.length === 1}>{tr('Write it up', 'Anschreiben')}</button>
      <p role="status">{state === 'ok' ? (clean ? tr('It’s on the board. All invited guests can see it.', 'Steht auf der Tafel. Alle eingeladenen Gäste sehen ihn.') : tr('Wiped off.', 'Weggewischt.')) : state === 'bad' ? tr('That didn’t work. Please try again.', 'Das hat nicht geklappt. Versuch es nochmal.') : tr('Visible to all invited guests. Leave it empty to show only your three letters.', 'Sichtbar für alle eingeladenen Gäste. Leer lassen zeigt nur dein Kürzel.')}</p>
    </form>
  );
};
