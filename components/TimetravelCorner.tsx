import React from 'react';
import { tr } from '../lib/i18n';
import { timetravelLinkProps, timetravelOpened } from '../lib/timetravelLink';
import './gamingCorner.css';

// The way into RetroMind Timetravel as a small symbol with its title, like the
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
    aria-label={tr('Open RetroMind Timetravel', 'RetroMind Timetravel öffnen')}
    title={tr('RetroMind Timetravel: what just happened, what’s coming', 'RetroMind Timetravel: was gerade passiert ist, was kommt')}
  >
    <img src="/timetravel-icon.webp" alt="" width={96} height={96} decoding="async" />
    <span>Timetravel</span>
    {!timetravelOpened() && <i className="rm-tt-corner-dot" aria-label={tr('new', 'neu')} />}
  </a>
);
