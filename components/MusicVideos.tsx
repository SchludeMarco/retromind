import React, { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../lib/i18n';
import { holdMusicFor } from '../lib/musicDuck';
import { isMuted, setMuted } from '../lib/mute';
import { playTvOn } from '../lib/roomSounds';
import { playPageTurn, playTap } from '../lib/uiSounds';
import { Modal } from './Modal';
import { musicVideosBy, musicVideosOf, musicVideosOfDecade, Player, type Video } from './StubeTv';
import './musicVideos.css';

// The music videos of the TV under the ceiling, large (Marco, 2026-12-27:
// "Wenn man auf Musikvideos tippt soll eine größere Version vom aktuellen
// Video aufgehen und zusätzlich eine Liste von abrufbaren Videos, die zum
// Kontext passen"). The video runs on where the TV was, below are more: of the
// year, of the same artist, of the years around it and of the decade. Each
// list is only looked up once it is opened.

type Tab = { kind: 'year'; year: number } | { kind: 'artist'; name: string } | { kind: 'decade' };
const keyOf = (t: Tab) => (t.kind === 'year' ? `y${t.year}` : t.kind === 'artist' ? `a${t.name}` : 'd');

/** "a-ha - Take On Me (Official Video)" → "a-ha"; nothing for charts and mixes. */
export function artistOf(v?: Video): string | undefined {
  if (!v) return;
  const parts = v.title.split(/\s+[-–—|]\s+/);
  const vevo = /^(.+?)\s*VEVO$/i.exec(v.by ?? '')?.[1]?.replace(/([a-z])([A-Z])/g, '$1 $2');
  const topic = /^(.+) - Topic$/.exec(v.by ?? '')?.[1];
  const name = (parts.length > 1 ? parts[0] : topic ?? vevo ?? '').replace(/[([].*?[)\]]/g, '').replace(/["“”„]/g, '').trim();
  if (name.length < 2 || name.length > 40) return;
  return /\b(19|20)\d\d\b|\b\d0(er|s|'s)\b|\b(hits?|charts?|top|best|beste|mix|songs?|music|musik|musikvideos?|playlist|greatest)\b/i.test(name) ? undefined : name;
}

const lengthOf = (s?: number) => {
  if (!s) return '';
  const two = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
};

export interface Running { video?: Video; time: number }

export const MusicVideos: React.FC<{
  year: number;
  /** What runs, and how far it is. It starts with that, without one with the
   *  year's first video, and keeps it up to date so the TV can go on with it. */
  running: React.RefObject<Running>;
  onClose: () => void;
  /** The sound was turned off here: it stays off in the room. */
  onQuiet: () => void;
  /** Lets them run in the room too, if they don't yet. */
  onRoom?: () => void;
}> = ({ year, running, onClose, onQuiet, onRoom }) => {
  const [now, setNow] = useState<{ video: Video; start: number } | undefined>(() => {
    const { video, time } = running.current;
    return video && { video, start: time };
  });
  useEffect(() => {
    if (now) running.current.video = now.video;
  }, [now, running]);
  const [tab, setTab] = useState<Tab>({ kind: 'year', year });
  const [lists, setLists] = useState<Record<string, Video[]>>({});
  /** May not be shown outside YouTube. */
  const [dead, setDead] = useState<ReadonlySet<string>>(new Set());
  /** The list the video was picked from: it goes on there. */
  const queue = useRef(keyOf(tab));
  const more = useRef<HTMLDivElement>(null);

  const key = keyOf(tab);
  const loaded = !!lists[key];
  useEffect(() => {
    if (loaded) return;
    let live = true;
    const wanted = tab.kind === 'year' ? musicVideosOf(tab.year) : tab.kind === 'artist' ? musicVideosBy(tab.name) : musicVideosOfDecade(year);
    void wanted.then((v) => live && setLists((l) => ({ ...l, [key]: v })));
    return () => {
      live = false;
    };
  }, [key, loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = lists[key]?.filter((v) => !dead.has(v.id));
  // The TV was off: the first one starts by itself.
  useEffect(() => {
    if (!now && list?.length) {
      queue.current = key;
      setNow({ video: list[0], start: 0 });
    }
  }, [now, list, key]);

  // The visitor's own music waits while the video is heard, and plays on once
  // its sound is off (Marco, 2026-12-27), with our button or YouTube's.
  const [quiet, setQuiet] = useState(isMuted);
  useEffect(() => {
    holdMusicFor('music-videos', !quiet);
    return () => holdMusicFor('music-videos', false);
  }, [quiet]);
  const turnSound = (off: boolean) => {
    setQuiet(off);
    if (off) onQuiet();
  };
  const toggleSound = () => {
    playTap();
    if (quiet && isMuted()) setMuted(false);
    turnSound(!quiet);
  };

  const play = (v: Video) => {
    playTap();
    if (v.id === now?.video.id) return;
    playTvOn();
    queue.current = key;
    setNow({ video: v, start: 0 });
    more.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const onNext = (failed: boolean) => {
    if (!now) return;
    const id = now.video.id;
    const gone = failed ? new Set(dead).add(id) : dead;
    if (failed) setDead(gone);
    const from = lists[queue.current] ?? [];
    const at = from.findIndex((v) => v.id === id);
    // Round again, past those that may not be shown.
    const next = [...from.slice(at + 1), ...from.slice(0, at + 1)].find((v) => !gone.has(v.id));
    setNow(next && next.id !== id ? { video: next, start: 0 } : undefined);
  };
  const turn = (t: Tab) => {
    playPageTurn();
    setTab(t);
  };

  const artist = tab.kind === 'artist' ? tab.name : artistOf(now?.video);
  const tabs = useMemo(() => {
    const thisYear = new Date().getFullYear();
    const decade = Math.floor(year / 10) * 10;
    const around = [-1, 1, -2, 2].map((d) => year + d).filter((y) => y <= thisYear);
    return [
      { tab: { kind: 'year', year } as Tab, label: String(year) },
      ...(artist ? [{ tab: { kind: 'artist', name: artist } as Tab, label: tr(`More by ${artist}`, `Mehr von ${artist}`) }] : []),
      ...around.map((y) => ({ tab: { kind: 'year', year: y } as Tab, label: String(y) })),
      { tab: { kind: 'decade' } as Tab, label: tr(`Best of the ${decade < 2000 ? decade - 1900 : decade}s`, `Das Beste der ${decade < 2000 ? decade - 1900 : decade}er`) },
    ];
  }, [year, artist]);

  return (
    <Modal label={tr('Music videos', 'Musikvideos')} onClose={onClose} stage="rm-mv">
      <div className="rm-mv-bar">
        <b>📺 {tr('Music videos', 'Musikvideos')}</b>
        <button type="button" className="rm-mv-sound" onClick={toggleSound} aria-pressed={!quiet}>
          {quiet ? tr('🔇 Sound on', '🔇 Ton an') : tr('🔊 Sound off', '🔊 Ton aus')}
        </button>
        <button type="button" onClick={onClose} aria-label={tr('Close', 'Schließen')}>✕</button>
      </div>
      <div className="rm-mv-now">
        <div className="rm-mv-screen">
          {now ? (
            <Player key={now.video.id} video={now.video} start={now.start} onTime={(t) => (running.current.time = t)} onNext={onNext} quiet={quiet} onQuiet={turnSound} />
          ) : (
            <p role="status">{list ? tr('Nothing on here right now. Try another list.', 'Hier läuft gerade nichts. Probier eine andere Liste.') : tr('Looking for the signal …', 'Suche den Sender …')}</p>
          )}
        </div>
        {now && <p key={now.video.id} className="rm-mv-title">{now.video.title}</p>}
      </div>
      <div className="rm-mv-more" ref={more}>
        <p className="rm-mv-hint">{tr('Tap a video and it starts right away', 'Tipp ein Video an, und es startet sofort')}</p>
        <div className="rm-mv-tabs" role="group" aria-label={tr('Lists', 'Listen')}>
          {tabs.map((t) => (
            <button key={keyOf(t.tab)} type="button" aria-pressed={keyOf(t.tab) === key} onClick={() => turn(t.tab)}>{t.label}</button>
          ))}
        </div>
        {!list ? (
          <ul className="rm-mv-list" aria-busy="true" aria-label={tr('Looking for videos …', 'Suche Videos …')}>
            {[0, 1, 2, 3].map((i) => <li key={i} className="rm-mv-wait" />)}
          </ul>
        ) : list.length ? (
          <ul key={key} className="rm-mv-list">
            {list.map((v, i) => {
              const on = v.id === now?.video.id;
              return (
                <li key={v.id} style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
                  <button type="button" onClick={() => play(v)} aria-current={on || undefined}>
                    <span className="rm-mv-thumb">
                      <img src={`https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/mqdefault.jpg`} alt="" loading="lazy" decoding="async" />
                      {on ? <i aria-hidden="true"><em /><em /><em /></i> : !!v.seconds && <small>{lengthOf(v.seconds)}</small>}
                    </span>
                    <span className="rm-mv-text">
                      <b>{v.title}</b>
                      <small>{on ? tr('Playing now', 'Läuft gerade') : v.by}</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="rm-mv-none">
            <p>{tr('No videos found here right now.', 'Hier sind gerade keine Videos zu finden.')}</p>
            <button type="button" onClick={() => { playTap(); setLists(({ [key]: _gone, ...rest }) => rest); }}>{tr('Look again', 'Noch einmal suchen')}</button>
          </div>
        )}
        {onRoom && (
          <div className="rm-mv-room">
            <p>{tr('Want them to run on the TV in your room all the time too? That needs full effects: a strong phone, more battery and more data.', 'Sollen sie auch in deinem Zimmer ständig im Fernseher laufen? Das braucht volle Effekte: ein starkes Handy, mehr Akku und mehr Datenvolumen.')}</p>
            <button type="button" onClick={onRoom}>⚡ {tr('Run in the room too', 'Auch im Zimmer laufen lassen')}</button>
          </div>
        )}
      </div>
    </Modal>
  );
};
