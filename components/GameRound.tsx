import React, { useEffect, useState } from 'react';
import { dropDraft, useDraft } from '../lib/drafts';
import { tr } from '../lib/i18n';
import { vibrate } from '../lib/haptics';
import { celebrate } from '../lib/microFx';
import { playPop } from '../lib/uiSounds';
import { gas } from '../lib/speedo';
import { PER_ROUND, answerOwn, answerPicks, answerRound, nextQuestion, openCovers, playCoin, skipCovers, useGameYouth, type Question } from '../lib/gameYouth';
import type { YouthGame } from '../lib/youthGames';
import { AddFold } from './AddGame';
import { GameCover } from './GameCover';
import './gameYouth.css';

// One round of "What did you play back then?": six covers to tap, or, when all
// covers are through, a little question about one from the shelf. Asked after
// the landing (components/TopicCheck.tsx) and in the area (components/GameYouth.tsx).

/** Every question can be passed over (Marco, 2026-12-25: "Auswahl, eigene Eingabe oder Frage überspringen"). */
export const SkipButton: React.FC<{ onSkip: () => void }> = ({ onSkip }) => (
  <button
    type="button"
    data-quiet
    className="rm-gy-skip"
    onClick={() => {
      playPop();
      vibrate(10);
      onSkip();
    }}
  >
    {tr('Skip this question', 'Frage überspringen')} ›
  </button>
);
/** An answer in one's own words. */
export const OwnAnswer: React.FC<{ value: string; onChange: (text: string) => void }> = ({ value, onChange }) => (
  <input
    className="rm-gy-ownanswer"
    value={value}
    onChange={(e) => onChange(e.target.value)}
    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    enterKeyHint="done"
    maxLength={120}
    aria-label={tr('Your own answer', 'Eigene Antwort')}
    placeholder={tr('✎ Or write your own …', '✎ Oder selbst schreiben …')}
  />
);

export const CoverPick: React.FC<{ games: YouthGame[]; first: boolean; onDone: (tapped: string[]) => void }> = ({ games, first, onDone }) => {
  const [touched, setTapped] = useDraft<string[]>('covers/tapped', []);
  const tapped = touched.filter((id) => games.some((g) => g.id === id));
  const toggle = (id: string) => {
    const on = !tapped.includes(id);
    if (on) playCoin(tapped.length);
    else playPop();
    vibrate(on ? 25 : 10);
    setTapped(on ? [...tapped, id] : tapped.filter((t) => t !== id));
  };
  return (
    <div className="rm-gy-pick">
      <h2>{first ? tr('What did you love to play back then?', 'Was hast du früher gern gezockt?') : tr('And these? Did you play them?', 'Und die hier? Auch gezockt?')}</h2>
      <p>{tr('Tap everything you know from back then.', 'Tipp alles an, was du von damals kennst.')}</p>
      <div className="rm-gy-grid" role="group">
        {games.map((g) => (
          <button key={g.id} type="button" data-quiet className={`rm-gy-game${tapped.includes(g.id) ? ' is-on' : ''}`} aria-pressed={tapped.includes(g.id)} onClick={() => toggle(g.id)}>
            <GameCover wiki={g.wiki} title={g.title} genre={g.genre} />
            <strong>{g.title}</strong>
          </button>
        ))}
      </div>
      <AddFold label={tr('I remember another one', 'Mir fällt noch eins ein')} />
      <button
        type="button"
        data-quiet
        className="rm-gy-go"
        onClick={() => {
          answerRound(games, tapped);
          dropDraft('covers');
          gas('games');
          if (tapped.length) celebrate();
          playPop();
          onDone(tapped);
        }}
      >
        {tapped.length ? tr(`Onto the shelf (${tapped.length})`, `Ab ins Regal (${tapped.length})`) : tr('None of these', 'Keins davon')}
      </button>
      {!tapped.length && <SkipButton onSkip={() => { skipCovers(games); onDone([]); }} />}
    </div>
  );
};

export const LittleQuestion: React.FC<{ q: Question; onDone: () => void }> = ({ q, onDone }) => {
  const draft = `game-${q.game.id}-${q.kind}`;
  const [picked, setPicked] = useDraft<number[]>(`${draft}/picked`, []);
  const [own, setOwn] = useDraft(`${draft}/own`, '');
  // Under a long list nobody would find it.
  const long = q.options.length > 8;
  const n = picked.length + (own.trim() ? 1 : 0);
  const toggle = (i: number) => {
    const on = !picked.includes(i);
    if (on) playCoin(picked.length);
    else playPop();
    vibrate(on ? 25 : 10);
    setPicked(on ? [...picked, i] : picked.filter((p) => p !== i));
  };
  return (
    <div className="rm-gy-little">
      <div className="rm-gy-little-top">
        <GameCover wiki={q.game.wiki} title={q.game.title} genre={q.game.genre} />
        <div>
          <h2>{q.text}</h2>
          <span>{tr('More than one is fine.', 'Mehrere sind erlaubt.')}</span>
        </div>
      </div>
      {long && <OwnAnswer value={own} onChange={setOwn} />}
      <div className="rm-gy-options" role="group">
        {q.options.map((o, i) => (
          <button key={i} type="button" data-quiet aria-pressed={picked.includes(i)} className={picked.includes(i) ? 'is-on' : ''} onClick={() => toggle(i)}>
            {o}
            {q.kind === 'part' && <small>{q.game.parts[i][1]}</small>}
          </button>
        ))}
      </div>
      {!long && <OwnAnswer value={own} onChange={setOwn} />}
      {!n ? <SkipButton onSkip={() => { answerOwn(q.game.id, q.kind, ''); dropDraft(draft); onDone(); }} /> : <button
        type="button"
        data-quiet
        className="rm-gy-go"
        onClick={() => {
          answerPicks(q.game.id, q.kind, picked);
          dropDraft(draft);
          if (own.trim()) answerOwn(q.game.id, q.kind, own);
          gas('games');
          celebrate();
          playPop();
          onDone();
        }}
      >
        {tr(`Done (${n})`, `Fertig (${n})`)}
      </button>}
    </div>
  );
};

/** What is asked now, kept while it is answered. */
export function useRound(birthYear: number | null) {
  const s = useGameYouth();
  const make = (prefer: string[] = []) => {
    // Right after a round of covers comes a question about one of them.
    const q = nextQuestion(birthYear, prefer);
    const games = prefer.length && q ? [] : openCovers(birthYear).slice(0, PER_ROUND);
    return { games, q: games.length ? null : q, first: !Object.keys(s.games).length };
  };
  const [round, setRound] = useState(() => make());
  const [n, setN] = useState(0);
  const next = (prefer?: string[]) => {
    setRound(make(prefer));
    setN(n + 1);
  };
  // Put on the shelf elsewhere on the page meanwhile: no longer asked.
  const games = round.games.filter((g) => !(g.id in s.games));
  const over = round.games.length > 0 && !games.length;
  useEffect(() => {
    if (over) next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);
  return { round: { ...round, games }, n, next };
}
