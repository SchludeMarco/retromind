import React, { useEffect, useState } from 'react';
import { tr } from '../lib/i18n';
import { vibrate } from '../lib/haptics';
import { celebrate } from '../lib/microFx';
import { playPop } from '../lib/uiSounds';
import { gas } from '../lib/speedo';
import { PER_ROUND, answerPicks, answerRound, nextQuestion, openCovers, playCoin, useGameYouth, type Question } from '../lib/gameYouth';
import type { YouthGame } from '../lib/youthGames';
import { AddFold } from './AddGame';
import { GameCover } from './GameCover';
import './gameYouth.css';

// One round of "What did you play back then?": six covers to tap, or, when all
// covers are through, a little question about one from the shelf. Asked after
// the landing (components/TopicCheck.tsx) and in the area (components/GameYouth.tsx).

export const CoverPick: React.FC<{ games: YouthGame[]; first: boolean; onDone: (tapped: string[]) => void }> = ({ games, first, onDone }) => {
  const [touched, setTapped] = useState<string[]>([]);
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
          gas('games');
          if (tapped.length) celebrate();
          playPop();
          onDone(tapped);
        }}
      >
        {tapped.length ? tr(`Onto the shelf (${tapped.length})`, `Ab ins Regal (${tapped.length})`) : tr('None of these', 'Keins davon')}
      </button>
    </div>
  );
};

export const LittleQuestion: React.FC<{ q: Question; onDone: () => void }> = ({ q, onDone }) => {
  const [picked, setPicked] = useState<number[]>([]);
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
      <div className="rm-gy-options" role="group">
        {q.options.map((o, i) => (
          <button key={i} type="button" data-quiet aria-pressed={picked.includes(i)} className={picked.includes(i) ? 'is-on' : ''} onClick={() => toggle(i)}>
            {o}
            {q.kind === 'part' && <small>{q.game.parts[i][1]}</small>}
          </button>
        ))}
      </div>
      <button
        type="button"
        data-quiet
        className="rm-gy-go"
        disabled={!picked.length}
        onClick={() => {
          answerPicks(q.game.id, q.kind, picked);
          gas('games');
          celebrate();
          playPop();
          onDone();
        }}
      >
        {picked.length ? tr(`Done (${picked.length})`, `Fertig (${picked.length})`) : tr('Tap your answers', 'Tipp deine Antworten an')}
      </button>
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
