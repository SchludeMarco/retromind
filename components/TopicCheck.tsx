import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CapturedMemory } from '../types';
import { tr } from '../lib/i18n';
import { vibrate } from '../lib/haptics';
import { celebrate } from '../lib/microFx';
import { gas } from '../lib/speedo';
import { hasGameYouth, playCoin } from '../lib/gameYouth';
import { answerPic } from '../lib/answerPics';
import { catalogFor, guessYear, questionText, type LifeQuestion } from '../lib/lifeQuestions';
import { playChime, playPop } from '../lib/uiSounds';
import { TOPICS, personalMemory, personalQuestion, quizFor, setTopic, skipPersonal, topicById, useTopic, type Place, type QuizQuestion, type Topic, type TopicId } from '../lib/topics';
import { AnswerThumb, CommonsPhoto, PicCredits } from './CommonsPic';
import { dropDraft, useDraft } from '../lib/drafts';
import { CoverPick, LittleQuestion, OwnAnswer, SkipButton, useRound } from './GameRound';
import { TourButton } from './TourButton';
import './blitzMission.css';
import './topicCheck.css';

// "What are you into right now?" (lib/topics.ts), in the frame
// of the lightning mission: twelve topics to tap, then three questions about
// the chosen one. The button at the top right leads straight to where the topic
// lives, RetroMind Gaming for example.

type Visit = (p: Place, e: React.MouseEvent<HTMLElement>) => void;
interface Props {
  /** Straight on with this one; null: ask first. */
  start: TopicId | null;
  birthYear: number | null;
  /** Where the time machine stands, for the questions about a year. */
  year: number;
  memories: CapturedMemory[];
  onSave: (memory: CapturedMemory) => void;
  onVisit: Visit;
  onMission: () => void;
  /** No time for questions: the quick tour (Marco, 2026-12-29). */
  onTour: () => void;
  onClose: () => void;
}

export const TopicCheck: React.FC<Props> = ({ start, onClose, onTour, ...rest }) => {
  const last = useTopic();
  const [at, setAt] = useState<{ topic: Topic; n: number } | null>(() => {
    const topic = topicById(start);
    return topic && { topic, n: 0 };
  });
  const [score, setScore] = useState<(boolean | null)[]>([]);
  const frame = useRef<HTMLDivElement>(null);
  // The greeting makes room (blitzMission.css).
  useEffect(() => {
    document.documentElement.classList.add('rm-mission-on');
    return () => document.documentElement.classList.remove('rm-mission-on');
  }, []);
  // In braces: scrollTo returns a promise in newer browsers, which is no clean-up.
  useEffect(() => {
    frame.current?.scrollTo({ top: 0 });
  }, [at, score.length]);

  const choose = (topic: Topic) => {
    playChime();
    celebrate();
    vibrate([30, 30, 60]);
    setTopic(topic.id);
    setScore([]);
    setAt({ topic, n: (at?.n ?? 0) + 1 });
  };
  const topic = at?.topic;
  const [hot] = topic?.places ?? [];

  return (
    <div ref={frame} className={`rm-mission rm-topic${topic?.id === 'gaming' ? ' rm-gy-check' : ''}`} role="group" aria-label={topic?.name ?? tr('Your topic', 'Dein Thema')} style={{ ['--tc' as string]: topic?.color ?? '#ff4fd8' }}>
      <div className="rm-mission-head">
        <span className="rm-mission-kicker">{topic?.icon ?? '✨'} <span>{topic?.name ?? tr('Your topic', 'Dein Thema')}</span></span>
        {hot && (
          <button type="button" className="rm-topic-hot" onClick={(e) => rest.onVisit(hot, e)}>
            <span aria-hidden="true">{hot.icon}</span> {hot.label}
          </button>
        )}
        <button type="button" className={`rm-mission-x${topic ? '' : ' rm-topic-out'}`} onClick={onClose} aria-label={topic ? tr('Close', 'Schließen') : undefined}>
          {!topic && <span>{tr('Straight to the room', 'Direkt in die Stube')}</span>}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
      </div>
      {!at && (
        <div className="rm-mission-card">
          <h2>{tr('What are you into right now?', 'Was interessiert dich gerade am meisten?')}</h2>
          <div className="rm-topic-grid">
            {TOPICS.map((t, i) => (
              <button key={t.id} type="button" data-quiet className={`rm-topic-tile${last?.id === t.id ? ' is-last' : ''}`} style={{ ['--tc' as string]: t.color, ['--i' as string]: i }} onClick={() => choose(t)}>
                <i aria-hidden="true">{t.icon}</i>
                <strong>{t.name}</strong>
                {last?.id === t.id && <small>{tr('Last time', 'Zuletzt')}</small>}
              </button>
            ))}
          </div>
          <TourButton small onClick={onTour} />
        </div>
      )}
      {at && (
        <Round
          key={at.n}
          {...rest}
          topic={at.topic}
          score={score}
          onScore={(hit) => setScore((s) => [...s, hit])}
          onAgain={() => { setScore([]); setAt({ ...at, n: at.n + 1 }); }}
          onOther={() => { setScore([]); setAt(null); }}
          onClose={onClose}
        />
      )}
    </div>
  );
};

