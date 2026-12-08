import React, { useEffect, useRef, useState } from 'react';
import { ADVENT_DOORS, AdventDoor, canOpen, daysUntilDoor, DOOR_ORDER, isPreview, readOpened, saveOpened, takeDoorToShow, ADVENT_EVENT, ADVENT_SHOW_EVENT } from '../lib/advent';
import { ADVENT_GIFTS } from '../gaming/lib/advent';
import { gamingHref } from '../lib/gamingLink';
import { t, XMAS_RECIPES } from '../lib/recipes';
import { tr } from '../lib/i18n';
import type { SpotifyHit } from '../lib/spotifyApi';

// The advent calendar in Erkunden (lib/advent.ts): 24 scattered doors, one
// more opens each day from December 1. Behind each: a song for the radio, a
// recipe from Grandma's Christmas bakery, a story from Christmas back then or
// a question for the memory book.

/** The hall's present behind the same door: one calendar for both apps (lib/advent.ts). */
const HallGift: React.FC<{ day: number }> = ({ day }) => {
  const gift = ADVENT_GIFTS[day - 1];
  if (!gift) return null;
  const href = () => {
    const u = new URL(gamingHref());
    u.searchParams.set('adventDoor', String(day));
    return u.toString();
  };
  return (
    <div className="advent-hall">
      <p className="rm-eyebrow">{tr('Also behind this door: a present in the arcade', 'Außerdem hinter diesem Türchen: ein Geschenk in der Spielhalle')}</p>
      <p className="advent-hall-title">
        <span aria-hidden="true">{gift.icon}</span> {gift.title()}
      </p>
      <p className="text-retro-brown leading-relaxed">{gift.text()}</p>
      <a
        className="retro-button rm-btn bg-retro-ink text-white inline-flex"
        href={href()}
        onClick={(e) => {
          e.currentTarget.href = href();
        }}
      >
        {tr('Collect it in the arcade 🕹️', 'In der Spielhalle abholen 🕹️')}
      </a>
    </div>
  );
};

const Surprise: React.FC<{
  door: AdventDoor;
  hall?: React.ReactNode;
  remembered: boolean;
  onRemember: () => void;
  onRecipe: (id: string) => void;
  onPlaySong?: (hit: SpotifyHit) => void;
}> = ({ door, hall, remembered, onRemember, onRecipe, onPlaySong }) => (
  <article className="advent-surprise" aria-live="polite">
    <span aria-hidden="true" className="advent-surprise-icon">{door.icon}</span>
    <div className="space-y-3 min-w-0">
      <p className="rm-eyebrow">{tr(`Door ${door.day}`, `Türchen ${door.day}`)}</p>
      <h3 className="cookbook-card-title">{t(door.title)}</h3>
      <p className="text-retro-brown leading-relaxed">{t(door.text)}</p>
      {door.kind === 'song' && (
        <div className="space-y-1">
          <p className="font-semibold">„{door.song}“ · {door.artist}</p>
          {onPlaySong ? (
            <button
              className="retro-button rm-btn bg-retro-ink text-white"
              onClick={() =>
                onPlaySong({ uri: `spotify:track:${door.track}`, name: door.song, sub: door.artist, image: null, kind: 'track' })
              }
            >
              ▶ {tr('Play it on the radio', 'Im Radio spielen')}
            </button>
          ) : (
            <p className="text-sm text-retro-tan">{tr('Allow the music to hear it on the radio.', 'Erlaube die Musik, dann läuft es im Radio.')}</p>
          )}
        </div>
      )}
      {door.kind === 'recipe' && (
        <button className="retro-button rm-btn bg-retro-ink text-white" onClick={() => onRecipe(door.recipe)}>
          📖 {tr('Open the recipe', 'Rezept aufschlagen')}
          {(() => {
            const r = XMAS_RECIPES.find((x) => x.id === door.recipe);
            return r ? `: ${t(r.title)}` : '';
          })()}
        </button>
      )}
      {door.kind === 'question' && (
        <div className="space-y-2">
          <p className="cookbook-story">{t(door.question)}</p>
          <button className="retro-button rm-btn bg-retro-ink text-white" onClick={onRemember}>
            {remembered ? tr('✓ In your memory book', '✓ Im Erinnerungsbuch') : tr('+ Tell your memory', '+ Deine Erinnerung erzählen')}
          </button>
        </div>
      )}
      {hall}
    </div>
  </article>
);

