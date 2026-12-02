import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { CapturedMemory, GoogleUser, UserProfile } from '../types';
import { GoogleAuthStatus } from '../hooks/useGoogleAuth';
import { tr, LOCALE } from '../lib/i18n';
import { playChime } from '../lib/uiSounds';
import { playRewind, REWIND_SECONDS } from '../lib/clockSounds';
import { MantelClock } from './MantelClock';
import { FavoriteBands } from './FavoriteBands';
import { AnswerBack, QuestionCard } from './LifeQuestions';
import { decadeOfYear, questionById as lifeById } from '../lib/lifeQuestions';
import {
  Answer, Ctx, INTERVIEW_CHAPTERS, InterviewChapter, InterviewQuestion, answerOf, chapterNumber,
  chapterProgress, chapterSpan, chapterTitle, isAnswered, ivMemoryId, nextOpen, onAnswers,
  questionByIdIv, readAnswers, visibleQuestions, writeAnswer,
} from '../lib/interview';
import './lifeQuestions.css';
import './interview.css';

// "Das Lebensinterview" (Marco, 2026-12-02): the time travel as one guided
// interview. One question per screen, in the dark clock room of the time
// machine; every few answers a short stop in the year of your answers, at
// the end of a chapter a look back. The questions are lib/interview.ts.

const SpeechRecognitionImpl: any =
  typeof window !== 'undefined' ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : undefined;

const todayIso = () => new Date().toISOString().slice(0, 10);

export function useInterviewAnswers() {
  const raw = useSyncExternalStore(onAnswers, () => localStorage.getItem('retromind.interview') || '{}');
  return useMemo(() => readAnswers(), [raw]);
}

type Screen =
  | { kind: 'q'; id: string }
  | { kind: 'stop'; memory: CapturedMemory; next: string | null; arrive?: boolean }
  | { kind: 'chapterEnd'; chapter: InterviewChapter; next: string | null }
  | { kind: 'overview' }
  | { kind: 'end' };

export interface InterviewProps {
  profile: UserProfile;
  onProfile: (patch: Partial<UserProfile>) => void;
  memories: CapturedMemory[];
  onSaveMemory: (m: CapturedMemory) => void;
  /** false before name and birthday are known: then it starts with them. */
  verified: boolean;
  onVerified: (name: string, birthDate: string) => void;
  googleStatus: GoogleAuthStatus;
  googleUser: GoogleUser | null;
  onGoogleSignIn: () => void;
  /** "Later" (only once name and birthday are known). */
  onClose: () => void;
  onTravelYear: (year: number) => void;
  /** Open the overview instead of the next question. */
  startWithOverview?: boolean;
  /** false while the welcome screen still covers it. */
  revealed?: boolean;
}

