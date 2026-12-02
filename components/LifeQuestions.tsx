import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CapturedMemory } from '../types';
import { DECADES_DB } from '../constants';
import { tr, LOCALE } from '../lib/i18n';
import { GLOSSARY } from '../lib/glossary';
import { hitClipUrl, hitOf, yearOf } from '../lib/yearFacts';
import { getConsent } from '../lib/privacy';
import { isMuted } from '../lib/mute';
import { duckMusic } from '../lib/musicDuck';
import { playChime } from '../lib/uiSounds';
import { Modal } from './Modal';
import {
  CHAPTERS, Chapter, LifeQuestion, catalogFor, chapterName, chapterOf, chapterQuestions, chapterYears,
  decadeOfYear, guessYear, isLifeMemoryId, lifeMemoryId, nextQuestion, questionById, questionText,
  shortText, warmupQuestions,
} from '../lib/lifeQuestions';
import './lifeQuestions.css';

// "Wie war's damals?" (Marco, 2026-12-02): a question about your life, an
// answer from the catalog or your own, the year it happened, and the time
// machine answers back with that year. Three questions right after the ticket
// (LifeWarmup), then one at a time from the Stube (LifeCorner, LifeQuiz), and
// all answers as building blocks on the life line (LifeLine). The catalog is
// lib/lifeQuestions.ts; answers are memory-book pages "lq-<id>" with a year.

const NOW = new Date().getFullYear();

export interface LifeProps {
  birthYear: number | null;
  memories: CapturedMemory[];
  onSave: (memory: CapturedMemory) => void;
}

const SpeechRecognitionImpl: any =
  typeof window !== 'undefined' ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : undefined;

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** The answered life questions, by question id. */
export function lifeAnswers(memories: CapturedMemory[]): Map<string, CapturedMemory> {
  const map = new Map<string, CapturedMemory>();
  for (const m of memories) if (isLifeMemoryId(m.id)) map.set(m.id.slice(3), m);
  return map;
}

/** Every memory with a year: life answers and questions of the day that got one. */
export function lifeBlocks(memories: CapturedMemory[]): CapturedMemory[] {
  return memories.filter((m) => typeof m.year === 'number').sort((a, b) => a.year! - b.year!);
}

// --- the question card -------------------------------------------------------

