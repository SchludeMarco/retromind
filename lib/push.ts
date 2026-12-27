import { useCallback, useEffect, useState } from 'react';
import { getLang } from './i18n';

// Notifications for both apps (api/_push.js). Two parts:
// - This device: one browser push subscription (the browser asks for
//   permission once). The service workers (public/sw.js,
//   public/gaming/sw.js) show the messages.
// - The settings (Marco, 2026-10-20): a main switch plus one switch per
//   topic, "rivals" (Gaming: someone passed you on a high score table,
//   gaming/lib/rivals.ts), "chat" (a direct message for you in the chat
//   corner, lib/chat.ts), "room" (a new message in the room "Everyone",
//   off unless switched on) and "challenge" (Gaming: an evening reminder
//   when today's daily challenge is still open, off unless switched on). They are synced (lib/sync.ts) and stored on the
//   server once per guest, so they apply to all devices.

export type PushTopic = 'rivals' | 'chat' | 'room' | 'challenge' | 'advent';
export type PushState = 'unsupported' | 'install-first' | 'blocked' | 'off' | 'on';
export interface NotifyPrefs {
  on: boolean;
  rivals: boolean;
  chat: boolean;
  room: boolean;
  challenge: boolean;
  /** Gaming, December 1–24: "today's door is waiting" at 18:00 (Marco, 2026-11-28); on unless switched off. */
  advent: boolean;
  /** When the challenge reminder comes, a full hour in German time (api/_push.js). */
  challengeHour: number;
}

/** The hours the challenge reminder can come at (same list as api/_push.js). */
export const CHALLENGE_HOURS = [12, 14, 16, 18, 19, 20, 21];

const PREFS = 'retromind.notify';
// Which topics this device asked for before the settings existed (PR #261,
// #262). Device only (lib/sync.ts); only read to carry the old choice over.
const OLD_TOPICS = 'retromind.push.topics';

const DEFAULTS: NotifyPrefs = { on: true, rivals: true, chat: true, room: false, challenge: false, advent: true, challengeHour: 18 };

function storedPrefs(): NotifyPrefs | null {
  try {
    const raw = localStorage.getItem(PREFS);
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : null;
  } catch {
    return null;
  }
}

function oldTopics(): PushTopic[] | null {
  try {
    const raw = localStorage.getItem(OLD_TOPICS);
    const list = raw === null ? null : JSON.parse(raw);
    return Array.isArray(list) ? list : null;
  } catch {
    return null;
  }
}

/** The settings, or what this device had switched on before they existed. */
export function getPrefs(): NotifyPrefs {
  const stored = storedPrefs();
  if (stored) return stored;
  const old = oldTopics();
  return old ? { ...DEFAULTS, rivals: old.includes('rivals'), chat: old.includes('chat') } : DEFAULTS;
}

/** Tells the server that today's daily challenge is made, so the evening reminder skips this player. */
export function challengeMade(day: string) {
  const prefs = storedPrefs();
  if (prefs?.on && prefs.challenge) void tellServer({ challengeWon: day });
}

/**
 * Tells the server that today's advent door is open, so the evening reminder
 * skips this calendar: the arcade's, or with app "tt" the Time Travel one.
 */
export function adventDoorOpened(day: string, app: 'gaming' | 'tt' = 'gaming') {
  const prefs = getPrefs();
  if (prefs.on && prefs.advent) void tellServer(app === 'tt' ? { adventOpened: day, app } : { adventOpened: day });
}

/**
 * Settings saved before the advent reminder existed don't have it yet: hand
 * the default (on) to the server once, so the evening reminder can come.
 */
export function adventHello() {
  try {
    const raw = localStorage.getItem(PREFS);
    if (!raw || 'advent' in JSON.parse(raw)) return;
  } catch {
    return;
  }
  void savePrefs(getPrefs());
}

/**
 * Once per app start: tells the server this device's site and language, so it
 * sends each message only once per phone (api/_push.js pickDevices). Does
 * nothing on a device without notifications.
 */
export async function refreshDevice() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'granted') return;
    const sub = await (await registration())?.pushManager.getSubscription();
    if (sub) await tellServer({ push: sub.toJSON(), lang: getLang(), host: location.host, refresh: true });
  } catch {
    /* offline: next start */
  }
}

