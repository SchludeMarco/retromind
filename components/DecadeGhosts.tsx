import React, { useMemo } from 'react';

// Shapes of the destination's decade flicker up in the pull of the time
// machine (Marco, 2026-12-14: "beim Starten der Zeitreise verschiedene
// Symbole des entsprechenden Ziel-Jahrzehnts … nur verwaschene Umrandungen
// … ein paar Symbole … nur kurz"). A handful of outlines only, blurred and
// glowing like something seen through the swirl, each for well under a
// second, drifting towards the centre as they fade. Used by the start
// (components/SplashScreen) and a new destination (components/TimeWarp);
// nothing when motion is reduced.

type Glyph = string[]; // stroke paths in a 48×48 box

const G: Record<string, Glyph> = {
  // 1940s
  radio: ['M8 16h32v24H8z', 'M14 16 24 7l10 9', 'M13 22h14v13H13z', 'M34 24a2 2 0 1 0 0.1 0M34 32a2 2 0 1 0 0.1 0'],
  gramophone: ['M8 32h26v10H8z', 'M6 32h30', 'M14 32l8-6', 'M22 26 30 8M22 26l20-4', 'M30 8c8 0 13 6 12 14'],
  fedora: ['M6 30c6 4 30 4 36 0', 'M12 30c0-8 2-14 12-14s12 6 12 14', 'M14 25h20', 'M20 16c2 3 6 3 8 0'],
  locomotive: ['M6 22h24v12H6z', 'M30 12h12v22H30z', 'M33 16h6v6h-6z', 'M10 22v-8h5v8', 'M12 38a4 4 0 1 0 0.1 0M24 38a4 4 0 1 0 0.1 0M37 38a3 3 0 1 0 0.1 0'],
  // 1950s
  jukebox: ['M10 42V18a14 14 0 0 1 28 0v24z', 'M15 22a9 9 0 0 1 18 0', 'M15 28h18M15 33h18', 'M15 38h18'],
  scooter: ['M10 36a5 5 0 1 0 0.1 0M38 36a5 5 0 1 0 0.1 0', 'M12 36c0-6 4-11 12-11h8l6 11H12z', 'M30 26 32 12h6', 'M16 26h8'],
  milkshake: ['M14 14h20l-4 30H18z', 'M12 14h24', 'M26 14 30 4', 'M16 22h16'],
  tube_tv: ['M6 12h36v26H6z', 'M10 16h22v18H10z', 'M37 20a1.5 1.5 0 1 0 0.1 0M37 27a1.5 1.5 0 1 0 0.1 0', 'M18 6l6 6 6-6'],
  // 1960s
  peace: ['M24 6a18 18 0 1 0 0.1 0', 'M24 6v36', 'M24 24 11 37M24 24l13 13'],
  rocket: ['M24 4c8 6 10 18 6 30H18C14 22 16 10 24 4z', 'M18 34l-6 8 8-2M30 34l6 8-8-2', 'M24 18a3 3 0 1 0 0.1 0', 'M21 40h6'],
  bus: ['M6 16c0-4 3-6 7-6h22c4 0 7 2 7 6v20H6z', 'M10 16h28v8H10z', 'M24 10v26', 'M12 40a3 3 0 1 0 0.1 0M36 40a3 3 0 1 0 0.1 0'],
  flower: ['M24 18a6 6 0 1 0 0.1 0', 'M24 12c0-8 8-8 6-2M30 18c8 0 8 8 2 6M24 30c0 8-8 8-6 2M18 24c-8 0-8-8-2-6', 'M24 30v14'],
  // 1970s
  disco: ['M24 10a15 15 0 1 0 0.1 0', 'M9 25h30M12 17h24M12 33h24', 'M24 10c-6 6-6 24 0 30M24 10c6 6 6 24 0 30', 'M24 4v6'],
  cassette: ['M4 12h40v26H4z', 'M10 16h28v12H10z', 'M17 22a3 3 0 1 0 0.1 0M31 22a3 3 0 1 0 0.1 0', 'M12 38l4-6h16l4 6'],
  rollerskate: ['M10 8h12v16c8 0 16 2 16 10H10z', 'M10 34h28', 'M14 40a4 4 0 1 0 0.1 0M34 40a4 4 0 1 0 0.1 0', 'M14 14h6M14 19h6'],
  lavalamp: ['M18 6h12l6 30H12z', 'M14 36h20l-4 8H18z', 'M22 14a3 4 0 1 0 0.1 0M26 26a4 5 0 1 0 0.1 0'],
  // 1980s
  walkman: ['M10 6h28v36H10z', 'M14 12h20v14H14z', 'M20 19a2 2 0 1 0 0.1 0M28 19a2 2 0 1 0 0.1 0', 'M14 32h6M22 32h6M30 32h4'],
  cube: ['M24 6 40 14v20L24 42 8 34V14z', 'M8 14l16 8 16-8M24 22v20', 'M16 10l16 8M32 10 16 18'],
  handheld: ['M12 4h24v40H12z', 'M16 8h16v14H16z', 'M18 32h6M21 29v6', 'M30 30a1.5 1.5 0 1 0 0.1 0M27 34a1.5 1.5 0 1 0 0.1 0'],
  vhs: ['M4 14h40v22H4z', 'M14 20h20v10H14z', 'M19 25a3 3 0 1 0 0.1 0M29 25a3 3 0 1 0 0.1 0', 'M8 18h4'],
  // 1990s
  tamagotchi: ['M24 4c10 0 16 10 16 22s-7 18-16 18S8 38 8 26 14 4 24 4z', 'M16 16h16v12H16z', 'M17 35a2 2 0 1 0 0.1 0M24 37a2 2 0 1 0 0.1 0M31 35a2 2 0 1 0 0.1 0'],
  cd: ['M24 6a18 18 0 1 0 0.1 0', 'M24 20a4 4 0 1 0 0.1 0', 'M24 11c-7 0-13 6-13 13'],
  brickphone: ['M14 10h16v34H14z', 'M26 10V3', 'M17 14h10v8H17z', 'M17 27h3M22 27h3M17 31h3M22 31h3M17 35h3M22 35h3'],
  floppy: ['M8 6h26l6 6v30H8z', 'M15 6v10h16V6', 'M14 26h20v16H14z', 'M27 9v4'],
  // 2000s
  flipphone: ['M14 4h20v18H14z', 'M14 26h20v18H14z', 'M17 7h14v12H17z', 'M18 31h12M18 35h12M18 39h12'],
  mp3: ['M13 4h22v40H13z', 'M16 8h16v12H16z', 'M24 32a6 6 0 1 0 0.1 0', 'M24 30a2 2 0 1 0 0.1 0'],
  usbstick: ['M16 14h16v28H16z', 'M19 4h10v10H19z', 'M22 8h1M25 8h1', 'M20 22h8'],
  flatscreen: ['M4 8h40v26H4z', 'M18 42h12M24 34v8'],
  // 2010s
  smartphone: ['M14 4h20v40H14z', 'M17 9h14v28H17z', 'M22 40h4'],
  tablet: ['M8 6h32v36H8z', 'M12 10h24v26H12z', 'M24 39a1 1 0 1 0 0.1 0'],
  headphones: ['M8 30v-6a16 16 0 0 1 32 0v6', 'M6 28h8v14H6zM34 28h8v14h-8z'],
  drone: ['M18 20h12v8H18z', 'M18 22 10 16M30 22l8-6M18 26l-8 6M30 26l8 6', 'M4 16h12M32 16h12M4 32h12M32 32h12'],
  // 2020s
  vr: ['M6 16h36v16H30l-4-4h-4l-4 4H6z', 'M6 20H2M42 20h4', 'M14 24a4 3 0 1 0 0.1 0M34 24a4 3 0 1 0 0.1 0'],
  smartwatch: ['M16 12h16v24H16z', 'M18 12l2-8h8l2 8M18 36l2 8h8l2-8', 'M24 18v6l4 3'],
  escooter: ['M8 38a4 4 0 1 0 0.1 0M40 38a4 4 0 1 0 0.1 0', 'M8 38h26l6-30', 'M36 8h8'],
  earbuds: ['M14 12a6 6 0 1 0 0.1 0', 'M14 22v18', 'M34 12a6 6 0 1 0 0.1 0', 'M34 22v18'],
};

