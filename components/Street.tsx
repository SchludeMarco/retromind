import React, { useEffect, useRef, useState } from 'react';
import type { RoomShot } from '../lib/daylight';
import { tr } from '../lib/i18n';
import { bikeBell, doorChime, gumMachine, kickCan, lampSound, meow, phoneLift, phoneRing, ripPaper, rocket, splash } from '../lib/streetSound';
import { useLooseContact } from './PubDoor';
import { StreetTrees } from './StreetTrees';
import { StreetRadio } from './StreetRadio';
import { WayThings } from './WayThings';
import type { WayThing } from '../lib/wayThings';
import './street.css';

// The street from the room with the fire to the corner pub. Marco, 2026-12-31:
// "Zwischen Kaminzimmer und s Kneiple sollte eine straße sein, die von neu und
// sauber zu alt, gebraucht und dreckig wird. Man soll es hören und sehen", "Lass
// dir gerne noch mehr für den weg einfallen". The picture is rendered by
// scripts/stube-strasse.py, which prints where things are; what moves and what
// one can touch lies over it. Its sounds: lib/streetSound.ts.

export const STREET_W = 3200;
const H = 1536;
const pc = (v: number, of: number) => `${(v / of) * 100}%`;
const box = (x: number, y: number, w: number, h: number): React.CSSProperties => ({ left: pc(x, STREET_W), top: pc(y, H), width: pc(w, STREET_W), height: pc(h, H) });

/** New Year's Eve and the night after: fireworks in the sky. */
const newYear = (d = new Date()) => (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() >= 16) || (d.getMonth() === 0 && d.getDate() === 1 && (d.getHours() < 6 || d.getHours() >= 17));

const pick = <T,>(list: T[], not?: T): T => {
  const rest = list.filter((x) => x !== not);
  return rest[Math.floor(Math.random() * rest.length)];
};
const CALLS = () => [
  tr('“Hello? This is 1985. Bring some change!”', '„Hallo? Hier ist 1985. Bring Kleingeld mit!“'),
  tr('“Come home when the street lights go on!”', '„Komm heim, wenn die Laternen angehen!“'),
  tr('“Be quick, others want to call, too.”', '„Fass dich kurz, andere wollen auch noch!“'),
  tr('“The number you have dialed is not in service.”', '„Kein Anschluss unter dieser Nummer.“'),
  tr('“We’re already in the pub. Where are you?”', '„Wir sind schon im Kneiple. Wo bleibst du?“'),
];
const PRIZES = () => [
  tr('A red one! Tastes for ten seconds.', 'Ein roter! Schmeckt zehn Sekunden lang.'),
  tr('A plastic ring with a skull. Jackpot!', 'Ein Plastikring mit Totenkopf. Hauptgewinn!'),
  tr('Stuck. Just like back then.', 'Klemmt. Genau wie früher.'),
  tr('A blue one! Show your tongue.', 'Ein blauer! Zeig mal die Zunge.'),
  tr('A bouncy ball! Gone already.', 'Ein Flummi! Und schon weg.'),
];
const POSTERS = () => [
  tr('Under it: a circus from 1974.', 'Darunter: ein Zirkus von 1974.'),
  tr('Under it: disco at the parish hall, 1981.', 'Darunter: Disco im Gemeindehaus, 1981.'),
  tr('Under it: another poster.', 'Darunter: noch ein Plakat.'),
  tr('Under it: Silverstein, on tour. Your voice was gone for three days.', 'Darunter: Silverstein auf Tour. Drei Tage heiser danach.'),
  tr('Under it: Slipknot. The mosh pit still hurts.', 'Darunter: Slipknot. Der Moshpit tut heute noch weh.'),
];

type Say = { text: string; x: number; y: number; id: number };
const SPARKS = Array.from({ length: 26 }, (_, i) => {
  const a = (i / 13) * Math.PI * 2 + (i > 12 ? 0.24 : 0);
  const r = i > 12 ? 52 : 92;
  return [Math.cos(a) * r, Math.sin(a) * r] as const;
});
const COLORS = ['#ffd23f', '#ff4fd8', '#39ff88', '#29d4ff', '#ff6a3c', '#ffffff'];

