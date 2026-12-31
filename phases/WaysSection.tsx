import React, { useState } from 'react';
import { Guesses, WayEntry, WayFilter, WayReason, WayTopic, loadGuesses, matchesFilter, saveGuesses, waysInOrder } from '../lib/howItWasDone';
import { tr } from '../lib/i18n';

// "So machte man's", the second tab of Damals & heute (Marco, 2026-12-02):
// how an everyday job was done back then, how it is done today, and how much
// more sense today's way makes on the Sinnvoll-Meter (-5 .. +5). You slide
// your own guess first, then reveal the rating with its reasons, a fact and
// the other side of the coin (lib/howItWasDone.ts).

const TOPIC: Record<WayTopic, { icon: string; label: string }> = {
  home: { icon: '🏠', label: tr('Home', 'Haushalt') },
  road: { icon: '🚗', label: tr('On the road', 'Unterwegs') },
  talk: { icon: '✉️', label: tr('Keeping in touch', 'Kontakt') },
  media: { icon: '📺', label: tr('TV & music', 'Fernsehen & Musik') },
  money: { icon: '💰', label: tr('Money & work', 'Geld & Arbeit') },
  health: { icon: '❤️', label: tr('Health', 'Gesundheit') },
  kids: { icon: '🧒', label: tr('Kids', 'Kinder') },
  shop: { icon: '🛒', label: tr('Shopping', 'Einkaufen') },
};

const REASON: Record<WayReason, string> = {
  time: tr('Time', 'Zeit'),
  money: tr('Money', 'Geld'),
  health: tr('Health & safety', 'Gesundheit & Sicherheit'),
  planet: tr('Environment', 'Umwelt'),
  together: tr('Togetherness', 'Miteinander'),
};

const FILTERS: { id: WayFilter; label: string }[] = [
  { id: 'all', label: tr('All', 'Alle') },
  { id: 'better', label: tr('Better today', 'Heute besser') },
  { id: 'worse', label: tr('Better back then', 'Früher besser') },
  { id: 'even', label: tr('A matter of taste', 'Geschmackssache') },
];

const decadeLabel = (d: string) => tr(`${d}s`, `${d}er`);
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

export function verdict(score: number): string {
  if (score >= 5) return tr('Today makes far more sense', 'Heute viel sinnvoller');
  if (score >= 3) return tr('Today makes clearly more sense', 'Heute deutlich sinnvoller');
  if (score >= 1) return tr('Today makes a bit more sense', 'Heute etwas sinnvoller');
  if (score === 0) return tr('A matter of taste', 'Geschmackssache');
  if (score >= -2) return tr('Back then was a bit better', 'Früher etwas besser');
  if (score >= -4) return tr('Back then was clearly better', 'Früher deutlich besser');
  return tr('Back then was far better', 'Früher viel besser');
}

/** Position on the meter in percent (−5 → 0 %, +5 → 100 %). */
const pos = (n: number) => `${((n + 5) / 10) * 100}%`;

const Arrows: React.FC<{ value: number }> = ({ value }) => {
  if (value === 0) return <span className="ways-arrow is-even" aria-hidden="true">●</span>;
  const up = value > 0;
  return (
    <span className={`ways-arrow ${up ? 'is-up' : 'is-down'}`} aria-hidden="true">
      {(up ? '▲' : '▼').repeat(Math.min(2, Math.abs(value)))}
    </span>
  );
};

const reasonText = (v: number) =>
  v >= 2 ? tr('much better today', 'heute viel besser')
  : v === 1 ? tr('better today', 'heute besser')
  : v === 0 ? tr('the same', 'gleich')
  : v === -1 ? tr('better back then', 'früher besser')
  : tr('much better back then', 'früher viel besser');

