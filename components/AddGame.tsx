import React, { useId, useRef, useState } from 'react';
import { tr } from '../lib/i18n';
import { celebrate } from '../lib/microFx';
import { playChime, playTap } from '../lib/uiSounds';
import { GENRE, freeKey, guessSeries, isFree, saveOwn, seriesNames, seriesTitle, useGameYouth, type OwnGame } from '../lib/gameYouth';
import type { Genre } from '../lib/youthGames';
import type { Game } from '../gaming/data/games';
import { searchArchive } from '../gaming/lib/archive';
import { GameCover } from './GameCover';
import './gameYouth.css';

// Any game that comes to mind (Marco, 2026-12-25: "auch möglich sein andere
// Games die mir einfallen hinzuzufügen. Ob in einer Reihe oder nicht"): found
// in the arcade's live archive or just written down, on its own, as a further
// part of a series from the catalog, or in a series of one's own.

const THIS_YEAR = new Date().getFullYear();

/** The card that puts a game on the shelf or changes it. `series` fixes the series. */
export const OwnForm: React.FC<{ game: OwnGame; series?: string; isNew?: boolean; onDone: () => void; onCancel: () => void }> = ({ game, series, isNew = false, onDone, onCancel }) => {
  const s = useGameYouth();
  const [title, setTitle] = useState(game.title);
  const [year, setYear] = useState(game.year ? String(game.year) : '');
  const [genre, setGenre] = useState<Genre | undefined>(game.genre);
  const [inSeries, setInSeries] = useState(seriesTitle(series ?? game.series) || (isNew ? guessSeries(game.title, s) : ''));
  const id = useId();
  const y = Number(year);
  const yearOk = !year || (y >= 1950 && y <= THIS_YEAR);
  return (
    <form
      className="rm-gy-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim() || !yearOk) return;
        saveOwn({ ...game, title: title.trim(), year: y || 0, genre }, inSeries);
        playChime();
        celebrate();
        onDone();
      }}
    >
      <div className="rm-gy-form-top">
        <GameCover wiki={game.wiki} title={title || '?'} genre={genre} />
        <div>
          <label htmlFor={`${id}t`}>{tr('Name', 'Name')}</label>
          <input id={`${id}t`} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
          <label htmlFor={`${id}y`}>{tr('Year (optional)', 'Jahr (optional)')}</label>
          <input id={`${id}y`} value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="2003" aria-invalid={!yearOk} />
          {!yearOk && <p role="alert">{tr(`A year from 1950 to ${THIS_YEAR}`, `Ein Jahr von 1950 bis ${THIS_YEAR}`)}</p>}
        </div>
      </div>
      {!series && (
        <>
          <label htmlFor={`${id}s`}>{tr('Part of a series? (optional)', 'Teil einer Reihe? (optional)')}</label>
          <input id={`${id}s`} value={inSeries} onChange={(e) => setInSeries(e.target.value)} list={`${id}l`} maxLength={60} placeholder={tr('Pick one or name a new one', 'Aussuchen oder neu benennen')} />
          <datalist id={`${id}l`}>
            {seriesNames(s).map((n) => <option key={n} value={n} />)}
          </datalist>
          <span className="rm-gy-label">{tr('Kind of game (optional)', 'Art des Spiels (optional)')}</span>
          <div className="rm-gy-chips" role="group" aria-label={tr('Kind of game', 'Art des Spiels')}>
            {(Object.keys(GENRE) as Genre[]).map((k) => (
              <button key={k} type="button" aria-pressed={genre === k} onClick={() => setGenre(genre === k ? undefined : k)}>{GENRE[k].icon} {GENRE[k].name}</button>
            ))}
          </div>
        </>
      )}
      <button type="submit" data-quiet className="rm-gy-go" disabled={!title.trim() || !yearOk}>
        {isNew ? tr('Onto the shelf', 'Ab ins Regal') : tr('Save', 'Speichern')}
      </button>
      <button type="button" className="rm-gy-more" onClick={onCancel}>{tr('Cancel', 'Abbrechen')}</button>
    </form>
  );
};

