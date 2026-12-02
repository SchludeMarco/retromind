// The three questions of "Wie war's damals?" right after the ticket are asked
// once (components/LifeQuestions.tsx). Its own small file, so the start page
// doesn't download the whole question catalog just to know this. A
// "retromind" key, so it travels with the rest of the journey (lib/sync.ts).
const WARMUP_KEY = 'retromind.lifeq.warmup';

export function warmupDone(): boolean {
  try {
    return localStorage.getItem(WARMUP_KEY) === 'done';
  } catch {
    return true;
  }
}

export function markWarmupDone() {
  try {
    localStorage.setItem(WARMUP_KEY, 'done');
  } catch {
    /* storage unavailable */
  }
}
