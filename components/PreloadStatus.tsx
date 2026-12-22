import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../lib/i18n';
import { preloadFinished, usePreload, type PreloadGroup, type PreloadGroupId } from '../lib/preload';
import { playPreloadAllDone, playPreloadBling } from '../lib/preloadSounds';

// How far the preloading is (lib/preload.ts), shown when the app starts
// (Marco, 2026-12-20: "eine Anzeige des preload status beim Start der app").
// On the start button's screen: one row per app with a bar. On the welcome
// screen after it, while something is still loading: one small line.

const NAMES: Record<PreloadGroupId, string> = {
  retromind: 'RetroMind',
  gaming: 'RetroMind Gaming',
  future: 'Back to the Future',
};
const ORDER: PreloadGroupId[] = ['retromind', 'gaming', 'future'];

const percent = (g: PreloadGroup) =>
  g.state === 'done' ? 100 : g.total > 0 ? Math.min(99, Math.floor((g.done / g.total) * 100)) : 0;

function label(g: PreloadGroup): string {
  if (g.state === 'done') return '✓';
  if (g.state === 'skipped') return tr('later', 'später');
  if (g.state === 'waiting') return tr('next', 'gleich');
  return g.total > 0 ? `${percent(g)} %` : '…';
}

/** The full status on the start button's screen. */
export const PreloadStatus: React.FC = () => {
  const p = usePreload();
  const finished = preloadFinished(p);
  return (
    <div className={`rm-preload ${finished ? 'is-done' : ''}`} role="status" aria-live="polite">
      <p className="rm-preload-title">
        {finished
          ? tr('All set – smooth ride ahead', 'Alles bereit – gute Fahrt')
          : tr('Preloading for a smooth ride …', 'Wird vorgeladen für eine ruhige Fahrt …')}
      </p>
      {ORDER.map((id) => {
        const g = p.groups[id];
        return (
          <div key={id} className={`rm-preload-row is-${g.state}`}>
            <span className="rm-preload-name">{NAMES[id]}</span>
            <span className="rm-preload-bar" aria-hidden="true">
              <span style={{ transform: `scaleX(${percent(g) / 100})` }} />
            </span>
            <span className="rm-preload-value">{label(g)}</span>
          </div>
        );
      })}
    </div>
  );
};

/** One line while something still loads (the welcome screen after the start button). */
export const PreloadLine: React.FC = () => {
  const p = usePreload();
  if (!p.started) return null;
  const current = ORDER.find((id) => p.groups[id].state === 'loading' || p.groups[id].state === 'waiting');
  if (!current) return null;
  const g = p.groups[current];
  return (
    <p className="rm-preload-line relative" role="status" aria-live="polite">
      <span className="rm-preload-spin" aria-hidden="true" />
      {tr('Preloading', 'Vorladen')}: {NAMES[current]} {g.state === 'loading' && g.total > 0 ? `${percent(g)} %` : ''}
    </p>
  );
};

// The start screen keeps a free line between its button and the status; while
// that is up, the notes appear there instead of over the page's lower part,
// where they covered the status (Marco, 2026-12-22: "zwischen dem Start Button
// und der Fortschrittsanzeige … damit immer alles sichtbar bleibt").
let noteSlot: HTMLElement | null = null;
const slotListeners = new Set<() => void>();
const setNoteSlot = (el: HTMLElement | null) => {
  noteSlot = el;
  slotListeners.forEach((l) => l());
};
const subscribeSlot = (l: () => void) => {
  slotListeners.add(l);
  return () => {
    slotListeners.delete(l);
  };
};

/** The free line for the notes on the start screen. */
export const PreloadNoteSlot: React.FC = () => <div ref={setNoteSlot} className="rm-preload-slot" />;

/**
 * A small note that pops up for a moment as soon as one part has finished
 * preloading, wherever you are in the app (Marco, 2026-12-21: "Wenn der
 * Preload für einen Bereich fertig ist, soll ein kleines Ding kommen, damit
 * man weiß, ja, es geht jetzt"). Mounted once in start.tsx. Notes that come
 * close together queue up instead of overlapping. On the start screen they
 * use the PreloadNoteSlot.
 */
export const PreloadToast: React.FC = () => {
  const p = usePreload();
  const seen = React.useRef<Record<PreloadGroupId, boolean>>({ retromind: false, gaming: false, future: false });
  const allDone = React.useRef(false);
  const [queue, setQueue] = React.useState<PreloadGroupId[]>([]);
  const [leaving, setLeaving] = React.useState(false);

  React.useEffect(() => {
    const fresh = ORDER.filter((id) => p.groups[id].state === 'done' && !seen.current[id]);
    if (fresh.length) {
      fresh.forEach((id) => (seen.current[id] = true));
      setQueue((q) => [...q, ...fresh]);
      // A "bling" per finished part (Marco, 2026-12-22).
      playPreloadBling();
    }
    // Once all three are through (one left out counts too), the bigger
    // confirmation follows.
    if (!p.started) return;
    if (preloadFinished(p) && !allDone.current) {
      allDone.current = true;
      window.setTimeout(playPreloadAllDone, fresh.length ? 700 : 0);
    }
  }, [p]);

  const slot = React.useSyncExternalStore(subscribeSlot, () => noteSlot);
  const current = queue[0];
  React.useEffect(() => {
    if (!current) return;
    setLeaving(false);
    const out = window.setTimeout(() => setLeaving(true), 2600);
    const next = window.setTimeout(() => setQueue((q) => q.slice(1)), 3000);
    return () => {
      window.clearTimeout(out);
      window.clearTimeout(next);
    };
  }, [current]);

  if (!current) return null;
  const note = (
    <div className={`rm-preload-toast ${slot ? 'is-in-slot' : ''} ${leaving ? 'is-leaving' : ''}`} role="status" aria-live="polite" key={current}>
      <span className="rm-preload-toast-check" aria-hidden="true">✓</span>
      <span>
        <strong>{NAMES[current]}</strong>{' '}
        {slot ? tr('is ready', 'ist bereit') : tr('is ready – runs smoothly now', 'ist bereit – läuft jetzt flüssig')}
      </span>
    </div>
  );
  return slot ? createPortal(note, slot) : note;
};
