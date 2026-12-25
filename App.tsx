import React, { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StationCorner } from './components/StationCorner';
import {
  AppPhase,
  VideoStatus,
  GalleryItem,
  BuzzwordCategory,
  CapturedMemory,
} from './types';
import {
  generateDeepQuestion,
  generatePerspectiveQuestion,
  analyzeMemoryImage,
  generateVeoVideo,
  getAiAvailability,
  AiAvailability,
} from './services/geminiService';
import { RetroTicker } from './components/RetroTicker';
import { AmbientLife } from './components/AmbientLife';
import { ChristmasDeco } from './components/ChristmasDeco';
import { Header, SettingsModal, FeedbackModal, ChatBot, BootOverlay, CrtOverlay, SplashScreen, MusicConsentBanner, BackToTop, MusicDock } from './components';
import { ControlCenter, ControlHandle } from './components/ControlHandle';
import { GamingCorner } from './components/GamingCorner';
import { TimetravelCorner } from './components/TimetravelCorner';
import { AdventCorner } from './components/AdventCorner';
import { HelpBot } from './components/HelpBot';
import { GuestChat } from './components/GuestChat';
import { useChatOpenRequest, useChatUnread } from './lib/chat';
import { MusicMini } from './components/MusicMini';
import { openMusicDock } from './components/MusicDock';
import { YearWelcome } from './components/YearWelcome';
import { ArrivalShow } from './components/ArrivalShow';
import { YouthGreeting } from './components/YouthGreeting';
import { lifeStage, type LifeStage } from './lib/lifeStage';
import { setStubeTime } from './lib/stubeStyle';
import { TimeWarp } from './components/TimeWarp';
import { getLanding, landingFull, prepareLanding, startedToday, startLights, useLanding } from './lib/landing';
import { wantFilms } from './lib/films';
import { useBackStep } from './lib/backStep';
import { LeaveGuard } from './components/LeaveGuard';
import { gas, pickNextYear, speedoAt } from './lib/speedo';
import { endBeat, fadeBeat } from './lib/landingBeat';
import { setRoomEra } from './lib/roomEra';
import { useChildhoodMusic } from './lib/childhoodMusic';
import { setEngineScene } from './lib/stubeEngine';
import { destinationOf, isTravelDate, moveToDecade, musicDecadeOf, sweetSixteenOf, yearOf } from './lib/travelDate';
import { announceWelcomeBack, announceYear } from './lib/robotVoice';
import { playRewind } from './lib/clockSounds';
import { JourneyBar } from './components/JourneyBar';
import { IMPRINT_URL, PRIVACY_URL, setConsent } from './lib/privacy';
import { lazyLoad } from './lib/lazyLoad';
import { hasUnseenNews } from './lib/newsSeen';
import { dailyMemoryId } from './lib/dailyQuestion';
import { useAlbum, useWarmChrome } from './lib/theme';
import { openTodayCard, useTodayDone } from './components/TodayBoard';
import { openStubeArea, closeStubeArea, useStubeOpenArea } from './components/StubeHub';
import { WarmTopBar } from './components/WarmChrome';
import { AlbumHeader, AlbumTabBar, AlbumTimetravel, type AlbumTab } from './components/album/AlbumChrome';
import { openTimetravel } from './lib/timetravelLink';
import { openGaming } from './lib/gamingLink';
import { TimetravelPortal } from './components/TimetravelPortal';
import { AlbumMenu } from './components/album/AlbumMenu';
import {
  IntroPhase,
  OnboardingPhase,
  InductionPhase,
  ExplorationPhase,
  DiaryPhase,
  BookPhase,
  FinishPhase,
  GalleryDetailModal,
  BuzzwordModal,
} from './phases';
import { Sparte, sparteLabel } from './phases/ExplorationPhase';
import { bringIntoView } from './lib/bringIntoView';
import { useRetroSession } from './hooks/useRetroSession';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { useSpotifyBackground } from './hooks/useSpotifyBackground';
import { useGoogleAuth } from './hooks/useGoogleAuth';
import { countOpened } from './lib/usage';
import { useSpotifyAuth } from './hooks/useSpotifyAuth';
import { INTEREST_TO_CATEGORY, PHASES } from './lib/session';
import { installMicroFx } from './lib/microFx';
import { installMagicFx } from './lib/magicFx';
import { downloadBlob, todayStamp, buildBookText, downscaleImage, uid } from './lib/format';
import { toggleMuted, useMuted } from './lib/mute';
import { DECADES_DB, INTEREST_LABELS } from './constants';
import { tr } from './lib/i18n';
import { treasureLines } from './lib/treasures';
import { readPage, writePage } from './lib/pageMemory';
import { findTrack, useAutoTheme, useSpotifyApi } from './lib/spotifyApi';

// Where this tab was before a reload: the open page and whether the welcome screen was passed.
const WhatsNewModal = lazyLoad(() => import('./components/WhatsNewModal').then((m) => m.WhatsNewModal));
// "Das Lebensinterview" (Marco, 2026-12-02): the journey as one guided
// interview (components/Interview), plus the quiz and the life line of
// "Wie war's damals?" (components/LifeQuestions).
const Interview = lazyLoad(() => import('./components/Interview').then((m) => m.Interview));
const NextStep = lazyLoad(() => import('./components/Interview').then((m) => m.NextStep));
const LifeQuiz = lazyLoad(() => import('./components/LifeQuestions').then((m) => m.LifeQuiz));
const LifeLine = lazyLoad(() => import('./components/LifeQuestions').then((m) => m.LifeLine));

const PAGE_KEY = 'retromind.page';
type OpenPage = { phase: AppPhase; splashDone: boolean };

