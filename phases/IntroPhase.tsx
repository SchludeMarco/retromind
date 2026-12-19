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
import { DailyQuestion } from '../components/DailyQuestion';
import { YearRiddle } from '../components/YearRiddle';
import { LostHabit } from '../components/LostHabit';
import { ThenPoll } from '../components/ThenPoll';
import { WelcomeBackLetter } from '../components/WelcomeBackLetter';
import { YouthToday } from '../components/YouthToday';
import { FamilyBook } from '../components/FamilyBook';
import { StayInTouch } from '../components/StayInTouch';
import { TravelDatePicker } from '../components/TravelDatePicker';
import { ChildhoodMusicSwitch } from '../components/ChildhoodMusicSwitch';
import { dailyMemoryId } from '../lib/dailyQuestion';
import { lazyLoad } from '../lib/lazyLoad';
import { DataNotes } from '../components/DataNotes';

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
    <div id="rm-riddle" className="scroll-mt-4">
      <YearRiddle />
    </div>
    <div id="rm-habit" className="scroll-mt-4">
      <LostHabit />
    </div>
    <div id="rm-poll" className="scroll-mt-4">
      <ThenPoll />
    </div>
    <div id="rm-daily" className="scroll-mt-4">
      <DailyQuestion warm={warm} focusDecade={focusDecade} memories={memories} onSave={onSaveMemory} birthYear={birthYear} />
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
        <div className="flex gap-4 overflow-x-auto pb-2 snap-x">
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
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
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
    const toDaily = () => document.getElementById('rm-daily')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const toRiddle = () => document.getElementById('rm-riddle')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // The Stube is where you arrive (Marco, 2026-12-07): first the one next
    // step in a green frame, then the room itself; everything else below.
    return (
      <div className="max-w-2xl mx-auto space-y-4 pb-4 animate-fadeIn">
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
        <div className="rm-album-room">{roomBlock}</div>
        {resumeBlock}
        <div id="rm-riddle" className="scroll-mt-4">
          <YearRiddle />
        </div>
        <div id="rm-habit" className="scroll-mt-4">
          <LostHabit />
        </div>
        <div id="rm-poll" className="scroll-mt-4">
          <ThenPoll />
        </div>
        <div id="rm-daily" className="scroll-mt-4">
          <DailyQuestion warm focusDecade={focusDecade} memories={memories} onSave={onSaveMemory} birthYear={birthYear} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={`rm-album-stat ${yearOpen ? 'is-open' : ''}`} aria-expanded={yearOpen} onClick={() => setYearOpen((o) => !o)}>
            <span className="rm-album-stat-label">{tr('Your year', 'Dein Jahr')}</span>
            <span className="rm-album-stat-num">{travelYear ?? ''}</span>
            <span className="rm-album-stat-note">{tr('Tap for its film and what happened since', 'Antippen für Film und was seitdem geschah')}</span>
          </button>
          <button type="button" className="rm-album-stat" onClick={onOpenLifeLine}>
            <span className="rm-album-stat-label">{tr('Your book', 'Dein Buch')}</span>
            <span className="rm-album-stat-num">{memoriesCount}</span>
            <span className="rm-album-stat-note">{memoriesCount === 1 ? tr('memory collected', 'Erinnerung gesammelt') : tr('memories collected', 'Erinnerungen gesammelt')}</span>
          </button>
        </div>
        {yearOpen && yearCard}
        <WelcomeBackLetter warm userName={userName} dailyAnswered={dailyAnswered} />
        {moreBlock}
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
      <div id="rm-riddle" className="scroll-mt-4">
        <YearRiddle />
      </div>
      <div id="rm-habit" className="scroll-mt-4">
        <LostHabit />
      </div>
      <div id="rm-poll" className="scroll-mt-4">
        <ThenPoll />
      </div>
      <div id="rm-daily" className="scroll-mt-4">
        <DailyQuestion warm focusDecade={focusDecade} memories={memories} onSave={onSaveMemory} birthYear={birthYear} />
      </div>

      {moreBlock}
    </div>
  );
};
