import { DrawnCheck } from './fx/DrawnCheck';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MusicBar, musicPanelOpen } from './MusicBar';
import { CapturedMemory } from '../types';
import { tr } from '../lib/i18n';
import { dailyMemoryId, dayKey } from '../lib/dailyQuestion';
import { playPop, playTap } from '../lib/uiSounds';
import { riddleNumber, streak, useRiddleDone, everPlayed } from '../lib/yearRiddle';
import { everDone, habitOfDay, isDone, say as sayHabit, useHabits } from '../lib/lostHabits';
import { everPicked, myPick, pollOfDay, say as sayPoll, usePollPicks } from '../lib/thenPoll';
import { skipToday, useTodaySkipped, type TodayId } from '../lib/todaySkip';
import { YearRiddle } from './YearRiddle';
import { LostHabit } from './LostHabit';
import { ThenPoll } from './ThenPoll';
import { DailyQuestion } from './DailyQuestion';

// "Heute" as a game board (Marco, 2026-12-19: "wie so ein endlos langer
// Schlauch … anstrengend, was zu suchen"). The four daily cards (year riddle,
// lost habit, back-then poll, question of the day) used to sit one under the
// other; now they are four colourful tiles with what is open and what is done
// at a glance. A tap opens the card in a sheet from below, and when it is done
// the sheet points to the next open one. "Skip" at the top of the sheet puts a
// card aside for today (lib/todaySkip.ts).

export type { TodayId };
const ORDER: TodayId[] = ['riddle', 'habit', 'poll', 'daily'];
export const TODAY_EVENT = 'rm-open-today';
const EVENT = TODAY_EVENT;

/** Opens one of today's cards from anywhere (the green box, the side panel). */
export function openTodayCard(id: TodayId) {
  window.dispatchEvent(new CustomEvent<TodayId>(EVENT, { detail: id }));
}

/** Which of today's four cards are done or skipped, and how many are still open (also for the calendar in the Stube, components/StubeHub). */
export function useTodayDone(memories: CapturedMemory[]): { done: Record<TodayId, boolean>; settled: Record<TodayId, boolean>; left: number } {
  useHabits();
  usePollPicks();
  const skipped = useTodaySkipped();
  const riddleDone = useRiddleDone();
  const day = dayKey();
  const done: Record<TodayId, boolean> = {
    riddle: riddleDone,
    habit: isDone(day),
    poll: myPick(day) !== undefined,
    daily: memories.some((m) => m.id === dailyMemoryId(day)),
  };
  const settled: Record<TodayId, boolean> = { ...done };
  for (const id of skipped) settled[id] = true;
  return { done, settled, left: ORDER.filter((id) => !settled[id]).length };
}

