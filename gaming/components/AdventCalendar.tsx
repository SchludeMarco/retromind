import React, { useEffect, useState } from 'react';
import { chip } from '../lib/chiptune';
import { tr } from '../../lib/i18n';
import { ADVENT_GIFTS, AdventGift, AdventLog, DOOR_ORDER, doorDay } from '../lib/advent';
import { adventDoorOpened, adventHello, useNotifySettings } from '../../lib/push';

// The advent calendar (lib/advent.ts, Marco 2026-11-28): 24 doors on a
// winter night, today's glows, later ones are locked. Opening one swings it
// open and shows the present; door 24 is the big one.

export const AdventCalendar: React.FC<{
  log: AdventLog;
  upTo: number;
  onOpen: (door: number) => AdventGift | null;
  onClose: () => void;
}> = ({ log, upTo, onOpen, onClose }) => {
  const [shown, setShown] = useState<{ door: number; gift: AdventGift; fresh: boolean } | null>(null);
  const [locked, setLocked] = useState<number | null>(null);
  const n = useNotifySettings();
  const reminder = n.prefs.on && n.prefs.advent && n.device === 'on';

  useEffect(() => {
    adventHello();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (shown) setShown(null);
      else onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [shown, onClose]);

  const tap = (door: number) => {
    if (log.opened.includes(door)) {
      chip.play('blip');
      return setShown({ door, gift: ADVENT_GIFTS[door - 1], fresh: false });
    }
    if (door > upTo) {
      chip.play('error');
      setLocked(door);
      window.setTimeout(() => setLocked((d) => (d === door ? null : d)), 1400);
      return;
    }
    const gift = onOpen(door);
    if (!gift) return chip.play('error');
    chip.play(door === 24 ? 'achievement' : 'coin');
    if (door === upTo) adventDoorOpened(doorDay(log.year, door));
    setShown({ door, gift, fresh: true });
  };

  const daysLeft = (door: number) => door - upTo;

  return (
    <div className="overlay advent-overlay" onClick={onClose}>
      <div className="dialog advent" role="dialog" aria-modal="true" aria-label={tr('Advent calendar', 'Adventskalender')} onClick={(e) => e.stopPropagation()}>
        <button className="px-btn close-x" onClick={onClose} aria-label={tr('Close', 'Schließen')} data-nav>
          ✕
        </button>
        <div className="advent-snow" aria-hidden="true" />
        <h2 className="pixel-font advent-title">{tr('🎄 ADVENT CALENDAR', '🎄 ADVENTSKALENDER')}</h2>
        <p className="advent-sub">
          {upTo >= 24
            ? tr('Merry Christmas! Every door can be opened now, until January 6.', 'Frohe Weihnachten! Bis zum 6. Januar kannst du jedes Türchen öffnen.')
            : tr(`Today is December ${upTo}: open door ${upTo}! Missed doors can be opened later.`, `Heute ist der ${upTo}. Dezember: Mach Türchen ${upTo} auf! Verpasste Türchen kannst du nachholen.`)}
        </p>

        <div className="advent-grid">
          {DOOR_ORDER.map((door) => {
            const open = log.opened.includes(door);
            const ready = !open && door <= upTo;
            const gift = ADVENT_GIFTS[door - 1];
            return (
              <button
                key={door}
                className={`advent-door${door === 24 ? ' big' : ''}${open ? ' open' : ''}${ready ? ' ready' : ''}${door === upTo && !open ? ' today' : ''}${locked === door ? ' locked' : ''}`}
                onClick={() => tap(door)}
                aria-label={
                  open
                    ? tr(`Door ${door}: opened – ${gift.label()}`, `Türchen ${door}: geöffnet – ${gift.label()}`)
                    : ready
                      ? tr(`Door ${door}: open it`, `Türchen ${door}: öffnen`)
                      : tr(`Door ${door}: in ${daysLeft(door)} days`, `Türchen ${door}: in ${daysLeft(door)} Tagen`)
                }
                data-nav
              >
                <span className="advent-inside" aria-hidden="true">
                  {gift.icon}
                </span>
                <span className="advent-leaf" aria-hidden="true">
                  <span className="pixel-font advent-num">{door}</span>
                  {door === 24 && <span className="advent-bow">🎀</span>}
                </span>
                {locked === door && (
                  <span className="advent-wait pixel-font" aria-hidden="true">
                    {tr(`${daysLeft(door)} MORE ${daysLeft(door) === 1 ? 'DAY' : 'DAYS'}`, `NOCH ${daysLeft(door)} ${daysLeft(door) === 1 ? 'TAG' : 'TAGE'}`)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="advent-foot">
          <span className="pixel-font advent-count">{tr(`OPENED: ${log.opened.length} / 24`, `GEÖFFNET: ${log.opened.length} / 24`)}</span>
          {n.device !== null && n.device !== 'unsupported' && (
            <button
              className={`px-btn advent-bell${reminder ? ' on' : ''}`}
              onClick={() => {
                chip.play('select');
                n.setTopic('advent', !reminder);
              }}
              disabled={n.busy || n.device === 'blocked' || n.device === 'install-first'}
              aria-pressed={reminder}
              data-nav
            >
              {reminder ? tr('🔔 6 PM REMINDER: ON', '🔔 ERINNERUNG 18 UHR: AN') : tr('🔕 REMIND ME AT 6 PM', '🔕 UM 18 UHR ERINNERN')}
            </button>
          )}
        </div>
        {n.device === 'install-first' && (
          <p className="dim advent-note">
            {tr('On iPhone and iPad, reminders only work in the app on your home screen (Settings → install).', 'Auf iPhone und iPad gehen Erinnerungen nur in der App auf dem Home-Bildschirm (Einstellungen → installieren).')}
          </p>
        )}

        {shown && (
          <div className={`advent-gift${shown.door === 24 ? ' big' : ''}`} role="status" onClick={() => setShown(null)}>
            <div className="advent-gift-card" onClick={(e) => e.stopPropagation()}>
              <p className="pixel-font advent-gift-door">{tr(`DOOR ${shown.door}`, `TÜRCHEN ${shown.door}`)}</p>
              <span className="advent-gift-icon" aria-hidden="true">
                {shown.gift.icon}
              </span>
              <p className="advent-gift-label">{shown.gift.label()}</p>
              {shown.gift.coins > 0 && <p className="pixel-font advent-gift-coins">+{shown.gift.coins} COINS</p>}
              {shown.gift.prize && (
                <p className="dim advent-gift-hint">
                  {tr('Yours for good: switch it on and off at the prize counter, designs and music also in the settings.', 'Für immer deins: am Preis-Tresen an- und ausschalten, Designs und Musik auch in den Einstellungen.')}
                </p>
              )}
              {shown.door === 24 && shown.fresh && <p className="pixel-font advent-merry blink">{tr('★ MERRY CHRISTMAS! ★', '★ FROHE WEIHNACHTEN! ★')}</p>}
              <button className="px-btn big" onClick={() => setShown(null)} autoFocus data-nav>
                {shown.fresh ? tr('THANK YOU!', 'DANKE!') : 'OK'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/** The advent calendar's big present (door 24): a pixel Santa hat on the arcade logo. */
export const SantaHat: React.FC = () => (
  <svg className="santa-hat" viewBox="0 0 12 10" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="9" y="0" width="3" height="3" fill="#fff" />
    <rect x="7" y="1" width="2" height="2" fill="#d42a2a" />
    <rect x="5" y="2" width="4" height="2" fill="#d42a2a" />
    <rect x="3" y="3" width="6" height="3" fill="#d42a2a" />
    <rect x="2" y="5" width="8" height="2" fill="#b91c1c" />
    <rect x="0" y="7" width="12" height="3" fill="#fff" />
  </svg>
);