export const QuestionCard: React.FC<{
  q: LifeQuestion;
  birthYear: number | null;
  saved?: CapturedMemory;
  onSaved: (memory: CapturedMemory) => void;
  onSkip?: () => void;
  skipLabel?: string;
  /** Step x of n, shown as a little meter (the three questions after the ticket). */
  step?: [number, number];
  /** Builds the page for the book; the question of the day keeps its own id. */
  toMemory?: (answer: string, year: number) => CapturedMemory;
  /** Another wording of the question (the question of the day). */
  title?: string;
  /** No eyebrow and title: the surrounding card already shows the question. */
  bare?: boolean;
}> = ({ q, birthYear, saved, onSaved, onSkip, skipLabel, step, toMemory, title, bare = false }) => {
  const [year, setYear] = useState(saved?.year ?? guessYear(q, birthYear));
  const [showAll, setShowAll] = useState(false);
  const chips = useMemo(() => catalogFor(q, year, showAll), [q, year, showAll]);
  const [picked, setPicked] = useState<string | null>(saved && chips.includes(saved.answer) ? saved.answer : null);
  const [own, setOwn] = useState(saved && !chips.includes(saved.answer) ? saved.answer : '');
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);
  const minYear = birthYear ?? 1940;
  const answer = own.trim() || picked || '';

  const listen = () => {
    if (!SpeechRecognitionImpl) return;
    if (listening) return recRef.current?.stop();
    const rec = new SpeechRecognitionImpl();
    rec.lang = LOCALE;
    rec.interimResults = false;
    rec.onresult = (e: any) => {
      setOwn(Array.from(e.results).map((r: any) => r[0].transcript).join(' '));
      setPicked(null);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const save = () => {
    if (!answer) return;
    const memory = toMemory
      ? toMemory(answer, year)
      : {
          id: lifeMemoryId(q.id),
          kind: 'note' as const,
          decade: decadeOfYear(year),
          term: `${shortText(q)} · ${year}`,
          prompt: questionText(q),
          answer,
          year,
          createdAt: saved?.createdAt ?? Date.now(),
        };
    playChime();
    onSaved(memory);
  };

  const qId = `rm-lq-${q.id}`;
  return (
    <div className="rm-lq-card" role="group" aria-labelledby={qId}>
      {step && (
        <div className="rm-lq-meter" aria-label={tr(`Question ${step[0]} of ${step[1]}`, `Frage ${step[0]} von ${step[1]}`)}>
          {Array.from({ length: step[1] }, (_, i) => <i key={i} className={i < step[0] ? 'is-on' : ''} />)}
        </div>
      )}
      {bare ? (
        <span id={qId} className="sr-only">{title ?? questionText(q)}</span>
      ) : (
        <>
          <p className="rm-lq-eyebrow">{chapterName(chapterOf(year, birthYear))}</p>
          <h3 id={qId} className="rm-lq-question">{title ?? questionText(q)}</h3>
        </>
      )}
      <div className="rm-lq-chips">
        {chips.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={picked === c && !own.trim()}
            className={`rm-lq-chip ${picked === c && !own.trim() ? 'is-on' : ''}`}
            onClick={() => { setPicked(c); setOwn(''); }}
          >
            {c}
          </button>
        ))}
        {!showAll && (
          <button type="button" className="rm-lq-chip is-ghost" onClick={() => setShowAll(true)}>
            {tr('More …', 'Mehr …')}
          </button>
        )}
      </div>
      <div className="rm-lq-own">
        <label htmlFor={`${qId}-own`} className="sr-only">{tr('Your own answer', 'Eigene Antwort')}</label>
        <input
          id={`${qId}-own`}
          value={own}
          onChange={(e) => setOwn(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') save(); }}
          placeholder={tr('Or write your own …', 'Oder selbst schreiben …')}
          maxLength={200}
        />
        {SpeechRecognitionImpl && (
          <button type="button" onClick={listen} aria-pressed={listening} className={`rm-lq-mic ${listening ? 'is-on' : ''}`} aria-label={tr('Speak your answer', 'Antwort sprechen')}>
            🎙
          </button>
        )}
      </div>
      <div className="rm-lq-year">
        <span id={`${qId}-year`}>{tr('When was that?', 'Wann war das?')}</span>
        <span className="rm-lq-stepper" role="group" aria-labelledby={`${qId}-year`}>
          <button type="button" onClick={() => setYear((y) => Math.max(minYear, y - 1))} disabled={year <= minYear} aria-label={tr('One year earlier', 'Ein Jahr früher')}>−</button>
          <b aria-live="polite">{year}</b>
          <button type="button" onClick={() => setYear((y) => Math.min(NOW, y + 1))} disabled={year >= NOW} aria-label={tr('One year later', 'Ein Jahr später')}>+</button>
        </span>
      </div>
      <div className="rm-lq-actions">
        <button type="button" className="rm-lq-go" onClick={save} disabled={!answer}>
          {saved ? tr('Save changes', 'Änderung speichern') : tr('Add to my life line', 'In meine Lebensleiste')}
        </button>
        {onSkip && (
          <button type="button" className="rm-lq-skip" onClick={onSkip}>
            {skipLabel ?? tr('Another question', 'Andere Frage')}
          </button>
        )}
      </div>
    </div>
  );
};

// --- the time machine answers back --------------------------------------------

export const AnswerBack: React.FC<{
  memory: CapturedMemory;
  q?: LifeQuestion;
  onNext: () => void;
  nextLabel: string;
  onTravel?: (year: number) => void;
  onEdit?: () => void;
}> = ({ memory, q, onNext, nextLabel, onTravel, onEdit }) => {
  const year = memory.year ?? NOW;
  const decade = decadeOfYear(year);
  const seed = hash(memory.id + year);
  const line = yearOf(year);
  const hit = hitOf(year);
  const words = DECADES_DB[decade]?.buzzwords ?? [];
  const word = words.length ? words[seed % words.length] : null;
  const glossary = GLOSSARY.filter((e) => e.decade === decade);
  const then = glossary.length ? glossary[seed % glossary.length] : null;
  const canPlay = !!hit && getConsent('spotify') === true;
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => audioRef.current?.pause(), []);
  const listen = () => {
    if (!hit) return;
    if (playing) {
      audioRef.current?.pause();
      setPlaying(false);
      return;
    }
    if (isMuted()) return;
    const a = audioRef.current ?? new Audio(hitClipUrl(hit));
    audioRef.current = a;
    a.volume = 0.8;
    a.onended = () => setPlaying(false);
    duckMusic(31000);
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  };

  return (
    <div className="rm-lq-back" aria-live="polite">
      <div className="rm-lq-warp">
        <span className="rm-lq-small">{memory.answer} · {q ? shortText(q) : memory.term}</span>
        <span className="rm-lq-bigyear">{year}</span>
        {line && <span className="rm-lq-small">{line}</span>}
      </div>
      {hit && (
        <div className="rm-lq-row">
          <span className="rm-lq-ico" aria-hidden="true">♪</span>
          <div>
            <b>{tr(`No. 1 in ${year}`, `Nr. 1 im Jahr ${year}`)}</b>
            <span>{hit.title} · {hit.artist}</span>
          </div>
          {canPlay && (
            <button type="button" className="rm-lq-play" onClick={listen} aria-pressed={playing}>
              {playing ? tr('■ Stop', '■ Stopp') : tr('▶ Listen', '▶ Reinhören')}
            </button>
          )}
        </div>
      )}
      {word && (
        <div className="rm-lq-row">
          <span className="rm-lq-ico" aria-hidden="true">★</span>
          <div>
            <b>{tr('All the rage back then', 'Damals angesagt')}: {word.term}</b>
            <span>{word.knowledge}</span>
          </div>
        </div>
      )}
      {then && (
        <div className="rm-lq-row">
          <span className="rm-lq-ico" aria-hidden="true">↔</span>
          <div>
            <b>{tr('Then & now', 'Damals & heute')}</b>
            <span>{then.then.replace(/­/g, '')} → {then.now}</span>
          </div>
        </div>
      )}
      <p className="rm-lq-brick">＋ {tr(`Building block “${q ? shortText(q) : memory.term}” is on your life line, and a page in your memory book.`, `Baustein „${q ? shortText(q) : memory.term}“ steht in deiner Lebensleiste und als Seite im Erinnerungsbuch.`)}</p>
      <div className="rm-lq-actions">
        <button type="button" className="rm-lq-go" onClick={onNext}>{nextLabel}</button>
        {onTravel && (
          <button type="button" className="rm-lq-skip" onClick={() => onTravel(year)}>
            {tr(`⟲ Travel to ${year}`, `⟲ Nach ${year} reisen`)}
          </button>
        )}
        {onEdit && (
          <button type="button" className="rm-lq-skip" onClick={onEdit}>{tr('✏️ Change answer', '✏️ Antwort ändern')}</button>
        )}
      </div>
    </div>
  );
};