export const TodayBoard: React.FC<{
  warm: boolean;
  focusDecade: string;
  memories: CapturedMemory[];
  onSave: (memory: CapturedMemory) => void;
  birthYear: number | null;
}> = ({ warm, focusDecade, memories, onSave, birthYear }) => {
  const { done, settled, left } = useTodayDone(memories);
  const day = dayKey();
  const habit = habitOfDay(day);
  const poll = pollOfDay(day);
  const fire = streak();
  const [open, setOpen] = useState<TodayId | null>(null);

  const fresh: Record<TodayId, boolean> = {
    riddle: !everPlayed(),
    habit: !everDone(),
    poll: !everPicked(),
    daily: false,
  };
  const count = ORDER.filter((id) => done[id]).length;
  const allDone = count === ORDER.length;
  const throughToday = left === 0;

  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<TodayId>).detail;
      if (ORDER.includes(id)) setOpen(id);
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);

  const tiles: { id: TodayId; icon: string; kicker: string; title: string }[] = [
    { id: 'riddle', icon: '🕰️', kicker: tr(`Year riddle #${riddleNumber(day)}`, `Jahresrätsel #${riddleNumber(day)}`), title: tr('Which year is this?', 'Welches Jahr ist das?') },
    { id: 'habit', icon: habit.emoji, kicker: habit.hobby ? tr('Old hobby', 'Hobby von früher') : tr('Lost habit', 'Alte Gewohnheit'), title: sayHabit(habit.title) },
    { id: 'poll', icon: poll.emoji, kicker: tr('Back-then poll', 'Damals-Umfrage'), title: sayPoll(poll.q) },
    { id: 'daily', icon: '💬', kicker: tr('Question of the day', 'Frage des Tages'), title: tr('A little question about back then', 'Eine kleine Frage zu früher') },
  ];

  const show = (id: TodayId) => {
    playTap();
    setOpen(id);
  };
  const nextOpen = open ? ORDER.find((id) => id !== open && !settled[id]) : undefined;
  const skip = (id: TodayId) => {
    skipToday(id);
    if (nextOpen) show(nextOpen);
    else {
      playTap();
      setOpen(null);
    }
  };
  const label = (id: TodayId) => tiles.find((t) => t.id === id)!.kicker;

  return (
    <section aria-labelledby="rm-games-title" className={`rm-games${allDone ? ' is-done' : ''}`}>
      <div className="rm-games-head">
        <h2 id="rm-games-title" className="rm-games-title">
          🎲 {tr('Today’s games', 'Heute im Spiel')}
        </h2>
        {fire > 1 && <span className="rm-games-fire" title={tr('Days in a row', 'Tage in Folge')}>🔥 {fire}</span>}
        <span className="rm-games-count">{count}/{ORDER.length}</span>
      </div>
      <div className="rm-games-bar" aria-hidden="true">
        <span style={{ width: `${(count / ORDER.length) * 100}%` }} />
      </div>
      {allDone && (
        <p className="rm-games-all">
          🏆 {tr('All done for today! Tomorrow brings four new ones.', 'Alles geschafft für heute! Morgen gibt’s vier neue.')}
        </p>
      )}
      {throughToday && !allDone && (
        <p className="rm-games-all">
          {tr('That’s it for today. You can still do what you skipped.', 'Für heute bist du durch. Übersprungenes kannst du noch nachholen.')}
        </p>
      )}
      <div className="rm-games-grid">
        {tiles.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => show(t.id)}
            className={`rm-games-tile is-${t.id}${done[t.id] ? ' is-done' : settled[t.id] ? ' is-skipped' : ' is-due'}`}
            aria-label={`${t.kicker}: ${t.title}. ${done[t.id] ? tr('Done', 'Erledigt') : settled[t.id] ? tr('Skipped', 'Übersprungen') : tr('Still open', 'Noch offen')}`}
          >
            <span className="rm-games-badge" aria-hidden="true">
              {done[t.id] ? <DrawnCheck /> : settled[t.id] ? tr('Skipped', 'Übersprungen') : fresh[t.id] ? tr('New', 'Neu') : tr('Open', 'Offen')}
            </span>
            <span className="rm-games-icon" aria-hidden="true">{t.icon}</span>
            <span className="rm-games-kicker">{t.kicker}</span>
            <span className="rm-games-name">{t.title}</span>
          </button>
        ))}
      </div>
      {open && (
        <TodaySheet label={label(open)} onClose={() => setOpen(null)} onSkip={settled[open] ? undefined : () => skip(open)}>
          {open === 'riddle' && <YearRiddle />}
          {open === 'habit' && <LostHabit />}
          {open === 'poll' && <ThenPoll />}
          {open === 'daily' && <DailyQuestion warm={warm} focusDecade={focusDecade} memories={memories} onSave={onSave} birthYear={birthYear} />}
          {done[open] && (
            <div className="rm-sheet-foot">
              {nextOpen ? (
                <button type="button" className="rm-sheet-next" onClick={() => show(nextOpen)}>
                  {tr(`Next: ${label(nextOpen)} →`, `Weiter: ${label(nextOpen)} →`)}
                </button>
              ) : (
                <button type="button" className="rm-sheet-next" onClick={() => setOpen(null)}>
                  {allDone ? `🏆 ${tr('All done – back home', 'Alles geschafft – zurück')}` : tr('Back home', 'Zurück')}
                </button>
              )}
            </div>
          )}
        </TodaySheet>
      )}
    </section>
  );
};

// A sheet that slides up from the bottom, with the card inside and a close
// button (and "Skip", while the card is open) that stays on top while you scroll.
export const TodaySheet: React.FC<{ label: string; onClose: () => void; onSkip?: () => void; children: React.ReactNode }> = ({ label, onClose, onSkip, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !musicPanelOpen()) closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    const pop = window.setTimeout(playPop, 60);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(pop);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      before?.focus?.();
    };
  }, []);
  // A new card in the same sheet starts at its top.
  useEffect(() => {
    ref.current?.scrollTo({ top: 0 });
  }, [label]);
  // Into <body>: the start page's stage moves with a transform, which would
  // pin a fixed layer to the stage instead of the screen.
  return createPortal(
    <div className="rm-fixed rm-sheet-backdrop" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="rm-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rm-sheet-top">
          {onSkip && (
            <button type="button" className="rm-sheet-skip" onClick={onSkip}>
              {tr('Skip', 'Überspringen')}
            </button>
          )}
          <span className="rm-sheet-grip" aria-hidden="true" />
          <button type="button" className="rm-sheet-close" onClick={onClose} aria-label={tr('Close', 'Schließen')}>
            ✕
          </button>
        </div>
        <div className="rm-sheet-body">{children}</div>
        <MusicBar />
      </div>
    </div>,
    document.body,
  );
};
