import React, { useEffect, useRef, useState } from 'react';
import { useMuted } from '../lib/mute';
import { PRIVACY_URL, setConsent, useConsent } from '../lib/privacy';
import { isGerman, LOCALE, tr } from '../lib/i18n';
import { yearPhrase } from '../lib/robotVoice';
import { yearOf } from '../lib/yearFacts';
import { monthLabel, sensationsSince, type Sensation } from '../lib/sinceThen';
import { timetravelLinkProps } from '../lib/timetravelLink';

// "Welcome to the year 1975" above every stop, so you always know where the
// time machine has put you (Marco, 2026-10-14: "der entsprechende Text
// welcome to the year x sollte dastehen, damit man weiß, wo man gerade ist;
// unter dem Text sollte automatisch ein YouTube-Video abgespielt werden aus
// dieser Zeit"). Since 2026-10-18 the video no longer starts on its own
// (Marco: "das Video legt automatisch los … zu stressig und zu viel auf
// einmal"): after a journey the button "▶ Video from …" waits, and the video
// only plays once it is tapped; it can be folded away again. The video is a
// year in review found through /api/youtube. Nothing from YouTube loads
// before the visitor allows it (lib/privacy), and the player follows the
// app-wide mute switch. App.tsx pauses the Spotify music while a video is on screen.

interface Video {
  id: string;
  title: string;
}

const cache = new Map<number, Promise<Video | null>>();

function videoFor(year: number): Promise<Video | null> {
  let p = cache.get(year);
  if (!p) {
    const q = isGerman ? `Jahresrückblick ${year}` : `${year} year in review`;
    p = fetch(`/api/youtube?q=${encodeURIComponent(q)}`)
      .then((r) => (r.ok ? r.json() : { videos: [] }))
      .then((d) => {
        const v = (d.videos ?? [])[0];
        return v?.id ? { id: String(v.id), title: String(v.title ?? '') } : null;
      })
      .catch(() => null);
    p.then((v) => {
      if (!v) cache.delete(year);
    });
    cache.set(year, p);
  }
  return p;
}

