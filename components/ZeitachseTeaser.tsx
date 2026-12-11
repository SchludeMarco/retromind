import React from 'react';
import { tr } from '../lib/i18n';
import { zeitachseVisited } from '../zeitachse/store';

// The way into the Zeitachse from the Stube (Marco, 2026-12-11: "das ist jetzt
// neu … das versteht man sonst nicht wirklich"). A small card in the
// Zeitachse's own dark look, so it is clear that another world opens; marked
// "New" until it has been opened once. Opens as a layer (App.tsx), so the
// music keeps playing.

export const ZeitachseTeaser: React.FC<{ onOpen: () => void }> = ({ onOpen }) => (
  <button type="button" className="rm-za-teaser" onClick={onOpen}>
    <span className="rm-za-teaser-line" aria-hidden="true">
      <span className="rm-za-teaser-past" />
      <span className="rm-za-teaser-dot" />
      <span className="rm-za-teaser-future" />
    </span>
    <span className="rm-za-teaser-text">
      <span className="rm-za-teaser-kicker">
        {!zeitachseVisited() && <span className="rm-za-teaser-new">{tr('New', 'Neu')}</span>}
        {tr('Time line', 'Zeitachse')}
      </span>
      <strong>{tr('What just happened, what’s coming?', 'Was ist gerade passiert, was kommt?')}</strong>
      <span className="rm-za-teaser-note">
        {tr('And: were the predictions of back then right?', 'Und: Lagen die Vorhersagen von damals richtig?')}
      </span>
    </span>
    <span className="rm-za-teaser-go" aria-hidden="true">›</span>
  </button>
);