type Step = { kind: 'covers' } | { kind: 'life'; q: LifeQuestion } | { kind: 'quiz'; q: QuizQuestion };

const Round: React.FC<Omit<Props, 'start' | 'onTour'> & { topic: Topic; score: (boolean | null)[]; onScore: (hit: boolean | null) => void; onAgain: () => void; onOther: () => void }> = ({
  topic, birthYear, year, memories, onSave, onVisit, onMission, onClose, score, onScore, onAgain, onOther,
}) => {
  const games = useRound(birthYear);
  // One about oneself, two to guess. Decided once, answers arriving don't change it.
  const [steps, setSteps] = useState<Step[]>(() => {
    const covers = topic.id === 'gaming' && hasGameYouth(birthYear) && (games.round.games.length > 0 || !!games.round.q);
    const life = covers ? null : personalQuestion(topic, birthYear, memories);
    const first: Step[] = covers ? [{ kind: 'covers' }] : life ? [{ kind: 'life', q: life }] : [];
    return [...first, ...quizFor(topic.id, 3 - first.length, year).map((q): Step => ({ kind: 'quiz', q }))];
  });
  const at = score.length;
  // Right after the covers a little question about one that was tapped.
  const coversDone = (tapped: string[]) => {
    if (tapped.length) {
      games.next(tapped);
      setSteps([...steps.slice(0, at + 1), { kind: 'covers' }, ...steps.slice(at + 1)]);
    }
    onScore(null);
  };
  const step = steps[at];
  const over = !step;
  useEffect(() => {
    if (!over) return;
    gas('topic');
    playChime();
    celebrate();
  }, [over]);
  const guessed = score.filter((s) => s !== null);
  const right = guessed.filter(Boolean).length;
  const verdict = !guessed.length ? tr('Pit stop!', 'Boxenstopp!') : right === guessed.length ? tr('Full throttle!', 'Volle Power!') : right > 0 ? tr('Good run!', 'Guter Lauf!') : tr('Hang in there!', 'Dranbleiben!');

  return (
    <>
      {!over && (
        <span className="rm-mission-lamps" role="img" aria-label={tr(`Question ${at + 1} of ${steps.length}`, `Frage ${at + 1} von ${steps.length}`)}>
          {steps.map((_, i) => <i key={i} className={i < at ? (score[i] === false ? 'is-wrong' : score[i] ? 'is-right' : 'is-done') : i === at ? 'is-now' : ''} />)}
        </span>
      )}
      {step?.kind === 'covers' && (games.round.games.length > 0
        ? <CoverPick key={games.n} games={games.round.games} first={games.round.first} onDone={coversDone} />
        : games.round.q && <LittleQuestion key={games.n} q={games.round.q} onDone={() => onScore(null)} />)}
      {step?.kind === 'life' && <Personal key={at} q={step.q} birthYear={birthYear} onDone={(picks) => { if (picks.length) onSave(personalMemory(step.q, birthYear, picks)); else skipPersonal(step.q); onScore(null); }} />}
      {step?.kind === 'quiz' && <Quiz key={at} q={step.q} last={at + 1 === steps.length} onDone={onScore} />}
      {over && (
        <div className="rm-mission-card is-end" role="status">
          <h2>{verdict}</h2>
          {guessed.length > 0 && <p>{tr(`${right} of ${guessed.length} right`, `${right} von ${guessed.length} richtig`)}</p>}
          <button type="button" className="rm-mission-next" onClick={onAgain}>
            <small>{tr('Keep going', 'Weiter geht’s')}</small>
            <strong><span aria-hidden="true">{topic.icon}</span> {tr(`More ${topic.name}`, `Mehr ${topic.name}`)}</strong>
          </button>
          <div className="rm-topic-doors">
            {topic.places.map((p) => (
              <button key={p.label} type="button" onClick={(e) => onVisit(p, e)}><span aria-hidden="true">{p.icon}</span> {p.label}</button>
            ))}
            <button type="button" onClick={onOther}><span aria-hidden="true">✨</span> {tr('Another topic', 'Anderes Thema')}</button>
            <button type="button" onClick={onMission}><span aria-hidden="true">⚡</span> {tr('Lightning mission', 'Blitz-Mission')}</button>
          </div>
          <button type="button" className="rm-mission-room" onClick={onClose}>{tr('Look around the room', 'Im Zimmer umsehen')}</button>
        </div>
      )}
    </>
  );
};

