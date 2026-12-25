import React, { useEffect, useState } from 'react';
import { tr } from '../lib/i18n';
import { checkShown, gamerType, GENRE, shelfOf, useGameYouth } from '../lib/gameYouth';
import { CoverPick, LittleQuestion, useRound } from './GameRound';

// The first thing after the landing, once a day (Marco, 2026-12-25: "auch
// abgefragt, zum Beispiel beim Programmstart"): one round about the games of
// one's youth, one question about them, then on to the lightning mission or
// to the shelf. In the frame of the mission (blitzMission.css).

export const GameCheck: React.FC<{ birthYear: number | null; onShelf: () => void; onNext: () => void; onClose: () => void }> = ({ birthYear, onShelf, onNext, onClose }) => {
  const s = useGameYouth();
  const { round, n, next } = useRound(birthYear);
  const [end, setEnd] = useState(false);
  useEffect(() => {
    checkShown();
    document.documentElement.classList.add('rm-mission-on');
    return () => document.documentElement.classList.remove('rm-mission-on');
  }, []);
  const shelf = shelfOf(birthYear, s);
  const type = gamerType(shelf);

  return (
    <div className="rm-mission rm-gy-check" role="group" aria-label={tr('Your gaming youth', 'Deine Gaming-Jugend')}>
      <div className="rm-mission-head">
        <span className="rm-mission-kicker">🎮 {tr('Your gaming youth', 'Deine Gaming-Jugend')}</span>
        <button type="button" className="rm-mission-x" onClick={onClose} aria-label={tr('Close', 'Schließen')}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
      </div>
      {!end && round.games.length > 0 && (
        <CoverPick
          key={n}
          games={round.games}
          first={round.first}
          onDone={(tapped) => (tapped.length ? next(tapped) : setEnd(true))}
        />
      )}
      {!end && round.q && <LittleQuestion key={n} q={round.q} onDone={() => setEnd(true)} />}
      {(end || (!round.q && !round.games.length)) && (
        <div className="rm-mission-card is-end" role="status">
          <h2>{type ? GENRE[type].type : shelf.length ? tr('Nice taste!', 'Guter Geschmack!') : tr('More tomorrow!', 'Morgen mehr!')}</h2>
          <p>{shelf.length === 1 ? tr('1 game on your shelf', '1 Spiel in deinem Regal') : tr(`${shelf.length} games on your shelf`, `${shelf.length} Spiele in deinem Regal`)}</p>
          <button type="button" className="rm-mission-next" onClick={onShelf}>
            <small>{tr('Videos, series, your years', 'Videos, Reihen, deine Jahre')}</small>
            <strong><span aria-hidden="true">🎮</span> {tr('To my games', 'Zu meinen Games')}</strong>
          </button>
          <button type="button" className="rm-mission-future rm-gy-mission" onClick={onNext}>⚡ {tr('Lightning mission', 'Blitz-Mission')}</button>
          <button type="button" className="rm-mission-room" onClick={onClose}>{tr('Look around the room', 'Im Zimmer umsehen')}</button>
        </div>
      )}
    </div>
  );
};
