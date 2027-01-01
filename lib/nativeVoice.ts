import { registerPlugin, Capacitor } from '@capacitor/core';
import { AppLauncher } from '@capacitor/app-launcher';
import { duckMusic } from './musicDuck';
import { isNativeApp } from './nativeApp';

// Reading aloud in the Android app (Marco, 2027-01-01: "Dieser Browser hat
// keine Stimme"). Its WebView has no Web Speech API, so the app's own plugin
// (android-app/native/VoicePlugin.java, APKs since 2027-01-01) lets the
// phone's voice speak. Back to the Future sits in an iframe without access to
// plugins and asks for it with messages (components/TimetravelPortal.tsx).

const Native = registerPlugin<{
  speak(options: { text: string; lang: string; rate: number; pitch: number }): Promise<void>;
  stop(): Promise<void>;
}>('RetroVoice');

export const APK_URL = 'https://github.com/SchludeMarco/retromind/releases/download/android/RetroMind.apk';

/** native: the phone's voice speaks; update: an older APK without it; null: a browser (has its own). */
export function voiceState(): 'native' | 'update' | null {
  if (!isNativeApp()) return null;
  return Capacitor.isPluginAvailable('RetroVoice') ? 'native' : 'update';
}

/** The music comes back only after a pause, not between two stories. */
const MUSIC_BACK_MS = 2500;
let current = 0;

/** Reads the text; 'done' at the end or when stopped, 'missing' without a voice, 'failed' otherwise. */
export async function speakNative(text: unknown, lang: unknown): Promise<'done' | 'missing' | 'failed'> {
  if (voiceState() !== 'native' || typeof text !== 'string' || !text.trim()) return 'failed';
  const mine = ++current;
  const t = text.slice(0, 3000);
  duckMusic(4000 + t.length * 90);
  try {
    await Native.speak({ text: t, lang: lang === 'de' ? 'de-DE' : 'en-US', rate: 1.03, pitch: 0.95 });
    return 'done';
  } catch (e) {
    return (e as { code?: string })?.code === 'NO_VOICE' ? 'missing' : 'failed';
  } finally {
    if (mine === current) duckMusic(MUSIC_BACK_MS);
  }
}

export function stopNativeVoice() {
  if (voiceState() === 'native') void Native.stop().catch(() => undefined);
}

/** Opens the newest APK outside the app, in the phone's browser. */
export function downloadApp() {
  if (isNativeApp()) void AppLauncher.openUrl({ url: APK_URL }).catch(() => undefined);
}