/** About oneself: tap what fits; it goes into the memory book. */
const Personal: React.FC<{ q: LifeQuestion; birthYear: number | null; onDone: (picks: string[]) => void }> = ({ q, birthYear, onDone }) => {
  const options = useMemo(() => catalogFor(q, guessYear(q, birthYear), false, 8), [q, birthYear]);
  const draft = `topic-${q.id}`;
  const [picks, setPicks] = useDraft<string[]>(`${draft}/picks`, []);
  const [own, setOwn] = useDraft(`${draft}/own`, '');
  const all = [...picks, own.trim()].filter(Boolean);
  const toggle = (o: string) => {
    const on = !picks.includes(o);
    if (on) playCoin(picks.length);
    else playPop();
    vibrate(on ? 25 : 10);
    if (on && !q.multi) setOwn('');
    setPicks(!on ? picks.filter((p) => p !== o) : q.multi ? [...picks, o] : [o]);
  };
  return (
    <div className="rm-mission-card">
      <h2>{questionText(q)}</h2>
      <div className="rm-topic-chips" role="group">
        {options.map((o) => (
          <button key={o} type="button" data-quiet className={answerPic(o) ? 'rm-has-pic' : undefined} aria-pressed={picks.includes(o)} onClick={() => toggle(o)}><AnswerThumb label={o} />{o}</button>
        ))}
      </div>
      <OwnAnswer
        value={own}
        onChange={(text) => {
          setOwn(text);
          // One answer only: one's own words take the place of the pick.
          if (text.trim() && !q.multi) setPicks([]);
        }}
      />
      {!all.length ? <SkipButton onSkip={() => { dropDraft(draft); onDone([]); }} /> : (
        <button
          type="button"
          data-quiet
          className="rm-topic-go"
          onClick={() => {
            celebrate();
            playPop();
            dropDraft(draft);
            onDone(all);
          }}
        >
          {tr('Into my memory book', 'Ins Erinnerungsbuch')}
        </button>
      )}
      <PicCredits labels={options} />
    </div>
  );
};

const Quiz: React.FC<{ q: QuizQuestion; last: boolean; onDone: (hit: boolean | null) => void }> = ({ q, last, onDone }) => {
  const [tapped, setTapped] = useState<number | null>(null);
  const hit = tapped === q.right;
  const tap = (i: number) => {
    if (tapped !== null) return;
    setTapped(i);
    if (i === q.right) {
      playChime();
      celebrate();
      vibrate([30, 30, 90]);
    } else {
      playPop();
      vibrate(160);
    }
  };
  return (
    <div className="rm-mission-card">
      <h2>{q.text}</h2>
      {q.options.map((o, i) => (
        <button
          key={i}
          type="button"
          data-quiet
          className={`rm-mission-option${tapped === null ? '' : i === q.right ? ' is-right' : i === tapped ? ' is-wrong' : ' is-off'}`}
          aria-disabled={tapped !== null}
          onClick={() => tap(i)}
        >
          <span aria-hidden="true">{tapped === null ? 'ABC'[i] : i === q.right ? '✔' : i === tapped ? '✖' : 'ABC'[i]}</span>
          <span>{o}</span>
        </button>
      ))}
      <div role="status">
        {tapped !== null && <p className="rm-topic-fact"><b>{hit ? tr('Right!', 'Richtig!') : tr('Not quite.', 'Knapp daneben.')}</b> {q.fact}</p>}
      </div>
      {tapped !== null && q.photo && <CommonsPhoto file={q.photo} />}
      {tapped === null ? <SkipButton onSkip={() => onDone(null)} /> : (
        <button type="button" className="rm-topic-go" onClick={() => onDone(hit)}>{last ? tr('To the finish', 'Ab ins Ziel') : tr('Next question', 'Nächste Frage')} ›</button>
      )}
    </div>
  );
};
