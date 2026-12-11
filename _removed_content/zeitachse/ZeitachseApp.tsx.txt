import React, { useEffect, useMemo, useRef, useState } from 'react';
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import './zeitachse.css';
import { LOCALE, tr } from '../lib/i18n';
import { predictions, verdictLabel, type Verdict } from './data';
import {
  daysUntil,
  downloadEventReminder,
  inYears,
  isoDay,
  useCapsules,
  useFeed,
  useGuesses,
  useHintSeen,
  useIntro,
  useSeen,
  type Capsule,
  type FeedEntry,
  type Stage,
} from './store';

// RetroMind Zeitachse (Marco, 2026-12-11): "mit einem Auge immer sehen kann,
// hey, was könnte kommen, was ist gekommen vor kurzem". Back, now, forward on
// one line: the past is solid amber, the future dashed cyan, because it is
// still open. Design from Google Stitch (dark, retro-futuristic, calm).
//
// A red thread through it (Marco, same day: "damit man einfach weiß, hey, ich
// muss das und das und ich kann das und das bzw. das ist jetzt neu"): a short
// introduction on the first visit (again behind "?"), a "How it works" box in
// every area, "New" marks on news not seen before, a next step on the start
// screen, and a note after every button that does something.
//
// Inside the Zeitreise it opens as a layer (App.tsx, `embedded`), so the music
// keeps playing; /zeitachse on its own shows the same thing as a page.

type Tab = 'damals' | 'jetzt' | 'zukunft' | 'kapsel';
const TABS: Tab[] = ['damals', 'jetzt', 'zukunft', 'kapsel'];
const PAST_START = 1985;
const FUTURE_END = 2050;

type Feed = ReturnType<typeof useFeed>;
type Caps = ReturnType<typeof useCapsules>;
type Guesses = ReturnType<typeof useGuesses>;
type Toast = { text: string; action?: { label: string; run: () => void } };

const readHash = (): Tab => {
  const h = window.location.hash.slice(1) as Tab;
  return TABS.includes(h) ? h : 'jetzt';
};

const fmtDay = (day: string) =>
  new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))).toLocaleDateString(LOCALE, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

function ago(day: string): string {
  const d = -daysUntil(day);
  if (d <= 0) return tr('today', 'heute');
  if (d === 1) return tr('1 d ago', 'vor 1 T');
  if (d < 14) return tr(`${d} d ago`, `vor ${d} T`);
  return tr(`${Math.round(d / 7)} wk ago`, `vor ${Math.round(d / 7)} W`);
}

function remaining(day: string): string {
  const d = daysUntil(day);
  if (d <= 0) return tr('open', 'offen');
  if (d < 60) return tr(`${d} d left`, `noch ${d} T`);
  if (d < 730) return tr(`${Math.round(d / 30.4)} mo left`, `noch ${Math.round(d / 30.4)} M`);
  return tr(`${Math.round(d / 365.25)} yr left`, `noch ${Math.round(d / 365.25)} J`);
}

const STAGES: { id: Stage; label: () => string; short: () => string; info: () => string; level: number }[] = [
  {
    id: 'fixed',
    label: () => tr('Confirmed', 'Steht fest'),
    short: () => tr('confirmed dates', 'bestätigte Termine'),
    info: () => tr('Officially confirmed dates: launches, releases, events.', 'Offiziell bestätigte Termine: Starts, Releases, Ereignisse.'),
    level: 3,
  },
  {
    id: 'trend',
    label: () => tr('Emerging', 'Zeichnet sich ab'),
    short: () => tr('trends', 'Trends'),
    info: () => tr('Trends that are clearly growing. No date yet, but a clear direction.', 'Trends, die gerade wachsen. Noch kein Termin, aber eine klare Richtung.'),
    level: 2,
  },
  {
    id: 'whatif',
    label: () => tr('What if', 'Was wäre wenn'),
    short: () => tr('thought experiments', 'Gedankenspiele'),
    info: () => tr('Thought experiments by the AI. Clearly marked, no promise.', 'Gedankenspiele der KI. Klar markiert, kein Versprechen.'),
    level: 1,
  },
];

/* ---------- icons (outline, 24px grid) ---------- */
const Icon: React.FC<{ d: React.ReactNode; size?: number }> = ({ d, size = 22 }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);
const icons = {
  damals: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /><path d="M12 8v4l3 2" /></>,
  jetzt: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  zukunft: <><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
  kapsel: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  bell: <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" /></>,
  box: <><rect x="3" y="4" width="18" height="5" rx="1" /><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" /><path d="M10 13h4" /></>,
  trophy: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></>,
  check: <><path d="M4 12l5 5L20 6" /></>,
  back: <><path d="M15 18l-6-6 6-6" /></>,
  reload: <><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7" /><path d="M12 17h.01" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 8h.01" /></>,
  arrow: <><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></>,
  close: <><path d="M6 6l12 12M18 6L6 18" /></>,
};

/* ---------- small parts ---------- */
const Dots: React.FC<{ level: number; stage: Stage }> = ({ level, stage }) => (
  <span className="za-dots" role="img" aria-label={tr(`Certainty ${level} of 3`, `Sicherheit ${level} von 3`)}>
    {[1, 2, 3].map((i) => (
      <span key={i} className={`za-dot ${i <= level ? `is-on is-${stage}` : ''}`} />
    ))}
  </span>
);

const NewMark: React.FC = () => <span className="za-new">{tr('New', 'Neu')}</span>;

const Header: React.FC<{
  title: string;
  chip?: string;
  chipTone?: 'past' | 'future';
  onBack?: () => void;
  onHelp: () => void;
}> = ({ title, chip, chipTone, onBack, onHelp }) => (
  <header className="za-header">
    <div className="za-header-main">
      {onBack ? (
        <button type="button" className="za-back" onClick={onBack}>
          <Icon d={icons.back} size={14} />
          {tr('Back to RetroMind', 'Zurück zu RetroMind')}
        </button>
      ) : (
        <a className="za-back" href="/">
          <Icon d={icons.back} size={14} />
          {tr('Back to RetroMind', 'Zurück zu RetroMind')}
        </a>
      )}
      <h1>{title}</h1>
    </div>
    <div className="za-header-side">
      {chip && <span className={`za-chip ${chipTone ? `is-${chipTone}` : ''}`}>{chip}</span>}
      <button type="button" className="za-icon-btn" onClick={onHelp} aria-label={tr('How the time line works', 'So funktioniert die Zeitachse')}>
        <Icon d={icons.help} size={20} />
      </button>
    </div>
  </header>
);

/** "How it works" for one area: open on the first visit, folded afterwards. */
const Hint: React.FC<{ area: Tab; children: React.ReactNode }> = ({ area, children }) => {
  const first = useHintSeen(area);
  return (
    <details className="za-hint" open={first}>
      <summary>
        <Icon d={icons.info} size={16} />
        {tr('How it works here', 'So geht’s hier')}
      </summary>
      <div className="za-hint-body">{children}</div>
    </details>
  );
};

const Loading: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="za-stack" aria-busy="true">
    <p className="za-muted za-small">{tr('The AI is looking up the latest news (a few seconds) …', 'Die KI sucht die neuesten Meldungen (ein paar Sekunden) …')}</p>
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="za-card za-skeleton" />
    ))}
  </div>
);

