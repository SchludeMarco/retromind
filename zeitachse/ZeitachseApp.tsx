import React, { useEffect, useMemo, useState } from 'react';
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
  type FeedEntry,
  type Stage,
} from './store';

// RetroMind Zeitachse (Marco, 2026-12-11): "mit einem Auge immer sehen kann,
// hey, was könnte kommen, was ist gekommen vor kurzem". Back, now, forward on
// one line: the past is solid amber, the future dashed cyan, because it is
// still open. Design from Google Stitch (dark, retro-futuristic, calm).

type Tab = 'damals' | 'jetzt' | 'zukunft' | 'kapsel';
const TABS: Tab[] = ['damals', 'jetzt', 'zukunft', 'kapsel'];
const PAST_START = 1985;
const FUTURE_END = 2050;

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

const STAGES: { id: Stage; label: () => string; info: () => string; level: number }[] = [
  {
    id: 'fixed',
    label: () => tr('Confirmed', 'Steht fest'),
    info: () => tr('Officially confirmed dates: launches, releases, events.', 'Offiziell bestätigte Termine: Starts, Releases, Ereignisse.'),
    level: 3,
  },
  {
    id: 'trend',
    label: () => tr('Emerging', 'Zeichnet sich ab'),
    info: () => tr('Trends that are clearly growing. No date yet, but a clear direction.', 'Trends, die gerade wachsen. Noch kein Termin, aber eine klare Richtung.'),
    level: 2,
  },
  {
    id: 'whatif',
    label: () => tr('What if', 'Was wäre wenn'),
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
};

/* ---------- small parts ---------- */
const Dots: React.FC<{ level: number; stage: Stage }> = ({ level, stage }) => (
  <span className="za-dots" role="img" aria-label={tr(`Certainty ${level} of 3`, `Sicherheit ${level} von 3`)}>
    {[1, 2, 3].map((i) => (
      <span key={i} className={`za-dot ${i <= level ? `is-on is-${stage}` : ''}`} />
    ))}
  </span>
);

const Header: React.FC<{ title: string; chip?: string; chipTone?: 'past' | 'future' }> = ({ title, chip, chipTone }) => (
  <header className="za-header">
    <div>
      <a className="za-back" href="/">
        <Icon d={icons.back} size={14} />
        RetroMind
      </a>
      <h1>{title}</h1>
    </div>
    {chip && <span className={`za-chip ${chipTone ? `is-${chipTone}` : ''}`}>{chip}</span>}
  </header>
);

const Loading: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="za-stack" aria-busy="true" aria-label={tr('Loading', 'Lädt')}>
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="za-card za-skeleton" />
    ))}
  </div>
);

const FeedError: React.FC<{ text: string; onRetry: () => void }> = ({ text, onRetry }) => (
  <div className="za-card za-error">
    <p>{text}</p>
    <button type="button" className="za-btn" onClick={onRetry}>
      <Icon d={icons.reload} size={16} />
      {tr('Try again', 'Nochmal versuchen')}
    </button>
  </div>
);

