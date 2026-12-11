import { useCallback, useEffect, useState } from 'react';
import { LANG, tr } from '../lib/i18n';
import { aiTooYoung } from '../services/geminiService';
import type { Verdict } from './data';

// Everything the Zeitachse keeps. Time capsules and guesses travel with the
// Zeitreise data (lib/sync.ts); the cached news stay on this device
// (retromind.zeitachse.feed.* is device-only) and are fetched fresh after a while.

export type Stage = 'fixed' | 'trend' | 'whatif';

export interface FeedEntry {
  date: string;
  when: string;
  topic: string;
  title: string;
  note: string;
  stage?: Stage;
}

export interface Feed {
  today: string;
  fetchedAt: number;
  recent: FeedEntry[];
  upcoming: (FeedEntry & { stage: Stage })[];
  sources: { uri: string; title: string }[];
}

export interface Capsule {
  id: string;
  text: string;
  createdAt: string;
  opensAt: string;
  /** Set once the capsule is open and the person says how it turned out. */
  result?: 'hit' | 'miss';
  /** The title of the "What's coming" entry it came from, if any. */
  source?: string;
}

const FEED_KEY = `retromind.zeitachse.feed.${LANG}`;
const CAPSULES_KEY = 'retromind.zeitachse.capsules';
const GUESSES_KEY = 'retromind.zeitachse.guesses';
const FRESH_FOR = 6 * 60 * 60 * 1000;
const SEEN_KEY = 'retromind.zeitachse.seen';
const INTRO_KEY = 'retromind.zeitachse.intro';
const HINTS_KEY = 'retromind.zeitachse.hints';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: works for this visit only */
  }
}

/** Local calendar date as YYYY-MM-DD. */
export function isoDay(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** What happened lately and what is coming, from the AI with Google Search. */
export function useFeed() {
  const [feed, setFeed] = useState<Feed | null>(() => read<Feed | null>(FEED_KEY, null));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorKind, setErrorKind] = useState<'quota' | 'young' | 'other' | ''>('');

  const load = useCallback(async () => {
    if (aiTooYoung()) {
      setErrorKind('young');
      setError(tr('The news here come from an AI (Google Gemini), which is only for people aged 18 and over.', 'Die Meldungen hier kommen von einer KI (Google Gemini), die es erst ab 18 Jahren gibt.'));
      return;
    }
    setLoading(true);
    setError('');
    setErrorKind('');
    try {
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'timeline', lang: LANG }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429 || data?.error === 'quota') {
        setErrorKind('quota');
        setError(tr('The AI has used up its quota for today. Please look in again later.', 'Die KI hat ihr Kontingent für heute aufgebraucht. Schau später noch einmal rein.'));
        return;
      }
      if (!res.ok) throw new Error(data?.message || `${res.status}`);
      if (!data.recent?.length && !data.upcoming?.length) throw new Error('empty');
      const next: Feed = { ...data, fetchedAt: Date.now() };
      write(FEED_KEY, next);
      setFeed(next);
    } catch {
      setErrorKind('other');
      setError(tr('The news could not be loaded right now.', 'Die Meldungen ließen sich gerade nicht laden.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!feed || Date.now() - feed.fetchedAt > FRESH_FOR || feed.today !== isoDay()) void load();
    // Only on opening the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A cached "confirmed" date that has passed in the meantime no longer belongs under "what's coming".
  const today = isoDay();
  const shown = feed && {
    ...feed,
    upcoming: feed.upcoming.filter((u) => u.stage !== 'fixed' || u.date > today),
  };
  return { feed: shown, loading, error, errorKind, reload: load };
}

function useStored<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => read(key, fallback));
  const update = useCallback(
    (fn: (prev: T) => T) =>
      setValue((prev) => {
        const next = fn(prev);
        write(key, next);
        return next;
      }),
    [key]
  );
  return [value, update] as const;
}

export function useCapsules() {
  const [capsules, update] = useStored<Capsule[]>(CAPSULES_KEY, []);
  const add = useCallback(
    (text: string, opensAt: string, source?: string) =>
      update((list) =>
        source && list.some((c) => c.source === source)
          ? list
          : [
              {
                id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
                text: text.trim().slice(0, 400),
                createdAt: isoDay(),
                opensAt,
                ...(source ? { source } : {}),
              },
              ...list,
            ]
      ),
    [update]
  );
  const resolve = useCallback(
    (id: string, result: 'hit' | 'miss') => update((list) => list.map((c) => (c.id === id ? { ...c, result } : c))),
    [update]
  );
  return { capsules, add, resolve };
}

/** Guesses in "Damals dachte man …": prediction id → the verdict the person picked. */
export function useGuesses() {
  const [guesses, update] = useStored<Record<string, Verdict>>(GUESSES_KEY, {});
  const guess = useCallback((id: string, v: Verdict) => update((g) => (g[id] ? g : { ...g, [id]: v })), [update]);
  return { guesses, guess };
}

/** The date a capsule opens: in `years` years, or on a given day. */
export function inYears(years: number): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + years);
  return isoDay(d);
}

/** Days from today until a YYYY-MM-DD date (negative when it lies behind us). */
export function daysUntil(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  const target = new Date(y, m - 1, d).getTime();
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((target - start) / 86400000);
}

/** A one-time calendar entry for a confirmed date (.ics, opens in the phone's calendar). */
export function downloadEventReminder(title: string, day: string) {
  const compact = day.replace(/-/g, '');
  const next = new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)) + 1);
  const end = isoDay(next).replace(/-/g, '');
  const esc = (s: string) => s.replace(/[\\,;]/g, (c) => `\\${c}`);
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RetroMind//Zeitachse//EN',
    'BEGIN:VEVENT',
    `UID:retromind-zeitachse-${compact}-${Date.now()}@retromind`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${compact}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(tr('From the RetroMind time line', 'Aus der RetroMind-Zeitachse'))} ${window.location.origin}/zeitachse`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(title)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'retromind-zeitachse.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

/** Whether the person has opened the Zeitachse before (the "New" mark on its button in the Zeitreise). */
export function zeitachseVisited(): boolean {
  return read<boolean>(INTRO_KEY, false);
}

/** First visit: the short introduction, shown once and again on request. */
export function useIntro() {
  const [seen, setSeen] = useState<boolean>(() => read(INTRO_KEY, false));
  const done = useCallback(() => {
    write(INTRO_KEY, true);
    setSeen(true);
  }, []);
  return { seen, done };
}

/** The "How it works" box of each area: open on the first visit, folded afterwards. */
export function useHintSeen(area: string) {
  const [first] = useState<boolean>(() => !read<Record<string, boolean>>(HINTS_KEY, {})[area]);
  useEffect(() => {
    const all = read<Record<string, boolean>>(HINTS_KEY, {});
    if (!all[area]) write(HINTS_KEY, { ...all, [area]: true });
  }, [area]);
  return first;
}

/** Which news and future entries the person has already seen ("New" marks). */
export function useSeen() {
  const [seen, setSeen] = useState<Set<string>>(() => new Set(read<string[]>(SEEN_KEY, [])));
  const markSeen = useCallback((titles: string[]) => {
    setSeen((prev) => {
      const add = titles.filter((t) => !prev.has(t));
      if (!add.length) return prev;
      const next = [...prev, ...add].slice(-300);
      write(SEEN_KEY, next);
      return new Set(next);
    });
  }, []);
  return { seen, markSeen };
}