export const AdventSection: React.FC<{
  focusDecade: string;
  isAnswered: (id: string) => boolean;
  onRemember: (wordId: string, term: string, knowledge: string, decade: string, fallbackQuestion: string) => void;
  onRecipe: (id: string) => void;
  onPlaySong?: (hit: SpotifyHit) => void;
  backButton: React.ReactNode;
}> = ({ focusDecade, isAnswered, onRemember, onRecipe, onPlaySong, backButton }) => {
  const [opened, setOpened] = useState<number[]>(readOpened);
  // A link from the hall's calendar (?adventDoor=7) shows that door right away.
  const [shown, setShown] = useState<number | null>(() => {
    const d = takeDoorToShow();
    return d && canOpen(d) ? d : null;
  });
  useEffect(() => {
    if (shown !== null && !readOpened().includes(shown)) saveOpened([...readOpened(), shown]);
    // Doors opened in the hall (one calendar for both apps) show up open here too.
    const again = () => setOpened(readOpened());
    window.addEventListener(ADVENT_EVENT, again);
    window.addEventListener('focus', again);
    return () => {
      window.removeEventListener(ADVENT_EVENT, again);
      window.removeEventListener('focus', again);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [hint, setHint] = useState<string | null>(null);
  const preview = isPreview();
  const door = ADVENT_DOORS.find((d) => d.day === shown) ?? null;
  const surpriseRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (shown !== null) surpriseRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [shown]);

  const tap = (day: number) => {
    if (!canOpen(day)) {
      const days = daysUntilDoor(day);
      setHint(
        tr(
          `Patience! Door ${day} opens in ${days} day${days === 1 ? '' : 's'}.`,
          `Geduld! Türchen ${day} geht in ${days} Tag${days === 1 ? '' : 'en'} auf.`
        )
      );
      return;
    }
    setHint(null);
    if (!opened.includes(day)) {
      const next = [...opened, day];
      setOpened(next);
      saveOpened(next);
      // Today's door: no 6 PM reminder for this calendar tonight (api/_push.js).
      const now = new Date();
      if (now.getMonth() === 11 && now.getDate() === day) {
        const dd = String(day).padStart(2, '0');
        // One calendar for both apps: the evening reminder knows both are open.
        void import('../lib/push')
          .then((m) => {
            m.adventDoorOpened(`${now.getFullYear()}-12-${dd}`, 'tt');
            m.adventDoorOpened(`${now.getFullYear()}-12-${dd}`, 'gaming');
          })
          .catch(() => {});
      }
    }
    setShown(day);
  };

  // "Next: Open door 8" while the calendar is already on screen: open and show it here.
  const tapRef = useRef(tap);
  tapRef.current = tap;
  useEffect(() => {
    const show = () => {
      const d = takeDoorToShow();
      if (d === null) return;
      tapRef.current(d);
      window.setTimeout(() => surpriseRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    };
    window.addEventListener(ADVENT_SHOW_EVENT, show);
    return () => window.removeEventListener(ADVENT_SHOW_EVENT, show);
  }, []);

  return (
    <div className="space-y-8">
      <header className="space-y-5">
        {backButton}
        <div className="rm-stop-header">
          <p className="rm-eyebrow">{tr('Explore', 'Erkunden')}</p>
          <h2 className="rm-title flex items-center gap-3">
            <span aria-hidden="true">🗓️</span> {tr('Advent calendar', 'Adventskalender')}
          </h2>
          <p className="rm-lead">
            {preview
              ? tr(
                  'A sneak preview: from December 1 one more door opens each day. Today you may peek behind all of them.',
                  'Eine Vorschau: Ab dem 1. Dezember geht jeden Tag ein Türchen mehr auf. Heute darfst du schon hinter alle schauen.'
                )
              : tr(
                  'From December 1 one more door opens each day. Behind each one something special is waiting.',
                  'Ab dem 1. Dezember geht jeden Tag ein Türchen mehr auf. Hinter jedem wartet etwas Besonderes.'
                )}
          </p>
        </div>
      </header>

      {door && (
        <div ref={surpriseRef}>
        <Surprise
          door={door}
          hall={<HallGift day={door.day} />}
          remembered={isAnswered(`advent-${door.day}`)}
          onRemember={() =>
            door.kind === 'question' && onRemember(`advent-${door.day}`, t(door.title), t(door.text), focusDecade, t(door.question))
          }
          onRecipe={onRecipe}
          onPlaySong={onPlaySong}
        />
        </div>
      )}
      {hint && (
        <p role="status" className="advent-hint">
          {hint}
        </p>
      )}

      <div className="advent-calendar">
        {DOOR_ORDER.map((day) => {
          const isOpen = opened.includes(day);
          const ready = canOpen(day);
          const d = ADVENT_DOORS.find((x) => x.day === day)!;
          return (
            <button
              key={day}
              onClick={() => tap(day)}
              aria-label={
                isOpen
                  ? tr(`Door ${day}, open: ${t(d.title)}`, `Türchen ${day}, offen: ${t(d.title)}`)
                  : ready
                  ? tr(`Door ${day}: open it`, `Türchen ${day}: öffnen`)
                  : tr(`Door ${day}, still closed`, `Türchen ${day}, noch zu`)
              }
              className={`advent-door ${isOpen ? 'is-open' : ''} ${ready && !isOpen ? 'is-ready' : ''} ${shown === day ? 'is-shown' : ''} ${
                day === 24 ? 'is-big' : ''
              }`}
            >
              <span className="advent-door-inside" aria-hidden="true">{d.icon}</span>
              <span className="advent-door-front" aria-hidden="true">{day}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
