import React, { useEffect, useRef, useState } from 'react';
import { getLang, isGerman, tr } from '../lib/i18n';
import { holdMusicFor, isMusicQuiet, onMusicQuiet, QUIET } from '../lib/musicDuck';
import { isMuted, setMuted } from '../lib/mute';
import { PRIVACY_URL, setConsent, useConsent } from '../lib/privacy';
import { playTap } from '../lib/uiSounds';

// The tube TV of the Stube shows videos from the time you travelled to (Marco,
// 2026-12-23: "Der Fernseher ist zum Anschauen von Videos aus der
// entsprechenden Zeit"; before, it led into the arcade). Channels instead of a
// search box: a tap on one looks for videos of the year through /api/youtube
// and plays the first, "Zap on" the next. Nothing from YouTube loads before
// the visitor allows it (lib/privacy); the music pauses while the TV runs.

export interface Video { id: string; title: string; /** How long it runs, 0 if unknown. */ seconds?: number; /** Whose channel it is on. */ by?: string }

interface Channel { id: string; label: string; query: (year: number, decade: string) => string }

const CHANNELS: Channel[] = [
  { id: 'year', label: tr('The year', 'Das Jahr'), query: (y) => tr(`${y} year in review`, `Jahresrückblick ${y}`) },
  { id: 'ads', label: tr('Commercials', 'Werbung'), query: (y) => tr(`${y} TV commercials`, `Werbung ${y} Fernsehen`) },
  { id: 'music', label: tr('Music', 'Musik'), query: (y) => tr(`${y} hits music video`, `Hits ${y} Musikvideo`) },
  { id: 'shows', label: tr('Series', 'Serien'), query: (_, d) => tr(`${d}s TV series intros`, `${d}er Serien Intro`) },
  { id: 'kids', label: tr('Kids’ TV', 'Kinderfernsehen'), query: (_, d) => tr(`${d}s cartoon intros`, `${d}er Kinderserien Zeichentrick Intro`) },
  { id: 'cinema', label: tr('Cinema', 'Kino'), query: (y) => tr(`${y} movie trailer`, `Kinotrailer ${y} deutsch`) },
  // For the topics (lib/topics.ts), which switch the TV on right there.
  { id: 'cars', label: tr('Cars', 'Autos'), query: (y) => tr(`${y} new cars commercial`, `Autowerbung ${y}`) },
  { id: 'sport', label: tr('Sports', 'Sport'), query: (y) => tr(`${y} sports highlights of the year`, `Sport Höhepunkte ${y}`) },
  { id: 'games', label: 'Gaming', query: (y) => tr(`${y} video games trailer`, `Videospiele ${y} Trailer`) },
  { id: 'toys', label: tr('Toys', 'Spielzeug'), query: (y) => tr(`${y} toy commercials`, `Spielzeug Werbung ${y}`) },
  { id: 'food', label: tr('Snacks', 'Naschen'), query: (y) => tr(`${y} candy and snack commercials`, `Süßigkeiten Werbung ${y}`) },
  { id: 'fashion', label: tr('Fashion', 'Mode'), query: (_, d) => tr(`${d}s fashion trends`, `Mode der ${d}er`) },
  { id: 'tech', label: tr('Tech', 'Technik'), query: (y) => tr(`${y} computer and phone commercials`, `Computer Handy Werbung ${y}`) },
];
let tuned: string | null = null;
/** The next time the TV is opened it runs on this channel. */
export const tuneTv = (channel: string) => {
  tuned = channel;
};

/** 1996 → "90", 2004 → "2000": the way people say it. */
const decadeName = (year: number) => {
  const d = Math.floor(year / 10) * 10;
  return d < 2000 ? String(d - 1900) : String(d);
};

/** "PT4M5S" or "4:05" → 245. */
const seconds = (d: unknown): number => {
  const s = String(d ?? '');
  const iso = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s);
  if (iso) return Number(iso[1] ?? 0) * 3600 + Number(iso[2] ?? 0) * 60 + Number(iso[3] ?? 0);
  return /^\d+(:\d+)+$/.test(s) ? s.split(':').reduce((sum, v) => sum * 60 + Number(v), 0) : 0;
};

const cache = new Map<string, Promise<Video[]>>();

/** YouTube's API sends titles as HTML: "Guns N&#39; Roses". */
const plain = (t: unknown) =>
  String(t ?? '').replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e]!);