// --- three questions right after the ticket -----------------------------------

export const LifeWarmup: React.FC<LifeProps & { onDone: (lastYear: number | null) => void }> = ({ birthYear, memories, onSave, onDone }) => {
  const questions = useMemo(() => warmupQuestions(birthYear), [birthYear]);
  const answers = lifeAnswers(memories);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState<CapturedMemory | null>(null);
  const [lastYear, setLastYear] = useState<number | null>(null);
  const q = questions[i];
  const last = i >= questions.length - 1;
  const next = () => {
    setShown(null);
    if (last) onDone(lastYear);
    else setI(i + 1);
  };
  useEffect(() => {
    if (!q) onDone(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  useEffect(() => {
    document.getElementById('rm-lq-warmup')?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [i, shown]);
  if (!q) return null;
  return (
    <div id="rm-lq-warmup" className="rm-lq-warmup rm-night-room" role="dialog" aria-modal="true" aria-label={tr('What was it like back then?', 'Wie war’s damals?')}>
      <div className="grainy-bg" />
      <div className="rm-lq-warmup-inner">
        <button type="button" className="rm-lq-skipall" onClick={() => onDone(lastYear)}>{tr('Skip', 'Überspringen')}</button>
        <p className="rm-gate-eyebrow">{tr('Inside the time machine', 'In der Zeitmaschine')}</p>
        <h2 className="rm-gate-title">{tr('What was it like back then?', 'Wie war’s damals?')}</h2>
        <p className="rm-gate-lead">
          {shown
            ? tr('The time machine answers:', 'Die Zeitmaschine antwortet:')
            : tr('Three questions before we land. Tap an answer or write your own: each one becomes a building block of your life line.', 'Drei Fragen, bevor wir landen. Tippe eine Antwort an oder schreib deine eigene: Jede wird ein Baustein deiner Lebensleiste.')}
        </p>
        {shown ? (
          <AnswerBack
            memory={shown}
            q={q}
            onNext={next}
            nextLabel={last ? tr(`Land in ${shown.year} →`, `Landen in ${shown.year} →`) : tr('Next question →', 'Nächste Frage →')}
          />
        ) : (
          <QuestionCard
            key={q.id}
            q={q}
            birthYear={birthYear}
            saved={answers.get(q.id)}
            step={[i + 1, questions.length]}
            onSkip={next}
            skipLabel={last ? tr('Skip and land', 'Überspringen und landen') : tr('Skip this one', 'Diese überspringen')}
            onSaved={(m) => { onSave(m); setLastYear(m.year ?? null); setShown(m); }}
          />
        )}
      </div>
    </div>
  );
};

// --- one question after another, from the Stube --------------------------------

export const LifeQuiz: React.FC<LifeProps & {
  onClose: () => void;
  onTravel: (year: number) => void;
  onOpenLine: () => void;
  /** Ask this one first (a gap on the life line). */
  startWith?: string;
}> = ({ birthYear, memories, onSave, onClose, onTravel, onOpenLine, startWith }) => {
  const answers = lifeAnswers(memories);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [current, setCurrent] = useState<LifeQuestion | null>(
    () => (startWith && questionById(startWith)) || nextQuestion(new Set(answers.keys()), birthYear)
  );
  const [shown, setShown] = useState<CapturedMemory | null>(null);
  const pickNext = (skip: string[]) => {
    const done = new Set(lifeAnswers(memories).keys());
    if (current) done.add(current.id);
    setCurrent(nextQuestion(done, birthYear, skip));
  };
  return (
    <Modal onClose={onClose} label={tr('What was it like back then?', 'Wie war’s damals?')}>
      <div className="rm-lq-modal">
        <div className="flex items-center justify-between gap-3 mb-3">
          <p className="rm-lq-eyebrow">{tr('What was it like back then?', 'Wie war’s damals?')}</p>
          <button type="button" onClick={onClose} className="text-sm underline font-semibold">{tr('Close', 'Schließen')}</button>
        </div>
        {shown ? (
          <AnswerBack
            memory={shown}
            q={current ?? undefined}
            nextLabel={tr('Next question →', 'Nächste Frage →')}
            onNext={() => { setShown(null); pickNext(skipped); }}
            onTravel={(y) => { onClose(); onTravel(y); }}
          />
        ) : current ? (
          <QuestionCard
            key={current.id}
            q={current}
            birthYear={birthYear}
            saved={answers.get(current.id)}
            onSaved={(m) => { onSave(m); setShown(m); }}
            onSkip={() => {
              const skip = [...skipped, current.id];
              setSkipped(skip);
              const done = new Set(answers.keys());
              const n = nextQuestion(done, birthYear, skip);
              setCurrent(n && n.id !== current.id ? n : nextQuestion(done, birthYear, [current.id]));
            }}
          />
        ) : (
          <p className="text-lg">{tr('You’ve answered every question. Your life line is complete for now; new questions are on the way.', 'Du hast alle Fragen beantwortet. Deine Lebensleiste ist fürs Erste voll, neue Fragen sind unterwegs.')}</p>
        )}
        <button type="button" onClick={() => { onClose(); onOpenLine(); }} className="mt-4 text-sm underline font-semibold">
          ▤ {tr(`My life line (${lifeBlocks(memories).length})`, `Meine Lebensleiste (${lifeBlocks(memories).length})`)}
        </button>
      </div>
    </Modal>
  );
};

// --- the life line ----------------------------------------------------------------

const BLOCK_COLORS = ['is-a', 'is-b', 'is-c'];

export const LifeLine: React.FC<LifeProps & {
  onClose: () => void;
  onTravel: (year: number) => void;
  onAsk: (questionId?: string) => void;
}> = ({ birthYear, memories, onSave, onClose, onTravel, onAsk }) => {
  const blocks = lifeBlocks(memories);
  const answers = lifeAnswers(memories);
  const [open, setOpen] = useState<CapturedMemory | null>(null);
  const [editing, setEditing] = useState(false);
  const [letter, setLetter] = useState<Chapter | null>(null);
  const chapters = CHAPTERS.filter((c) => {
    const [a, z] = chapterYears(c, birthYear);
    return a <= z && (chapterQuestions(c, birthYear).length > 0 || blocks.some((b) => chapterOf(b.year!, birthYear) === c));
  });
  const openQ = open && isLifeMemoryId(open.id) ? questionById(open.id.slice(3)) : undefined;
  return (
    <Modal onClose={onClose} label={tr('My life line', 'Meine Lebensleiste')}>
      <div className="rm-lq-modal">
        <div className="flex items-center justify-between gap-3 mb-1">
          <h2 className="text-2xl">▤ {tr('My life line', 'Meine Lebensleiste')}</h2>
          <button type="button" onClick={onClose} className="text-sm underline font-semibold">{tr('Close', 'Schließen')}</button>
        </div>
        <p className="text-sm text-retro-brown mb-4">
          {tr(
            `${blocks.length} building block${blocks.length === 1 ? '' : 's'}. Tap one to see it again or travel to its year; empty spots ask the next question.`,
            `${blocks.length} Baustein${blocks.length === 1 ? '' : 'e'}. Tippe einen an, um ihn anzusehen oder in sein Jahr zu reisen; leere Stellen stellen die nächste Frage.`
          )}
        </p>
        {letter ? (
          <ChapterLetter chapter={letter} birthYear={birthYear} memories={memories} onSave={onSave} onBack={() => setLetter(null)} />
        ) : open ? (
          editing && openQ ? (
            <QuestionCard q={openQ} birthYear={birthYear} saved={answers.get(openQ.id)} onSaved={(m) => { onSave(m); setOpen(m); setEditing(false); }} onSkip={() => setEditing(false)} skipLabel={tr('Cancel', 'Abbrechen')} />
          ) : (
            <>
              <AnswerBack
                memory={open}
                q={openQ}
                nextLabel={tr('← Back to the life line', '← Zurück zur Lebensleiste')}
                onNext={() => setOpen(null)}
                onTravel={(y) => { onClose(); onTravel(y); }}
                onEdit={openQ ? () => setEditing(true) : undefined}
              />
            </>
          )
        ) : (
          <div className="space-y-4">
            {chapters.map((c) => {
              const [from, to] = chapterYears(c, birthYear);
              const inChapter = blocks.filter((b) => chapterOf(b.year!, birthYear) === c);
              const questions = chapterQuestions(c, birthYear);
              const told = questions.filter((q) => answers.has(q.id)).length;
              const gap = questions.find((q) => !answers.has(q.id));
              return (
                <section key={c} aria-label={chapterName(c)}>
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <h3 className="text-base font-bold">{chapterName(c)} <span className="font-normal text-retro-brown">{from}–{to}</span></h3>
                    {questions.length > 0 && (
                      <span className="text-xs text-retro-brown">{tr(`${told} of ${questions.length} told`, `${told} von ${questions.length} erzählt`)}</span>
                    )}
                  </div>
                  <div className="rm-lq-lane">
                    {inChapter.map((b, n) => {
                      const q = isLifeMemoryId(b.id) ? questionById(b.id.slice(3)) : undefined;
                      return (
                        <button key={b.id} type="button" className={`rm-lq-block ${BLOCK_COLORS[n % 3]}`} onClick={() => setOpen(b)} title={`${b.year}: ${b.answer}`}>
                          <small>{b.year}</small> {q ? shortText(q) : b.answer.slice(0, 24)}
                        </button>
                      );
                    })}
                    {gap && (
                      <button type="button" className="rm-lq-block is-empty" onClick={() => { onClose(); onAsk(gap.id); }} aria-label={tr(`Next question about your ${chapterName(c)}`, `Nächste Frage zu: ${chapterName(c)}`)}>
                        ?
                      </button>
                    )}
                  </div>
                  {questions.length > 0 && (
                    <div className="rm-lq-progress" aria-hidden="true"><i style={{ width: `${Math.round((told / questions.length) * 100)}%` }} /></div>
                  )}
                  {questions.length > 0 && told === questions.length && (
                    <button type="button" className="rm-lq-letter-btn" onClick={() => setLetter(c)}>
                      ✉ {tr(`Chapter complete: your letter from your ${chapterName(c).toLowerCase()}`, `Kapitel erzählt: dein Brief aus der ${chapterName(c)}`)}
                    </button>
                  )}
                </section>
              );
            })}
            <button type="button" className="rm-lq-go w-full" onClick={() => { onClose(); onAsk(); }}>
              {tr('Answer the next question', 'Nächste Frage beantworten')}
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
};

// --- the reward: a letter once a chapter is told ----------------------------------

export const letterId = (c: Chapter) => `letter-${c}`;

const ChapterLetter: React.FC<{
  chapter: Chapter;
  birthYear: number | null;
  memories: CapturedMemory[];
  onSave: (memory: CapturedMemory) => void;
  onBack: () => void;
}> = ({ chapter, birthYear, memories, onSave, onBack }) => {
  const [from, to] = chapterYears(chapter, birthYear);
  const blocks = lifeBlocks(memories).filter((b) => chapterOf(b.year!, birthYear) === chapter);
  const lines = blocks.map((b) => {
    const q = isLifeMemoryId(b.id) ? questionById(b.id.slice(3)) : undefined;
    return `${b.year}: ${q ? shortText(q) : b.prompt} – ${b.answer}`;
  });
  const hits = [...new Set(blocks.map((b) => hitOf(b.year!)).filter(Boolean).map((h) => `„${h!.title}“`))].slice(0, 2);
  const text = [
    tr('Dear me from back then,', 'Liebes Ich von damals,'),
    '',
    tr(`do you remember ${from} to ${to}? This is what you told me:`, `weißt du noch, ${from} bis ${to}? Das hast du mir erzählt:`),
    '',
    ...lines,
    '',
    hits.length ? tr(`And on the radio: ${hits.join(' and ')}.`, `Und im Radio lief ${hits.join(' und ')}.`) : '',
    tr('Thank you for these years. They are written down now, so they won’t get lost.', 'Danke für diese Jahre. Jetzt stehen sie hier, damit sie nicht verloren gehen.'),
    '',
    tr('Yours, from today', 'Dein Ich von heute'),
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
  const id = letterId(chapter);
  const saved = memories.find((m) => m.id === id);
  useEffect(() => {
    if (saved?.answer === text) return;
    onSave({ id, kind: 'note', decade: decadeOfYear(from + 6), term: tr(`Letter from my ${chapterName(chapter).toLowerCase()}`, `Brief aus meiner ${chapterName(chapter)}`), prompt: tr('Chapter complete', 'Kapitel erzählt'), answer: text, createdAt: saved?.createdAt ?? Date.now() });
    playChime();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="rm-lq-back">
      <div className="rm-lq-letter">
        <p className="rm-lq-eyebrow">✉ {chapterName(chapter)} · {from}–{to}</p>
        <p className="whitespace-pre-wrap leading-relaxed">{text}</p>
      </div>
      <p className="text-sm text-retro-brown">{tr('This letter is now a page in your memory book.', 'Der Brief steht jetzt als Seite in deinem Erinnerungsbuch.')}</p>
      <div className="rm-lq-actions">
        <button type="button" className="rm-lq-go" onClick={onBack}>{tr('← Back to the life line', '← Zurück zur Lebensleiste')}</button>
      </div>
    </div>
  );
};

// --- the card in the Stube ----------------------------------------------------------

export const LifeCorner: React.FC<LifeProps & {
  warm: boolean;
  onTravel: (year: number) => void;
  onOpenLine: () => void;
}> = ({ warm, birthYear, memories, onSave, onTravel, onOpenLine }) => {
  const answers = lifeAnswers(memories);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [shown, setShown] = useState<CapturedMemory | null>(null);
  const [asked, setAsked] = useState<LifeQuestion | null>(null);
  const q = asked ?? nextQuestion(new Set(answers.keys()), birthYear, skipped);
  const blocks = lifeBlocks(memories);
  return (
    <section
      id="rm-life-corner"
      aria-label={tr('What was it like back then?', 'Wie war’s damals?')}
      className={warm ? 'rounded-2xl bg-retro-paper-white p-5 md:p-6 text-left retro-card' : 'retro-card w-full max-w-2xl mx-auto mb-6 p-6 bg-white text-left'}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <p className="text-xs uppercase tracking-widest font-bold text-retro-amber-dark">🃏 {tr('What was it like back then?', 'Wie war’s damals?')}</p>
        <button type="button" onClick={onOpenLine} className="text-sm underline font-semibold">
          ▤ {tr(`My life line (${blocks.length})`, `Meine Lebensleiste (${blocks.length})`)}
        </button>
      </div>
      {shown ? (
        <AnswerBack
          memory={shown}
          q={asked ?? undefined}
          nextLabel={tr('Next question →', 'Nächste Frage →')}
          onNext={() => { setShown(null); setAsked(null); }}
          onTravel={onTravel}
        />
      ) : q ? (
        <QuestionCard
          key={q.id}
          q={q}
          birthYear={birthYear}
          saved={answers.get(q.id)}
          onSaved={(m) => { setAsked(q); onSave(m); setShown(m); }}
          onSkip={() => setSkipped((s) => [...s, q.id])}
        />
      ) : (
        <p>{tr('You’ve answered every question so far. New ones are on the way.', 'Du hast alle Fragen beantwortet. Neue sind unterwegs.')}</p>
      )}
    </section>
  );
};

// --- the question of the day, when it has a catalog -------------------------------

/** Answers to tap and a year for the question of the day (components/DailyQuestion). */
export const DailyLifeCard: React.FC<{
  questionId: string;
  title: string;
  birthYear: number | null;
  saved?: CapturedMemory;
  toMemory: (answer: string, year: number) => CapturedMemory;
  onSaved: (memory: CapturedMemory) => void;
  onCancel?: () => void;
}> = ({ questionId, title, birthYear, saved, toMemory, onSaved, onCancel }) => {
  const q = questionById(questionId);
  if (!q) return null;
  return (
    <QuestionCard
      q={q}
      title={title}
      bare
      birthYear={birthYear}
      saved={saved}
      toMemory={toMemory}
      onSaved={onSaved}
      onSkip={onCancel}
      skipLabel={tr('Cancel', 'Abbrechen')}
    />
  );
};
