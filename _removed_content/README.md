# Entfernte Inhalte

Hier liegen Teile der App, die aus der Oberfläche genommen wurden, damit sie
bei Bedarf wieder eingesetzt werden können. Nichts in diesem Ordner wird
gebaut oder ausgeliefert.

- `Header.tsx`: der frühere Kopfbereich mit der großen Text-Überschrift
  „RetroMind“ (entfernt am 2026-10-03, ersetzt durch das Logo-Bild
  `public/retromind-logo-header.webp`).
- `retromind-logo-clear.webp`: das kleine freigestellte Logo, das kurz in
  der Willkommens-Karte stand (entfernt am 2026-10-03, das Logo steht jetzt
  im Kopfbereich).
- `SettingsFeedback.tsx.txt`: der Feedback-Abschnitt aus den Einstellungen der
  Zeitreise und der Gaming-Edition (entfernt am 2026-10-05, Feedback öffnet
  jetzt über das Briefsymbol direkt auf der Startseite bzw. in der Kopfleiste).
- `PowerOn.tsx.txt`, `power-on-intro.css.txt`, `diesel-start.mp3`: das frühere
  Einschalt-Intro der Gaming-Edition mit Power-Knopf vor der Betonwand,
  Einsaug-Wirbel, Boot-Logo mit Diesel-Startgeräusch und „PRESS START“-
  Titelbild mit C64-Melodie (entfernt am 2026-10-05, ersetzt durch den
  Eingang mit Graffiti-Tür in `gaming/components/Entrance.tsx`). Der
  Abspiel-Code für Diesel und Titelmelodie steht in `gaming/lib/chiptune.ts`
  vor PR #99 in der Git-Historie.
- `Entrance-graffiti-tuer.tsx.txt`, `entrance-graffiti-tuer.css.txt`: der
  Gaming-Eingang mit gezeichneter, kaputter Graffiti-Holztür vor der
  Betonwand (entfernt am 2026-10-05, ersetzt durch Marcos Bild der
  „Arcade Hallen“).
- `ambient-pad.ts.txt`: die leise Akkord-Musik mit Spieluhr-Tönen vor dem
  Gaming-Eingang (entfernt am 2026-10-05, ersetzt durch die Straßengeräusche
  mit Menschenmenge, Sirenen und Rauferei).
- `SplashScreen-funken-explosion.tsx.txt`, `splash-explosion.css.txt`: der
  frühere „Let's go!“-Knopf des Willkommens-Bildschirms mit Funken-Explosion,
  Druckwelle und Knall (entfernt am 2026-10-05, ersetzt durch Gong und weiße
  Überblendung).
- `useSpotifyBackground-back-to-back-intro.ts.txt`: der Spotify-Hook der
  Zeitreise mit dem festen Auftakt „Back to Back“ von Pretty Maids (gut 45
  Sekunden, Track `5t70MlkURJ4JXbkfFtEqKr`) vor der Dekaden-Musik (entfernt
  am 2026-10-05 auf Marcos Wunsch, jetzt startet gleich ein zufälliges Lied
  der Dekade).
- `SpotifyBar-leiste.tsx.txt`, `spotify-leiste.css.txt`: die offene
  Spotify-Leiste ganz unten in der Mitte mit Zurück, Play/Pause, Weiter und
  Songtitel (PR #124, entfernt am 2026-10-06 auf Marcos Wunsch, ersetzt durch
  das kleine schwarz-blaue Metall-Symbol, das die Musiksteuerung als Panel
  über die halbe Seite öffnet).
- `ExplorationPhase-vor-mehr-luft.tsx.txt`: die Station „Erkunden“ vor dem
  ruhigeren Umbau (entfernt am 2026-10-06 auf Marcos Wunsch „mehr Luft zum
  Atmen“): in Klassisch/Nachtschicht alle Jahrzehnte auf einmal und das
  Memory-Labor ganz oben, in Retro Warm Karten mit Kategorie-Etikett und
  großem „+ Erinnern“-Knopf sowie ein zusätzlicher Fortschrittskasten.
- `Header-gross-auf-jeder-seite.tsx.txt`: der Kopf mit großem Logo und
  Unterzeile, der in Klassisch/Nachtschicht auf jeder Station stand (seit
  2026-10-06 nur noch auf der Startseite groß, unterwegs klein).
- `ExplorationPhase-ein-jahrzehnt.tsx.txt`: „Erkunden“ mit Jahrzehnt-Knöpfen
  und allen Stichworten eines Jahrzehnts auf einer Seite (PR #134, ersetzt am
  2026-10-06 durch Sparten zum Antippen auf Marcos Wunsch).