/** What /api/youtube finds, the ones with the lowest `fits` first. */
function find(q: string, fits: (title: string, by: string) => number): Promise<Video[]> {
  let p = cache.get(q);
  if (!p) {
    p = fetch(`/api/youtube?q=${encodeURIComponent(q)}`)
      .then((r) => (r.ok ? r.json() : { videos: [] }))
      .then((d) =>
        ((d.videos ?? []) as { id?: string; title?: string; channel?: string; duration?: string }[])
          .filter((v) => v.id)
          .map((v, i) => ({ id: String(v.id), title: plain(v.title), by: plain(v.channel), seconds: seconds(v.duration), i }))
          .sort((a, b) => fits(a.title, a.by) - fits(b.title, b.by) || a.i - b.i)
      )
      .catch(() => []);
    p.then((v) => {
      if (!v.length) cache.delete(q);
    });
    cache.set(q, p);
  }
  return p;
}

function videosFor(channel: Channel, year: number): Promise<Video[]> {
  const decade = decadeName(year);
  // Those that name the year come first, then the decade, then the rest.
  return find(channel.query(year, decade), (t) => (t.includes(String(year)) ? 0 : new RegExp(`\\b${decade}(er|s|ies|’s|'s)`, 'i').test(t) ? 1 : 2));
}

/** Single songs rather than hour-long mixes, if there are any. */
const songsOf = (all: Video[]) => {
  const songs = all.filter((v) => !v.seconds || (v.seconds >= 60 && v.seconds <= 600));
  return songs.length ? songs : all;
};

/** Music videos of a year, for the TV under the ceiling (components/CeilingTv.tsx). */
export const musicVideosOf = (year: number): Promise<Video[]> => videosFor(CHANNELS.find((c) => c.id === 'music')!, year).then(songsOf);

/** Music videos of one artist or band. */
export const musicVideosBy = (artist: string): Promise<Video[]> =>
  find(`${artist} official music video`, (t) => (t.toLowerCase().includes(artist.toLowerCase()) ? 0 : 1)).then(songsOf);

export interface Song { title: string; artist: string }

/** Only letters and digits, so "Beyoncé" and "BEYONCE", "AC/DC" and "ACDC" are the same. */
const bare = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '');
/** 0: this song by this artist, 1: the song by someone else, 2: something else by the artist, 3: neither. */
const fitsSong = ({ title, artist }: Song) => {
  const song = bare(title);
  // Of "Run-D.M.C., Aerosmith" either one will do.
  const names = [artist, ...artist.split(',')].map(bare).filter((n) => n.length > 1);
  return (t: string, by: string) => {
    const text = bare(t);
    const isSong = !!song && text.includes(song);
    const isArtist = names.some((n) => text.includes(n) || bare(by).includes(n));
    return isSong ? (isArtist ? 0 : 1) : isArtist ? 2 : 3;
  };
};

/** The music video of one song, and whatever else fits it. */
export const musicVideosOfSong = (song: Song): Promise<Video[]> => {
  const fits = fitsSong(song);
  return find(`${song.artist} ${song.title} official music video`, fits)
    .then((all) => all.filter((v) => fits(v.title, v.by ?? '') < 3))
    .then(songsOf);
};

/** Music videos of a whole decade: 1987 → the 80s. */
export const musicVideosOfDecade = (year: number): Promise<Video[]> => {
  const d = decadeName(year);
  return find(tr(`best ${d}s music videos`, `beste ${d}er Musikvideos`), () => 0).then(songsOf);
};

const YT = 'https://www.youtube-nocookie.com';

/** Nothing plays after this long: on to the next (only `bare`, where nobody can tap on play). */
const STUCK_MS = 20000;

/** onNext: the video is over, or may not be shown outside YouTube.
 *  bare: only the picture, without YouTube's buttons; it is led from outside by
 *  `quiet` (no sound) and `still` (paused).
 *  With YouTube's buttons `quiet` works too, and onQuiet tells when the
 *  visitor turned the sound off or on with those.
 *  start: begins at this second; onTime tells how far it is. */
