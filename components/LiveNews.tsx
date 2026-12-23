import React, { useEffect, useRef, useState } from 'react';
import { getLang, tr } from '../lib/i18n';
import { holdMusic } from '../lib/musicDuck';
import { isMuted } from '../lib/mute';
import { PRIVACY_URL, setConsent, useConsent } from '../lib/privacy';
import { playTap } from '../lib/uiSounds';

// Live news on video in "Gegenwart", the wall calendar of the Stube (Marco,
// 2026-12-22: "Live sollte nicht Teil von Back to the Future sein, sondern mit
// dem Aufruf vom Wandkalender"). Moved here from Back to the Future's
// LiveCast.tsx: the live streams that news channels put on YouTube themselves,
// in YouTube's own player. It starts only on a tap, so the music of the Stube
// keeps playing for everyone who just wants today's games; while the video
// runs, the music pauses.

type Station = {
  id: string;
  name: string;
  /** The channel on YouTube: its player finds what is live there by itself. */
  channel: string;
  /** Its round-the-clock stream, where that has kept the same address for long. */
  video?: string;
};

// No server asks YouTube who is live (YouTube takes our server for a bot at
// times). The player itself says when a stream can't be shown; then the next
// one takes over. tagesschau and phoenix are live on YouTube only at times.
const STATIONS: Station[] = tr<Station[]>(
  [
    { id: 'dw', name: 'DW News', channel: 'UCknLrEdhRCp1aegoMqRaCZg', video: 'LuKwFajn37U' },
    { id: 'aljazeera', name: 'Al Jazeera', channel: 'UCNye-wNBqNL5ZzHSJj3l8Bg', video: 'gCNeDWCI0vo' },
    { id: 'sky', name: 'Sky News', channel: 'UCoMdktPbSTixAyNGwb-UYkQ' },
    { id: 'euronews', name: 'euronews', channel: 'UCSrZ3UV4jOidv8ppoVuvW9Q', video: 'pykpO5kQJ98' },
  ],
  [
    { id: 'euronews', name: 'euronews', channel: 'UCACdxU3VrJIJc7ujxtHWs1w', video: 'CQ3KsEbsYHs' },
    { id: 'welt', name: 'WELT', channel: 'UCZMsvbAhhRblVGXmEXW8TSA' },
    { id: 'dw', name: 'DW (English)', channel: 'UCknLrEdhRCp1aegoMqRaCZg', video: 'LuKwFajn37U' },
    { id: 'tagesschau', name: 'tagesschau', channel: 'UC5NOEUbkLheQcaaRldYW5GA' },
    { id: 'phoenix', name: 'phoenix', channel: 'UCwyiPnNlT8UABRmGmU0T9jg' },
  ]
);

const STATION_KEY = 'retromind.liveStation';
const readStation = () => {
  try {
    return localStorage.getItem(STATION_KEY) || '';
  } catch {
    return '';
  }
};

const YT = 'https://www.youtube-nocookie.com';

/** YouTube's player; onFail (with YouTube's error number) when nothing of the channel can be shown here. */
const Player: React.FC<{ station: Station; onFail: (code: number) => void }> = ({ station, onFail }) => {
  const frame = useRef<HTMLIFrameElement>(null);
  const fail = useRef(onFail);
  fail.current = onFail;
  const [mute] = useState(() => (isMuted() ? 1 : 0));
  // First the known stream, then whatever the channel has live.
  const paths = [...(station.video ? [`${station.video}?`] : []), `live_stream?channel=${station.channel}&`];
  const [n, setN] = useState(0);
  const last = n >= paths.length - 1;
  useEffect(() => {
    let heard = false;
    let done = false;
    const hello = () => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: station.id, channel: 'widget' }), YT);
    const t = window.setInterval(() => (heard ? window.clearInterval(t) : hello()), 500);
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== YT || e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      try {
        const d = JSON.parse(e.data);
        heard = true;
        if (d.event !== 'onError' || done) return;
        done = true;
        if (last) fail.current(Number(d.info) || 0);
        else setN((v) => v + 1);
      } catch {
        /* not for us */
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.clearInterval(t);
      window.removeEventListener('message', onMessage);
    };
  }, [station.id, last]);
  const src = `${YT}/embed/${paths[n]}autoplay=1&mute=${mute}&playsinline=1&rel=0&fs=0&enablejsapi=1&hl=${getLang()}&origin=${encodeURIComponent(window.location.origin)}`;
  return <iframe key={n} ref={frame} src={src} title={`${station.name} live`} allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" />;
};

