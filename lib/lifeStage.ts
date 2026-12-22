// How old you were at the time machine's destination (Marco, 2026-12-22): for
// the greeting (components/YouthGreeting.tsx) and the room (lib/stubeStyle.ts).

export type LifeStage = 'childhood' | 'youth' | 'later';

/** The stage of life: your age on the destination's day (both "YYYY-MM-DD"). */
export function lifeStage(destination: string, birthDate: string): LifeStage {
  const [y, m, d] = destination.split('-').map(Number);
  const [by, bm, bd] = birthDate.split('-').map(Number);
  const age = y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
  if (age >= 0 && age <= 12) return 'childhood';
  if (age >= 13 && age <= 21) return 'youth';
  // From 22 on, and before you were born.
  return 'later';
}
