import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { CapturedMemory, GoogleUser, UserProfile } from '../types';
import { GoogleAuthStatus } from '../hooks/useGoogleAuth';
import { tr, LOCALE } from '../lib/i18n';
import { playChime } from '../lib/uiSounds';
import { doorWaiting } from '../lib/advent';
import { tapFeel } from '../lib/roomSounds';
import { playRewind, REWIND_SECONDS } from '../lib/clockSounds';
import { FavoriteBands } from './FavoriteBands';
import { AnswerBack, QuestionCard } from './LifeQuestions';
import { decadeOfYear, questionById as lifeById } from '../lib/lifeQuestions';
import {
  Answer, Ctx, INTERVIEW_CHAPTERS, InterviewChapter, InterviewQuestion, answerOf,
  chapterProgress, chapterTitle, isAnswered, ivMemoryId, nextOpen, onAnswers,
  questionByIdIv, readAnswers, visibleQuestions, writeAnswer,
} from '../lib/interview';
import { STATIONS, TrainStation, stationOf, stationYears } from '../lib/trainStations';
import { Departure, HOP_MS, StationClock, StationSign, TRAVEL_MS, TrainWindow } from './train/TrainParts';
import { StationStamp } from './train/StationStamp';
import { WEATHER_LABEL, WeatherEvent, rollWeather } from '../lib/trainWeather';
import { playArrival, playBoarding, playDeparture, playTravel, setTrainRunning, setTrainSoundActive, setTrainWeatherSound } from '../lib/trainSounds';
import { ChallengeSpot } from './ChallengeSpot';
import { NextEvent } from './NextEvent';
import { everPlayed, streak, useRiddleDone } from '../lib/yearRiddle';
import { useTodaySkipped } from '../lib/todaySkip';
import './lifeQuestions.css';
import './train/train.css';
import './train/trainAlbum.css';

// "Das Lebensinterview" as a train ride (Marco, 2026-12-02: "wie eine
// Zugfahrt. An jeder Station kommt eine neue Frage … andere Uhrzeit, anderes
// Wetter und eine andere Stimmung … verspielt und rund"; design by Lovable).
// Every chapter is a station with a station clock, its name, weather, mood
// and its own landscape passing the window. One question per screen; every
// few answers a short stop in the year of your answers; at the end of a
// chapter a look back. The questions are lib/interview.ts, the stations
// lib/trainStations.ts.

const SpeechRecognitionImpl: any =
  typeof window !== 'undefined' ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : undefined;

const todayIso = () => new Date().toISOString().slice(0, 10);

/** How long the window picture stays at a new station before the view sinks to the question. */
const ARRIVE_PAUSE_MS = 4000;
/** How long the departure board shows before the train leaves for the next station. */
const DEPART_MS = 3800;
/** The slow dissolve between the Stube and the train, both ways (same length in train.css). */
const FADE_MS = 2800;

const storedAnswers = () => {
  try {
    return localStorage.getItem('retromind.interview') || '{}';
  } catch {
    return '{}'; // the browser keeps nothing
  }
};

export function useInterviewAnswers() {
  const raw = useSyncExternalStore(onAnswers, storedAnswers);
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
  /** Open the timetable instead of the next question. */
  startWithOverview?: boolean;
  /** false while the welcome screen still covers it. */
  revealed?: boolean;
  /** Boarding from the Stube: the ride dissolves in slowly, with a loud horn. */
  boarding?: boolean;
  /** true once the ride covers the Stube fully, false as soon as it fades out. */
  onCovering?: (covers: boolean) => void;
  /** Takes memories out of the book (starting a station over). */
  onRemoveMemories?: (ids: string[]) => void;
}

