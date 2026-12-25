import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CapturedMemory } from '../types';
import { isGerman, tr } from '../lib/i18n';
import { holdMusic } from '../lib/musicDuck';
import { PRIVACY_URL, setConsent, useConsent } from '../lib/privacy';
import { playChime, playPop, playTap } from '../lib/uiSounds';
import { vibrate } from '../lib/haptics';
import { celebrate } from '../lib/microFx';
import {
  GENRE, addOwn, answer, answerRound, bigGames, gamerType, gamesFor, picks, playCoin, primePart, questionOf, removeOwn, say, shelfOf, togglePart, togglePick, useGameYouth,
  type AskKind, type ShelfGame,
} from '../lib/gameYouth';
import type { Genre, YouthGame } from '../lib/youthGames';
import type { Game } from '../gaming/data/games';
import { searchArchive } from '../gaming/lib/archive';
import { fetchSummary, type WikiSummary } from '../gaming/lib/wiki';
import { fetchVideos, type VideoKind, type YouTubeVideo } from '../gaming/lib/youtube';
import { GameCover } from './GameCover';
import { CoverPick, LittleQuestion, useRound } from './GameRound';
import { Player } from './StubeTv';
import { TodaySheet } from './TodayBoard';
import './gameYouth.css';

// The area "Your gaming youth" behind the console in the Stube (Marco,
// 2026-12-25: "Das wäre interessant, wenn das wirklich ein Element, ein
// größeres Element sogar, in der App wäre"): the next question on top, the own
// shelf year by year, and what else there was at the time. A tap on a game
// opens it: every part with one's age, videos, and room for the own story.

const age = (year: number, birthYear: number | null) => (birthYear && year ? year - birthYear : null);
const wasAge = (year: number, birthYear: number | null) => {
  const a = age(year, birthYear);
  return a === null || a < 0 ? '' : tr(`you turned ${a}`, `du wurdest ${a}`);
};
export const gameMemoryId = (id: string) => `gy-${id}`;

interface Props {
  birthYear: number | null;
  memories: CapturedMemory[];
  onSave: (memory: CapturedMemory) => void;
}

