import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CapturedMemory } from '../types';
import { answerPic } from '../lib/answerPics';
import { pooledPortrait } from '../lib/heroes';
import { tr } from '../lib/i18n';
import { viaProxy } from '../lib/privacy';
import { thingAppears } from '../lib/streetSound';
import { wayMemory, wayMemoryId, wayNote, wayThing, type Stage, type WayThing } from '../lib/wayThings';
import { vibrate } from '../lib/haptics';
import { playChime, playTap } from '../lib/uiSounds';
import { celebrate } from '../lib/microFx';
import { CommonsPhoto } from './CommonsPic';
import './wayThings.css';

// Things of one's life appear on the road to the pub, by chance each time (Marco,
// 2027-01-01). The way runs from childhood at one's own door to being grown up at the
// pub's; what appears, where exactly and when is random (lib/wayThings.ts).

const STAGE = () => [tr('Childhood', 'Kindheit'), tr('Youth', 'Jugend'), tr('Grown up', 'Erwachsen')];
const COLOR = ['#ffd23f', '#29d4ff', '#ff7a4d'];
// Between the boom boxes (components/StreetRadio.tsx), and high enough: on a phone the
// music bar lies over everything below about 1100.
const SPOTS: [number, Stage][] = [[400, 0], [645, 0], [1285, 1], [1510, 1], [1735, 1], [2350, 2], [2560, 2]];
/** How near one has to be, as a share of the street. */
const NEAR = 0.1;

const Spot: React.FC<{ x: number; stage: Stage; near: boolean; birthYear: number | null; kept: Set<string>; onOpen: (t: WayThing) => void }> = ({ x, stage, near, birthYear, kept, onOpen }) => {
  const [it, setIt] = useState<{ t: WayThing; src: string | null; dx: number; y: number; tilt: number } | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!near) {
      setOn(false);
      return;
    }
    let gone = false;
    let wait = 0;
    const t = wayThing(stage, birthYear);
    const file = answerPic(t.pic);
    const since = performance.now();
    const show = (src: string | null) => {
      if (gone) return;
      window.clearTimeout(wait);
      wait = window.setTimeout(() => {
        setIt({ t, src, dx: (Math.random() - 0.5) * 20, y: 838 + Math.random() * 34, tilt: (Math.random() - 0.5) * 14 });
        setOn(true);
        thingAppears(stage);
      }, Math.max(0, 250 + Math.random() * 900 - (performance.now() - since)));
    };
    const load = async () => {
      const p = file ? await pooledPortrait(file, 240) : null;
      if (!p) return show(null);
      const img = new Image();
      img.src = viaProxy(p.src);
      await img.decode().then(() => show(img.src), () => show(null));
    };
    // No connection: it comes with its emoji.
    const late = window.setTimeout(() => show(null), 6000);
    void load().catch(() => show(null)).finally(() => window.clearTimeout(late));
    return () => {
      gone = true;
      window.clearTimeout(wait);
      window.clearTimeout(late);
    };
  }, [near, stage, birthYear, x]);
  if (!it) return null;
  return (
    <button
      type="button"
      className={`rm-way${on ? ' is-on' : ''}`}
      style={{ left: `${((x + it.dx) / 3200) * 100}%`, top: `${(it.y / 1536) * 100}%`, ['--c' as string]: COLOR[stage], ['--tilt' as string]: `${it.tilt}deg` }}
      disabled={!on}
      onClick={() => onOpen(it.t)}
      aria-label={`${STAGE()[stage]}: ${it.t.name}`}
    >
      <span className="rm-way-pic">{it.src ? <img src={it.src} alt="" /> : <i>{it.t.emoji}</i>}</span>
      <b>{it.t.name}</b>
      {kept.has(wayMemoryId(it.t)) && <em role="img" aria-label={tr('kept', 'gemerkt')}>❤️</em>}
    </button>
  );
};

export const WayThings: React.FC<{ at: number | null; birthYear: number | null; /** Ids of the memories. */ kept: Set<string>; onOpen: (t: WayThing) => void }> = ({ at, birthYear, kept, onOpen }) => {
  // While something lies over the street, what is there stays there.
  const last = useRef(at);
  if (at !== null) last.current = at;
  const v = last.current;
  return (
    <>
      {SPOTS.map(([x, stage]) => <Spot key={x} x={x} stage={stage} near={v !== null && Math.abs(v - x / 3200) < NEAR} birthYear={birthYear} kept={kept} onOpen={onOpen} />)}
    </>
  );
};

/** One of them, large, with its author; it can be kept in the memory book. */
export const WayCard: React.FC<{
  thing: WayThing;
  /** It is in the memory book already. */
  memory?: CapturedMemory;
  birthYear: number | null;
  onSave: (m: CapturedMemory) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
  closeLabel?: string;
  /** Over the whole page instead of the room. */
  page?: boolean;
}> = ({ thing, memory, birthYear, onSave, onRemove, onClose, closeLabel, page }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  const file = answerPic(thing.pic);
  const kept = memory ? wayNote(memory) : '';
  const [note, setNote] = useState(kept);
  const keep = () => {
    onSave(wayMemory(thing, note, birthYear, memory));
    playChime();
    vibrate([60, 50, 60, 50, 180]);
    if (!memory) celebrate();
  };
  // What was typed is not lost when one walks on.
  const close = () => {
    if (memory && note.trim() !== kept) onSave(wayMemory(thing, note, birthYear, memory));
    onClose();
  };
  const card = (
    <div className={`rm-exit-ask${page ? ' is-page' : ''}`} onClick={(e) => e.target === e.currentTarget && close()} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={thing.name} tabIndex={-1} className="rm-way-card" style={{ ['--c' as string]: COLOR[thing.stage] }}>
        <small>{STAGE()[thing.stage]}</small>
        <h2>{thing.emoji} {thing.name}</h2>
        {file && <CommonsPhoto file={file} alt={thing.name} />}
        <p>{thing.line}</p>
        {memory ? (
          <div className="rm-way-kept">
            <strong role="status">❤️ {tr('In your memory book', 'In deinem Erinnerungsbuch')}</strong>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={1000} placeholder={tr('What do you connect with it? (optional)', 'Was verbindest du damit? (freiwillig)')} aria-label={tr('What do you connect with it?', 'Was verbindest du damit?')} />
            {note.trim() !== kept && <button type="button" className="is-keep" onClick={keep}>{tr('Save note', 'Notiz speichern')}</button>}
          </div>
        ) : (
          <button type="button" className="is-keep" onClick={keep}>🤍 {tr('That mattered to me: keep it', 'War mir wichtig: merken')}</button>
        )}
        <button type="button" onClick={close}>{closeLabel ?? tr('Walk on', 'Weiterlaufen')}</button>
        {memory && <button type="button" className="is-forget" onClick={() => { playTap(); setNote(''); onRemove(memory.id); }}>{tr('Don’t keep it after all', 'Doch nicht merken')}</button>}
      </div>
    </div>
  );
  return page ? createPortal(card, document.body) : card;
};