export const Interview: React.FC<InterviewProps> = (props) => {
  const { profile, onProfile, memories, onSaveMemory, verified, onVerified, onClose, onTravelYear, revealed = true } = props;
  const answers = useInterviewAnswers();
  const birthYear = /^\d{4}/.test(profile.birthDate) ? Number(profile.birthDate.slice(0, 4)) : null;
  const ctx: Ctx = { profile, birthYear, answers, memories };
  const [screen, setScreen] = useState<Screen>(() => {
    if (!verified) return { kind: 'q', id: 'name' };
    if (props.startWithOverview) return { kind: 'overview' };
    const n = nextOpen(ctx);
    return n ? { kind: 'q', id: n.id } : { kind: 'overview' };
  });
  const [history, setHistory] = useState<string[]>([]);
  const [rewinding, setRewinding] = useState(false);
  const told = useRef(0);
  const lastLife = useRef<CapturedMemory | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    boxRef.current?.scrollTo({ top: 0 });
    boxRef.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }, [screen]);

  const current = screen.kind === 'q' ? questionByIdIv(screen.id) : undefined;

  // After an answer: the next open question, with a stop every four answers
  // and a look back at the end of a chapter.
  const advance = (from: InterviewQuestion, c: Ctx) => {
    told.current += 1;
    setHistory((h) => [...h, from.id]);
    const next = nextOpen(c, from.id);
    if (!next) return setScreen(from.chapter === 'arrive' ? arriveStop(c, null) : { kind: 'chapterEnd', chapter: from.chapter, next: null });
    if (next.chapter !== from.chapter) {
      if (from.chapter === 'arrive') return setScreen(arriveStop(c, next.id));
      return setScreen({ kind: 'chapterEnd', chapter: from.chapter, next: next.id });
    }
    if (told.current % 4 === 0 && lastLife.current?.year) {
      const memory = lastLife.current;
      lastLife.current = null;
      return setScreen({ kind: 'stop', memory, next: next.id });
    }
    setScreen({ kind: 'q', id: next.id });
  };

  // The first stop after "Ankommen": the decade you were a child in (what
  // "Deine Zeit" used to show).
  const arriveStop = (c: Ctx, next: string | null): Screen => {
    const year = (c.birthYear ?? 1975) + 8;
    const where = c.answers.grewUp?.extra?.trim();
    return {
      kind: 'stop',
      arrive: true,
      next,
      memory: { id: 'arrive', kind: 'note', decade: decadeOfYear(year), term: where ? tr(`your childhood in ${where}`, `deine Kindheit in ${where}`) : tr('your childhood', 'deine Kindheit'), prompt: '', answer: '', year, createdAt: 0 },
    };
  };

  const saveAnswer = (q: InterviewQuestion, a: Answer | null, memoryText?: string) => {
    writeAnswer(q.id, a);
    if (memoryText) {
      const age = q.chapter === 'child' ? 8 : q.chapter === 'teen' ? 15 : 6;
      const old = memories.find((m) => m.id === ivMemoryId(q.id));
      onSaveMemory({
        id: ivMemoryId(q.id),
        kind: 'note',
        decade: decadeOfYear((birthYear ?? 1975) + age),
        term: `${tr('Interview', 'Interview')} · ${chapterTitle(q.chapter)}`,
        prompt: q.q(ctx),
        answer: memoryText,
        createdAt: old?.createdAt ?? Date.now(),
      });
    }
    playChime();
    const nextAnswers = { ...answers };
    if (a) nextAnswers[q.id] = a;
    advance(q, { ...ctx, answers: nextAnswers });
  };

  const skip = (q: InterviewQuestion) => {
    writeAnswer(q.id, { v: '', skipped: true, at: Date.now() });
    advance(q, { ...ctx, answers: { ...answers, [q.id]: { v: '', skipped: true, at: Date.now() } } });
  };

  const back = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setScreen({ kind: 'q', id: prev });
  };

  // --- the frame -------------------------------------------------------------
  const chapter: InterviewChapter | null =
    screen.kind === 'q' ? current?.chapter ?? null : screen.kind === 'chapterEnd' ? screen.chapter : null;
  const progress = chapter ? chapterProgress(chapter, ctx) : null;
  const list = chapter ? visibleQuestions(ctx).filter((q) => q.chapter === chapter) : [];
  const pos = current ? list.findIndex((q) => q.id === current.id) + 1 : 0;

  return (
    <div ref={boxRef} className="rm-iv rm-night-room" role="dialog" aria-modal="true" aria-label={tr('Your life interview', 'Dein Lebensinterview')}>
      <div className="grainy-bg" />
      <div className="rm-iv-inner">
        <div className="rm-iv-top">
          <span className="rm-iv-where">
            {chapter
              ? tr(`Chapter ${chapterNumber(chapter)} · ${chapterTitle(chapter)}`, `Kapitel ${chapterNumber(chapter)} · ${chapterTitle(chapter)}`)
              : tr('Your life interview', 'Dein Lebensinterview')}
            {current && pos > 0 && <> · {tr(`${pos} of ${list.length}`, `${pos} von ${list.length}`)}</>}
          </span>
          <span className="rm-iv-links">
            {verified && screen.kind !== 'overview' && (
              <button type="button" onClick={() => setScreen({ kind: 'overview' })}>{tr('Overview', 'Übersicht')}</button>
            )}
            {verified && <button type="button" onClick={onClose}>{tr('Continue later', 'Später weiter')}</button>}
          </span>
        </div>
        {chapter && progress && screen.kind === 'q' && (
          <div className="rm-iv-meter" aria-hidden="true">
            {list.map((q, i) => <i key={q.id} className={isAnswered(q, ctx) ? 'is-on' : i === pos - 1 ? 'is-now' : ''} />)}
          </div>
        )}

        {current && (current.kind === 'name' || current.kind === 'date') && revealed && (
          <div className="rm-iv-clock"><MantelClock className="w-full h-full" rewinding={rewinding} /></div>
        )}

        {screen.kind === 'q' && current && (
          <QuestionScreen
            key={current.id}
            q={current}
            ctx={ctx}
            {...props}
            canBack={history.length > 0}
            onBack={back}
            onSkip={() => skip(current)}
            rewinding={rewinding}
            onSave={(a, memoryText, patch) => {
              if (patch) onProfile(patch);
              if (current.kind === 'date' && !verified) {
                const name = (patch?.name ?? profile.name).trim();
                const birthDate = patch?.birthDate ?? profile.birthDate;
                const go = () => {
                  setRewinding(false);
                  onVerified(name, birthDate);
                  const c = { ...ctx, profile: { ...profile, name, birthDate } };
                  told.current += 1;
                  setHistory((h) => [...h, current.id]);
                  const next = nextOpen(c, current.id);
                  setScreen(next ? { kind: 'q', id: next.id } : { kind: 'overview' });
                };
                if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
                setRewinding(true);
                playRewind();
                window.setTimeout(go, REWIND_SECONDS * 1000);
                return;
              }
              if (current.kind === 'name' || current.kind === 'date') {
                const c = { ...ctx, profile: { ...profile, ...patch } };
                setHistory((h) => [...h, current.id]);
                const next = nextOpen(c, current.id);
                return setScreen(next ? { kind: 'q', id: next.id } : { kind: 'overview' });
              }
              saveAnswer(current, a, memoryText);
            }}
            onLifeSaved={(m) => {
              onSaveMemory(m);
              lastLife.current = m;
              writeAnswer(current.id, null);
              playChime();
              const rest = { ...answers };
              delete rest[current.id];
              advance(current, { ...ctx, answers: rest, memories: [...memories.filter((x) => x.id !== m.id), m] });
            }}
          />
        )}

        {screen.kind === 'stop' && (
          <div className="rm-iv-card">
            <p className="rm-gate-eyebrow">{screen.arrive ? tr('Your time', 'Deine Zeit') : tr('A short stop', 'Kurzer Halt')}</p>
            <h2 className="rm-iv-q" tabIndex={-1}>
              {screen.arrive
                ? tr(`The time machine takes you to ${screen.memory.term}.`, `Die Zeitmaschine bringt dich in ${screen.memory.term}.`)
                : tr(`The time machine stops in ${screen.memory.year}.`, `Die Zeitmaschine hält in ${screen.memory.year}.`)}
            </h2>
            <AnswerBack
              memory={screen.memory}
              q={screen.memory.id.startsWith('lq-') ? lifeById(screen.memory.id.slice(3)) : undefined}
              noBrick={screen.arrive}
              nextLabel={screen.next ? tr('Continue the interview →', 'Weiter im Interview →') : tr('Done for now', 'Fertig für heute')}
              onNext={() => setScreen(screen.next ? { kind: 'q', id: screen.next } : { kind: 'end' })}
              travelLabel={tr(`Off to the living room of ${screen.memory.year}`, `Ab in die Stube von ${screen.memory.year}`)}
              onTravel={verified ? (y) => { onClose(); onTravelYear(y); } : undefined}
            />
          </div>
        )}

        {screen.kind === 'chapterEnd' && (
          <ChapterEnd
            chapter={screen.chapter}
            ctx={ctx}
            onNext={() => setScreen(screen.next ? { kind: 'q', id: screen.next } : { kind: 'end' })}
            hasNext={!!screen.next}
            onLater={onClose}
          />
        )}

        {screen.kind === 'overview' && (
          <Overview
            ctx={ctx}
            onOpen={(id) => setScreen({ kind: 'q', id })}
            onLater={onClose}
          />
        )}

        {screen.kind === 'end' && (
          <div className="rm-iv-card">
            <p className="rm-gate-eyebrow">{tr('For now', 'Fürs Erste')}</p>
            <h2 className="rm-iv-q" tabIndex={-1}>{tr('Your childhood and youth are told.', 'Deine Kindheit und Jugend sind erzählt.')}</h2>
            <p className="rm-iv-hint">
              {tr(
                'The chapters Young years, Later on and Today are on their way. Until then your answers are in your memory book and on your life line, and the living room is waiting.',
                'Die Kapitel Junge Jahre, Später und Heute sind unterwegs. Bis dahin stehen deine Antworten im Erinnerungsbuch und in der Lebensleiste, und die Stube wartet auf dich.'
              )}
            </p>
            <div className="rm-iv-actions">
              <button type="button" className="rm-lq-go" onClick={onClose}>{tr('To the living room', 'Ab in die Stube')}</button>
              <button type="button" className="rm-lq-skip" onClick={() => setScreen({ kind: 'overview' })}>{tr('Overview', 'Übersicht')}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// --- one question --------------------------------------------------------------

const QuestionScreen: React.FC<InterviewProps & {
  q: InterviewQuestion;
  ctx: Ctx;
  canBack: boolean;
  onBack: () => void;
  onSkip: () => void;
  rewinding: boolean;
  onSave: (a: Answer | null, memoryText?: string, patch?: Partial<UserProfile>) => void;
  onLifeSaved: (m: CapturedMemory) => void;
}> = ({ q, ctx, canBack, onBack, onSkip, rewinding, onSave, onLifeSaved, profile, onProfile, googleStatus, googleUser, onGoogleSignIn }) => {
  const prev = ctx.answers[q.id];
  const [text, setText] = useState(() =>
    q.kind === 'name' ? profile.name || googleUser?.name || '' : q.kind === 'date' ? profile.birthDate : prev && !prev.skipped && q.kind === 'text' ? prev.v : ''
  );
  const [opt, setOpt] = useState<string | null>(prev?.opt ?? null);
  const [extra, setExtra] = useState(prev?.extra ?? '');
  const [multi, setMulti] = useState<string[]>(q.kind === 'multi' ? profile.interests : []);
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);
  useEffect(() => {
    if (q.kind === 'name' && googleUser && !text) setText(googleUser.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleUser]);
  const options = q.options?.(ctx) ?? [];
  const ref = q.ref?.(ctx);
  const hint = q.hint?.(ctx);
  const title = q.q(ctx);
  const inputId = `rm-iv-${q.id}`;

  const listen = () => {
    if (!SpeechRecognitionImpl) return;
    if (listening) return recRef.current?.stop();
    const rec = new SpeechRecognitionImpl();
    rec.lang = LOCALE;
    rec.interimResults = false;
    rec.onresult = (e: any) => setText(Array.from(e.results).map((r: any) => r[0].transcript).join(' '));
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const ready =
    q.kind === 'name' ? !!text.trim()
      : q.kind === 'date' ? /^\d{4}-\d{2}-\d{2}$/.test(text) && text <= todayIso()
      : q.kind === 'chips' ? !!opt || !!extra.trim()
      : q.kind === 'multi' ? multi.length > 0
      : q.kind === 'bands' ? profile.favoriteArtists.length > 0
      : !!text.trim();

  const go = () => {
    if (!ready || rewinding) return;
    const at = Date.now();
    if (q.kind === 'name') return onSave(null, undefined, { name: text.trim() });
    if (q.kind === 'date') return onSave(null, undefined, { birthDate: text });
    if (q.kind === 'chips') {
      const label = options.find((x) => x.id === opt)?.label ?? '';
      const v = label || extra.trim();
      return onSave({ v, opt: opt ?? undefined, extra: extra.trim() || undefined, at }, [label, extra.trim()].filter(Boolean).join(' · '));
    }
    if (q.kind === 'multi') {
      const v = multi.map((id) => options.find((x) => x.id === id)?.label ?? id).join(', ');
      return onSave({ v, at }, undefined, { interests: multi });
    }
    if (q.kind === 'bands') return onSave({ v: profile.favoriteArtists.join(', '), at });
    onSave({ v: text.trim(), at }, text.trim());
  };

  const life = q.life ? lifeById(q.life) : undefined;
  const lifeSaved = life ? ctx.memories.find((m) => m.id === `lq-${life.id}`) : undefined;

  return (
    <div className="rm-iv-card">
      {ref && <p className="rm-iv-ref">{ref}</p>}
      <h2 className="rm-iv-q" tabIndex={-1} id={`${inputId}-q`}>{title}</h2>
      {hint && <p className="rm-iv-hint">{hint}</p>}

      {life ? (
        <QuestionCard
          key={life.id}
          q={life}
          title={title}
          bare
          birthYear={ctx.birthYear}
          saved={lifeSaved}
          onSaved={onLifeSaved}
          goLabel={tr('Next →', 'Weiter →')}
          onSkip={onSkip}
          skipLabel={tr('Skip', 'Überspringen')}
        />
      ) : (
        <>
          {q.kind === 'name' && (
            <>
              <label htmlFor={inputId} className="sr-only">{title}</label>
              <input id={inputId} className="rm-iv-input" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} autoComplete="given-name" placeholder={tr('Your first name', 'Dein Vorname')} />
              {(googleStatus === 'signed_out' || googleStatus === 'error') && (
                <button type="button" className="rm-iv-google" onClick={onGoogleSignIn}>
                  {tr('Or sign in with Google (optional, backs up your journey)', 'Oder mit Google anmelden (freiwillig, sichert deine Reise)')}
                </button>
              )}
            </>
          )}
          {q.kind === 'date' && (
            <>
              <label htmlFor={inputId} className="sr-only">{title}</label>
              <input id={inputId} type="date" className="rm-iv-input" value={text} max={todayIso()} min="1920-01-01" onChange={(e) => setText(e.target.value)} />
              {/^\d{4}/.test(text) && <p className="rm-iv-hint">{tr(`Off to ${text.slice(0, 4)}.`, `Auf nach ${text.slice(0, 4)}.`)}</p>}
            </>
          )}
          {(q.kind === 'chips' || q.kind === 'multi') && (
            <div className="rm-lq-chips" role="group" aria-labelledby={`${inputId}-q`}>
              {options.map((x) => {
                const on = q.kind === 'multi' ? multi.includes(x.id) : opt === x.id;
                return (
                  <button
                    key={x.id}
                    type="button"
                    aria-pressed={on}
                    className={`rm-lq-chip ${on ? 'is-on' : ''}`}
                    onClick={() => (q.kind === 'multi' ? setMulti((m) => (m.includes(x.id) ? m.filter((y) => y !== x.id) : [...m, x.id])) : setOpt(on ? null : x.id))}
                  >
                    {x.label}
                  </button>
                );
              })}
            </div>
          )}
          {q.kind === 'chips' && q.extra && (
            <div className="rm-iv-extra">
              <label htmlFor={`${inputId}-extra`}>{q.extra.label()}</label>
              <input id={`${inputId}-extra`} className="rm-iv-input" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder={q.extra.placeholder()} maxLength={80} />
            </div>
          )}
          {q.kind === 'text' && (
            <div className="rm-lq-own">
              <label htmlFor={inputId} className="sr-only">{title}</label>
              <input id={inputId} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder={tr('A few words are enough …', 'Ein paar Worte genügen …')} maxLength={300} />
              {SpeechRecognitionImpl && (
                <button type="button" onClick={listen} aria-pressed={listening} className={`rm-lq-mic ${listening ? 'is-on' : ''}`} aria-label={tr('Speak your answer', 'Antwort sprechen')}>🎙</button>
              )}
            </div>
          )}
          {q.kind === 'bands' && (
            <div className="rm-iv-bands">
              <FavoriteBands
                inputId={inputId}
                artists={profile.favoriteArtists}
                onChange={(favoriteArtists) => onProfile({ favoriteArtists })}
                birthDate={profile.birthDate}
                notMine={profile.notMine ?? []}
                onNotMineChange={(notMine) => onProfile({ notMine })}
              />
            </div>
          )}
          <div className="rm-iv-actions">
            <button type="button" className="rm-lq-go" onClick={go} disabled={!ready || rewinding}>
              {q.kind === 'date' && !rewinding ? tr('Set the clock →', 'Uhr zurückdrehen →') : rewinding ? tr('The clock turns back …', 'Die Uhr dreht zurück …') : tr('Next →', 'Weiter →')}
            </button>
            {!q.required && <button type="button" className="rm-lq-skip" onClick={onSkip}>{tr('Skip', 'Überspringen')}</button>}
          </div>
        </>
      )}
      {canBack && (
        <button type="button" className="rm-iv-back" onClick={onBack}>← {tr('Back', 'Zurück')}</button>
      )}
    </div>
  );
};

// --- a chapter told ------------------------------------------------------------------

const ChapterEnd: React.FC<{ chapter: InterviewChapter; ctx: Ctx; hasNext: boolean; onNext: () => void; onLater: () => void }> = ({ chapter, ctx, hasNext, onNext, onLater }) => {
  const list = visibleQuestions(ctx).filter((q) => q.chapter === chapter);
  const lines = list.map((q) => [q, answerOf(ctx, q.id)] as const).filter(([, v]) => !!v);
  const nextChapter = INTERVIEW_CHAPTERS[INTERVIEW_CHAPTERS.indexOf(chapter) + 1];
  return (
    <div className="rm-iv-card">
      <p className="rm-gate-eyebrow">{tr(`Chapter ${chapterNumber(chapter)} told`, `Kapitel ${chapterNumber(chapter)} erzählt`)}</p>
      <h2 className="rm-iv-q" tabIndex={-1}>{chapterTitle(chapter)} {chapterSpan(chapter, ctx.birthYear)}</h2>
      <ul className="rm-iv-told">
        {lines.map(([q, v]) => (
          <li key={q.id}><span>{q.q(ctx)}</span><b>{v}</b></li>
        ))}
      </ul>
      <p className="rm-iv-hint">{tr('All of it is in your memory book now.', 'Das alles steht jetzt in deinem Erinnerungsbuch.')}</p>
      <div className="rm-iv-actions">
        <button type="button" className="rm-lq-go" onClick={onNext}>
          {hasNext && nextChapter ? tr(`On to chapter ${chapterNumber(nextChapter)}: ${chapterTitle(nextChapter)} →`, `Weiter mit Kapitel ${chapterNumber(nextChapter)}: ${chapterTitle(nextChapter)} →`) : tr('Next →', 'Weiter →')}
        </button>
        <button type="button" className="rm-lq-skip" onClick={onLater}>{tr('Take a break in the living room', 'Pause in der Stube')}</button>
      </div>
    </div>
  );
};

// --- where you are --------------------------------------------------------------------

const Overview: React.FC<{ ctx: Ctx; onOpen: (id: string) => void; onLater: () => void }> = ({ ctx, onOpen, onLater }) => {
  const next = nextOpen(ctx);
  return (
    <div className="rm-iv-card">
      <p className="rm-gate-eyebrow">{tr('Your life interview', 'Dein Lebensinterview')}</p>
      <h2 className="rm-iv-q" tabIndex={-1}>{tr('Where you are', 'Wo du stehst')}</h2>
      <ol className="rm-iv-chapters">
        {INTERVIEW_CHAPTERS.map((ch) => {
          const { done, total } = chapterProgress(ch, ctx);
          const list = visibleQuestions(ctx).filter((q) => q.chapter === ch);
          const open = list.find((q) => !isAnswered(q, ctx));
          const isNow = next?.chapter === ch;
          return (
            <li key={ch}>
              <button type="button" className={`rm-iv-chapter ${isNow ? 'is-now' : ''}`} onClick={() => onOpen((open ?? list[0]).id)}>
                <span className={`rm-iv-dot ${done === total ? 'is-done' : isNow ? 'is-now' : ''}`}>{done === total ? '✓' : chapterNumber(ch)}</span>
                <span className="rm-iv-chapter-text">
                  <b>{chapterTitle(ch)} {chapterSpan(ch, ctx.birthYear)}</b>
                  <small>
                    {tr(`${done} of ${total}`, `${done} von ${total}`)}
                    {isNow ? tr(' · continue here', ' · hier geht’s weiter') : done === total ? tr(' · tap to change answers', ' · antippen zum Ändern') : ''}
                  </small>
                </span>
              </button>
            </li>
          );
        })}
        {[tr('Young years', 'Junge Jahre'), tr('Later on', 'Später'), tr('Today', 'Heute'), tr('Your book', 'Dein Buch')].map((t, i) => (
          <li key={t}>
            <div className="rm-iv-chapter is-soon">
              <span className="rm-iv-dot">{i + 4}</span>
              <span className="rm-iv-chapter-text"><b>{t}</b><small>{tr('coming soon', 'kommt bald')}</small></span>
            </div>
          </li>
        ))}
      </ol>
      <div className="rm-iv-actions">
        {next && <button type="button" className="rm-lq-go" onClick={() => onOpen(next.id)}>{tr('Continue the interview →', 'Weiter im Interview →')}</button>}
        <button type="button" className="rm-lq-skip" onClick={onLater}>{tr('To the living room', 'Zur Stube')}</button>
      </div>
    </div>
  );
};

// --- the card in the Stube ------------------------------------------------------------------

/** Under the living room: where the interview stands and a big "continue". */
export const InterviewCard: React.FC<{
  warm: boolean;
  profile: UserProfile;
  memories: CapturedMemory[];
  onOpen: () => void;
  onOverview: () => void;
  onOpenLine: () => void;
}> = ({ warm, profile, memories, onOpen, onOverview, onOpenLine }) => {
  const answers = useInterviewAnswers();
  const birthYear = /^\d{4}/.test(profile.birthDate) ? Number(profile.birthDate.slice(0, 4)) : null;
  const ctx: Ctx = { profile, birthYear, answers, memories };
  const next = nextOpen(ctx);
  const list = next ? visibleQuestions(ctx).filter((q) => q.chapter === next.chapter) : [];
  const pos = next ? list.findIndex((q) => q.id === next.id) + 1 : 0;
  const blocks = memories.filter((m) => typeof m.year === 'number').length;
  return (
    <section
      id="rm-life-corner"
      aria-labelledby="rm-iv-card-title"
      className={warm ? 'rounded-2xl bg-retro-paper-white p-5 md:p-6 text-left retro-card' : 'retro-card w-full max-w-2xl mx-auto mb-6 p-6 bg-white text-left'}
    >
      <p className="text-xs uppercase tracking-widest font-bold text-retro-amber-dark mb-1">🎙 {tr('Your life interview', 'Dein Lebensinterview')}</p>
      {next ? (
        <>
          <h2 id="rm-iv-card-title" className={`${warm ? 'text-xl md:text-2xl' : 'text-2xl'} mb-1`}>
            {tr(`Chapter ${chapterNumber(next.chapter)} · ${chapterTitle(next.chapter)}, question ${pos} of ${list.length}`, `Kapitel ${chapterNumber(next.chapter)} · ${chapterTitle(next.chapter)}, Frage ${pos} von ${list.length}`)}
          </h2>
          <p className="text-retro-brown mb-4 italic">„{next.q(ctx)}“</p>
          <button type="button" onClick={onOpen} className="retro-button bg-retro-amber-dark text-white w-full py-3 text-lg font-bold">
            {tr('Continue the interview →', 'Interview fortsetzen →')}
          </button>
        </>
      ) : (
        <>
          <h2 id="rm-iv-card-title" className={`${warm ? 'text-xl md:text-2xl' : 'text-2xl'} mb-1`}>{tr('Childhood and youth are told', 'Kindheit und Jugend sind erzählt')}</h2>
          <p className="text-retro-brown mb-4">{tr('The next chapters are on their way.', 'Die nächsten Kapitel sind unterwegs.')}</p>
        </>
      )}
      <div className="flex flex-wrap gap-x-5 gap-y-2 mt-3 text-sm font-semibold">
        <button type="button" onClick={onOverview} className="underline">{tr('Overview of the chapters', 'Übersicht der Kapitel')}</button>
        <button type="button" onClick={onOpenLine} className="underline">▤ {tr(`My life line (${blocks})`, `Meine Lebensleiste (${blocks})`)}</button>
      </div>
    </section>
  );
};
