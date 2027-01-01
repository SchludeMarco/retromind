import React, { useEffect, useState } from 'react';
import { useCover } from '../gaming/lib/covers';
import { pooledPortrait, type Portrait } from '../lib/heroes';
import { tr } from '../lib/i18n';
import { NOTICE, OLD_BRANDS } from '../lib/oldBrands';
import { viaProxy } from '../lib/privacy';
import { playPop, playTap } from '../lib/uiSounds';
import { Modal } from './Modal';
import { MusicBar } from './MusicBar';

// The notice on the wall of the hobby room (lib/oldBrands.ts): page through the
// brands, games, toys, snacks, tech and TV of back then, and tick what one had.

const KEY = 'retromind.notice.had';
const readHad = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

/** A free photo from Wikimedia Commons, through our own server, with its author; nothing if it cannot be had. */
const Photo: React.FC<{ file: string; alt: string }> = ({ file, alt }) => {
  const [p, setP] = useState<Portrait | null>(null);
  useEffect(() => {
    let gone = false;
    setP(null);
    pooledPortrait(file).then((r) => !gone && setP(r)).catch(() => {});
    return () => {
      gone = true;
    };
  }, [file]);
  if (!p) return null;
  return (
    <figure className="rm-notice-photo">
      <img src={viaProxy(p.src)} alt={alt} loading="lazy" onError={() => setP(null)} />
      <figcaption>
        <a href={p.page} target="_blank" rel="noreferrer">{tr('Photo', 'Foto')}: {p.author}</a>, {p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a> : p.license}
      </figcaption>
    </figure>
  );
};

/** A game's box, as on the shelf of the youth games. */
const Cover: React.FC<{ wiki: string }> = ({ wiki }) => {
  const src = useCover(wiki);
  const [gone, setGone] = useState(false);
  return src && !gone ? <figure className="rm-notice-photo"><img src={src} alt="" loading="lazy" onError={() => setGone(true)} /></figure> : null;
};

export const NoticeList: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [page, setPage] = useState('brands');
  const [had, setHad] = useState(readHad);
  const pages = [{ id: 'brands', icon: '🏷️', title: tr('Brands', 'Marken') }, ...NOTICE];
  const things = NOTICE.find((p) => p.id === page)?.things;
  const names = page === 'brands' ? OLD_BRANDS.map((b) => b.name) : things!.map((t) => t.name);
  const key = (name: string) => `${page}:${name}`;
  const count = names.filter((n) => had.includes(key(n))).length;
  const tick = (name: string) => {
    const k = key(name);
    const next = had.includes(k) ? had.filter((x) => x !== k) : [...had, k];
    if (next.length > had.length) playPop();
    else playTap();
    setHad(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ticked for this visit */
    }
  };
  const box = (name: string) => (
    <button type="button" role="checkbox" aria-checked={had.includes(key(name))} className="rm-notice-tick" onClick={() => tick(name)} aria-label={tr(`I had ${name}`, `${name}: hatte ich`)}>
      {had.includes(key(name)) ? '✔' : ''}
    </button>
  );
  return (
    <Modal label={tr('All of back then', 'Alles von damals')} onClose={onClose}>
      <h3 className="text-2xl font-bold mb-3">📌 {tr('All of back then', 'Alles von damals')}</h3>
      <div className="rm-notice-tabs" role="group" aria-label={tr('Pages', 'Seiten')}>
        {pages.map((p) => (
          <button key={p.id} type="button" aria-pressed={p.id === page} onClick={() => { playTap(); setPage(p.id); }}>{p.icon} {p.title}</button>
        ))}
      </div>
      <p className="rm-notice-count" role="status">{tr(`Tick what you had or knew: ${count} of ${names.length}`, `Hak ab, was du hattest oder kanntest: ${count} von ${names.length}`)}</p>
      <ul className="rm-notice">
        {page === 'brands'
          ? OLD_BRANDS.map((b) => (
              <li key={b.name}>
                {box(b.name)}
                <div>
                  <p><b>{b.icon} {b.name}</b> <small>{b.years}</small></p>
                  <p>{b.text}</p>
                  {b.photo && <Photo file={b.photo} alt={b.name} />}
                </div>
              </li>
            ))
          : things!.map((t) => (
              <li key={t.name}>
                {box(t.name)}
                <div>
                  <p><b>{t.name}</b> <small>{t.year}</small></p>
                  {t.text && <p>{t.text}</p>}
                  {t.photo && <Photo file={t.photo} alt={t.name} />}
                  {t.cover && <Cover wiki={t.cover} />}
                </div>
              </li>
            ))}
      </ul>
      {/* The licences ask for the names (scripts/kneipe-ballade.py, scripts/kneipe-bar.py, scripts/kneipe-tuer.py, scripts/strasse-wetter.py). */}
      <p className="rm-notice-sounds">
        🔊 {tr('Music and sounds in the pub, cut and mixed', 'Musik und Geräusche in der Kneipe, geschnitten und gemischt')}: <a href="https://freesound.org/s/817423" target="_blank" rel="noreferrer">Soul Ballad Loop</a>, SergeQuadrado (<a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noreferrer">CC BY-NC 4.0</a>); <a href="https://freesound.org/s/636042" target="_blank" rel="noreferrer">Colombian Pub Coffee Bar</a>, USBMED_Ambiences_Sound_Library (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>); <a href="https://freesound.org/s/179438" target="_blank" rel="noreferrer">SFX Cheers, Bottle Clank</a>, HDM2013 (<a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>); <a href="https://freesound.org/s/367157" target="_blank" rel="noreferrer">Old wooden shed door</a>, jittels (<a href="https://creativecommons.org/licenses/by-nc/3.0/" target="_blank" rel="noreferrer">CC BY-NC 3.0</a>); {tr('on the street', 'auf der Straße')}: <a href="https://freesound.org/s/523722" target="_blank" rel="noreferrer">Room-tone wind rain LONG</a>, <a href="https://freesound.org/people/klankbeeld/" target="_blank" rel="noreferrer">klankbeeld</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>)
      </p>
      <button type="button" onClick={onClose} className="retro-button px-5 py-3 mt-5 border-2 border-retro-ink font-bold bg-retro-ink text-white">{tr('Back to the hobby room', 'Zurück in den Hobbyraum')}</button>
      <MusicBar />
    </Modal>
  );
};
