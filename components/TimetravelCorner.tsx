import React from 'react';
import { tr } from '../lib/i18n';
import { timetravelLinkProps, timetravelOpened } from '../lib/timetravelLink';
import './gamingCorner.css';

// The way into Back to the Future (before 2026-12-16: RetroMind Horizon) as a
// small symbol with its title, like the
// Gaming joystick (Marco, 2026-12-14: "ich dachte, es sollte ein Timetravel-
// Button da sein"). Classic and Night shift: at the top left of the page,
// opposite Gaming; Retro Warm: in the top strip next to it; the photo album
// look has its own tab instead. Opens over this page with the time tunnel
// (components/TimetravelPortal.tsx), so the music keeps playing; a dot until
// it has been opened once.

export const TimetravelCorner: React.FC<{ inBar?: boolean }> = ({ inBar = false }) => (
  <a
    {...timetravelLinkProps()}
    className={`rm-gaming-corner rm-tt-corner no-print ${inBar ? 'is-in-bar' : 'is-on-page'}`}
    aria-label={tr('Open Back to the Future', 'Back to the Future öffnen')}
    title={tr('Back to the Future: only forward – what’s coming, guesses, what if', 'Back to the Future: nur nach vorn – was kommt, Vermutungen, was wäre wenn')}
  >
    <img src="/bttf-emblem-metal.webp" alt="" width={256} height={256} decoding="async" />
    <span>Future</span>
    {!timetravelOpened() && <i className="rm-tt-corner-dot" aria-label={tr('new', 'neu')} />}
  </a>
);
