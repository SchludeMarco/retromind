import { useEffect, useState } from 'react';
import { setStreetRain, windClock } from './streetSound';

// Wind and rain on the street to the corner pub (components/StreetTrees.tsx,
// components/StreetWeather.tsx). Marco, 2027-01-01: "Dazu sollte ein wind sein und
// manchmal per Zufall regen. Die äste sollen sich mit dem wind mit bewegen". They
// move with the very recording one hears: WIND is how strong it blows there, every
// quarter of a second (scripts/strasse-wetter.py).
const WIND = '112233333334445566555678999999889999988888777766666667665555555544344556665555555455544444444332221110000000001233332211';

let pushed = -1e9;
/** The gust that meets one at the front door. */
export const pushWind = () => { pushed = performance.now(); };

/** How strong the wind is: 0.15 in a lull, 0.75 in a gust, twice as much as one steps outside. */
export function wind(now = performance.now()): number {
  const heard = windClock();
  const i = ((heard === null ? now / 1000 : heard + (now - performance.now()) / 1000) * 4 + WIND.length * 1e5) % WIND.length;
  const a = Number(WIND[Math.floor(i)]);
  const b = Number(WIND[(Math.floor(i) + 1) % WIND.length]);
  const since = (now - pushed) / 1000;
  const push = since > 0 && since < 9 ? Math.min(1, since / 0.3) * Math.exp(-Math.max(0, since - 1.4) / 1.5) : 0;
  return 0.15 + (0.6 * (a + (b - a) * (i % 1))) / 9 + 0.85 * push;
}

/** Whether it rains just now: by chance, a shower of half a minute to a minute and a half. */
export function useStreetRain(out: boolean): boolean {
  const [rain, setRain] = useState(false);
  useEffect(() => {
    if (!out) return;
    let t = 0;
    const dry = (ms: number, chance: number) => {
      t = window.setTimeout(() => {
        if (Math.random() >= chance) return dry(20000 + Math.random() * 25000, 0.3);
        setRain(true);
        t = window.setTimeout(() => {
          setRain(false);
          dry(40000 + Math.random() * 40000, 0.3);
        }, 30000 + Math.random() * 60000);
      }, ms);
    };
    dry(2500 + Math.random() * 5000, 0.35);
    return () => {
      window.clearTimeout(t);
      setRain(false);
    };
  }, [out]);
  useEffect(() => {
    setStreetRain(rain);
    return () => setStreetRain(false);
  }, [rain]);
  return rain;
}
