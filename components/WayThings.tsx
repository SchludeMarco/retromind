import React, { useEffect, useRef, useState } from 'react';
import { answerPic } from '../lib/answerPics';
import { pooledPortrait } from '../lib/heroes';
import { tr } from '../lib/i18n';
import { viaProxy } from '../lib/privacy';
import { thingAppears } from '../lib/streetSound';
import { wayThing, type Stage, type WayThing } from '../lib/wayThings';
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

const Spot: React.FC<{ x: number; stage: Stage; near: boolean; birthYear: number | null; onOpen: (t: WayThing) => void }> = ({ x, stage, near, birthYear, onOpen }) => {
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
    </button>
  );
};

export const WayThings: React.FC<{ at: number | null; birthYear: number | null; onOpen: (t: WayThing) => void }> = ({ at, birthYear, onOpen }) => {
  // While something lies over the street, what is there stays there.
  const last = useRef(at);
  if (at !== null) last.current = at;
  const v = last.current;
  return (
    <>
      {SPOTS.map(([x, stage]) => <Spot key={x} x={x} stage={stage} near={v !== null && Math.abs(v - x / 3200) < NEAR} birthYear={birthYear} onOpen={onOpen} />)}
    </>
  );
};

/** One of them, large, with its author. */
export const WayCard: React.FC<{ thing: WayThing; onClose: () => void }> = ({ thing, onClose }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.querySelector('button')?.focus({ preventScroll: true }), []);
  const file = answerPic(thing.pic);
  return (
    <div className="rm-exit-ask" onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={thing.name} className="rm-way-card" style={{ ['--c' as string]: COLOR[thing.stage] }}>
        <small>{STAGE()[thing.stage]}</small>
        <h2>{thing.emoji} {thing.name}</h2>
        {file && <CommonsPhoto file={file} alt={thing.name} />}
        <p>{thing.line}</p>
        <button type="button" onClick={onClose}>{tr('Walk on', 'Weiterlaufen')}</button>
      </div>
    </div>
  );
};