const App: React.FC = () => {
  const reloaded = useMemo(() => readPage<OpenPage>(PAGE_KEY), []);
  const session = useRetroSession(reloaded?.phase);
  const {
    phase, setPhase,
    resumeTarget, setResumeTarget,
    user, setUser,
    memories, setMemories, memoryFor, perspectiveFor, upsertMemory: putMemory,
    diaryEntry, setDiaryEntry,
    clickedBuzzwords, setClickedBuzzwords,
    travelDate, setTravelDate,
    fontScale, setFontScale,
    focusDecade,
    resetJourney, importSession, exportSession,
    storageFull,
  } = session;
  // A new memory steps on the gas in the Stube (lib/speedo.ts).
  const upsertMemory = useCallback((memory: CapturedMemory) => {
    if (!memories.some((m) => m.id === memory.id)) gas('memory');
    putMemory(memory);
  }, [memories, putMemory]);

  // Where the time machine goes (lib/travelDate.ts): the date picked on the
  // time circuits, else today when you were 16, else 30.12.1989. Its decade furnishes
  // the Stube and picks the music.
  const destinationDate = destinationOf(travelDate, user.birthDate);
  // "Music of my childhood" (lib/childhoodMusic.ts) keeps the music in the
  // decade you were a child in, whatever the date; the room follows the date.
  const childhoodMusic = useChildhoodMusic();
  const roomDecade = musicDecadeOf(destinationDate);
  const currentAudioDecade = childhoodMusic ? focusDecade : roomDecade;
  const { playSFX } = useAudioPlayer();
  // Every tap, card and page answers with a little sound and motion (lib/microFx).
  useEffect(installMicroFx, []);
  useEffect(installMagicFx, []);
  // Which way the journey went, so the next stop slides in from the right
  // side (onwards) or the left (back), with a sweep of light across the screen.
  const stage = useRef({ phase, dir: 'onward' as 'onward' | 'back', moves: 0 });
  if (stage.current.phase !== phase) {
    stage.current = {
      phase,
      dir: PHASES.indexOf(phase) >= PHASES.indexOf(stage.current.phase) ? 'onward' : 'back',
      moves: stage.current.moves + 1,
    };
  }
  // The welcome screen sits on top of everything on each fresh visit (a reload
  // keeps the page that was open); music waits until it is gone.
  const [showSplash, setShowSplash] = useState(!reloaded?.splashDone);
  // Music starts the moment the main menu shows through the white-out, not
  // after the splash is fully gone (the browser only allows audio shortly
  // after the start button press).
  const [menuRevealed, setMenuRevealed] = useState(false);
  const birthYear = /^\d{4}/.test(user.birthDate) ? Number(user.birthDate.slice(0, 4)) : null;
  // The year the time machine has put you in. Every journey bumps `travel`:
  // the robot voice says "Welcome to the year …" and YearWelcome opens its video.
  const travelYear = yearOf(destinationDate);
  // Signed in with Spotify, the music mixes "hits of <year>" playlists of
  // the decade (lib/youthMusic: the years a person was 6 to 19). Passing the
  // year 12 years before the destination centres those years on it.
  // In the Christmas season the radio plays Christmas hits, until you pick
  // a new date: then the music of that time plays (Marco, 2026-11-23: when
  // the destination changes, the music should change with it).
  const [decadeOverXmas, setDecadeOverXmas] = useState(false);
  // The music only starts once the whole start is over, i.e. after the
  // "Welcome back" (Marco, 2026-11-25: "Die Musik sollte erst starten wenn
  // der komplette Startprozess beendet ist"). A reload of an open page has
  // no start, so the music may play right away.
  const [greetingDone, setGreetingDone] = useState(!showSplash);
  const finishGreeting = useCallback(() => setGreetingDone(true), []);
  // At the start the visitor's music also waits for the landing (lib/landing.ts):
  // it comes in when the radio is turned up, or once the room is its card again.
  const landing = useLanding();
  const landed = !landingFull(landing.stage) || landing.stage === 'drop' || landing.stage === 'mission';
  const [musicFree, setMusicFree] = useState(!showSplash);
  const spotify = useSpotifyBackground(currentAudioDecade, !showSplash && musicFree, childhoodMusic ? birthYear : travelYear - 12, decadeOverXmas);
  const [travel, setTravel] = useState(0);
  const [arrivalShow, setArrivalShow] = useState(false);
  useEffect(() => {
    if (showSplash) setMusicFree(false);
    else if (greetingDone && landed && !arrivalShow) setMusicFree(true);
  }, [showSplash, greetingDone, landed, arrivalShow]);
  // The greeting for the age you were then, due as soon as the Stube is in view.
  const [youthGreeting, setYouthGreeting] = useState<LifeStage | null>(null);
  // The start's show already began in the welcome screen's light.
  const launchedShowRef = useRef(false);
  const muted = useMuted();

  const googleAuth = useGoogleAuth();
  const spotifyAuth = useSpotifyAuth();

  const [selectedWord, setSelectedWord] = useState<
    { id: string; term: string; knowledge: string; question: string; decade: string } | null
  >(null);
  // Tracks which buzzword's AI question is in flight, so a slow response for a
  // word the user already closed or moved on from can't pop the modal back
  // open or attach its answer to the wrong word.
  const activeWordRequestRef = useRef<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState('');
  const [perspective, setPerspective] = useState<{ question: string } | null>(null);
  const [perspectiveDraft, setPerspectiveDraft] = useState('');
  const [isGeneratingPerspective, setIsGeneratingPerspective] = useState(false);
  const [selectedGalleryItem, setSelectedGalleryItem] = useState<GalleryItem | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Gates every phase behind name + birthday. Not stored itself: it is set
  // again on each load as soon as both are known (see the effect below).
  const [verified, setVerified] = useState(false);
  // The dark room opening onto the app right after the ticket (see render).
  const [arrival, setArrival] = useState(false);
  // "Wie war's damals?": the three questions after the ticket, the quiz
  // (true, or a question id to start with) and the life line.
  // The interview: closed, at the next question, or on its overview.
  const [interviewOpen, setInterviewOpen] = useState<false | 'next' | 'overview'>(false);
  // Does the train ride cover the Stube fully (not while it fades in or out)?
  const [trainCovers, setTrainCovers] = useState(false);
  // Just through name and birthday: closing the interview opens the room.
  const freshArrivalRef = useRef(false);
  const [lifeQuiz, setLifeQuiz] = useState<string | true | null>(null);
  const [lifeLineOpen, setLifeLineOpen] = useState(false);
  // The open "Sparte" on the Explore stop, lifted here so the journey bar
  // can show it as a breadcrumb ("Explore › Music").
  const [exploreSparte, setExploreSparte] = useState<Sparte | null>(null);
  // Set once the person asks to change name/birthday, so the Google shortcut
  // below doesn't skip the form they just opened.
  const [profileEditRequested, setProfileEditRequested] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  // The chat corner with the other guests (components/GuestChat.tsx); chatWith opens one conversation.
  const [isGuestChatOpen, setIsGuestChatOpen] = useState(false);
  const [chatWith, setChatWith] = useState<string | null>(null);
  const chatUnread = useChatUnread(verified);
  useChatOpenRequest((id) => {
    setChatWith(id);
    setIsGuestChatOpen(true);
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  // The photo album's own menu (components/album/AlbumMenu); "Alle Einstellungen" opens the old panel.
  const [albumMenuOpen, setAlbumMenuOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isWhatsNewOpen, setIsWhatsNewOpen] = useState(false);
  // Lights the dot; What's New itself (the whole CHANGELOG) loads when opened.
  const [unseenNews, setUnseenNews] = useState(hasUnseenNews);
  // Push: tell the server this device's site, so each message comes once per phone (api/_push.js).
  useEffect(() => {
    import('./lib/push').then((m) => m.refreshDevice()).catch(() => {});
  }, []);
  const warm = useWarmChrome();
  // The photo album look (lib/theme.ts): its own frame on the home page.
  const album = useAlbum();
  const [albumTab, setAlbumTab] = useState<AlbumTab>('home');
  const stubeArea = useStubeOpenArea();
  const { left: todayLeft } = useTodayDone(memories);
  const [aiAvailability, setAiAvailability] = useState<AiAvailability>('unknown');
  const [toast, setToast] = useState<string | null>(null);

  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [analysisSaved, setAnalysisSaved] = useState(false);
  const [analysisOk, setAnalysisOk] = useState(false);
  const [videoStatus, setVideoStatus] = useState<VideoStatus>({ status: 'idle' });

  const userCategories = useMemo(
    () => new Set(user.interests.map((i) => INTEREST_TO_CATEGORY[i]).filter(Boolean) as BuzzwordCategory[]),
    [user.interests]
  );

  // --- effects ---
  useEffect(() => {
    getAiAvailability().then(setAiAvailability);
  }, []);

  useEffect(() => {
    writePage(PAGE_KEY, { phase, splashDone: !showSplash } satisfies OpenPage);
  }, [phase, showSplash]);

  useEffect(() => {
    document.documentElement.style.fontSize = ['18px', '20px', '23px'][fontScale - 1] || '18px';
  }, [fontScale]);

  // A page of the album turns with every change of stop (not on load).
  const firstPhase = useRef(true);
  useEffect(() => {
    if (firstPhase.current) {
      firstPhase.current = false;
      return;
    }
    playSFX('transition');
  }, [phase, playSFX]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // --- navigation ---
  const goTo = (p: AppPhase) => {
    playSFX('click');
    setPhase(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resumeJourney = () => {
    playSFX('success');
    setPhase(resumeTarget || 'exploration');
    setResumeTarget(null);
  };

  // Any station straight from the start page's "Etappen" overview.
  const openStage = (p: AppPhase) => {
    setResumeTarget(null);
    goTo(p);
  };

  // The bookshelf and the pinboard in the Stube: right to their Sparte, which
  // starts far down the Explore page (Marco, 2026-12-23: "passiert irgendwie
  // gar nichts").
  const toSparte = useRef(false);
  const openSparte = (s: Sparte) => {
    setResumeTarget(null);
    setExploreSparte(s);
    playSFX('click');
    toSparte.current = true;
    setPhase('exploration');
  };
  useEffect(() => {
    if (phase !== 'exploration' || !toSparte.current) return;
    toSparte.current = false;
    return bringIntoView('rm-sparte');
  }, [phase]);

  // The tree at the top right (components/AdventCorner): straight into the
  // advent calendar in Explore, from wherever you are.
  const openAdvent = () => {
    setResumeTarget(null);
    setExploreSparte('advent');
    goTo('exploration');
  };

  // The 6 PM reminder for the Time Travel door opens /?advent=1 (api/_push.js).
  const adventLink = useRef((() => {
    try {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('advent') && !url.searchParams.has('adventDoor')) return false;
      // ?adventDoor=7 from the hall's calendar: show door 7 right away (one calendar for both apps).
      const door = Number(url.searchParams.get('adventDoor'));
      if (door >= 1 && door <= 24) void import('./lib/advent').then((m) => m.rememberDoorToShow(door));
      url.searchParams.delete('advent');
      url.searchParams.delete('adventDoor');
      window.history.replaceState(window.history.state, '', url.toString());
      return true;
    } catch {
      return false;
    }
  })());
  useEffect(() => {
    if (!adventLink.current || !verified) return;
    adventLink.current = false;
    // Behind the welcome screen, so its "Start" lands right in the calendar.
    openAdvent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verified]);

  // The question of the day sits on the start page: go there first, then scroll to it.
  // The year riddle of the day sits right above the question of the day (components/YearRiddle).
  const openRiddle = () => {
    playSFX('click');
    const scroll = () => { setAlbumTab('home'); openTodayCard('riddle'); };
    if (phase === 'intro') return scroll();
    setResumeTarget(phase);
    setPhase('intro');
    window.setTimeout(scroll, 350);
  };

  const openDailyQuestion = () => {
    playSFX('click');
    const scroll = () => { setAlbumTab('home'); openTodayCard('daily'); };
    if (phase === 'intro') return scroll();
    setResumeTarget(phase);
    setPhase('intro');
    window.setTimeout(scroll, 350);
  };

  const goHome = () => {
    playSFX('click');
    setResumeTarget(phase);
    setPhase('intro');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // The Stube starts at its top, however far down the station was.
  const phaseBefore = useRef(phase);
  useLayoutEffect(() => {
    if (phase === 'intro' && phaseBefore.current !== 'intro') window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    phaseBefore.current = phase;
  }, [phase]);
  // The logo at the top always leads back into the Stube itself (Marco,
  // 2026-12-23), not to whatever area or tab was open there last.
  const goToStube = () => {
    closeStubeArea();
    setAlbumTab('home');
    if (phase !== 'intro') {
      goHome();
      return;
    }
    playSFX('click');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetJourney = () => {
    playSFX('click');
    resetJourney();
    setUploadedImage(null);
    setAnalysis(null);
    setAnalysisOk(false);
    setAnalysisSaved(false);
    setVideoStatus({ status: 'idle' });
    window.scrollTo({ top: 0 });
  };

  const handleOnboarding = (e: React.FormEvent) => {
    e.preventDefault();
    playSFX('success');
    setPhase('induction');
  };

  const toggleInterest = (interest: string) => {
    playSFX('click');
    setUser((prev) => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter((i) => i !== interest)
        : [...prev.interests, interest],
    }));
  };

  const selectGalleryItem = (item: GalleryItem) => {
    playSFX('click');
    setSelectedGalleryItem(item);
  };
  const closeGalleryItemWithSfx = () => {
    playSFX('click');
    setSelectedGalleryItem(null);
  };
  const closeBuzzwordModal = () => {
    activeWordRequestRef.current = null;
    setSelectedWord(null);
  };
  const closeBuzzwordModalWithSfx = () => {
    playSFX('click');
    closeBuzzwordModal();
  };
  const closeSettingsWithSfx = () => {
    playSFX('click');
    setIsSettingsOpen(false);
  };
  const closeFeedbackWithSfx = () => {
    playSFX('click');
    setIsFeedbackOpen(false);
  };
  const clearUploadedImage = () => {
    playSFX('click');
    setUploadedImage(null);
    setAnalysis(null);
    setAnalysisOk(false);
  };

  // --- memories ---
  const openBuzzword = async (
    wordId: string,
    term: string,
    knowledge: string,
    decade: string,
    fallbackQuestion: string
  ) => {
    playSFX('click');
    countOpened('zeitreise', 'decade', decade);
    setClickedBuzzwords((prev) => (prev.includes(wordId) ? prev : [...prev, wordId]));
    activeWordRequestRef.current = wordId;
    const existing = memoryFor(wordId);
    setAnswerDraft(existing?.answer ?? '');
    setIsGenerating(!existing);
    const existingPerspective = perspectiveFor(wordId);
    setPerspective(existingPerspective ? { question: existingPerspective.prompt } : null);
    setPerspectiveDraft(existingPerspective?.answer ?? '');
    // Reuse the stored question if we already have one for this word.
    const question =
      existing?.prompt ??
      (await generateDeepQuestion(
        term,
        user.name,
        [
          user.interests.map((i) => INTEREST_LABELS[i] ?? i).join(', ') || tr('general', 'allgemein'),
          user.favoriteArtists.length
            ? tr('favorite bands', 'Lieblingsbands') + `: ${user.favoriteArtists.join(', ')}`
            : '',
          ...treasureLines(user, 8),
        ].filter(Boolean).join('; '),
        decade,
        fallbackQuestion
      ));
    // The user may have closed the modal or opened a different word while
    // the AI question above was in flight — don't resurrect it or show the
    // wrong question for the wrong word.
    if (activeWordRequestRef.current !== wordId) return;
    setSelectedWord({ id: wordId, term, knowledge, question, decade });
    setIsGenerating(false);
  };

  const saveBuzzwordAnswer = () => {
    if (!selectedWord) return;
    playSFX('success');
    upsertMemory({
      id: `bw-${selectedWord.id}`,
      kind: 'buzzword',
      decade: selectedWord.decade,
      term: selectedWord.term,
      prompt: selectedWord.question,
      answer: answerDraft.trim(),
      createdAt: Date.now(),
    });
    closeBuzzwordModal();
    setToast(tr('Memory saved', 'Erinnerung gespeichert'));
  };

  const openPerspective = async () => {
    if (!selectedWord) return;
    playSFX('click');
    setIsGeneratingPerspective(true);
    const fallback = tr(
      `Imagine a close friend, a sibling or a parent from back then had experienced ` +
        `"${selectedWord.term}" – how would that person have told the story?`,
      `Stell dir vor, eine gute Freundin, ein Geschwister oder ein Elternteil von ` +
        `damals hätte "${selectedWord.term}" erlebt – wie hätte diese Person den Moment wohl erzählt?`
    );
    const question = await generatePerspectiveQuestion(
      selectedWord.term,
      user.name,
      selectedWord.decade,
      memoryFor(selectedWord.id)?.answer ?? '',
      fallback
    );
    setPerspective({ question });
    setIsGeneratingPerspective(false);
  };

  const savePerspectiveAnswer = () => {
    if (!selectedWord || !perspective) return;
    playSFX('success');
    upsertMemory({
      id: `pw-${selectedWord.id}`,
      kind: 'perspective',
      decade: selectedWord.decade,
      term: `${selectedWord.term} · ${tr('A different view', 'Perspektivwechsel')}`,
      prompt: perspective.question,
      answer: perspectiveDraft.trim(),
      createdAt: Date.now(),
    });
    setToast(tr('Perspective saved', 'Perspektive gespeichert'));
  };

  // --- photo lab ---
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError(tr('Please choose an image file.', 'Bitte eine Bilddatei wählen.'));
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setUploadError(tr('That image is too large (max. 20 MB).', 'Das Bild ist zu groß (max. 20 MB).'));
      return;
    }
    setUploadError(null);
    setAnalysis(null);
    setAnalysisOk(false);
    setAnalysisSaved(false);
    setVideoStatus({ status: 'idle' });
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
    setUploadedImage(await downscaleImage(dataUrl));
  };

  const handleAnalyze = async () => {
    if (!uploadedImage) return;
    playSFX('click');
    setAnalysis(tr('Analyzing…', 'Analysiere…'));
    setAnalysisOk(false);
    setAnalysisSaved(false);
    const base64 = uploadedImage.split(',')[1];
    const mime = uploadedImage.split(';')[0].split(':')[1] || 'image/jpeg';
    const result = await analyzeMemoryImage(base64, mime);
    setAnalysis(result.text);
    setAnalysisOk(result.ok);
  };

  const saveAnalysisAsMemory = () => {
    if (!analysis || !analysisOk || !uploadedImage) return;
    playSFX('success');
    upsertMemory({
      id: `photo-${uid()}`,
      kind: 'photo',
      decade: currentAudioDecade,
      term: tr('My photo', 'Mein Foto'),
      prompt: tr('What the AI saw in this picture', 'Was die KI in diesem Bild gesehen hat'),
      answer: analysis,
      photo: uploadedImage,
      createdAt: Date.now(),
    });
    setAnalysisSaved(true);
    setToast(tr('Photo memory saved', 'Foto-Erinnerung gespeichert'));
  };

  const handleGenerateVideo = async () => {
    if (!uploadedImage || videoStatus.status === 'generating') return;
    playSFX('click');
    setVideoStatus({ status: 'generating', message: tr('Bringing your picture to life – this takes a few minutes.', 'Erwecke das Bild zum Leben – das dauert ein paar Minuten.') });
    const base64 = uploadedImage.split(',')[1];
    const mime = uploadedImage.split(';')[0].split(':')[1] || 'image/png';
    const result = await generateVeoVideo(
      tr(
        'A nostalgic video that gently brings this photo to life, calm movements, warm atmosphere.',
        'Ein nostalgisches Video, das dieses Foto sanft zum Leben erweckt, ruhige Bewegungen, warme Atmosphäre.'
      ),
      base64,
      mime
    );
    if (result.url) {
      setVideoStatus({
        status: 'done',
        url: result.url,
        message: tr(
          'Done – your photo is moving. This video was made by an AI (Google Veo).',
          'Fertig – dein Foto bewegt sich. Dieses Video hat eine KI erzeugt (Google Veo).'
        ),
      });
    } else {
      const msg =
        result.error === 'under_18'
          ? tr('The AI features (Google Gemini) are only for people aged 18 and over.', 'Die KI-Funktionen (Google Gemini) gibt es erst ab 18 Jahren.')
          : result.error === 'not_configured'
          ? tr('Video generation isn’t turned on in this demo.', 'Video-Generierung ist in diesem Demo nicht aktiv.')
          : result.error === 'timeout'
          ? tr('That took too long. Please try again later.', 'Die Generierung hat zu lange gedauert. Versuch es später noch einmal.')
          : tr('Video generation failed (it needs a Google project with billing enabled).', 'Die Video-Generierung ist fehlgeschlagen (benötigt ein Google-Projekt mit Billing).');
      setVideoStatus({ status: 'error', message: msg });
    }
  };

  // --- exports ---
  const exportText = () => {
    playSFX('click');
    downloadBlob(
      `retromind-${tr('memory-book', 'erinnerungsbuch')}-${todayStamp()}.txt`,
      buildBookText(user, focusDecade, memories, diaryEntry),
      'text/plain;charset=utf-8'
    );
  };
  const exportSessionFile = () => {
    playSFX('click');
    downloadBlob(`retromind-${tr('session', 'sitzung')}-${todayStamp()}.json`, JSON.stringify(exportSession(), null, 2), 'application/json');
  };
  const importSessionFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ok = await importSession(file);
    setToast(ok ? tr('Session loaded', 'Sitzung geladen') : tr('Couldn’t read this file', 'Diese Datei konnte nicht gelesen werden'));
  };
  const printBook = () => {
    playSFX('click');
    window.print();
  };

  // --- time travel announcements (lib/robotVoice, components/YearWelcome) ---
  // A journey: leaving the welcome screen's time machine (straight in, or
  // after the ticket), and every switch of the decade. A reload of an open
  // page is no journey.
  const sawSplashRef = useRef(showSplash);
  // The start of the app says "Welcome back"; a decade switch the year.
  const startTravelRef = useRef(false);
  const landedRef = useRef(false);
  useEffect(() => {
    if (showSplash) {
      sawSplashRef.current = true;
      landedRef.current = false;
      return;
    }
    if (!verified || landedRef.current || !sawSplashRef.current) return;
    landedRef.current = true;
    startTravelRef.current = true;
    // Decided together with the journey, so the year's video already knows
    // it has to wait for the show.
    if (birthYear && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !launchedShowRef.current) setArrivalShow(true);
    launchedShowRef.current = false;
    setTravel((n) => n + 1);
  }, [showSplash, verified]);
  // The order of a time travel (Marco, 2026-11-25: "Die Animationen die bei
  // der Zeitreise passieren, sollen ganz normal kommen, dann die Tafel +
  // Welcome Back und dann erst die Stube"): with name and birthday known, the
  // time circuits come straight out of the welcome screen's white light, so
  // the light opens onto the board, not onto the Stube; the Stube shows once
  // the board and the "Welcome back" are over.
  const launchFromSplash = useCallback(() => {
    if (!verified || !birthYear) return;
    launchedShowRef.current = true;
    setQuickShow(startedToday());
    showSpeaksRef.current = false;
    setArrivalKey((k) => k + 1);
    setArrivalShow(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verified, birthYear]);
  // A new destination is a time journey of its own (Marco, 2026-11-23: "Am
  // besten automatisch eine neue Zeitreise"), once the picking has settled
  // (typing a date changes it digit by digit): the time machine winds back,
  // the time circuits race to the new date (ArrivalShow), the robot voice
  // names the year at the lock-in, and then the Stube is furnished and the
  // music plays in the style of that time.
  const dateSeenRef = useRef(destinationDate);
  const showSpeaksRef = useRef(false);
  const [arrivalKey, setArrivalKey] = useState(0);
  const [warping, setWarping] = useState(0);
  const [quickShow, setQuickShow] = useState(false);
  const arriveFromWarp = useCallback(() => {
    setQuickShow(false);
    showSpeaksRef.current = true;
    setArrivalKey((k) => k + 1);
    setArrivalShow(true);
    setTravel((n) => n + 1);
  }, []);
  useEffect(() => {
    if (dateSeenRef.current === destinationDate) return;
    const t = window.setTimeout(() => {
      dateSeenRef.current = destinationDate;
      if (!verified || showSplash) return;
      setDecadeOverXmas(true);
      // With motion: the pull of the time machine first (components/TimeWarp),
      // the arrival show comes out of its flash. Without: the rewind and the voice.
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setWarping((n) => n + 1);
        return;
      }
      playRewind();
      setTravel((n) => n + 1);
    }, 1200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destinationDate, verified]);
  // The films of the way there load ahead (lib/films.ts).
  useEffect(() => {
    if (verified) wantFilms(destinationDate, user.birthDate);
  }, [verified, destinationDate, user.birthDate]);
  // Room and colours of the Stube follow the destination, but only once its
  // journey has begun (dateSeenRef), so they change behind the time machine.
  useEffect(() => {
    if (!verified || dateSeenRef.current !== destinationDate) return;
    setStubeTime(destinationDate, user.birthDate);
    speedoAt(destinationDate, travelYear);
  }, [destinationDate, user.birthDate, verified, showSplash, warping, travel]);
  // A building block of "Wie war's damals?" is a destination: the time machine
  // goes there right away (no settling time like typing a date), on the
  // birthday's day of that year. False if it is already there.
  const dateIn = (year: number) => {
    const day = /^\d{4}-\d{2}-\d{2}$/.test(user.birthDate) ? user.birthDate.slice(5) : '06-15';
    return `${year}-${day === '02-29' ? '02-28' : day}`;
  };
  const travelToYear = (year: number): boolean => {
    const date = dateIn(year);
    if (date === destinationDate) return false;
    dateSeenRef.current = date;
    setTravelDate(date);
    setDecadeOverXmas(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setWarping((n) => n + 1);
    else {
      playRewind();
      setTravel((n) => n + 1);
    }
    return true;
  };
  useEffect(() => {
    if (!travel) return;
    const atStart = startTravelRef.current;
    startTravelRef.current = false;
    // The show of a new destination speaks itself at its lock-in.
    if (showSpeaksRef.current && !atStart) return;
    if (!atStart && !travelYear) return;
    // Without motion there is no show whose end brings the greeting.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setYouthGreeting(lifeStage(destinationDate, user.birthDate));
    // The start gets its show (components/ArrivalShow), which speaks at its
    // lock-in; without motion, the voice alone.
    if (atStart && birthYear && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // After the gong of the arrival / while the iris opens.
    const t = window.setTimeout(() => (atStart ? announceWelcomeBack(finishGreeting) : announceYear(travelYear!)), 900);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [travel]);
  // Back on the welcome screen, the next start greets again before the music.
  // Not signed in yet (name form): the music doesn't wait for a greeting.
  // If the greeting never comes (show skipped before its lock-in, no sound),
  // the music starts anyway after a while.
  useEffect(() => {
    if (showSplash) {
      setGreetingDone(false);
      return;
    }
    if (greetingDone) return;
    if (!verified) {
      setGreetingDone(true);
      return;
    }
    const t = window.setTimeout(finishGreeting, 14000);
    return () => window.clearTimeout(t);
  }, [showSplash, verified, greetingDone, finishGreeting]);
  // After the landing (once the arrival show is over) the Stube is furnished
  // in the style of the decade you're in (lib/roomEra.ts).
  useEffect(() => {
    setRoomEra(verified && !showSplash && !arrivalShow ? roomDecade || null : null);
  }, [verified, showSplash, arrivalShow, roomDecade]);
  // The year's video, the arrival show's hit fanfare and the Spotify music
  // don't play at the same time. Each of the two reports itself on and off;
  // the music only comes back once neither plays any more (Marco,
  // 2026-10-14: at the start the music played over the video, because the
  // end of the fanfare brought it back while the video was running).
  const pausedForVideoRef = useRef(false);
  const musicRef = useRef(spotify);
  musicRef.current = spotify;
  const [quietFor, setQuietFor] = useState<{ video: boolean; fanfare: boolean }>({ video: false, fanfare: false });
  const videoOn = quietFor.video || quietFor.fanfare;
  // Once the visitor's own music sounds, the landing's beat makes way for it.
  useEffect(() => {
    if (spotify.isPlaying) fadeBeat(2);
  }, [spotify.isPlaying]);
  // It never outlives the landing: with the visitor's music paused, or without
  // a landing after the show, it looped on for good while the player said
  // "paused" and named another song (Marco, 2026-12-25).
  const beatOver = !arrivalShow && !warping && landing.stage === 'off';
  useEffect(() => {
    if (beatOver) endBeat();
  }, [beatOver]);
  const handleYearVideo = useCallback((on: boolean) => setQuietFor((q) => (q.video === on ? q : { ...q, video: on })), []);
  const handleFanfare = useCallback((on: boolean) => setQuietFor((q) => (q.fanfare === on ? q : { ...q, fanfare: on })), []);
  // A moment's grace: the music comes back while the fanfare is still fading
  // out (a soft crossfade), and a closed-then-reopened video doesn't flicker it.
  useEffect(() => {
    if (videoOn || !pausedForVideoRef.current) return;
    const t = window.setTimeout(() => {
      pausedForVideoRef.current = false;
      const sp = musicRef.current;
      if (!sp.isPlaying) sp.togglePlay();
    }, 1500);
    return () => window.clearTimeout(t);
  }, [videoOn]);
  // Pause once while they play, also when the music only starts after them.
  useEffect(() => {
    if (!videoOn || !spotify.isPlaying || pausedForVideoRef.current) return;
    pausedForVideoRef.current = true;
    spotify.togglePlay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoOn, spotify.isPlaying]);

  // --- verification ---
  // Name and birthday come as the first questions of the interview; it
  // carries on right away, and the room opens once it is closed.
  const handleVerified = (name: string, birthDate: string) => {
    setUser((prev) => ({ ...prev, name, birthDate }));
    setVerified(true);
    setProfileEditRequested(false);
    freshArrivalRef.current = true;
    setInterviewOpen('next');
  };
  const closeInterview = () => {
    setInterviewOpen(false);
    setTrainCovers(false);
    refreshInterviewDone();
    if (freshArrivalRef.current) {
      freshArrivalRef.current = false;
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setArrival(true);
    }
  };
  // The phone's back button: from a station into the Stube, out of the train.
  useBackStep('rmPage', verified && !showSplash && phase !== 'intro', goHome);
  useBackStep('rmTrain', verified && !showSplash && !!interviewOpen, closeInterview);
  const openInterview = (where: 'next' | 'overview' = 'next') => {
    playSFX('click');
    setIsSettingsOpen(false);
    setInterviewOpen(where);
  };
  // Is the interview told (as far as it goes)? Then the TV continues the old stops.
  const [interviewDone, setInterviewDone] = useState(false);
  const userRef = useRef(user);
  userRef.current = user;
  const memoriesRef = useRef(memories);
  memoriesRef.current = memories;
  const refreshInterviewDone = useCallback(() => {
    import('./lib/interview')
      .then((m) => {
        const birthYear = /^\d{4}/.test(userRef.current.birthDate) ? Number(userRef.current.birthDate.slice(0, 4)) : null;
        setInterviewDone(!m.nextOpen({ profile: userRef.current, birthYear, answers: m.readAnswers(), memories: memoriesRef.current }));
      })
      .catch(() => {});
  }, []);
  // The app opens in the Stube (Marco, 2026-12-07: "die Stube sollte der
  // Einstiegspunkt sein … alles andere kommt dann, wenn man das auswählt"):
  // the train ride no longer starts by itself on each visit; the green
  // "Als Nächstes" box at the top of the Stube points to it instead.
  useEffect(() => {
    if (verified && !showSplash) refreshInterviewDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verified, showSplash]);

  // Once name and birthday are known (saved on this device or from a Drive
  // backup; the name may also come from the signed-in Google account), there's no need to ask
  // again on every visit; they can be changed in the settings.
  useEffect(() => {
    if (verified || profileEditRequested) return;
    const google = googleAuth.status === 'signed_in';
    const name = (user.name || (google ? googleAuth.user?.name : '') || '').trim();
    const birthDate = user.birthDate || '';
    if (!name || !birthDate) return;
    setUser((prev) => ({ ...prev, name, birthDate }));
    setVerified(true);
    setToast(tr(`Welcome, ${name.split(' ')[0]}!`, `Willkommen, ${name.split(' ')[0]}!`));
  }, [verified, profileEditRequested, googleAuth.status, googleAuth.user, user.name, user.birthDate]);

  const handleEditProfile = () => {
    playSFX('click');
    setIsSettingsOpen(false);
    setProfileEditRequested(true);
    setVerified(false);
  };

  // --- Google account ---
  const handleGoogleSignIn = () => {
    playSFX('click');
    googleAuth.signIn();
  };
  const handleGoogleSignOut = () => {
    playSFX('click');
    googleAuth.signOut();
  };

  // --- Spotify account ---
  const handleSpotifySignIn = () => {
    playSFX('click');
    // Signing in to Spotify means wanting its music too.
    setConsent('spotify', true);
    spotifyAuth.signIn();
  };
  const handleSpotifySignOut = () => {
    playSFX('click');
    spotifyAuth.signOut();
  };

  // Music to the topic (Marco, 2026-10-07): signed in with Spotify, opening
  // a music word (a hit, a band) plays its song; closing it goes back to the
  // decade's music. Switch: "Musik zum Thema" in the player panel.
  const spotifyApi = useSpotifyApi();
  const autoTheme = useAutoTheme();
  const spotifyRef = useRef(spotify);
  spotifyRef.current = spotify;
  const themeWord = selectedWord
    ? DECADES_DB[selectedWord.decade]?.buzzwords.find((b) => b.id === selectedWord.id && b.category === 'music') ?? null
    : null;
  useEffect(() => {
    if (!themeWord || !spotifyApi || !autoTheme || !spotifyRef.current.allowed) return;
    // Something picked in the search keeps playing.
    const picked = spotifyRef.current.special;
    if (picked && !picked.auto) return;
    let live = true;
    findTrack(themeWord.song ?? themeWord.term, themeWord.song ? undefined : currentAudioDecade).then((hit) => {
      if (live && hit) spotifyRef.current.playUri(hit, true);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeWord?.id, spotifyApi, autoTheme]);
  useEffect(() => {
    if (!themeWord && spotifyRef.current.special?.auto) spotifyRef.current.backToTheme();
  }, [themeWord]);

  // --- render helpers ---
  // Treat an inconclusive ping the same as "not configured": if we can't
  // confirm the AI server is reachable, offering buttons that then fail with
  // a confusing "try again" error is worse than showing the honest demo notice.
  const aiOff = aiAvailability !== 'available';
  const isAnswered = (id: string) => !!memoryFor(id);


  // The music controls (Marco, 2026-10-06): a panel over the lower half of
  // the screen. Since 2026-10-18 it has no button of its own any more; it
  // opens from the control panel behind the handle at the right edge.
  const decadeMusicName = spotify.youthLabel ?? tr(
    `Music of the ${Number(currentAudioDecade) >= 2000 ? currentAudioDecade : currentAudioDecade.slice(2)}s`,
    `Musik der ${Number(currentAudioDecade) >= 2000 ? currentAudioDecade : currentAudioDecade.slice(2)}er`
  );
  // Back / play / next and the song: in the bottom row between "Nach oben"
  // and the help, and at the top of the control panel (components/MusicMini).
  const musicMini = spotify.allowed
    ? (variant: 'bar' | 'float') => (
        <MusicMini
          variant={variant}
          title={spotify.songTitle}
          songUri={spotify.songUri}
          source={decadeMusicName}
          playing={spotify.isPlaying}
          ready={spotify.isReady}
          canSkip={spotify.canSkip}
          onPrev={() => { playSFX('click'); spotify.playPrevious(); }}
          onToggle={() => { playSFX('click'); spotify.togglePlay(); }}
          onNext={() => { playSFX('click'); spotify.playNext(); }}
          status={spotify.status}
        />
      )
    : null;
  const musicDock = spotify.allowed ? (
    <MusicDock
      ticker={false}
      hideKnob
      title={spotify.songTitle}
      songUri={spotify.songUri}
      source={decadeMusicName}
      playing={spotify.isPlaying}
      ready={spotify.isReady}
      stalled={spotify.stalled}
      onRetry={() => { playSFX('click'); spotify.retry(); }}
      canSkip={spotify.canSkip}
      onPrev={() => { playSFX('click'); spotify.playPrevious(); }}
      onToggle={() => { playSFX('click'); spotify.togglePlay(); }}
      onNext={() => { playSFX('click'); spotify.playNext(); }}
      muted={muted}
      onToggleMute={() => { playSFX('click'); toggleMuted(); }}
      onOpenChange={() => playSFX('click')}
      extras={{
        status: spotify.status,
        signedIn: spotifyApi,
        onSignIn: spotifyAuth.status === 'not_configured' ? undefined : handleSpotifySignIn,
        onSeek: spotify.seek,
        onVolume: spotify.setVolume,
        onPick: (hit) => { playSFX('click'); spotify.playUri(hit); },
        special: spotify.special,
        themeName: decadeMusicName,
        onBackToTheme: () => { playSFX('click'); spotify.backToTheme(); },
        themeHint: tr('Open a music term and its song plays.', 'Öffnest du einen Musik-Begriff, läuft sein Song.'),
      }}
    />
  ) : null;
  // On the Stube the menu sits in the ticker at the bottom instead of the
  // handle at the right edge, so nothing lies over the cards (2026-12-06).
  const albumHome = album && verified && !showSplash && phase === 'intro';
  // Gegenwart and Radio in the bar light up while their area of the Stube is open.
  const albumTabShown: AlbumTab = albumTab !== 'home' ? albumTab : stubeArea === 'calendar' ? 'today' : stubeArea === 'radio' ? 'radio' : 'home';
  // On the Stube the music shows above the bar once a song is loaded (Marco, 2026-12-21).
  // During the slow dissolve the Stube keeps its bars, so nothing pops.
  const onTrain = interviewOpen && trainCovers;
  const musicAboveTabs = albumHome && !onTrain;
  // The idling engine in the Stube (lib/stubeEngine.ts): only in the room
  // itself, after the start is over, and quieter while music plays.
  const engineRuns = albumHome && albumTab === 'home' && !onTrain && greetingDone && !arrivalShow && !warping;
  useEffect(() => setEngineScene(engineRuns, spotify.isPlaying || landing.stage !== 'off'), [engineRuns, spotify.isPlaying, landing.stage]);
  useEffect(() => () => setEngineScene(false, false), []);
  const menuInTicker = !album && warm && verified && !showSplash && phase === 'intro' && !onTrain;

  return (
    <div className={`rm-app min-h-screen px-4 md:px-8 max-w-6xl mx-auto text-retro-ink ${albumHome ? (spotify.isPlaying || spotify.songTitle ? 'pt-4 pb-48' : 'pt-4 pb-36') : warm ? 'pt-16 pb-24' : 'pb-16'} ${menuInTicker || albumHome ? 'rm-no-handle' : ''}`}>
      <BootOverlay />
      <LeaveGuard active={phase === 'intro' && !interviewOpen} />
      <CrtOverlay />
      <ChristmasDeco />
      {verified && !showSplash && <AmbientLife />}
      {/* All controls behind one handle at the right edge, halfway down
          (Marco, 2026-10-18); on the welcome screen too, so sound and
          language can be set before the first note. */}
      {/* While the panel is open the handle stays, docked to its edge, and
          closes it again with one tap (Marco, 2026-12-08). */}
      {!isHelpOpen && !isGuestChatOpen && !menuInTicker && !(albumHome && !onTrain) && (
        <ControlHandle open={isSettingsOpen} hasNews={unseenNews} chatNews={verified && chatUnread} onOpen={() => { playSFX('click'); setIsSettingsOpen(true); }} onClose={closeSettingsWithSfx} />
      )}
      {warm && !albumHome && !showSplash && verified && <WarmTopBar phase={phase} onHome={goToStube} onAdvent={openAdvent} />}
      {showSplash && <SplashScreen destinationDate={destinationDate} onDestinationChange={setTravelDate} onLaunch={launchFromSplash} onReveal={() => setMenuRevealed(true)} onStart={() => setShowSplash(false)} />}
      {/* Off-screen, always mounted: autoplays the era's real Spotify
          playlist in the background once the first tap/click unlocks audio
          (see useSpotifyBackground) — invisible by design, controlled from
          the player bar at the bottom centre (spotifyBar below) and the
          Settings modal (Spotify exposes no volume control we could put
          here). */}
      {/* Spotify swaps the ref'd element for its own iframe (dropping our
          classes), so the hiding sits on a wrapper around it. */}
      <div aria-hidden="true" className="spotify-host">
        <div ref={spotify.containerRef} />
      </div>
      {/* Asked on the welcome screen first; anyone who left that switch alone
          gets this card once they are through the name form, not in it. */}
      {!showSplash && verified && <MusicConsentBanner />}

      {verified && !albumHome && (!warm || phase === 'intro') && <Header compact={phase !== 'intro'} onHome={goToStube} />}
      {albumHome && (
        <AlbumHeader
          name={user.name}
          year={travelYear}
          hasNews={unseenNews || chatUnread}
          onMenu={() => { playSFX('click'); setAlbumMenuOpen(true); }}
          onAdvent={openAdvent}
        />
      )}
      {/* Gaming at the top left, Timetravel at the top right (on the album
          home Gaming stays right; Retro Warm has both in its top strip). */}
      {verified && !showSplash && !warm && <GamingCorner left={!albumHome} />}
      {verified && !showSplash && !warm && !albumHome && <TimetravelCorner />}
      {verified && !showSplash && !warm && <AdventCorner onOpen={openAdvent} />}
      {/* RetroMind Timetravel over this page, with the time tunnel (2026-12-14). */}
      {verified && <TimetravelPortal music={musicMini?.('float')} fromYear={travelYear} />}
      {verified && <TimetravelPortal kind="gaming" fromYear={travelYear} />}
      {/* Coming out of the time machine: the dark clock room opens from the
          middle onto the app (after "Set the clock" on the ticket). */}
      {arrival && (
        <div
          aria-hidden="true"
          className="rm-iris-dark rm-night-room rm-iris-open"
          style={{ animationDuration: '2400ms', animationTimingFunction: 'cubic-bezier(0.45, 0, 0.25, 1)' }}
          onAnimationEnd={() => setArrival(false)}
        />
      )}

      {warping > 0 && <TimeWarp key={warping} year={travelYear} onFlash={arriveFromWarp} onDone={() => setWarping(0)} />}
      {arrivalShow && (
        <ArrivalShow
          key={arrivalKey}
          birthDate={destinationDate}
          year={travelYear}
          decade={String(Math.min(2020, Math.max(1960, Math.floor(travelYear / 10) * 10)))}
          onLock={() => {
            // The room takes the screen behind the show, if it is what comes next.
            if (album && verified && phase === 'intro' && albumTab === 'home' && !interviewOpen && !lifeLineOpen && !lifeQuiz && !albumMenuOpen && !isSettingsOpen && !isChatOpen && !isGuestChatOpen) prepareLanding(quickShow);
            if (showSpeaksRef.current) announceYear(travelYear);
            else announceWelcomeBack(finishGreeting);
          }}
          onFade={startLights}
          onDone={() => {
            showSpeaksRef.current = false;
            setArrivalShow(false);
            setYouthGreeting(lifeStage(destinationDate, user.birthDate));
          }}
          memories={memories}
          onMusic={handleFanfare}
          musicPlaying={spotify.isPlaying || !greetingDone}
          appMusic={spotify.isPlaying}
          quick={quickShow}
        />
      )}
      {youthGreeting && verified && !showSplash && !arrivalShow && !warping && !interviewOpen && phase === 'intro' && landing.stage !== 'dark' && landing.stage !== 'lights' && (
        <YouthGreeting quick={getLanding().stage !== 'off'} stage={youthGreeting} onDone={() => setYouthGreeting(null)} />
      )}
      {toast && (
        <div className="rm-fixed fixed top-16 left-1/2 -translate-x-1/2 z-[95] bg-retro-ink text-white px-5 py-2 font-bold text-sm shadow-lg animate-fadeIn">
          {toast}
        </div>
      )}
      {storageFull && phase !== 'intro' && (
        <div className="rm-fixed fixed bottom-0 left-0 right-0 z-[95] bg-red-700 text-white px-4 py-2 text-sm font-bold flex flex-wrap items-center justify-center gap-3">
          <span>
            {tr(
              "Your browser storage is full — your latest changes aren't saved.",
              'Dein Browser-Speicher ist voll — deine letzten Änderungen werden nicht gespeichert.'
            )}
          </span>
          <button
            onClick={exportSessionFile}
            className="underline font-bold uppercase text-xs shrink-0"
          >
            {tr('Save session (.json)', 'Sitzung sichern (.json)')}
          </button>
        </div>
      )}

      {isFeedbackOpen && (
        <FeedbackModal
          onDismiss={() => setIsFeedbackOpen(false)}
          onCloseClick={closeFeedbackWithSfx}
        />
      )}

      {albumMenuOpen && (
        <AlbumMenu
          name={user.name}
          googleStatus={googleAuth.status}
          googleUser={googleAuth.user}
          onGoogleSignIn={handleGoogleSignIn}
          fontScale={fontScale}
          onFontScale={(n) => { playSFX('click'); setFontScale(n); }}
          musicPlaying={spotify.isPlaying}
          onOpenMusic={() => { playSFX('click'); setAlbumMenuOpen(false); openMusicDock(); }}
          hasNews={unseenNews}
          onWhatsNew={() => { playSFX('click'); setAlbumMenuOpen(false); setIsWhatsNewOpen(true); setUnseenNews(false); }}
          onHelp={() => { playSFX('click'); setAlbumMenuOpen(false); setIsChatOpen(false); setIsGuestChatOpen(false); setIsHelpOpen(true); }}
          onFeedback={() => { playSFX('click'); setAlbumMenuOpen(false); setIsFeedbackOpen(true); }}
          onTimetable={verified ? () => { setAlbumMenuOpen(false); openInterview('overview'); } : undefined}
          onLifeLine={verified ? () => { playSFX('click'); setAlbumMenuOpen(false); setLifeLineOpen(true); } : undefined}
          onTimetravel={verified ? () => { playSFX('click'); setAlbumMenuOpen(false); openTimetravel(); } : undefined}
          onGuestChat={verified ? () => { playSFX('click'); setAlbumMenuOpen(false); setIsHelpOpen(false); setChatWith(null); setIsGuestChatOpen(true); } : undefined}
          chatNews={chatUnread}
          onAllSettings={() => { playSFX('click'); setAlbumMenuOpen(false); setIsSettingsOpen(true); }}
          onClose={() => { playSFX('click'); setAlbumMenuOpen(false); }}
        />
      )}
      {isSettingsOpen && (
        <SettingsModal
          fontScale={fontScale}
          onFontScaleChange={(n) => { playSFX('click'); setFontScale(n); }}
          currentDecade={roomDecade}
          childhoodDecade={focusDecade}
          onDecadeChange={(d) => { playSFX('click'); setTravelDate(moveToDecade(destinationDate, d)); }}
          isSpotifyReady={spotify.isReady}
          isSpotifyPlaying={spotify.isPlaying}
          onToggleSpotify={() => { playSFX('click'); spotify.togglePlay(); }}
          spotifyAllowed={spotify.allowed}
          onOpenWhatsNew={() => { playSFX('click'); setIsSettingsOpen(false); setIsWhatsNewOpen(true); setUnseenNews(false); }}
          onBackToWelcome={showSplash ? undefined : () => { playSFX('click'); setIsSettingsOpen(false); setMenuRevealed(false); setShowSplash(true); }}
          hasUnseenNews={unseenNews}
          userName={user.name}
          userBirthDate={user.birthDate}
          profile={user}
          onProfileChange={(patch) => setUser((prev) => ({ ...prev, ...patch }))}
          onEditProfile={showSplash || !verified ? undefined : handleEditProfile}
          googleStatus={googleAuth.status}
          googleUser={googleAuth.user}
          onGoogleSignIn={handleGoogleSignIn}
          onGoogleSignOut={handleGoogleSignOut}
          spotifyStatus={spotifyAuth.status}
          spotifyUser={spotifyAuth.user}
          onSpotifySignIn={handleSpotifySignIn}
          onSpotifySignOut={handleSpotifySignOut}
          aboveSplash={showSplash}
          controls={
            <ControlCenter
              phase={verified && !showSplash ? phase : null}
              onSelectStop={(p) => {
                setIsSettingsOpen(false);
                if (p === phase) return;
                if (p === 'intro') goHome();
                else {
                  setResumeTarget(null);
                  goTo(p);
                }
              }}
              music={!showSplash && verified ? musicMini?.('float') : undefined}
              onOpenMusic={() => { playSFX('click'); setIsSettingsOpen(false); openMusicDock(); }}
              onOpenCompanion={verified && !showSplash && phase !== 'intro' ? () => { playSFX('click'); setIsSettingsOpen(false); setIsHelpOpen(false); setIsChatOpen((v) => !v); } : undefined}
              companionOpen={isChatOpen}
              onFeedback={() => { playSFX('click'); setIsSettingsOpen(false); setIsFeedbackOpen(true); }}
              onOpenGuestChat={verified ? () => { playSFX('click'); setIsSettingsOpen(false); setIsHelpOpen(false); setChatWith(null); setIsGuestChatOpen(true); } : undefined}
              onOpenLifeLine={verified && !showSplash ? () => { playSFX('click'); setIsSettingsOpen(false); setLifeLineOpen(true); } : undefined}
              onOpenInterview={verified && !showSplash ? () => openInterview('overview') : undefined}
              onOpenHelp={() => { playSFX('click'); setIsSettingsOpen(false); setIsChatOpen(false); setIsGuestChatOpen(false); setIsHelpOpen(true); }}
              guestChatNews={chatUnread}
            />
          }
          onDismiss={() => setIsSettingsOpen(false)}
          onCloseClick={closeSettingsWithSfx}
        />
      )}


      {isWhatsNewOpen && (
        <Suspense fallback={null}>
          <WhatsNewModal
            aboveSplash={showSplash}
            onDismiss={() => setIsWhatsNewOpen(false)}
            onCloseClick={() => { playSFX('click'); setIsWhatsNewOpen(false); }}
          />
        </Suspense>
      )}

      {verified && lifeQuiz && (
        <Suspense fallback={null}>
          <LifeQuiz
            birthYear={birthYear}
            memories={memories}
            onSave={upsertMemory}
            startWith={typeof lifeQuiz === 'string' ? lifeQuiz : undefined}
            onClose={() => setLifeQuiz(null)}
            onTravel={(y) => travelToYear(y)}
            onOpenLine={() => setLifeLineOpen(true)}
          />
        </Suspense>
      )}
      {verified && lifeLineOpen && (
        <Suspense fallback={null}>
          <LifeLine
            birthYear={birthYear}
            memories={memories}
            onSave={upsertMemory}
            onClose={() => setLifeLineOpen(false)}
            onTravel={(y) => travelToYear(y)}
            onAsk={(id) => setLifeQuiz(id ?? true)}
          />
        </Suspense>
      )}

      {(!verified || interviewOpen) && (
        <Suspense fallback={verified && !freshArrivalRef.current ? null : <div className="rm-night-room fixed inset-0 z-[700]" />}>
          <Interview
            boarding={verified && !freshArrivalRef.current}
            onCovering={(covers) => {
              setTrainCovers(covers);
              // Boarded from the photo album: put it away unseen, so getting off leads into the room.
              if (covers) closeStubeArea();
            }}
            key={verified ? 'in' : 'gate'}
            profile={user}
            onProfile={(patch) => setUser((prev) => ({ ...prev, ...patch }))}
            memories={memories}
            onSaveMemory={upsertMemory}
            onRemoveMemories={(ids) => setMemories((prev) => prev.filter((m) => !ids.includes(m.id)))}
            verified={verified}
            onVerified={handleVerified}
            googleStatus={googleAuth.status}
            googleUser={googleAuth.user}
            onGoogleSignIn={handleGoogleSignIn}
            onClose={closeInterview}
            onTravelYear={(y) => travelToYear(y)}
            startWithOverview={interviewOpen === 'overview'}
            revealed={menuRevealed || !showSplash}
          />
        </Suspense>
      )}
      {!verified ? null : (
        <>
          {phase !== 'intro' && (
            <JourneyBar
              phase={phase}
              warm={warm}
              crumb={phase === 'exploration' && exploreSparte ? { label: sparteLabel(exploreSparte), onUp: () => { playSFX('click'); setExploreSparte(null); window.scrollTo({ top: 0, behavior: 'smooth' }); } } : undefined}
              onSelect={(p) => { if (p === 'intro') goHome(); else if (p !== phase) goTo(p); }}
            />
          )}
          {/* "Next: …" in a green frame right above "Welcome to the year …" (Marco, 2026-12-08). */}
          {!albumHome && !showSplash && (
            <div className="rm-nextstep-slot no-print">
              <Suspense fallback={null}>
                <NextStep
                  profile={user}
                  memories={memories}
                  dailyAnswered={memories.some((m) => m.id === dailyMemoryId())}
                  onTrain={() => openInterview('next')}
                  onAdvent={() => { playSFX('click'); void import('./lib/advent').then((m) => { m.showTodaysDoor(); openAdvent(); }); }}
                  onDaily={openDailyQuestion}
                  onRiddle={openRiddle}
                  onBook={() => { playSFX('click'); setLifeLineOpen(true); }}
                  date={destinationDate}
                />
              </Suspense>
            </div>
          )}
          {!albumHome && <YearWelcome year={travelYear} date={destinationDate} travel={travel} onPlayingChange={handleYearVideo} />}
          {musicDock}
          {!albumHome && <BackToTop warm={warm} hidden={isChatOpen} onClick={() => playSFX('click')} />}
          {/* What's playing, between "Nach oben" and the "?" help (Marco, 2026-10-18). */}
          {!showSplash && musicMini && !isChatOpen && (!musicAboveTabs || spotify.isPlaying || !!spotify.songTitle) && (
            <div className={`rm-bottom-music rm-fixed no-print ${musicAboveTabs ? 'is-above-tabs' : ''}`}>{musicMini('float')}</div>
          )}
          {/* Questions about the app: the AI help at the very bottom right. */}
          <HelpBot
            app="zeitreise"
            open={isHelpOpen}
            // No round "?" any more: the help opens from the side panel (2026-12-06).
            hidden
            onOpenChange={(o) => { setIsHelpOpen(o); if (o) { setIsChatOpen(false); setIsGuestChatOpen(false); } }}
            onSound={() => playSFX('click')}
          />
          {/* Writing with the other guests (Marco, 2026-10-19). */}
          <GuestChat
            app="zeitreise"
            open={isGuestChatOpen}
            openWith={chatWith}
            suggestedName={user.name}
            onClose={() => setIsGuestChatOpen(false)}
            onSound={() => playSFX('click')}
          />

          {phase !== 'intro' && (
            <>
              <ChatBot isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} playSFX={playSFX} disabled={aiOff} />
            </>
          )}

          {stage.current.moves > 0 && <div key={`sheen-${stage.current.moves}`} aria-hidden="true" className={`rm-stop-sheen is-${stage.current.dir}`} />}
          <div id="rm-stage" key={phase} className={`rm-stage is-${stage.current.dir}`}>
          {/* A corner of the Stube above every station (components/StationCorner.tsx). */}
          {phase !== 'intro' && <StationCorner phase={phase} warm={warm} />}

          {albumHome && albumTab === 'timetravel' && <AlbumTimetravel />}
          {phase === 'intro' && !(albumHome && (albumTab === 'arcade' || albumTab === 'timetravel')) && (
            <IntroPhase
              yearCard={<YearWelcome year={travelYear} date={destinationDate} travel={travel} onPlayingChange={handleYearVideo} />}
              travelYear={travelYear}
              onAdvent={openAdvent}
              resumeTarget={resumeTarget}
              memoriesCount={memories.length}
              onStart={() => openInterview()}
              onResume={interviewDone ? resumeJourney : () => openInterview()}
              onOpenInterview={(where) => openInterview(where)}
              profile={user}
              onReset={handleResetJourney}
              focusDecade={focusDecade}
              onSelectGalleryItem={selectGalleryItem}
              diaryWritten={diaryEntry.trim().length > 0}
              onOpenStage={openStage}
              onOpenSparte={openSparte}
              userName={user.name}
              birthYear={birthYear}
              memories={memories}
              onSaveMemory={upsertMemory}
              onTravelYear={(y) => { playSFX('click'); travelToYear(y); }}
              // The speedometer in the Stube at 88: a year of one's choice, its films loaded ahead.
              jump={{
                now: travelYear,
                birthYear,
                surprise: () => pickNextYear(birthYear, travelYear),
                ready: (y) => wantFilms(dateIn(y), user.birthDate),
                go: travelToYear,
              }}
              onOpenLifeLine={() => { playSFX('click'); setLifeLineOpen(true); }}
              showTimetravel={verified && !showSplash}
              onGuestChat={verified ? () => { playSFX('click'); setChatWith(null); setIsGuestChatOpen(true); } : undefined}
              chatUnread={chatUnread}
              musicPlaying={spotify.isPlaying}
              travel={{
                value: destinationDate,
                chosen: isTravelDate(travelDate),
                onChange: (d) => { playSFX('click'); setTravelDate(d); },
                onReset: () => { playSFX('click'); setTravelDate(null); },
                childhoodDecade: focusDecade,
                resetLabel: sweetSixteenOf(user.birthDate)
                  ? tr('Back to today when you were 16', 'Zurück zu heute, als du 16 warst')
                  : isTravelDate(user.birthDate)
                  ? tr('Back to your birthday', 'Zurück zu deinem Geburtstag')
                  : tr('Back to 30 Dec 1989', 'Zurück zum 30.12.1989'),
              }}
            />
          )}

          {phase === 'onboarding' && (
            <OnboardingPhase
              user={user}
              onUserChange={setUser}
              onToggleInterest={toggleInterest}
              onSubmit={handleOnboarding}
              onBack={goHome}
            />
          )}

          {phase === 'induction' && (
            <InductionPhase
              focusDecade={focusDecade}
              birthDate={user.birthDate}
              onSelectGalleryItem={selectGalleryItem}
              onContinue={() => goTo('exploration')}
              onBack={() => goTo('onboarding')}
            />
          )}

          {phase === 'exploration' && (
            <ExplorationPhase
              aiOff={aiOff}
              uploadedImage={uploadedImage}
              uploadError={uploadError}
              analysis={analysis}
              analysisOk={analysisOk}
              analysisSaved={analysisSaved}
              videoStatus={videoStatus}
              onImageUpload={handleImageUpload}
              onClearImage={clearUploadedImage}
              onAnalyze={handleAnalyze}
              onSaveAnalysis={saveAnalysisAsMemory}
              onGenerateVideo={handleGenerateVideo}
              focusDecade={focusDecade}
              userCategories={userCategories}
              clickedBuzzwords={clickedBuzzwords}
              memoriesCount={memories.length}
              isAnswered={isAnswered}
              onOpenBuzzword={openBuzzword}
              sparte={exploreSparte}
              onSparteChange={setExploreSparte}
              onPlaySong={spotify.allowed ? (hit) => { playSFX('click'); spotify.playUri(hit); } : undefined}
              onBack={() => goTo('induction')}
              onNext={() => goTo('diary')}
            />
          )}

          {phase === 'diary' && (
            <DiaryPhase
              memoriesCount={memories.length}
              diaryEntry={diaryEntry}
              onDiaryChange={setDiaryEntry}
              onBack={() => goTo('exploration')}
              onNext={() => goTo('book')}
            />
          )}

          {phase === 'book' && (
            <BookPhase
              user={user}
              focusDecade={focusDecade}
              memories={memories}
              diaryEntry={diaryEntry}
              onPrint={printBook}
              onExportText={exportText}
              onExportSession={exportSessionFile}
              onImportSession={importSessionFile}
              onBack={() => goTo('diary')}
              onNext={() => goTo('finish')}
            />
          )}

          {phase === 'finish' && (
            <FinishPhase
              userName={user.name}
              memoriesCount={memories.length}
              onViewBook={() => goTo('book')}
              onRestart={handleResetJourney}
            />
          )}
          </div>
          {albumHome && !onTrain && (
            <AlbumTabBar
              active={albumTabShown}
              todayLeft={todayLeft}
              onTab={(t) => {
                playSFX('click');
                if (t === 'today' || t === 'radio') {
                  // Gegenwart and Radio are things in the Stube: open them right there.
                  setAlbumTab('home');
                  window.scrollTo({ top: 0 });
                  const area = t === 'today' ? 'calendar' : 'radio';
                  window.setTimeout(() => openStubeArea(area), albumTab === 'home' ? 0 : 120);
                } else if (t === 'timetravel') {
                  // Future starts the journey right away (Marco, 2026-12-21),
                  // with the time jump over the Stube; no stop on a page first.
                  openTimetravel();
                } else if (t === 'arcade') {
                  // Spielhalle goes straight into the arcade too (Marco,
                  // 2026-12-21: "ohne irgendwelche Zwischenschritte").
                  openGaming();
                } else {
                  if (t === 'home') closeStubeArea();
                  setAlbumTab(t);
                  window.scrollTo({ top: 0 });
                }
              }}
            />
          )}
          {phase === 'intro' && !albumHome && (
            <RetroTicker
              warm={warm}
              focusDecade={focusDecade}
              onMenu={menuInTicker ? () => { playSFX('click'); setIsSettingsOpen(true); } : undefined}
              menuNews={unseenNews || chatUnread}
            />
          )}

          {selectedGalleryItem && (
            <GalleryDetailModal
              item={selectedGalleryItem}
              onDismiss={() => setSelectedGalleryItem(null)}
              onCloseClick={closeGalleryItemWithSfx}
            />
          )}

          {selectedWord && (
            <BuzzwordModal
              word={selectedWord}
              isGenerating={isGenerating}
              answerDraft={answerDraft}
              onAnswerChange={setAnswerDraft}
              isExistingMemory={!!memoryFor(selectedWord.id)}
              onSave={saveBuzzwordAnswer}
              onDismiss={closeBuzzwordModal}
              onCloseClick={closeBuzzwordModalWithSfx}
              perspective={perspective}
              isGeneratingPerspective={isGeneratingPerspective}
              perspectiveDraft={perspectiveDraft}
              onPerspectiveAnswerChange={setPerspectiveDraft}
              isPerspectiveSaved={!!perspectiveFor(selectedWord.id)}
              onOpenPerspective={openPerspective}
              onSavePerspective={savePerspectiveAnswer}
            />
          )}

        </>
      )}
      <footer className="no-print relative z-10 mt-12 text-center text-xs text-retro-tan">
        {warm && <p className="text-sm text-retro-brown mb-2">{tr('Made with ♥ for everyone who loves to look back', 'Mit ♥ gemacht für alle, die gern zurückdenken')}</p>}
        <a href={PRIVACY_URL} className="underline rm-tap">{tr('Privacy', 'Datenschutz')}</a>
        {' · '}
        <a href={IMPRINT_URL} className="underline rm-tap">{tr('Legal notice', 'Impressum')}</a>
      </footer>
    </div>
  );
};

export default App;
