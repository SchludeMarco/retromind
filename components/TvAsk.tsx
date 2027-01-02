import React, { useMemo } from 'react';
import { tr } from '../lib/i18n';
import { showsOf, stationsFor, tvYears, youthTv, type YouthTv } from '../lib/youthTv';
import { TwoStepAsk, type AskTexts } from './TwoStepAsk';
import './tvAsk.css';

// Asked as one goes to the TV of the Stube for the first time (Marco, 2027-01-02): which
// stations one watched back then, and which shows on them.

const TEXTS: AskTexts = {
  title: [tr('Which stations were on at your place back then?', 'Welche Sender liefen früher bei dir?'), tr('And what did you watch?', 'Und was hast du geschaut?')],
  sub: [tr('Pick as many as you like.', 'Wähl so viele, wie du magst.'), tr('Your shows will be on this TV from now on.', 'Deine Sendungen laufen ab jetzt auf diesem Fernseher.')],
  otherGroup: tr('Another station …', 'Anderer Sender …'),
  otherItem: tr('Another show …', 'Andere Sendung …'),
  ownIcon: '📺',
  typeIn: tr('For your station, just type in the shows.', 'Für deinen Sender trag die Sendungen einfach selbst ein.'),
  next: (n) => tr(`On to the shows (${n})`, `Weiter zu den Sendungen (${n})`),
  pickGroup: tr('Pick a station', 'Wähl einen Sender'),
  done: (n) => `📺 ${tr(`Switch on (${n})`, `Einschalten (${n})`)}`,
  pickItem: tr('Pick a show', 'Wähl eine Sendung'),
  back: tr('Stations', 'Sender'),
};

export const TvAsk: React.FC<{
  birthYear: number | null;
  onTick: () => void;
  onDone: (v: YouthTv) => void;
  onClose: () => void;
}> = ({ birthYear, onTick, onDone, onClose }) => {
  const groups = useMemo(() => stationsFor(birthYear).map((s) => ({ id: s.id, icon: s.icon, name: s.name, items: showsOf(s, birthYear) })), [birthYear]);
  const v = youthTv();
  return (
    <TwoStepAsk
      draft="tv"
      look="is-tv"
      groups={groups}
      years={tvYears(birthYear)}
      before={v && { groups: v.stations, ownGroups: v.ownStations, items: v.shows }}
      texts={TEXTS}
      onTick={onTick}
      onDone={(p) => onDone({ stations: p.groups, ownStations: p.ownGroups, shows: p.items })}
      onClose={onClose}
    />
  );
};
