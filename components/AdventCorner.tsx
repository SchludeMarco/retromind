import React, { useEffect, useState } from 'react';
import { tr } from '../lib/i18n';
import { ADVENT_EVENT, doorWaiting, showAdvent } from '../lib/advent';
import { useChristmas } from '../lib/season';
import './adventCorner.css';

// The advent calendar for all of RetroMind (Marco, 2026-12-01: "Der
// Adventskalender sollte doch nicht nur in RetroMind Gaming gelten, sondern
// in RetroMind allgemein"). Until now the Time Travel calendar
// (phases/AdventSection.tsx) was only a tile deep inside Explore, while the
// arcade has its Christmas tree at the top right. Now Time Travel has one
// too, next to the Gaming joystick, from December 1 to January 6 (or as a
// preview with "Christmas look: on"). It glows while today's door is shut;
// a tap opens the calendar straight away.

export const AdventCorner: React.FC<{ inBar?: boolean; onOpen: () => void }> = ({ inBar = false, onOpen }) => {
  const christmas = useChristmas();
  const [waiting, setWaiting] = useState(() => doorWaiting());
  useEffect(() => {
    const update = () => setWaiting(doorWaiting());
    window.addEventListener(ADVENT_EVENT, update);
    window.addEventListener('focus', update);
    const id = window.setInterval(update, 60_000);
    // Hands the reminder setting (default on) to the server once, like the arcade does.
    if (showAdvent()) void import('../lib/push').then((m) => m.adventHello()).catch(() => {});
    return () => {
      window.removeEventListener(ADVENT_EVENT, update);
      window.removeEventListener('focus', update);
      window.clearInterval(id);
    };
  }, []);
  if (!christmas || !showAdvent()) return null;
  const day = new Date().getDate();
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`rm-advent-corner no-print ${inBar ? 'is-in-bar' : 'is-on-page'} ${waiting ? 'is-waiting' : ''}`}
      aria-label={
        waiting
          ? tr(`Advent calendar: door ${day} is waiting`, `Adventskalender: Türchen ${day} wartet`)
          : tr('Open the advent calendar', 'Adventskalender öffnen')
      }
      title={tr('Advent calendar', 'Adventskalender')}
    >
      <span aria-hidden="true" className="rm-advent-tree">🎄</span>
      {waiting && <span aria-hidden="true" className="rm-advent-dot">{day}</span>}
      <span className="rm-advent-label">{tr('Advent', 'Advent')}</span>
    </button>
  );
};
