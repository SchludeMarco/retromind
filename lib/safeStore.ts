// A second copy of everything RetroMind keeps in localStorage, in IndexedDB (Marco,
// 2027-01-02: 98 picks gone after the battery saver closed the app). The browser writes
// localStorage to the disk only now and then: of 90 values, 28 had survived when the app
// was killed 20 seconds later; of those in IndexedDB, all 90. So every write goes there
// too (lib/sync.ts calls `mirror`), and at the next start the newer of the two counts.
//
// Both sides carry a clock, the time of the last write. localStorage loses only its
// newest writes, and so does the copy (a reload can cut off its last one), hence the
// side with the later clock has everything.

const DB = 'retromind-safe';
const STORE = 'keys';
/** In localStorage: the clock. In the copy it is an entry like the others. */
const CLOCK = 'retromind.safe.clock';
/** Never hold up the start for longer. */
const PATIENCE_MS = 1500;

// Sign-in of the guest check, which public/gate.html also writes; what the tickers showed.
const LEFT_OUT = ['retromind.google', 'retromind.ticker', CLOCK];
const covers = (key: string) => key.startsWith('retromind') && !LEFT_OUT.some((p) => key.startsWith(p));

// Before lib/sync.ts puts its own in their place.
const proto = typeof Storage !== 'undefined' ? Storage.prototype : null;
const nativeSet = proto?.setItem;
const nativeRemove = proto?.removeItem;

let opening: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => { opening = null; };
      db.onversionchange = () => { db.close(); opening = null; };
      resolve(db);
    };
  });
  opening.catch(() => { opening = null; });
  return opening;
}

function write(run: (store: IDBObjectStore) => void): Promise<void> {
  return open().then((db) => new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error);
    run(tx.objectStore(STORE));
  }));
}

let clock = 0;
function tick(): number {
  clock = Math.max(Date.now(), clock + 1);
  try {
    nativeSet?.call(localStorage, CLOCK, String(clock));
  } catch {
    /* storage full: then the copy is the newer one */
  }
  return clock;
}

let waiting = new Map<string, string | null>();
function flush() {
  const batch = waiting;
  waiting = new Map();
  const at = clock;
  write((store) => {
    batch.forEach((v, k) => (v === null ? store.delete(k) : store.put(v, k)));
    store.put(at, CLOCK);
  }).catch(() => { /* no IndexedDB here: as before, localStorage alone */ });
}

/** Call after each change to localStorage; null: the key was removed. */
export function mirror(key: string, value: string | null) {
  if (!covers(key)) return;
  tick();
  if (!waiting.size) queueMicrotask(flush);
  waiting.set(key, value);
}

const localCopy = () => {
  const all = new Map<string, string>();
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && covers(k)) all.set(k, localStorage.getItem(k)!);
  }
  return all;
};

async function compare(stillWanted: () => boolean) {
  const db = await open();
  const copy = await new Promise<Map<string, unknown>>((resolve, reject) => {
    const store = db.transaction(STORE).objectStore(STORE);
    const keys = store.getAllKeys();
    const values = store.getAll();
    values.onsuccess = () => resolve(new Map(keys.result.map((k, i) => [String(k), values.result[i]])));
    values.onerror = () => reject(values.error);
  });
  if (!stillWanted()) return;
  const here = localCopy();
  const hereAt = Number(localStorage.getItem(CLOCK)) || 0;
  const copyAt = Number(copy.get(CLOCK)) || 0;
  copy.delete(CLOCK);
  clock = Math.max(hereAt, copyAt);
  if (copyAt > hereAt) {
    // The app was closed before localStorage reached the disk.
    here.forEach((_, k) => { if (!copy.has(k)) nativeRemove!.call(localStorage, k); });
    copy.forEach((v, k) => { if (typeof v === 'string' && here.get(k) !== v) nativeSet!.call(localStorage, k, v); });
    nativeSet!.call(localStorage, CLOCK, String(copyAt));
    return;
  }
  const changed = [...here].filter(([k, v]) => copy.get(k) !== v);
  const gone = [...copy.keys()].filter((k) => !here.has(k));
  if (!changed.length && !gone.length) return;
  const at = tick();
  await write((store) => {
    changed.forEach(([k, v]) => store.put(v, k));
    gone.forEach((k) => store.delete(k));
    store.put(at, CLOCK);
  });
}

/** Before anything reads localStorage: brings back what it lost. */
export async function restoreLost(): Promise<void> {
  if (!nativeSet || !nativeRemove) return;
  let wanted = true;
  await Promise.race([
    compare(() => wanted).catch(() => { /* no IndexedDB, or blocked */ }),
    new Promise<void>((r) => window.setTimeout(r, PATIENCE_MS)),
  ]);
  wanted = false;
}

/** "Delete my data" (lib/myData.ts): the copy goes, too. */
export const clearCopy = () => write((store) => store.clear()).catch(() => {});
