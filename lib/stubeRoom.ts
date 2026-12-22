import { useSyncExternalStore } from 'react';
import { getStubeTime, onStubeTime } from './stubeStyle';

// Which room the Stube shows. Marco, 2026-12-21: "dass man das Aussehen auf
// Jugendzimmer 90er stellen kann mit der typischen Sauerei"; since 2026-12-22
// your age at the destination picks it: 13-21 the messy teen room, any other
// age the tidy living room. A room picked by hand holds until the next
// destination. Both rooms have the same things in nearly the same places; the
// photos (made with ChatGPT) and the tap areas live in components/StubeHub.tsx.

export type StubeRoomId = 'wohnzimmer80' | 'jugendzimmer90';

const KEY = 'retromind.stubeRoom.pick';
const listeners = new Set<() => void>();

interface Pick { room: StubeRoomId; destination: string }

function read(): Pick | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    return p && (p.room === 'jugendzimmer90' || p.room === 'wohnzimmer80') ? p : null;
  } catch {
    return null;
  }
}

let pick: Pick | null = read();

export function getStubeRoom(): StubeRoomId {
  const time = getStubeTime();
  if (pick && pick.destination === (time?.destination ?? '')) return pick.room;
  return time?.stage === 'youth' ? 'jugendzimmer90' : 'wohnzimmer80';
}

export function setStubeRoom(room: StubeRoomId) {
  pick = { room, destination: getStubeTime()?.destination ?? '' };
  try {
    localStorage.setItem(KEY, JSON.stringify(pick));
  } catch {
    /* private mode: the choice lasts until reload */
  }
  listeners.forEach((l) => l());
}

export function useStubeRoom(): StubeRoomId {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      const off = onStubeTime(l);
      return () => {
        listeners.delete(l);
        off();
      };
    },
    getStubeRoom,
    () => 'wohnzimmer80'
  );
}
