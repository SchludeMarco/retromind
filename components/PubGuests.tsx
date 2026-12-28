import React, { useEffect, useRef, useState } from 'react';
import { tr } from '../lib/i18n';
import { noise, tone } from '../lib/roomGames';
import './pubGuests.css';

// One to three shady characters at the counter of the pub (Marco, 2026-12-28:
// "Es sollten noch 1 bis 3 zwielichtige Gestalten am Tresen sitzen, trinken und
// rauchen"). Who is there changes with every visit. Each is a picture of the
// legs and a sheet with 12 steps of the arm on its way up
// (scripts/stube-guests.py); between two sips they sit still. Tapped, they mumble.

type Who = 'hut' | 'muetze' | 'kapuze';
/** The middle of each, and the box round them, in the pixels of the pub's photo. */
const AT: Record<Who, number> = { hut: 1240, muetze: 1498, kapuze: 1756 };
const HALF = 290;
const TOP = 430;
const CUT = 990;
const END = 1330;
const STEPS = 12;

const LINES = [
  tr('You didn’t see anything.', 'Du hast hier nichts gesehen.'),
  tr('Are you from the tax office?', 'Bist du vom Finanzamt?'),
  tr('Psst … genuine Swiss watches.', 'Psst … echte Schweizer Uhren.'),
  tr('That stool belongs to Kalle.', 'Der Hocker gehört dem Kalle.'),
  tr('I’m only here for the Frikadellen.', 'Ich bin nur wegen der Frikadellen hier.'),
  tr('Everything used to be smokier.', 'Früher war mehr Qualm.'),
  tr('My wife thinks I’m at choir practice.', 'Meine Frau denkt, ich bin im Gesangverein.'),
  tr('What are you looking at?', 'Was guckst du?'),
  tr('One more, then I’m off. Honestly.', 'Noch eins, dann geh ich. Ehrlich.'),
  tr('Never play the landlord for money.', 'Spiel nie um Geld gegen den Wirt.'),
];
let line = Math.floor(Math.random() * LINES.length);

const calm = () => document.documentElement.classList.contains('rm-eco') || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Words one cannot make out, from a deep chest. */
function mumble() {
  let at = 0;
  for (let i = 0; i < 7; i++) {
    const f = 88 + Math.random() * 34;
    tone(f, f * (0.86 + Math.random() * 0.2), 0.11, 'sawtooth', 0.045, at);
    tone(f * 4.2, f * 3.6, 0.09, 'sine', 0.02, at);
    at += 0.1 + Math.random() * 0.07;
  }
}

const Guest: React.FC<{ who: Who; pct: (at: [number, number, number, number]) => React.CSSProperties; bright: string }> = ({ who, pct, bright }) => {
  const sheet = useRef<HTMLDivElement>(null);
  const [puff, setPuff] = useState(0);
  const [says, setSays] = useState<string | null>(null);
  const quiet = useRef(0);
  const x = AT[who];

  useEffect(() => {
    if (calm()) return;
    let raf = 0;
    let timer = 0;
    const show = (i: number) => {
      if (sheet.current) sheet.current.style.backgroundPosition = `${((i % 4) / 3) * 100}% ${(Math.floor(i / 4) / 2) * 100}%`;
    };
    const move = (up: boolean, then: () => void) => {
      const t0 = performance.now();
      let shown = -1;
      const go = (now: number) => {
        const t = Math.min(1, Math.max(0, now - t0) / (up ? 1050 : 1250));
        const i = Math.round((up ? t : 1 - t) * (STEPS - 1));
        if (i !== shown) show((shown = i));
        if (t < 1) raf = requestAnimationFrame(go);
        else then();
      };
      raf = requestAnimationFrame(go);
    };
    const wait = (ms: number, then: () => void) => (timer = window.setTimeout(then, ms));
    const sip = () => {
      if (document.hidden) return wait(4000, sip);
      move(true, () => wait(1100 + Math.random() * 1100, () => move(false, () => {
        if (who === 'hut') setPuff((n) => n + 1);
        wait(4500 + Math.random() * 8000, sip);
      })));
    };
    wait(1200 + Math.random() * 6000, sip);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [who]);
  useEffect(() => () => window.clearTimeout(quiet.current), []);

  const talk = () => {
    line = (line + 1) % LINES.length;
    setSays(LINES[line]);
    mumble();
    noise(300, 0.05, 0.1, 1);
    window.clearTimeout(quiet.current);
    quiet.current = window.setTimeout(() => setSays(null), 3800);
  };
  const look = { filter: `brightness(${bright})` };
  return (
    <>
      <div className="rm-guest" aria-hidden="true">
        <div className="rm-guest-legs" style={{ ...pct([x - HALF, CUT, HALF * 2, END - CUT]), ...look, backgroundImage: `url(/stube/gaeste/${who}-unten.webp)` }} />
        <div ref={sheet} className="rm-guest-top" style={{ ...pct([x - HALF, TOP, HALF * 2, CUT - TOP]), ...look, backgroundImage: `url(/stube/gaeste/${who}-oben.webp)` }} />
        {puff > 0 && <i key={puff} className="rm-guest-puff" style={pct([x + 30, 500, 130, 130])} />}
      </div>
      <button type="button" className="rm-stube-thing is-guest" style={{ ...pct([x - 85, 806, 170, 330]), ['--rm-area' as string]: '#c79a45' }} onClick={talk} aria-label={tr('Talk to the guest at the counter', 'Den Gast am Tresen ansprechen')} />
      {says && <p className="rm-hobby-say is-guest" role="status" style={{ left: `${(x / 2048) * 100}%`, top: `${(470 / 1536) * 100}%` }}>{says}</p>}
    </>
  );
};

export const PubGuests: React.FC<{ pct: (at: [number, number, number, number]) => React.CSSProperties; bright: string }> = ({ pct, bright }) => {
  // Rolled anew each time one comes in.
  const [who] = useState<Who[]>(() => {
    const all: Who[] = ['hut', 'muetze', 'kapuze'];
    const n = [1, 2, 2, 3, 3][Math.floor(Math.random() * 5)];
    while (all.length > n) all.splice(Math.floor(Math.random() * all.length), 1);
    return all;
  });
  return <>{who.map((w) => <Guest key={w} who={w} pct={pct} bright={bright} />)}</>;
};