interface Props {
  /** Where it begins and how wide it is, as shares of the whole. */
  left: number;
  width: number;
  shots: { s: RoomShot; style: React.CSSProperties }[];
  weight: (s: RoomShot) => number;
  /** A shower: clouds take light away. */
  rain: boolean;
  load: boolean;
  /** How far along it one is (0 … 1), or null. */
  at: number | null;
  /** Nothing lies over the room: things move and make sounds. */
  awake: boolean;
  /** No flicker (eco, reduced motion). */
  still: boolean;
  /** One is in the pub or in the house. */
  away: boolean;
  /** Back through the front door (components/FrontDoor.tsx). */
  onHome: () => void;
  birthYear: number | null;
  /** Ids of the memories: what was kept carries a heart. */
  kept: Set<string>;
  /** One of the things on the way is tapped. */
  onThing: (t: WayThing) => void;
  /** The boom box that plays is tapped. */
  onSong: () => void;
}

export const Street: React.FC<Props> = ({ left, width, shots, weight, rain, load, at, awake, still, away, onHome, birthYear, kept, onThing, onSong }) => {
  const ref = useRef<HTMLDivElement>(null);
  const here = awake && at !== null;
  useLooseContact(ref, here && !still && at > 0.3, lampSound);
  const [say, setSay] = useState<Say | null>(null);
  const tell = (text: string, x: number, y: number) => setSay({ text, x, y, id: Date.now() });
  useEffect(() => {
    if (!say) return;
    const t = window.setTimeout(() => setSay(null), 4200);
    return () => window.clearTimeout(t);
  }, [say]);

  // The telephone rings as one comes by, until somebody answers or it gives up.
  const [ringing, setRinging] = useState(false);
  const rung = useRef(false);
  // Picked up: that ends the ringing.
  const [answered, setAnswered] = useState(0);
  const atBox = here && at > 0.36 && at < 0.68;
  useEffect(() => {
    if (!atBox || rung.current) return;
    let n = 0;
    let t = 0;
    const ring = () => {
      rung.current = true;
      if (n++ === 4) return setRinging(false);
      setRinging(true);
      phoneRing();
      t = window.setTimeout(ring, 2600);
    };
    t = window.setTimeout(ring, 700);
    return () => {
      window.clearTimeout(t);
      setRinging(false);
    };
  }, [atBox, answered]);
  const answer = () => {
    rung.current = true;
    setRinging(false);
    setAnswered((n) => n + 1);
    phoneLift();
    tell(pick(CALLS(), say?.text), 1708, 395);
  };

  const [cat, setCat] = useState(0);
  const [can, setCan] = useState(0);
  const [wet, setWet] = useState(0);

  // Rockets over the roofs.
  const party = newYear();
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number; c: string }[]>([]);
  const burst = (own: boolean) => {
    setBursts((b) => [...b.slice(-3), { id: Date.now() + Math.random(), x: pick([170, 330, 520, 700, 1080, 1340, 1500]) + Math.random() * 60, y: 60 + Math.random() * 110, c: pick(COLORS) }]);
    rocket(own);
  };
  useEffect(() => {
    if (!party || !here || still) return;
    let t = 0;
    const next = () => {
      t = window.setTimeout(() => {
        burst(false);
        next();
      }, 1100 + Math.random() * 3200);
    };
    next();
    return () => window.clearTimeout(t);
  }, [party, here, still]);

  const lit = Math.min(1, 0.3 * weight('day') + 0.5 * weight('morning') + weight('evening') + weight('night') + (rain ? 0.2 : 0));
  const thing = (id: string, r: [number, number, number, number], label: string, onClick: () => void, call?: string) => (
    <button key={id} type="button" className={`rm-stube-thing is-street-${id}`} style={{ ...box(...r), ['--rm-area' as string]: '#ffd36b' }} onClick={onClick} aria-label={label}>
      {call && <span className="rm-stube-label">{call}</span>}
    </button>
  );
  const run = here && !still ? '' : ' is-paused';
  return (
    <div ref={ref} className={`rm-street${run}`} style={{ left: `${left * 100}%`, width: `${width * 100}%` }} inert={away}>
      <div className="rm-street-scene" aria-hidden="true">
        {load && shots.map(({ s, style }) => <img key={s} src={`/stube/strasse/${s}.webp`} alt="" decoding="async" className="rm-stube-photo" style={style} />)}
        {load && <StreetTrees weight={weight} run={!still && awake && !away} />}
        <div className={`rm-street-clouds${rain ? ' is-on' : ''}`} />
        {load && (
          <>
            {party && (
              <div className="rm-street-sky">
                {bursts.map((b) => (
                  <svg key={b.id} viewBox="-100 -100 200 200" style={{ ...box(b.x - 130, b.y - 130, 260, 260), color: b.c }}>
                    <circle r="16" className="rm-street-flash" />
                    <g>{SPARKS.map(([x, y], i) => <path key={i} d={`M${x * 0.55} ${y * 0.55}L${x} ${y}`} />)}</g>
                  </svg>
                ))}
              </div>
            )}
            {/* The old lamp and the neon sign, a picture of their own that flickers. */}
            <img className="rm-street-light" src="/stube/strasse/licht.webp" alt="" decoding="async" style={{ left: pc(1300, STREET_W), width: pc(1900, STREET_W), ['--rm-lit' as string]: lit }} />
            <i className="rm-street-halo" style={{ ...box(2429 - 210, 228 - 210, 420, 420), ['--rm-lit' as string]: lit }} />
            <i className="rm-street-halo is-neon" style={{ ...box(1960, 270, 500, 240), ['--rm-lit' as string]: lit }} />
            <i className="rm-street-halo is-new" style={{ ...box(797 - 230, 70 - 150, 460, 300), opacity: 0.25 + 0.75 * lit }} />
            {/* Steam out of the drain, rings in the puddles. */}
            {[0, 1, 2].map((i) => <i key={i} className="rm-street-steam" style={{ ...box(2370, 790, 220, 340), ['--rm-i' as string]: i }} />)}
            {[[2290, 1080], [2760, 1046], [2390, 1086], [3020, 1122], [2860, 1050]].map(([x, y], i) => <i key={i} className="rm-street-ring" style={{ ...box(x - 45, y - 15, 90, 30), ['--rm-i' as string]: i }} />)}
            {wet > 0 && <i key={wet} className="rm-street-splash" style={box(2230, 960, 200, 130)} />}
            {/* A page of a newspaper in the wind, and somebody who lives here. */}
            <svg className="rm-street-paper" viewBox="0 0 60 44" style={box(1500, 990, 74, 54)}>
              <path d="M3 9 L28 3 L57 11 L54 40 L29 33 L5 40z" fill="#cfc6ae" /><path d="M28 3 L29 33" stroke="#8f8670" strokeWidth="1.4" />
              <path d="M8 14l16-4M8 20l16-4M9 26l16-4M34 11l18 5M34 17l18 5M34 23l18 5" stroke="#5b5444" strokeWidth="2" />
            </svg>
            <svg className="rm-street-rat" viewBox="0 0 90 34" style={box(2480, 946, 84, 32)}>
              <path d="M32 24 C16 30 10 14 1 20" fill="none" stroke="#6b4a40" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M26 27 C24 10 48 4 62 12 C70 11 80 18 87 24 C84 28 74 28 66 28z" fill="#1d1714" /><circle cx="66" cy="11" r="5" fill="#2c211d" /><circle cx="77" cy="19" r="1.7" fill="#ffcf7a" />
              <g className="rm-street-legs" stroke="#1d1714" strokeWidth="3" strokeLinecap="round"><path d="M38 26l-4 7M46 27l3 6" /><path d="M62 27l-3 6M69 27l4 6" /></g>
            </svg>
          </>
        )}
      </div>
      {load && (
        <>
          <svg key={`cat${cat}`} className={`rm-street-cat${cat ? ' is-up' : ''}`} viewBox="0 0 100 130" style={box(2494, 622, 104, 134)} aria-hidden="true">
            <path className="rm-street-tail" d="M72 118 C100 116 96 88 88 78" fill="none" stroke="#0d0b0c" strokeWidth="8" strokeLinecap="round" />
            <path d="M24 126 C14 92 26 66 36 56 C24 48 24 32 28 24 L27 5 L42 17 C48 15 54 15 60 17 L74 5 L73 25 C78 36 76 48 65 56 C80 70 86 96 78 126z" fill="#0d0b0c" stroke="#5a4026" strokeOpacity="0.55" strokeWidth="1.4" />
            <g className="rm-street-eyes"><ellipse cx="41" cy="33" rx="6" ry="5" fill="#d8f04a" /><ellipse cx="60" cy="33" rx="6" ry="5" fill="#d8f04a" /><ellipse cx="41" cy="33" rx="1.6" ry="4.6" /><ellipse cx="60" cy="33" rx="1.6" ry="4.6" /></g>
          </svg>
          <div className={`rm-street-can${can % 2 ? ' is-off' : ''}`} style={box(2120, 1176, 84, 52)} aria-hidden="true">
            <svg viewBox="0 0 84 52" className={can ? `is-kicked-${can % 2 ? 'a' : 'b'}` : ''}>
              <ellipse cx="42" cy="47" rx="36" ry="5" fill="#000" opacity="0.45" />
              <g><path d="M12 12 L66 8 C74 14 74 38 66 44 L12 40 C5 34 5 18 12 12z" fill="#b8231c" /><path d="M20 12 L34 11 L30 41 L20 40z" fill="#e8e2d4" /><path d="M44 10 L52 24 L44 43" fill="none" stroke="#6d120e" strokeWidth="3" /><ellipse cx="66" cy="26" rx="7" ry="18" fill="#a9adb0" /><ellipse cx="66" cy="26" rx="4" ry="12" fill="#6f7376" /></g>
            </svg>
          </div>
          {party && thing('rakete', [90, 40, 620, 200], tr('Launch a rocket', 'Eine Rakete zünden'), () => burst(true), `🎆 ${tr('Launch a rocket!', 'Zünd eine Rakete!')}`)}
          {thing('zuhause', [112, 482, 190, 412], tr('Front door: back into the house', 'Haustür: zurück ins Haus'), onHome, `🏠 ${tr('Home', 'Nach Hause')}`)}
          {thing('klingel', [292, 610, 80, 110], tr('Ring the bell of the new house', 'Am Neubau klingeln'), () => { doorChime(); tell(tr('Nobody home. Everyone’s in the pub.', 'Keiner da. Sind alle im Kneiple.'), 332, 600); })}
          {thing('fahrrad', [595, 701, 344, 233], tr('Bicycle bell', 'Fahrradklingel'), bikeBell, `🔔 ${tr('Ring!', 'Klingel mal!')}`)}
          {thing('kaugummi', [1466, 615, 150, 160], tr('Chewing gum machine', 'Kaugummiautomat'), () => { gumMachine(); window.setTimeout(() => tell(pick(PRIZES()), 1540, 610), 850); }, tr('10 pfennigs', '10 Pfennig'))}
          {thing('telefon', [1605, 413, 205, 524], ringing ? tr('The telephone is ringing: answer it', 'Das Telefon klingelt: rangehen') : tr('Telephone box', 'Telefonzelle'), answer, ringing ? `📞 ${tr('Answer it!', 'Geh ran!')}` : undefined)}
          {thing('saeule', [1812, 380, 162, 560], tr('Pillar with posters: tear one off', 'Litfaßsäule: ein Plakat abreißen'), () => { ripPaper(); tell(pick(POSTERS(), say?.text), 1893, 370); })}
          {thing('neon', [1990, 343, 440, 100], tr('Sign of the video shop', 'Schild der Videothek'), () => { lampSound(false); tell(tr('Please rewind before returning!', 'Bitte vor der Rückgabe zurückspulen!'), 2210, 340); })}
          {thing('katze', [2484, 612, 124, 160], tr('Cat', 'Katze'), () => { const cross = cat % 3 === 2; meow(cross); setCat((n) => n + 1); tell(cross ? tr('Hiss!', 'Fauch!') : tr('Meow.', 'Miau.'), 2546, 605); })}
          {thing('pfuetze', [2200, 1040, 270, 80], tr('Puddle: jump in', 'Pfütze: reinspringen'), () => { splash(); setWet((n) => n + 1); })}
          <StreetRadio still={still} here={here} onOpen={onSong} />
          {!away && <WayThings at={at} birthYear={birthYear} kept={kept} onOpen={onThing} />}
          {thing('dose', [can % 2 ? 2560 : 2095, 1150, 135, 100], tr('Kick the can', 'Dose kicken'), () => { kickCan(); setCan((n) => n + 1); }, `🥫 ${tr('Kick it!', 'Kick mich!')}`)}
        </>
      )}
      {ringing && <i className="rm-street-ringing" style={box(1640, 560, 130, 130)} aria-hidden="true" />}
      <div role="status" className="rm-street-say-at" style={say ? { left: pc(say.x, STREET_W), top: pc(say.y, H) } : undefined}>
        {say && <p key={say.id} className="rm-street-say">{say.text}</p>}
      </div>
    </div>
  );
};