/* ---------- screens ---------- */
const JetztScreen: React.FC<{ go: (t: Tab) => void; feed: ReturnType<typeof useFeed> }> = ({ go, feed: f }) => {
  const year = new Date().getFullYear();
  const pos = ((year - PAST_START) / (FUTURE_END - PAST_START)) * 100;
  const { guesses } = useGuesses();
  const teaser = predictions().find((p) => !guesses[p.id]) ?? predictions()[0];
  const counts = STAGES.map((s) => ({ ...s, n: f.feed?.upcoming.filter((u) => u.stage === s.id).length ?? 0 }));

  return (
    <>
      <Header title={tr('Time travel', 'Zeitreise')} chip={fmtDay(isoDay())} />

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
      </section>

      <section>
        <div className="za-section-head">
          <h2>{tr('Just happened', 'Gerade passiert')}</h2>
          <span className="za-mono za-muted">{tr('last 30 days', 'letzte 30 Tage')}</span>
        </div>
        {f.feed?.recent.length ? (
          <div className="za-stack">
            {f.feed.recent.slice(0, 3).map((r) => (
              <article key={r.title} className="za-card za-news">
                <div className="za-news-top">
                  <span className="za-pill za-mono">{ago(r.date)}</span>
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
          <FeedError text={f.error} onRetry={f.reload} />
        ) : null}
      </section>

      <section>
        <div className="za-section-head">
          <h2>{tr('What’s coming', 'Was kommt')}</h2>
          <button type="button" className="za-link" onClick={() => go('zukunft')}>
            {tr('See all', 'Alle ansehen')}
          </button>
        </div>
        <div className="za-tiles">
          {counts.map((c) => (
            <button key={c.id} type="button" className={`za-tile is-${c.id}`} onClick={() => go('zukunft')}>
              <span className="za-mono za-tile-n">{f.feed ? c.n : '–'}</span>
              <span>{c.label()}</span>
            </button>
          ))}
        </div>
      </section>

      <button type="button" className="za-card za-teaser" onClick={() => go('damals')}>
        <span className="za-mono is-past">{teaser.year}</span>
        <span>
          „{teaser.claim}“ <strong className="is-past">{tr('Were they right?', 'Lag man richtig?')}</strong>
        </span>
      </button>
    </>
  );
};

const ZukunftScreen: React.FC<{ feed: ReturnType<typeof useFeed>; toCapsule: (e: FeedEntry) => void }> = ({ feed: f, toCapsule }) => {
  const [stage, setStage] = useState<Stage>('fixed');
  const cur = STAGES.find((s) => s.id === stage)!;
  const items = f.feed?.upcoming.filter((u) => u.stage === stage) ?? [];
  const year = new Date().getFullYear();

  return (
    <>
      <Header title={tr('What’s coming', 'Was kommt')} chip={`${year} – ${FUTURE_END}`} chipTone="future" />
      <div className="za-segment" role="tablist" aria-label={tr('How certain', 'Wie sicher')}>
        {STAGES.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={s.id === stage} className={s.id === stage ? 'is-active' : ''} onClick={() => setStage(s.id)}>
            {s.label()}
          </button>
        ))}
      </div>
      <p className={`za-info is-${stage}`}>{cur.info()}</p>

      {items.length ? (
        <div className="za-stack">
          {items.map((u) => (
            <article key={u.title} className={`za-card za-future is-${stage}`}>
              <div className="za-news-top">
                <span className={`za-mono is-${stage === 'whatif' ? 'whatif' : 'future'}`}>{u.date && stage === 'fixed' ? fmtDay(u.date) : u.when}</span>
                <Dots level={cur.level} stage={stage} />
              </div>
              <h3>{u.title}</h3>
              {u.note && <p className="za-muted">{u.note}</p>}
              <div className="za-actions">
                {stage === 'fixed' && u.date && (
                  <button type="button" className="za-btn" onClick={() => downloadEventReminder(u.title, u.date)}>
                    <Icon d={icons.bell} size={16} />
                    {tr('Remind me', 'Erinnern')}
                  </button>
                )}
                <button type="button" className="za-btn" onClick={() => toCapsule(u)}>
                  <Icon d={icons.box} size={16} />
                  {tr('Put in time capsule', 'In Zeitkapsel legen')}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : f.loading ? (
        <Loading />
      ) : f.error ? (
        <FeedError text={f.error} onRetry={f.reload} />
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

const DamalsScreen: React.FC = () => {
  const { guesses, guess } = useGuesses();
  const list = predictions();
  const solved = list.filter((p) => guesses[p.id]).length;
  const right = list.filter((p) => guesses[p.id] === p.verdict).length;
  const verdicts: Verdict[] = ['hit', 'half', 'miss'];

  return (
    <>
      <Header title={tr('Back then they thought…', 'Damals dachte man…')} chip={`${list[0].year} – ${list[list.length - 1].year}`} chipTone="past" />
      <div className="za-card za-score">
        <span>{tr('Prediction check', 'Prognosen-Check')}</span>
        <span className="za-mono is-past">
          {solved}/{list.length} {tr('solved', 'aufgelöst')} · {right} {tr('right', 'richtig')}
        </span>
      </div>
      <div className="za-stack">
        {list.map((p) => {
          const picked = guesses[p.id];
          return (
            <article key={p.id} className="za-card za-predict">
              <div className="za-news-top">
                <span className="za-year za-mono">{p.year}</span>
                {picked && <span className={`za-verdict is-${p.verdict}`}>{verdictLabel(p.verdict)}</span>}
              </div>
              <h3>„{p.claim}“</h3>
              <p className="za-muted za-small">{p.origin}</p>
              <div className="za-guess" role="group" aria-label={tr('Your guess', 'Dein Tipp')}>
                {verdicts.map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={!!picked}
                    aria-pressed={picked === v}
                    className={picked === v ? `is-picked ${v === p.verdict ? 'is-right' : 'is-wrong'}` : ''}
                    onClick={() => guess(p.id, v)}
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
    </>
  );
};

const KapselScreen: React.FC<{ draft: string; setDraft: (s: string) => void; caps: ReturnType<typeof useCapsules> }> = ({ draft, setDraft, caps }) => {
  const [years, setYears] = useState(1);
  const { guesses } = useGuesses();
  const today = isoDay();
  const sealed = caps.capsules.filter((c) => c.opensAt > today);
  const open = caps.capsules.filter((c) => c.opensAt <= today);
  const points = caps.capsules.filter((c) => c.result === 'hit').length + predictions().filter((p) => guesses[p.id] === p.verdict).length;

  const seal = () => {
    if (!draft.trim()) return;
    caps.add(draft, inYears(years));
    setDraft('');
  };

  return (
    <>
      <Header title={tr('Time capsule', 'Zeitkapsel')} chip={tr(`${sealed.length} sealed`, `${sealed.length} versiegelt`)} chipTone="future" />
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
        <div className="za-pills" role="group" aria-label={tr('Opens', 'Öffnet sich')}>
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
      </section>

      {open.length > 0 && (
        <section>
          <div className="za-section-head">
            <h2>{tr('Opened', 'Geöffnet')}</h2>
          </div>
          <div className="za-stack">
            {open.map((c) => (
              <article key={c.id} className="za-card za-opened">
                <span className="za-mono za-muted">
                  {tr('sealed', 'versiegelt')} {fmtDay(c.createdAt)}
                </span>
                <p className="za-capsule-text">„{c.text}“</p>
                {c.result ? (
                  <span className={`za-verdict is-${c.result}`}>{verdictLabel(c.result)}</span>
                ) : (
                  <div className="za-guess">
                    <button type="button" onClick={() => caps.resolve(c.id, 'hit')}>{verdictLabel('hit')}</button>
                    <button type="button" onClick={() => caps.resolve(c.id, 'miss')}>{verdictLabel('miss')}</button>
                  </div>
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
                  <strong>{tr('Your prediction', 'Deine Prognose')}</strong>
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
export const ZeitachseApp: React.FC = () => {
  const [tab, setTab] = useState<Tab>(readHash);
  const [draft, setDraft] = useState('');
  const [toast, setToast] = useState('');
  const feed = useFeed();
  const caps = useCapsules();

  useEffect(() => {
    const onHash = () => setTab(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const go = (t: Tab) => {
    setTab(t);
    if (window.location.hash !== `#${t}`) window.history.replaceState(null, '', `#${t}`);
    window.scrollTo({ top: 0 });
  };

  // A future card goes into the capsule: confirmed dates open on their day, the rest in a year.
  const toCapsule = (e: FeedEntry) => {
    const opens = e.stage === 'fixed' && e.date ? e.date : inYears(1);
    caps.add(tr(`This will happen: ${e.title}`, `Das tritt ein: ${e.title}`), opens);
    setToast(tr(`Sealed until ${fmtDay(opens)}`, `Versiegelt bis ${fmtDay(opens)}`));
  };

  const nav = useMemo(
    () => [
      { id: 'damals' as Tab, label: tr('Back then', 'Damals'), tone: 'past' },
      { id: 'jetzt' as Tab, label: tr('Now', 'Jetzt'), tone: 'future' },
      { id: 'zukunft' as Tab, label: tr('Future', 'Zukunft'), tone: 'future' },
      { id: 'kapsel' as Tab, label: tr('Capsule', 'Zeitkapsel'), tone: 'future' },
    ],
    []
  );

  return (
    <div className="za-app">
      <main className="za-main">
        {tab === 'jetzt' && <JetztScreen go={go} feed={feed} />}
        {tab === 'zukunft' && <ZukunftScreen feed={feed} toCapsule={toCapsule} />}
        {tab === 'damals' && <DamalsScreen />}
        {tab === 'kapsel' && <KapselScreen draft={draft} setDraft={setDraft} caps={caps} />}
      </main>
      {toast && (
        <div className="za-toast" role="status">
          <Icon d={icons.check} size={16} />
          {toast}
        </div>
      )}
      <nav className="za-nav" aria-label={tr('Sections', 'Bereiche')}>
        {nav.map((n) => (
          <button key={n.id} type="button" aria-current={tab === n.id ? 'page' : undefined} className={tab === n.id ? `is-active is-${n.tone}` : ''} onClick={() => go(n.id)}>
            <Icon d={icons[n.id]} />
            {n.label}
          </button>
        ))}
      </nav>
    </div>
  );
};
