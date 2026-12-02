import { tr } from './i18n';

// Surprise weather outside the train window (Marco, 2026-12-02: "zufällig
// Wetterphänomene … Sturm, Hagel, Gewitter oder auch mal Schneefall, gerade
// jetzt zum aktuellen Datum … oder auch einfach ganz ruhig"). Most of the time
// it stays calm; now and then something happens. Snow is likely in winter,
// thunderstorms in summer. Rain is magic (Marco: "Regen hätte eine magische
// Wirkung"): glowing drops, sparkles and a rainbow. Purely visual, no sound.

export type WeatherEvent = 'calm' | 'magicRain' | 'storm' | 'hail' | 'thunder' | 'snow';

export const WEATHER_LABEL: Record<Exclude<WeatherEvent, 'calm'>, { icon: string; text: () => string }> = {
  magicRain: { icon: '✨', text: () => tr('Magic rain', 'Zauberregen') },
  storm: { icon: '🌬️', text: () => tr('A storm blows up', 'Sturm kommt auf') },
  hail: { icon: '🧊', text: () => tr('Hail!', 'Hagel!') },
  thunder: { icon: '⛈️', text: () => tr('Thunderstorm', 'Gewitter') },
  snow: { icon: '🌨️', text: () => tr('It starts to snow', 'Es fängt an zu schneien') },
};

/** Odds by month: winter brings snow, summer thunder, autumn storms. */
function weights(month: number, station: number): Record<WeatherEvent, number> {
  const winter = month === 11 || month <= 1;
  const summer = month >= 5 && month <= 7;
  const autumn = month >= 8 && month <= 10;
  const w: Record<WeatherEvent, number> = {
    calm: 50,
    magicRain: 16,
    storm: autumn ? 14 : 7,
    hail: 5,
    thunder: summer ? 16 : winter ? 2 : 7,
    snow: winter ? 22 : month === 2 || month === 10 ? 5 : 0,
  };
  // It already snows at "Schneeglück", and the bindery is indoors.
  if (station === 5) w.snow = 0;
  if (station === 6) return { calm: 1, magicRain: 0, storm: 0, hail: 0, thunder: 0, snow: 0 };
  return w;
}

/** A new roll of the dice, never the same event twice in a row (except calm). */
export function rollWeather(station: number, previous: WeatherEvent = 'calm', now = new Date()): WeatherEvent {
  const w = weights(now.getMonth(), station);
  if (previous !== 'calm') w[previous] = 0;
  const total = Object.values(w).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (const [k, v] of Object.entries(w) as [WeatherEvent, number][]) {
    if ((r -= v) < 0) return k;
  }
  return 'calm';
}
