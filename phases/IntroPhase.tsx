import React, { useState } from 'react';
import { AppPhase, CapturedMemory, GalleryItem, UserProfile } from '../types';
import { DECADES_DB } from '../constants';
import { useAlbum, useWarmChrome } from '../lib/theme';
import { viaProxy } from '../lib/privacy';
import { JourneyStages } from '../components/JourneyStages';
import { tr } from '../lib/i18n';
import { EraSpotlight } from '../components/EraSpotlight';
import { BookProgress } from '../components/BookProgress';
import { LivingRoom, type TravelProps } from '../components/LivingRoom';
import { TimetravelTeaser } from '../components/TimetravelTeaser';
import { WelcomeBackLetter } from '../components/WelcomeBackLetter';
import { YouthToday } from '../components/YouthToday';
import { FamilyBook } from '../components/FamilyBook';
import { StayInTouch } from '../components/StayInTouch';
import { TravelDatePicker } from '../components/TravelDatePicker';
import { ChildhoodMusicSwitch } from '../components/ChildhoodMusicSwitch';
import { dailyMemoryId } from '../lib/dailyQuestion';
import { lazyLoad } from '../lib/lazyLoad';
import { DataNotes } from '../components/DataNotes';
import { TodayBoard, openTodayCard, useTodayDone, TODAY_EVENT, type TodayId } from '../components/TodayBoard';
import { LiveNews } from '../components/LiveNews';
import { StubeTv } from '../components/StubeTv';
import { GameYouth, GameYouthTeaser } from '../components/GameYouth';
import { StubeHub, StubeAction, openStubeArea, closeStubeArea, type StubeArea, type StubePanel } from '../components/StubeHub';
import { openGaming } from '../lib/gamingLink';
import { gas } from '../lib/speedo';
import type { JumpProps } from '../components/YearPicker';
import { openTimetravel, timetravelLinkProps, timetravelOpened, type TimetravelArea } from '../lib/timetravelLink';
import type { Sparte } from './ExplorationPhase';
import { TopicTeaser } from '../components/TopicTeaser';
import { openMusicDock } from '../components/MusicDock';
import { FavoriteSongsList } from '../components/FavoriteSongs';

// The life interview's card (components/Interview.tsx), a download of its own.
const InterviewCard = lazyLoad(() => import('../components/Interview').then((m) => m.InterviewCard));
const AlbumNextStep = lazyLoad(() => import('../components/Interview').then((m) => m.NextStep));

export const IntroPhase: React.FC<{
  resumeTarget: AppPhase | null;
  memoriesCount: number;
  onStart: () => void;
  onResume: () => void;
  onReset: () => void;
  focusDecade: string;
  onSelectGalleryItem: (item: GalleryItem) => void;
  diaryWritten: boolean;
  onOpenStage: (phase: AppPhase) => void;
  /** Straight into one section of Explore (from a thing in the Stube). */
  onOpenSparte: (s: Sparte) => void;
  userName: string;
  birthYear: number | null;
  memories: CapturedMemory[];
  onSaveMemory: (memory: CapturedMemory) => void;
  /** The settable destination date above the Stube (components/TravelDatePicker). */
  travel: TravelProps;
  /** "Wie war's damals?": travel to the year of a building block, open the life line. */
  onTravelYear: (year: number) => void;
  onOpenLifeLine: () => void;
  /** Shows the card into RetroMind Timetravel (not in the photo album look, which has its own tab). */
  showTimetravel?: boolean;
  /** The life interview: continue it, or its overview of the chapters. */
  onOpenInterview: (where?: 'next' | 'overview') => void;
  /** Opens today's Advent door (the "Als Nächstes" box in December). */
  onAdvent?: () => void;
  /** The profile, for where the interview stands. */
  profile: UserProfile;
  /** Photo album look: the year card ("Willkommen im Jahr …" with its video), opened from "Dein Jahr". */
  yearCard?: React.ReactNode;
  travelYear?: number;
  /** The chat with the other guests (the phone in the Stube). */
  onGuestChat?: () => void;
  chatUnread?: boolean;
  musicPlaying?: boolean;
  /** The song that plays with its controls, for the areas of the Stube. */
  musicBar?: React.ReactNode;
  /** The time jump of the speedometer in the Stube (lib/speedo.ts). */
  jump?: JumpProps;
}> = (props) => {
  const warm = useWarmChrome();
  const album = useAlbum();
  return album ? <WarmIntro {...props} album /> : warm ? <WarmIntro {...props} /> : <ClassicIntro {...props} />;
};

