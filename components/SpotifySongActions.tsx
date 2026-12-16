import React, { useEffect, useState } from 'react';
import { tr } from '../lib/i18n';
import { addToPlaylist, canAddToPlaylists, MyPlaylist, myPlaylists, saveToLikedSongs, spotifyWebUrl } from '../lib/spotifyApi';
import { beginSpotifyLogin } from '../lib/spotifyAuth';

// From the music panel to Spotify (Marco, 2026-12-16: "Durch den Radio-Button
// in RetroMind und in Back to the Future möchte ich auch zu Spotify kommen, um
// den Song meiner Playlist hinzuzufügen"). Back to the Future shows
// RetroMind's own music bar and panel, so this one place covers both apps and
// the gaming hall.
//   • "Open in Spotify": the song's Spotify page; on phones it opens the
//     Spotify app, where "Add to playlist" is one tap. Works for everyone.
//   • "Add to playlist" (signed in with Spotify): the visitor's own playlists
//     and Liked Songs right here, without leaving RetroMind.

const SPOTIFY = 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.4a.6.6 0 0 1-.9.2c-2.4-1.5-5.4-1.8-9-1a.6.6 0 1 1-.3-1.2c3.9-.9 7.2-.5 9.9 1.1.3.2.4.6.3.9zm1.2-2.7a.8.8 0 0 1-1 .3c-2.7-1.7-6.9-2.2-10.1-1.2a.8.8 0 1 1-.5-1.5c3.7-1.1 8.3-.6 11.4 1.4.4.2.5.7.2 1zm.1-2.8C14.7 9 9.4 8.8 6.3 9.7a.9.9 0 1 1-.5-1.8c3.5-1.1 9.4-.9 13.1 1.3a.9.9 0 1 1-1 1.7z';

const Icon: React.FC = () => (
  <svg viewBox="0 0 24 24" width={15} height={15} fill="currentColor" aria-hidden="true">
    <path d={SPOTIFY} />
  </svg>
);

type Result = { ok: boolean; name: string } | null;

export const SpotifySongActions: React.FC<{
  /** spotify:track:… of the song that plays, when known. */
  uri: string | null;
  signedIn: boolean;
}> = ({ uri, signedIn }) => {
  const [open, setOpen] = useState(false);
  const [lists, setLists] = useState<MyPlaylist[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<Result>(null);
  const track = uri && uri.startsWith('spotify:track:') ? uri : null;
  const allowed = signedIn && canAddToPlaylists();

  // Another song: the last "added" line no longer fits.
  useEffect(() => {
    setResult(null);
  }, [track]);

  useEffect(() => {
    if (!open || !allowed || lists || loading) return;
    let live = true;
    setLoading(true);
    setFailed(false);
    myPlaylists().then((found) => {
      if (!live) return;
      setLoading(false);
      if (found) setLists(found);
      else setFailed(true);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, allowed]);

  if (!track) return null;
  const url = spotifyWebUrl(track);

  const put = async (id: string, name: string, run: () => Promise<boolean>) => {
    setBusy(id);
    const ok = await run();
    setBusy(null);
    setResult({ ok, name });
    if (ok) setOpen(false);
  };

  return (
    <div className="music-dock-spotify">
      <div className="music-dock-chips">
        {url && (
          <a className="music-dock-chip music-dock-spotify-chip" href={url} target="_blank" rel="noopener noreferrer">
            <Icon /> {tr('Open in Spotify', 'In Spotify öffnen')}
          </a>
        )}
        {signedIn && (
          <button
            type="button"
            className={`music-dock-chip music-dock-spotify-chip${open ? ' is-open' : ''}`}
            aria-expanded={open}
            onClick={() => {
              setOpen(!open);
              setResult(null);
            }}
          >
            {open ? `− ${tr('Close playlists', 'Playlists zuklappen')}` : `＋ ${tr('Add to playlist', 'Zur Playlist hinzufügen')}`}
          </button>
        )}
      </div>
      {result && (
        <p className="music-dock-hint" role="status">
          {result.ok
            ? tr(`✓ Added to “${result.name}”.`, `✓ In „${result.name}“ gelegt.`)
            : tr(`That didn’t work for “${result.name}”. Try again in a moment.`, `Das hat bei „${result.name}“ nicht geklappt. Versuch es gleich noch einmal.`)}
        </p>
      )}
      {!signedIn && (
        <p className="music-dock-hint">
          {tr(
            'In Spotify you can add the song to a playlist. Signed in with Spotify, it works right here.',
            'In Spotify kannst du den Song einer Playlist hinzufügen. Mit Spotify-Anmeldung geht das direkt hier.'
          )}
        </p>
      )}
      {open && !allowed && (
        <div className="music-dock-volume-note">
          <p>
            {tr(
              'To add songs to your playlists, sign in with Spotify once more (RetroMind needs permission for your playlists).',
              'Um Songs in deine Playlists zu legen, melde dich noch einmal bei Spotify an (RetroMind braucht die Erlaubnis für deine Playlists).'
            )}
          </p>
          <button type="button" className="music-dock-mute" onClick={() => beginSpotifyLogin().catch(() => undefined)}>
            {tr('Sign in with Spotify again', 'Neu bei Spotify anmelden')}
          </button>
        </div>
      )}
      {open && allowed && (
        <ul className="music-dock-hits music-dock-playlists" aria-label={tr('Your playlists', 'Deine Playlists')}>
          <li>
            <button type="button" disabled={!!busy} onClick={() => put('liked', tr('Liked Songs', 'Lieblingssongs'), () => saveToLikedSongs(track))}>
              <span className="music-dock-hit-blank music-dock-liked" aria-hidden="true">♥</span>
              <span className="music-dock-hit-text">
                <strong>{tr('Liked Songs', 'Lieblingssongs')}</strong>
                <small>{busy === 'liked' ? tr('Adding …', 'Wird hinzugefügt …') : 'Spotify'}</small>
              </span>
            </button>
          </li>
          {loading && <li className="music-dock-hint">{tr('Loading your playlists …', 'Deine Playlists laden …')}</li>}
          {failed && <li className="music-dock-hint">{tr('Your playlists couldn’t be loaded.', 'Deine Playlists ließen sich nicht laden.')}</li>}
          {lists && !lists.length && <li className="music-dock-hint">{tr('No playlists of your own yet.', 'Noch keine eigenen Playlists.')}</li>}
          {lists?.map((p) => (
            <li key={p.id}>
              <button type="button" disabled={!!busy} onClick={() => put(p.id, p.name, () => addToPlaylist(p.id, track))}>
                {p.image ? <img src={p.image} alt="" loading="lazy" /> : <span className="music-dock-hit-blank" />}
                <span className="music-dock-hit-text">
                  <strong>{p.name}</strong>
                  <small>{busy === p.id ? tr('Adding …', 'Wird hinzugefügt …') : 'Playlist'}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