const DECADES: Record<number, string[]> = {
  1940: ['radio', 'gramophone', 'fedora', 'locomotive'],
  1950: ['jukebox', 'scooter', 'milkshake', 'tube_tv'],
  1960: ['peace', 'rocket', 'bus', 'flower'],
  1970: ['disco', 'cassette', 'rollerskate', 'lavalamp'],
  1980: ['walkman', 'cube', 'handheld', 'vhs'],
  1990: ['tamagotchi', 'cd', 'brickphone', 'floppy'],
  2000: ['flipphone', 'mp3', 'usbstick', 'flatscreen'],
  2010: ['smartphone', 'tablet', 'headphones', 'drone'],
  2020: ['vr', 'smartwatch', 'escooter', 'earbuds'],
};

const decadeOf = (year: number) => Math.min(2020, Math.max(1940, Math.floor(year / 10) * 10));

/** How many show up, and how long each stays. */
const COUNT = 5;
const STAY_MS = 750;

const shuffle = <T,>(list: T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const DecadeGhosts: React.FC<{ year: number | null; ms: number }> = ({ year, ms }) => {
  const ghosts = useMemo(() => {
    if (!year || !Number.isFinite(year)) return [];
    const names = shuffle(DECADES[decadeOf(year)]);
    // Spread round the centre (never on it, the core of the warp is there),
    // one after another while the pull runs, the last gone before the flash.
    const start = ms * 0.08;
    const gap = Math.max(120, (ms * 0.82 - start - STAY_MS) / (COUNT - 1));
    const turn = Math.random() * 360;
    return Array.from({ length: COUNT }, (_, i) => {
      const angle = ((turn + i * (360 / COUNT) + (Math.random() * 30 - 15)) * Math.PI) / 180;
      const r = 26 + Math.random() * 12; // vmin from the centre
      return {
        key: i,
        glyph: G[names[i % names.length]],
        x: Math.cos(angle) * r,
        y: Math.sin(angle) * r,
        size: 15 + Math.random() * 7, // vmin
        tilt: Math.random() * 24 - 12,
        delay: Math.round(start + i * gap),
      };
    });
  }, [year, ms]);

  if (!ghosts.length) return null;
  return (
    <div className="rm-decade-ghosts" aria-hidden="true">
      {ghosts.map((g) => (
        <svg
          key={g.key}
          viewBox="0 0 48 48"
          className="rm-decade-ghost"
          style={{
            ['--gx' as string]: `${g.x.toFixed(1)}vmin`,
            ['--gy' as string]: `${g.y.toFixed(1)}vmin`,
            ['--gs' as string]: `${g.size.toFixed(1)}vmin`,
            ['--gr' as string]: `${g.tilt.toFixed(0)}deg`,
            animationDuration: `${STAY_MS}ms`,
            animationDelay: `${g.delay}ms`,
          }}
        >
          {g.glyph.map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
      ))}
    </div>
  );
};
