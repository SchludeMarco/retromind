import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { vibrate } from '../lib/haptics';
import { tr } from '../lib/i18n';
import { burp, clink } from '../lib/pubSound';
import { noise, tone } from '../lib/roomGames';
import './pubGuests.css';

// Shady characters at the counter of the pub (Marco, 2026-12-28:
// "Es sollten noch 1 bis 3 zwielichtige Gestalten am Tresen sitzen, trinken und
// rauchen"). Who is there changes with every visit. Each is a picture of the
// legs and a sheet with 12 steps of the arm on its way up
// (scripts/stube-guests.py), and a second sheet of turning to the neighbour and
// talking with the hand. "Die Leute sind irgendwie voll starr" (Marco, the same
// evening): now they breathe and sway all the time, and somebody is always up to
// something – a sip, a story the neighbour answers, a toast. Tapped, they mumble.

type Who = 'hut' | 'muetze' | 'kapuze';
/** The middle of each, and the box round them, in the pixels of the pub's photo. */
const AT: Record<Who, number> = { hut: 1240, muetze: 1498, kapuze: 1756 };
const HALF = 290;
const TOP = 430;
const CUT = 960;
/** The legs reach a little up under the body (scripts/stube-guests.py). */
const OVER = 3.5;
/** Phones keep pictures by name for days (vercel.json): count up whenever they are rendered anew. */
const PICTURES = 3;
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
const PARDONS = [
  tr('Buuurp! … Pardon.', 'Rüüülps! … Tschuldigung.'),
  tr('Compliments to the brewery.', 'Kompliment an die Brauerei.'),
  tr('That was the pickled egg.', 'Das war das Solei.'),
  tr('Better out than in.', 'Was raus muss, muss raus.'),
];
let pardon = Math.floor(Math.random() * PARDONS.length);
/** When somebody last burped: it is only funny now and then. */
let burpedAt = 0;
const BURP_GAP = 40000;
let line = Math.floor(Math.random() * LINES.length);

const still = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms));
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Words one cannot make out, from a deep chest; `far`: not meant for you. */
function mumble(words = 7, far = 1) {
  let at = 0;
  for (let i = 0; i < words; i++) {
    const f = 88 + Math.random() * 34;
    tone(f, f * (0.86 + Math.random() * 0.2), 0.11, 'sawtooth', 0.045 * far, at);
    tone(f * 4.2, f * 3.6, 0.09, 'sine', 0.02 * far, at);
    at += 0.1 + Math.random() * 0.07;
  }
}

/** What one of them can do; each resolves once he sits as before. */
interface Acts {
  busy: () => boolean;
  sip: () => Promise<void>;
  talk: (ms: number, far?: number) => Promise<void>;
  /** Raises the glass to the neighbour; `met` is when the glasses meet. */
  toast: (met: () => void) => Promise<void>;
  laugh: () => void;
  burp: () => void;
}