type IntroProps = React.ComponentProps<typeof IntroPhase>;

// Something new every day under the Stube (tester feedback, 2026-10-18): a
// letter for whoever comes back, the question of the day, what happened
// today in your youth, the family book and a way to keep RetroMind close.
const DailyCorner: React.FC<IntroProps & { warm: boolean }> = ({ warm, userName, focusDecade, memories, onSaveMemory, birthYear, onOpenLifeLine, onOpenInterview, profile }) => (
  <>
    <WelcomeBackLetter warm={warm} userName={userName} dailyAnswered={memories.some((m) => m.id === dailyMemoryId())} />
    {/* Where the life interview stands, and "continue" (Marco, 2026-12-02). */}
    <React.Suspense fallback={null}>
      <InterviewCard warm={warm} profile={profile} memories={memories} onOpen={() => onOpenInterview('next')} onOverview={() => onOpenInterview('overview')} onOpenLine={onOpenLifeLine} />
    </React.Suspense>
    <div className="w-full max-w-2xl mb-6 text-left">
      <TodayBoard warm={warm} focusDecade={focusDecade} memories={memories} onSave={onSaveMemory} birthYear={birthYear} />
    </div>
  </>
);

// The card on the side table in the Stube scrolls down to the interview's card.
const toLifeCorner = () => document.getElementById('rm-life-corner')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const KeepClose: React.FC<{ warm: boolean }> = ({ warm }) => (
  <section
    aria-labelledby="rm-keep-close"
    className={warm ? 'rounded-2xl bg-retro-cream p-5 md:p-6' : 'retro-card w-full max-w-2xl mx-auto mb-6 p-6 bg-white'}
  >
    <h2 id="rm-keep-close" className={`${warm ? 'text-xl' : 'text-2xl'} mb-3 text-left`}>
      📲 {tr('Keep RetroMind close', 'RetroMind immer zur Hand')}
    </h2>
    <StayInTouch warm={warm} />
  </section>
);

const ClassicIntro: React.FC<IntroProps> = (props) => {
  const {
    resumeTarget, memoriesCount,
    onStart, onResume, onReset, diaryWritten, onOpenStage, focusDecade, onSelectGalleryItem, userName, birthYear
  } = props;
  return (
  <div className="flex flex-col items-center py-6 md:py-10 text-center animate-fadeIn">
    {/* The living room comes first in every design (components/LivingRoom.tsx). */}
    <LivingRoom
      warm={false}
      userName={userName}
      resuming={!!resumeTarget}
      onStart={onStart}
      onResume={onResume}
      onOpenStage={onOpenStage}
      travel={props.travel}
      onQuestion={toLifeCorner}
    />
    <DailyCorner {...props} warm={false} />
    <div className="retro-card w-full p-5 sm:p-8 md:p-12 max-w-2xl bg-retro-cream mb-6 break-words">
      <h2 className="text-3xl mb-6">{tr('Welcome, time traveler', 'Willkommen, Zeitreisende:r')}</h2>

      {!resumeTarget && (
        <button
          onClick={onStart}
          className="retro-button bg-retro-amber text-white px-6 sm:px-12 py-5 text-2xl font-bold hover:bg-retro-amber-dark w-full md:w-auto mb-8"
        >
          {tr('Start the time travel', 'Zeitreise starten')}
        </button>
      )}

      {!resumeTarget && (
        <EraSpotlight warm={false} userName={userName} focusDecade={focusDecade} onSelectGalleryItem={onSelectGalleryItem} />
      )}

      {resumeTarget && (
        <div className="mb-8 border-2 border-retro-amber bg-retro-highlight p-4">
          <p className="font-bold mb-3">
            {tr(
              `You have a journey in progress (${memoriesCount} memor${memoriesCount === 1 ? 'y' : 'ies'}).`,
              `Du hast eine begonnene Reise (${memoriesCount} Erinnerung${memoriesCount === 1 ? '' : 'en'}).`
            )}
          </p>
          <BookProgress warm={false} memoriesCount={memoriesCount} diaryWritten={diaryWritten} className="mb-4" />
          <div className="flex flex-wrap gap-3 justify-center">
            <button onClick={onResume} className="retro-button bg-retro-ink text-white px-6 py-3 font-bold">
              {tr('Continue', 'Weitermachen')}
            </button>
            <button onClick={onReset} className="px-6 py-3 border-2 border-retro-ink font-bold bg-white">
              {tr('Start over', 'Neu beginnen')}
            </button>
          </div>
        </div>
      )}

      {resumeTarget && (
        <JourneyStages
          warm={false}
          lastStage={resumeTarget}
          memoriesCount={memoriesCount}
          diaryWritten={diaryWritten}
          onOpen={onOpenStage}
        />
      )}

      <p className="text-lg mb-8 leading-relaxed">
        {tr(
          'Open the treasure chest of your childhood. RetroMind takes you back decade by decade, asks you personal questions and gathers your answers into a memory book.',
          'Öffne die Truhe deiner Kindheit. RetroMind führt dich Jahrzehnt für Jahrzehnt zurück, stellt dir persönliche Fragen und sammelt deine Antworten zu einem Erinnerungs-Buch.'
        )}
      </p>

      <IntroExtras />
    </div>
    <YouthToday warm={false} birthYear={birthYear} focusDecade={focusDecade} />
    <FamilyBook warm={false} userName={userName} />
    <KeepClose warm={false} />
  </div>
  );
};