const FeedError: React.FC<{ feed: Feed; go: (t: Tab) => void }> = ({ feed, go }) => (
  <div className="za-card za-error">
    <p>{feed.error}</p>
    <p className="za-muted za-small">
      {tr('“Back then” and the time capsule work without the AI.', '„Damals dachte man…“ und die Zeitkapsel gehen auch ohne KI.')}
    </p>
    <div className="za-actions">
      {feed.errorKind !== 'young' && (
        <button type="button" className="za-btn" onClick={feed.reload}>
          <Icon d={icons.reload} size={16} />
          {tr('Try again', 'Nochmal versuchen')}
        </button>
      )}
      <button type="button" className="za-btn" onClick={() => go('damals')}>
        {tr('To “Back then”', 'Zu „Damals“')}
      </button>
    </div>
  </div>
);

/* ---------- introduction ---------- */
const Intro: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const steps = [
    {
      icon: icons.jetzt,
      tone: 'future',
      title: tr('Now: your place on the line', 'Jetzt: dein Platz auf der Linie'),
      text: tr(
        'Left lies the past (solid, amber), right the future (dashed, cyan, because it is still open). Below: what just happened, and your next step.',
        'Links liegt die Vergangenheit (durchgezogen, Bernstein), rechts die Zukunft (gestrichelt, türkis, weil sie noch offen ist). Darunter: was gerade passiert ist und dein nächster Schritt.'
      ),
    },
    {
      icon: icons.zukunft,
      tone: 'future',
      title: tr('Future: what’s coming', 'Zukunft: was kommt'),
      text: tr(
        'Sorted by how certain it is: confirmed ●●●, emerging ●●○, what if ●○○. Get a calendar reminder or put a prediction in your capsule.',
        'Sortiert danach, wie sicher es ist: steht fest ●●●, zeichnet sich ab ●●○, was wäre wenn ●○○. Hol dir eine Kalender-Erinnerung oder leg eine Vorhersage in deine Kapsel.'
      ),
    },
    {
      icon: icons.damals,
      tone: 'past',
      title: tr('Back then: were they right?', 'Damals: lag man richtig?'),
      text: tr('Old predictions about the future. Guess what became of them, then see how it really is today.', 'Alte Vorhersagen über die Zukunft. Rate, was daraus wurde, dann siehst du, wie es heute wirklich ist.'),
    },
    {
      icon: icons.kapsel,
      tone: 'future',
      title: tr('Time capsule: your own predictions', 'Zeitkapsel: deine eigenen Prognosen'),
      text: tr(
        'Write down what you expect and seal it for 1, 5 or 10 years. It stays hidden until then. Right guesses earn fortune-teller points.',
        'Schreib auf, was du erwartest, und verschließ es für 1, 5 oder 10 Jahre. Bis dahin bleibt es verborgen. Richtige Tipps bringen Hellseher-Punkte.'
      ),
    },
  ];
  return (
    <div className="za-sheet-back" role="dialog" aria-modal="true" aria-labelledby="za-intro-title">
      <div className="za-sheet">
        <div className="za-sheet-head">
          <span className="za-mono is-future">{tr('NEW IN RETROMIND', 'NEU IN RETROMIND')}</span>
          <h2 id="za-intro-title">{tr('The time line: back, now, forward', 'Die Zeitachse: zurück, jetzt, nach vorn')}</h2>
        </div>
        <ol className="za-steps">
          {steps.map((s, i) => (
            <li key={i}>
              <span className={`za-step-icon is-${s.tone}`}>
                <Icon d={s.icon} size={20} />
              </span>
              <span>
                <strong>{s.title}</strong>
                <span className="za-muted za-small">{s.text}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="za-muted za-small">
          {tr('You find this again behind the ? at the top. The bar at the bottom switches between the four areas.', 'Das findest du jederzeit wieder hinter dem ? oben. Die Leiste unten wechselt zwischen den vier Bereichen.')}
        </p>
        <button type="button" className="za-primary" onClick={onDone}>
          {tr('Let’s go', 'Los geht’s')}
        </button>
      </div>
    </div>
  );
};

/* ---------- screens ---------- */
interface ScreenProps {
  go: (t: Tab) => void;
  onBack?: () => void;
  onHelp: () => void;
}

const NextStepCard: React.FC<{ go: (t: Tab) => void; feed: Feed; caps: Caps; guesses: Guesses; unseenFuture: number }> = ({ go, feed, caps, guesses, unseenFuture }) => {
  const today = isoDay();
  const list = predictions();
  const guessed = list.filter((p) => guesses.guesses[p.id]).length;
  const right = list.filter((p) => guesses.guesses[p.id] === p.verdict).length;
  const opened = caps.capsules.filter((c) => c.opensAt <= today && !c.result).length;
  const sealed = caps.capsules.filter((c) => c.opensAt > today).length;
  const points = right + caps.capsules.filter((c) => c.result === 'hit').length;

  let step: { text: string; label: string; to: Tab } | null = null;
  if (opened) step = { text: tr('A time capsule has opened. Did you call it?', 'Eine Zeitkapsel ist aufgegangen. Lagst du richtig?'), label: tr('Open capsule', 'Kapsel öffnen'), to: 'kapsel' };
  else if (unseenFuture && feed.feed) step = {
      text: unseenFuture === 1 ? tr('1 new entry under “What’s coming”.', '1 neuer Eintrag bei „Was kommt“.') : tr(`${unseenFuture} new entries under “What’s coming”.`, `${unseenFuture} neue Einträge bei „Was kommt“.`),
      label: tr('Take a look', 'Ansehen'),
      to: 'zukunft',
    };
  else if (guessed < list.length)
    step = {
      text:
        list.length - guessed === 1
          ? tr('1 old prediction is waiting for your guess.', '1 alte Vorhersage wartet auf deinen Tipp.')
          : tr(`${list.length - guessed} old predictions are waiting for your guess.`, `${list.length - guessed} alte Vorhersagen warten auf deinen Tipp.`),
      label: tr('Start guessing', 'Jetzt raten'),
      to: 'damals',
    };
  else if (!sealed) step = { text: tr('Put your first own prediction in the time capsule.', 'Leg deine erste eigene Prognose in die Zeitkapsel.'), label: tr('Write one', 'Prognose schreiben'), to: 'kapsel' };

  return (
    <section className="za-card za-next" aria-label={tr('Your next step', 'Dein nächster Schritt')}>
      <span className="za-mono is-future">{tr('YOUR NEXT STEP', 'DEIN NÄCHSTER SCHRITT')}</span>
      {step ? (
        <button type="button" className="za-next-btn" onClick={() => go(step!.to)}>
          <span>{step.text}</span>
          <span className="za-next-go">
            {step.label}
            <Icon d={icons.arrow} size={16} />
          </span>
        </button>
      ) : (
        <p>{tr('All done for now. New news come every day, so look in again tomorrow.', 'Für jetzt ist alles erledigt. Neue Meldungen gibt es jeden Tag, schau morgen wieder rein.')}</p>
      )}
      <div className="za-progress za-mono">
        <span>{tr(`Guesses ${guessed}/${list.length}`, `Tipps ${guessed}/${list.length}`)}</span>
        <span>{tr(`Capsules ${caps.capsules.length}`, `Kapseln ${caps.capsules.length}`)}</span>
        <span className="is-past">{tr(`Points ${points}`, `Punkte ${points}`)}</span>
      </div>
    </section>
  );
};

const JetztScreen: React.FC<ScreenProps & { feed: Feed; caps: Caps; guesses: Guesses; seen: ReturnType<typeof useSeen>; unseenFuture: number }> = ({
  go,
  onBack,
  onHelp,
  feed: f,
  caps,
  guesses,
  seen,
  unseenFuture,
}) => {
  const year = new Date().getFullYear();
  const pos = ((year - PAST_START) / (FUTURE_END - PAST_START)) * 100;
  const [seenAtOpen] = useState(() => new Set(seen.seen));
  const recent = f.feed?.recent.slice(0, 3) ?? [];
  const counts = STAGES.map((s) => ({ ...s, n: f.feed?.upcoming.filter((u) => u.stage === s.id).length ?? 0 }));
  const teaser = predictions().find((p) => !guesses.guesses[p.id]);
  const { markSeen } = seen;

  // What was on screen counts as seen once the person leaves this area.
  const shownRef = useRef<string[]>([]);
  shownRef.current = recent.map((r) => r.title);
  useEffect(() => () => markSeen(shownRef.current), [markSeen]);

  return (
    <>
      <Header title={tr('Time travel', 'Zeitreise')} chip={fmtDay(isoDay())} onBack={onBack} onHelp={onHelp} />
      <Hint area="jetzt">
        {tr(
          'You are here, now. Tap the left, amber part of the line to travel back, the dashed right part to look ahead. The bar at the bottom does the same.',
          'Du stehst hier, im Jetzt. Tippe auf den linken Teil der Linie (Bernstein), um zurückzureisen, auf den gestrichelten rechten, um nach vorn zu schauen. Die Leiste unten macht dasselbe.'
        )}
      </Hint>

      <section className="za-card za-line" aria-label={tr('Time line', 'Zeitachse')}>
        <div className="za-line-top">
          <span>{tr('Back · Now · Forward', 'Zurück · Jetzt · Vorwärts')}</span>
          <span className="za-mono is-future">{tr('NOW', 'JETZT')}</span>
        </div>
        <div className="za-track">
          <button type="button" className="za-track-past" style={{ width: `${pos}%` }} onClick={() => go('damals')} aria-label={tr('Back in time', 'In die Vergangenheit')} />
          <button type="button" className="za-track-future" style={{ left: `${pos}%` }} onClick={() => go('zukunft')} aria-label={tr('Into the future', 'In die Zukunft')} />
          <span className="za-knob" style={{ left: `${pos}%` }} aria-hidden="true" />
        </div>
        <div className="za-line-years za-mono">
          <span className="is-past">{PAST_START}</span>
          <span style={{ position: 'absolute', left: `${pos}%`, transform: 'translateX(-50%)' }}>{year}</span>
          <span>{FUTURE_END}</span>
        </div>
        <div className="za-line-labels">
          <button type="button" className="za-line-go is-past" onClick={() => go('damals')}>
            ‹ {tr('Back then', 'Damals')}
          </button>
          <button type="button" className="za-line-go is-future" onClick={() => go('zukunft')}>
            {tr('Future', 'Zukunft')} ›
          </button>
        </div>
      </section>

      <NextStepCard go={go} feed={f} caps={caps} guesses={guesses} unseenFuture={unseenFuture} />

      <section>
        <div className="za-section-head">
          <h2>{tr('Just happened', 'Gerade passiert')}</h2>
          <span className="za-mono za-muted">{tr('last 30 days', 'letzte 30 Tage')}</span>
        </div>
        {recent.length ? (
          <div className="za-stack">
            {recent.map((r) => (
              <article key={r.title} className="za-card za-news">
                <div className="za-news-top">
                  <span className="za-news-left">
                    <span className="za-pill za-mono">{ago(r.date)}</span>
                    {!seenAtOpen.has(r.title) && <NewMark />}
                  </span>
                  {r.topic && <span className="za-topic">{r.topic}</span>}
                </div>
                <h3>{r.title}</h3>
                {r.note && <p className="za-muted">{r.note}</p>}
              </article>
            ))}
          </div>
        ) : f.loading ? (
          <Loading />
        ) : f.error ? (
          <FeedError feed={f} go={go} />
        ) : null}
      </section>

      <section>
        <div className="za-section-head">
          <h2>{tr('What’s coming', 'Was kommt')}</h2>
          <button type="button" className="za-link" onClick={() => go('zukunft')}>
            {tr('See all', 'Alle ansehen')} ›
          </button>
        </div>
        <div className="za-tiles">
          {counts.map((c) => (
            <button key={c.id} type="button" className={`za-tile is-${c.id}`} onClick={() => go('zukunft')}>
              <span className="za-mono za-tile-n">{f.feed ? c.n : '–'}</span>
              <span>
                {c.label()}
                <span className="za-tile-sub">{c.short()}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {teaser && (
        <button type="button" className="za-card za-teaser" onClick={() => go('damals')}>
          <span className="za-mono is-past">{teaser.year}</span>
          <span>
            „{teaser.claim}“ <strong className="is-past">{tr('Were they right? Guess now', 'Lag man richtig? Jetzt raten')} ›</strong>
          </span>
        </button>
      )}
    </>
  );
};

const ZukunftScreen: React.FC<ScreenProps & { feed: Feed; caps: Caps; seen: ReturnType<typeof useSeen>; toCapsule: (e: FeedEntry) => void; remind: (e: FeedEntry) => void }> = ({
  go,
  onBack,
  onHelp,
  feed: f,
  caps,
  seen,
  toCapsule,
  remind,
}) => {
  const [stage, setStage] = useState<Stage>('fixed');
  const [seenAtOpen] = useState(() => new Set(seen.seen));
  const cur = STAGES.find((s) => s.id === stage)!;
  const all = f.feed?.upcoming ?? [];
  const items = all.filter((u) => u.stage === stage);
  const year = new Date().getFullYear();
  const inCapsule = new Set(caps.capsules.map((c) => c.source).filter(Boolean));
  const { markSeen } = seen;

  const shownRef = useRef<string[]>([]);
  shownRef.current = all.map((u) => u.title);
  useEffect(() => () => markSeen(shownRef.current), [markSeen]);

  return (
    <>
      <Header title={tr('What’s coming', 'Was kommt')} chip={`${year} – ${FUTURE_END}`} chipTone="future" onBack={onBack} onHelp={onHelp} />
      <Hint area="zukunft">
        <p>
          {tr('Above you choose how certain it is:', 'Oben wählst du, wie sicher etwas ist:')}
        </p>
        <ul className="za-legend">
          <li><Dots level={3} stage="fixed" /> {tr('confirmed: an official date', 'steht fest: ein offizieller Termin')}</li>
          <li><Dots level={2} stage="trend" /> {tr('emerging: a clear trend, no date yet', 'zeichnet sich ab: klarer Trend, noch ohne Termin')}</li>
          <li><Dots level={1} stage="whatif" /> {tr('what if: a thought experiment', 'was wäre wenn: ein Gedankenspiel')}</li>
        </ul>
        <p>
          {tr(
            '“Remind me” downloads a calendar entry. “Put in time capsule” seals the prediction; on the day it opens you say whether it came true.',
            '„Erinnern“ lädt einen Kalendereintrag. „In Zeitkapsel legen“ verschließt die Vorhersage; wenn sie aufgeht, sagst du, ob sie eingetroffen ist.'
          )}
        </p>
      </Hint>
      <div className="za-segment" role="tablist" aria-label={tr('How certain', 'Wie sicher')}>
        {STAGES.map((s) => {
          const fresh = all.filter((u) => u.stage === s.id && !seenAtOpen.has(u.title)).length;
          return (
            <button key={s.id} type="button" role="tab" aria-selected={s.id === stage} className={s.id === stage ? 'is-active' : ''} onClick={() => setStage(s.id)}>
              {s.label()}
              {fresh > 0 && s.id !== stage && <span className="za-seg-dot" aria-label={tr('new', 'neu')} />}
            </button>
          );
        })}
      </div>
      <p className={`za-info is-${stage}`}>{cur.info()}</p>

      {items.length ? (
        <div className="za-stack">
          {items.map((u) => {
            const kept = inCapsule.has(u.title);
            return (
              <article key={u.title} className={`za-card za-future is-${stage}`}>
                <div className="za-news-top">
                  <span className="za-news-left">
                    <span className={`za-mono is-${stage === 'whatif' ? 'whatif' : 'future'}`}>{u.date && stage === 'fixed' ? fmtDay(u.date) : u.when}</span>
                    {!seenAtOpen.has(u.title) && <NewMark />}
                  </span>
                  <Dots level={cur.level} stage={stage} />
                </div>
                <h3>{u.title}</h3>
                {u.note && <p className="za-muted">{u.note}</p>}
                <div className="za-actions">
                  {stage === 'fixed' && u.date && (
                    <button type="button" className="za-btn" onClick={() => remind(u)}>
                      <Icon d={icons.bell} size={16} />
                      {tr('Remind me', 'Erinnern')}
                    </button>
                  )}
                  <button type="button" className={`za-btn ${kept ? 'is-done' : ''}`} disabled={kept} onClick={() => toCapsule(u)}>
                    <Icon d={kept ? icons.check : icons.box} size={16} />
                    {kept ? tr('In your capsule', 'In deiner Kapsel') : tr('Put in time capsule', 'In Zeitkapsel legen')}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : f.loading ? (
        <Loading />
      ) : f.error ? (
        <FeedError feed={f} go={go} />
      ) : (
        <p className="za-muted">{tr('Nothing here right now.', 'Gerade nichts hier.')}</p>
      )}

      {f.feed && f.feed.sources.length > 0 && (
        <details className="za-sources">
          <summary>{tr('Sources (Google Search)', 'Quellen (Google-Suche)')}</summary>
          <ul>
            {f.feed.sources.map((s) => (
              <li key={s.uri}>
                <a href={s.uri} target="_blank" rel="noopener noreferrer">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
};

const DamalsScreen: React.FC<ScreenProps & { guesses: Guesses }> = ({ go, onBack, onHelp, guesses: g }) => {
  const list = predictions();
  const solved = list.filter((p) => g.guesses[p.id]).length;
  const right = list.filter((p) => g.guesses[p.id] === p.verdict).length;
  const verdicts: Verdict[] = ['hit', 'half', 'miss'];

  return (
    <>
      <Header title={tr('Back then they thought…', 'Damals dachte man…')} chip={`${list[0].year} – ${list[list.length - 1].year}`} chipTone="past" onBack={onBack} onHelp={onHelp} />
      <Hint area="damals">
        {tr(
          'Read the old prediction and tap what became of it: Came true, Halfway or Missed. Your guess counts once; then you see how it is today. Every right guess earns a fortune-teller point.',
          'Lies die alte Vorhersage und tippe, was daraus wurde: Eingetroffen, Halb oder Daneben. Dein Tipp zählt einmal; danach siehst du, wie es heute ist. Jeder richtige Tipp bringt einen Hellseher-Punkt.'
        )}
      </Hint>
      <div className="za-card za-score">
        <span>{tr('Prediction check', 'Prognosen-Check')}</span>
        <span className="za-mono is-past">
          {solved}/{list.length} {tr('solved', 'aufgelöst')} · {right} {tr('right', 'richtig')}
        </span>
      </div>
      <div className="za-stack">
        {list.map((p) => {
          const picked = g.guesses[p.id];
          return (
            <article key={p.id} className="za-card za-predict">
              <div className="za-news-top">
                <span className="za-year za-mono">{p.year}</span>
                {picked && <span className={`za-verdict is-${p.verdict}`}>{verdictLabel(p.verdict)}</span>}
              </div>
              <h3>„{p.claim}“</h3>
              <p className="za-muted za-small">{p.origin}</p>
              {!picked && <p className="za-ask">{tr('What became of it?', 'Was ist daraus geworden?')}</p>}
              <div className="za-guess" role="group" aria-label={tr('Your guess', 'Dein Tipp')}>
                {verdicts.map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={!!picked}
                    aria-pressed={picked === v}
                    className={picked === v ? `is-picked ${v === p.verdict ? 'is-right' : 'is-wrong'}` : ''}
                    onClick={() => g.guess(p.id, v)}
                  >
                    {verdictLabel(v)}
                  </button>
                ))}
              </div>
              {picked && (
                <div className="za-today">
                  <span className="za-mono is-future">{tr('TODAY', 'HEUTE')}</span>
                  <p>{p.today}</p>
                  <p className={`za-small ${picked === p.verdict ? 'is-future' : 'za-muted'}`}>
                    {picked === p.verdict ? tr('You were right: 1 point.', 'Richtig getippt: 1 Punkt.') : tr('Not quite this time.', 'Diesmal knapp daneben.')}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>
      {solved === list.length && (
        <div className="za-card za-next">
          <p>{tr(`All guessed: ${right} of ${list.length} right. Now it’s your turn to predict.`, `Alles geraten: ${right} von ${list.length} richtig. Jetzt bist du mit Vorhersagen dran.`)}</p>
          <button type="button" className="za-next-btn" onClick={() => go('kapsel')}>
            <span className="za-next-go">
              {tr('To the time capsule', 'Zur Zeitkapsel')}
              <Icon d={icons.arrow} size={16} />
            </span>
          </button>
        </div>
      )}
    </>
  );
};

const KapselScreen: React.FC<ScreenProps & { draft: string; setDraft: (s: string) => void; caps: Caps; guesses: Guesses; notify: (t: Toast) => void }> = ({
  onBack,
  onHelp,
  draft,
  setDraft,
  caps,
  guesses,
  notify,
}) => {
  const [years, setYears] = useState(1);
  const today = isoDay();
  const sealed = caps.capsules.filter((c) => c.opensAt > today);
  const open = caps.capsules.filter((c) => c.opensAt <= today);
  const points = caps.capsules.filter((c) => c.result === 'hit').length + predictions().filter((p) => guesses.guesses[p.id] === p.verdict).length;

  const seal = () => {
    if (!draft.trim()) return;
    const opens = inYears(years);
    caps.add(draft, opens);
    setDraft('');
    notify({ text: tr(`Sealed until ${fmtDay(opens)}. It opens here on that day.`, `Verschlossen bis ${fmtDay(opens)}. An dem Tag geht sie hier auf.`) });
  };

  const label = (c: Capsule) => (c.source ? tr('From “What’s coming”', 'Aus „Was kommt“') : tr('Your prediction', 'Deine Prognose'));

  return (
    <>
      <Header title={tr('Time capsule', 'Zeitkapsel')} chip={tr(`${sealed.length} sealed`, `${sealed.length} versiegelt`)} chipTone="future" onBack={onBack} onHelp={onHelp} />
      <Hint area="kapsel">
        {tr(
          'Write down what you expect of the future and choose when the capsule opens. Until then the text stays hidden, even from you. On that day it opens here and you say whether you were right; each hit is a fortune-teller point.',
          'Schreib auf, was du von der Zukunft erwartest, und wähle, wann die Kapsel aufgeht. Bis dahin bleibt der Text verborgen, auch für dich. An dem Tag geht sie hier auf, und du sagst, ob du richtig lagst; jeder Treffer ist ein Hellseher-Punkt.'
        )}
      </Hint>
      <section className="za-card za-form">
        <label htmlFor="za-tipp">{tr('I predict that …', 'Ich sage voraus, dass …')}</label>
        <textarea
          id="za-tipp"
          rows={3}
          maxLength={400}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={tr('… nobody owns a separate charging cable anymore.', '… niemand mehr ein separates Ladekabel besitzt.')}
        />
        <span className="za-field-label">{tr('The capsule opens', 'Die Kapsel geht auf')}</span>
        <div className="za-pills" role="group" aria-label={tr('The capsule opens', 'Die Kapsel geht auf')}>
          {[1, 5, 10].map((y) => (
            <button key={y} type="button" aria-pressed={years === y} className={years === y ? 'is-active' : ''} onClick={() => setYears(y)}>
              {y === 1 ? tr('in 1 year', 'in 1 Jahr') : tr(`in ${y} years`, `in ${y} Jahren`)}
            </button>
          ))}
        </div>
        <button type="button" className="za-primary" disabled={!draft.trim()} onClick={seal}>
          <Icon d={icons.kapsel} size={18} />
          {tr('Seal capsule', 'Kapsel verschließen')}
        </button>
        {!draft.trim() && <p className="za-muted za-small">{tr('Write something first, then you can seal it.', 'Erst etwas schreiben, dann lässt sie sich verschließen.')}</p>}
      </section>

      {open.length > 0 && (
        <section>
          <div className="za-section-head">
            <h2>{tr('Opened', 'Aufgegangen')}</h2>
          </div>
          <div className="za-stack">
            {open.map((c) => (
              <article key={c.id} className="za-card za-opened">
                <span className="za-mono za-muted">
                  {label(c)} · {tr('sealed', 'versiegelt')} {fmtDay(c.createdAt)}
                </span>
                <p className="za-capsule-text">„{c.text}“</p>
                {c.result ? (
                  <span className={`za-verdict is-${c.result}`}>{verdictLabel(c.result)}</span>
                ) : (
                  <>
                    <p className="za-ask">{tr('Did it come true?', 'Ist es eingetroffen?')}</p>
                    <div className="za-guess">
                      <button type="button" onClick={() => caps.resolve(c.id, 'hit')}>{verdictLabel('hit')}</button>
                      <button type="button" onClick={() => caps.resolve(c.id, 'miss')}>{verdictLabel('miss')}</button>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="za-section-head">
          <h2>{tr('Sealed capsules', 'Verschlossene Kapseln')}</h2>
        </div>
        {sealed.length ? (
          <div className="za-stack">
            {sealed.map((c) => (
              <div key={c.id} className="za-card za-sealed">
                <span className="za-lock">
                  <Icon d={icons.kapsel} size={16} />
                </span>
                <span className="za-sealed-text">
                  <strong>{label(c)}</strong>
                  <span className="za-mono za-muted">
                    {tr('hidden until', 'verborgen bis')} {fmtDay(c.opensAt)}
                  </span>
                </span>
                <span className="za-mono is-future">{remaining(c.opensAt)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="za-muted za-small">{tr('No capsule yet. Your first prediction goes in above.', 'Noch keine Kapsel. Deine erste Prognose kommt oben hinein.')}</p>
        )}
      </section>

      <section className="za-card za-board">
        <div className="za-board-head">
          <Icon d={icons.trophy} />
          <h2>{tr('Fortune-teller points', 'Hellseher-Punkte')}</h2>
          <span className="za-mono is-past">{points}</span>
        </div>
        <p className="za-small">
          {tr(
            'One point for every right guess under “Back then” and every capsule that came true.',
            'Ein Punkt für jeden richtigen Tipp bei „Damals“ und jede Kapsel, die eingetroffen ist.'
          )}
        </p>
      </section>
    </>
  );
};

/* ---------- app ---------- */
export const ZeitachseApp: React.FC<{ embedded?: boolean; onClose?: () => void }> = ({ embedded = false, onClose }) => {
  const [tab, setTab] = useState<Tab>(() => (embedded ? 'jetzt' : readHash()));
  const [draft, setDraft] = useState('');
  const [toast, setToast] = useState<Toast | null>(null);
  const feed = useFeed();
  const caps = useCapsules();
  const guesses = useGuesses();
  const seen = useSeen();
  const intro = useIntro();
  const [showIntro, setShowIntro] = useState(() => !intro.seen);
  const rootRef = useRef<HTMLDivElement>(null);

  // On its own page the address keeps the area (#zukunft …); inside the
  // Zeitreise the phone's back button closes the layer instead of leaving the app.
  useEffect(() => {
    if (embedded) return;
    const onHash = () => setTab(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [embedded]);

  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!embedded) return;
    window.history.pushState({ rmZeitachse: true }, '');
    const onPop = () => closeRef.current?.();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [embedded]);
  const back = embedded
    ? () => {
        if (window.history.state?.rmZeitachse) window.history.back();
        else closeRef.current?.();
      }
    : undefined;

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const go = (t: Tab) => {
    setTab(t);
    if (!embedded && window.location.hash !== `#${t}`) window.history.replaceState(null, '', `#${t}`);
    const layer = rootRef.current?.closest('.za-layer');
    if (layer) layer.scrollTo({ top: 0 });
    else window.scrollTo({ top: 0 });
  };

  // A future card goes into the capsule: confirmed dates open on their day, the rest in a year.
  const toCapsule = (e: FeedEntry) => {
    const opens = e.stage === 'fixed' && e.date ? e.date : inYears(1);
    caps.add(tr(`This will happen: ${e.title}`, `Das tritt ein: ${e.title}`), opens, e.title);
    setToast({
      text: tr(`In your time capsule until ${fmtDay(opens)}.`, `Bis ${fmtDay(opens)} in deiner Zeitkapsel.`),
      action: { label: tr('Show', 'Ansehen'), run: () => go('kapsel') },
    });
  };

  const remind = (e: FeedEntry) => {
    downloadEventReminder(e.title, e.date);
    setToast({ text: tr('Calendar file downloaded. Open it and your phone adds the date.', 'Kalenderdatei geladen. Öffne sie, dann trägt dein Handy den Termin ein.') });
  };

  const unseenFuture = (feed.feed?.upcoming ?? []).filter((u) => !seen.seen.has(u.title)).length;
  const openCapsules = caps.capsules.filter((c) => c.opensAt <= isoDay() && !c.result).length;

  const nav = useMemo(
    () => [
      { id: 'damals' as Tab, label: tr('Back then', 'Damals'), tone: 'past' },
      { id: 'jetzt' as Tab, label: tr('Now', 'Jetzt'), tone: 'future' },
      { id: 'zukunft' as Tab, label: tr('Future', 'Zukunft'), tone: 'future' },
      { id: 'kapsel' as Tab, label: tr('Capsule', 'Zeitkapsel'), tone: 'future' },
    ],
    []
  );
  const dot: Partial<Record<Tab, boolean>> = { zukunft: unseenFuture > 0, kapsel: openCapsules > 0 };
  const shared = { go, onBack: back, onHelp: () => setShowIntro(true) };

  return (
    <div className="za-app" ref={rootRef}>
      <main className="za-main">
        {tab === 'jetzt' && <JetztScreen {...shared} feed={feed} caps={caps} guesses={guesses} seen={seen} unseenFuture={unseenFuture} />}
        {tab === 'zukunft' && <ZukunftScreen {...shared} feed={feed} caps={caps} seen={seen} toCapsule={toCapsule} remind={remind} />}
        {tab === 'damals' && <DamalsScreen {...shared} guesses={guesses} />}
        {tab === 'kapsel' && <KapselScreen {...shared} draft={draft} setDraft={setDraft} caps={caps} guesses={guesses} notify={setToast} />}
      </main>
      {toast && (
        <div className="za-toast" role="status">
          <Icon d={icons.check} size={16} />
          <span>{toast.text}</span>
          {toast.action && (
            <button
              type="button"
              className="za-toast-action"
              onClick={() => {
                toast.action!.run();
                setToast(null);
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
      <nav className="za-nav" aria-label={tr('Areas', 'Bereiche')}>
        {nav.map((n) => (
          <button key={n.id} type="button" aria-current={tab === n.id ? 'page' : undefined} className={tab === n.id ? `is-active is-${n.tone}` : ''} onClick={() => go(n.id)}>
            <span className="za-nav-icon">
              <Icon d={icons[n.id]} />
              {dot[n.id] && tab !== n.id && <span className="za-nav-dot" aria-label={tr('something new', 'etwas Neues')} />}
            </span>
            {n.label}
          </button>
        ))}
      </nav>
      {showIntro && (
        <Intro
          onDone={() => {
            intro.done();
            setShowIntro(false);
          }}
        />
      )}
    </div>
  );
};
