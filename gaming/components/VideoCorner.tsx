import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Running } from '../../components/MusicVideos';
import type { Song } from '../../components/StubeTv';
import { tr } from '../../lib/i18n';
import { isMusicHeld, onMusicHold } from '../../lib/musicDuck';
import { PRIVACY_URL, setConsent, useConsent } from '../../lib/privacy';
import { playTvOn } from '../../lib/roomSounds';

// Music videos in the hall (Marco, 2026-12-30: "oben bei Zocken, Tresen,
// Advent die Möglichkeit geben, Musikvideos von früher abzurufen oder
// Musikvideos die zum aktuellen Titel passen"): the small TV at the top right
// opens the same large view as the TV in the Stube (components/MusicVideos.tsx),
// with the video of the song playing first and every decade below. It is only
// loaded once it is opened.
const MusicVideos = lazy(() => import('../../components/MusicVideos').then((m) => ({ default: m.MusicVideos })));

const DECADES = [1970, 1980, 1990, 2000, 2010];

/** "Paranoid - 2012 Remaster · Black Sabbath" → the song, without what only the record label cares about. */
export function songOf(line: string | null | undefined): Song | undefined {
  const at = line?.lastIndexOf(' · ') ?? -1;
  if (!line || at < 1) return;
  const title = line
    .slice(0, at)
    .replace(/\s*[([][^)\]]*\b(remaster(ed)?|feat\.?|live|version|edit|mix)\b[^)\]]*[)\]]/gi, '')
    .replace(/\s+-\s+[^-]*\b(remaster(ed)?|live|version|edit|mix|mono|stereo)\b.*$/i, '')
    .trim();
  const artist = line.slice(at + 3).trim();
  return title && artist ? { title, artist } : undefined;
}

/** Whether a video is heard: the hall's music waits meanwhile. */
export function useMusicHeld(): boolean {
  const [held, setHeld] = useState(isMusicHeld);
  useEffect(() => onMusicHold(setHeld), []);
  return held;
}

export const VideoCorner: React.FC<{ song?: Song; onOpen: () => void }> = ({ song, onOpen }) => {
  const label = song
    ? tr(`Music videos: “${song.title}” and hits from back then`, `Musikvideos: „${song.title}“ und Hits von früher`)
    : tr('Music videos from back then', 'Musikvideos von früher');
  return (
    <button className="video-corner" onClick={onOpen} aria-label={label} title={label} aria-haspopup="dialog" data-nav>
      <span className="video-corner-tv" aria-hidden="true">
        <i>{'▶\uFE0E'}</i>
      </span>
      <span className="video-corner-label">VIDEOS</span>
    </button>
  );
};

/** The large view; before the first video it asks whether YouTube may load. */
export const HallVideos: React.FC<{ song?: Song; onClose: () => void }> = ({ song: playing, onClose }) => {
  const allowed = useConsent('youtube') === true;
  // The song it was opened with: the music may go on to the next one behind it.
  const [song] = useState(playing);
  const running = useRef<Running>({ time: 0 });
  if (!allowed)
    return (
      <div className="overlay" onClick={onClose}>
        <div className="dialog video-ask" role="dialog" aria-modal="true" aria-label={tr('Music videos', 'Musikvideos')} onClick={(e) => e.stopPropagation()}>
          <p className="pixel-font">📺 {tr('MUSIC VIDEOS', 'MUSIKVIDEOS')}</p>
          <p>
            {song
              ? tr(`The video of “${song.title}”, and the hits of the 70s to the 2010s.`, `Das Video zu „${song.title}“ und die Hits der 70er bis 2010er.`)
              : tr('The hits of the 70s to the 2010s.', 'Die Hits der 70er bis 2010er.')}
          </p>
          <p className="dim">
            {tr(
              'The videos come from YouTube (Google), which then gets your IP address and may set cookies. You can undo it in the settings.',
              'Die Videos kommen von YouTube (Google). YouTube bekommt dann deine IP-Adresse und kann Cookies setzen. Widerrufen kannst du es in den Einstellungen.'
            )}{' '}
            <a href={PRIVACY_URL} target="_blank" rel="noreferrer">
              {tr('Privacy', 'Datenschutz')}
            </a>
          </p>
          <div className="settings-row">
            <button
              className="px-btn big"
              onClick={() => {
                playTvOn();
                setConsent('youtube', true);
              }}
              data-nav
            >
              ▶ {tr('WATCH', 'ANSEHEN')}
            </button>
            <button className="px-btn" onClick={onClose} data-nav>
              {tr('NOT NOW', 'JETZT NICHT')}
            </button>
          </div>
        </div>
      </div>
    );
  return createPortal(
    <Suspense fallback={null}>
      <MusicVideos year={1980} decades={DECADES} song={song} running={running} onClose={onClose} onQuiet={() => {}} />
    </Suspense>,
    document.body
  );
};
