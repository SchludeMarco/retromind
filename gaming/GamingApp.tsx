import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DECADES, Game, GAMES, PLATFORM_COLORS } from './data/games';
import { HallTicker } from './components/HallTicker';
import { KIND_ICON, PLATFORMS, platformInfo, platformLabel } from './data/platforms';
import { archiveSupports, fetchArchive, searchArchive } from './lib/archive';
import { chip } from './lib/chiptune';
import { searchGames } from './lib/wiki';
import { PixelCover } from './components/PixelCover';
import { DayGame, fetchOnThisDay } from './lib/onThisDay';
import { useControls } from './lib/useControls';
import { Achievement, ACHIEVEMENTS, scoreOf, useArcadeState } from './lib/useArcadeState';
import { Entrance } from './components/Entrance';
import { GamingControls, GamingHandle } from './components/ControlHandle';
import { CartInsert } from './components/CartInsert';
import { CoinDrop } from './components/CoinDrop';
import { ATTRACT_AFTER_MS, AttractMode } from './components/AttractMode';
import { MuncherWander } from './components/MuncherWander';
import { GameDetail } from './components/GameDetail';
import { GuruChat } from './components/GuruChat';
import { HelpBot } from '../components/HelpBot';
import { AreaGuide, GuideButton, useAreaGuide } from './components/AreaGuide';
import { PosterGallery, PosterView, usePosters } from './components/GuidePosters';
import { BossFight, BossSprite, bossMaxCoins, Hearts } from './components/BossFight';
import { bossOfWeek, CONTINUE_COST, thisWeeksBoss } from './lib/boss';
import { GuestChat } from '../components/GuestChat';
import { useChatOpenRequest, useChatUnread } from '../lib/chat';
import { getInitials } from '../lib/initials';
import { ConsolePicker } from './components/ConsolePicker';
import { Settings } from './components/Settings';
import { Feedback } from './components/Feedback';
import { MINI_GAMES, MiniGameDialog, MiniGameId } from './components/MiniGames';
import { HallOfFame } from './components/HallOfFame';
import { BoardGame, formatScore, MiniBoardGame } from './lib/highscores';
import { RivalNews, markRivalsSeen, unseenRivalNews } from './lib/rivals';
import { adventHello, challengeMade, refreshDevice, rivalNotesWanted } from '../lib/push';
import { BackToDoor } from './components/BackToZeitreise';
import { CounterCorner, emuPlayId, miniPlayId, PlayCorner, PlayZone, withRecent } from './components/PlayZone';
import { HallVideos, songOf, useMusicHeld, VideoCorner } from './components/VideoCorner';
import { LegendCorner } from './components/LegendCorner';
import { Legend, legendOfTheDay } from './data/legends';
import { EmulatorDialog } from './components/EmulatorDialog';
import { EmuLaunch } from './lib/emulator';
import { countOpened } from '../lib/usage';
import { promptInstall, useInstall } from '../lib/install';
import { readPage, writePage } from '../lib/pageMemory';
import { useCloudSync } from './lib/useCloudSync';
import { useHallSpotify } from './lib/useHallSpotify';
import { useSpotifyAuth } from '../hooks/useSpotifyAuth';
import { SpotifyAsk } from './components/SpotifyAsk';
import { MusicDock, openMusicDock } from '../components/MusicDock';
import { FitMarquee } from '../components/FitMarquee';
import { installTapFeel } from '../lib/tapFeel';
import { installMagicFx } from '../lib/magicFx';
import { FavoriteHeart } from '../components/FavoriteSongs';
import { QuestBoard } from './components/QuestBoard';
import { ActiveQuest, ALL_PRIZES, effectOn, PRIZES, today } from './lib/quests';
import { AdventCalendar, HiddenPresent, SantaHat } from './components/AdventCalendar';
import { ADVENT_EVENT, readOpened } from '../lib/advent';
import { ADVENT_GIFTS, ADVENT_PRIZES, adventLog, adventSeason, huntSpot, openHunts } from './lib/advent';
import { CHALLENGE_REWARD, dailyChallenge, RESULT_EVENT, todaysLog } from './lib/challenge';
import { asksMeaningOfLife, cheatFor, Egg } from './lib/eggs';
import { FramedPaper, PaperButton } from '../components/Newspaper';
import { toggleMuted, useMuted, withMuteParam } from '../lib/mute';
import { withGoogleParam } from '../lib/googleLogin';
import { IMPRINT_URL, PRIVACY_URL, setConsent } from '../lib/privacy';
import { findSoundtrack, useAutoTheme, useSpotifyApi } from '../lib/spotifyApi';
import { useBackStep } from '../lib/backStep';
import { playTvOn } from '../lib/roomSounds';
import { scrollToTop, useScrolledDown } from '../hooks/useScrolledDown';
import { LANG, LOCALE, tr } from '../lib/i18n';

type View = 'catalog' | 'collection' | 'search' | 'trophies' | 'chill' | 'quests' | 'legends';


const pad = (n: number, len = 6) => String(n).padStart(len, '0');
// 'Fundstück' is the platform id for loose search finds (matched in lib/); only its label is translated.

/** The first sentences that fit a short teaser, so cards never stop mid-word. */
const teaser = (text: string, max = 120) => {
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [text];
  let out = '';
  for (const s of sentences) {
    if (out && (out + s).length > max) break;
    out += s;
  }
  return out.trim();
};

const Cartridge: React.FC<{ game: Game; fav: boolean; done: boolean; onOpen: () => void }> = ({ game, fav, done, onOpen }) => (
  <button
    className="cart has-cover"
    onClick={onOpen}
    data-nav
    style={{ ['--label' as string]: PLATFORM_COLORS[game.platform] ?? 'var(--a1)' }}
    aria-label={`${game.title}, ${platformLabel(game.platform)}${game.year ? `, ${game.year}` : ''}`}
  >
    <span className="cart-badges" aria-hidden="true">
      {fav && '★'}
      {done && '✓'}
    </span>
    <span className="cart-cover" aria-hidden="true">
      <PixelCover game={game} showText={false} />
    </span>
    <span className="cart-label">
      <span className="cart-meta">
        {platformLabel(game.platform)}
        {game.year ? ` · ${game.year}` : ''}
      </span>
      <span className="cart-title">{game.title}</span>
      {game.blurb && <span className="cart-blurb">{teaser(game.blurb)}</span>}
    </span>
  </button>
);

// Blinking lights on the cabinets in the hall picture, spread over its middle.
const HALL_LIGHTS = Array.from({ length: 12 }, (_, i) => ({
  x: 6 + ((i * 37) % 88),
  y: 22 + ((i * 53) % 55),
  c: ['#ff3b6b', '#3bd5ff', '#ffd84a', '#7cff6b'][i % 4],
  d: 2.2 + (i % 5) * 0.7,
  delay: (i * 0.9) % 4,
}));

// How long an Easter egg or badge note stays up.
const TOAST_MS = 12000;

// Where this tab was before a reload (hall or street, tab, filters, open game).
const PAGE_KEY = 'retromind-gaming.page';
type OpenPage = {
  screen: 'power' | 'hub';
  view: View;
  decade: string | null;
  year: number | null;
  platform: string | null;
  selected: Game | null;
  query: string;
  results: Game[] | null;
};