// The data notes (components/DataNotes.tsx), also in the side panel.
const IntroExtras = DataNotes;

// "Retro Warm" start page, after the Google Stitch mock-up: welcome card with
// what the journey offers, a decade overview and a strip of archive finds.
const FEATURES = [
  { icon: '✨', label: tr('6 decades, from the ’60s to today', '6 Jahrzehnte, von den 60ern bis heute') },
  { icon: '📻', label: tr('Songs, toys and TV nights from back then', 'Lieder, Spielzeug und Fernsehabende von damals') },
  { icon: '📖', label: tr('Your very own memory book to keep', 'Dein eigenes Erinnerungsbuch zum Behalten') },
];

// The Stube, tidied up (Marco, 2026-12-06, after the walk through the app:
// "Okay" to the draft): on top the one next step (the train ride), then the
// room and the question of the day; everything else waits behind six tiles
// that open in place, one at a time. The welcome text is for the first visit
// only; installing, the calendar and the data notes live in the side panel.
type TileId = 'date' | 'today' | 'decades' | 'archive' | 'family' | 'book';

const WarmIntro: React.FC<IntroProps & { album?: boolean }> = (props) => {
  const { album = false, yearCard, travelYear,
    resumeTarget, memoriesCount, onStart, onResume, onReset,
    focusDecade, onSelectGalleryItem, diaryWritten, onOpenStage, userName, birthYear,
    memories, onSaveMemory, onOpenLifeLine, onOpenInterview, profile, onAdvent,
  } = props;
  const decades = Object.keys(DECADES_DB);
  const [shownDecade, setShownDecade] = useState(DECADES_DB[focusDecade] ? focusDecade : decades[0]);
  const [tile, setTile] = useState<TileId | null>(null);
  const [yearOpen, setYearOpen] = useState(false);
  const shown = DECADES_DB[shownDecade];
  const finds = Object.values(DECADES_DB)
    .flatMap((d) => d.galleryItems)
    .filter((item) => item.image)
    .slice(0, 6);
  const firstVisit = memoriesCount === 0 && !resumeTarget;

  const tiles: { id: TileId; icon: string; label: string; action?: () => void }[] = [
    { id: 'date', icon: '🕰️', label: tr('Travel date', 'Reisedatum') },
    { id: 'today', icon: '📅', label: tr('Today, back then', 'Heute damals') },
    { id: 'decades', icon: '🗂️', label: tr('Decades', 'Jahrzehnte') },
    { id: 'archive', icon: '🖼️', label: tr('Archive', 'Archiv') },
    { id: 'family', icon: '👪', label: tr('Family book', 'Familienbuch') },
    { id: 'book', icon: '📖', label: tr('Memory book', 'Erinnerungsbuch'), action: () => (resumeTarget ? onOpenStage('book') : onOpenLifeLine()) },
  ];

  const body = (id: TileId) => {
    if (id === 'date')
      return (
        <div>
          <TravelDatePicker {...props.travel} />
          <div className="flex justify-center mt-3">
            <ChildhoodMusicSwitch decade={props.travel.childhoodDecade} />
          </div>
          <p className="text-sm text-retro-brown text-center mt-2 leading-snug">
            {tr('Pick the date you want to travel to: the room and the music follow it (unless “Music of my childhood” is on).', 'Wähle das Datum, zu dem du reisen möchtest: Stube und Musik passen sich an (außer „Musik meiner Kindheit“ ist an).')}
          </p>
        </div>
      );
    if (id === 'today') return <YouthToday warm birthYear={birthYear} focusDecade={focusDecade} />;
    if (id === 'family') return <FamilyBook warm userName={userName} />;
    if (id === 'archive')
      return (
        <div className="flex gap-4 overflow-x-auto pb-2 snap-x" data-tilt="x">
          {finds.map((item) => (
            <button
              key={item.keyword}
              onClick={() => onSelectGalleryItem(item)}
              className="retro-card bg-retro-paper-white overflow-hidden text-left w-44 flex-shrink-0 snap-start"
            >
              <img src={viaProxy(item.image)} alt="" loading="lazy" className="w-full h-28 object-cover retro-photo" />
              <span className="block p-3 text-sm font-semibold leading-snug">{item.title}</span>
            </button>
          ))}
        </div>
      );
    // Decades: the overview, then what waits in your own era.
    return (
      <div className="space-y-5">
        <div>
          <p className="text-retro-brown mb-3">
            {tr('Tap a decade to see what’s waiting for you there.', 'Tippe auf ein Jahrzehnt, um zu sehen, was dich dort erwartet.')}
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4" data-glide>
            {decades.map((d) => (
              <button
                key={d}
                onClick={() => setShownDecade(d)}
                aria-pressed={d === shownDecade}
                className={`min-h-11 px-2 py-1 rounded-2xl text-sm font-semibold leading-tight flex flex-col items-center justify-center ${
                  d === shownDecade ? 'bg-retro-amber-dark text-white' : 'bg-[#eee0d6] text-retro-brown'
                }`}
              >
                {tr(`${d}s`, `${d}er`)}
                {d === focusDecade && <span className="text-xs font-normal">{tr('your era', 'deine Zeit')}</span>}
              </button>
            ))}
          </div>
          {shown && (
            <div className="rounded-xl bg-white border border-[#e6dac8] p-4">
              <p className="font-semibold mb-1">{shown.title}</p>
              <p className="text-sm text-retro-brown">
                {shown.buzzwords.slice(0, 4).map((b) => b.term).join(', ')} {tr('and much more.', 'und vieles mehr.')}
              </p>
            </div>
          )}
        </div>
        {resumeTarget ? (
          <JourneyStages warm lastStage={resumeTarget} memoriesCount={memoriesCount} diaryWritten={diaryWritten} onOpen={onOpenStage} />
        ) : (
          <EraSpotlight warm userName={userName} focusDecade={focusDecade} onSelectGalleryItem={onSelectGalleryItem} />
        )}
      </div>
    );
  };

  const resumeBlock = (
    <>
      {resumeTarget && (
        <div className="rounded-2xl bg-retro-highlight p-4 text-center">
          <p className="font-semibold mb-3">
            {tr(
              `Your journey through the decades is waiting, right where you left it (${memoriesCount} memor${memoriesCount === 1 ? 'y' : 'ies'}).`,
              `Deine Reise durch die Jahrzehnte wartet, genau da, wo du aufgehört hast (${memoriesCount} Erinnerung${memoriesCount === 1 ? '' : 'en'}).`
            )}
          </p>
          <BookProgress memoriesCount={memoriesCount} diaryWritten={diaryWritten} className="mb-4" />
          <div className="flex flex-wrap gap-3 justify-center">
            <button onClick={onResume} className="retro-button bg-retro-amber text-white px-8 font-bold">
              {tr('Continue →', 'Weitermachen →')}
            </button>
            <button onClick={onReset} className="px-6 py-3 border-2 border-retro-ink font-semibold bg-white">
              {tr('Start over', 'Neu beginnen')}
            </button>
          </div>
        </div>
      )}

    </>
  );
  const roomBlock = (
    <>
      {/* 2. The room you can touch. */}
      <section className="retro-card bg-retro-paper-white p-4 md:p-6">
        <LivingRoom
          warm
          userName={userName}
          resuming={!!resumeTarget}
          onStart={onStart}
          onResume={onResume}
          onOpenStage={onOpenStage}
          onQuestion={toLifeCorner}
        />
        {firstVisit && (
          <div className="px-2">
            <p className="text-lg leading-relaxed mb-5">
              {tr(
                'Grab a blanket, lean back and leaf through the decades of your childhood and youth with us. We’ll chat about the old days, find long-lost favorite things again and keep your loveliest moments in a memory book.',
                'Hol dir eine Decke, lehn dich zurück und blättere mit uns durch die Jahrzehnte deiner Kindheit und Jugend. Wir plaudern über damals, finden liebgewonnene Dinge wieder und halten deine schönsten Momente in einem Erinnerungsbuch fest.'
              )}
            </p>
            <ul className="space-y-2">
              {FEATURES.map((f) => (
                <li key={f.label} className="flex items-center gap-3 rounded-xl bg-retro-cream px-4 py-3 text-sm font-medium">
                  <span aria-hidden="true" className="text-lg">{f.icon}</span>
                  {f.label}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

    </>
  );
  const moreBlock = (
    <>
      {/* 4. Everything else, behind a tap. */}
      <section aria-labelledby="rm-more-title">
        <h2 id="rm-more-title" className="text-sm uppercase tracking-wider font-semibold text-retro-brown mb-3">
          {tr('More from back then', 'Mehr von damals')}
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {tiles.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => (t.action ? t.action() : setTile((now) => (now === t.id ? null : t.id)))}
              aria-expanded={t.action ? undefined : tile === t.id}
              aria-controls={t.action ? undefined : 'rm-more-body'}
              className={`rm-more-tile ${tile === t.id ? 'is-open' : ''}`}
            >
              <span aria-hidden="true" className="text-2xl">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
        {tile && (
          <div id="rm-more-body" className="rm-more-body mt-3 rounded-2xl bg-retro-cream p-4 md:p-6 animate-fadeIn">
            {body(tile)}
          </div>
        )}
      </section>
    </>
  );
  if (album) {
    const dailyAnswered = memories.some((m) => m.id === dailyMemoryId());
    const toDaily = () => openTodayCard('daily');
    const toRiddle = () => openTodayCard('riddle');
    // The Stube is the start page (Marco, 2026-12-20, from the design canvas
    // "RetroMind Stube"): the pixel living room comes first, the one next
    // step in its green frame right under it. Everything that used to run down the page now
    // waits inside the things in the room (components/StubeHub.tsx).
    const future: { area: TimetravelArea; icon: string; title: string; text: string }[] = [
      { area: 'sprung', icon: '⚡', title: tr('Time jump', 'Zeitsprung'), text: tr('Straight into the future, with sound and light.', 'Direkt in die Zukunft, mit Licht und Ton.') },
      { area: 'labor', icon: '🧪', title: tr('Think lab', 'Denklabor'), text: tr('Think a “What if …” through, or turn the dials of big theories.', 'Denk ein „Was wäre, wenn …“ zu Ende oder dreh an den Reglern großer Theorien.') },
      { area: 'fest', icon: '📰', title: tr('What is happening now', 'Was gerade passiert'), text: tr('What has just arrived and what is certain.', 'Was gerade gekommen ist und was schon feststeht.') },
      { area: 'vermutung', icon: '🔮', title: tr('Guesses and what ifs', 'Vermutungen und Was-wäre-wenn'), text: tr('What could come next.', 'Was als Nächstes kommen könnte.') },
      { area: 'kapsel', icon: '⏳', title: tr('Time capsule', 'Zeitkapsel'), text: tr('A message for later.', 'Eine Nachricht für später.') },
    ];
    const tvYear = travelYear ?? 1985;
    const panels: Record<StubeArea, StubePanel> = {
      calendar: {
        kicker: tr('Wall calendar', 'Wandkalender'),
        // "Gegenwart", not "Heute" (Marco, 2026-12-22), with the live news.
        title: tr('Present', 'Gegenwart'),
        intro: tr('Live news and four little games a day. The red note stays up until the games are done.', 'Live-Nachrichten und vier kleine Spiele am Tag. Der rote Zettel bleibt hängen, bis die Spiele erledigt sind.'),
        body: (
          <>
            <LiveNews />
            <TodayBoard warm focusDecade={focusDecade} memories={memories} onSave={onSaveMemory} birthYear={birthYear} />
            <WelcomeBackLetter warm userName={userName} dailyAnswered={dailyAnswered} />
          </>
        ),
      },
      tv: {
        kicker: tr('Television', 'Fernseher'),
        title: tr(`TV from ${tvYear}`, `Fernsehen aus ${tvYear}`),
        intro: tr('Videos from the year you travelled to: pick a channel and zap on.', 'Videos aus dem Jahr, in das du gereist bist: Programm wählen und weiterzappen.'),
        body: <StubeTv year={tvYear} />,
      },
      games: {
        kicker: tr('Your gaming youth', 'Deine Gaming-Jugend'),
        title: tr('Your games', 'Deine Games'),
        body: <GameYouth birthYear={birthYear} memories={memories} onSave={onSaveMemory} />,
      },
      pc: {
        kicker: tr('Computer', 'Computer'),
        title: tr('Arcade', 'Spielhalle'),
        intro: tr('RetroMind Gaming: play, crack high scores and challenge your friends.', 'RetroMind Gaming: spielen, Highscores knacken und Freunde herausfordern.'),
        // A tap goes straight into the arcade (Marco, 2026-12-21: "ohne
        // irgendwelche Zwischenschritte"), like the window does for Future.
        // Since 2026-12-23 from the computer ("Nicht am Fernseher").
        go: (e) => openGaming(e),
        body: (
          <StubeAction
            icon="🕹️"
            title={tr('Into the arcade', 'Ab in die Spielhalle')}
            text={tr('Games, high scores and duels with the other guests.', 'Spiele, Highscores und Duelle mit den anderen Gästen.')}
            onClick={(e) => openGaming(e)}
          />
        ),
      },
      // The right half of the wide rooms (Marco, 2026-12-23: "mehr Bereiche
      // bieten"): each opens right away.
      board: {
        kicker: tr('Pinboard', 'Pinnwand'),
        title: tr('Heroes of your youth', 'Helden deiner Jugend'),
        go: () => props.onOpenSparte('heroes'),
        body: null,
      },
      shelf: {
        kicker: tr('Bookshelf', 'Bücherregal'),
        title: tr('Then & Now', 'Damals & heute'),
        go: () => props.onOpenSparte('glossary'),
        body: null,
      },
      train: {
        kicker: tr('Model railway', 'Modelleisenbahn'),
        title: tr('Train ride through your life', 'Zugfahrt durch dein Leben'),
        go: () => onOpenInterview('next'),
        body: null,
      },
      radio: {
        kicker: tr('Boombox', 'Kassettenradio'),
        title: 'Radio',
        intro: tr('Music from your years, and the songs you kept.', 'Musik aus deinen Jahren und die Songs, die du dir gemerkt hast.'),
        body: (
          <>
            <StubeAction icon="📻" title={tr('Turn up the radio', 'Radio aufdrehen')} text={tr('The player with stations, volume and Spotify.', 'Der Player mit Sendern, Lautstärke und Spotify.')} onClick={() => openMusicDock()} />
            <div className="flex justify-center">
              <ChildhoodMusicSwitch decade={props.travel.childhoodDecade} />
            </div>
            <div className="rm-stube-group">
              <h3 className="rm-stube-group-title">{tr('Your favorite songs', 'Deine Lieblingssongs')}</h3>
              <FavoriteSongsList />
            </div>
          </>
        ),
      },
      album: {
        kicker: tr('Photo album', 'Fotoalbum'),
        title: tr('Memories', 'Erinnerungen'),
        intro: tr('Your own time travel: the train ride through your life, your book and your year.', 'Deine eigene Zeitreise: die Zugfahrt durch dein Leben, dein Buch und dein Jahr.'),
        body: (
          <>
            {resumeBlock}
            <StubeAction icon="🚂" title={tr('Train ride through your life', 'Zugfahrt durch dein Leben')} text={tr('Carry on with the life interview.', 'Weiter mit dem Lebensinterview.')} onClick={() => onOpenInterview('next')} />
            <StubeAction
              icon="📖"
              title={tr('Your memory book', 'Dein Erinnerungsbuch')}
              text={memoriesCount === 1 ? tr('1 memory collected', '1 Erinnerung gesammelt') : tr(`${memoriesCount} memories collected`, `${memoriesCount} Erinnerungen gesammelt`)}
              onClick={onOpenLifeLine}
            />
            <StubeAction
              icon="🎞️"
              title={tr(`Your year ${travelYear ?? ''}`, `Dein Jahr ${travelYear ?? ''}`)}
              text={tr('Its film and what happened since', 'Sein Film und was seitdem geschah')}
              onClick={() => setYearOpen((o) => !o)}
            />
            {yearOpen && yearCard}
            {moreBlock}
          </>
        ),
      },
      window: {
        kicker: tr('Window', 'Fenster'),
        title: 'Back to the Future',
        intro: tr('The view outside: what is happening now and what could come.', 'Der Blick nach draußen: was gerade passiert und was kommen könnte.'),
        // A tap on the window starts the journey right away, with the time jump.
        go: (e) => openTimetravel(undefined, e),
        body: (
          <>
            {future.map((f) => (
              <StubeAction key={f.area} icon={f.icon} title={f.title} text={f.text} onClick={(e) => openTimetravel(f.area, e)} />
            ))}
          </>
        ),
      },
      phone: {
        kicker: tr('Telephone', 'Telefon'),
        title: tr('Friends', 'Freunde'),
        intro: tr('Who was here, who did what, and how to keep RetroMind close.', 'Wer da war, wer was gemacht hat, und wie du RetroMind immer dabei hast.'),
        body: (
          <>
            {props.onGuestChat && (
              <StubeAction
                icon="💬"
                title={tr('Chat with the other guests', 'Mit den anderen Gästen schreiben')}
                text={tr('Messages, answers and what the others did.', 'Nachrichten, Antworten und was die anderen gemacht haben.')}
                badge={props.chatUnread ? tr('New', 'Neu') : undefined}
                onClick={() => {
                  closeStubeArea();
                  props.onGuestChat?.();
                }}
              />
            )}
            <KeepClose warm />
          </>
        ),
      },
    };
    return (
      <div className="max-w-2xl mx-auto space-y-4 pb-4 animate-fadeIn">
        <StubeHome panels={panels} memories={memories} chatUnread={!!props.chatUnread} music={!!props.musicPlaying} jump={props.jump} onSparte={props.onOpenSparte} onSave={onSaveMemory} musicBar={props.musicBar} />
        <TopicTeaser />
        <GameYouthTeaser birthYear={birthYear} onOpen={() => openStubeArea('games')} />
        {/* Straight into the think lab of Back to the Future (Marco, 2026-12-25). */}
        <a {...timetravelLinkProps('labor')} className="rm-za-teaser no-underline">
          <img src="/bttf-emblem-metal.webp" alt="" width={48} height={48} className="rm-za-teaser-icon" />
          <span className="rm-za-teaser-text">
            <span className="rm-za-teaser-kicker">Back to the Future</span>
            <strong>{tr('Think lab: what if …?', 'Denklabor: Was wäre, wenn …?')}</strong>
            <span className="rm-za-teaser-note">{tr('Think your own question about the future through.', 'Denk deine eigene Frage an die Zukunft zu Ende.')}</span>
          </span>
          <span className="rm-za-teaser-go" aria-hidden="true">›</span>
        </a>
        <React.Suspense fallback={null}>
          <AlbumNextStep
            profile={profile}
            memories={memories}
            dailyAnswered={dailyAnswered}
            onTrain={() => onOpenInterview('next')}
            onAdvent={onAdvent}
            onDaily={toDaily}
            onRiddle={toRiddle}
            onBook={onOpenLifeLine}
            date={props.travel?.value}
          />
        </React.Suspense>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-4 animate-fadeIn">
      {/* 1. The one next step: the train ride through your life. */}
      <React.Suspense fallback={null}>
        <InterviewCard warm profile={profile} memories={memories} onOpen={() => onOpenInterview('next')} onOverview={() => onOpenInterview('overview')} onOpenLine={onOpenLifeLine} />
      </React.Suspense>
      {props.showTimetravel && <TimetravelTeaser />}

      {resumeBlock}
      {roomBlock}
      {/* 3. Something new every day. */}
      <WelcomeBackLetter warm userName={userName} dailyAnswered={memories.some((m) => m.id === dailyMemoryId())} />
      <TodayBoard warm focusDecade={focusDecade} memories={memories} onSave={onSaveMemory} birthYear={birthYear} />

      {moreBlock}
    </div>
  );
};

// The Stube with its notes on the things: what is open today on the calendar,
// news on the phone, the window until Back to the Future was opened once.
// Today's cards live inside the calendar now, so a call for one of them
// (the green box, the side panel) first opens the calendar.
const StubeHome: React.FC<{ panels: Record<StubeArea, StubePanel>; memories: CapturedMemory[]; chatUnread: boolean; music: boolean; jump?: JumpProps; onSparte: (s: Sparte) => void; onSave: (m: CapturedMemory) => void; musicBar?: React.ReactNode }> = ({ panels, memories, chatUnread, music, jump, onSparte, onSave, musicBar }) => {
  const { left, done, settled } = useTodayDone(memories);
  // A card done here and now steps on the gas; the question of the day counts as a memory (App.tsx).
  const before = React.useRef(done);
  React.useEffect(() => {
    for (const id of ['riddle', 'poll', 'habit'] as const) if (done[id] && !before.current[id]) gas(id);
    before.current = done;
  });
  React.useEffect(() => {
    let again: number | undefined;
    const on = (e: Event) => {
      if (document.getElementById('rm-games-title')) return;
      const id = (e as CustomEvent<TodayId>).detail;
      openStubeArea('calendar');
      again = window.setTimeout(() => {
        if (document.getElementById('rm-games-title')) openTodayCard(id);
      }, 420);
    };
    window.addEventListener(TODAY_EVENT, on);
    return () => {
      window.removeEventListener(TODAY_EVENT, on);
      window.clearTimeout(again);
    };
  }, []);
  return (
    <StubeHub
      music={music}
      jump={jump}
      memories={memories}
      onSparte={onSparte}
      onSave={onSave}
      musicBar={musicBar}
      today={[
        ...(settled.riddle ? [] : [{ id: 'riddle' as const, icon: '🕰️', text: tr('Crack the year riddle', 'Knack das Jahresrätsel'), run: () => openTodayCard('riddle') }]),
        ...(settled.daily ? [] : [{ id: 'memory' as const, icon: '💬', text: tr('Keep a memory', 'Halt eine Erinnerung fest'), run: () => openTodayCard('daily') }]),
        ...(settled.poll ? [] : [{ id: 'poll' as const, icon: '🗳️', text: tr('Vote in the poll', 'Stimm in der Umfrage ab'), run: () => openTodayCard('poll') }]),
        ...(settled.habit ? [] : [{ id: 'habit' as const, icon: '☕', text: tr('Try an old habit', 'Alte Gewohnheit testen'), run: () => openTodayCard('habit') }]),
      ]}
      panels={panels}
      badges={{
        calendar: left > 0 ? { text: tr(`${left} open`, `${left} offen`) } : undefined,
        phone: chatUnread ? { text: tr('New', 'Neu') } : undefined,
        window: timetravelOpened() ? undefined : { text: tr('New', 'Neu'), tone: 'green' },
      }}
    />
  );
};
