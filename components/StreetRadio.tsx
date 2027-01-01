import React, { useEffect, useRef, useState } from 'react';
import { tr } from '../lib/i18n';
import { findSong, playFull, useSongPlayer } from '../lib/playSong';
import { useSpotifyApi } from '../lib/spotifyApi';
import { ownSongOutside, radioTouched } from '../lib/streetSound';
import { nextStreetSong, partGenres, streetBeat, useStreetSong, type Part, type StreetSong } from '../lib/streetSongs';
import { useYouthMusic } from '../lib/youthBands';
import './streetRadio.css';

// Three boom boxes along the street, from which the music of one's youth comes
// (Marco, 2027-01-01; lib/streetSongs.ts). Pictures: scripts/strasse-radio.py. The
// speakers jump with the bass of what really plays.

/** Middle and lower edge in the picture of the street, and its width. */
const BOXES: [number, number, number][] = [[1000, 962, 200], [2072, 966, 206], [2868, 972, 220]];
const kind = (part: Part) => partGenres(part).join(', ') || [tr('Emo', 'Emo'), tr('Metal', 'Metal'), tr('Grown up, still loud', 'Erwachsen, immer noch laut')][part];
const SPEAKERS = [118, 362];

export const StreetRadio: React.FC<{ still: boolean; here: boolean; onOpen: () => void }> = ({ still, here, onOpen }) => {
  const now = useStreetSong();
  useYouthMusic();
  const ref = useRef<HTMLDivElement>(null);
  const on = now !== null;
  useEffect(() => {
    if (!on || !here || still) return;
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      ref.current?.style.setProperty('--beat', streetBeat().toFixed(3));
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [on, here, still]);
  return (
    <div ref={ref} className="rm-radios">
      {BOXES.map(([x, y, w], i) => {
        const song = now?.part === i ? now.song : null;
        const h = (w * 340) / 480;
        return (
          <button
            key={i}
            type="button"
            className={`rm-radio${song ? ' is-on' : ''}`}
            style={{ left: `${((x - w / 2) / 3200) * 100}%`, top: `${((y - h) / 1536) * 100}%`, width: `${(w / 3200) * 100}%`, height: `${(h / 1536) * 100}%`, ['--i' as string]: i }}
            onClick={() => { radioTouched(); if (song) onOpen(); else nextStreetSong(); }}
            aria-label={song ? tr(`Boom box: ${song.artist}, ${song.title}`, `Ghettoblaster: ${song.artist}, ${song.title}`) : tr(`Boom box: ${kind(i as Part)}`, `Ghettoblaster: ${kind(i as Part)}`)}
          >
            <img src={`/stube/strasse/radio/radio${i + 1}.webp`} alt="" decoding="async" />
            {SPEAKERS.map((s) => <i key={s} className="rm-radio-speaker" style={{ left: `${((s - 62) / 480) * 100}%` }} />)}
            {song && (
              <>
                {[0, 1, 2].map((n) => <em key={n} style={{ ['--n' as string]: n }}>{n === 1 ? '♫' : '♪'}</em>)}
                <span key={song.artist + song.title} className="rm-radio-song"><b>{song.artist}</b>{song.title}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
};

/** What plays there, large: the whole song in Spotify, or another one. */
export const SongCard: React.FC<{ onClose: () => void; /** Other genres and bands. */ onChoose: () => void }> = ({ onClose, onChoose }) => {
  const now = useStreetSong();
  const [kept, setKept] = useState<{ part: Part; song: StreetSong } | null>(now);
  useEffect(() => { if (now) setKept(now); }, [now]);
  const signedIn = useSpotifyApi();
  const player = useSongPlayer();
  const [state, setState] = useState<'idle' | 'busy' | 'none'>('idle');
  const ref = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    ref.current?.focus({ preventScroll: true });
    return () => { alive.current = false; };
  }, []);
  const song = kept?.song;
  useEffect(() => setState('idle'), [song]);
  if (!kept || !song) return null;
  const full = async () => {
    setState('busy');
    const hit = await findSong(song.title, song.artist);
    if (!alive.current) return;
    if (!hit) return setState('none');
    // The music of the house may be heard out here again; once it is let go, the song starts.
    ownSongOutside();
    window.setTimeout(() => playFull(hit), 1000);
    onClose();
  };
  return (
    <div className="rm-exit-ask" onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={`${song.artist}: ${song.title}`} tabIndex={-1} className="rm-song-card">
        <img src={`/stube/strasse/radio/radio${kept.part + 1}.webp`} alt="" />
        <small>{song.year || song.chosen ? [kind(kept.part), song.year].filter(Boolean).join(' · ') : tr('From your favorite bands', 'Aus deinen Lieblingsbands')}</small>
        <h2>{song.artist}</h2>
        <p className="is-title">{song.title}</p>
        {song.about && <p>{tr(...song.about)}</p>}
        {signedIn && player && state !== 'none' ? (
          <button type="button" className="is-main" disabled={state === 'busy'} onClick={full}>{state === 'busy' ? tr('Looking for it …', 'Wird gesucht …') : `▶ ${tr('Play the whole song', 'Ganzen Song spielen')}`}</button>
        ) : (
          <a className="is-main" href={`https://open.spotify.com/search/${encodeURIComponent(`${song.artist} ${song.title}`)}`} target="_blank" rel="noopener noreferrer">{tr('Find it in Spotify', 'In Spotify suchen')}</a>
        )}
        <div>
          <button type="button" onClick={() => { radioTouched(); nextStreetSong(); }}>⏭ {tr('Next song', 'Nächster Song')}</button>
          <button type="button" onClick={onClose}>{tr('Walk on', 'Weiterlaufen')}</button>
        </div>
        <button type="button" className="is-choose" onClick={onChoose}>🎸 {tr('Choose other bands', 'Andere Bands wählen')}</button>
      </div>
    </div>
  );
};