const Guest: React.FC<{ who: Who; pct: (at: [number, number, number, number]) => React.CSSProperties; bright: string; ref: React.Ref<Acts> }> = ({ who, pct, bright, ref }) => {
  const sips = useRef<HTMLDivElement>(null);
  const talks = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [puff, setPuff] = useState(0);
  const [says, setSays] = useState<string | null>(null);
  const quiet = useRef(0);
  const busy = useRef(false);
  const gone = useRef(false);
  const at = useRef(0);
  const x = AT[who];

  /** Runs one of the two sheets from the step it shows to another. */
  const run = (sheet: 'sip' | 'talk', to: number, ms: number) =>
    new Promise<void>((done) => {
      const from = at.current;
      const el = (sheet === 'sip' ? sips : talks).current;
      const other = (sheet === 'sip' ? talks : sips).current;
      const t0 = performance.now();
      let shown = -1;
      const go = (now: number) => {
        if (gone.current || !el || !other) return done();
        const t = Math.min(1, Math.max(0, now - t0) / ms);
        const i = Math.round(from + (to - from) * t * t * (3 - 2 * t));
        if (i !== shown) {
          shown = at.current = i;
          el.style.backgroundPosition = `${((i % 4) / 3) * 100}% ${(Math.floor(i / 4) / 2) * 100}%`;
          el.style.visibility = 'visible';
          other.style.visibility = 'hidden';
        }
        if (t < 1) requestAnimationFrame(go);
        else done();
      };
      requestAnimationFrame(go);
    });

  const doing = async (what: () => Promise<void>) => {
    if (busy.current || gone.current) return;
    busy.current = true;
    try {
      await what();
    } finally {
      busy.current = false;
    }
  };
  const last = STEPS - 1;
  const laugh = () => {
    if (!still()) body.current?.animate([0, 1, 0, 1, 0, 1, 0, 1, 0].map((v) => ({ transform: `scaleY(${1 - v * 0.022})` })), { duration: 900, easing: 'ease-in-out' });
  };
  const say = (what: string, ms: number) => {
    setSays(what);
    window.clearTimeout(quiet.current);
    quiet.current = window.setTimeout(() => setSays(null), ms);
  };
  /** The beer comes back up: he rears up, shakes, and says sorry, more or less. */
  const letOut = () => {
    burpedAt = performance.now();
    void burp(false, (x - 1498) / 600);
    if (!still()) body.current?.animate([0, 1, 0.6, 1, 0.5, 0.8, 0].map((v) => ({ transform: `scaleY(${1 + v * 0.03})` })), { duration: 1000, easing: 'ease-in-out' });
    pardon = (pardon + 1) % PARDONS.length;
    say(PARDONS[pardon], 2800);
  };
  const acts: Acts = {
    burp: letOut,
    busy: () => busy.current,
    laugh,
    sip: () =>
      doing(async () => {
        await run('sip', last, 950);
        await sleep(between(700, 1500));
        await run('sip', 0, 1100);
        if (who === 'hut' && !gone.current) setPuff((n) => n + 1);
      }),
    talk: (ms, far = 0.35) =>
      doing(async () => {
        await run('talk', last, 1000);
        const end = performance.now() + ms;
        // The hand goes along with the words.
        while (performance.now() < end && !gone.current) {
          if (!document.hidden) mumble(3 + Math.floor(Math.random() * 5), far);
          await run('talk', 6 + Math.floor(Math.random() * 3), between(260, 480));
          await run('talk', last, between(240, 420));
          await sleep(between(80, 420));
        }
        await run('talk', 0, 1100);
      }),
    toast: (met) =>
      doing(async () => {
        // The steps at which the two glasses are side by side.
        const meet = 6;
        await run('talk', meet - 2, 800);
        await sleep(180);
        await run('talk', meet, 150);
        met();
        await sleep(120);
        await run('talk', meet - 1, 160);
        await sleep(420);
        await run('talk', 0, 600);
        await run('sip', last, 850);
        await sleep(between(900, 1500));
        await run('sip', 0, 1100);
      }),
  };
  useImperativeHandle(ref, () => acts);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      window.clearTimeout(quiet.current);
    };
  }, []);

  const taps = useRef(0);
  const talk = () => {
    // Every third time there is no answer, only this.
    if (++taps.current % 3 === 0) {
      letOut();
      vibrate([220, 40, 160, 40, 120]);
      return;
    }
    line = (line + 1) % LINES.length;
    say(LINES[line], 3800);
    if (still() || busy.current) mumble();
    else void acts.talk(1500, 1);
    noise(300, 0.05, 0.1, 1);
    // He grumbles something back.
    vibrate([60, 70, 90, 70, 60, 70, 110]);
  };
  const look = { filter: `brightness(${bright})` };
  const top = pct([x - HALF, TOP, HALF * 2, CUT - TOP]);
  return (
    <>
      <div className={`rm-guest is-${who}`} aria-hidden="true">
        <div className="rm-guest-legs" style={{ ...pct([x - HALF, CUT - OVER, HALF * 2, END - CUT + OVER]), ...look, backgroundImage: `url(/stube/gaeste/${who}-unten.webp?v=${PICTURES})` }} />
        {/* Sways and breathes about the waist: the seam with the legs stays where it is. */}
        <div className="rm-guest-sway" style={top}>
          <div ref={body} className="rm-guest-body">
            <div ref={sips} className="rm-guest-top" style={{ ...look, backgroundImage: `url(/stube/gaeste/${who}-oben.webp?v=${PICTURES})` }} />
            <div ref={talks} className="rm-guest-top" style={{ ...look, visibility: 'hidden', backgroundImage: `url(/stube/gaeste/${who}-reden.webp?v=${PICTURES})` }} />
          </div>
        </div>
        {puff > 0 && <i key={puff} className="rm-guest-puff" style={pct([x + 30, 500, 130, 130])} />}
      </div>
      <button type="button" className="rm-stube-thing is-guest" style={{ ...pct([x - 85, 806, 170, 330]), ['--rm-area' as string]: '#c79a45' }} onClick={talk} aria-label={tr('Talk to the guest at the counter', 'Den Gast am Tresen ansprechen')} />
      {says && <p className="rm-hobby-say is-guest" role="status" style={{ left: `${(x / 2048) * 100}%`, top: `${(470 / 1536) * 100}%` }}>{says}</p>}
    </>
  );
};

