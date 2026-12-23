// Whether the newest What's New entry was seen on this device. Kept apart from
// lib/whatsNew.ts (the whole changelog, over 400 kB), so lighting the dot at
// the start costs nothing; the title comes from the build (vite.config.ts).
const SEEN_KEY = 'retromind.whatsnew.seen';
const NEWEST = `0:${__NEWEST_NEWS__}`;

/** True while the newest entry hasn't been seen on this device yet. */
export const hasUnseenNews = (): boolean => {
  try {
    return !!__NEWEST_NEWS__ && localStorage.getItem(SEEN_KEY) !== NEWEST;
  } catch {
    return false;
  }
};

export const markNewsSeen = () => {
  try {
    localStorage.setItem(SEEN_KEY, NEWEST);
  } catch {
    /* storage unavailable: the dot just shows again next time */
  }
};
