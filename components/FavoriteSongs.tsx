import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FavoriteSong,
  findFavorite,
  openFavoriteCard,
  removeFavorite,
  saveFavorite,
  setFavoriteComment,
  useFavoriteCard,
  useFavoriteSongs,
} from '../lib/favoriteSongs';
import { LOCALE, tr } from '../lib/i18n';
import { beginSpotifyLogin } from '../lib/spotifyAuth';
import { likesGoToSpotify, removeFromLikedSongs, saveToLikedSongs, useLikedOnSpotify, useSpotifyApi } from '../lib/spotifyApi';

// Saving a song you love, with words of your own if you like (Marco,
// 2026-10-19). The heart sits next to the song in the Zeitreise mini player
// and in the music panel of both apps; the saved songs are listed in the
// music panel. Data: lib/favoriteSongs.

const HEART = 'M12 21s-7.5-4.6-10-9.2C.4 8.7 2.3 4.5 6.2 4.5c2.3 0 3.8 1.3 4.8 2.8 1-1.5 2.5-2.8 4.8-2.8 3.9 0 5.8 4.2 4.2 7.3C19.5 16.4 12 21 12 21z';

export const HeartIcon: React.FC<{ filled: boolean; size?: number }> = ({ filled, size = 18 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
    <path d={HEART} />
  </svg>
);

// The heart you tap: it fills up from the bottom like a glass, with a wave on
// top (Marco, 2026-12-23), and empties again when the song is taken out.
const LiquidHeart: React.FC<{ filled: boolean; size?: number }> = ({ filled, size = 18 }) => {
  const clip = useId();
  const before = useRef(filled);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (before.current === filled) return;
    before.current = filled;
    setMoving(true);
    const t = window.setTimeout(() => setMoving(false), 1000);
    return () => window.clearTimeout(t);
  }, [filled]);
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
      <clipPath id={clip}>
        <path d={HEART} />
      </clipPath>
      <g clipPath={`url(#${clip})`} className={filled ? 'is-full' : undefined}>
        <g className="rm-heart-level">
          <path className={`rm-heart-wave ${moving ? 'is-moving' : ''}`} fill="currentColor" stroke="none" d="M-1 2q3-3 6 0t6 0 6 0 6 0 6 0 6 0 6 0V28H-1z" />
        </g>
      </g>
      <path d={HEART} />
    </svg>
  );
};

// A short line after the heart saved to (or took out of) Spotify's Liked
// Songs. Shown by FavoriteCard, which every app renders once.
type SpotifyNote = { text: string; ok: boolean; n: number } | null;
let spotifyNote: SpotifyNote = null;
const noteListeners = new Set<() => void>();
let noteTimer: number | undefined;
function showSpotifyNote(text: string, ok: boolean) {
  spotifyNote = { text, ok, n: (spotifyNote?.n ?? 0) + 1 };
  noteListeners.forEach((l) => l());
  window.clearTimeout(noteTimer);
  noteTimer = window.setTimeout(() => {
    spotifyNote = null;
    noteListeners.forEach((l) => l());
  }, 3500);
}
function useSpotifyNote(): SpotifyNote {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    noteListeners.add(l);
    return () => {
      noteListeners.delete(l);
    };
  }, []);
  return spotifyNote;
}

/**
 * The heart for the song playing now. Signed in with Spotify (and allowed to
 * change the Liked Songs), it saves the song into the visitor's Spotify
 * Liked Songs and takes it out again on a second tap (Marco, 2026-12-19).
 * Otherwise it saves the song in RetroMind and opens the comment card.
 */