export const PubGuests: React.FC<{ pct: (at: [number, number, number, number]) => React.CSSProperties; bright: string }> = ({ pct, bright }) => {
  // Rolled anew each time one comes in: two or three, so that they have company.
  const [who] = useState<Who[]>(() => {
    const all: Who[] = ['hut', 'muetze', 'kapuze'];
    // The two on the right face each other; the one with the hat may be missing.
    if (Math.random() < 0.35) all.splice(Math.random() < 0.7 ? 0 : 1, 1);
    return all;
  });
  const them = useRef<Partial<Record<Who, Acts | null>>>({});

  // Somebody is always up to something.
  useEffect(() => {
    if (still()) return;
    let live = true;
    let sinceToast = 1;
    const get = (w: Who) => them.current[w] ?? null;
    const free = (w: Who) => !!get(w) && !get(w)!.busy();
    void (async () => {
      await sleep(700);
      while (live) {
        if (document.hidden) {
          await sleep(1500);
          continue;
        }
        const idle = who.filter(free);
        const dice = Math.random();
        if (free('muetze') && free('kapuze') && ++sinceToast > 3 && dice < 0.5) {
          sinceToast = 0;
          let met = false;
          const clash = () => {
            if (!met && live) void clink();
            met = true;
          };
          void get('kapuze')!.toast(clash);
          void get('muetze')!.toast(clash).then(() => live && Math.random() < 0.6 && who.forEach((w) => get(w)?.laugh()));
        } else if (idle.length) {
          const one = idle[Math.floor(Math.random() * idle.length)];
          if (dice < 0.62 && idle.length > 1) {
            // A story, and an answer or a laugh from next to him.
            const near: Who = one === 'muetze' ? (who.includes('kapuze') ? 'kapuze' : 'hut') : who.includes('muetze') ? 'muetze' : one === 'hut' ? 'kapuze' : 'hut';
            const ms = between(1600, 3600);
            void get(one)!.talk(ms).then(() => {
              if (!live) return;
              if (Math.random() < 0.55) void get(near)?.talk(between(900, 2200));
              else get(near)?.laugh();
            });
          } else
            void get(one)!.sip().then(() => {
              if (!live || document.hidden || performance.now() - burpedAt < BURP_GAP || Math.random() < 0.5) return;
              get(one)?.burp();
              window.setTimeout(() => live && who.forEach((w) => w !== one && get(w)?.laugh()), 700);
            });
        }
        await sleep(between(900, 2600));
      }
    })();
    return () => {
      live = false;
    };
  }, [who]);

  return <>{who.map((w) => <Guest key={w} who={w} pct={pct} bright={bright} ref={(a) => { them.current[w] = a; }} />)}</>;
};
