import React, { useEffect, useRef, useState } from 'react';
import { chip } from '../lib/chiptune';
import { tr } from '../../lib/i18n';
import { ADVENT_GIFTS, ADVENT_PRIZES, AdventGift, AdventLog, DOOR_ORDER, doorDay } from '../lib/advent';
import { adventDoorOpened, adventHello, useNotifySettings } from '../../lib/push';
import { ADVENT_DOORS } from '../../lib/advent';
import { zeitreiseHref } from '../lib/cameFrom';
import { isEmbedded } from '../lib/embedded';

// The advent calendar (lib/advent.ts, Marco 2026-11-28): 24 doors on a
// winter night, today's glows, later ones are locked. Behind each door a
// different surprise; door 24 starts the Christmas show.

/** What the Christmas card and the year in review show. */
export interface YearStats {
  initials: string;
  discovered: number;
  trophies: number;
  bestStreak: number;
  bosses: number;
  doors: number;
}

export const AdventCalendar: React.FC<{
  log: AdventLog;
  /** Doors opened in either app (lib/advent.ts): shown open here too, their hall present still to collect. */
  shared: number[];
  /** Open the calendar right at this door (a link from the Zeitreise). */
  startDoor?: number | null;
  upTo: number;
  stats: YearStats;
  jokers: number;
  onOpen: (door: number) => AdventGift | null;
  onReward: (door: number, coins: number) => number;
  onGoHunt: (door: number) => void;
  onClose: () => void;
}> = ({ log, shared, startDoor, upTo, stats, jokers, onOpen, onReward, onGoHunt, onClose }) => {
  const [shown, setShown] = useState<{ door: number; fresh: boolean } | null>(null);
  const isOpen = (door: number) => log.opened.includes(door) || shared.includes(door);
  const opened = new Set([...log.opened, ...shared.filter((d) => d <= upTo)]).size;
  const [locked, setLocked] = useState<number | null>(null);
  const n = useNotifySettings();
  const reminder = n.prefs.on && n.prefs.advent && n.device === 'on';

  useEffect(() => {
    adventHello();
    if (startDoor && startDoor <= upTo) tap(startDoor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (shown) setShown(null);
      else onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [shown, onClose]);

  function tap(door: number) {
    if (log.opened.includes(door)) {
      chip.play('blip');
      return setShown({ door, fresh: false });
    }
    if (door > upTo) {
      chip.play('error');
      setLocked(door);
      window.setTimeout(() => setLocked((d) => (d === door ? null : d)), 1400);
      return;
    }
    const gift = onOpen(door);
    if (!gift) return chip.play('error');
    chip.play(door === 24 ? 'start' : 'achievement');
    // One calendar for both apps: the evening reminder knows the Zeitreise's door is open too.
    if (door === upTo) {
      adventDoorOpened(doorDay(log.year, door));
      adventDoorOpened(doorDay(log.year, door), 'tt');
    }
    setShown({ door, fresh: true });
  }

  const daysLeft = (door: number) => door - upTo;
  const done = (door: number) => (log.done ?? []).includes(door);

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
            : tr(`Today is December ${upTo}: open door ${upTo}! Every door hides a different surprise.`, `Heute ist der ${upTo}. Dezember: Mach Türchen ${upTo} auf! Hinter jedem Türchen steckt eine andere Überraschung.`)}
        </p>

        <div className="advent-grid">
          {DOOR_ORDER.map((door) => {
            const open = isOpen(door) && door <= upTo;
            const ready = !open && door <= upTo;
            const gift = ADVENT_GIFTS[door - 1];
            // Opened in the Zeitreise: the hall's present behind it still waits to be collected.
            const collect = open && !log.opened.includes(door);
            // A game, hunt or quiz that is still waiting to be played.
            const pending = collect || (open && (gift.kind === 'hunt' || gift.kind === 'rain' || gift.kind === 'quiz') && !done(door));
            return (
              <button
                key={door}
                className={`advent-door${door === 24 ? ' big' : ''}${open ? ' open' : ''}${ready ? ' ready' : ''}${door === upTo && !open ? ' today' : ''}${locked === door ? ' locked' : ''}${pending ? ' pending' : ''}`}
                onClick={() => tap(door)}
                aria-label={
                  collect
                    ? tr(`Door ${door}: opened in RetroMind, your present here is waiting`, `Türchen ${door}: in RetroMind geöffnet, dein Geschenk hier wartet`)
                    : open
                    ? tr(`Door ${door}: ${gift.title()}`, `Türchen ${door}: ${gift.title()}`)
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
          <span className="pixel-font advent-count">
            {tr(`OPENED: ${opened} / 24`, `GEÖFFNET: ${opened} / 24`)}
            {jokers > 0 && ` · 🃏 ×${jokers}`}
          </span>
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
          <DoorView
            door={shown.door}
            fresh={shown.fresh}
            done={done(shown.door)}
            stats={stats}
            onReward={(coins) => onReward(shown.door, coins)}
            onGoHunt={() => onGoHunt(shown.door)}
            onClose={() => setShown(null)}
          />
        )}
      </div>
    </div>
  );
};

/** The Zeitreise's surprise behind the same door: one calendar for both apps (lib/advent.ts). */
const ZeitreiseDoor: React.FC<{ door: number }> = ({ door }) => {
  const d = ADVENT_DOORS.find((x) => x.day === door);
  if (!d) return null;
  const t = (x: { en: string; de: string }) => tr(x.en, x.de);
  const extra = d.kind === 'song' ? ` „${d.song}“ · ${d.artist}` : '';
  const href = () => {
    const u = new URL(zeitreiseHref(), window.location.href);
    u.searchParams.set('adventDoor', String(door));
    return u.toString();
  };
  return (
    <div className="advent-zeitreise">
      <p className="pixel-font advent-zeitreise-kicker">{tr('ALSO BEHIND THIS DOOR IN RETROMIND', 'AUSSERDEM HINTER DIESEM TÜRCHEN IN RETROMIND')}</p>
      <p className="advent-zeitreise-title">
        <span aria-hidden="true">{d.icon}</span> {t(d.title)}
        {extra}
      </p>
      <a
        className="px-btn advent-zeitreise-go"
        href={href()}
        // Inside RetroMind's layer the door opens in RetroMind itself.
        target={isEmbedded() ? '_top' : undefined}
        onClick={(e) => {
          e.currentTarget.href = href();
        }}
        data-nav
      >
        {d.kind === 'song' ? tr('▶ LISTEN IN RETROMIND', '▶ IN RETROMIND ANHÖREN') : d.kind === 'recipe' ? tr('🍪 TO THE RECIPE', '🍪 ZUM REZEPT') : tr('➜ OPEN IN RETROMIND', '➜ IN RETROMIND ÖFFNEN')}
      </a>
    </div>
  );
};

/** What's behind one door. */
const DoorView: React.FC<{
  door: number;
  fresh: boolean;
  done: boolean;
  stats: YearStats;
  onReward: (coins: number) => number;
  onGoHunt: () => void;
  onClose: () => void;
}> = ({ door, fresh, done, stats, onReward, onGoHunt, onClose }) => {
  const gift = ADVENT_GIFTS[door - 1];
  const [show, setShow] = useState(gift.kind === 'big' && fresh);
  // A rain played right here keeps showing its result instead of "already caught".
  const [played, setPlayed] = useState(false);
  if (show) return <ChristmasShow initials={stats.initials} onDone={() => setShow(false)} />;
  const prizeHint =
    gift.kind === 'prize' || gift.kind === 'big' ? (
      <p className="dim advent-gift-hint">
        {tr('Yours for good: switch it on and off at the prize counter, designs and music also in the settings.', 'Für immer deins: am Preis-Tresen an- und ausschalten, Designs und Musik auch in den Einstellungen.')}
      </p>
    ) : null;
  return (
    <div className={`advent-gift${door === 24 ? ' big' : ''}`} role="status" onClick={onClose}>
      <div className="advent-gift-card" onClick={(e) => e.stopPropagation()}>
        <p className="pixel-font advent-gift-door">{tr(`DOOR ${door}`, `TÜRCHEN ${door}`)}</p>
        <span className="advent-gift-icon" aria-hidden="true">
          {gift.icon}
        </span>
        <p className="pixel-font advent-gift-title">{gift.title()}</p>
        <p className="advent-gift-label">{gift.text()}</p>
        <ZeitreiseDoor door={door} />

        {gift.kind === 'prize' && prizeHint}
        {gift.kind === 'joker' && <p className="pixel-font advent-gift-coins">+1 JOKER 🃏</p>}
        {gift.kind === 'hunt' &&
          (done ? (
            <p className="pixel-font advent-gift-coins">{tr(`FOUND! +${gift.coins} COINS`, `GEFUNDEN! +${gift.coins} COINS`)}</p>
          ) : (
            <button className="px-btn big" onClick={onGoHunt} data-nav>
              {tr('🔍 GO LOOKING', '🔍 AUF DIE SUCHE')}
            </button>
          ))}
        {gift.kind === 'rain' &&
          (done && !played ? (
            <p className="pixel-font advent-gift-coins">{tr('ALREADY CAUGHT. WELL DONE!', 'SCHON GEFANGEN. GUT GEMACHT!')}</p>
          ) : (
            <Rain
              item={gift.item}
              value={gift.value}
              onEnd={(coins) => {
                setPlayed(true);
                return onReward(coins);
              }}
            />
          ))}
        {gift.kind === 'quiz' && <Quiz gift={gift} done={done} onReward={onReward} />}
        {gift.kind === 'card' && <YearCard stats={stats} mode="card" />}
        {gift.kind === 'big' && (
          <>
            <ul className="advent-big-list">
              <li>🪙 +{gift.coins} COINS</li>
              {gift.prizes.map((p) => (
                <li key={p}>🎁 {ADVENT_PRIZES.find((x) => x.id === p)?.label}</li>
              ))}
              <li>🏆 {tr('TROPHY “MERRY CHRISTMAS!”', 'TROPHÄE „FROHE WEIHNACHTEN!“')}</li>
            </ul>
            {prizeHint}
            <YearCard stats={stats} mode="year" />
            <button className="px-btn" onClick={() => setShow(true)} data-nav>
              {tr('▶ WATCH THE SHOW AGAIN', '▶ SHOW NOCHMAL ANSEHEN')}
            </button>
          </>
        )}
        <button className="px-btn big advent-ok" onClick={onClose} autoFocus={gift.kind !== 'rain' && gift.kind !== 'quiz'} data-nav>
          {fresh ? tr('THANK YOU!', 'DANKE!') : 'OK'}
        </button>
      </div>
    </div>
  );
};

/** 15 seconds of things falling from the sky; each one tapped counts. */
const Rain: React.FC<{ item: string; value: number; onEnd: (coins: number) => number }> = ({ item, value, onEnd }) => {
  const [phase, setPhase] = useState<'ready' | 'run' | 'end'>('ready');
  const [drops, setDrops] = useState<{ id: number; x: number; dur: number }[]>([]);
  const [caught, setCaught] = useState(0);
  const [left, setLeft] = useState(15);
  const [paid, setPaid] = useState(0);
  const idRef = useRef(0);
  const caughtRef = useRef(0);
  useEffect(() => {
    if (phase !== 'run') return;
    const spawn = window.setInterval(() => {
      const id = ++idRef.current;
      setDrops((d) => [...d.slice(-24), { id, x: 4 + Math.random() * 84, dur: 2.2 + Math.random() * 1.6 }]);
    }, value > 1 ? 650 : 420);
    const tick = window.setInterval(() => setLeft((l) => l - 1), 1000);
    const stop = window.setTimeout(() => {
      setPhase('end');
      const coins = Math.min(40, caughtRef.current * value);
      setPaid(onEnd(coins));
      chip.play('powerup');
    }, 15_000);
    return () => {
      window.clearInterval(spawn);
      window.clearInterval(tick);
      window.clearTimeout(stop);
    };
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'ready')
    return (
      <button
        className="px-btn big"
        onClick={() => {
          chip.play('start');
          setPhase('run');
        }}
        autoFocus
        data-nav
      >
        {tr('▶ GO!', '▶ LOS!')}
      </button>
    );
  if (phase === 'end')
    return <p className="pixel-font advent-gift-coins">{tr(`CAUGHT ${caught}: +${paid} COINS`, `${caught} GEFANGEN: +${paid} COINS`)}</p>;
  return (
    <div className="advent-rain" aria-live="polite">
      <p className="pixel-font advent-rain-head">
        {item} {caught} · {left}s
      </p>
      {drops.map((d) => (
        <button
          key={d.id}
          className="advent-drop"
          style={{ left: `${d.x}%`, animationDuration: `${d.dur}s` }}
          onPointerDown={() => {
            caughtRef.current += 1;
            setCaught(caughtRef.current);
            setDrops((all) => all.filter((x) => x.id !== d.id));
            chip.play('coin');
          }}
          onAnimationEnd={() => setDrops((all) => all.filter((x) => x.id !== d.id))}
          aria-label={tr('Catch', 'Fangen')}
          tabIndex={-1}
        >
          {item}
        </button>
      ))}
    </div>
  );
};

const Quiz: React.FC<{ gift: Extract<AdventGift, { kind: 'quiz' }>; done: boolean; onReward: (coins: number) => number }> = ({ gift, done, onReward }) => {
  const [picked, setPicked] = useState<number | null>(null);
  const [paid, setPaid] = useState(0);
  const answered = picked !== null || done;
  return (
    <div className="advent-quiz">
      <p className="advent-quiz-q">{gift.question()}</p>
      <div className="advent-quiz-options">
        {gift.options().map((o, i) => (
          <button
            key={o}
            className={`px-btn${answered && i === gift.answer ? ' right' : ''}${picked === i && i !== gift.answer ? ' wrong' : ''}`}
            disabled={answered}
            onClick={() => {
              setPicked(i);
              const right = i === gift.answer;
              chip.play(right ? 'achievement' : 'error');
              setPaid(onReward(right ? gift.coins : 5));
            }}
            data-nav
          >
            {o}
          </button>
        ))}
      </div>
      {answered && (
        <>
          {picked !== null && (
            <p className="pixel-font advent-gift-coins">
              {picked === gift.answer ? tr(`RIGHT! +${paid} COINS`, `RICHTIG! +${paid} COINS`) : tr(`NOT QUITE. +${paid} COINS FOR TRYING`, `KNAPP DANEBEN. +${paid} COINS FÜRS MITRATEN`)}
            </p>
          )}
          <p className="advent-quiz-fact">💡 {gift.fact()}</p>
        </>
      )}
    </div>
  );
};

/** Door 23's Christmas card, and the year in review of door 24. */
export const YearCard: React.FC<{ stats: YearStats; mode: 'card' | 'year' }> = ({ stats, mode }) => (
  <div className={`advent-card ${mode}`}>
    <div className="advent-card-tree" aria-hidden="true">
      🎄
    </div>
    <p className="pixel-font advent-card-to">{tr(`DEAR ${stats.initials || 'PLAYER 1'},`, `LIEBE:R ${stats.initials || 'PLAYER 1'},`)}</p>
    {mode === 'card' ? (
      <p className="advent-card-text">
        {tr(
          `thank you for every visit to the arcade. ${stats.discovered} games rediscovered, ${stats.trophies} trophies won, the high score tables would be empty without you. Merry Christmas and always enough coins in your pocket!`,
          `danke für jeden Besuch in der Spielhalle. ${stats.discovered} Spiele wiederentdeckt, ${stats.trophies} Trophäen geholt, ohne dich wären die Highscore-Tafeln leer. Frohe Weihnachten und immer genug Coins in der Tasche!`
        )}
      </p>
    ) : (
      <>
        <p className="advent-card-text">{tr('your year in the arcade:', 'dein Jahr in der Spielhalle:')}</p>
        <ul className="advent-card-stats">
          <li>📼 {tr(`${stats.discovered} games rediscovered`, `${stats.discovered} Spiele wiederentdeckt`)}</li>
          <li>🏆 {tr(`${stats.trophies} trophies`, `${stats.trophies} Trophäen`)}</li>
          <li>🔥 {tr(`best streak: ${stats.bestStreak} days`, `beste Serie: ${stats.bestStreak} Tage`)}</li>
          <li>☠ {tr(`${stats.bosses} bosses beaten`, `${stats.bosses} Endgegner besiegt`)}</li>
          <li>🎄 {tr(`${stats.doors} of 24 doors opened`, `${stats.doors} von 24 Türchen geöffnet`)}</li>
        </ul>
      </>
    )}
    <p className="pixel-font advent-card-from">{tr('– YOUR RETROMIND ARCADE', '– DEINE RETROMIND-SPIELHALLE')}</p>
  </div>
);

/** Door 24: lights out, Santa's sleigh across the moon, fireworks, then the present. */
const ChristmasShow: React.FC<{ initials: string; onDone: () => void }> = ({ initials, onDone }) => {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t1 = window.setTimeout(() => setStep(1), 3200);
    const t2 = window.setTimeout(() => {
      setStep(2);
      chip.play('achievement');
    }, 5200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);
  return (
    <div className={`advent-show step-${step}`} role="status" aria-live="polite">
      <div className="advent-show-moon" aria-hidden="true" />
      <div className="advent-show-sleigh" aria-hidden="true">
        🦌🦌🦌🛷
      </div>
      {step >= 1 && (
        <div className="advent-show-fireworks" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} style={{ left: `${10 + ((i * 37) % 80)}%`, top: `${15 + ((i * 23) % 45)}%`, animationDelay: `${i * 0.35}s` }} />
          ))}
        </div>
      )}
      {step >= 2 && (
        <div className="advent-show-text">
          <p className="pixel-font">{tr(`MERRY CHRISTMAS, ${initials || 'PLAYER 1'}!`, `FROHE WEIHNACHTEN, ${initials || 'PLAYER 1'}!`)}</p>
          <button className="px-btn big" onClick={onDone} autoFocus data-nav>
            {tr('🎁 OPEN YOUR PRESENT', '🎁 GESCHENK AUSPACKEN')}
          </button>
        </div>
      )}
      {step < 2 && (
        <button className="advent-show-skip pixel-font" onClick={onDone}>
          {tr('SKIP ►', 'ÜBERSPRINGEN ►')}
        </button>
      )}
    </div>
  );
};

/** The advent calendar's big present (door 24): a pixel Santa hat on the arcade logo. */
export const SantaHat: React.FC<{ className?: string }> = ({ className = 'santa-hat' }) => (
  <svg className={className} viewBox="0 0 12 10" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="9" y="0" width="3" height="3" fill="#fff" />
    <rect x="7" y="1" width="2" height="2" fill="#d42a2a" />
    <rect x="5" y="2" width="4" height="2" fill="#d42a2a" />
    <rect x="3" y="3" width="6" height="3" fill="#d42a2a" />
    <rect x="2" y="5" width="8" height="2" fill="#b91c1c" />
    <rect x="0" y="7" width="12" height="3" fill="#fff" />
  </svg>
);

/** A present an elf dropped in the hall (hunt doors): tap it to collect. */
export const HiddenPresent: React.FC<{ top: number; left: number; onFind: () => void }> = ({ top, left, onFind }) => (
  <button
    className="hidden-present"
    style={{ top: `${top}%`, left: `${left}%` }}
    onClick={onFind}
    aria-label={tr('A hidden present! Tap to open', 'Ein verstecktes Geschenk! Antippen zum Öffnen')}
  >
    🎁
  </button>
);
