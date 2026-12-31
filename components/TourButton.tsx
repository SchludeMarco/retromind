import React from 'react';
import { tr } from '../lib/i18n';
import { readTour, TOUR_IDS } from '../lib/quickTour';
import './quickTour.css';

/** Starts the quick tour (components/QuickTour.tsx) or carries on with it:
 *  below the Stube, and smaller above the topics at the start of the app. */
export const TourButton: React.FC<{ onClick: () => void; disabled?: boolean; small?: boolean }> = ({ onClick, disabled, small }) => {
  const at = readTour();
  const going = at > 0 && at < TOUR_IDS.length;
  return (
    <button type="button" className={`rm-tour-open${small ? ' is-small' : ''}`} onClick={onClick} disabled={disabled} aria-haspopup="dialog">
      <span aria-hidden="true">⏩</span>
      <span>
        <b>{going ? tr('Carry on with the quick tour', 'Weiter im Schnelldurchlauf') : small ? tr('No time? Quick tour!', 'Keine Zeit? Schnelldurchlauf!') : tr('No time? Take the quick tour!', 'Keine Zeit? Ab in den Schnelldurchlauf!')}</b>
        <small>
          {going
            ? tr(`Stop ${at + 1} of ${TOUR_IDS.length}`, `Station ${at + 1} von ${TOUR_IDS.length}`)
            : small ? tr('All of RetroMind in about a minute', 'Ganz RetroMind in rund einer Minute')
            : tr('All of RetroMind in about a minute, just tap through', 'Ganz RetroMind in rund einer Minute, einfach durchtippen')}
        </small>
      </span>
    </button>
  );
};