export const Player: React.FC<{ video: Video; onNext: (failed: boolean) => void; bare?: boolean; quiet?: boolean; still?: boolean; start?: number; onTime?: (s: number) => void; onQuiet?: (quiet: boolean) => void }> = ({ video, onNext, bare = false, quiet, still = false, start = 0, onTime, onQuiet }) => {
  const frame = useRef<HTMLIFrameElement>(null);
  const next = useRef(onNext);
  next.current = onNext;
  const told = useRef(onTime);
  told.current = onTime;
  const toldQuiet = useRef(onQuiet);
  toldQuiet.current = onQuiet;
  // Only the start counts: a new number later must not load the video again.
  const [from] = useState(() => Math.max(0, Math.floor(start)));
  const [mute] = useState(() => (bare || (quiet ?? isMuted()) ? 1 : 0));
  /** What the player with buttons was told last, and when. */
  const sent = useRef({ quiet: !!mute, at: 0 });
  const want = useRef({ quiet, still });
  want.current = { quiet, still };
  const heard = useRef(false);
  const lead = useRef(() => {});
  lead.current = () => {
    if (!heard.current) return;
    const tell = (func: string, ...args: number[]) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: video.id, channel: 'widget' }), YT);
    if (!bare) {
      const q = want.current.quiet;
      if (q === undefined || q === sent.current.quiet) return;
      sent.current = { quiet: q, at: Date.now() };
      return tell(q ? 'mute' : 'unMute');
    }
    // In front of the pub's door the TV under the ceiling is quiet, too.
    tell('setVolume', isMusicQuiet() ? QUIET * 100 : 100);
    tell(want.current.quiet ? 'mute' : 'unMute');
    tell(want.current.still ? 'pauseVideo' : 'playVideo');
  };
  useEffect(() => lead.current(), [quiet, still]);
  useEffect(() => (bare ? onMusicQuiet(() => lead.current()) : undefined), [bare]);
  useEffect(() => {
    heard.current = false;
    told.current?.(from);
    let done = false;
    let plays = false;
    const finish = (failed: boolean) => {
      if (done) return;
      done = true;
      next.current(failed);
    };
    const hello = () => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: video.id, channel: 'widget' }), YT);
    const t = window.setInterval(() => (heard.current ? window.clearInterval(t) : hello()), 500);
    let waited = 0;
    const stuck = bare
      ? window.setInterval(() => {
          if (plays || want.current.still) return;
          waited += 1000;
          if (waited >= STUCK_MS) finish(true);
        }, 1000)
      : 0;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== YT || e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      try {
        const d = JSON.parse(e.data);
        const first = !heard.current;
        heard.current = true;
        if (first || d.event === 'onReady') lead.current();
        const state = d.event === 'onStateChange' ? d.info : d.event === 'infoDelivery' ? d.info?.playerState : undefined;
        if (state === 1) plays = true;
        // Reports from just before our own order still say the old thing.
        if (d.event === 'infoDelivery' && typeof d.info?.muted === 'boolean' && d.info.muted !== sent.current.quiet && Date.now() - sent.current.at > 1200) {
          sent.current = { quiet: d.info.muted, at: 0 };
          toldQuiet.current?.(d.info.muted);
        }
        if (d.event === 'infoDelivery' && typeof d.info?.currentTime === 'number') told.current?.(d.info.currentTime);
        if (d.event === 'onError') finish(true);
        else if (state === 0) finish(false);
      } catch {
        /* not for us */
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.clearInterval(t);
      window.clearInterval(stuck);
      window.removeEventListener('message', onMessage);
    };
  }, [video.id, bare, from]);
  const src = `${YT}/embed/${encodeURIComponent(video.id)}?autoplay=1&mute=${mute}&playsinline=1&rel=0&fs=0&enablejsapi=1${from ? `&start=${from}` : ''}${bare ? '&controls=0&disablekb=1&iv_load_policy=3' : ''}&hl=${getLang()}&origin=${encodeURIComponent(window.location.origin)}`;
  return <iframe ref={frame} src={src} title={video.title || 'YouTube'} tabIndex={bare ? -1 : undefined} allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" />;
};