export const AddGame: React.FC<{ series?: string }> = ({ series }) => {
  const s = useGameYouth();
  const [text, setText] = useState('');
  const [hits, setHits] = useState<Game[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [chosen, setChosen] = useState<OwnGame | null>(null);
  const [added, setAdded] = useState('');
  const run = useRef(0);
  const name = text.trim();
  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.length < 2) return;
    const mine = ++run.current;
    setBusy(true);
    setAdded('');
    const page = await searchArchive(name).catch(() => null);
    if (mine !== run.current) return;
    setBusy(false);
    setHits(page?.games.slice(0, 9) ?? []);
  };
  const choose = (g: OwnGame) => {
    playTap();
    // Already there: its own card, to change it.
    setChosen(s.own.find((o) => o.wiki === g.wiki) ?? g);
  };
  if (chosen) {
    return (
      <OwnForm
        key={chosen.wiki}
        game={chosen}
        series={series}
        isNew={!s.own.some((o) => o.wiki === chosen.wiki)}
        onCancel={() => setChosen(null)}
        onDone={() => {
          setAdded(chosen.title);
          setChosen(null);
          setHits(null);
          setText('');
        }}
      />
    );
  }
  return (
    <div className="rm-gy-add">
      <form className="rm-gy-search" onSubmit={search}>
        <input type="search" value={text} onChange={(e) => { setText(e.target.value); setHits(null); }} placeholder={tr('Name of the game', 'Name des Spiels')} aria-label={tr('Name of the game', 'Name des Spiels')} enterKeyHint="search" maxLength={80} />
        <button type="submit" disabled={busy}>{busy ? '…' : tr('Search', 'Suchen')}</button>
      </form>
      <div role="status">
        {added && <p className="rm-gy-added">✔ {tr(`${added} is on your shelf`, `${added} steht in deinem Regal`)}</p>}
        {hits && !hits.length && <p className="rm-gy-note">{tr('Not in the archive. Just write it down yourself:', 'Nicht im Archiv. Trag es einfach selbst ein:')}</p>}
      </div>
      {!!hits?.length && (
        <div className="rm-gy-grid">
          {hits.map((g) => (
            <button key={g.wiki} type="button" className={`rm-gy-game${s.own.some((o) => o.wiki === g.wiki) ? ' is-on' : ''}`} onClick={() => choose({ wiki: g.wiki, title: g.title, year: g.year })}>
              <GameCover wiki={g.wiki} title={g.title} />
              <strong>{g.title}{g.year ? ` (${g.year})` : ''}</strong>
            </button>
          ))}
        </div>
      )}
      {hits && name.length > 1 && (
        <button type="button" className="rm-gy-more" onClick={() => choose({ wiki: freeKey(name), title: name, year: 0 })}>
          ＋ {tr(`Add “${name}” myself`, `„${name}“ selbst eintragen`)}
        </button>
      )}
    </div>
  );
};

/** Folded away until something comes to mind. */
export const AddFold: React.FC<{ label: string; series?: string }> = ({ label, series }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="rm-gy-fold">
      <button type="button" className="rm-gy-more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '－' : '＋'} {label}</button>
      {open && <AddGame series={series} />}
    </div>
  );
};

/** Own games as parts of a series: watch, change, take away. */
export const OwnParts: React.FC<{ list: OwnGame[]; was: (year: number) => string; onWatch: (title: string) => void; onRemove: (g: OwnGame) => void }> = ({ list, was, onWatch, onRemove }) => {
  const [edit, setEdit] = useState<string | null>(null);
  if (!list.length) return null;
  return (
    <ol className="rm-gy-parts is-own">
      {list.map((o) =>
        edit === o.wiki ? (
          <li key={o.wiki} className="is-edit">
            <OwnForm game={o} onDone={() => setEdit(null)} onCancel={() => setEdit(null)} />
          </li>
        ) : (
          <li key={o.wiki}>
            <button type="button" className="is-on" onClick={() => setEdit(o.wiki)} aria-label={tr(`Change ${o.title}`, `${o.title} ändern`)}>
              <b>{o.year || '✎'}</b>
              <span>{o.title}<small>{was(o.year) || tr('tap to change', 'tippen zum Ändern')}</small></span>
            </button>
            <button type="button" className="rm-gy-icon" aria-label={tr(`Watch ${o.title}`, `${o.title} ansehen`)} onClick={() => onWatch(isFree(o.wiki) ? o.title : o.wiki.replace(/ \([^)]*\)$/, ''))}>▶</button>
            <button type="button" className="rm-gy-icon" aria-label={tr(`Remove ${o.title}`, `${o.title} entfernen`)} onClick={() => onRemove(o)}>✕</button>
          </li>
        )
      )}
    </ol>
  );
};