- `pacman-lane.css.txt`: Pac-Man, der mit Geist in einer festen Reihe unten
  durch die Gaming-Halle lief (PR #141/#142, ersetzt am 2026-10-07 durch den
  frei übers Bild wandernden Pac-Man auf Marcos Wunsch).
- `IntroPhase-gaming-knopf.tsx.txt`: der dunkle Knopf „🕹️ Neu: RetroMind –
  Gaming“ auf der Startseite der Zeitreise (PR #54, ersetzt am 2026-10-07
  durch den Holzwegweiser „To the gaming zone“ auf Marcos Wunsch).
- `street-ambience.ts.txt`: die Straße vor der Gaming-Halle (murmelnde und
  rufende Menge, Polizeisirenen, Rauferei; PR #105, seit PR #156 mit dem
  gedämpften Metal aus der Halle). Am 2026-10-07 auf Marcos Wunsch entfernt,
  weil sich die gleichzeitigen Geräusche am Handy störten; vor dem Eingang
  bleibt nur der gedämpfte Bass (`gaming/lib/street.ts`).
- `metal-synth-live.ts.txt` und `hall-wall-synth.ts.txt`: das live im
  Browser erzeugte Metal-Intro der Gaming-Halle (PR #100 bis #155) und der
  dazu passende gedämpfte Bass vor der Tür (PR #156/#157). Am 2026-10-07
  ersetzt, weil die Musik billig klang; jetzt spielt die App vorab
  aufgenommene Dateien (`gaming/lib/metalBand.ts`, `public/gaming/audio/`).
- `admin-link-einstellungen.tsx.txt`: der Link „Adminbereich“ in den
  Einstellungen von Zeitreise und Gaming, nur für Marcos Google-Konto sichtbar
  (PR #160). Am 2026-10-08 auf Marcos Wunsch entfernt: In den Apps soll kein
  Hinweis auf den Adminbereich stehen, er ist nur über `/admin/` erreichbar.
- `arcade-hallen.webp`, `entrance-gluehbirne.tsx.txt` und
  `entrance-gluehbirne.css.txt`: Marcos erstes Eingangsbild der Gaming-Halle
  („Arcade Hallen“, Querformat, PR #102) mit flackernder Leuchtschrift und der
  wackelnden Glühbirne unter dem Vordach. Am 2026-10-08 durch sein neues Bild
  mit dem Buchstabe für Buchstabe leuchtenden ARCADE-Schild ersetzt.
- `enter-knopf.tsx.txt` und `enter-knopf.css.txt`: der ENTER-Knopf im Look
  der Metalltür vor der Gaming-Halle (PR #111). Am 2026-10-08 auf Marcos
  Wunsch entfernt: Jetzt tippt man direkt auf die Tür im Bild.
- `gaming-hallen-werkzeugleisten.tsx.txt`: die zwei Knopfzeilen oben in der
  Gaming-Halle (Insert Coin, Chill-Ecke, Suche, Reiter Oldschool-Perlen,
  Stash, Achievements, Quests sowie Musik, SFX, App und Farbwechsel). Am
  2026-10-08 nach der Gamer-Kritik aufgeräumt: Suche und Insert Coin bleiben
  oben, die Bereiche sind in der Leiste unten, der Rest in den Einstellungen.
- `gaming-entrance-logos/`: das bisherige Eingangsbild der Gaming-Halle
  (Grundbild, sechs ARCADE-Buchstaben, Türflügel) mit Nintendo-, SEGA- und
  Atari-Logos und bekannten Spielfiguren. Am 2026-10-09 durch Marcos neues
  Bild ohne fremde Marken ersetzt.
- `gaming-entrance-figures/`: das Eingangsbild vom Morgen des 2026-10-09
  (ohne Logos, aber noch mit Pac-Man-Geistern, Mario-Pilz und „?“-Block).
  Noch am selben Tag durch Marcos Version mit nur eigenen Pixel-Symbolen
  ersetzt.
- `gaming-covers-wikipedia.ts.txt`: das Laden der Spiele-Cover aus den
  Wikipedia-Artikeln (früher `gaming/lib/covers.ts`, entfernt am 2026-10-09,
  weil die Cover den Spielefirmen gehören). Ersetzt durch eigene
  Pixel-Kacheln in `gaming/components/PixelCover.tsx`. Seit 2026-10-16
  wieder in Gebrauch als `gaming/lib/covers.ts`, weil RetroMind nur noch für
  Verwandte und enge Bekannte offen ist.
- `Quiz-cover-ausschnitt.tsx.txt`: das Quiz „Erkennst du das Spiel?“ mit
  Cover-Ausschnitt (entfernt am 2026-10-09). Das Quiz zeigt jetzt eine kurze
  Beschreibung mit geschwärztem Namen.
- `PixelCover-8x8-symbol.tsx.txt`: die erste Version der eigenen
  Pixel-Kacheln (ein gespiegeltes 8×8-Symbol pro Titel, entfernt am
  2026-10-11). Ersetzt durch eigene Pixel-Szenen pro Spiel in
  `gaming/lib/coverArt.ts`.
- `IntroPhase-konten-kaesten.tsx.txt`: die Anmelde-Kästen für Google und
  Spotify auf der Startseite der Zeitreise (entfernt am 2026-10-13). Beide
  Anmeldungen stehen jetzt in den Einstellungen unter „Konten (freiwillig)“.
- `StationPicker-stationswahl.tsx.txt`, `ProgressBar-fortschrittslinie.tsx.txt`
  und `WarmJourneyStepper-stationen.tsx.txt`: die drei verschiedenen
  Fortschrittsanzeigen der Zeitreise (aufklappbare Stationswahl in Klassisch
  und Nachtschicht, dünne Linie am unteren Rand, Stationsleiste in Retro
  Warm; entfernt am 2026-10-14). Ersetzt durch die eine Reiseleiste mit Uhr
  in `components/JourneyBar.tsx`, in allen Designs gleich.
- `VerifyGate-helles-formular.tsx.txt`: das helle Formular für Name und
  Geburtstag (entfernt am 2026-10-14). Jetzt eine Fahrkarte in die
  Vergangenheit im dunklen Uhrenzimmer.
- `SplashScreen-gong-weiss.tsx.txt`: der Willkommensbildschirm mit Gong und
  weißer Blende beim Start (ersetzt am 2026-10-14 durch den Sog der
  Zeitmaschine, der Gong schlägt jetzt bei der Ankunft).
- `BootOverlay-welcome-stimme.tsx.txt`: die dunkle Stimme, die nach dem
  Aufwachen der App „Welcome“ sagte (entfernt am 2026-10-14). Zum Start
  sagt jetzt nur noch die Roboterstimme der Zeitmaschine „Welcome back“
  (`lib/robotVoice.ts`).
- `sfx-mixkit-mp3.ts.txt`: die drei Klick-, Übergangs- und Erfolgsgeräusche
  der Zeitreise als mp3-Dateien von mixkit.co (entfernt am 2026-10-14). Sie
  wurden bei jedem Tippen neu geladen und kamen oft zu spät oder gar nicht.
  Ersetzt durch selbst erzeugte Klänge in `lib/uiSounds.ts`, die sofort
  erklingen.
- `PacmanWander.tsx.txt`: der kleine Pac-Man mit Geist, der durch die
  Gaming-Halle lief (entfernt am 2026-10-15 nach dem Rechtscheck, denn Pac-Man
  und die Geister gehören Bandai Namco). Ersetzt durch einen eigenen
  Mampf-Roboter mit Käfer in `gaming/components/MuncherWander.tsx`.
- `HighscoreBoard-textfeld-kuerzel.tsx.txt`: das einfache Textfeld für die
  drei Buchstaben an den Highscore-Tafeln der Gaming-Minispiele, samt CSS
  (ersetzt am 2026-10-17 durch die Kürzel-Eingabe im Automaten-Stil mit
  ▲/▼ je Zeichen, `components/InitialsPicker.tsx`).
- `InitialsCloudAsk-kuerzel-cloud.tsx.txt`: die eigene Cloud-Abfrage fürs
  Kürzel („Soll hier auch MAR gelten?“) samt `hooks/useInitialsCloud.ts`
  und CSS (entfernt am 2026-10-17, PR #232: das Kürzel gleicht sich jetzt
  wie alle Daten über `lib/sync.ts` ab, mit der einen gemeinsamen Frage
  beim ersten Abgleich).
- Steuerung hinter dem Griff am rechten Rand (entfernt am 2026-10-18): die
  Konten-Pillen mit Feedback unten links (`AccountControls-steuerung-griff.tsx.txt`,
  `GoogleAuthControl-steuerung-griff.tsx.txt`,
  `SpotifyAuthControl-steuerung-griff.tsx.txt`), der Lautsprecher-Knopf oben
  rechts (`MuteToggle-steuerung-griff.tsx.txt`), die Kopfleiste mit Knöpfen
  und die untere Navigation von Retro Warm
  (`WarmChrome-leisten-steuerung-griff.tsx.txt`), die mitlaufende Pille der
  Reiseleiste (`JourneyBar-mini-leiste-steuerung-griff.tsx.txt`) sowie in der
  Gaming-Halle die Knöpfe oben (Club verlassen, Feedback, Ton, Zahnrad,
  Zurück zu RetroMind), die Leiste unten und der Guru-Knopf
  (`gaming-kopfknoepfe-dock-guru-steuerung-griff.tsx.txt`). Alles liegt jetzt
  im Fenster hinter dem Griff (`components/ControlHandle.tsx`,
  `gaming/components/ControlHandle.tsx`).
- **Überschrift und „Go back...“-Knopf des Willkommensbildschirms**
  (2026-10-18, `splash-titel-goback-knopf.tsx.txt`): „Welcome to RetroMind“
  mit roten R und M und Kerzenschein-Glühen, „The ticket to your past🏳️“ und
  der Knopf „Go back...“ im Look des gewählten Designs. Ersetzt durch den
  Zeitreisefilm-Look (Blitze, Zeitschaltkreise, Flux-Knopf mit Tacho).
- `welcome-back-de.mp3`: der deutsche Sprachclip „Willkommen zurück“ für die
  Begrüßung beim Start der Zeitreise (entfernt am 2026-11-25, Marco gefiel
  die deutsche Stimme nicht; die App sagt jetzt in beiden Sprachen das
  englische „Welcome back“).
- `ankunft-hit-zeile.tsx.txt`: die Zeile „US-Nr. 1 von … : Titel · Interpret“
  in der Ankunfts-Show samt CSS (entfernt am 2026-11-25, Marco: störte nur
  und nannte oft einen Song, der gar nicht lief).
- `spielhallen-karte-GamingTeaser.tsx.txt`, `spielhallen-karte-gamingTeaser.css.txt`,
  `spielhallen-karte-GamingSignpost.tsx.txt`, `spielhallen-karte-gamingSignpost.css.txt`:
  die Karte „Die Spielhalle nebenan“ unter „Zeitreise starten“ mit dem
  ramponierten Wegweiser „To the gaming zone“ (entfernt am 2026-11-25, Marco:
  störte „mittendrin im Nirgendwo“; ersetzt durch den kleinen Joystick
  „Gaming“ oben rechts, `components/GamingCorner.tsx`).
- `gaming-play-icon-platzhalter.svg`: der gezeichnete Pixel-Controller als
  Platzhalter für „ZOCKEN“ oben rechts in der Gaming-Edition (entfernt am
  2026-11-25, ersetzt durch Marcos eigenen Neon-Controller
  `public/gaming/play-icon.webp`).
- `GameManual.tsx.txt`, `game-manual.css.txt`: die Spielanleitung der Gaming-Edition im Stil eines 80er-Jahre-Anleitungshefts (Titelbild, Inhaltsverzeichnis, sieben Seiten zum Blättern), die beim ersten Betreten der Halle aufging und über den Griff → „📖 Anleitung“ wieder aufzurufen war (entfernt am 2026-11-28, ersetzt durch die Bild-Anleitungen in `gaming/components/GuidePosters.tsx`).
- `VerifyGate-fahrkarte.tsx.txt`: die Papier-Fahrkarte mit Name und Geburtstag im dunklen Uhrenzimmer (entfernt am 2026-12-02, Marco: die Zeitreise soll eine durchgehend geführte Eingabe sein; Name und Geburtstag sind jetzt die ersten Fragen des Lebensinterviews, `components/Interview.tsx`, mit derselben Uhr, die zurückdreht). Die CSS-Klassen `.rm-ticket*` in `index.css` stammen von ihr.
- `LifeQuestions-drei-fragen-und-stubenkarte.tsx.txt`, `lifeWarmup.ts.txt`: die drei Fragen von „Wie war’s damals?“ nach der Fahrkarte und die Fragekarte unter der Stube (gebaut und entfernt am 2026-12-02, PR #339; ersetzt durch das Lebensinterview und seine Karte „Dein Lebensinterview“).
- `AlbumTrainCard.tsx.txt`: die petrolfarbene Zugfahrt-Karte oben auf der Fotoalbum-Startseite (2026-12-07, PR #361), ersetzt durch den grünen Kasten „Als Nächstes“.
- `zeitachse/` (`ZeitachseApp.tsx.txt`, `store.ts.txt`, `data.ts.txt`,
  `zeitachse.css.txt`, `start.tsx.txt`, `main.tsx.txt`, `index.html.txt`):
  die Zeitachse, die als Ebene über der Stube und unter `/zeitachse` lief
  (entfernt am 2026-12-11; sie ist jetzt die eigene App RetroMind Timetravel,
  Repo `SchludeMarco/retromind---timetravel`, dort weiterentwickelt). Die
  KI-Abfrage dazu (`api/gemini.js` Aktion `timeline`) steht vor PR #374 in der
  Git-Historie.
- `horizon-icon.webp`, `horizon-logo.webp` – Symbol und Pixel-Logo von
  RetroMind Horizon (früher `public/timetravel-icon.webp` und
  `public/timetravel-logo.webp`, entfernt am 2026-12-16). Horizon ist aus
  RetroMind raus; an seiner Stelle öffnet sich jetzt die eigene App „Back to
  the Future“ (Repo `SchludeMarco/retromind-back-to-the-future`), nur noch mit
  der Zukunft. Das alte Horizon-Repo `retromind---timetravel` bleibt als
  Archiv bestehen.
- `introJingleStudio-metal-intro.ts.txt`, `render-intro-jingle.mjs.txt`,
  `retromind-intro-studio-metal.mp3`: das erste Metal-Intro des
  Willkommens-Bildschirms, fünf Sekunden ohne Gesang, gespielt von der
  Studio-Band aus `gaming/lib/metalBand.ts` (entfernt am 2026-12-18, ersetzt
  durch Marcos eigenen Jingle mit Sänger aus Google Flow Music).
- `retromind-intro-6s.mp3`, `retromind-metal-loop.mp3`: das auf 6,2 Sekunden
  geschnittene Intro und die getrennte Gitarren-Schleife danach (entfernt am
  2026-12-18, ersetzt durch eine einzige Aufnahme, die vom Intro am Stück
  weiterläuft, weil die Schleife wie extra drangehängt wirkte).
- `FullSongsHint.tsx`: der Spotify-Hinweis „Nur Ausschnitte: für ganze Songs
  Spotify-App öffnen“ oben in der Mitte (entfernt am 2026-12-18, weil er das
  RetroMind-Logo verdeckte; der Hinweis steht weiter unten auf dem
  Willkommens-Bildschirm und im Musik-Panel).
- `retromind-power.mp3`: der Ruf „The power of your past!“ des Metal-Sängers
  beim Druck auf Start (entfernt am 2026-12-19, ersetzt durch Marcos
  geflüstertes „The power of your past“ aus Google Flow Music).
- `retromind-whisper-erste-fassung.mp3`: die erste Fassung des Flüsterns
  „The power of your past“ beim Start (entfernt am 2026-12-19, ersetzt durch
  ein leiseres, hauchigeres Flüstern mit mehr Nachhall).
- `retromind-whisper.mp3`: das Flüstern „The power of your past“ als eigene
  Datei (entfernt am 2026-12-23; es steckt jetzt zusammen mit Motor und Beamer
  in `public/audio/retromind-launch.mp3`, und `scripts/render-launch.sh`
  mischt es von hier aus dazu).
- `SplashScreen-zuendschluessel.tsx.txt`: der Zündschlüssel „Turn the key“
  vor dem Intro samt CSS (entfernt am 2026-12-19, der Motor startet jetzt
  direkt beim App-Start).
- `retromind-engine-subaru.mp3`: der Subaru, der beim Start zweimal nicht
  anspringt (iainmccurdy, freesound.org 643126, CC BY 4.0; ersetzt am
  2026-12-20 durch Marcos Golf-3-Zündung, die anspringt).
- Die gezeichnete Stube (`components/LivingRoom.tsx`, `components/CozyRoom.tsx`)
  und die beiden Kacheln „Dein Jahr“ und „Dein Buch“ stehen seit 2026-12-20
  nicht mehr auf der Startseite des Fotoalbums (ersetzt durch die Pixel-Stube,
  `components/StubeHub.tsx`). Die Dateien bleiben, weil die anderen Designs
  die gezeichnete Stube weiter zeigen; „Dein Jahr“ und „Dein Buch“ stehen jetzt
  im Fotoalbum der Stube.
- `StubeHub-pixel.tsx.txt`, `stubeHub-pixel.css.txt`: die Pixel-Stube der
  Fotoalbum-Startseite (2026-12-20, nach wenigen Stunden ersetzt durch die
  fotorealistische Stube, Marco: „zu künstlich und lieblos“).
- `RetroCar-svg.tsx.txt`: das gezeichnete SVG-80er-Coupé neben der Uhr auf dem
  Startbildschirm (2026-12-21, noch am selben Tag ersetzt durch ein
  fotorealistisches Bild, Marco: „wie so ein billiges Plastikspielzeug“).
- `stube-fotos-mit-lampe/`: die Original-Fotos der Stube (Wohnzimmer 80er und
  `90er/` Jugendzimmer, je vier Lichtstimmungen) mit eingebauter Deckenlampe
  (2026-12-21). Die App nutzt jetzt daraus erzeugte Fotos ohne Lampe plus die
  ausgeschnittene Lampe als eigenes Bild (`public/stube/lampe/`), damit sie
  beim Antippen schwingen kann (Marco: „Die Lampe sollte sich bewegen wenn
  man sie antippt“).
- `stube-fenster-zu/`: die Fotos der Stube (ohne Lampe, Wohnzimmer 80er und
  `90er/` Jugendzimmer) mit geschlossenem Fenster (2026-12-22). Die App nutzt
  jetzt daraus erzeugte Fotos mit gekipptem Fenster, durch das der Wind weht
  (`scripts/stube-window.py`; Marco: „Die Stube ist einfach ein Standbild“).
- `AlbumMemories-erinnerungen-reiter.tsx.txt`: der frühere Reiter
  „Erinnerungen“ der unteren Leiste im Fotoalbum, ein Polaroid-Buch mit allem
  Erzählten nach Jahrzehnten (entfernt am 2026-12-21: die Leiste zeigt jetzt
  Zuhause, Heute, Radio, Spielhalle und Future; Erinnerungen und Zugfahrt
  liegen im Fotoalbum der Stube). Das Aussehen steht weiter in `index.css`
  unter „Fotoalbum: Erinnerungen as a polaroid book“.
- `AlbumArcade-spielhalle-zwischenseite.tsx.txt`: die Seite „Spielhalle“ der
  unteren Leiste im Fotoalbum (Karte „Halle betreten“ und drei Zeilen zu
  Tages-Challenge, Endgegner und Adventskalender), entfernt am 2026-12-21:
  „Spielhalle“ in der Leiste und der Fernseher in der Stube öffnen RetroMind
  Gaming jetzt direkt, ohne Zwischenschritt. Das Aussehen steht weiter in
  `index.css` (`rm-album-arcade-card`).
- `gaming-sternenhimmel.css.txt`: der Sternenhimmel hinter RetroMind Gaming,
  entfernt am 2026-12-22: Er lag seit den Fotos von Eingang und Halle ganz
  verdeckt dahinter und kostete nur Grafikspeicher.
- `pixel-logo/`: das frühere 8-Bit-Logo (Gehirn-Glühbirne auf dem Joystick),
  die App-Symbole dazu und die Stile von Logo und Feuer-Schriftzug (entfernt am
  2026-12-22, ersetzt durch das Metal-Logo, Marco: „Metal gefällt mir echt
  gut!“).
- `pixel-logo/gaming/`: die 8-Bit-Bilder von RetroMind Gaming (Logo in der
  Tür, Motiv in der Kopfzeile, Joystick am Gaming-Knopf, App-Symbole),
  entfernt am 2026-12-22, ersetzt durch das Metal-Logo mit Joystick.
- `pixel-logo/future/`: das frühere Neon-Logo von Back to the Future (Blitz vor
  Sonnenuntergang) am Future-Knopf, auf der Future-Seite und beim Zeitsprung,
  entfernt am 2026-12-22, ersetzt durch das Metal-Logo mit Blitz.
- `strahlen-symbol/`: das App-Symbol mit der Uhr und orangen Strahlen, ohne
  Schriftzug (entfernt am 2026-12-23, ersetzt durch das Logo vom
  Startbildschirm, Marco: „sollte doch bitte genau so sein“), dazu die kleine
  Uhr mit orangen Strahlen aus der Kopfleiste.
- `stube-vorlagen/`: Marcos ChatGPT-Bilder vom 2026-12-22 (Kinderzimmer,
  Jugendzimmer der 70er und 80er bei Tag, dazu Morgen, Abend und Nacht im
  Wohnzimmer). Vorlagen für `scripts/stube-rooms.py`, das daraus die Fotos in
  `public/stube/kind/`, `70er/` und `80er/` macht; in der App selbst nicht
  benutzt.
  Dazu vom 2026-12-23 `wohn2000*` (Tag, Tag ohne Lampe, Abend) und
  `jugend2000` für `scripts/stube-rooms-2000.py` (`public/stube/wohn2000/`,
  `jugend2000/`).
  `jugend2000-rechts-*`: die rechte Zimmerhälfte in vier Lichtern (2026-12-23)
  für `scripts/stube-wide.py` (`public/stube/jugend2000/raum/`); `wohn2000-rechts-day` und
  `90er-rechts-day`, `80er-rechts-day`, `70er-rechts-day` (2026-12-24) ebenso für diese Zimmer, nur bei Tag.
- `Interview-heimkehr-holztuer.tsx.txt`: die Heimkehr aus der Zugfahrt mit
  Holztür, Lampenlicht und „Endstation – Willkommen zurück in der Stube“
  (samt Stilen), entfernt am 2026-12-23, ersetzt durch eine langsame
  Überblendung (Marco: „Die bisherige Animation fliegt raus“).
- `PreloadStatus-gaming-und-future.tsx.txt`: die Lade-Tafel des Startbildschirms
  mit den Zeilen „RetroMind Gaming“ und „Back to the Future“, entfernt am
  2026-12-23, weil beide nicht mehr vorab geladen werden.
- `EngineGrime-oelflecken.tsx.txt`: das alte Öl des Startbildschirms (Pfütze am
  Boden, Tropfen und Ölkante am Startknopf, Spritzer auf dem Glas beim Druck auf
  „Start“), entfernt am 2026-12-23, ersetzt durch Öl, das am Logo herunterläuft
  (Marco: „Die Ölflecken können weg“).
- `thaw.ts.txt`: der Frost über der Stube nach der Zeitreise (Eiskristalle,
  Auftauen von der Mitte aus, samt Stilen), entfernt am 2026-12-24, ersetzt
  durch die Landung im dunklen Zimmer (Marco: der Schwung nach der Zeitreise
  soll nicht so plötzlich abreißen).
- `design-auswahl.tsx.txt`, `ColorTintControl.tsx.txt`: die Auswahl zwischen
  Fotoalbum, Retro Warm, Klassisch und Nachtschicht samt dem alten
  `lib/theme.ts` und der Regler „Bildschirmfarbe“ (entfernt am 2026-12-25,
  ersetzt durch die Farbe der Stube).
- `AlbumMenu.tsx.txt`, `album-menu.css.txt`: das Menü hinter dem runden „M“ oben
  rechts (entfernt am 2026-12-25, die Einstellungen öffnet der Griff am Rand).
- `LandingCall-nach-der-landung.tsx.txt`: der große NOS-Knopf mit X, der nach der
  Landung wartete (entfernt am 2026-12-25, Marco: „Das nervt“; der kleine runde
  Knopf im Zimmer bleibt).
- `stube-breit/`: die fünf doppelt breiten Zimmer mit dem Holzbalken über der
  Naht (Fotos, Tiefenkarte, Wandmaske, der Balken einzeln), entfernt am
  2026-12-25, ersetzt durch Fotos ohne Balken (Marco: „Die Bilder sind nicht
  korrekt, um für einen nahtlosen Übergang zu sorgen“). Vorlagen für
  `scripts/stube-join.py`.
- `GameCheck-taegliche-gaming-frage.tsx.txt`: die Frage nach den Spielen der
  Jugend, die einmal am Tag nach der Landung kam (entfernt am 2026-12-25,
  steckt jetzt im Thema Gaming von `components/TopicCheck.tsx`). `checkDue()` und
  `checkShown()` dazu standen in `lib/gameYouth.ts` vor PR #535.
- `stube-wand/`: Wanddeko der Stube, die keinen Platz mehr hat (u. a. Drachen,
  Rakete, Pixelherz, „HOME“, Spiegel, Pennyboard, Gitarre, Polaroid-Leine),
  entfernt am 2026-12-28, ersetzt durch die lebendigen Bilder (Marco: „Die
  Bilder an der Wand in der Stube sind doch ein bisschen dürftig“). Gerendert
  mit `scripts/stube-wall.py`.
- `StubeGlow-neonschild.tsx.txt`: das Neonschild mit Palme und Sonne im
  Wohnzimmer der 80er und der Neonmond, entfernt am 2026-12-28, weil dort jetzt
  ein lebendiges Bild hängt.
- `lebendige-bilder/`: die gezeichneten Bilder mit Bewegung und Ton (Zermatt,
  Apollo 11, Nürburgring und mehr) samt Komponente, Stilen und
  Zeichenskript, entfernt am 2026-12-28 nach einem halben Tag, ersetzt durch die
  alten Zeitungen (Marco: „immer noch ein bisschen lahm“). Fünf Hintergründe
  und die Rahmen liegen weiter in `public/stube/bild/`.
- `hobbyraum-vor-der-kneipe/`: der Hobbyraum mit grüner Wand, Neonschild „GAME
  ON“, vier erfundenen Plakaten, Popcornmaschine, rotem Kühlschrank und drei
  Lampen (vier Lichtstimmungen und Render-Skript), entfernt am 2026-12-28,
  ersetzt durch die Eckkneipe.
- `kneipe-rauch-duenn/`: der erste, kaum sichtbare Zigarettenrauch im
  S’Kneiple (entfernt am 2026-12-28, ersetzt durch dichte Schwaden aus
  `scripts/kneipe-rauch.py`).
- `kneipe-walzer/`: der berechnete Kneipenwalzer und das berechnete Gemurmel im
  S’Kneiple samt Skript (entfernt am 2026-12-28, ersetzt durch das Jazz-Klavier
  `public/audio/kneipe-klavier.mp3` und die echte Bar-Aufnahme).
- `kneipe-klavier/`: das Jazz-Klavier aus der Musikbox im S’Kneiple samt Skript
  (freesound 622423, CC0; entfernt am 2026-12-28 nach wenigen Stunden, ersetzt
  durch die Soul-Ballade).
- `ControlHandle-feedback-schnellzugriff.tsx.txt`: der rote Knopf „✉️ Feedback“
  im Schnellzugriff (entfernt am 2026-12-29, weil „💌 Feedback geben“ ganz unten
  in den Einstellungen reicht).
- `kneipe-plakate/`: die Liste der vier gemalten Plakate hinter der Theke im
  S’Kneiple mit Kaffee Hag und Cinzano (entfernt am 2026-12-29, ersetzt durch
  acht bekannte Marken mit großem Namen).
- `IntroPhase-alte-designs-und-kacheln.tsx.txt`, `LivingRoom-altes-design.tsx.txt`,
  `EraSpotlight-altes-design.tsx.txt`, `JourneyStages-altes-design.tsx.txt`,
  `TimetravelTeaser-altes-design.tsx.txt`, `Header-altes-design.tsx.txt`,
  `RetroTicker-altes-design.tsx.txt`, `InterviewCard.tsx.txt`,
  `AlbumTimetravel.tsx.txt`, `alte-designs.css.txt`: die Startseiten von Klassisch
  und Retro Warm mit Kopf, Laufband und allen Farben, dazu die Kacheln „Mehr von
  damals“ (Reisedatum, Jahrzehnte, Archiv, Erinnerungsbuch) aus dem Fotoalbum in
  der Stube (entfernt am 2026-12-30: Die alten Designs waren nicht mehr
  erreichbar, die Kacheln führten zu Dingen, die es im Zimmer schon gibt).
- `whatsNew-alle-uebersetzungen.ts.txt`: `lib/whatsNew.ts` mit den englischen
  Texten aller älteren Neuigkeiten (seit 2026-12-30 zeigt „Was ist neu?“ nur die
  neuesten 80, der ganze Verlauf steht im CHANGELOG).

- `stube-tuer-hell/`: die helleren Bilder der Kneipentür mit der Wandlampe (bis 2026-12-30); jetzt hängt dort eine flackernde Glühbirne.
- `stube-billard-strichliste/`: das Billardzimmer mit der aufgemalten Strichliste „Gast/Wirt“ (bis 2026-12-30); jetzt hängt dort die echte Bestenliste.
- `stube-tuer-hausflur/`: der Eingang zum S’Kneiple als Hausflur mit Tapete, Holzboden, Schirm und roter Kordel, samt Skripten (bis 2026-12-31); jetzt endet dort die Straße, und der Eingang ist verratzt.
- `stube-diele-gerade/`: die Diele mit der Haustür in der Rückwand (bis 2027-01-01); jetzt ist die Tür seitlich.
- `strasse-regen-berechnet/`: das berechnete Regengeräusch der Straße samt Skript (bis 2027-01-01); jetzt ist es eine echte Aufnahme.
