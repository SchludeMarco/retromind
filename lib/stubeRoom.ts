import { useSyncExternalStore } from 'react';
import { getStubeTime, onStubeTime, type StubeTime } from './stubeStyle';

// Which room the Stube shows. Marco, 2026-12-21: "dass man das Aussehen auf
// Jugendzimmer 90er stellen kann mit der typischen Sauerei"; since 2026-12-22
// your age at the destination picks it: 0-12 the children's room, 13-21 the
// messy teen room of the 70s, 80s, 90s or 2000s, any other age the tidy living room.
// A room picked by hand holds until the next
// destination. Both rooms have the same things in nearly the same places; the
// photos (made with ChatGPT) and the tap areas live in components/StubeHub.tsx.

export type StubeRoomId = 'wohnzimmer80' | 'kinderzimmer' | 'jugendzimmer70' | 'jugendzimmer80' | 'jugendzimmer90' | 'wohnzimmer2000' | 'jugendzimmer2000';
/** What one picks: teen and living room then look like their time. */
export type StubeRoomKind = 'living' | 'child' | 'teen';

const KEY = 'retromind.stubeRoom.pick';
const listeners = new Set<() => void>();

interface Pick { room: StubeRoomKind; destination: string }

function read(): Pick | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    return p && ['living', 'child', 'teen'].includes(p.room) ? p : null;
  } catch {
    return null;
  }
}

let pick: Pick | null = read();

const KIND_OF_STAGE = { childhood: 'child', youth: 'teen', later: 'living' } as const;

/** `time`: another destination than the one the room stands in (lib/films.ts). */
export function stubeRoomKind(time: StubeTime | null = getStubeTime()): StubeRoomKind {
  if (pick && pick.destination === (time?.destination ?? '')) return pick.room;
  return time ? KIND_OF_STAGE[time.stage] : 'living';
}

export function getStubeRoom(time: StubeTime | null = getStubeTime()): StubeRoomId {
  const kind = stubeRoomKind(time);
  const year = time?.year ?? 1990;
  if (kind === 'living') return year < 2000 ? 'wohnzimmer80' : 'wohnzimmer2000';
  if (kind === 'child') return 'kinderzimmer';
  return year < 1980 ? 'jugendzimmer70' : year < 1990 ? 'jugendzimmer80' : year < 2000 ? 'jugendzimmer90' : 'jugendzimmer2000';
}

export function setStubeRoom(room: StubeRoomKind) {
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