const WayCard: React.FC<{
  entry: WayEntry;
  guess: number | null | undefined;
  onGuess: (g: number | null | undefined) => void;
}> = ({ entry, guess, onGuess }) => {
  const revealed = guess !== undefined;
  const [draft, setDraft] = useState(0);
  const sliderId = `ways-guess-${entry.id}`;
  const off = typeof guess === 'number' ? Math.abs(guess - entry.score) : null;

  return (
    <article className="glossary-card ways-card">
      <p className="rm-eyebrow">
        <span aria-hidden="true">{TOPIC[entry.topic].icon}</span> {TOPIC[entry.topic].label} · {decadeLabel(entry.decade)}
      </p>
      <h3 className="ways-title">{entry.title}</h3>
      <div className="ways-pair">
        <div className="ways-side is-then">
          <span className="glossary-label">{tr('Back then', 'Damals')}</span>
          <p>{entry.then}</p>
        </div>
        <div className="ways-side is-now">
          <span className="glossary-label">{tr('Today', 'Heute')}</span>
          <p>{entry.now}</p>
        </div>
      </div>

      {!revealed ? (
        <div className="ways-guess">
          <label htmlFor={sliderId} className="ways-question">
            {tr('What do you think: how much more sense does today’s way make?', 'Was meinst du: Wie viel sinnvoller ist es heute?')}
          </label>
          <div className="ways-meter">
            <input
              id={sliderId}
              type="range"
              min={-5}
              max={5}
              step={1}
              value={draft}
              onChange={(e) => setDraft(Number(e.target.value))}
              aria-valuetext={`${signed(draft)}: ${verdict(draft)}`}
              className="ways-slider"
            />
          </div>
          <div className="ways-ends" aria-hidden="true">
            <span>{tr('back then far better', 'früher viel besser')}</span>
            <span>{tr('same', 'gleich')}</span>
            <span>{tr('today far better', 'heute viel besser')}</span>
          </div>
          <p className="ways-draft" aria-live="polite">
            {tr('Your guess', 'Dein Tipp')}: <b>{signed(draft)}</b> · {verdict(draft)}
          </p>
          <div className="ways-buttons">
            <button onClick={() => onGuess(draft)} className="glossary-toggle is-on">
              {tr('Lock in & reveal', 'Tipp abgeben')}
            </button>
            <button onClick={() => onGuess(null)} className="glossary-remember">
              {tr('Just show me', 'Gleich aufdecken')}
            </button>
          </div>
        </div>
      ) : (
        <div className="ways-result">
          <div className="ways-meter" role="img" aria-label={`${tr('Sense-o-meter', 'Sinnvoll-Meter')}: ${signed(entry.score)}, ${verdict(entry.score)}`}>
            <div className="ways-bar">
              {typeof guess === 'number' && guess !== entry.score && <span className="ways-pin is-guess" style={{ left: pos(guess) }} />}
              <span className="ways-pin" style={{ left: pos(entry.score) }} />
            </div>
          </div>
          <div className="ways-ends" aria-hidden="true"><span>−5</span><span>0</span><span>+5</span></div>
          <p className="ways-verdict">
            <span className="ways-score">{signed(entry.score)}</span> {verdict(entry.score)}
          </p>
          {off !== null && (
            <p className="ways-feedback">
              {off === 0
                ? tr('Spot on! You guessed exactly right.', 'Volltreffer! Genau richtig getippt.')
                : off === 1
                  ? tr(`You guessed ${signed(guess as number)}, just one off.`, `Du hast ${signed(guess as number)} getippt, knapp daneben.`)
                  : tr(`You guessed ${signed(guess as number)}, ${off} off.`, `Du hast ${signed(guess as number)} getippt, ${off} daneben.`)}
            </p>
          )}
          <ul className="ways-reasons">
            {(Object.keys(entry.reasons) as WayReason[]).map((r) => (
              <li key={r}>
                <Arrows value={entry.reasons[r] as number} /> {REASON[r]}
                <span className="sr-only">: {reasonText(entry.reasons[r] as number)}</span>
              </li>
            ))}
          </ul>
          <p className="glossary-note">{entry.fact}</p>
          <dl className="glossary-say">
            <div>
            <dt>{entry.score > 0 ? tr('What was better back then', 'Was früher besser war') : entry.score < 0 ? tr('What is better today', 'Was heute besser ist') : tr('The other side', 'Die andere Seite')}</dt>
            <dd>{entry.flip}</dd>
            </div>
          </dl>
          <button onClick={() => onGuess(undefined)} className="glossary-remember ways-again">
            {tr('↺ Guess again', '↺ Nochmal raten')}
          </button>
        </div>
      )}
    </article>
  );
};

export const WaysSection: React.FC<{ focusDecade: string }> = ({ focusDecade }) => {
  const [filter, setFilter] = useState<WayFilter>('all');
  const [guesses, setGuesses] = useState<Guesses>(() => loadGuesses());

  const all = waysInOrder(focusDecade);
  const entries = all.filter((e) => matchesFilter(e, filter));
  const guessed = all.filter((e) => typeof guesses[e.id] === 'number');
  const close = guessed.filter((e) => Math.abs((guesses[e.id] as number) - e.score) <= 1).length;

  const setGuess = (id: string, g: number | null | undefined) =>
    setGuesses((prev) => {
      const next = { ...prev };
      if (g === undefined) delete next[id];
      else next[id] = g;
      saveGuesses(next);
      return next;
    });

  return (
    <div className="cookbook-paper ways-paper">
      <p className="cookbook-story">
        {tr(
          'How everyday things were done back then, how we do them today, and how much more sense today’s way makes on the sense-o-meter. Guess first, then reveal.',
          'Wie man Alltägliches früher gemacht hat, wie man es heute macht, und wie viel sinnvoller der heutige Weg auf dem Sinnvoll-Meter ist. Erst tippen, dann aufdecken.'
        )}
      </p>
      {guessed.length > 0 && (
        <p className="rm-eyebrow ways-stats" aria-live="polite">
          {tr(
            `You were right or one off on ${close} of ${guessed.length} guesses`,
            `Du lagst bei ${close} von ${guessed.length} Tipps richtig oder nur eins daneben`
          )}
        </p>
      )}
      <div className="glossary-topics" role="group" data-glide aria-label={tr('Filter', 'Filter')}>
        {FILTERS.map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)} aria-pressed={filter === f.id} className={`glossary-chip ${filter === f.id ? 'is-active' : ''}`}>
            {f.label}
          </button>
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {entries.map((e) => (
          <WayCard key={e.id} entry={e} guess={guesses[e.id]} onGuess={(g) => setGuess(e.id, g)} />
        ))}
      </div>
    </div>
  );
};