const Player: React.FC<{ video: Video; onPlayingChange?: (playing: boolean) => void }> = ({ video, onPlayingChange }) => {
  const muted = useMuted();
  useEffect(() => {
    onPlayingChange?.(true);
    return () => onPlayingChange?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const frame = useRef<HTMLIFrameElement>(null);
  const startMuted = useRef(muted);
  const send = (func: string) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');
  useEffect(() => {
    send(muted ? 'mute' : 'unMute');
  }, [muted]);
  const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?autoplay=1&mute=${
    startMuted.current ? 1 : 0
  }&enablejsapi=1&rel=0&modestbranding=1&playsinline=1&hl=${isGerman ? 'de' : 'en'}&origin=${encodeURIComponent(window.location.origin)}`;
  return (
    <div className="rm-year-video">
      <iframe
        ref={frame}
        key={video.id}
        src={src}
        title={video.title || 'YouTube'}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        onLoad={() => window.setTimeout(() => send(startMuted.current ? 'mute' : 'unMute'), 400)}
      />
    </div>
  );
};

// "Was seitdem geschah" (Marco, 2026-12-15): the sensations from the
// destination date of the time machine up to today, oldest first, grouped by
// year (lib/sinceThen.ts). Folded away until tapped; long lists show the
// first stretch and "Show all". At the end stands today, with the way on into
// RetroMind Timetravel (what's coming).
const FIRST = 8;

const SinceThen: React.FC<{ date: string }> = ({ date }) => {
  const items = React.useMemo(() => sensationsSince(date), [date]);
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [date]);
  const now = new Date();
  const years = now.getFullYear() - Number(date.slice(0, 4));
  const from = new Date(`${date}T12:00:00`).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
  const shown = all ? items : items.slice(0, FIRST);
  const groups: { year: number; rows: Sensation[] }[] = [];
  for (const s of shown) {
    const last = groups[groups.length - 1];
    if (last && last.year === s.year) last.rows.push(s);
    else groups.push({ year: s.year, rows: [s] });
  }
  return (
    <div className="rm-since">
      <p className="rm-since-lead">
        {items.length === 0
          ? tr(`Since ${from} nothing on our list has happened yet. Pick an earlier date to see more.`, `Seit dem ${from} ist auf unserer Liste noch nichts passiert. Wähle ein früheres Datum, dann siehst du mehr.`)
          : years > 0
            ? tr(`Since ${from}: ${years} ${years === 1 ? 'year' : 'years'}, ${items.length} sensations.`, `Seit dem ${from}: ${years} ${years === 1 ? 'Jahr' : 'Jahre'}, ${items.length} Sensationen.`)
            : tr(`Since ${from}: ${items.length} sensations.`, `Seit dem ${from}: ${items.length} Sensationen.`)}
      </p>
      {groups.length > 0 && (
        <ol className="rm-since-line">
          {groups.map((g) => (
            <li key={g.year} className="rm-since-year">
              <span className="rm-since-yearnum">{g.year}</span>
              <ul>
                {g.rows.map((s) => (
                  <li key={`${s.year}-${s.month}-${s.text}`} className="rm-since-item">
                    <span className="rm-since-emoji" aria-hidden="true">{s.emoji}</span>
                    <span className="rm-since-text">
                      {s.text}
                      <small>{monthLabel(s)}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
          {(all || items.length <= FIRST) && (
            <li className="rm-since-year is-today">
              <span className="rm-since-yearnum">{tr('Today', 'Heute')}</span>
              <a {...timetravelLinkProps('zukunft')} className="rm-since-next">
                {tr('And what’s coming next? Into RetroMind Timetravel ›', 'Und was kommt als Nächstes? Ab in RetroMind Timetravel ›')}
              </a>
            </li>
          )}
        </ol>
      )}
      {!all && items.length > FIRST && (
        <button type="button" className="rm-btn rm-btn-secondary rm-since-more" onClick={() => setAll(true)}>
          {tr(`Show all ${items.length} up to today`, `Alle ${items.length} bis heute zeigen`)}
        </button>
      )}
    </div>
  );
};

export const YearWelcome: React.FC<{
  year: number;
  /** The destination date ("YYYY-MM-DD"): "Was seitdem geschah" counts from here. */
  date: string;
  /** Changes on every journey: a video still open from before folds away. */
  travel: number;
  /** A video is on screen (App pauses the Spotify music meanwhile). */
  onPlayingChange?: (playing: boolean) => void;
}> = ({ year, date, travel, onPlayingChange }) => {
  const allowed = useConsent('youtube') === true;
  const [open, setOpen] = useState(false);
  const [since, setSince] = useState(false);
  const [video, setVideo] = useState<Video | null | undefined>(undefined);

  const change = (next: boolean) => setOpen(next);

  // A new journey doesn't start a video by itself; one still open folds away.
  useEffect(() => {
    if (travel > 0) change(false);
  }, [travel]);

  useEffect(() => {
    if (!allowed || !open) return;
    let live = true;
    setVideo(undefined);
    videoFor(year).then((v) => live && setVideo(v));
    return () => {
      live = false;
    };
  }, [allowed, open, year]);

  return (
    <section className="rm-year no-print" aria-live="polite">
      <div className="rm-year-head">
        <div className="min-w-0">
          <p className="rm-eyebrow">{tr('The time machine has landed', 'Die Zeitmaschine ist gelandet')}</p>
          <h2 className="rm-year-title">{yearPhrase(year)}</h2>
          {yearOf(year) && <p className="rm-year-of">… {yearOf(year)}</p>}
        </div>
        <div className="rm-year-buttons">
          <button type="button" className="rm-btn rm-btn-secondary rm-year-toggle" onClick={() => change(!open)} aria-expanded={open}>
            {open ? tr('Hide video', 'Video ausblenden') : tr(`▶ Video from ${year}`, `▶ Video aus ${year}`)}
          </button>
          <button type="button" className="rm-btn rm-btn-secondary rm-year-toggle" onClick={() => setSince((o) => !o)} aria-expanded={since}>
            {since ? tr('Hide what happened', 'Ausblenden, was geschah') : tr('✨ What happened since', '✨ Was seitdem geschah')}
          </button>
        </div>
      </div>
      {since && <SinceThen date={date} />}
      {open &&
        (!allowed ? (
          <div className="rm-year-ask">
            <p>
              {tr(
                `A video from ${year} plays here from YouTube. It only loads once you allow it; data such as your IP address then goes to Google, and YouTube may set cookies.`,
                `Hier läuft ein Video aus ${year} von YouTube. Es lädt erst, wenn du es erlaubst; dabei gehen Daten wie deine IP-Adresse an Google, und YouTube kann Cookies setzen.`
              )}{' '}
              <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="underline rm-tap">
                {tr('Privacy', 'Datenschutz')}
              </a>
            </p>
            <button type="button" className="retro-button rm-btn bg-retro-ink text-white" onClick={() => setConsent('youtube', true)}>
              {tr('Allow YouTube', 'YouTube erlauben')}
            </button>
          </div>
        ) : video ? (
          <Player video={video} onPlayingChange={onPlayingChange} />
        ) : (
          <p className="rm-year-note">
            {video === null
              ? tr(`No video from ${year} found right now.`, `Gerade kein Video aus ${year} gefunden.`)
              : tr(`Looking for a video from ${year} …`, `Suche ein Video aus ${year} …`)}
          </p>
        ))}
    </section>
  );
};
