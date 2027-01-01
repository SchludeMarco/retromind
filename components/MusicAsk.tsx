import React, { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../lib/i18n';
import { bandsOf, genreName, genresFor, youthMusic, youthYears, type YouthMusic } from '../lib/youthBands';
import './musicAsk.css';

// Asked as one leaves the house for the first time (Marco, 2027-01-02): which music one
// liked best in one's youth, first the genres, then the bands of those years. Like every
// question in RetroMind it takes several answers, one's own words, or none.

const Own: React.FC<{ label: string; onAdd: (v: string) => void }> = ({ label, onAdd }) => {
  const [v, setV] = useState('');
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    // Several at once, with commas.
    v.split(',').map((s) => s.trim().slice(0, 60)).filter(Boolean).forEach(onAdd);
    setV('');
  };
  return (
    <form className="rm-music-own" onSubmit={add}>
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={label} aria-label={label} enterKeyHint="done" autoComplete="off" />
      <button type="submit" disabled={!v.trim()} aria-label={tr('Add', 'Hinzufügen')}>＋</button>
    </form>
  );
};

export const MusicAsk: React.FC<{
  birthYear: number | null;
  onTick: () => void;
  onDone: (v: YouthMusic) => void;
  onClose: () => void;
}> = ({ birthYear, onTick, onDone, onClose }) => {
  const before = useMemo(youthMusic, []);
  const [step, setStep] = useState<0 | 1>(0);
  const [genres, setGenres] = useState<string[]>(before?.genres ?? []);
  const [ownGenres, setOwnGenres] = useState<string[]>(before?.ownGenres ?? []);
  const [bands, setBands] = useState<string[]>(before?.bands ?? []);
  const all = useMemo(() => genresFor(birthYear), [birthYear]);
  const shown = all.filter((g) => genres.includes(g.id));
  const offered = new Set(shown.flatMap((g) => bandsOf(g, birthYear)));
  const known = new Set(all.flatMap((g) => bandsOf(g, birthYear)));
  // Ticked bands of a genre that was taken back don't count.
  const mine = bands.filter((b) => offered.has(b) || !known.has(b));
  const ownBands = mine.filter((b) => !known.has(b));
  const years = youthYears(birthYear);
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const add = (list: string[], v: string) => (list.some((x) => x.toLowerCase() === v.toLowerCase()) ? list : [...list, v]);
  const box = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    scroll.current?.scrollTo(0, 0);
  }, [step]);
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
    } else if (e.key === 'Tab') {
      const list = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled), input')];
      const at = list.indexOf(document.activeElement as HTMLElement);
      if ((e.shiftKey && at <= 0) || (!e.shiftKey && at === list.length - 1)) {
        e.preventDefault();
        list[e.shiftKey ? list.length - 1 : 0]?.focus();
      }
    }
  };
  const chip = (key: string, label: React.ReactNode, on: boolean, press: () => void) => (
    <button key={key} type="button" aria-pressed={on} className={on ? 'is-on' : undefined} onClick={() => { onTick(); press(); }}>{label}</button>
  );
  const picked = genres.length + ownGenres.length;
  const none: YouthMusic = { genres: [], ownGenres: [], bands: [] };
  return (
    <div className="rm-music-ask">
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="rm-music-title" tabIndex={-1} className="rm-music-box" onKeyDown={keys}>
        <header>
          <small>{tr(`Step ${step + 1} of 2`, `Schritt ${step + 1} von 2`)}{years ? ` · ${years[0]}–${years[1]}` : ''}</small>
          <h2 id="rm-music-title">{step === 0 ? tr('What did you like to listen to most in your youth?', 'Was hast du in deiner Jugend am liebsten gehört?') : tr('And which bands?', 'Und welche Bands?')}</h2>
          <p>{step === 0 ? tr('Pick as many as you like. It will play on your way.', 'Wähl so viele, wie du magst. Das läuft dann auf deinem Weg.') : tr('Songs by these bands from your youth will play on the street.', 'Auf der Straße laufen Songs dieser Bands aus deiner Jugendzeit.')}</p>
        </header>
        <div ref={scroll} className="rm-music-scroll">
          {step === 0 ? (
            <>
              <div className="rm-music-chips is-genres">
                {all.map((g) => chip(g.id, <><i aria-hidden="true">{g.icon}</i>{genreName(g)}</>, genres.includes(g.id), () => setGenres(toggle(genres, g.id))))}
                {ownGenres.map((v) => chip(`own-${v}`, <><i aria-hidden="true">🎵</i>{v}</>, true, () => setOwnGenres(ownGenres.filter((x) => x !== v))))}
              </div>
              <Own label={tr('Another genre …', 'Anderes Genre …')} onAdd={(v) => {
                // Written out although it is on the list: tick that one.
                const hit = all.find((g) => [g.en, g.de].some((n) => n.toLowerCase() === v.toLowerCase()));
                if (hit) setGenres((l) => add(l, hit.id));
                else setOwnGenres((l) => add(l, v));
              }} />
            </>
          ) : (
            <>
              {shown.map((g) => {
                const list = bandsOf(g, birthYear);
                const full = list.every((b) => bands.includes(b));
                return (
                  <section key={g.id}>
                    <h3>{g.icon} {genreName(g)}<button type="button" onClick={() => { onTick(); setBands(full ? bands.filter((b) => !list.includes(b)) : [...new Set([...bands, ...list])]); }}>{full ? tr('None', 'Keine') : tr('All', 'Alle')}</button></h3>
                    <div className="rm-music-chips">{list.map((b) => chip(b, b, bands.includes(b), () => setBands(toggle(bands, b))))}</div>
                  </section>
                );
              })}
              {(ownBands.length > 0 || !shown.length) && (
                <section>
                  <h3>🎵 {tr('Your own', 'Deine eigenen')}</h3>
                  {!shown.length && !ownBands.length && <p>{tr('For your genre, just type in the bands.', 'Für dein Genre trag die Bands einfach selbst ein.')}</p>}
                  <div className="rm-music-chips">{ownBands.map((b) => chip(b, b, true, () => setBands(bands.filter((x) => x !== b))))}</div>
                </section>
              )}
              <Own label={tr('Another band …', 'Andere Band …')} onAdd={(v) => {
                const hit = [...offered].find((b) => b.toLowerCase() === v.toLowerCase());
                setBands((l) => add(l, hit ?? v));
              }} />
            </>
          )}
        </div>
        <footer>
          {step === 0 ? (
            <button type="button" className="is-main" disabled={!picked} onClick={() => { onTick(); setStep(1); }}>{picked ? tr(`On to the bands (${picked})`, `Weiter zu den Bands (${picked})`) : tr('Pick a genre', 'Wähl ein Genre')}</button>
          ) : (
            <button type="button" className="is-main" disabled={!mine.length} onClick={() => onDone({ genres, ownGenres, bands: mine })}>{mine.length ? `🎧 ${tr(`Off we go (${mine.length})`, `Los geht’s (${mine.length})`)}` : tr('Pick a band', 'Wähl eine Band')}</button>
          )}
          <div>
            {step === 1 && <button type="button" onClick={() => { onTick(); setStep(0); }}>‹ {tr('Genres', 'Genres')}</button>}
            <button type="button" onClick={() => (before ? onClose() : onDone(none))}>{before ? tr('Cancel', 'Abbrechen') : tr('Skip question', 'Frage überspringen')}</button>
          </div>
        </footer>
      </div>
    </div>
  );
};