export const StubeTv: React.FC<{ year: number }> = ({ year }) => {
  const allowed = useConsent('youtube') === true;
  const [channel, setChannel] = useState<Channel | null>(() => CHANNELS.find((c) => c.id === tuned) ?? null);
  useEffect(() => {
    tuned = null;
  }, []);
  const [videos, setVideos] = useState<Video[] | null>(null);
  const [n, setN] = useState(0);
  const [big, setBig] = useState(false);
  const misses = useRef(0);

  const on = !!channel && allowed;
  const video = on ? videos?.[n] : undefined;
  const isBig = big && !!video;

  useEffect(() => {
    if (!on) return;
    let live = true;
    setVideos(null);
    setN(0);
    misses.current = 0;
    videosFor(channel, year).then((v) => live && setVideos(v));
    return () => {
      live = false;
    };
  }, [on, channel, year]);

  // The music makes room while the TV is heard, and comes back afterwards.
  const [quiet, setQuiet] = useState(isMuted);
  const heard = !!video && !quiet;
  useEffect(() => {
    holdMusicFor('tv', heard);
    return () => holdMusicFor('tv', false);
  }, [heard]);
  const toggleSound = () => {
    playTap();
    if (quiet && isMuted()) setMuted(false);
    setQuiet(!quiet);
  };

  // Esc leaves the big picture first, not the TV.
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

  const pick = (c: Channel) => {
    playTap();
    setChannel(c);
  };
  const zap = () => {
    playTap();
    misses.current = 0;
    if (videos?.length) setN((v) => (v + 1) % videos.length);
  };
  const onNext = (failed: boolean) => {
    const count = videos?.length ?? 0;
    misses.current = failed ? misses.current + 1 : 0;
    // Nothing of this channel may be shown here: say so instead of going round.
    if (misses.current >= count) setVideos([]);
    else setN((v) => (v + 1) % count);
  };

  return (
    <section className="rm-live rm-tv" aria-label={tr(`TV from ${year}`, `Fernsehen aus ${year}`)}>
      <div className={`rm-live-stage${isBig ? ' is-big' : ''}`}>
        {video && (
          <div className="rm-live-bar">
            <button type="button" onClick={() => { playTap(); setChannel(null); setBig(false); }}>{tr('Switch off', 'Ausschalten')}</button>
            <button type="button" onClick={zap}>{tr('Zap on', 'Weiterzappen')} ›</button>
            <button type="button" onClick={toggleSound} aria-pressed={!quiet} aria-label={tr('Sound of the TV', 'Ton des Fernsehers')}><span aria-hidden="true">{quiet ? '🔇' : '🔊'}</span></button>
            <button type="button" onClick={() => setBig(!big)} aria-pressed={big}>{big ? tr('Smaller', 'Kleiner') : tr('Full screen', 'Großes Bild')}</button>
          </div>
        )}
        <div className="rm-live-screen is-on">
          {video ? (
            <Player key={`${channel!.id}-${video.id}`} video={video} onNext={onNext} quiet={quiet} onQuiet={setQuiet} />
          ) : (
            <div className="rm-live-note rm-tv-note" role="status">
              {!allowed ? (
                <>
                  <button type="button" className="rm-live-start" onClick={() => { playTap(); setConsent('youtube', true); setChannel(channel ?? CHANNELS[0]); }}>
                    <span aria-hidden="true">▶</span> {tr('Switch on the TV', 'Fernseher einschalten')}
                  </button>
                  <p className="rm-live-small">
                    {tr(
                      'The videos come from YouTube (Google), which then gets your IP address and may store data in your browser. We only ask once; you can undo it in the settings. ',
                      'Die Videos kommen von YouTube (Google). YouTube bekommt dann deine IP-Adresse und kann Daten im Browser speichern. Wir fragen nur einmal, widerrufen kannst du es in den Einstellungen. '
                    )}
                    <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">{tr('Privacy', 'Datenschutz')}</a>
                  </p>
                </>
              ) : !channel ? (
                <button type="button" className="rm-live-start" onClick={() => pick(CHANNELS[0])}>
                  <span aria-hidden="true">▶</span> {tr('Switch on the TV', 'Fernseher einschalten')}
                </button>
              ) : videos === null ? (
                <p>{tr('Looking for the signal …', 'Suche den Sender …')}</p>
              ) : (
                <p>{tr('Nothing on here right now. Try another channel.', 'Hier läuft gerade nichts. Probier ein anderes Programm.')}</p>
              )}
            </div>
          )}
        </div>
      </div>
      {video && <p className="rm-tv-title" lang={isGerman ? 'de' : 'en'}>{video.title}</p>}
      <div className="rm-live-stations" role="group" aria-label={tr('Channels', 'Programme')}>
        {CHANNELS.map((c, i) => (
          <button key={c.id} type="button" aria-pressed={on && c === channel} onClick={() => pick(c)} disabled={!allowed}>
            <span aria-hidden="true">{i + 1} </span>{c.label}
          </button>
        ))}
      </div>
    </section>
  );
};
