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
// times). The player itself says when a stream can't be shown. tagesschau and
// phoenix are live on YouTube only at times; whoever picks them then gets the
// channel's newest videos. A picked station never turns into another one, and
// the list below always holds them all (Marco, 2026-12-29: "Nachdem ich
// Tagesschau angeklickt habe kommt ein anderer Sender und ich kann nicht mehr
// wechseln. Ich hätte gerne eine Liste zum wechseln"). Only as long as nobody
// has picked one, the next that is live takes over.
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

/** YouTube's player; onFail (with YouTube's error number) when nothing of the channel can be shown here.
 *  recorded: not live, its newest videos will do; onRecorded tells that they are on. */
const Player: React.FC<{ station: Station; recorded: boolean; onRecorded: () => void; onFail: (code: number) => void }> = ({ station, recorded, onRecorded, onFail }) => {
  const frame = useRef<HTMLIFrameElement>(null);
  const fail = useRef(onFail);
  fail.current = onFail;
  const [mute] = useState(() => (isMuted() ? 1 : 0));
  const tell = useRef(onRecorded);
  tell.current = onRecorded;
  // First the known stream, then whatever the channel has live, then its
  // uploads (a playlist every channel has: UC… becomes UU…).
  const [paths] = useState(() => [
    ...(station.video ? [`${station.video}?`] : []),
    `live_stream?channel=${station.channel}&`,
    ...(recorded ? [`videoseries?list=UU${station.channel.slice(2)}&`] : []),
  ]);
  const [n, setN] = useState(0);
  const last = n >= paths.length - 1;
  useEffect(() => {
    if (recorded && last) tell.current();
  }, [recorded, last]);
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
  }, [station.id, n, last]);
  const src = `${YT}/embed/${paths[n]}autoplay=1&mute=${mute}&playsinline=1&rel=0&fs=0&enablejsapi=1&hl=${getLang()}&origin=${encodeURIComponent(window.location.origin)}`;
  return <iframe key={n} ref={frame} src={src} title={station.name} allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" />;
};

export const LiveNews: React.FC = () => {
  const allowed = useConsent('youtube') === true;
  const [on, setOn] = useState(false);
  const [picked, setPicked] = useState(readStation);
  const [failed, setFailed] = useState<{ id: string; name: string; code: number }[]>([]);
  /** Not live, but their newest videos run. */
  const [recorded, setRecorded] = useState<string[]>([]);
  /** Tapped again: the player starts over. */
  const [tries, setTries] = useState(0);
  const [big, setBig] = useState(false);

  const hasFailed = (id: string) => failed.some((f) => f.id === id);
  const chosen = STATIONS.find((s) => s.id === picked);
  const station = chosen ?? STATIONS.find((s) => !hasFailed(s.id));
  const playing = on && allowed && !!station && !hasFailed(station.id);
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
    setRecorded([]);
    setTries((n) => n + 1);
    setOn(true);
  };
  const pick = (id: string) => {
    playTap();
    try {
      localStorage.setItem(STATION_KEY, id);
    } catch {
      /* only for this visit */
    }
    if (playing && id === station.id) return setPicked(id);
    // Maybe it is live by now.
    setFailed((f) => f.filter((x) => x.id !== id));
    setRecorded((r) => r.filter((x) => x !== id));
    setTries((n) => n + 1);
    setPicked(id);
    setOn(true);
  };
  /** One on in the list; from the big picture too, which covers it. */
  const zap = () => pick(STATIONS[(STATIONS.findIndex((s) => s.id === station?.id) + 1) % STATIONS.length].id);
  const status = (id: string) =>
    hasFailed(id) ? tr('Shows nothing here right now', 'Zeigt hier gerade nichts')
      : recorded.includes(id) ? tr('Newest videos', 'Neueste Videos')
      : playing && station.id === id ? tr('On now', 'Läuft gerade')
      : '';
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
            <button type="button" onClick={zap} aria-label={tr('Next channel', 'Nächster Sender')}>{tr('Next', 'Weiter')} ›</button>
            <button type="button" onClick={() => setBig(!big)} aria-pressed={big}>
              {big ? tr('Smaller', 'Kleiner') : tr('Full screen', 'Großes Bild')}
            </button>
          </div>
        )}
        <div className={`rm-live-screen${playing ? ' is-on' : ''}`}>
          {playing ? (
            <Player key={`${station.id}-${tries}`} station={station} recorded={!!chosen} onRecorded={() => setRecorded((r) => (r.includes(station.id) ? r : [...r, station.id]))} onFail={(code) => setFailed((f) => [...f, { id: station.id, name: station.name, code }])} />
          ) : on && allowed ? (
            <div className="rm-live-note" role="status">
              <p>
                {chosen
                  ? tr(`${chosen.name} can't be shown here right now. Pick another channel from the list.`, `${chosen.name} lässt sich hier gerade nicht zeigen. Such dir unten einen anderen Sender aus.`)
                  : tr('YouTube is not showing the live pictures here right now.', 'YouTube zeigt die Live-Bilder hier gerade nicht.')}
              </p>
              <p className="rm-live-small">{failed.filter((f) => !chosen || f.id === chosen.id).map((f) => `${f.name} ${f.code}`).join(' · ')}</p>
              <button type="button" className="rm-live-start" onClick={start}>{tr('Try again', 'Nochmal versuchen')}</button>
              <a href={`https://www.youtube.com/channel/${(chosen ?? STATIONS[0]).channel}/live`} target="_blank" rel="noopener noreferrer">
                {tr(`Open ${(chosen ?? STATIONS[0]).name} on YouTube`, `${(chosen ?? STATIONS[0]).name} auf YouTube öffnen`)}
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

      {allowed && (
        <div className="rm-live-list" role="group" aria-label={tr('Channel', 'Sender')}>
          <p>{tr('Pick a channel', 'Sender wählen')}</p>
          {STATIONS.map((s) => {
            const here = on && s === station;
            return (
              <button key={s.id} type="button" aria-pressed={here} className={hasFailed(s.id) ? 'is-off' : undefined} onClick={() => pick(s.id)}>
                <span className="rm-live-list-sign" aria-hidden="true">{here && playing ? '📺' : '▶'}</span>
                <b>{s.name}</b>
                <small>{status(s.id)}</small>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