export const FavoriteHeart: React.FC<{
  title: string | null;
  uri: string | null;
  /** The song Spotify really plays (also inside an album); defaults to `uri`. */
  spotifyUri?: string | null;
  image: string | null;
  where: string;
  className?: string;
  size?: number;
  /** Spotify's mark next to the heart. */
  mark?: React.ReactNode;
}> = ({ title, uri, spotifyUri, image, where, className = '', size, mark }) => {
  useFavoriteSongs();
  const signedIn = useSpotifyApi();
  const track = (spotifyUri !== undefined ? spotifyUri : uri) ?? null;
  const toSpotify = signedIn && likesGoToSpotify() && !!track && track.startsWith('spotify:track:');
  const onSpotify = useLikedOnSpotify(toSpotify ? track : null);
  const [busy, setBusy] = useState(false);

  if (toSpotify && track) {
    const name = title ?? tr('The song', 'Der Song');
    return (
      <button
        type="button"
        className={`rm-fav-heart rm-fav-heart-spotify${onSpotify ? ' is-saved' : ''}${busy ? ' is-busy' : ''} ${className}`}
        disabled={!title || busy}
        aria-pressed={!!onSpotify}
        onClick={async () => {
          setBusy(true);
          if (onSpotify) {
            const ok = await removeFromLikedSongs(track);
            showSpotifyNote(
              ok ? tr(`Removed from your Spotify Liked Songs: ${name}`, `Aus deinen Spotify-Lieblingssongs entfernt: ${name}`) : tr('That didn’t work. Try again in a moment.', 'Das hat nicht geklappt. Versuch es gleich noch einmal.'),
              ok
            );
          } else {
            const ok = await saveToLikedSongs(track);
            showSpotifyNote(
              ok ? tr(`♥ In your Spotify Liked Songs: ${name}`, `♥ In deinen Spotify-Lieblingssongs: ${name}`) : tr('That didn’t work. Try again in a moment.', 'Das hat nicht geklappt. Versuch es gleich noch einmal.'),
              ok
            );
          }
          setBusy(false);
        }}
        aria-label={onSpotify ? tr('In your Spotify Liked Songs: tap to remove', 'In deinen Spotify-Lieblingssongs: antippen zum Entfernen') : tr('Add to your Spotify Liked Songs', 'Zu deinen Spotify-Lieblingssongs hinzufügen')}
        title={onSpotify ? tr('In your Spotify Liked Songs', 'In deinen Spotify-Lieblingssongs') : tr('Add to your Spotify Liked Songs', 'Zu deinen Spotify-Lieblingssongs hinzufügen')}
      >
        <LiquidHeart filled={!!onSpotify} size={size} />
        {mark}
      </button>
    );
  }

  const saved = findFavorite(title, uri);
  return (
    <button
      type="button"
      className={`rm-fav-heart${saved ? ' is-saved' : ''} ${className}`}
      disabled={!title}
      aria-pressed={!!saved}
      onClick={() => {
        if (!title) return;
        openFavoriteCard(saveFavorite({ title, uri, image, where }).id);
      }}
      aria-label={saved ? tr('Saved as a favorite: add a comment', 'Als Lieblingssong gemerkt: Kommentar dazu') : tr('Save this song as a favorite', 'Diesen Song als Lieblingssong merken')}
      title={saved ? tr('Saved as a favorite', 'Als Lieblingssong gemerkt') : tr('Love this song? Save it', 'Geiler Song? Merken')}
    >
      <LiquidHeart filled={!!saved} size={size} />
      {mark}
    </button>
  );
};

const SPOTIFY = 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.4a.6.6 0 0 1-.9.2c-2.4-1.5-5.4-1.8-9-1a.6.6 0 1 1-.3-1.2c3.9-.9 7.2-.5 9.9 1.1.3.2.4.6.3.9zm1.2-2.7a.8.8 0 0 1-1 .3c-2.7-1.7-6.9-2.2-10.1-1.2a.8.8 0 1 1-.5-1.5c3.7-1.1 8.3-.6 11.4 1.4.4.2.5.7.2 1zm.1-2.8C14.7 9 9.4 8.8 6.3 9.7a.9.9 0 1 1-.5-1.8c3.5-1.1 9.4-.9 13.1 1.3a.9.9 0 1 1-1 1.7z';

/**
 * The button next to the song at the bottom of the Stube (Marco, 2026-12-23:
 * "unten bei der Musik auch ein Button …, um den Titel zu den Lieblingssongs
 * auf Spotify"): the same heart, in Spotify's green with its mark, so it is
 * clear where the song goes. Without a login that may change the Liked Songs
 * it offers to sign in, or to keep the song in RetroMind only.
 */
export const SpotifyLike: React.FC<React.ComponentProps<typeof FavoriteHeart>> = (props) => {
  const signedIn = useSpotifyApi();
  const [ask, setAsk] = useState(false);
  const { title, uri, spotifyUri, image, where } = props;
  const mark = (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="currentColor" aria-hidden="true">
      <path d={SPOTIFY} />
    </svg>
  );
  if (signedIn && likesGoToSpotify()) {
    // A song Spotify's player has not named yet can only be kept in RetroMind.
    const onSpotify = (spotifyUri ?? uri ?? '').startsWith('spotify:track:');
    return onSpotify ? <FavoriteHeart {...props} className="is-spotify-pill" mark={mark} /> : <FavoriteHeart {...props} />;
  }
  const label = tr('Add to your Spotify Liked Songs', 'Zu deinen Spotify-Lieblingssongs hinzufügen');
  return (
    <>
      <button type="button" className="rm-fav-heart is-spotify-pill" disabled={!title} onClick={() => setAsk(true)} aria-label={label} title={label}>
        <HeartIcon filled={false} />
        {mark}
      </button>
      {ask &&
        title &&
        createPortal(
          <div className="rm-fav-card-wrap no-print" onClick={() => setAsk(false)}>
            <section className="rm-fav-card" role="dialog" aria-label="Spotify" onClick={(e) => e.stopPropagation()}>
              <p className="rm-fav-card-title">{title}</p>
              <p>
                {tr(
                  'To put songs into your Spotify Liked Songs, sign in with Spotify once.',
                  'Um Songs in deine Spotify-Lieblingssongs zu legen, melde dich einmal bei Spotify an.'
                )}
              </p>
              <div className="rm-fav-card-buttons">
                <button
                  type="button"
                  className="rm-fav-card-remove"
                  onClick={() => {
                    setAsk(false);
                    openFavoriteCard(saveFavorite({ title, uri, image, where }).id);
                  }}
                >
                  {tr('Only save in RetroMind', 'Nur in RetroMind merken')}
                </button>
                <button type="button" className="rm-fav-card-done" onClick={() => beginSpotifyLogin().catch(() => undefined)}>
                  {tr('Sign in with Spotify', 'Bei Spotify anmelden')}
                </button>
              </div>
            </section>
          </div>,
          document.body
        )}
    </>
  );
};

