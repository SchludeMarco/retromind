import { useSyncExternalStore } from 'react';

// Which room the Stube shows (Marco, 2026-12-21: "dass man das Aussehen auf
// Jugendzimmer 90er stellen kann mit der typischen Sauerei"). Both rooms have
// the same things in nearly the same places; the photos (made with ChatGPT)
// and the tap areas live in components/StubeHub.tsx. One localStorage key,
// like the design choice (lib/theme.ts).

export type StubeRoomId = 'wohnzimmer80' | 'jugendzimmer90';

const KEY = 'retromind.stubeRoom';
const listeners = new Set<() => void>();

function read(): StubeRoomId {
  try {
    return localStorage.getItem(KEY) === 'jugendzimmer90' ? 'jugendzimmer90' : 'wohnzimmer80';
  } catch {
    return 'wohnzimmer80';
  }
}

let current: StubeRoomId = read();

export function getStubeRoom(): StubeRoomId {
  return current;
}

export function setStubeRoom(id: StubeRoomId) {
  current = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* private mode: the choice lasts until reload */
  }
  listeners.forEach((l) => l());
}

export function useStubeRoom(): StubeRoomId {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => 'wohnzimmer80'
  );
}