export const GamingApp: React.FC = () => {
  const scrolledDown = useScrolledDown();
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const reloaded = useMemo(() => readPage<OpenPage>(PAGE_KEY) ?? {}, []);
  const [screen, setScreen] = useState<'power' | 'hub'>(reloaded.screen === 'hub' ? 'hub' : 'power');
  // After the door the hub comes up out of the white picture.
  const [fromDoor, setFromDoor] = useState(false);
  const [toast, setToast] = useState<{ title: string; text: string; icon?: string; xbox?: boolean } | null>(null);
  const [rainbow, setRainbow] = useState(false);

  const showToast = useCallback((title: string, text: string, icon?: string, xbox?: boolean) => {
    setToast({ title, text, icon, xbox });
  }, []);
  // Magnetic buttons, gliding tabs … shared with RetroMind (lib/magicFx).
  useEffect(installMagicFx, []);
  useEffect(installTapFeel, []);
  // Found an egg or a badge: the note stays long enough to read it (Marco,
  // 2026-10-08: 3.8 s was far too short) and the x closes it earlier.
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(id);
  }, [toast]);

  const onAchievement = useCallback(
    (a: Achievement) => {
      // Like on a console: the round trophy pops up at the bottom with its "plopp".
      chip.play('plopp');
      showToast(tr('Achievement unlocked', 'Erfolg freigeschaltet'), a.title, '🏆', true);
    },
    [showToast]
  );
  const onQuest = useCallback(
    (q: ActiveQuest) => {
      chip.play('coin');
      showToast(tr(`QUEST COMPLETE: +${q.reward} COINS`, `QUEST GESCHAFFT: +${q.reward} COINS`), q.text, '🪙');
    },
    [showToast]
  );
  const onEgg = useCallback(
    (e: Egg) => {
      chip.play('powerup');
      showToast(tr(`EASTER EGG: ${e.title.toUpperCase()} · +${e.reward} COINS`, `EASTER EGG: ${e.title.toUpperCase()} · +${e.reward} COINS`), e.text, '🥚');
    },
    [showToast]
  );
  // The daily streak is counted at start but announced once the player is in the hall.
  const [streakNews, setStreakNews] = useState<{ days: number; coins: number; forgiven: boolean } | null>(null);
  const onStreak = useCallback((days: number, coins: number, forgiven: boolean) => setStreakNews({ days, coins, forgiven }), []);
  const { state, discover, toggleIn, unlock, set, track, buy, findEgg, earn, challengeResult, bossRound, bossContinue, bossFirst, bossEntered, openDoor, adventReward } = useArcadeState(onAchievement, onQuest, onEgg, onStreak);
  const cloud = useCloudSync();
  // The daily challenge (Marco, 2026-10-21): every finished mini game reports its result (minigames/shared Done).
  useEffect(() => {
    const onResult = (e: Event) => {
      const { game, score } = (e as CustomEvent<{ game: BoardGame; score: number }>).detail;
      if (!challengeResult(game, score)) return;
      challengeMade(today());
      chip.play('powerup');
      showToast(tr(`BLITZ CHALLENGE MADE: +${CHALLENGE_REWARD} COINS`, `BLITZ-CHALLENGE GESCHAFFT: +${CHALLENGE_REWARD} COINS`), tr('Tomorrow there’s a new one. See you then!', 'Morgen wartet eine neue. Bis dann!'), '⚡');
    };
    window.addEventListener(RESULT_EVENT, onResult);
    return () => window.removeEventListener(RESULT_EVENT, onResult);
  }, [challengeResult, showToast]);
  // Easter eggs that count taps within one visit (eggs.ts).
  const [flicker, setFlicker] = useState(false);
  const eggCounts = useRef({ logo: 0, logoAt: 0, coins: 0, colors: 0 });
  // The picture guides (Marco, 2026-11-28): the overview the first time in
  // the hall, each area's picture the first time it opens, all of them in the
  // gallery behind the handle (components/GuidePosters.tsx).
  const posters = usePosters(screen === 'hub');
  // Greeted once per visit to the hall.
  const greeted = useRef(false);
  useEffect(() => {
    if (screen !== 'hub') greeted.current = false;
  }, [screen]);
  useEffect(() => {
    // The coins for the visit wait until the picture is closed, so nothing covers it.
    if (screen !== 'hub' || posters.busy) return;
    // Greeted with the initials (Marco, 2026-11-28), together with the day's coins when there are any.
    const me = getInitials();
    const hello = me && !greeted.current ? `Hi ${me}! ` : '';
    if (!streakNews) {
      if (me && !greeted.current) showToast(tr(`WELCOME BACK, ${me}!`, `WILLKOMMEN ZURÜCK, ${me}!`), tr('The machines are warmed up. The hall is yours!', 'Die Automaten sind warmgelaufen. Die Halle gehört dir!'), '👾');
      greeted.current = true;
      return;
    }
    greeted.current = true;
    const { days, coins, forgiven } = streakNews;
    setStreakNews(null);
    chip.play('coin');
    showToast(
      days === 1 ? tr(`DAILY VISIT: +${coins} COINS`, `TAGESBESUCH: +${coins} COINS`) : tr(`${days}-DAY STREAK: +${coins} COINS`, `${days} TAGE IN FOLGE: +${coins} COINS`),
      hello +
      (forgiven
        ? tr('You missed a day, but one per week is forgiven. Come back tomorrow and the streak grows.', 'Einen Tag hast du verpasst, aber einer pro Woche wird verziehen. Komm morgen wieder, dann wächst die Serie.')
        : days === 1
          ? tr('Come back tomorrow: every day in a row pays more, up to 30 Coins, and every 7th day 25 extra.', 'Komm morgen wieder: Jeder Tag in Folge bringt mehr, bis zu 30 Coins, und jeder 7. Tag 25 extra.')
          : tr(`Every day in a row pays more. Your best: ${state.streak?.best ?? days} days.`, `Jeder Tag in Folge bringt mehr. Dein Rekord: ${state.streak?.best ?? days} Tage.`)),
      '🔥'
    );
  }, [screen, streakNews, showToast, state.streak?.best, posters.busy]);
  // "Nachteule": in the hall between midnight and four in the morning.
  useEffect(() => {
    if (screen === 'hub' && new Date().getHours() < 4) findEgg('night');
  }, [screen, findEgg]);
  const tapLogo = () => {
    const c = eggCounts.current;
    const now = Date.now();
    c.logo = now - c.logoAt < 1200 ? c.logo + 1 : 1;
    c.logoAt = now;
    if (c.logo < 5) return;
    c.logo = 0;
    chip.play('error');
    setFlicker(true);
    setTimeout(() => setFlicker(false), 1300);
    findEgg('logo');
  };
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const [view, setView] = useState<View>(reloaded.view ?? 'catalog');
  // The written guide of the area that is open, via ℹ️ or a picture's "Details" (components/AreaGuide.tsx).
  const guide = useAreaGuide(view);
  const [decade, setDecade] = useState<string | null>(reloaded.decade ?? null);
  // A single year inside the chosen decade narrows the filter further.
  const [year, setYear] = useState<number | null>(reloaded.year ?? null);
  const [platform, setPlatform] = useState<string | null>(reloaded.platform ?? null);
  const [query, setQuery] = useState(reloaded.query ?? '');
  const [results, setResults] = useState<Game[] | null>(reloaded.results ?? null);
  const [searching, setSearching] = useState(false);
  const [searchMore, setSearchMore] = useState<{
    term: string;
    total: number;
    next: number | null;
    loading: boolean;
    /** true once the list has moved on to games that only mention the term. */
    related: boolean;
    /** The headline over the results, fixed when the search runs. */
    label: string;
  }>({ term: '', total: 0, next: null, loading: false, related: false, label: '' });
  const [selected, setSelected] = useState<Game | null>(reloaded.selected ?? null);
  const [guruOpen, setGuruOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  // The chat corner with the other guests (components/GuestChat.tsx), shared with the Zeitreise.
  const [chatOpen, setChatOpen] = useState(false);
  const [chatWith, setChatWith] = useState<string | null>(null);
  const chatUnread = useChatUnread(screen === 'hub');
  useChatOpenRequest((id) => {
    setChatWith(id);
    setChatOpen(true);
  });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [miniGame, setMiniGame] = useState<MiniGameId | null>(null);
  // The fight against the boss of the week (components/BossFight.tsx).
  const [bossOpen, setBossOpen] = useState(false);
  // The advent calendar (Marco, 2026-11-28; lib/advent.ts): December 1 to January 6.
  const [adventOpen, setAdventOpen] = useState(false);
  const season = adventSeason();
  const advent = season ? adventLog(state.advent, season.year) : null;
  // One calendar for both apps (lib/advent.ts): doors opened in the Zeitreise count as open here too.
  const [sharedOpen, setSharedOpen] = useState<number[]>(readOpened);
  useEffect(() => {
    const again = () => setSharedOpen(readOpened());
    window.addEventListener(ADVENT_EVENT, again);
    window.addEventListener('focus', again);
    return () => {
      window.removeEventListener(ADVENT_EVENT, again);
      window.removeEventListener('focus', again);
    };
  }, []);
  // A link from the Zeitreise's calendar (?adventDoor=7) opens the calendar right at that door.
  const [adventDoorLink] = useState<number | null>(() => {
    try {
      const url = new URL(window.location.href);
      const v = Number(url.searchParams.get('adventDoor'));
      if (!url.searchParams.has('adventDoor')) return null;
      url.searchParams.delete('adventDoor');
      window.history.replaceState(window.history.state, '', url.toString());
      return v >= 1 && v <= 24 ? v : 0;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    if (adventDoorLink !== null && season) setAdventOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const doorWaiting =
    !!season && !!advent && season.upTo >= 1 && season.upTo <= 24 && !advent.opened.includes(season.upTo) && !sharedOpen.includes(season.upTo);
  // The Hall of Fame (all tables) and the note that someone passed you (lib/rivals.ts).
  const [hall, setHall] = useState<{ start?: MiniBoardGame } | null>(null);
  // The legend card to scroll to when the Legenden-Ecke opens from the catalog.
  const [legendFocus, setLegendFocus] = useState<string | null>(null);
  const [rival, setRival] = useState<RivalNews | null>(null);
  const [emu, setEmu] = useState<EmuLaunch | null>(null);
  const [emuRunning, setEmuRunning] = useState(false);
  const [rolling, setRolling] = useState<string | null>(null);
  const [aiAvailable, setAiAvailable] = useState(true);
  // Browsers that support installing web apps hand us a prompt to trigger later (lib/install.ts).
  const { canPrompt: installPrompt } = useInstall();
  const install = async () => {
    chip.play('powerup');
    await promptInstall();
  };

  // Sound settings follow the saved state.
  useEffect(() => {
    chip.sfxEnabled = state.sfx;
  }, [state.sfx]);
  useEffect(() => {
    chip.musicEnabled = state.music;
  }, [state.music]);
  // The speaker switch is shared by all RetroMind modules (lib/mute).
  const muted = useMuted();
  useEffect(() => {
    chip.muted = muted;
  }, [muted]);
  const toggleMute = toggleMuted;
  // Browser bar matches the light "Modul" design or the dark screens.
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.palette === 'modul' ? '#e5e7eb' : '#07071a');
  }, [state.palette]);
  // A new pick in the settings restarts the hub music with that tune.
  // A YouTube video on a game page pauses the music until it stops.
  const [videoOn, setVideoPlaying] = useState(false);
  // The hall music also rests while the emulator plays.
  // And while a music video is heard (components/VideoCorner.tsx).
  const videoHeard = useMusicHeld();
  const videoPlaying = videoOn || emuRunning || videoHeard;
  // In the hall the 80s metal playlist from Spotify plays instead of the
  // chiptune tunes, once Spotify is allowed (useHallSpotify).
  // Optional Spotify login: with Premium the hall music fades in
  // (lib/spotifyPremium). It also picks up Spotify's redirect back here.
  const spotifyAuth = useSpotifyAuth();
  // Without Premium at the door, the metal intro plays first when you walk
  // in, then Spotify takes over (Marco, 2026-10-07).
  const [introRunning, setIntroRunning] = useState(false);
  const spotify = useHallSpotify(
    state.musicSource === 'spotify',
    screen === 'hub' && state.music && !videoPlaying && !introRunning,
    screen === 'power' && state.music
  );
  // The music videos, with the one of the song playing first. The soundtrack
  // of a game or a picked album is no single song.
  const [videosOpen, setVideosOpen] = useState(false);
  useBackStep('rmHallVideos', videosOpen, () => setVideosOpen(false));
  const videoSong =
    state.music && spotify.active && !spotify.fallback && (!spotify.special || spotify.special.kind === 'track') ? songOf(spotify.songTitle) : undefined;
  // In the Christmas season the hall plays "Metal Christmas" (useHallSpotify).
  const hallMusicName = spotify.christmas
    ? tr('Arcade music · Metal Christmas', 'Hallenmusik · Metal Christmas')
    : tr("Arcade music · '80s heavy metal", 'Hallenmusik · 80er Heavy Metal');
  useEffect(() => {
    if (screen !== 'hub' || !spotify.active || !state.music || videoPlaying) return;
    // The entrance queues the intro unless the song already played outside.
    if (!chip.introQueued) return;
    if (chip.startIntro(() => setIntroRunning(false))) setIntroRunning(true);
  }, [screen, spotify.active, state.music, videoPlaying]);
  useEffect(() => {
    if (introRunning && (!state.music || videoPlaying)) {
      chip.stopIntro();
      setIntroRunning(false);
    }
  }, [introRunning, state.music, videoPlaying]);
  // Music to the topic (Marco, 2026-10-07): signed in with Spotify, a game
  // page plays the game's soundtrack if Spotify has one; closing it goes
  // back to the hall's metal. Switch: "Musik zum Thema" in the player panel.
  const spotifyApi = useSpotifyApi();
  const autoTheme = useAutoTheme();
  const spotifyRef = useRef(spotify);
  spotifyRef.current = spotify;
  useEffect(() => {
    if (!selected || !spotifyApi || !autoTheme || !spotifyRef.current.active) return;
    // Something picked in the search keeps playing.
    const picked = spotifyRef.current.special;
    if (picked && !picked.auto) return;
    let live = true;
    findSoundtrack(selected.title).then((hit) => {
      if (live && hit) spotifyRef.current.playUri(hit, true);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id, spotifyApi, autoTheme]);
  useEffect(() => {
    if (!selected && spotifyRef.current.special?.auto) spotifyRef.current.backToTheme();
  }, [selected]);
  // When Spotify stays silent, the own tunes stand in (useHallSpotify's
  // watchdog), so the hall is never quiet (Marco, 2026-10-13).
  const ownMusic = !spotify.active || (spotify.fallback && !spotify.paused);
  useEffect(() => {
    chip.track = state.track;
    if (screen === 'hub') {
      // Straight into the hall without the door (reload): wake the sound
      // now instead of waiting for a tap; browsers that allow it play at once.
      chip.unlock();
      chip.setMusic(state.music && !videoPlaying && !introRunning && ownMusic);
    }
    return () => chip.stopMusic();
  }, [screen, state.music, state.track, videoPlaying, introRunning, ownMusic]);
  // Phones suspend the sound when the screen locks, a call comes in or the
  // app goes to the background; the entrance's wake-up listeners are gone in
  // the hall, so the sound is woken here again on return and on every tap.
  useEffect(() => {
    if (screen !== 'hub') return;
    const wake = () => chip.unlock();
    const onVisible = () => {
      if (document.visibilityState === 'visible') wake();
    };
    const events = ['pointerdown', 'touchend', 'keydown', 'click'];
    events.forEach((e) => window.addEventListener(e, wake, true));
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', wake);
    return () => {
      events.forEach((e) => window.removeEventListener(e, wake, true));
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', wake);
    };
  }, [screen]);

  // Ask the server once whether the AI key is configured.
  useEffect(() => {
    fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'ping', lang: LANG }),
    })
      .then((r) => setAiAvailable(r.ok))
      .catch(() => setAiAvailable(false));
  }, []);

  // The game page itself; `from` is the side a swiped-in game slides from.
  const [slideFrom, setSlideFrom] = useState<'left' | 'right' | null>(null);
  const show = useCallback(
    (game: Game) => {
      discover(game);
      track('open');
      countOpened('gaming', 'game', game.title);
      setSelected(game);
    },
    [discover, track]
  );
  // A tapped card first slides into the console slot (CartInsert).
  const [inserting, setInserting] = useState<Game | null>(null);
  const open = useCallback(
    (game: Game) => {
      chip.play('select');
      setSlideFrom(null);
      if (reducedMotion) show(game);
      else setInserting(game);
    },
    [show, reducedMotion]
  );
  const insertDone = () => {
    if (inserting) show(inserting);
    setInserting(null);
  };
  const closeDetail = useCallback(() => {
    chip.play('back');
    setSelected(null);
  }, []);

  // Someone passed you on a table since your last visit: say so once, with a rematch button.
  useEffect(() => {
    if (screen !== 'hub') return;
    let alive = true;
    unseenRivalNews().then((news) => {
      if (!alive) return;
      markRivalsSeen();
      // Notifications or "Overtaken!" switched off in the settings: the notes wait in the Hall of Fame.
      if (news.length && rivalNotesWanted()) {
        chip.play('error');
        setRival(news[0]);
      }
    });
    return () => {
      alive = false;
    };
  }, [screen]);

  useControls({
    onMove: () => chip.play('blip'),
    onBack: () => {
      if (videosOpen) setVideosOpen(false);
      else if (selected) closeDetail();
      else if (miniGame) setMiniGame(null);
      else if (bossOpen) setBossOpen(false);
      else if (adventOpen) setAdventOpen(false);
      else if (hall) setHall(null);
      else if (pickerOpen) setPickerOpen(false);
      else if (guruOpen) setGuruOpen(false);
    },
    onKonami: () => {
      unlock('konami');
      findEgg('konami');
      chip.play('powerup');
      showToast(tr('+30 LIVES', '+30 LEBEN'), tr('Cheat activated. Totally rad, Player 1. Legend!', 'Cheat aktiviert. Voll krass, Player 1. Ehrenmann!'));
      setRainbow(true);
      setTimeout(() => setRainbow(false), 6000);
    },
  });

  const collection = useMemo(() => {
    const ids = Array.from(new Set([...state.favorites, ...state.completed]));
    return ids.map((id) => GAMES.find((g) => g.id === id) ?? state.customGames[id]).filter(Boolean) as Game[];
  }, [state.favorites, state.completed, state.customGames]);
  // The "had it back then" shelf next to the stash.
  const [shelf, setShelf] = useState<'stash' | 'hadback'>('stash');
  const hadBackGames = useMemo(
    () => state.hadBack.map((id) => GAMES.find((g) => g.id === id) ?? state.customGames[id]).filter(Boolean) as Game[],
    [state.hadBack, state.customGames]
  );

  // The years the filter covers: one year, a decade, or none (all of them).
  const yearRange = useMemo(() => {
    if (year) return { from: year, to: year };
    const d = DECADES.find((x) => x.id === decade);
    return d ? { from: d.from, to: d.to } : null;
  }, [decade, year]);
  const decadeYears = useMemo(() => {
    const d = DECADES.find((x) => x.id === decade);
    if (!d) return [];
    const last = Math.min(d.to, new Date().getFullYear());
    return Array.from({ length: last - d.from + 1 }, (_, i) => d.from + i);
  }, [decade]);

  const catalog = useMemo(
    () => GAMES.filter((g) => (!yearRange || (g.year >= yearRange.from && g.year <= yearRange.to)) && (!platform || g.platform === platform)),
    [yearRange, platform]
  );

  // Every system from the platform list, in release order, plus any the
  // curated catalog uses on top (e.g. Multiplattform).
  const platforms = useMemo(
    () => [...PLATFORMS.map((p) => p.id), ...Array.from(new Set(GAMES.map((g) => g.platform))).filter((p) => !PLATFORMS.some((x) => x.id === p))],
    []
  );

  // The live archive fills a filter with everything Wikipedia lists for it.
  const [archive, setArchive] = useState<{ key: string; games: Game[]; total: number; next: number | null; loading: boolean }>({
    key: '',
    games: [],
    total: 0,
    next: null,
    loading: false,
  });
  const archiveQuery = useMemo(() => {
    // With no filter at all, the archive spans the edition's whole era.
    const range = yearRange ?? (platform ? null : { from: 1980, to: new Date().getFullYear() });
    return { platform, decade: range };
  }, [yearRange, platform]);
  const archiveKey = `${platform}|${decade}|${year}`;
  useEffect(() => {
    if (view !== 'catalog' || !archiveSupports(archiveQuery)) return;
    let alive = true;
    setArchive({ key: archiveKey, games: [], total: 0, next: null, loading: true });
    fetchArchive(archiveQuery, 0).then((page) => {
      if (alive) setArchive({ key: archiveKey, games: page.games, total: page.total, next: page.nextOffset, loading: false });
    });
    return () => {
      alive = false;
    };
  }, [archiveKey, archiveQuery, view]);
  const loadMore = async () => {
    if (archive.next === null || archive.loading) return;
    chip.play('coin');
    const key = archiveKey;
    setArchive((a) => ({ ...a, loading: true }));
    const page = await fetchArchive(archiveQuery, archive.next);
    setArchive((a) =>
      a.key !== key ? a : { ...a, games: [...a.games, ...page.games], next: page.nextOffset, loading: false }
    );
  };
  const archiveShown = useMemo(() => {
    if (archive.key !== archiveKey) return [];
    const curated = new Set(catalog.map((g) => g.wiki));
    const seen = new Set<string>();
    return archive.games.filter((g) => !curated.has(g.wiki) && !seen.has(g.wiki) && seen.add(g.wiki));
  }, [archive, archiveKey, catalog]);
  const archiveActive = view === 'catalog' && archiveSupports(archiveQuery);

  // INSERT COIN: titles spin like a slot machine, then a random game opens —
  // preferring ones the player hasn't discovered yet.
  const rollingTimer = useRef<number | null>(null);
  const insertCoin = () => {
    if (rolling) return;
    chip.play('coin');
    unlock('first-coin');
    track('coin');
    if (++eggCounts.current.coins >= 10) findEgg('coins');
    const fresh = GAMES.filter((g) => !state.discovered.includes(g.id));
    const pool = fresh.length ? fresh : GAMES;
    const winner = pool[Math.floor(Math.random() * pool.length)];
    let ticks = reducedMotion ? 0 : 14;
    const spin = () => {
      if (ticks-- <= 0) {
        setRolling(null);
        open(winner);
        return;
      }
      setRolling(GAMES[Math.floor(Math.random() * GAMES.length)].title);
      chip.play('blip');
      rollingTimer.current = window.setTimeout(spin, 70 + (14 - ticks) * 12);
    };
    spin();
  };
  useEffect(() => () => {
    if (rollingTimer.current) clearTimeout(rollingTimer.current);
  }, []);

  // A hit we already curated opens with its tips and German teaser.
  const withCurated = (g: Game) => GAMES.find((c) => c.wiki === g.wiki) ?? g;

  const runSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    // Old cheat codes typed into the search find an easter egg instead.
    const cheat = cheatFor(q);
    if (cheat) {
      setQuery('');
      findEgg(cheat);
      return;
    }
    chip.play('select');
    unlock('digger');
    track('search');
    setView('search');
    setSearching(true);
    // Games with the words in their title first; games that merely mention
    // them come on request, and the plain article search is only the
    // fallback for names Wikipedia files without a game infobox.
    let related = false;
    let page = await searchArchive(q);
    if (!page.games.length) {
      related = true;
      page = await searchArchive(q, 0, true);
    }
    let hits = page.games.map(withCurated);
    if (!hits.length) {
      hits = (await searchGames(q)).map((h) =>
        withCurated({
          id: `wiki:${h.title}`,
          title: h.title.replace(/ \((\d{4} )?video game\)$/i, ''),
          year: 0,
          platform: 'Fundstück',
          developer: '',
          genre: tr('from the bargain bin', 'aus der Grabbelkiste'),
          wiki: h.title,
          blurb: h.snippet,
          custom: true,
        })
      );
    }
    setSearching(false);
    setResults(hits);
    const total = page.total || hits.length;
    const n = total.toLocaleString(LOCALE);
    const label = !page.games.length
      ? tr(`${n} ${total === 1 ? 'hit' : 'hits'} for “${q}”. Nice!`, `${n} Treffer zu „${q}“. Nice!`)
      : related
        ? tr(`No game goes by that name, but ${n} mention “${q}”. Lowkey interesting too.`, `Kein Game heißt so, aber ${n} erwähnen „${q}“. Lowkey auch spannend.`)
        : tr(`${n} ${total === 1 ? 'game' : 'games'} with “${q}” in the title. Sweet!`, `${n} ${total === 1 ? 'Game' : 'Games'} mit „${q}“ im Titel. Läuft!`);
    setSearchMore({ term: q, total, next: page.nextOffset, loading: false, related, label });
    chip.play(hits.length ? 'powerup' : 'error');
  };

  const loadMoreResults = async () => {
    if ((searchMore.next === null && searchMore.related) || searchMore.loading) return;
    chip.play('coin');
    const { term } = searchMore;
    // Past the last title match, continue with the games that mention it.
    const related = searchMore.related || searchMore.next === null;
    const next = searchMore.next ?? 0;
    setSearchMore((m) => ({ ...m, loading: true }));
    const page = await searchArchive(term, next, related);
    setResults((r) => {
      const seen = new Set((r ?? []).map((g) => g.wiki));
      return [...(r ?? []), ...page.games.map(withCurated).filter((g) => !seen.has(g.wiki))];
    });
    setSearchMore((m) => (m.term !== term ? m : { ...m, next: page.nextOffset, loading: false, related }));
  };

  // Opening "Selbst zocken" (top-right corner or side panel) brings its games into view.
  const showPlayZone = useCallback(() => {
    const page = document.querySelector('.play-zone');
    if (page) page.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [reducedMotion]);
  useEffect(() => {
    if (view === 'chill') showPlayZone();
  }, [view, showPlayZone]);
  // The controller top right: when "Zocken" is already open (it stays open
  // after a reload), a tap only tilted it and nothing happened (Marco,
  // 2026-11-27). Now it always scrolls down to the games.
  const openPlayZone = () => {
    if (view === 'chill') {
      chip.play('blip');
      showPlayZone();
    } else switchView('chill');
  };

  // The ticket button under the controller: to the quests and down to the
  // prize counter, which may still be loading the first time.
  const openCounter = () => {
    chip.play('blip');
    if (view !== 'quests') setView('quests');
    const start = performance.now();
    const tick = () => {
      const el = document.querySelector('.prize-counter');
      if (el) el.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'auto' : 'smooth' });
      else if (performance.now() - start < 2000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  // A reload keeps this page (Marco, 2026-10-13); only the search keeps its hits.
  useEffect(() => {
    writePage(PAGE_KEY, {
      screen,
      view,
      decade,
      year,
      platform,
      selected,
      query,
      results: view === 'search' ? results : null,
    } satisfies OpenPage);
  }, [screen, view, decade, year, platform, selected, query, results]);

  // Out of the hall again: the game closes, the music stops and the
  // entrance with the muffled bass from inside is back.
  const leaveClub = () => {
    chip.play('select');
    chip.stopIntro();
    setIntroRunning(false);
    setSelected(null);
    setVideoPlaying(false);
    setFromDoor(false);
    setScreen('power');
    window.scrollTo(0, 0);
  };

  const switchView = (v: View) => {
    chip.play('blip');
    setView(v);
  };

  // Settings changes; switching the screen color 8 times finds an egg.
  const setFromSettings: typeof set = (key, value) => {
    set(key, value);
    if (key === 'palette' && value !== state.palette && ++eggCounts.current.colors >= 8) findEgg('colors');
  };

  const score = scoreOf(state);
  // Shelves list games oldest first; games without a known year go last.
  // Search results keep their relevance order.
  const byYear = (list: Game[]) => [...list].sort((a, b) => (a.year || 9999) - (b.year || 9999));
  const shown: Game[] = useMemo(
    () =>
      view === 'catalog'
        ? byYear([...catalog, ...archiveShown])
        : view === 'collection'
          ? byYear(shelf === 'hadback' ? hadBackGames : collection)
          : view === 'search'
            ? results ?? []
            : [],
    [view, catalog, archiveShown, shelf, hadBackGames, collection, results]
  );

  // Swiping on the game page flips through the cards the way they are shown,
  // like browsing a shelf.
  const neighbor = (dir: 1 | -1): Game | undefined => {
    if (!selected) return undefined;
    const i = shown.findIndex((g) => g.id === selected.id);
    return i < 0 ? undefined : shown[i + dir];
  };
  const browse = (dir: 1 | -1) => {
    const g = neighbor(dir);
    if (!g) return;
    chip.play('blip');
    setSlideFrom(dir === 1 ? 'right' : 'left');
    show(g);
  };

  // "Today X years ago": a game released on this date, once per visit.
  const [dayGame, setDayGame] = useState<DayGame | null>(null);
  useEffect(() => {
    if (screen !== 'hub') return;
    let alive = true;
    fetchOnThisDay().then((list) => alive && setDayGame(list[0] ?? null));
    return () => {
      alive = false;
    };
  }, [screen]);
  const play = (launch: EmuLaunch, freeId?: string) => {
    chip.play('select');
    if (freeId) set('recentPlays', withRecent(state.recentPlays, emuPlayId(freeId)));
    countOpened('gaming', 'minigame', `EMULATOR: ${'rom' in launch ? launch.title : 'eigene Datei'}`);
    setEmu(launch);
  };

  const dayLegend = useMemo(() => legendOfTheDay(), []);
  const pickMini = (id: MiniGameId) => {
    chip.play('select');
    set('recentPlays', withRecent(state.recentPlays, miniPlayId(id)));
    countOpened('gaming', 'minigame', MINI_GAMES.find((m) => m.id === id)?.statKey ?? id);
    setMiniGame(id);
  };
  const challenge = useMemo(() => dailyChallenge(), []);
  const challengeToday = todaysLog(state.challenge);
  // Today's Blitz Challenge: on the catalog and pinned on top of "Selbst zocken".
  const challengeCard = (
    <button
      className={`day-game day-challenge${challengeToday.won ? ' won' : ''}`}
      onClick={() => {
        chip.play('select');
        countOpened('gaming', 'minigame', MINI_GAMES.find((m) => m.id === challenge.game)?.statKey ?? challenge.game);
        setMiniGame(challenge.game);
      }}
      data-nav
    >
      <span className="pixel-font">
        {/* A flashing red "!" while today's challenge is open (Marco, 2026-11-27). */}
        {!challengeToday.won && (
          <span className="challenge-bang" aria-hidden="true">
            !
          </span>
        )}
        {challengeToday.won
          ? tr('⚡ DAILY CHALLENGE · MADE! NEW ONE TOMORROW', '⚡ TAGES-CHALLENGE · GESCHAFFT! MORGEN KOMMT DIE NÄCHSTE')
          : `⚡ ${tr('DAILY CHALLENGE', 'TAGES-CHALLENGE')} · ${challenge.length.toUpperCase()} · +${CHALLENGE_REWARD} COINS`}
        {!challengeToday.won && <span className="sr-only">{tr(' (still open)', ' (noch offen)')}</span>}
      </span>
      <span>
        {challenge.text}
        {challengeToday.best !== undefined && !challengeToday.won
          ? tr(` Your best today: ${formatScore(challenge.game, challengeToday.best)}.`, ` Dein Bestes heute: ${formatScore(challenge.game, challengeToday.best)}.`)
          : ''}{' '}
        ►
      </span>
    </button>
  );
  // The boss of the week (Marco, 2026-11-28 / 2026-12-09): under the daily challenge in "Selbst zocken".
  const boss = useMemo(() => bossOfWeek(), []);
  const bossLog = thisWeeksBoss(state.boss);
  const bossCard = (
    <button
      className={`boss-card${bossLog.won ? ' won' : ''}${boss.super ? ' super' : ''}`}
      onClick={() => {
        chip.play('select');
        countOpened('gaming', 'minigame', 'boss');
        setBossOpen(true);
      }}
      data-nav
    >
      <span className="boss-sprite-wrap">
        <BossSprite boss={boss} size={4} className="boss-card-sprite" />
        {effectOn('bosshat', state) && <SantaHat className="boss-hat small" />}
      </span>
      <span className="boss-card-text">
        <span className="pixel-font boss-card-kicker">
          {boss.super ? tr('☠ OVERLORD WEEK · DOUBLE COINS', '☠ OVERLORD-WOCHE · DOPPELTE COINS') : tr('☠ BOSS OF THE WEEK', '☠ ENDGEGNER DER WOCHE')}
        </span>
        <span className="pixel-font boss-card-name">{boss.name}</span>
        <span className="boss-card-line">
          {bossLog.won
            ? tr('DEFEATED! A new boss comes on Monday.', 'BESIEGT! Am Montag kommt ein neuer Boss.')
            : bossLog.hearts <= 0
              ? tr(`Out of hearts. Fresh ones tomorrow, or continue for ${CONTINUE_COST} coins.`, `Keine Herzen mehr. Morgen gibt’s neue, oder Continue für ${CONTINUE_COST} Coins.`)
              : bossLog.round > 0
                ? tr(`Round ${bossLog.round + 1} of ${boss.fight.length}. Finish him!`, `Runde ${bossLog.round + 1} von ${boss.fight.length}. Gib ihm den Rest!`)
                : tr(`${boss.fight.length} rounds · up to +${bossMaxCoins(boss)} coins`, `${boss.fight.length} Runden · bis zu +${bossMaxCoins(boss)} Coins`)}{' '}
          ►
        </span>
      </span>
      {!bossLog.won && <Hearts left={bossLog.hearts} />}
    </button>
  );
  // A legend's game: the catalog entry, or its Wikipedia article as a game page.
  const legendGame = (l: Legend) => {
    const game = l.gameId
      ? GAMES.find((g) => g.id === l.gameId)
      : l.game &&
        withCurated({
          id: `wiki:${l.wiki}`,
          title: l.game.title,
          year: l.year,
          platform: l.game.platform,
          developer: '',
          genre: tr('gaming legend', 'Gaming-Legende'),
          wiki: l.wiki,
          custom: true,
        });
    return game ? () => open(game) : undefined;
  };

  const openDayGame = () => {
    if (!dayGame) return;
    const title = dayGame.wiki.replace(/ \((\d{4} )?video game\)$/i, '');
    open(
      withCurated({
        id: `wiki:${dayGame.wiki}`,
        title,
        year: dayGame.year,
        platform: 'Fundstück',
        developer: '',
        genre: tr('released on this day', 'heute vor Jahren erschienen'),
        wiki: dayGame.wiki,
        custom: true,
      })
    );
  };

  // Attract mode: a minute without input in the hall and the covers run by.
  const [attract, setAttract] = useState(false);
  // The advent reminder is on by default: tell the server early (before
  // December 1), not only when the calendar is first opened.
  useEffect(() => {
    if (screen === 'hub') {
      adventHello();
      void refreshDevice();
    }
  }, [screen]);
  // The advent calendar's sleigh bell coins.
  useEffect(() => {
    chip.bells = effectOn('bells', state);
  }, [state.owned, state.effects]); // eslint-disable-line react-hooks/exhaustive-deps
  // An area's picture the first time it opens; the Hall of Fame and the boss have theirs too.
  useEffect(() => {
    if (screen !== 'hub' || posters.open) return;
    if (bossOpen) posters.showOnce('boss');
    else if (hall) posters.showOnce('hof');
    else posters.showOnce(view);
  }, [screen, view, hall, bossOpen, posters.open, posters.showOnce]); // eslint-disable-line react-hooks/exhaustive-deps
  const attractAllowed = screen === 'hub' && !posters.busy && !selected && !inserting && !miniGame && !bossOpen && !adventOpen && !videosOpen && !hall && !rival && !emu && !videoPlaying && !settingsOpen && !feedbackOpen && !guruOpen && !pickerOpen;
  useEffect(() => {
    if (!attractAllowed || reducedMotion) return;
    let id = window.setTimeout(() => setAttract(true), ATTRACT_AFTER_MS);
    const reset = () => {
      clearTimeout(id);
      id = window.setTimeout(() => setAttract(true), ATTRACT_AFTER_MS);
    };
    const events = ['pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => {
      clearTimeout(id);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [attractAllowed, reducedMotion]);

  return (
    <div
      className={`arcade${rainbow ? ' rainbow' : ''}${flicker ? ' flicker' : ''}${effectOn('party', state) ? ' party' : ''}${effectOn('crt', state) ? ' fx-crt' : ''}${effectOn('cursor', state) ? ' fx-cursor' : ''}${effectOn('vip', state) ? ' fx-vip' : ''}${effectOn('snow', state) ? ' fx-snow' : ''}${effectOn('santa', state) ? ' fx-santa' : ''}${effectOn('goldsnow', state) ? ' fx-goldsnow' : ''}`}
      data-palette={state.palette}
    >
      {/* Off-screen, always mounted: Spotify's player for the hall music. */}
      {/* Spotify swaps the ref'd element for its own iframe, so the hiding
          sits on a wrapper around it (gaming.css .spotify-host). */}
      <div aria-hidden="true" className="spotify-host">
        <div ref={spotify.containerRef} />
      </div>
      {screen === 'hub' && (
        // Inside the hall: Marco's picture of the arcade (Nano Banana), toned
        // down behind the UI. On wide screens a blurred copy fills the sides.
        <div className="hall-bg" aria-hidden="true">
          <img className="hb-photo" src="/gaming/arcade-innen.webp" alt="" />
          <div className="hb-tint" />
          {/* The cabinets' lights keep blinking behind the catalog. */}
          <div className="hb-lights">
            {HALL_LIGHTS.map((l, i) => (
              <span
                key={i}
                style={{ left: `${l.x}%`, top: `${l.y}%`, ['--c' as string]: l.c, ['--d' as string]: `${l.d}s`, ['--delay' as string]: `${-l.delay}s` }}
              />
            ))}
          </div>
        </div>
      )}
      {screen === 'hub' && <MuncherWander onCatch={() => findEgg('pacman')} />}

      {screen === 'power' ? (
        <Entrance
          reducedMotion={reducedMotion}
          muted={muted}
          music={state.music}
          doorSong={spotify.doorSong}
          onToggleMute={toggleMute}
          cloud={cloud}
          spotifyAuth={spotifyAuth}
          spotifyMusic={state.music && state.musicSource === 'spotify'}
          onEnter={() => {
            setScreen('hub');
            setFromDoor(!reducedMotion);
          }}
        />
      ) : (
        <>
        {effectOn('lights', state) && (
          <div className="xmas-lights" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
        )}
        {effectOn('sleigh', state) && (
          <div className="xmas-sleigh" aria-hidden="true">
            🦌🦌🦌🛷
          </div>
        )}
        <main className="hub">
          {/* An elf's lost present (advent hunt doors), in its area of the hall. */}
          {season &&
            advent &&
            openHunts(advent)
              .filter((d) => {
                const g = ADVENT_GIFTS[d - 1];
                return g.kind === 'hunt' && g.view === view && !selected;
              })
              .map((d) => {
                const g = ADVENT_GIFTS[d - 1];
                const spot = huntSpot(advent.year, d);
                return (
                  <HiddenPresent
                    key={d}
                    top={spot.top}
                    left={spot.left}
                    onFind={() => {
                      const paid = adventReward(d, g.kind === 'hunt' ? g.coins : 0);
                      if (!paid) return;
                      chip.play('powerup');
                      showToast(tr(`FOUND IT! +${paid} COINS`, `GEFUNDEN! +${paid} COINS`), tr('The elf says thank you. Merry Christmas!', 'Der Wichtel sagt danke. Frohe Weihnachten!'), '🎁');
                    }}
                  />
                );
              })}
          <header className="hud pixel-font">
            {/* Top left: back out to the entrance; RetroMind itself is reached from there (Marco, 2026-12-05). */}
            <div className="brand-wrap">
            <BackToDoor className="back-hub" onLeave={leaveClub} />
            <h1 className="brand rgb-split" onClick={tapLogo}>
              <img className="brand-motif" src="/gaming/emblem-metal.webp" alt="" width={256} height={256} />
              {effectOn('santa', state) && <SantaHat />}
              {/* The metal logo, sibling of RetroMind's (docs/logo, Marco, 2026-12-22). */}
              <img className="brand-name" src="/gaming/name-metal.webp" alt="RetroMind Gaming" width={720} height={240} />
              {/* Which section is open, so it's clear where you are. */}
              <span className="brand-section" aria-live="polite">
                {{
                  catalog: tr('CATALOG', 'KATALOG'),
                  collection: 'STASH',
                  search: tr('SEARCH', 'SUCHE'),
                  trophies: tr('TROPHIES', 'TROPHÄEN'),
                  chill: tr('PLAY', 'ZOCKEN'),
                  quests: 'QUESTS',
                  legends: tr('LEGENDS', 'LEGENDEN'),
                }[view]}
              </span>
            </h1>
            {/* Explains the open area again any time (Marco, 2026-11-27). */}
            <GuideButton open={guide.open} onToggle={guide.toggle} className="brand-guide" withText />
            </div>
            {/* Top right: straight to the games you play yourself (Marco, 2026-11-25),
                and right under it to the prize counter (Marco, 2026-11-27). */}
            <div className="hud-corners">
              <PlayCorner active={view === 'chill'} onOpen={openPlayZone} />
              <CounterCorner active={view === 'quests'} tokens={state.tokens} onOpen={openCounter} />
              <VideoCorner
                song={videoSong}
                onOpen={() => {
                  chip.play('select');
                  playTvOn();
                  setVideosOpen(true);
                }}
              />
              {season && advent && (
                <button
                  className={`advent-corner${doorWaiting ? ' waiting' : ''}`}
                  onClick={() => {
                    chip.play('select');
                    setAdventOpen(true);
                  }}
                  aria-label={
                    doorWaiting
                      ? tr(`Advent calendar: door ${season.upTo} is waiting`, `Adventskalender: Türchen ${season.upTo} wartet`)
                      : tr('Advent calendar', 'Adventskalender')
                  }
                  data-nav
                >
                  <span className="advent-corner-icon" aria-hidden="true">
                    🎄
                  </span>
                  <span className="advent-corner-label">{doorWaiting ? tr(`DOOR ${season.upTo}`, `TÜR ${season.upTo}`) : tr('ADVENT', 'ADVENT')}</span>
                </button>
              )}
            </div>
            {cloud.status === 'signed_in' && cloud.user?.name && (
              <div>
                <span className="label">PLAYER</span> <span className="value">{cloud.user.name.split(' ')[0].toUpperCase()}</span>
              </div>
            )}
            {/* Spielmarken from the quests; a tap opens the quests and the prize counter. */}
            <button
              className="hud-tokens"
              onClick={() => switchView('quests')}
              aria-label={tr(
                `${state.tokens} Coins${cloud.status === 'signed_in' ? '' : ', only saved on this device'}, go to quests, Easter eggs and the prize counter`,
                `${state.tokens} Coins${cloud.status === 'signed_in' ? '' : ', nur auf diesem Gerät gespeichert'}, zu den Quests, Easter Eggs und zum Preis-Tresen`
              )}
              title={cloud.status === 'signed_in' ? tr('Coins: to the prize counter', 'Coins: zum Preis-Tresen') : tr('Coins: only saved on this device. Sign in with Google to keep them safe.', 'Coins: nur auf diesem Gerät gespeichert. Mit Google anmelden, um sie zu sichern.')}
              data-nav
            >
              {effectOn('santa', state) && (
                <span className="santa-star" aria-hidden="true">
                  ⭐
                </span>
              )}
              {effectOn('vip', state) && (
                <span className="vip-crown" aria-label="VIP">
                  👑
                </span>
              )}
              <span className="label">🪙 COINS</span>{' '}
              <span key={state.tokens} className="value bump">
                {state.tokens}
              </span>
              {cloud.status !== 'signed_in' && <span className="token-local">{tr('ONLY HERE', 'NUR HIER')}</span>}
            </button>
            <div className="hud-stats">
              {(state.streak?.count ?? 0) > 1 && (
                <span title={tr('Days in a row in the arcade', 'Tage in Folge in der Spielhalle')}>
                  <span className="label">🔥 {tr('STREAK', 'SERIE')}</span> <span className="value">{state.streak!.count}</span>
                </span>
              )}
              <span title={tr('Points for found games, stash and achievements', 'Punkte für entdeckte Games, Stash und Erfolge')}>
                <span className="label">SCORE</span> <span className="value">{pad(score)}</span>
              </span>
              <span>
                <span className="label">{tr('FOUND', 'ENTDECKT')}</span>{' '}
                <span className="value">
                  {state.discovered.filter((id) => GAMES.some((g) => g.id === id)).length}/{GAMES.length}
                </span>
              </span>
            </div>
          </header>

          {/* Only search and the coin slot up here; the sections live in the
              dock at the bottom, music, SFX and colors in the settings. */}
          <div className="toolbar top-bar">
            <form className="search" onSubmit={runSearch} role="search">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr('Which game, dude? e.g. Rayman, Golden Axe …', 'Welches Game, Digga? z. B. Rayman, Golden Axe …')}
                aria-label={tr('Search for a game', 'Spiel suchen')}
                data-nav
              />
              <button className="px-btn" type="submit" data-nav>
                GO!
              </button>
            </form>
            <CoinDrop
              onInsert={insertCoin}
              label={rolling ? `▶ ${rolling}` : tr('INSERT COIN · SURPRISE ME!', 'INSERT COIN · ÜBERRASCH MICH!')}
            />
            {results && view !== 'search' && (
              <button className="px-btn" onClick={() => switchView('search')} data-nav>
                {tr('◄ BACK TO SEARCH RESULTS', '◄ ZURÜCK ZU DEN SUCHERGEBNISSEN')}
              </button>
            )}
            {installPrompt && (
              <button className="px-btn" onClick={install} data-nav>
                {tr('⬇ GET THE APP', '⬇ ALS APP')}
              </button>
            )}
          </div>

          {/* The daily challenge lives under "Zocken" only (Marco, 2026-11-27: "Die
              Tageschallenge hat doch im Katalog nichts verloren"). */}

          {guide.open && <AreaGuide area={view} onClose={guide.close} />}

          {dayGame && view === 'catalog' && (
            <button className="day-game" onClick={openDayGame} data-nav>
              <span className="pixel-font">
                {tr(`TODAY ${new Date().getFullYear() - dayGame.year} YEARS AGO`, `HEUTE VOR ${new Date().getFullYear() - dayGame.year} JAHREN`)}
              </span>
              <span>
                {dayGame.wiki.replace(/ \((\d{4} )?video game\)$/i, '')} {tr('came out', 'kam raus')} ({dayGame.year}) ►
              </span>
            </button>
          )}

          {/* One gaming legend a day leads into the Legenden-Ecke (Marco, 2026-10-20). */}
          {view === 'catalog' && (
            <button
              className="day-game day-legend"
              onClick={() => {
                setLegendFocus(dayLegend.id);
                switchView('legends');
              }}
              data-nav
            >
              <span className="pixel-font">{tr('📜 LEGEND OF THE DAY · TRUE OR MYTH?', '📜 LEGENDE DES TAGES · WAHR ODER MYTHOS?')}</span>
              <span>{dayLegend.claim} ►</span>
            </button>
          )}

          {/* Old newspapers on the wall of the hall (Marco, 2026-12-28: "Auch den Bereich Gaming nicht vergessen"). */}
          {view === 'catalog' && (
            <div className="hall-pictures">
              {(['pong', 'gameboy', 'playstation'] as const).map((id) => (
                <div key={id} className="hall-picture">
                  <FramedPaper id={id} frame="chrom" w={330} h={230} edge={14} style={{ inset: 0 }} />
                  <PaperButton id={id} style={{ position: 'absolute', inset: 0, zIndex: 4 }} />
                </div>
              ))}
            </div>
          )}

          {view === 'legends' && (
            <LegendCorner
              focus={legendFocus}
              onGame={legendGame}
              onProgress={(n) => n >= 8 && unlock('legends')}
            />
          )}

          {/* "Selbst zocken": console games, quick games, random pick (Marco, 2026-11-25). */}
          {view === 'chill' && (
            <PlayZone
              recent={state.recentPlays ?? []}
              reducedMotion={reducedMotion}
              challenge={challengeCard}
              boss={bossCard}
              onPlay={play}
              onPickMini={pickMini}
              onHall={() => setHall({})}
            />
          )}

          {view === 'catalog' && (
            <>
            <div className="filters scroll-row" aria-label={tr('Decade and console', 'Jahrzehnt und Konsole')}>
              <button className="px-btn" aria-pressed={!decade && !platform} onClick={() => { setDecade(null); setYear(null); setPlatform(null); chip.play('blip'); }} data-nav>
                {tr('ALL', 'ALLE')}
              </button>
              {DECADES.map((d) => (
                <button
                  key={d.id}
                  className="px-btn"
                  aria-pressed={decade === d.id}
                  onClick={() => { setDecade(decade === d.id ? null : d.id); setYear(null); chip.play('blip'); }}
                  data-nav
                >
                  {d.label.toUpperCase()}
                </button>
              ))}
              <button
                className="px-btn console-button"
                aria-pressed={platform !== null}
                aria-haspopup="dialog"
                onClick={() => { setPickerOpen(true); chip.play('select'); }}
                data-nav
              >
                {platform
                  ? `${KIND_ICON[platformInfo(platform)?.kind ?? 'console']} ${platformLabel(platform).toUpperCase()} ▾`
                  : tr('🎮 WHICH SYSTEM? ▾', '🎮 WELCHE KISTE? ▾')}
              </button>
              {platform && (
                <button
                  className="px-btn"
                  onClick={() => { setPlatform(null); chip.play('back'); }}
                  aria-label={tr('Remove console filter', 'Konsolen-Filter entfernen')}
                  data-nav
                >
                  ✕
                </button>
              )}
            </div>
            {decadeYears.length > 0 && (
              <div className="filters years scroll-row" aria-label={tr('Year', 'Jahr')}>
                <button className="px-btn" aria-pressed={!year} onClick={() => { setYear(null); chip.play('blip'); }} data-nav>
                  {tr('WHOLE DECADE', 'GANZES JAHRZEHNT')}
                </button>
                {decadeYears.map((y) => (
                  <button
                    key={y}
                    className="px-btn"
                    aria-pressed={year === y}
                    onClick={() => { setYear(year === y ? null : y); chip.play('blip'); }}
                    data-nav
                  >
                    {y}
                  </button>
                ))}
              </div>
            )}
            </>
          )}

          {view === 'collection' && (
            <>
              <div className="filters scroll-row" aria-label={tr('Shelf', 'Regal')}>
                <button className="px-btn" aria-pressed={shelf === 'stash'} onClick={() => { setShelf('stash'); chip.play('blip'); }} data-nav>
                  {tr('★ MY STASH', '★ MEIN STASH')} ({collection.length})
                </button>
                <button className="px-btn" aria-pressed={shelf === 'hadback'} onClick={() => { setShelf('hadback'); chip.play('blip'); }} data-nav>
                  {tr('♥ HAD IT BACK THEN', '♥ HATTE ICH DAMALS')} ({hadBackGames.length + state.hadSystems.length})
                </button>
              </div>
              {shelf === 'hadback' && (
                <div className="panel had-systems">
                  <h3 className="pixel-font">{tr('MY SYSTEMS BACK THEN', 'MEINE KISTEN DAMALS')}</h3>
                  <p className="dim" style={{ margin: '0 0 8px' }}>
                    {tr('Tap the consoles and computers you really had as a kid.', 'Tipp die Konsolen und Computer an, die du als Kind wirklich hattest.')}
                  </p>
                  <div className="filters">
                    {PLATFORMS.map((p) => (
                      <button
                        key={p.id}
                        className="px-btn"
                        aria-pressed={state.hadSystems.includes(p.id)}
                        onClick={() => {
                          const on = state.hadSystems.includes(p.id);
                          chip.play(on ? 'back' : 'coin');
                          set('hadSystems', on ? state.hadSystems.filter((x) => x !== p.id) : [...state.hadSystems, p.id]);
                        }}
                        data-nav
                      >
                        {KIND_ICON[p.kind]} {platformLabel(p.id)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {view === 'chill' || view === 'legends' ? null : view === 'quests' ? (
            <QuestBoard
              state={state}
              signedIn={cloud.status === 'signed_in'}
              onPlay={(id) => {
                chip.play('select');
                countOpened('gaming', 'minigame', MINI_GAMES.find((m) => m.id === id)?.statKey ?? id);
                setMiniGame(id);
              }}
              onOpenSettings={() => {
                chip.play('select');
                setSettingsOpen(true);
              }}
              onBuy={(id) => {
                if (!buy(id)) return chip.play('error');
                const prize = PRIZES.find((p) => p.id === id)!;
                chip.play('powerup');
                if (prize.kind === 'effect') {
                  if (id === 'party') set('partyLogo', true);
                  else set('effects', [...(state.effects ?? []).filter((e) => e !== id), id]);
                  showToast(tr(`UNLOCKED: ${prize.label}`, `FREIGESCHALTET: ${prize.label}`), tr('Active right now. You can switch it off and back on at the prize counter anytime.', 'Läuft ab sofort. Am Preis-Tresen kannst du es jederzeit aus- und wieder anschalten.'), '🪙');
                  return;
                }
                set(prize.kind, id as never);
                showToast(tr(`UNLOCKED: ${prize.label}`, `FREIGESCHALTET: ${prize.label}`), tr('Active right now. You can switch back in the settings anytime.', 'Läuft ab sofort. In den Einstellungen kannst du jederzeit zurückwechseln.'), '🪙');
              }}
              onUse={(id) => {
                const prize = ALL_PRIZES.find((p) => p.id === id)!;
                chip.play('select');
                if (prize.kind === 'effect') {
                  if (id === 'party') set('partyLogo', !state.partyLogo);
                  else set('effects', effectOn(id, state) ? (state.effects ?? []).filter((e) => e !== id) : [...(state.effects ?? []), id]);
                } else set(prize.kind, id as never);
              }}
            />
          ) : view === 'trophies' ? (
            <div className="links" style={{ marginTop: 16 }}>
              {ACHIEVEMENTS.map((a) => {
                const got = state.achievements.includes(a.id);
                return (
                  <div key={a.id} className="panel" style={{ opacity: got ? 1 : 0.45 }}>
                    <h3 className="pixel-font">
                      {got ? '🏆' : '🔒'} {got || a.id !== 'konami' ? a.title : '???'}
                    </h3>
                    {got || a.id !== 'konami' ? a.text : tr('Top secret. If you were cool back then, you know …', 'Top secret. Wer damals cool war, kennt’s …')}
                  </div>
                );
              })}
            </div>
          ) : searching || (archiveActive && archive.loading && !shown.length) ? (
            <p className="loading pixel-font" style={{ fontSize: 11 }} role="status">
              {searching ? tr('DIGGING THROUGH THE BARGAIN BIN … HANG ON, BRO', 'WÜHLE IN DER GRABBELKISTE … SEKUNDE, BRO') : tr('LOADING … PLEASE DO NOT TURN OFF', 'LOADING … BITTE NICHT AUSSCHALTEN')} <span className="blink">▮</span>
            </p>
          ) : shown.length ? (
            <>
              {archiveActive && (
                <p className="dim archive-count">
                  {catalog.length > 0 &&
                    tr(
                      `${catalog.length} ${catalog.length === 1 ? 'hand-picked gem' : 'hand-picked gems'}, plus `,
                      `${catalog.length} ${catalog.length === 1 ? 'handverlesene Perle' : 'handverlesene Perlen'}, dazu `
                    )}
                  {archive.total > 0
                    ? tr(`${archive.total.toLocaleString(LOCALE)} games from the Wikipedia archive. Awesome!`, `${archive.total.toLocaleString(LOCALE)} Games aus dem Wikipedia-Archiv. Fett!`)
                    : archive.loading
                      ? tr('the archive is loading …', 'das Archiv wird geladen …')
                      : tr('the archive is offline right now. Nothing doing.', 'das Archiv ist gerade offline. Tote Hose.')}
                </p>
              )}
              {view === 'search' && searchMore.term && (
                <p className="dim archive-count">
                  {searchMore.label}
                </p>
              )}
              <div className="grid" style={{ marginTop: 12 }}>
                {shown.map((g) => (
                  <Cartridge
                    key={g.id}
                    game={g}
                    fav={state.favorites.includes(g.id)}
                    done={state.completed.includes(g.id)}
                    onOpen={() => open(g)}
                  />
                ))}
              </div>
              {view === 'search' && searchMore.term && (searchMore.next !== null || !searchMore.related) && (
                <div style={{ textAlign: 'center', marginTop: 24 }}>
                  <button className="px-btn big" onClick={loadMoreResults} disabled={searchMore.loading} data-nav>
                    {searchMore.loading
                      ? tr('LOADING …', 'LADE …')
                      : searchMore.next !== null
                        ? tr('▼ MORE OF THAT, PLEASE', '▼ MEHR DAVON, BITTE')
                        : tr('▼ SHOW RELATED GAMES', '▼ ÄHNLICHE GAMES ZEIGEN')}
                  </button>
                </div>
              )}
              {archiveActive && archive.key === archiveKey && (archive.next !== null || archive.loading) && (
                <div style={{ textAlign: 'center', marginTop: 24 }}>
                  <button className="px-btn big" onClick={loadMore} disabled={archive.loading} data-nav>
                    {archive.loading ? tr('LOADING …', 'LADE …') : tr('▼ GIMME MORE', '▼ GIB MIR MEHR')}
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="empty pixel-font" style={{ fontSize: 11 }}>
              {view === 'collection' && shelf === 'hadback'
                ? tr('NO GAMES ON THIS SHELF YET. OPEN A GAME AND TAP ♥ HAD IT.', 'NOCH KEINE GAMES IM REGAL. ÖFFNE EIN GAME UND TIPP AUF ♥ HATTE ICH.')
                : view === 'collection'
                ? tr('NOTHING HERE YET. ★ COLLECT THE GAMES THAT SHAPED YOU.', 'TOTE HOSE HIER. ★ SAMMLE GAMES, DIE DICH GEPRÄGT HABEN.')
                : view === 'search'
                  ? tr('NOTHING FOUND. EPIC FAIL. TRY ANOTHER NAME.', 'NIX GEFUNDEN. EPIC FAIL. PROBIER NEN ANDEREN NAMEN.')
                  : tr('NOTHING HERE. NEW FILTER, NEW LUCK.', 'HIER IST NIX. ANDERER FILTER, NEUES GLÜCK.')}
            </p>
          )}

          <footer className="dim" style={{ marginTop: 48, fontSize: 18 }}>
            {tr(
              'Content live from Wikipedia (CC BY-SA). Game titles and images belong to their respective owners. RetroMind only links to legal ways of playing old games today.',
              'Inhalte live aus Wikipedia (CC BY-SA). Spieletitel und Bilder gehören ihren Rechteinhabern. RetroMind verlinkt nur auf legale Wege, alte Games heute zu zocken.'
            )}{' '}
            <a
              href={withGoogleParam(withMuteParam('https://retromind.vercel.app/'))}
              // At click time, so the data handed over (lib/sync.ts) is the latest.
              onClick={(e) => (e.currentTarget.href = withGoogleParam(withMuteParam('https://retromind.vercel.app/')))}
            >
              {tr('Back to RetroMind', 'Zurück zu RetroMind')}
            </a>
            {' · '}
            <a href={PRIVACY_URL}>{tr('Privacy', 'Datenschutz')}</a>
            {' · '}
            <a href={IMPRINT_URL}>{tr('Legal notice', 'Impressum')}</a>
          </footer>
        </main>
        </>
      )}

      {/* The fun-fact ticker, pinned just above the dock (Marco, 2026-10-18). */}
      {screen === 'hub' && <HallTicker onOpen={open} onSound={() => chip.play('blip')} />}

      {/* What's playing, between "Nach oben" and the "?" help (Marco, 2026-10-18). */}
      {screen === 'hub' && state.music && spotify.active && (
        <div className="gm-bottom-music" role="group" aria-label={tr('Music', 'Musik')}>
          <button className="px-btn" onClick={() => { chip.play('blip'); spotify.playPrevious(); }} disabled={!spotify.canSkip} aria-label={tr('Previous song', 'Vorheriger Song')}>
            ◄◄
          </button>
          <button className="px-btn" onClick={() => { chip.play('blip'); spotify.togglePlay(); }} aria-label={spotify.playing ? 'Pause' : tr('Play', 'Abspielen')}>
            {spotify.playing ? '❚❚' : '►'}
          </button>
          <button className="px-btn" onClick={() => { chip.play('blip'); spotify.playNext(); }} disabled={!spotify.canSkip} aria-label={tr('Next song', 'Nächster Song')}>
            ►►
          </button>
          {/* Big enough to read on a phone: its own line there, scrolls when
              too long (Marco, 2026-10-20). */}
          <button
            className="gm-bottom-music-song"
            onClick={() => { chip.play('blip'); openMusicDock(); }}
            aria-label={`${spotify.songTitle ?? hallMusicName}. ${tr('Open music controls', 'Musiksteuerung öffnen')}`}
          >
            <FitMarquee text={spotify.songTitle ?? hallMusicName} maxSize={22} minSize={18} />
          </button>
          {!spotify.fallback && (
            <FavoriteHeart
              className="px-btn"
              title={spotify.songTitle}
              uri={spotify.songUri}
              image={null}
              where={hallMusicName}
            />
          )}
        </div>
      )}

      {/* Questions about the app: the AI help at the very bottom right. */}
      {screen === 'hub' && (
        <HelpBot
          app="gaming"
          open={helpOpen}
          hidden={guruOpen || chatOpen}
          onOpenChange={(o) => {
            setHelpOpen(o);
            if (o) {
              setGuruOpen(false);
              setChatOpen(false);
            }
          }}
          onSound={() => chip.play('blip')}
        />
      )}
      {/* Writing with the other guests (Marco, 2026-10-19). */}
      {screen === 'hub' && (
        <GuestChat
          app="gaming"
          open={chatOpen}
          openWith={chatWith}
          suggestedName={getInitials()}
          onClose={() => setChatOpen(false)}
          onSound={() => chip.play('blip')}
        />
      )}

      {/* Every control behind one handle at the right edge (Marco, 2026-10-18). */}
      {/* Stays while the panel is open, docked to its edge, and closes it
          with one tap (Marco, 2026-12-08). */}
      {screen === 'hub' && !helpOpen && !chatOpen && (
        <GamingHandle
          open={settingsOpen}
          dot={(cloud.status === 'signed_in' && cloud.sync === 'error') || chatUnread}
          onOpen={() => {
            chip.play('select');
            setSettingsOpen(true);
          }}
          onClose={() => {
            chip.play('select');
            setSettingsOpen(false);
          }}
        />
      )}
      {settingsOpen && (
        <Settings
          cloud={cloud}
          spotifyAuth={spotifyAuth}
          state={state}
          set={setFromSettings}
          onClose={() => setSettingsOpen(false)}
          controls={
            screen === 'hub' ? (
              <GamingControls<View>
                sections={[
                  { id: 'catalog', label: tr('CATALOG', 'KATALOG') },
                  { id: 'systems', label: tr('SYSTEMS', 'KISTEN') },
                  { id: 'collection', label: 'STASH' },
                  { id: 'trophies', label: tr('TROPHIES', 'TROPHÄEN') },
                  { id: 'chill', label: tr('PLAY', 'ZOCKEN') },
                  { id: 'quests', label: 'QUESTS' },
                  { id: 'legends', label: tr('LEGENDS', 'LEGENDEN') },
                ]}
                current={view}
                onSection={(id) => {
                  setSettingsOpen(false);
                  if (id === 'systems') {
                    if (view !== 'catalog') switchView('catalog');
                    setPickerOpen(true);
                    chip.play('select');
                  } else {
                    switchView(id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                music={
                  state.music && spotify.active ? (
                    <>
                      <div className="gm-controls-music">
                        <button className="px-btn" onClick={() => { chip.play('blip'); spotify.playPrevious(); }} disabled={!spotify.canSkip} aria-label={tr('Previous song', 'Vorheriger Song')} data-nav>
                          ◄◄
                        </button>
                        <button className="px-btn" onClick={() => { chip.play('blip'); spotify.togglePlay(); }} aria-label={spotify.playing ? 'Pause' : tr('Play', 'Abspielen')} data-nav>
                          {spotify.playing ? '❚❚' : '►'}
                        </button>
                        <button className="px-btn" onClick={() => { chip.play('blip'); spotify.playNext(); }} disabled={!spotify.canSkip} aria-label={tr('Next song', 'Nächster Song')} data-nav>
                          ►►
                        </button>
                        <span className="gm-controls-song">{spotify.songTitle ?? hallMusicName}</span>
                        {/* A great song? Save it, a comment optional (Marco, 2026-10-19). */}
                        {!spotify.fallback && (
                          <FavoriteHeart
                            className="px-btn"
                            title={spotify.songTitle}
                            uri={spotify.songUri}
                            image={null}
                            where={hallMusicName}
                          />
                        )}
                      </div>
                      <button
                        className="px-btn"
                        onClick={() => {
                          setSettingsOpen(false);
                          openMusicDock();
                        }}
                        data-nav
                      >
                        {tr('♫ MORE MUSIC: VOLUME, SEARCH, FAVORITES', '♫ MEHR MUSIK: LAUTSTÄRKE, SUCHE, LIEBLINGSSONGS')}
                      </button>
                    </>
                  ) : undefined
                }
                muted={muted}
                onToggleMute={toggleMute}
                guruOpen={guruOpen}
                onGuru={() => {
                  chip.play(guruOpen ? 'back' : 'select');
                  setSettingsOpen(false);
                  setGuruOpen(!guruOpen);
                  setHelpOpen(false);
                }}
                onFeedback={() => {
                  chip.play('select');
                  setSettingsOpen(false);
                  setFeedbackOpen(true);
                }}
                onManual={() => {
                  setSettingsOpen(false);
                  posters.openGallery();
                }}
                onChat={() => {
                  chip.play('select');
                  setSettingsOpen(false);
                  setHelpOpen(false);
                  setGuruOpen(false);
                  setChatWith(null);
                  setChatOpen(true);
                }}
                chatNews={chatUnread}
                onLeave={() => {
                  setSettingsOpen(false);
                  leaveClub();
                }}
              />
            ) : undefined
          }
        />
      )}
      {feedbackOpen && <Feedback onClose={() => setFeedbackOpen(false)} />}

      {screen === 'hub' && (
        <>
          <button
            className={`px-btn to-top${scrolledDown ? ' shown' : ''}`}
            onClick={() => {
              chip.play('blip');
              scrollToTop();
            }}
            aria-label={tr('Back to top', 'Nach oben')}
            title={tr('Back to top', 'Nach oben')}
            aria-hidden={!scrolledDown}
            tabIndex={scrolledDown ? 0 : -1}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M8 1l7 7h-4v7H5V8H1z" />
            </svg>
          </button>
          {/* Music controls behind a small metal button, bottom centre
              between "Nach oben" and the Guru (Marco, 2026-10-06). */}
          {state.music && spotify.active && (
            <MusicDock
              hideKnob
              icon="bolt"
              ownMusic
              title={spotify.songTitle}
              songUri={spotify.songUri}
              source={hallMusicName}
              playing={spotify.playing}
              ready={spotify.ready || spotify.fallback}
              canSkip={spotify.canSkip}
              onPrev={() => {
                chip.play('blip');
                spotify.playPrevious();
              }}
              onToggle={() => {
                chip.play('blip');
                spotify.togglePlay();
              }}
              onNext={() => {
                chip.play('blip');
                spotify.playNext();
              }}
              muted={muted}
              onToggleMute={toggleMute}
              onOpenChange={(open) => chip.play(open ? 'select' : 'back')}
              extras={{
                status: spotify.status,
                signedIn: spotifyApi,
                onSignIn:
                  spotifyAuth.status === 'not_configured'
                    ? undefined
                    : () => {
                        setConsent('spotify', true);
                        spotifyAuth.signIn();
                      },
                onSeek: spotify.seek,
                onVolume: spotify.setVolume,
                onPick: (hit) => {
                  chip.play('coin');
                  spotify.playUri(hit);
                },
                special: spotify.special,
                themeName: spotify.christmas ? 'Metal Christmas' : tr("'80s Metal", '80er Metal'),
                onBackToTheme: () => {
                  chip.play('blip');
                  spotify.backToTheme();
                },
                themeHint: tr('Open a game and its soundtrack plays, if Spotify has one.', 'Öffnest du ein Spiel, läuft sein Soundtrack, wenn Spotify einen hat.'),
              }}
            />
          )}
          {guruOpen && (
            <GuruChat
              onClose={() => setGuruOpen(false)}
              onAsk={(text) => {
                track('guru');
                if (asksMeaningOfLife(text)) findEgg('guru42');
              }}
            />
          )}
        </>
      )}

      {pickerOpen && (
        <ConsolePicker
          current={platform}
          extras={platforms.filter((p) => !platformInfo(p))}
          onPick={(p) => {
            if (p && p !== platform) track('console');
            setPlatform(p);
            setPickerOpen(false);
            chip.play(p ? 'coin' : 'blip');
          }}
          onClose={() => {
            setPickerOpen(false);
            chip.play('back');
          }}
        />
      )}

      {miniGame && (
        <MiniGameDialog
          id={miniGame}
          onWin={() => {
            unlock('chill');
            track('minigame');
          }}
          onEarn={earn}
          onClose={() => {
            chip.play('back');
            setMiniGame(null);
          }}
        />
      )}

      {videosOpen && (
        <HallVideos
          song={videoSong}
          onClose={() => {
            chip.play('back');
            setVideosOpen(false);
          }}
        />
      )}

      {adventOpen && season && advent && (
        <AdventCalendar
          log={advent}
          shared={sharedOpen}
          startDoor={adventDoorLink || null}
          upTo={season.upTo}
          stats={{
            initials: getInitials(),
            discovered: state.discovered.length,
            trophies: state.achievements.length,
            bestStreak: state.streak?.best ?? 0,
            bosses: state.boss?.wins ?? 0,
            doors: advent.opened.length,
          }}
          jokers={state.bossJokers ?? 0}
          onOpen={(door) => {
            const gift = openDoor(door);
            // New music and designs start playing and showing right away.
            if (gift?.kind === 'prize') {
              const p = ADVENT_PRIZES.find((x) => x.id === gift.prize);
              if (p?.kind === 'track') set('track', p.id as never);
              if (p?.kind === 'palette') set('palette', p.id as never);
            }
            return gift;
          }}
          onReward={(door, coins) => {
            const paid = adventReward(door, coins);
            if (paid) chip.play('coin');
            return paid;
          }}
          onGoHunt={(door) => {
            const gift = ADVENT_GIFTS[door - 1];
            if (gift.kind !== 'hunt') return;
            setAdventOpen(false);
            setView(gift.view);
            showToast(tr('THE HUNT IS ON!', 'DIE SUCHE BEGINNT!'), tr('The present is hiding somewhere in this area. Scroll and look closely!', 'Das Geschenk versteckt sich irgendwo in diesem Bereich. Scroll und schau genau hin!'), '🔍');
          }}
          onClose={() => {
            chip.play('back');
            setAdventOpen(false);
          }}
        />
      )}

      {bossOpen && (
        <BossFight
          log={bossLog}
          tokens={state.tokens}
          reducedMotion={reducedMotion}
          onRound={bossRound}
          onContinue={bossContinue}
          jokers={state.bossJokers ?? 0}
          hat={effectOn('bosshat', state)}
          onFirst={bossFirst}
          onEntered={bossEntered}
          onClose={() => {
            chip.play('back');
            setBossOpen(false);
          }}
        />
      )}

      {hall && (
        <HallOfFame
          start={hall.start}
          onPlay={(g) => {
            setHall(null);
            setMiniGame(g);
          }}
          onClose={() => {
            chip.play('back');
            setHall(null);
          }}
        />
      )}

      {rival && !miniGame && !hall && !toast && (
        <div className="rival-alert" role="alert">
          <p className="pixel-font rival-title blink">{tr('⚔️ YOU’VE BEEN BEATEN!', '⚔️ ÜBERHOLT!')}</p>
          <p>
            {tr(
              `${rival.name} passed you at ${MINI_GAMES.find((m) => m.id === rival.game)?.title ?? rival.game} with ${formatScore(rival.game, rival.score)}.`,
              `${rival.name} hat dich bei ${MINI_GAMES.find((m) => m.id === rival.game)?.title ?? rival.game} überholt, mit ${formatScore(rival.game, rival.score)}.`
            )}
          </p>
          <div className="settings-row">
            <button
              className="px-btn big"
              onClick={() => {
                chip.play('select');
                setRival(null);
                setMiniGame(rival.game);
              }}
              data-nav
            >
              {tr('REMATCH!', 'REVANCHE!')}
            </button>
            <button
              className="px-btn"
              onClick={() => {
                chip.play('back');
                setRival(null);
                setHall({ start: rival.game });
              }}
              data-nav
            >
              🏆 {tr('TABLE', 'TAFEL')}
            </button>
          </div>
          <button className="toast-close" onClick={() => setRival(null)} aria-label={tr('Close', 'Schließen')} title={tr('Close', 'Schließen')}>
            ×
          </button>
        </div>
      )}

      {inserting && <CartInsert game={inserting} onDone={insertDone} />}

      {attract && (
        <AttractMode
          onExit={() => setAttract(false)}
          onOpen={(game) => {
            setAttract(false);
            open(game);
          }}
        />
      )}

      {selected && (
        <GameDetail
          key={selected.id}
          game={selected}
          slideFrom={slideFrom}
          onPrev={neighbor(-1) ? () => browse(-1) : undefined}
          onNext={neighbor(1) ? () => browse(1) : undefined}
          isFavorite={state.favorites.includes(selected.id)}
          isCompleted={state.completed.includes(selected.id)}
          isHadBack={state.hadBack.includes(selected.id)}
          onToggleHadBack={() => {
            chip.play(state.hadBack.includes(selected.id) ? 'back' : 'coin');
            toggleIn('hadBack', selected);
          }}
          onToggleFavorite={() => {
            chip.play(state.favorites.includes(selected.id) ? 'back' : 'coin');
            toggleIn('favorites', selected);
          }}
          onToggleCompleted={() => {
            chip.play(state.completed.includes(selected.id) ? 'back' : 'powerup');
            toggleIn('completed', selected);
          }}
          onClose={closeDetail}
          aiAvailable={aiAvailable}
          onVideoChange={setVideoPlaying}
          onPlay={play}
        />
      )}

      {emu && (
        <EmulatorDialog
          key={'rom' in emu ? emu.rom : emu.file.name}
          launch={emu}
          onRunning={setEmuRunning}
          onClose={() => {
            chip.play('back');
            setEmu(null);
          }}
        />
      )}

      {toast && (
        <div className={`toast${toast.xbox ? ' xbox' : ''}`} role="status">
          <span style={{ fontSize: 28 }} aria-hidden="true">
            {toast.icon ?? '🏆'}
          </span>
          <div>
            <div className="pixel-font">{toast.title}</div>
            <div>{toast.text}</div>
          </div>
          <button className="toast-close" onClick={() => setToast(null)} aria-label={tr('Close', 'Schließen')} title={tr('Close', 'Schließen')}>
            ×
          </button>
        </div>
      )}

      {screen === 'hub' && !emu && !posters.busy && state.music && state.musicSource === 'spotify' && <SpotifyAsk />}
      {screen === 'hub' && posters.gallery && !posters.open && <PosterGallery onPick={posters.show} onClose={posters.closeGallery} />}
      {screen === 'hub' && posters.open && (
        <PosterView
          id={posters.open}
          onClose={() => {
            chip.play('back');
            posters.close();
            posters.closeGallery();
          }}
          onGallery={posters.gallery ? () => posters.close() : undefined}
          onDetails={
            posters.open !== 'overview' && posters.open !== 'boss' && posters.open !== 'hof'
              ? () => {
                  const area = posters.open as View;
                  posters.close();
                  posters.closeGallery();
                  if (view !== area) setView(area);
                  guide.show(area);
                }
              : undefined
          }
        />
      )}

      {fromDoor && <div className="white-in" aria-hidden="true" onAnimationEnd={() => setFromDoor(false)} />}
      <div className="crt-glass" aria-hidden="true" />
    </div>
  );
};