export const GameYouth: React.FC<Props> = ({ birthYear, memories, onSave }) => {
  const s = useGameYouth();
  const { round, n, next } = useRound(birthYear);
  const [open, setOpen] = useState<string | null>(null);
  const [many, setMany] = useState(9);
  const [only, setOnly] = useState<Genre | null>(null);
  const shelf = shelfOf(birthYear, s);
  const type = gamerType(shelf);
  const years = useMemo(() => {
    const m = new Map<number, ShelfGame[]>();
    for (const g of shelf) m.set(g.year, [...(m.get(g.year) ?? []), g]);
    return [...m.entries()];
  }, [shelf]);
  const big = bigGames(birthYear);
  const rest = gamesFor(birthYear).filter((g) => !g.big && s.games[g.id]?.s !== 1);
  const genres = (Object.keys(GENRE) as Genre[]).filter((k) => rest.some((g) => g.genre === k));
  const kind = only && genres.includes(only) ? only : null;
  const listed = kind ? rest.filter((g) => g.genre === kind) : rest;
  const dated = shelf.filter((g) => g.year);
  const current = shelf.find((g) => g.id === open);

  // An opened game is one step in the history: the phone's back button leads to the shelf.
  useEffect(() => {
    const { rmGame, ...state } = window.history.state || {};
    if (rmGame) window.history.replaceState(state, '');
    const onPop = () => !window.history.state?.rmGame && setOpen(null);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const show = (id: string) => {
    playTap();
    window.history.pushState({ ...(window.history.state || {}), rmGame: true }, '');
    setOpen(id);
  };
  const close = () => (window.history.state?.rmGame ? window.history.back() : setOpen(null));

  return (
    <div className="rm-gy">
      <section className="rm-gy-hero">
        <div className="rm-gy-road" aria-hidden="true" />
        {type ? (
          <>
            <p>{tr('You were a', 'Du warst')}</p>
            <h3 style={{ ['--gy' as string]: GENRE[type].color }}>{GENRE[type].icon} {GENRE[type].type}</h3>
          </>
        ) : (
          <h3>{shelf.length ? tr('Your shelf is filling up', 'Dein Regal füllt sich') : tr('Press start!', 'Press Start!')}</h3>
        )}
        <p>
          {shelf.length > 0
            ? `${shelf.length === 1 ? tr('1 game', '1 Spiel') : tr(`${shelf.length} games`, `${shelf.length} Spiele`)}${dated.length > 1 ? ` · ${dated[0].year}–${dated[dated.length - 1].year}` : ''}`
            : tr('Tap what you played. Your shelf grows with every answer.', 'Tipp an, was du gezockt hast. Mit jeder Antwort wächst dein Regal.')}
        </p>
      </section>

      {(round.games.length > 0 || round.q) && (
        <section className="rm-gy-card" key={n}>
          {round.games.length > 0 ? <CoverPick games={round.games} first={round.first} onDone={next} /> : <LittleQuestion q={round.q!} onDone={() => next()} />}
        </section>
      )}

      {/* The label as a collection: how many of its series one had. */}
      {big.length > 2 && (
        <section aria-labelledby="rm-gy-big" className="rm-gy-big">
          <p>EA Sports</p>
          <h3 id="rm-gy-big">BIG</h3>
          <p>
            {(() => {
              const have = big.filter((g) => s.games[g.id]?.s === 1).length;
              return have === big.length ? tr('You had them all. Respect!', 'Du hattest sie alle. Respekt!') : tr(`${have} of ${big.length} series on your shelf`, `${have} von ${big.length} Reihen in deinem Regal`);
            })()}
          </p>
          <div className="rm-gy-grid">
            {big.map((g) => {
              const on = s.games[g.id]?.s === 1;
              return (
                <button
                  key={g.id}
                  type="button"
                  data-quiet={on ? undefined : true}
                  className={`rm-gy-game${on ? ' is-on' : ' is-off'}`}
                  aria-label={on ? tr(`Open ${g.title}`, `${g.title} öffnen`) : tr(`Put ${g.title} on the shelf`, `${g.title} ins Regal stellen`)}
                  onClick={() => {
                    if (on) return show(g.id);
                    playCoin();
                    vibrate(25);
                    answer(g.id, { s: 1 });
                  }}
                >
                  <GameCover wiki={g.wiki} title={g.title} genre={g.genre} />
                  <strong>{g.title}</strong>
                </button>
              );
            })}
          </div>
          {big.some((g) => s.games[g.id]?.s !== 1) && (
            <button
              type="button"
              data-quiet
              className="rm-gy-allbig"
              onClick={() => {
                answerRound(big, big.map((g) => g.id));
                playChime();
                celebrate();
                vibrate([30, 30, 90]);
              }}
            >
              {tr('I had them all!', 'Hatte ich alle!')}
            </button>
          )}
        </section>
      )}

      {shelf.length > 0 && (
        <section aria-labelledby="rm-gy-shelf">
          <h3 id="rm-gy-shelf" className="rm-gy-title">{tr('Your shelf', 'Dein Regal')}</h3>
          {years.map(([year, list]) => (
            <div key={year} className="rm-gy-year">
              <h4>
                <b>{year || '?'}</b> {wasAge(year, birthYear)}
              </h4>
              <div className="rm-gy-grid">
                {list.map((g) => (
                  <button key={g.id} type="button" className="rm-gy-game is-mine" onClick={() => show(g.id)}>
                    <GameCover wiki={g.wiki} title={g.title} genre={g.genre} />
                    {g.fav && <i className="rm-gy-heart" role="img" aria-label={tr('Favorite', 'Liebling')}>❤️</i>}
                    <strong>{g.title}</strong>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {rest.length > 0 && shelf.length > 0 && (
        <section aria-labelledby="rm-gy-rest">
          <h3 id="rm-gy-rest" className="rm-gy-title">{tr('That was out there too', 'Das gab’s damals auch')}</h3>
          <p className="rm-gy-note">{tr('A tap puts it on your shelf.', 'Ein Tipp stellt es in dein Regal.')}</p>
          <div className="rm-gy-chips" role="group" aria-label={tr('Kind of game', 'Art des Spiels')}>
            {[null, ...genres].map((k) => (
              <button
                key={k ?? 'all'}
                type="button"
                aria-pressed={kind === k}
                onClick={() => {
                  setOnly(k);
                  setMany(9);
                }}
              >
                {k ? `${GENRE[k].icon} ${GENRE[k].name}` : tr('All', 'Alle')}
              </button>
            ))}
          </div>
          <div className="rm-gy-grid">
            {listed.slice(0, many).map((g) => (
              <button
                key={g.id}
                type="button"
                data-quiet
                className="rm-gy-game"
                aria-label={tr(`Put ${g.title} on the shelf`, `${g.title} ins Regal stellen`)}
                onClick={() => {
                  playCoin();
                  vibrate(25);
                  answer(g.id, { s: 1 });
                }}
              >
                <GameCover wiki={g.wiki} title={g.title} genre={g.genre} />
                <strong>{g.title}</strong>
              </button>
            ))}
          </div>
          {listed.length > many && (
            <button type="button" className="rm-gy-more" onClick={() => setMany(many + 18)}>{tr(`Show more (${listed.length - many} left)`, `Mehr zeigen (noch ${listed.length - many})`)}</button>
          )}
        </section>
      )}

      <OwnSearch have={s.own.map((o) => o.wiki)} />

      {current && (
        <TodaySheet label={current.title} onClose={close}>
          <GameDetail key={current.id} item={current} birthYear={birthYear} memory={memories.find((m) => m.id === gameMemoryId(current.id))} onSave={onSave} onGone={close} />
        </TodaySheet>
      )}
    </div>
  );
};

/** Any other game: searched in the arcade's live archive. */
const OwnSearch: React.FC<{ have: string[] }> = ({ have }) => {
  const [text, setText] = useState('');
  const [hits, setHits] = useState<Game[] | null>(null);
  const [busy, setBusy] = useState(false);
  const run = useRef(0);
  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 2) return;
    const mine = ++run.current;
    setBusy(true);
    const page = await searchArchive(text);
    if (mine !== run.current) return;
    setBusy(false);
    setHits(page.games.slice(0, 9));
  };
  return (
    <section aria-labelledby="rm-gy-own">
      <h3 id="rm-gy-own" className="rm-gy-title">{tr('Something missing?', 'Fehlt was?')}</h3>
      <form className="rm-gy-search" onSubmit={search}>
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={tr('Name of the game', 'Name des Spiels')} aria-label={tr('Name of the game', 'Name des Spiels')} enterKeyHint="search" />
        <button type="submit" disabled={busy}>{busy ? '…' : tr('Search', 'Suchen')}</button>
      </form>
      <div role="status">
        {hits && !hits.length && <p className="rm-gy-note">{tr('Nothing found. Try the English title.', 'Nichts gefunden. Probier den englischen Titel.')}</p>}
      </div>
      {!!hits?.length && (
        <div className="rm-gy-grid">
          {hits.map((g) => {
            const on = have.includes(g.wiki);
            return (
              <button
                key={g.wiki}
                type="button"
                data-quiet
                className={`rm-gy-game${on ? ' is-on' : ''}`}
                aria-pressed={on}
                onClick={() => {
                  if (on) {
                    playPop();
                    removeOwn(g.wiki);
                  } else {
                    playCoin();
                    addOwn({ wiki: g.wiki, title: g.title, year: g.year });
                  }
                }}
              >
                <GameCover wiki={g.wiki} title={g.title} />
                <strong>{g.title}{g.year ? ` (${g.year})` : ''}</strong>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};

const VIDEOS: { kind: VideoKind; label: string }[] = [
  { kind: 'gameplay', label: tr('🎬 Gameplay', '🎬 Gameplay') },
  { kind: 'soundtrack', label: tr('🎵 Soundtrack', '🎵 Soundtrack') },
  { kind: 'commercial', label: tr('📺 TV ad', '📺 Werbung') },
];

/** "Need for Speed Underground 2": what a part is called in full. */
const partName = (g: YouthGame, i: number) => {
  const name = g.parts[i][0];
  const part = typeof name === 'string' ? name : name[0];
  return part.includes(g.title) || part === 'The Need for Speed' ? part : `${g.title} ${part}`;
};

/** `start`: a part of the series was picked, its gameplay begins. */
const GameVideos: React.FC<{ title: string; year?: number; start?: boolean }> = ({ title, year, start = false }) => {
  const box = useRef<HTMLDivElement>(null);
  const allowed = useConsent('youtube') === true;
  const [kind, setKind] = useState<VideoKind | null>(null);
  const [videos, setVideos] = useState<YouTubeVideo[] | null>(null);
  const [at, setAt] = useState(0);
  const failed = useRef(0);
  useEffect(() => {
    if (!start) return;
    setKind('gameplay');
    box.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [start, title]);
  const on = !!kind && allowed;
  useEffect(() => {
    if (!on) return;
    let live = true;
    setVideos(null);
    setAt(0);
    failed.current = 0;
    fetchVideos({ title, platform: '', year }, kind!).then((v) => live && setVideos(v));
    return () => {
      live = false;
    };
  }, [on, kind, title, year]);
  const video = on ? videos?.[at] : undefined;
  const running = !!video;
  useEffect(() => {
    if (!running) return;
    holdMusic(true);
    return () => holdMusic(false);
  }, [running]);
  return (
    <div ref={box} className="rm-gy-videos">
      {start && <h3>{title}</h3>}
      <div className="rm-gy-options is-row" role="group" aria-label="Videos">
        {VIDEOS.map((v) => (
          <button key={v.kind} type="button" aria-pressed={kind === v.kind} className={kind === v.kind ? 'is-on' : ''} onClick={() => setKind(kind === v.kind ? null : v.kind)}>
            {v.label}
          </button>
        ))}
      </div>
      {kind && !allowed && (
        <div className="rm-gy-consent">
          <button type="button" className="rm-gy-go" onClick={() => setConsent('youtube', true)}>▶ {tr('Play videos', 'Videos abspielen')}</button>
          <p>
            {tr(
              'The videos come from YouTube (Google), which then gets your IP address and may store data in your browser. We only ask once; you can undo it in the settings. ',
              'Die Videos kommen von YouTube (Google). YouTube bekommt dann deine IP-Adresse und kann Daten im Browser speichern. Wir fragen nur einmal, widerrufen kannst du es in den Einstellungen. '
            )}
            <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">{tr('Privacy', 'Datenschutz')}</a>
          </p>
        </div>
      )}
      {on && !video && <p className="rm-gy-note" role="status">{videos === null ? tr('Inserting the disc …', 'Lege die Disc ein …') : tr('No video found.', 'Kein Video gefunden.')}</p>}
      {video && (
        <>
          <div className="rm-gy-screen">
            <Player
              key={video.id}
              video={video}
              onNext={(bad) => {
                failed.current = bad ? failed.current + 1 : 0;
                if (failed.current >= videos!.length) setVideos([]);
                else setAt((at + 1) % videos!.length);
              }}
            />
          </div>
          {videos!.length > 1 && <button type="button" className="rm-gy-more" onClick={() => setAt((at + 1) % videos!.length)}>{tr('Next video ›', 'Nächstes Video ›')}</button>}
        </>
      )}
    </div>
  );
};

const GameDetail: React.FC<{ item: ShelfGame; birthYear: number | null; memory?: CapturedMemory; onSave: (m: CapturedMemory) => void; onGone: () => void }> = ({ item, birthYear, memory, onSave, onGone }) => {
  const s = useGameYouth();
  const mine = s.games[item.id];
  const g: YouthGame | undefined = item.game;
  const [about, setAbout] = useState<WikiSummary | null>(null);
  const [text, setText] = useState(memory?.answer ?? '');
  const saved = !!memory && memory.answer === text.trim();
  useEffect(() => {
    let live = true;
    fetchSummary(item.wiki).then((a) => live && setAbout(a));
    return () => {
      live = false;
    };
  }, [item.wiki]);
  const had = mine?.had ?? [];
  const [watch, setWatch] = useState<string | null>(null);
  const kinds = g ? (['ask', 'who'] as AskKind[]).map((k) => questionOf(g, k)).filter((q) => !!q) : [];
  // "Colin McRae Rally 2.0", not "(video game)".
  const name = item.wiki.replace(/ \([^)]*\)$/, '');

  return (
    <article className="rm-gy-detail" style={{ ['--gy' as string]: item.genre ? GENRE[item.genre].color : '#8fd0ff' }}>
      <header>
        <GameCover wiki={item.wiki} title={item.title} genre={item.genre} />
        <div>
          <h2>{item.title}</h2>
          <p><b>{item.year || ''}</b> {wasAge(item.year, birthYear)}</p>
          {g && <p>{g.on}</p>}
          <button
            type="button"
            data-quiet
            className={`rm-gy-fav${item.fav ? ' is-on' : ''}`}
            aria-pressed={item.fav}
            onClick={() => {
              if (item.fav) playPop();
              else {
                playChime();
                celebrate();
              }
              answer(item.id, { fav: !item.fav });
            }}
          >
            {item.fav ? tr('❤️ One of my favorites', '❤️ Einer meiner Lieblinge') : tr('🤍 Make it a favorite', '🤍 Zum Liebling machen')}
          </button>
        </div>
      </header>
      {g && <p className="rm-gy-line">{tr(g.line[0], g.line[1])}</p>}

      <GameVideos title={watch ?? name} year={g ? undefined : item.year || undefined} start={!!watch} />

      {g && g.parts.length > 1 && (
        <section>
          <h3>{tr('The whole series', 'Die ganze Reihe')}: {tr(`${had.length} of ${g.parts.length}`, `${had.length} von ${g.parts.length}`)}</h3>
          <p className="rm-gy-note">{tr('Tap the parts you played. The star marks your favorites, as many as you like.', 'Tipp die Teile an, die du gezockt hast. Der Stern markiert deine Lieblinge, so viele du willst.')}</p>
          <ol className="rm-gy-parts">
            {g.parts.map(([name, year], i) => {
              const part = say(name);
              const on = had.includes(i);
              const best = picks(mine?.part).includes(i);
              return (
                <li key={i}>
                  <button
                    type="button"
                    data-quiet
                    aria-pressed={on}
                    className={on ? 'is-on' : birthYear && i === primePart(g, birthYear) ? 'is-prime' : ''}
                    onClick={() => {
                      if (on) playPop();
                      else playCoin(had.length);
                      togglePart(item.id, i);
                    }}
                  >
                    <b>{year}</b>
                    <span>{part}<small>{wasAge(year, birthYear)}</small></span>
                  </button>
                  {on && (
                    <button type="button" data-quiet className="rm-gy-icon" aria-pressed={best} aria-label={tr(`${part}: favorite`, `${part}: Liebling`)} onClick={() => { if (best) playPop(); else playCoin(6); togglePick(item.id, 'part', i); }}>
                      {best ? '⭐' : '☆'}
                    </button>
                  )}
                  <button type="button" className="rm-gy-icon" aria-label={tr(`Watch ${part}`, `${part} ansehen`)} onClick={() => setWatch(partName(g, i))}>▶</button>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {kinds.map((q) => (
        <section key={q!.kind}>
          <h3>{q!.text}</h3>
          <div className="rm-gy-options is-row" role="group">
            {q!.options.map((o, i) => (
              <button key={i} type="button" data-quiet aria-pressed={picks(mine?.[q!.kind]).includes(i)} className={picks(mine?.[q!.kind]).includes(i) ? 'is-on' : ''} onClick={() => { playCoin(i); togglePick(item.id, q!.kind, i); }}>
                {o}
              </button>
            ))}
          </div>
        </section>
      ))}

      <section>
        <h3><label htmlFor="rm-gy-story">{tr('Your story with it', 'Deine Geschichte dazu')}</label></h3>
        <textarea id="rm-gy-story" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={tr('Whose console was it? Who always won?', 'Wem gehörte die Konsole? Wer hat immer gewonnen?')} />
        <button
          type="button"
          data-quiet
          className="rm-gy-go"
          disabled={!text.trim() || saved}
          onClick={() => {
            const year = item.year || undefined;
            onSave({
              id: gameMemoryId(item.id), kind: 'note', term: item.title, prompt: tr('My gaming youth', 'Meine Gaming-Jugend'), answer: text.trim(),
              decade: String(Math.min(2020, Math.max(1960, Math.floor((item.year || 2000) / 10) * 10))), year, createdAt: memory?.createdAt ?? Date.now(),
            });
            playChime();
            celebrate();
          }}
        >
          {saved ? tr('✔ In your memory book', '✔ In deinem Erinnerungsbuch') : tr('Into my memory book', 'Ins Erinnerungsbuch')}
        </button>
      </section>

      {about && (
        <section>
          <h3>{tr('What it was about', 'Darum ging’s')}</h3>
          <p lang={about.lang} className="rm-gy-about">{about.extract}</p>
          <a href={about.url} target="_blank" rel="noopener noreferrer">{tr('Read on at Wikipedia', 'Weiterlesen bei Wikipedia')}{about.lang === 'en' && isGerman ? ' (Englisch)' : ''}</a>
        </section>
      )}

      <button
        type="button"
        className="rm-gy-more"
        onClick={() => {
          onGone();
          if (g) answer(item.id, { s: 0, fav: false });
          else removeOwn(item.wiki);
        }}
      >
        {tr('Take it off the shelf', 'Aus dem Regal nehmen')}
      </button>
    </article>
  );
};

/** On the start page under the room: the way in, with the shelf's first covers. */
export const GameYouthTeaser: React.FC<{ birthYear: number | null; onOpen: () => void }> = ({ birthYear, onOpen }) => {
  const s = useGameYouth();
  const games = gamesFor(birthYear);
  if (!games.length) return null;
  const shelf = shelfOf(birthYear, s);
  const covers = (shelf.length >= 3 ? [...shelf].sort((a, b) => Number(b.fav) - Number(a.fav)) : games).slice(0, 3);
  return (
    <button type="button" className="rm-gy-teaser" onClick={onOpen}>
      <span className="rm-gy-fan">{covers.map((g) => <GameCover key={g.id} wiki={g.wiki} title={g.title} genre={g.genre} />)}</span>
      <span className="rm-gy-teaser-text">
        <small>{tr('Your gaming youth', 'Deine Gaming-Jugend')}</small>
        <strong>{shelf.length ? tr(`${shelf.length} on your shelf. What else?`, `${shelf.length} im Regal. Was noch?`) : tr('What did you play back then?', 'Was hast du früher gezockt?')}</strong>
      </span>
      <span className="rm-gy-teaser-go" aria-hidden="true">▶</span>
    </button>
  );
};
