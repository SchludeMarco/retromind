import React from 'react';
import { tr } from '../lib/i18n';
import { timetravelLinkProps, timetravelOpened } from '../lib/timetravelLink';

// The way into RetroMind Timetravel from the Stube (Marco, 2026-12-11: "das
// ist jetzt neu … das versteht man sonst nicht wirklich"). A small card in
// Timetravel's own dark look, so it is clear that another app opens; marked
// "New" until it has been opened once. It opens over this page with the time
// tunnel (components/TimetravelPortal.tsx), so the music keeps playing.
// (The photo album look has its own tab "Timetravel" instead, AlbumChrome.tsx.)

export const TimetravelTeaser: React.FC = () => (
  <a {...timetravelLinkProps()} className="rm-za-teaser no-underline">
    <img src="/timetravel-icon.webp" alt="" width={48} height={48} className="rm-za-teaser-icon" />
    <span className="rm-za-teaser-text">
      <span className="rm-za-teaser-kicker">
        {!timetravelOpened() && <span className="rm-za-teaser-new">{tr('New', 'Neu')}</span>}
        RetroMind Timetravel
      </span>
      <strong>{tr('What just happened, what’s coming?', 'Was ist gerade passiert, was kommt?')}</strong>
      <span className="rm-za-teaser-note">
        {tr('And: were the predictions of back then right? Your music keeps playing.', 'Und: Lagen die Vorhersagen von damals richtig? Deine Musik läuft weiter.')}
      </span>
    </span>
    <span className="rm-za-teaser-go" aria-hidden="true">›</span>
  </a>
);