/** The card after tapping a heart: optional comment, or remove again. Rendered once per app (MusicDock). */
export const FavoriteCard: React.FC = () => {
  const note = useSpotifyNote();
  const id = useFavoriteCard();
  const songs = useFavoriteSongs();
  const song = id ? songs.find((s) => s.id === id) ?? null : null;
  const [text, setText] = useState('');
  useEffect(() => setText(song?.comment ?? ''), [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!song)
    return note
      ? createPortal(
          <p key={note.n} className={`rm-fav-toast no-print${note.ok ? '' : ' is-error'}`} role="status">
            {note.text}
          </p>,
          document.body
        )
      : null;
  const close = () => {
    if (text.trim() !== song.comment) setFavoriteComment(song.id, text.trim());
    openFavoriteCard(null);
  };
  return createPortal(
    <div className="rm-fav-card-wrap no-print" onClick={close}>
      <section className="rm-fav-card" role="dialog" aria-label={tr('Favorite song', 'Lieblingssong')} onClick={(e) => e.stopPropagation()}>
        <p className="rm-fav-card-head">
          <HeartIcon filled size={16} /> {tr('Saved to your favorite songs', 'Bei deinen Lieblingssongs gemerkt')}
        </p>
        <p className="rm-fav-card-title">{song.title}</p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          rows={2}
          placeholder={tr('A comment, if you like: why it’s great, where you heard it first …', 'Ein Kommentar, wenn du magst: warum er so gut ist, wo du ihn zuerst gehört hast …')}
          aria-label={tr('Comment (optional)', 'Kommentar (freiwillig)')}
        />
        <div className="rm-fav-card-buttons">
          <button
            type="button"
            className="rm-fav-card-remove"
            onClick={() => {
              removeFavorite(song.id);
              openFavoriteCard(null);
            }}
          >
            {tr('Remove', 'Entfernen')}
          </button>
          <button type="button" className="rm-fav-card-done" onClick={close}>
            {tr('Done', 'Fertig')}
          </button>
        </div>
      </section>
    </div>,
    document.body
  );
};

const date = (ms: number) => new Date(ms).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });

/** All saved songs, newest first, inside the music panel. */
export const FavoriteSongsList: React.FC<{ onPlay?: (song: FavoriteSong) => void }> = ({ onPlay }) => {
  const songs = useFavoriteSongs();
  if (!songs.length)
    return (
      <p className="music-dock-hint">
        {tr('No favorites yet. When a great song plays, tap the heart ♡ next to it.', 'Noch keine Lieblingssongs. Läuft ein geiler Song, tipp auf das Herz ♡ daneben.')}
      </p>
    );
  return (
    <ul className="rm-fav-list">
      {songs.map((s) => (
        <li key={s.id}>
          {s.image ? <img src={s.image} alt="" loading="lazy" /> : <span className="rm-fav-list-blank"><HeartIcon filled size={16} /></span>}
          <div className="rm-fav-list-text">
            <strong>{s.title}</strong>
            {s.comment && <em>{tr(`“${s.comment}”`, `„${s.comment}“`)}</em>}
            <small>
              {s.where} · {date(s.at)}
            </small>
          </div>
          {onPlay && s.uri && (
            <button type="button" onClick={() => onPlay(s)} aria-label={tr(`Play ${s.title}`, `${s.title} abspielen`)} title={tr('Play', 'Abspielen')}>
              ▶
            </button>
          )}
          <button type="button" onClick={() => openFavoriteCard(s.id)} aria-label={tr(`Comment on ${s.title}`, `Kommentar zu ${s.title}`)} title={tr('Comment or remove', 'Kommentar oder entfernen')}>
            ✎
          </button>
        </li>
      ))}
    </ul>
  );
};