export const LiveNews: React.FC = () => {
  const allowed = useConsent('youtube') === true;
  const [on, setOn] = useState(false);
  const [picked, setPicked] = useState(readStation);
  const [failed, setFailed] = useState<{ id: string; name: string; code: number }[]>([]);
  const [big, setBig] = useState(false);

  const usable = STATIONS.filter((s) => !failed.some((f) => f.id === s.id));
  const station = usable.find((s) => s.id === picked) ?? usable[0];
  const playing = on && allowed && !!station;
  const isBig = big && playing;

  // The music of the Stube makes room while the video plays, and comes back
  // when it stops or the calendar is closed.
  useEffect(() => {
    if (!playing) return;
    holdMusic(true);
    return () => holdMusic(false);
  }, [playing]);

  // Esc leaves the big picture first, not the whole calendar.
  useEffect(() => {
    if (!isBig) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setBig(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isBig]);

  const start = () => {
    playTap();
    if (!allowed) setConsent('youtube', true);
    setFailed([]);
    setOn(true);
  };
  const stop = () => {
    playTap();
    setOn(false);
    setBig(false);
  };

  return (
    <section className="rm-live" aria-labelledby="rm-live-title">
      <div className="rm-live-head">
        <h2 id="rm-live-title">
          <i className={`rm-live-dot${playing ? ' is-on' : ''}`} aria-hidden="true" /> {tr('Live news', 'Live-Nachrichten')}
        </h2>
        {playing && <span>{station.name}</span>}
      </div>

      <div className={`rm-live-stage${isBig ? ' is-big' : ''}`}>
        {playing && (
          <div className="rm-live-bar">
            <button type="button" onClick={stop}>{tr('Switch off', 'Ausschalten')}</button>
            <button type="button" onClick={() => setBig(!big)} aria-pressed={big}>
              {big ? tr('Smaller', 'Kleiner') : tr('Full screen', 'Großes Bild')}
            </button>
          </div>
        )}
        <div className={`rm-live-screen${playing ? ' is-on' : ''}`}>
          {playing ? (
            <Player key={station.id} station={station} onFail={(code) => setFailed((f) => [...f, { id: station.id, name: station.name, code }])} />
          ) : on && !station ? (
            <div className="rm-live-note">
              <p>{tr('YouTube is not showing the live pictures here right now.', 'YouTube zeigt die Live-Bilder hier gerade nicht.')}</p>
              <p className="rm-live-small">{failed.map((f) => `${f.name} ${f.code}`).join(' · ')}</p>
              <button type="button" className="rm-live-start" onClick={start}>{tr('Try again', 'Nochmal versuchen')}</button>
              <a href={`https://www.youtube.com/channel/${STATIONS[0].channel}/live`} target="_blank" rel="noopener noreferrer">
                {tr(`Open ${STATIONS[0].name} on YouTube`, `${STATIONS[0].name} auf YouTube öffnen`)}
              </a>
            </div>
          ) : (
            <div className="rm-live-note">
              <button type="button" className="rm-live-start" onClick={start}>
                <span aria-hidden="true">▶</span> {tr('Switch on live news', 'Live einschalten')}
              </button>
              {allowed ? (
                <p className="rm-live-small">{STATIONS.slice(0, 3).map((s) => s.name).join(', ')} …</p>
              ) : (
                <p className="rm-live-small">
                  {tr(
                    'The video comes from YouTube (Google). By switching it on you allow YouTube in RetroMind: it then gets your IP address and may store data in your browser. We only ask once; you can undo it in the settings. ',
                    'Das Video kommt von YouTube (Google). Mit dem Einschalten erlaubst du YouTube in RetroMind: Es bekommt dann deine IP-Adresse und kann Daten im Browser speichern. Wir fragen nur einmal, widerrufen kannst du es in den Einstellungen. '
                  )}
                  <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">{tr('Privacy', 'Datenschutz')}</a>
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {playing && usable.length > 1 && (
        <div className="rm-live-stations" role="group" data-glide aria-label={tr('Channel', 'Sender')}>
          {usable.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={s === station}
              onClick={() => {
                playTap();
                try {
                  localStorage.setItem(STATION_KEY, s.id);
                } catch {
                  /* only for this visit */
                }
                setPicked(s.id);
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}
      {playing && failed.length > 0 && (
        <p className="rm-live-missing" role="status">
          {tr(`Not live here right now: ${failed.map((f) => f.name).join(', ')}.`, `Hier gerade nicht live: ${failed.map((f) => f.name).join(', ')}.`)}
        </p>
      )}
    </section>
  );
};
