import React, { useMemo } from 'react';
import { tr } from '../lib/i18n';
import { bandsOf, genreName, genresFor, youthMusic, youthYears, type YouthMusic } from '../lib/youthBands';
import { TwoStepAsk, type AskTexts } from './TwoStepAsk';

// Asked as one leaves the house for the first time (Marco, 2027-01-02): which music one
// liked best in one's youth, first the genres, then the bands of those years.

const TEXTS: AskTexts = {
  title: [tr('What did you like to listen to most in your youth?', 'Was hast du in deiner Jugend am liebsten gehört?'), tr('And which bands?', 'Und welche Bands?')],
  sub: [tr('Pick as many as you like. It will play on your way.', 'Wähl so viele, wie du magst. Das läuft dann auf deinem Weg.'), tr('Songs by these bands from your youth will play on the street.', 'Auf der Straße laufen Songs dieser Bands aus deiner Jugendzeit.')],
  otherGroup: tr('Another genre …', 'Anderes Genre …'),
  otherItem: tr('Another band …', 'Andere Band …'),
  ownIcon: '🎵',
  typeIn: tr('For your genre, just type in the bands.', 'Für dein Genre trag die Bands einfach selbst ein.'),
  next: (n) => tr(`On to the bands (${n})`, `Weiter zu den Bands (${n})`),
  pickGroup: tr('Pick a genre', 'Wähl ein Genre'),
  done: (n) => `🎧 ${tr(`Off we go (${n})`, `Los geht’s (${n})`)}`,
  pickItem: tr('Pick a band', 'Wähl eine Band'),
  back: tr('Genres', 'Genres'),
};

export const MusicAsk: React.FC<{
  birthYear: number | null;
  onTick: () => void;
  onDone: (v: YouthMusic) => void;
  onClose: () => void;
}> = ({ birthYear, onTick, onDone, onClose }) => {
  const groups = useMemo(() => genresFor(birthYear).map((g) => ({ id: g.id, icon: g.icon, name: genreName(g), alias: [g.en, g.de], items: bandsOf(g, birthYear) })), [birthYear]);
  const v = youthMusic();
  return (
    <TwoStepAsk
      draft="music"
      groups={groups}
      years={youthYears(birthYear)}
      before={v && { groups: v.genres, ownGroups: v.ownGenres, items: v.bands }}
      texts={TEXTS}
      onTick={onTick}
      onDone={(p) => onDone({ genres: p.groups, ownGenres: p.ownGroups, bands: p.items })}
      onClose={onClose}
    />
  );
};