export const Interview: React.FC<InterviewProps> = (props) => {
  const { profile, onProfile, memories, onSaveMemory, verified, onVerified, onClose, onTravelYear } = props;
  const answers = useInterviewAnswers();
  const birthYear = /^\d{4}/.test(profile.birthDate) ? Number(profile.birthDate.slice(0, 4)) : null;
  const ctx: Ctx = { profile, birthYear, answers, memories };
  const [screen, setScreen] = useState<Screen>(() => {
    if (!verified) return { kind: 'q', id: 'name' };
    if (props.startWithOverview) return { kind: 'overview' };
    const n = nextOpen(ctx);
    return n ? { kind: 'q', id: n.id } : { kind: 'overview' };
  });
  // Only how it opened counts, whatever the app passes later.
  const [boarding] = useState(!!props.boarding);
  const [arriving, setArriving] = useState(boarding);
  useEffect(() => {
    if (!boarding) return props.onCovering?.(true);
    const id = window.setTimeout(() => { setArriving(false); props.onCovering?.(true); }, FADE_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [history, setHistory] = useState<string[]>([]);
  const [rewinding, setRewinding] = useState(false);
  const told = useRef(0);
  const lastLife = useRef<CapturedMemory | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const firstScreen = useRef(true);
  const lastChapter = useRef<string | null>(null);
  useEffect(() => {
    // On boarding the window and station show first, then the view sinks
    // slowly to the question (Marco: "manuell nach unten scrollen sollte
    // nicht sein").
    // Arriving at a new station (the first screen, or a question from another
    // chapter) the window picture stays a while before the view sinks, so you
    // can arrive and look around first (Marco, 2026-12-05: "Dieses Bild sollte
    // ein bisschen länger da bleiben … ich will ja erst mal in Ruhe ankommen").
    const station = screen.kind === 'q' ? (questionByIdIv(screen.id)?.chapter ?? 'q') : screen.kind === 'chapterEnd' ? screen.chapter : screen.kind;
    const first = firstScreen.current;
    const arrived = first || station !== lastChapter.current;
    firstScreen.current = false;
    lastChapter.current = station;
    // Glide slowly down (or up) to the next question (Marco: "der Bildschirm
    // sollte langsam runterfahren, dass man die nächste Frage sieht").
    const box = boxRef.current;
    const card = box?.querySelector<HTMLElement>('.rmt-card');
    card?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    if (!box || !card) return;
    let raf = 0;
    const begin = () => {
      // Target: the top of the question card, a little air above it
      // (measured now, after the scene and fonts have settled).
      const target = Math.max(0, Math.min(
        box.scrollHeight - box.clientHeight,
        card.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 36,
      ));
      const from = box.scrollTop;
      if (Math.abs(target - from) < 4) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { box.scrollTo({ top: target }); return; }
      const ms = arrived ? Math.min(3600, 2200 + Math.abs(target - from) * 1.5) : Math.min(2400, 1400 + Math.abs(target - from) * 1.2);
      let start = 0;
      const step = (now: number) => {
        if (!start) start = now;
        const t = Math.min(1, (now - start) / ms);
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        box.scrollTop = from + (target - from) * ease;
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    // Boarding: the picture stays for a moment. At a new station: the ride and the "Ding-dong"
    // first, then the picture stays.
    const delay = window.setTimeout(begin, !arrived ? 0 : first ? ARRIVE_PAUSE_MS + (boarding ? FADE_MS : 0) : TRAVEL_MS + 1800 + ARRIVE_PAUSE_MS);
    const stop = () => { window.clearTimeout(delay); cancelAnimationFrame(raf); };
    box.addEventListener('touchstart', stop, { once: true, passive: true });
    box.addEventListener('wheel', stop, { once: true, passive: true });
    return () => {
      stop();
      box.removeEventListener('touchstart', stop);
      box.removeEventListener('wheel', stop);
    };
  }, [screen]);

  const current = screen.kind === 'q' ? questionByIdIv(screen.id) : undefined;

  // After an answer: the next open question, with a stop every four answers
  // and a look back at the end of a chapter.
  const advance = (from: InterviewQuestion, c: Ctx) => {
    told.current += 1;
    setHistory((h) => [...h, from.id]);
    // Changing one answer from the station's list: back to the list afterwards.
    if (editOnly && from.chapter === editOnly) {
      setEditOnly(null);
      const after = nextOpen(c);
      if (editOnly === 'arrive') return setScreen(arriveStop(c, after?.id ?? null));
      return setScreen({ kind: 'chapterEnd', chapter: editOnly, next: after && after.chapter !== editOnly ? after.id : null });
    }
    // Going through a station again: every question of it in order, answered or not.
    if (replay && from.chapter === replay) {
      const qs = stationQuestions(replay, c);
      const nx = qs[qs.findIndex((q) => q.id === from.id) + 1];
      if (nx) return setScreen({ kind: 'q', id: nx.id });
      setReplay(null);
      const after = nextOpen(c);
      if (replay === 'arrive') return setScreen(arriveStop(c, after?.id ?? null));
      return setScreen({ kind: 'chapterEnd', chapter: replay, next: after && after.chapter !== replay ? after.id : null });
    }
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

  // The first stop after "Ankommen": the decade you were a child in.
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
    // Going through a station again: skipping keeps the answer you gave before.
    if ((replay || editOnly) && isAnswered(q, ctx)) return advance(q, ctx);
    writeAnswer(q.id, { v: '', skipped: true, at: Date.now() });
    advance(q, { ...ctx, answers: { ...answers, [q.id]: { v: '', skipped: true, at: Date.now() } } });
  };

  const back = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setScreen({ kind: 'q', id: prev });
  };

  // Repeat a station (Marco, 2026-12-07: "eine Station auch mal wiederholen
  // oder neu starten"): "wiederholen" goes through all its questions again with
  // your answers filled in; "neu starten" first deletes them.
  const [replay, setReplay] = useState<InterviewChapter | null>(null);
  // One question picked from the list at the end of a station ("eine ganz
  // bestimmte Frage neu bearbeiten"): after it, back to that list.
  const [editOnly, setEditOnly] = useState<InterviewChapter | null>(null);
  const editQuestion = (id: string) => {
    const q = questionByIdIv(id);
    if (!q) return;
    setReplay(null);
    setEditOnly(q.chapter);
    setHistory([]);
    setScreen({ kind: 'q', id });
  };
  const replayStation = (ch: InterviewChapter, c: Ctx = ctx) => {
    const first = stationQuestions(ch, c)[0];
    if (!first) return;
    setReplay(ch);
    setEditOnly(null);
    setHistory([]);
    setScreen({ kind: 'q', id: first.id });
  };
  const restartStation = (ch: InterviewChapter) => {
    const qs = stationQuestions(ch, ctx);
    qs.forEach((q) => writeAnswer(q.id, null));
    const ids = qs.flatMap((q) => [ivMemoryId(q.id), ...(q.life ? [`lq-${q.life}`] : [])]);
    props.onRemoveMemories?.(ids);
    const rest = { ...answers };
    qs.forEach((q) => delete rest[q.id]);
    replayStation(ch, { ...ctx, answers: rest, memories: memories.filter((m) => !ids.includes(m.id)) });
  };

  const openStation = (s: TrainStation) => {
    if (!verified || !s.chapter) return;
    const list = visibleQuestions(ctx).filter((q) => q.chapter === s.chapter && q.kind !== 'name' && q.kind !== 'date');
    const open = list.find((q) => !isAnswered(q, ctx)) ?? list[0];
    if (open) setScreen({ kind: 'q', id: open.id });
  };

  // --- which station we are at ------------------------------------------------------
  const chapter: InterviewChapter | null =
    screen.kind === 'q' ? current?.chapter ?? null
      : screen.kind === 'chapterEnd' ? screen.chapter
      : screen.kind === 'stop' ? (screen.arrive ? 'arrive' : questionByIdIv(screen.next ?? '')?.chapter ?? null)
      : null;
  const next = nextOpen(ctx);
  const station = chapter ? stationOf(chapter) : screen.kind === 'end' ? STATIONS[3] : next ? stationOf(next.chapter) : STATIONS[2];
  const [turns, setTurns] = useState(0);
  const [ding, setDing] = useState<string | null>(null);
  const lastStation = useRef(station.index);
  useEffect(() => {
    if (lastStation.current === station.index) return;
    lastStation.current = station.index;
    setTurns((t) => t + 1);
    setDrift(0);
    const name = station.name();
    // "Ding-dong" when the train arrives, after the ride.
    playTravel(TRAVEL_MS);
    const t0 = window.setTimeout(() => { setDing(name); playArrival(); }, TRAVEL_MS);
    const t = window.setTimeout(() => setDing((d) => (d === name ? null : d)), TRAVEL_MS + 1800);
    return () => { window.clearTimeout(t0); window.clearTimeout(t); };
  }, [station]);

  // Time flows on: the station clock moves a minute every six seconds, so
  // the hour slowly changes while you tell (Marco: "ganz gediegen").
  const [drift, setDrift] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setDrift((d) => d + 1), 6000);
    return () => window.clearInterval(id);
  }, []);
  const [bh, bm] = station.time.split(':').map(Number);
  const tm = (bh * 60 + bm + drift) % 1440;
  const clockTime = `${String(Math.floor(tm / 60)).padStart(2, '0')}:${String(tm % 60).padStart(2, '0')}`;

  // Surprise weather: a new roll at every station and every minute.
  // (sessionStorage "rm-train-weather" pins one, for checking the looks.)
  const pinned = (() => { try { return sessionStorage.getItem('rm-train-weather') as WeatherEvent | null; } catch { return null; } })();
  const [weather, setWeather] = useState<WeatherEvent>(() => pinned ?? 'calm');
  useEffect(() => {
    if (pinned) return setWeather(pinned);
    setWeather((w) => rollWeather(station.index, w));
    const id = window.setInterval(() => setWeather((w) => rollWeather(station.index, w)), 60000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station.index]);
  // The weather can be heard too (quiet, fading in and out slowly).
  useEffect(() => {
    setTrainSoundActive(true);
    if (boarding) playBoarding();
    return () => setTrainSoundActive(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => setTrainWeatherSound(weather), [weather]);

  const wx = weather !== 'calm' ? WEATHER_LABEL[weather] : null;

  const list = chapter ? visibleQuestions(ctx).filter((q) => q.chapter === chapter) : [];
  const pos = current ? list.findIndex((q) => q.id === current.id) + 1 : 0;
  const years = stationYears(station, birthYear);
  // Leaving a told station is a moment of its own (Marco, 2026-12-07: "nicht
  // direkt die nächste Station einfach anfahren … man soll schon merken, jetzt
  // geht's ab"): the view rises to the window, a board says "Der Zug fährt ab –
  // Vorsicht! Nächster Halt: …", whistle and horn, the train starts to roll,
  // and only then the ride to the next station begins.
  const [depart, setDepart] = useState<Departure | null>(null);
  const departTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(departTimer.current), []);
  const goOn = (nextId: string | null) => {
    if (depart) return;
    const target = nextId ? questionByIdIv(nextId) : undefined;
    const to = target ? stationOf(target.chapter) : null;
    if (!nextId || !to || to.index === station.index) return setScreen(nextId ? { kind: 'q', id: nextId } : { kind: 'end' });
    setDepart({ name: to.name(), sub: `${to.phase()} ${stationYears(to, birthYear)}`.trim() });
    playDeparture();
    tapFeel(20);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    boxRef.current?.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    departTimer.current = window.setTimeout(() => {
      setDepart(null);
      setScreen({ kind: 'q', id: nextId });
    }, DEPART_MS);
  };
  // Back into the Stube the ride dissolves slowly into the living room while
  // its sounds sink away (Marco, 2026-12-23: "wieder eine Überblendung und die
  // Geräusche werden langsam leise"); the train keeps rolling meanwhile.
  const [homeward, setHomeward] = useState(false);
  const homeTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(homeTimer.current), []);
  const toStube = () => {
    if (homeward) return;
    if (!verified) return onClose();
    window.clearTimeout(departTimer.current);
    setHomeward(true);
    props.onCovering?.(false);
    setTrainSoundActive(false, FADE_MS / 1000);
    tapFeel(20);
    homeTimer.current = window.setTimeout(onClose, FADE_MS);
  };
  const stopped = screen.kind !== 'q' && !rewinding && !depart;
  // Every "All aboard" sets off: a new question at the same station is a
  // short hop (horn, faster rails, the landscape speeds up); going back
  // a question rolls the other way.
  const [hop, setHop] = useState<{ n: number; dir: 'fwd' | 'back' }>({ n: 0, dir: 'fwd' });
  const hopRef = useRef({ id: current?.id, station: station.index, depth: history.length });
  useEffect(() => {
    const last = hopRef.current;
    hopRef.current = { id: current?.id ?? last.id, station: station.index, depth: history.length };
    if (!current || current.id === last.id || station.index !== last.station || !last.id) return;
    if (current.kind === 'name' || current.kind === 'date') return;
    const dir = history.length < last.depth ? 'back' : 'fwd';
    setHop((h) => ({ n: h.n + 1, dir }));
    playTravel(HOP_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);
  // The rails go "tschi-ki-ti-ki" while the train rolls, "tut tut" when it starts or stops.
  useEffect(() => setTrainRunning(!stopped), [stopped]);

  return (
    <div ref={boxRef} className={`rmt ${homeward ? 'is-leaving' : arriving ? 'is-boarding' : ''}`} role="dialog" aria-modal="true" aria-label={tr('Your life interview: a train ride', 'Dein Lebensinterview: eine Zugfahrt')}>
      <div className="rmt-inner">
        <header className="rmt-top">
          <div className="rmt-top-row">
            <div className="min-w-0">
              <p className="rmt-kicker">{tr(`Station ${station.index + 1}`, `Station ${station.index + 1}`)}</p>
              <h1 className="rmt-title">{station.phase()}{years && <small>{years}</small>}</h1>
            </div>
            {verified && (
              <div className="rmt-top-btns">
                {screen.kind !== 'overview' && (
                  <button type="button" className="rmt-ghost" onClick={() => setScreen({ kind: 'overview' })}>🗺 {tr('Timetable', 'Fahrplan')}</button>
                )}
                <button type="button" className="rmt-ghost" onClick={toStube}>{tr('Get off', 'Aussteigen')}</button>
              </div>
            )}
          </div>
          <div className="rmt-station">
            <StationClock time={clockTime} turns={turns} size={72} rewinding={rewinding} />
            <StationSign label={station.name()} sub={tr(`${station.time}`, `${station.time} Uhr`)} size={104} />
          </div>
          <nav aria-label={tr('Route', 'Strecke')} className="rmt-route">
            <div className="rmt-route-line" />
            <div className="rmt-route-done" style={{ width: `calc((100% - 2.8rem) * ${station.index / 6})` }} />
            {STATIONS.map((s) => {
              const state = s.index < station.index ? 'is-done' : s.index === station.index ? 'is-now' : '';
              return (
                <button
                  key={s.index}
                  type="button"
                  className={`rmt-stop ${state} ${s.index === 6 ? 'is-end' : ''}`}
                  aria-label={`${s.name()} (${s.phase()})${s.chapter ? '' : tr(', coming soon', ', kommt bald')}`}
                  aria-current={s.index === station.index ? 'step' : undefined}
                  disabled={!verified || !s.chapter}
                  onClick={() => openStation(s)}
                >
                  <span aria-hidden="true">{s.index === 6 ? '📖' : ''}</span>
                </button>
              );
            })}
          </nav>
          <div className="rmt-pills">
            {wx
              ? <span key={weather} className="rmt-pill is-surprise" role="status">{wx.icon} {wx.text()}</span>
              : <span key="base" className="rmt-pill">{station.weatherIcon} {station.weather()}</span>}
            <span className="rmt-pill">{tr('Mood', 'Stimmung')}: {station.mood()}</span>
          </div>
        </header>

        <TrainWindow station={station.index} stopped={stopped} ding={ding} weather={weather} hop={hop} depart={depart} />

        {screen.kind === 'q' && current && (
          <QuestionScreen
            key={current.id}
            q={current}
            ctx={ctx}
            {...props}
            pos={pos}
            total={list.length}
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
                  const n = nextOpen(c, current.id);
                  setScreen(n ? { kind: 'q', id: n.id } : { kind: 'overview' });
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
                const n = nextOpen(c, current.id);
                return setScreen(n ? { kind: 'q', id: n.id } : { kind: 'overview' });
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
          <section className="rmt-card">
            <div className="rmt-halt-top">
              <StationClock time={clockTime} turns={turns} size={76} />
              <StationSign label={String(screen.memory.year ?? '')} sub={tr('Platform', 'Bahnsteig')} size={96} />
            </div>
            <p className="rmt-kicker-red rmt-center mt-3">{screen.arrive ? tr('Your time', 'Deine Zeit') : tr('A short stop', 'Kurzer Halt')}</p>
            <h2 className="rmt-q rmt-center" tabIndex={-1}>
              {screen.arrive
                ? tr(`The train takes you to ${screen.memory.term}.`, `Der Zug bringt dich in ${screen.memory.term}.`)
                : tr(`Stop in ${screen.memory.year}`, `Halt in ${screen.memory.year}`)}
            </h2>
            {screen.arrive && (
              <>
                <StationStamp station={STATIONS[0].name()} inline />
                <p className="rmt-congrats rmt-center">{tr(`Congratulations! Station ${STATIONS[0].name()} complete.`, `Herzlichen Glückwunsch! Station ${STATIONS[0].name()} abgeschlossen.`)}</p>
                <StationRedo name={STATIONS[0].name()} onReplay={() => replayStation('arrive')} onRestart={() => restartStation('arrive')} />
              </>
            )}
            <div className="rmt-body">
              <AnswerBack
                memory={screen.memory}
                q={screen.memory.id.startsWith('lq-') ? lifeById(screen.memory.id.slice(3)) : undefined}
                noBrick={screen.arrive}
                nextLabel={screen.next ? tr('All aboard →', 'Weiterfahren →') : tr('Done for now', 'Fertig für heute')}
                onNext={() => goOn(screen.next)}
                travelLabel={tr(`Get off in the living room of ${screen.memory.year}`, `Aussteigen in die Stube von ${screen.memory.year}`)}
                onTravel={verified ? (y) => { onClose(); onTravelYear(y); } : undefined}
              />
            </div>
          </section>
        )}

        {screen.kind === 'chapterEnd' && (
          <ChapterEnd
            chapter={screen.chapter}
            ctx={ctx}
            onNext={() => goOn(screen.next)}
            onEdit={editQuestion}
            onReplay={() => replayStation(screen.chapter)}
            onRestart={() => restartStation(screen.chapter)}
            hasNext={!!screen.next}
            onLater={toStube}
          />
        )}

        {screen.kind === 'overview' && (
          <Timetable ctx={ctx} current={station.index} onOpen={(id) => { setReplay(null); setEditOnly(null); setScreen({ kind: 'q', id }); }} onReplay={replayStation} onRestart={restartStation} onLater={toStube} />
        )}

        {screen.kind === 'end' && (
          <section className="rmt-card">
            <p className="rmt-kicker-red">{tr('For now', 'Fürs Erste')}</p>
            <h2 className="rmt-q" tabIndex={-1}>{tr('Your childhood and youth are told.', 'Deine Kindheit und Jugend sind erzählt.')}</h2>
            <p className="rmt-hint">
              {tr(
                'The tracks to Star City, Autumnville and Snowy Bliss are still being laid. Until then your answers are in your memory book and on your life line, and the living room is waiting.',
                'Die Gleise nach Sternenstadt, Herbsthausen und Schneeglück werden noch verlegt. Bis dahin stehen deine Antworten im Erinnerungsbuch und in der Lebensleiste, und die Stube wartet auf dich.'
              )}
            </p>
            <div className="rmt-actions">
              <button type="button" className="rmt-go" onClick={toStube}>{tr('Off to the living room', 'Ab in die Stube')}</button>
              <button type="button" className="rmt-soft" onClick={() => setScreen({ kind: 'overview' })}>{tr('Timetable', 'Fahrplan')}</button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

// --- one question --------------------------------------------------------------

const QuestionScreen: React.FC<InterviewProps & {
  q: InterviewQuestion;
  ctx: Ctx;
  pos: number;
  total: number;
  canBack: boolean;
  onBack: () => void;
  onSkip: () => void;
  rewinding: boolean;
  onSave: (a: Answer | null, memoryText?: string, patch?: Partial<UserProfile>) => void;
  onLifeSaved: (m: CapturedMemory) => void;
}> = ({ q, ctx, pos, total, canBack, onBack, onSkip, rewinding, onSave, onLifeSaved, profile, onProfile, googleStatus, googleUser, onGoogleSignIn }) => {
  const prev = ctx.answers[q.id];
  const [text, setText] = useState(() =>
    q.kind === 'name' ? profile.name || googleUser?.name || '' : q.kind === 'date' ? profile.birthDate : prev && !prev.skipped && q.kind === 'text' ? prev.v : ''
  );
  const [picks, setPicks] = useState<string[]>(() =>
    q.kind === 'multi' ? profile.interests : prev && !prev.skipped ? prev.opts ?? (prev.opt ? [prev.opt] : []) : []
  );
  const [extra, setExtra] = useState(prev?.extra ?? '');
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);
  useEffect(() => {
    if (q.kind === 'name' && googleUser && !text) setText(googleUser.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleUser]);
  useEffect(() => () => recRef.current?.stop?.(), []);
  const options = q.options?.(ctx) ?? [];
  const ref = q.ref?.(ctx);
  const hint = q.hint?.(ctx);
  const title = q.q(ctx);
  const inputId = `rm-iv-${q.id}`;
  const cards = q.kind === 'chips' || q.kind === 'multi';
  const several = cards && !q.single;

  const listen = (set: (t: string) => void) => {
    if (!SpeechRecognitionImpl) return;
    if (listening) return recRef.current?.stop();
    const rec = new SpeechRecognitionImpl();
    rec.lang = LOCALE;
    rec.interimResults = false;
    rec.onresult = (e: any) => set(Array.from(e.results).map((r: any) => r[0].transcript).join(' '));
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const toggle = (id: string) =>
    setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : q.single ? [id] : [...p, id]));

  const [bandDraft, setBandDraft] = useState('');
  const ready =
    q.kind === 'name' ? !!text.trim()
      : q.kind === 'date' ? /^\d{4}-\d{2}-\d{2}$/.test(text) && text <= todayIso()
      : q.kind === 'chips' ? picks.length > 0 || !!extra.trim()
      : q.kind === 'multi' ? picks.length > 0
      : q.kind === 'bands' ? profile.favoriteArtists.length > 0 || !!bandDraft.trim()
      : !!text.trim();

  // A press must be felt: a ready answer sets off with a short "pressed"
  // moment; without an answer the cards wiggle and a hint says what is missing.
  const [nudge, setNudge] = useState(0);
  const [sending, setSending] = useState(false);
  const pendingBands = useRef<string[] | null>(null);
  const go = () => {
    if (rewinding || sending) return;
    // A band typed but not yet added with "+" counts too: it joins the list
    // as you ride on (Marco, 2026-12-06: typed "Nena", the button stayed pale).
    const typed = q.kind === 'bands' ? bandDraft.trim() : '';
    pendingBands.current = null;
    if (typed) {
      const list = profile.favoriteArtists.some((a) => a.toLowerCase() === typed.toLowerCase()) ? profile.favoriteArtists : [...profile.favoriteArtists, typed];
      pendingBands.current = list;
      onProfile({ favoriteArtists: list });
    }
    if (!ready && !typed) {
      tapFeel(40);
      setNudge((n) => n + 1);
      return;
    }
    tapFeel(15);
    setSending(true);
    window.setTimeout(commit, 380);
  };

  const commit = () => {
    setSending(false);
    const at = Date.now();
    if (q.kind === 'name') return onSave(null, undefined, { name: text.trim() });
    if (q.kind === 'date') return onSave(null, undefined, { birthDate: text });
    if (q.kind === 'chips') {
      const labels = picks.map((id) => options.find((x) => x.id === id)?.label ?? id);
      const own = extra.trim();
      // With a labelled extra field (the place) it is a second line;
      // otherwise it is your own answer next to the cards.
      const v = q.extra ? labels.join(', ') || own : [...labels, own].filter(Boolean).join(', ');
      return onSave(
        { v, opt: picks[0], opts: picks.length ? picks : undefined, extra: own || undefined, at },
        q.extra ? [labels.join(', '), own].filter(Boolean).join(' · ') : v
      );
    }
    if (q.kind === 'multi') {
      const v = picks.map((id) => options.find((x) => x.id === id)?.label ?? id).join(', ');
      return onSave({ v, opts: picks, at }, undefined, { interests: picks });
    }
    if (q.kind === 'bands') return onSave({ v: (pendingBands.current ?? profile.favoriteArtists).join(', '), at });
    onSave({ v: text.trim(), at }, text.trim());
  };

  const life = q.life ? lifeById(q.life) : undefined;
  const lifeSaved = life ? ctx.memories.find((m) => m.id === `lq-${life.id}`) : undefined;
  const mic = (set: (t: string) => void) =>
    SpeechRecognitionImpl && (
      <button type="button" onClick={() => listen(set)} aria-pressed={listening} className={`rmt-mic ${listening ? 'is-on' : ''}`} aria-label={tr('Speak your answer', 'Mit Stimme antworten')}>🎙</button>
    );

  return (
    <section className="rmt-card">
      <div className="rmt-card-head">
        {pos > 0 && <span className="rmt-badge">{tr(`Question ${pos} of ${total}`, `Frage ${pos} von ${total}`)}</span>}
        {several && <span className="rmt-note">{tr('Pick as many as you like', 'Mehrere Karten gehen')}</span>}
      </div>
      {ref && <p className="rmt-ref">{ref}</p>}
      <h2 className="rmt-q" tabIndex={-1} id={`${inputId}-q`}>{title}</h2>
      {hint && <p className="rmt-hint">{hint}</p>}
      {listening && <p className="rmt-hint font-bold" style={{ color: 'var(--rmt-primary)' }}>{tr('I’m listening … just start talking.', 'Ich höre zu … erzähl einfach los.')}</p>}

      {life ? (
        <div className="rmt-body">
          <QuestionCard
            key={life.id}
            q={life}
            title={title}
            bare
            birthYear={ctx.birthYear}
            saved={lifeSaved}
            onSaved={onLifeSaved}
            goLabel={tr('All aboard →', 'Weiterfahren →')}
            onSkip={onSkip}
            skipLabel={tr('Skip', 'Überspringen')}
          />
        </div>
      ) : (
        <>
          <div className="rmt-body">
            {q.kind === 'name' && (
              <>
                <label htmlFor={inputId} className="sr-only">{title}</label>
                <input id={inputId} className="rmt-input" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} autoComplete="given-name" placeholder={tr('Your first name', 'Dein Vorname')} />
                {(googleStatus === 'signed_out' || googleStatus === 'error') && (
                  <button type="button" className="rmt-google" onClick={onGoogleSignIn}>
                    {tr('Or sign in with Google (optional, backs up your journey)', 'Oder mit Google anmelden (freiwillig, sichert deine Reise)')}
                  </button>
                )}
              </>
            )}
            {q.kind === 'date' && (
              <>
                <label htmlFor={inputId} className="sr-only">{title}</label>
                <input id={inputId} type="date" className="rmt-input" value={text} max={todayIso()} min="1920-01-01" onChange={(e) => setText(e.target.value)} />
                {/^\d{4}/.test(text) && <p className="rmt-hint">{tr(`Next stop: ${text.slice(0, 4)}.`, `Nächster Halt: ${text.slice(0, 4)}.`)}</p>}
              </>
            )}
            {cards && (
              <div key={`cards-${nudge}`} className={`rmt-cards ${nudge && !ready ? 'is-nudge' : ''}`} role="group" aria-labelledby={`${inputId}-q`}>
                {options.map((x) => {
                  const on = picks.includes(x.id);
                  return (
                    <button key={x.id} type="button" aria-pressed={on} className={`rmt-answer ${on ? 'is-on' : ''}`} onClick={() => toggle(x.id)}>
                      {x.label}
                      {on && <span className="rmt-check" aria-hidden="true">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}
            {q.kind === 'chips' && (
              <div>
                {q.extra && <label htmlFor={`${inputId}-extra`} className="rmt-label">{q.extra.label()}</label>}
                {!q.extra && <label htmlFor={`${inputId}-extra`} className="sr-only">{tr('Or in your own words', 'Oder in eigenen Worten')}</label>}
                <div className="rmt-own">
                  <input
                    id={`${inputId}-extra`}
                    className="rmt-input"
                    value={extra}
                    onChange={(e) => setExtra(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && go()}
                    placeholder={q.extra ? q.extra.placeholder() : tr('Or in your own words …', 'Oder in eigenen Worten …')}
                    maxLength={q.extra ? 80 : 200}
                  />
                  {mic(setExtra)}
                </div>
              </div>
            )}
            {q.kind === 'text' && (
              <div className="rmt-own">
                <label htmlFor={inputId} className="sr-only">{title}</label>
                <input id={inputId} className="rmt-input" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder={tr('A few words are enough …', 'Ein paar Worte genügen …')} maxLength={300} />
                {mic(setText)}
              </div>
            )}
            {q.kind === 'bands' && (
              <div className="rm-iv-bands rounded-3xl bg-white p-3">
                <FavoriteBands
                  inputId={inputId}
                  artists={profile.favoriteArtists}
                  onChange={(favoriteArtists) => onProfile({ favoriteArtists })}
                  birthDate={profile.birthDate}
                  notMine={profile.notMine ?? []}
                  onNotMineChange={(notMine) => onProfile({ notMine })}
                  onDraftChange={setBandDraft}
                />
              </div>
            )}
          </div>
          <div className="rmt-actions">
            <button type="button" className={`rmt-go ${sending ? 'is-sending' : ''}`} onClick={go} disabled={rewinding} aria-disabled={!ready}>
              {q.kind === 'date' && !rewinding ? tr('Turn back the clock →', 'Uhr zurückdrehen →') : rewinding ? tr('The clock turns back …', 'Die Uhr dreht zurück …') : sending ? tr('🚂 Off we go …', '🚂 Es geht los …') : tr('All aboard →', 'Weiterfahren →')}
            </button>
            {nudge > 0 && !ready && (
              <p key={nudge} className="rmt-nudge" role="status">
                {q.kind === 'chips' || q.kind === 'multi'
                  ? tr('Pick a card first, or write in your own words.', 'Wähl erst eine Karte oder schreib in eigenen Worten.')
                  : q.kind === 'date' ? tr('Enter your birthday first.', 'Trag erst deinen Geburtstag ein.')
                  : q.kind === 'bands' ? tr('Add at least one band first.', 'Füg erst mindestens eine Band hinzu.')
                  : tr('Write your answer first.', 'Schreib erst deine Antwort.')}
              </p>
            )}
            {!q.required && <button type="button" className="rmt-soft" onClick={onSkip}>{tr('Skip', 'Überspringen')}</button>}
          </div>
        </>
      )}
      {canBack && (
        <button type="button" className="rmt-link" onClick={onBack}>← {tr('Back', 'Zurück')}</button>
      )}
    </section>
  );
};

// --- a station told ------------------------------------------------------------------

const ChapterEnd: React.FC<{ chapter: InterviewChapter; ctx: Ctx; hasNext: boolean; onNext: () => void; onEdit: (id: string) => void; onReplay: () => void; onRestart: () => void; onLater: () => void }> = ({ chapter, ctx, hasNext, onNext, onEdit, onReplay, onRestart, onLater }) => {
  const lines = stationQuestions(chapter, ctx).map((q) => [q, answerOf(ctx, q.id)] as const);
  const nextChapter = INTERVIEW_CHAPTERS[INTERVIEW_CHAPTERS.indexOf(chapter) + 1];
  const here = stationOf(chapter);
  return (
    <section className="rmt-card">
      <StationStamp station={here.name()} />
      <p className="rmt-kicker-red rmt-kicker-stamped">{tr('Congratulations!', 'Herzlichen Glückwunsch!')}</p>
      <p className="rmt-congrats rmt-kicker-stamped">{tr(`Station ${here.name()} complete ✓`, `Station ${here.name()} abgeschlossen ✓`)}</p>
      <h2 className="rmt-q" tabIndex={-1}>{here.phase()} {stationYears(here, ctx.birthYear)}</h2>
      <ul className="rmt-told">
        {lines.map(([q, v]) => (
          <li key={q.id}>
            <button type="button" className="rmt-told-row" onClick={() => onEdit(q.id)} aria-label={tr(`Change: ${q.q(ctx)}`, `Ändern: ${q.q(ctx)}`)}>
              <span>{q.q(ctx)}</span>
              <b className={v ? '' : 'is-open'}>{v || tr('not answered yet', 'noch offen')}</b>
              <i aria-hidden="true">✎</i>
            </button>
          </li>
        ))}
      </ul>
      <p className="rmt-hint">{tr('All of it is in your memory book now. Tap an answer to change it.', 'Das alles steht jetzt in deinem Erinnerungsbuch. Tippe auf eine Antwort, um sie zu ändern.')}</p>
      <div className="rmt-actions">
        <button type="button" className="rmt-go" onClick={onNext}>
          {hasNext && nextChapter ? tr(`On to ${stationOf(nextChapter).name()} →`, `Weiter nach ${stationOf(nextChapter).name()} →`) : tr('All aboard →', 'Weiterfahren →')}
        </button>
        <button type="button" className="rmt-soft" onClick={onLater}>{tr('Take a break in the living room', 'Pause in der Stube')}</button>
      </div>
      <StationRedo name={here.name()} onReplay={onReplay} onRestart={onRestart} />
    </section>
  );
};

/** The questions of a station you can go through again (name and birthday stay). */
const stationQuestions = (ch: InterviewChapter, c: Ctx) =>
  visibleQuestions(c).filter((q) => q.chapter === ch && q.kind !== 'name' && q.kind !== 'date');

/** "Station wiederholen" and "Neu starten" (with a question first, it deletes answers). */
const StationRedo: React.FC<{ name: string; onReplay: () => void; onRestart: () => void; small?: boolean }> = ({ name, onReplay, onRestart, small }) => {
  const [ask, setAsk] = useState(false);
  if (ask) {
    return (
      <div className="rmt-redo-ask" role="group" aria-label={tr(`Start ${name} over`, `${name} neu starten`)}>
        <p>{tr(`Start ${name} over? Your answers from this station will be deleted.`, `${name} neu starten? Deine Antworten von dieser Station werden gelöscht.`)}</p>
        <div className="rmt-redo">
          <button type="button" className="rmt-redo-btn is-danger" onClick={onRestart}>{tr('Yes, start over', 'Ja, neu starten')}</button>
          <button type="button" className="rmt-redo-btn" onClick={() => setAsk(false)}>{tr('Cancel', 'Abbrechen')}</button>
        </div>
      </div>
    );
  }
  return (
    <div className={`rmt-redo ${small ? 'is-small' : ''}`}>
      <button type="button" className="rmt-redo-btn" onClick={onReplay} aria-label={tr(`Repeat ${name}`, `${name} wiederholen`)}>↻ {tr('Repeat station', 'Station wiederholen')}</button>
      <button type="button" className="rmt-redo-btn" onClick={() => setAsk(true)} aria-label={tr(`Start ${name} over`, `${name} neu starten`)}>⟲ {tr('Start over', 'Neu starten')}</button>
    </div>
  );
};

// --- the timetable --------------------------------------------------------------------

const Timetable: React.FC<{ ctx: Ctx; current: number; onOpen: (id: string) => void; onReplay: (ch: InterviewChapter) => void; onRestart: (ch: InterviewChapter) => void; onLater: () => void }> = ({ ctx, current, onOpen, onReplay, onRestart, onLater }) => {
  const next = nextOpen(ctx);
  return (
    <section className="rmt-card">
      <p className="rmt-kicker-red">{tr('Your journey through life', 'Deine Reise durchs Leben')}</p>
      <h2 className="rmt-q" tabIndex={-1}>{tr('Timetable', 'Fahrplan')}</h2>
      <ChallengeSpot at="train" />
      <ol className="rmt-plan">
        {STATIONS.map((s) => {
          const ch = s.chapter;
          const prog = ch ? chapterProgress(ch, ctx) : null;
          const qs = ch ? visibleQuestions(ctx).filter((q) => q.chapter === ch) : [];
          const open = qs.find((q) => !isAnswered(q, ctx)) ?? qs[0];
          const isNow = s.index === current;
          const done = !!prog && prog.done === prog.total;
          const state = !ch ? tr('coming soon', 'kommt bald') : isNow ? tr('now', 'jetzt') : done ? tr(`told ${prog!.done}/${prog!.total}`, `erzählt ${prog!.done}/${prog!.total}`) : tr(`${prog!.done} of ${prog!.total}`, `${prog!.done} von ${prog!.total}`);
          const body = (
            <>
              <span className="rmt-plan-dot" aria-hidden="true">{isNow ? '🚂' : done ? '✓' : s.weatherIcon}</span>
              <span className="rmt-plan-box">
                <span className="rmt-plan-head"><b>{s.name()}</b><span className="font-extrabold">{s.time}</span></span>
                <small>{s.phase()} {stationYears(s, ctx.birthYear)} · {s.weather()}</small>
                <span className="rmt-plan-foot"><span>{tr('Mood', 'Stimmung')}: {s.mood()}</span><span>{state}</span></span>
              </span>
            </>
          );
          const cls = `rmt-plan-row ${isNow ? 'is-now' : done ? 'is-done' : ''} ${ch ? '' : 'is-soon'}`;
          return (
            <li key={s.index}>
              {ch && open ? (
                <button type="button" className={cls} onClick={() => (done ? onReplay(ch) : onOpen(open.id))}>{body}</button>
              ) : (
                <div className={cls}>{body}</div>
              )}
              {ch && prog && prog.done > 0 && <StationRedo name={s.name()} small onReplay={() => onReplay(ch)} onRestart={() => onRestart(ch)} />}
            </li>
          );
        })}
      </ol>
      <div className="rmt-actions">
        {next && <button type="button" className="rmt-go" onClick={() => onOpen(next.id)}>{tr('All aboard →', 'Weiterfahren →')}</button>}
        <button type="button" className="rmt-soft" onClick={onLater}>{tr('Get off in the living room', 'Aussteigen in die Stube')}</button>
      </div>
    </section>
  );
};

// --- the card in the Stube ------------------------------------------------------------------

/** Under the living room: which station you are at and a big "continue". */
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
  const st = next ? stationOf(next.chapter) : null;
  return (
    <section
      id="rm-life-corner"
      aria-labelledby="rm-iv-card-title"
      className={warm ? 'rounded-2xl bg-retro-paper-white p-5 md:p-6 text-left retro-card' : 'retro-card w-full max-w-2xl mx-auto mb-6 p-6 bg-white text-left'}
    >
      <p className="text-xs uppercase tracking-widest font-bold text-retro-amber-dark mb-1">🚂 {tr('Your train ride through life', 'Deine Zugfahrt durchs Leben')}</p>
      {next && st ? (
        <>
          <h2 id="rm-iv-card-title" className={`${warm ? 'text-xl md:text-2xl' : 'text-2xl'} mb-1`}>
            {tr(`${st.name()} · ${st.phase()}, question ${pos} of ${list.length}`, `${st.name()} · ${st.phase()}, Frage ${pos} von ${list.length}`)}
          </h2>
          <p className="text-retro-brown mb-4 italic">„{next.q(ctx)}“</p>
          <button type="button" onClick={onOpen} className="retro-button bg-retro-amber-dark text-white w-full py-3 text-lg font-bold">
            {tr('Board the train →', 'Wieder einsteigen →')}
          </button>
        </>
      ) : (
        <>
          <h2 id="rm-iv-card-title" className={`${warm ? 'text-xl md:text-2xl' : 'text-2xl'} mb-1`}>{tr('Childhood and youth are told', 'Kindheit und Jugend sind erzählt')}</h2>
          <p className="text-retro-brown mb-4">{tr('The tracks to the next stations are still being laid.', 'Die Gleise zu den nächsten Stationen werden noch verlegt.')}</p>
        </>
      )}
      <div className="flex flex-wrap gap-x-5 gap-y-2 mt-3 text-sm font-semibold">
        <button type="button" onClick={onOverview} className="underline rm-tap">🗺 {tr('Timetable', 'Fahrplan')}</button>
        <button type="button" onClick={onOpenLine} className="underline rm-tap">▤ {tr(`My life line (${blocks})`, `Meine Lebensleiste (${blocks})`)}</button>
      </div>
    </section>
  );
};

/** The photo album look's "next step" card (components/album): station,
 *  question, progress, "Wieder einsteigen" in one petrol card. */
/**
 * "Als Nächstes" at the very top of the Stube (Marco, 2026-12-07: "ganz oben
 * grün umrandet, was als nächstes zu tun ist"): one clear step. The train ride
 * first while questions are open, then today's Advent door, then the question
 * of the day, then a look into the book.
 */
// "Next: …" in a green frame (Marco, 2026-12-07/08: "über Willkommen im Jahr
// … in einem grünen Rahmen ein Next: und dann die Aufgabe, die ansteht, damit
// es nicht langweilig wird"). One next step, picked in this order: the train
// ride, today's Advent door, the question of the day, your book. Sits at the
// top of the photo album's Stube and above "Welcome to the year …" in the
// other designs and on every stop.
export const NextStep: React.FC<{
  profile: UserProfile;
  memories: CapturedMemory[];
  dailyAnswered: boolean;
  onTrain: () => void;
  onAdvent?: () => void;
  onDaily: () => void;
  onBook: () => void;
  /** Scrolls to the year riddle of the day (components/YearRiddle). */
  onRiddle?: () => void;
  /** The destination date of the time machine: the next big event after it shows below the step. */
  date?: string;
}> = ({ profile, memories, dailyAnswered, onTrain, onAdvent, onDaily, onBook, onRiddle, date }) => {
  const answers = useInterviewAnswers();
  const riddleDone = useRiddleDone();
  // Skipped today: no longer suggested here, but still open in the list below.
  const skipped = useTodaySkipped();
  const birthYear = /^\d{4}/.test(profile.birthDate) ? Number(profile.birthDate.slice(0, 4)) : null;
  const ctx: Ctx = { profile, birthYear, answers, memories };
  const next = nextOpen(ctx);
  let title: string;
  let text: string;
  let cta: string;
  let go: () => void;
  let tomorrow: string | null = null;
  // The year riddle comes first: quick, new every day and the same for
  // everyone (Marco, 2026-12-17: "dass man sieht, was wirklich zu tun ist").
  if (onRiddle && !riddleDone && !skipped.includes('riddle')) {
    title = tr('Which year is this? Today’s year riddle', 'Welches Jahr ist das? Das Jahresrätsel von heute');
    text = tr('Five tries, a new hint after every miss. Beat your friends on today’s table.', 'Fünf Versuche, nach jedem Fehlversuch ein neuer Hinweis. Schlag deine Freunde in der Tabelle von heute.');
    cta = tr('Start guessing', 'Jetzt raten');
    go = onRiddle;
  } else if (next) {
    const st = stationOf(next.chapter);
    const list = visibleQuestions(ctx).filter((q) => q.chapter === next.chapter);
    const pos = list.findIndex((q) => q.id === next.id) + 1;
    title = tr(`Continue your train ride: ${st.name()}`, `Weiter mit der Zugfahrt: ${st.name()}`);
    text = tr(`Question ${pos} of ${list.length}: “${next.q(ctx)}”`, `Frage ${pos} von ${list.length}: „${next.q(ctx)}“`);
    cta = tr('Board the train', 'Wieder einsteigen');
    go = onTrain;
  } else if (onAdvent && doorWaiting()) {
    const day = new Date().getDate();
    title = tr(`Door ${day} of your Advent calendar`, `Tür ${day} im Adventskalender`);
    text = tr('Today’s little surprise is still waiting behind it.', 'Dahinter wartet noch die kleine Überraschung von heute.');
    cta = tr(`Open door ${day}`, `Tür ${day} öffnen`);
    go = onAdvent;
  } else if (!dailyAnswered && !skipped.includes('daily')) {
    title = tr('The question of the day', 'Die Frage des Tages');
    text = tr('One small question about back then, new every day.', 'Eine kleine Frage zu früher, jeden Tag neu.');
    cta = tr('Answer it', 'Jetzt beantworten');
    go = onDaily;
  } else {
    title = tr('Everything done for today.', 'Für heute ist alles erledigt.');
    // What tomorrow brings (Marco, 2026-12-09: "Für heute ist alles erledigt. Morgen: …").
    const t = new Date();
    t.setDate(t.getDate() + 1);
    const door = onAdvent && t.getMonth() === 11 && t.getDate() <= 24 ? t.getDate() : null;
    tomorrow = door
      ? tr(`Tomorrow: door ${door} of your Advent calendar, a new year riddle and a new question of the day.`, `Morgen: Tür ${door} im Adventskalender, ein neues Jahresrätsel und eine neue Frage des Tages.`)
      : tr('Tomorrow: a new year riddle and a new question of the day.', 'Morgen: ein neues Jahresrätsel und eine neue Frage des Tages.');
    text = tr('Leaf through what you have told so far.', 'Blättere in dem, was du schon erzählt hast.');
    cta = tr('Open your book', 'Dein Buch öffnen');
    go = onBook;
  }
  const done = go === onBook;
  // "Today" at a glance: everything that is new each day, ticked off or still open.
  const now = new Date();
  const todo: { label: string; done: boolean; go?: () => void; fresh?: boolean }[] = [];
  if (onRiddle) todo.push({ label: tr('Year riddle', 'Jahresrätsel'), done: riddleDone, go: onRiddle, fresh: !everPlayed() });
  if (onAdvent && now.getMonth() === 11 && now.getDate() <= 24) todo.push({ label: tr(`Door ${now.getDate()}`, `Tür ${now.getDate()}`), done: !doorWaiting(), go: onAdvent });
  todo.push({ label: tr('Question of the day', 'Frage des Tages'), done: dailyAnswered, go: onDaily });
  const todoDone = todo.filter((t) => t.done).length;
  const fire = streak();
  // All done for today: the box folds shut to one line and opens on a tap
  // (Marco, 2026-12-09: "eingeklappt sein und wieder aufklappen wenn man darauf klickt").
  const [open, setOpen] = useState(false);
  const lastTouchToggle = useRef(0);
  useEffect(() => { if (!done) setOpen(false); }, [done]);
  const collapsed = done && !open;
  return (
    // Something still to do today: the frame blinks faster and brighter; all done: it rests (Marco, 2026-12-08).
    <section className={`rm-nextstep ${done ? 'is-done' : 'is-due'}${collapsed ? ' is-collapsed' : ''}`} aria-labelledby="rm-nextstep-title">
      {done ? (
        <button
          type="button"
          className="rm-nextstep-toggle"
          aria-expanded={open}
          aria-controls="rm-nextstep-body"
          // On phones the box answers on finger lift already: the first tap
          // starts the music (useSpotifyBackground), and the click after it
          // sometimes got lost, so it needed a second tap (Marco, 2026-12-09).
          onPointerUp={(e) => {
            if (e.pointerType === 'mouse') return;
            lastTouchToggle.current = Date.now();
            setOpen((o) => !o);
          }}
          onClick={() => {
            if (Date.now() - lastTouchToggle.current < 800) return;
            setOpen((o) => !o);
          }}
        >
          <span className="rm-nextstep-kicker">
            <span aria-hidden="true">➜</span> {tr('Next:', 'Als Nächstes:')}
          </span>
          <span className="rm-nextstep-head">
            <span id="rm-nextstep-title" className="rm-nextstep-title">{title}</span>
            {tomorrow && <span className="rm-nextstep-tomorrow">{tomorrow}</span>}
          </span>
          <svg className="rm-nextstep-chevron" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </button>
      ) : (
        <>
          <p className="rm-nextstep-kicker">
            <span aria-hidden="true">➜</span> {tr('Next:', 'Als Nächstes:')}
          </p>
          <h2 id="rm-nextstep-title" className="rm-nextstep-title">{title}</h2>
        </>
      )}
      {!collapsed && (
        <div className="rm-today" aria-label={tr('Today', 'Heute')}>
          <p className="rm-today-head">
            <span>{tr(`Today: ${todoDone} of ${todo.length} done`, `Heute: ${todoDone} von ${todo.length} erledigt`)}</span>
            {fire > 0 && <span className="rm-today-fire">🔥 {fire}</span>}
          </p>
          <div className="rm-today-bar" aria-hidden="true"><span style={{ width: `${(todoDone / todo.length) * 100}%` }} /></div>
          <ul className="rm-today-list">
            {todo.map((t) => (
              <li key={t.label}>
                <button type="button" className={t.done ? 'is-done' : 'is-open'} onClick={t.go}>
                  <span className="rm-today-check" aria-hidden="true">{t.done ? '✓' : ''}</span>
                  <span>{t.label}</span>
                  {t.fresh && <span className="rm-today-new">{tr('New', 'Neu')}</span>}
                  <span className="sr-only">{t.done ? tr('(done)', '(erledigt)') : tr('(open)', '(offen)')}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!collapsed && (
        <div id="rm-nextstep-body" className="rm-nextstep-body">
          <p className="rm-nextstep-text">{text}</p>
          <button type="button" className="rm-album-cta w-full" onClick={go}>
            {cta}
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </div>
      )}
      {/* The next big event after the date you travelled to (Marco, 2026-12-16). */}
      <NextEvent date={date} />
    </section>
  );
};

