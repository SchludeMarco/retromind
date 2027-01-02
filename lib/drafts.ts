import { useCallback, useRef, useState } from 'react';

// Whatever is tapped or typed in a question is kept at once, not only with its last
// button (Marco, 2027-01-02: the phone's battery saver restarted the app, and 98 picks
// were gone: "Das sollte automatisch direkt nachdem man ein Ding angeklickt hat,
// gespeichert werden"). Asked again, a question shows what was picked before. Once it is
// answered, skipped or cancelled, its draft goes. Drafts stay on this device (lib/sync.ts).

const KEY = 'retromind.drafts';
const KEEP_MS = 60 * 864e5;
const MOST = 80;
type Drafts = Record<string, { v: unknown; t: number }>;

function readAll(): Drafts {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return all && typeof all === 'object' && !Array.isArray(all) ? all : {};
  } catch {
    return {};
  }
}

function writeAll(all: Drafts) {
  const list = Object.entries(all).filter(([, d]) => Date.now() - d.t < KEEP_MS).sort((a, b) => b[1].t - a[1].t).slice(0, MOST);
  try {
    if (list.length) localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(list)));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage full or blocked: as before, for this visit only */
  }
}

const sameKind = (a: unknown, b: unknown) => typeof a === typeof b && Array.isArray(a) === Array.isArray(b);

/** Forgets the drafts of one question: all keys "<question>/…". */
export function dropDraft(question: string) {
  const all = readAll();
  const left = Object.entries(all).filter(([k]) => !k.startsWith(`${question}/`));
  if (left.length < Object.keys(all).length) writeAll(Object.fromEntries(left));
}

export const hasDraft = (question: string) => Object.keys(readAll()).some((k) => k.startsWith(`${question}/`));

/** useState whose value survives a restart of the app. `key`: "<question>/<field>". */
export function useDraft<T>(key: string, initial: T | (() => T)): [T, (next: T | ((now: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    const first = typeof initial === 'function' ? (initial as () => T)() : initial;
    const kept = readAll()[key]?.v;
    return kept !== undefined && sameKind(kept, first) ? (kept as T) : first;
  });
  const now = useRef(value);
  const set = useCallback((next: T | ((now: T) => T)) => {
    const v = typeof next === 'function' ? (next as (now: T) => T)(now.current) : next;
    now.current = v;
    setValue(v);
    writeAll({ ...readAll(), [key]: { v, t: Date.now() } });
  }, [key]);
  return [value, set];
}
