import React from 'react';
import { tr } from '../lib/i18n';
import { timetravelLinkProps, timetravelOpened } from '../lib/timetravelLink';

// The way into Back to the Future from the Stube (since 2026-12-16; before
// that RetroMind Horizon, Marco 2026-12-11: "das … soll man auch sehen"), in
// the app's own neon look, so it is clear that another app opens; marked "New"
// until opened once. A tap opens it over this page with the time jump
// (components/TimetravelPortal.tsx), so the music keeps playing.
// (The photo album look has its own tab "Timetravel" instead, AlbumChrome.tsx.)

export const TimetravelTeaser: React.FC = () => (
  <a {...timetravelLinkProps()} className="rm-za-teaser no-underline">
    <img src="/bttf-emblem-metal.webp" alt="" width={48} height={48} className="rm-za-teaser-icon" />
    <span className="rm-za-teaser-text">
      <span className="rm-za-teaser-kicker">
        {!timetravelOpened() && <span className="rm-za-teaser-new">{tr('New', 'Neu')}</span>}
        Back to the Future
      </span>
      <strong>{tr('Jump into the future: what’s coming?', 'Spring in die Zukunft: was kommt?')}</strong>
      <span className="rm-za-teaser-note">
        {tr('Confirmed dates, bold guesses, what if. Your music keeps playing.', 'Feste Termine, mutige Vermutungen, was wäre wenn. Deine Musik läuft weiter.')}
      </span>
    </span>
    <span className="rm-za-teaser-go" aria-hidden="true">›</span>
  </a>
);
