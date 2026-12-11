import React from 'react';
import { tr } from '../lib/i18n';
import { markTimetravelOpened, timetravelHref, timetravelOpened } from '../lib/timetravelLink';

// The way into RetroMind Timetravel from the Stube (Marco, 2026-12-11: "das
// ist jetzt neu … das versteht man sonst nicht wirklich"). A small card in
// Timetravel's own dark look, so it is clear that another app opens; marked
// "New" until it has been opened once. A new tab, so the music keeps playing.
// (The photo album look has its own tab "Timetravel" instead, AlbumChrome.tsx.)

export const TimetravelTeaser: React.FC = () => (
  <a href={timetravelHref()} target="_blank" rel="noopener" className="rm-za-teaser no-underline" onClick={markTimetravelOpened}>
    <span className="rm-za-teaser-line" aria-hidden="true">
      <span className="rm-za-teaser-past" />
      <span className="rm-za-teaser-dot" />
      <span className="rm-za-teaser-future" />
    </span>
    <span className="rm-za-teaser-text">
      <span className="rm-za-teaser-kicker">
        {!timetravelOpened() && <span className="rm-za-teaser-new">{tr('New', 'Neu')}</span>}
        RetroMind Timetravel
      </span>
      <strong>{tr('What just happened, what’s coming?', 'Was ist gerade passiert, was kommt?')}</strong>
      <span className="rm-za-teaser-note">
        {tr('And: were the predictions of back then right? Opens in a new tab.', 'Und: Lagen die Vorhersagen von damals richtig? Öffnet sich in einem neuen Tab.')}
      </span>
    </span>
    <span className="rm-za-teaser-go" aria-hidden="true">›</span>
  </a>
);