/** Whether the "Overtaken!" note may pop up in the arcade (the note stays in the Hall of Fame either way). */
export function rivalNotesWanted(): boolean {
  const stored = storedPrefs();
  return !stored || (stored.on && stored.rivals);
}

const tellServer = async (body: object): Promise<{ ok: boolean }> => {
  try {
    const res = await fetch('/api/highscores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return await res.json();
  } catch {
    return { ok: false };
  }
};

function savePrefs(prefs: NotifyPrefs) {
  try {
    localStorage.setItem(PREFS, JSON.stringify(prefs));
  } catch {
    /* storage unavailable: the server still knows */
  }
  return tellServer({ prefs });
}

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return (await navigator.serviceWorker.getRegistration()) ?? null;
  } catch {
    return null;
  }
}

/** Whether this device can show notifications and is signed up for them. */
export async function deviceState(): Promise<PushState> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    // On iPhone and iPad push only works in the app on the home screen.
    return isIOS() && !standalone() ? 'install-first' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'blocked';
  const reg = await registration();
  if (!reg) return 'unsupported';
  return (await reg.pushManager.getSubscription()) ? 'on' : 'off';
}

const fromB64url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

/** Asks for permission and signs this device up; the new state. */
async function deviceOn(): Promise<PushState> {
  const reg = await registration();
  if (!reg) return 'unsupported';
  if ((await Notification.requestPermission()) !== 'granted') return Notification.permission === 'denied' ? 'blocked' : 'off';
  try {
    const { key } = await (await fetch('/api/highscores?vapid=1')).json();
    if (!key) return 'unsupported';
    const had = await reg.pushManager.getSubscription();
    const sub = had ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64url(key) }));
    if ((await tellServer({ push: sub.toJSON(), lang: getLang(), host: location.host })).ok) return 'on';
    if (!had) await sub.unsubscribe();
  } catch {
    /* subscribing failed (private window, blocked push service) */
  }
  return 'off';
}

/** This browser's push subscription for Marco's feedback alerts (admin area); null when it can't be had. */
export async function subscribeForFeedback(key: string): Promise<PushSubscriptionJSON | null> {
  const reg = await registration();
  if (!reg || (await Notification.requestPermission()) !== 'granted') return null;
  try {
    await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64url(key) }));
    return sub.toJSON();
  } catch {
    return null;
  }
}

/** Signs this device off, here and on the server ("Delete my data" does the same). */
async function deviceOff(): Promise<PushState> {
  const sub = await (await registration())?.pushManager.getSubscription();
  if (sub) {
    await tellServer({ push: null, endpoint: sub.endpoint });
    await sub.unsubscribe().catch(() => {});
  }
  return 'off';
}

/** The notification settings for a settings panel, the same in both apps. */
export function useNotifySettings() {
  const [prefs, setPrefs] = useState<NotifyPrefs>(getPrefs);
  const [device, setDevice] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    deviceState().then((state) => {
      setDevice(state);
      // A device signed up before the settings existed: hand its choice to the server once.
      if (state === 'on' && !storedPrefs()) savePrefs(getPrefs());
    });
  }, []);

  const change = useCallback(
    async (next: NotifyPrefs) => {
      setPrefs(next);
      setBusy(true);
      try {
        // Switching something on on a device that isn't signed up yet asks the browser right away.
        const wantsDevice = next.on && (next.rivals || next.chat || next.room || next.challenge || next.advent);
        if (wantsDevice && device === 'off') setDevice(await deviceOn());
        await savePrefs(next);
      } finally {
        setBusy(false);
      }
    },
    [device]
  );

  return {
    prefs,
    /** This device: null while checking. */
    device,
    busy,
    setMain: (on: boolean) => change({ ...prefs, on }),
    setTopic: (topic: PushTopic, on: boolean) => change({ ...prefs, on: on ? true : prefs.on, [topic]: on }),
    /** The challenge reminder at this hour (switches it on, too). */
    setChallengeHour: (hour: number) => change({ ...prefs, on: true, challenge: true, challengeHour: hour }),
    /** Signs this device up (the others keep their own choice). */
    allowHere: async () => {
      setBusy(true);
      setDevice(await deviceOn());
      setBusy(false);
    },
    /** Stops notifications on this device only. */
    stopHere: async () => {
      setBusy(true);
      setDevice(await deviceOff());
      setBusy(false);
    },
  };
}
