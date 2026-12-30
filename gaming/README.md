# RetroMind – Gaming

**Live: https://retromind-gaming.vercel.app** · auch unter
https://retromind.vercel.app/gaming/

RetroMind – Gaming ist die Spiele-Edition von [RetroMind](../README.md). Statt
durch die eigene Kindheit führt sie durch eine verranzte Spielhalle voller
vergessener Videospiele ab 1970 – nach oben offen, aktuell mit Einträgen
bis 2026, und es kommt laufend neues Material dazu: mit echten Covern,
Hintergründen, Tipps, alten Testwertungen, Videos, Minispielen, Quests und
Musik wie damals.

Alle Änderungen an dieser Edition stehen in der
[CHANGELOG.md](CHANGELOG.md) (automatisch erzeugt aus der gemeinsamen
[CHANGELOG.md](../CHANGELOG.md) beider Apps).

## Wofür es RetroMind – Gaming gibt

- **Wiederentdecken:** Spiele finden, die man als Kind gespielt und längst
  vergessen hat, oder die damals untergegangen sind, obwohl sie gut waren.
- **Nachlesen und nachspielen:** Zu jedem Spiel gibt es Geschichte, Fakten,
  Testwertungen von damals, Tipps und legale Wege, es heute zu spielen.
- **Spielhallen-Gefühl:** Neonschild, Metal aus der Halle, blinkende
  Automaten, Münzeinwurf und Highscore-Tafel holen die Stimmung einer alten
  Arcade zurück.

## Warum es die Gaming-Edition gibt

Marco wollte am 2. Oktober 2026 eine eigene Edition „RetroMind – Gaming“, um
alte und vergessene Spiele wiederzuentdecken, mit Screenshots, Guides, Tipps,
Inhalten aus dem Netz und einem echten Retro-Gefühl für Augen und Ohren. Sie
lebt im selben Repo wie die Zeitreise, teilt sich deren Server-Funktionen
(`api/`), Stummschalter, Google-Anmeldung und Sprache, hat aber ein eigenes
Vercel-Projekt und eine eigene Adresse. Wie bei der Zeitreise gilt: Die Daten
gehören den Spieler:innen. Alles bleibt zuerst auf dem Gerät, die Sicherung im
eigenen Google Drive ist freiwillig, und gezeigt wird nur Material, das wir
zeigen dürfen.

## Was die Gaming-Edition kann

### Vor der Tür

- **Animationen wie in RetroMind** – gleitende Reiter auf der Spieleseite,
  graue Zeilen beim Laden, federnde Schalter, Halten zum Löschen und das Herz,
  das sich füllt (2026-12-23, [`lib/magicFx.ts`](../lib/magicFx.ts)).
- **Teil von RetroMind** – aus RetroMind heraus öffnet sich die Halle wie
  Back to the Future direkt über RetroMind, mit einem Zeitsprung zurück in
  die Spielhallen-Jahre; „Zurück zu RetroMind“ springt wieder hinaus, ohne
  RetroMind neu zu laden (2026-12-19). Allein geöffnet bleibt alles wie
  bisher.
- **Eigene Freigabe** – in Omni Admin ist RetroMind Gaming eine eigene App:
  Marco kann Gäste nur für Gaming, nur für die Zeitreise oder für beides
  freischalten (2026-11-27). Wer nicht für Gaming freigeschaltet ist, sieht
  einen kurzen Hinweis „Kein Zugang“.
- **Eingang einer verranzten Spielhalle** – Marcos Bild einer Spielhalle im
  Regen mit Sticker-Tür (`public/gaming/arcade-entrance.webp`, nur eigene,
  allgemeine Pixel-Symbole statt fremder Logos). Das Neonschild „ARCADE“ geht
  Buchstabe für Buchstabe an, bis alle sechs leuchten, dann beginnt es von
  vorn (`public/gaming/arcade-sign-0…5.webp`); sein Licht färbt Wand und
  Vordach mit.
- **Lebendige Straße** – Regen fällt vor dem Eingang, Tropfen spritzen auf
  dem Pflaster, das Neonschild spiegelt sich wellig in den Pfützen, und im
  roten Licht der offenen Tür tanzt Staub. Wer das Handy kippt (am Rechner:
  die Maus bewegt), sieht die Szene leicht räumlich verschoben
  ([`components/EntranceFX.tsx`](components/EntranceFX.tsx); bei „Bewegung
  reduzieren“ aus) (2026-12-20).
- **Musik durch die Wand** – vor der Tür hört man leise und gedämpft Bass und
  Drums der Metal-Musik aus der Halle (`gaming/lib/street.ts`). Spielt die
  Halle Spotify-Musik (mit oder ohne Premium), läuft draußen schon genau der
  Song, der drinnen weiterläuft (in der Weihnachtszeit also ein „Metal
  Christmas“-Song), als 30-Sekunden-Ausschnitt durch einen Tiefpass, dumpf wie
  durch die Wand (`api/spotify-preview.js`, sonst Deezer, sonst die gedämpfte
  Hallen-Aufnahme mit dem Metal-Intro drinnen).
- **Rein durch die Tür** – ein Tipp auf die Tür mit blinkendem Neonrahmen
  öffnet sie mit langem Knarzen, von drinnen lacht ein Dämon „Ha ha ha“,
  dahinter liegt die echte, dunkle Halle im flackernden roten Notlicht,
  Lichtstrahlen brechen aus der Tür, ein Fiepen der Automaten wird lauter,
  das Logo leuchtet aus dem Eingang, und man geht durch die Tür hinein,
  bis man mitten in der Halle steht
  ([`components/Entrance.tsx`](components/Entrance.tsx)). Darunter steht
  mittig das Warnschild „Warning, extreme loud!“; bei Ton aus vergräbt es sich
  im Boden. Die ersten Klänge steigen über etwa 10 Sekunden aus der Stille an.
- **Anmelden am Eingang (freiwillig)** – mit Google (Savegame und Coins im
  eigenen Google Drive) und mit Spotify (Hallenmusik); beides geht auch später
  in den Einstellungen. Beide Anmeldungen bleiben auf dem Gerät, bis du dich
  abmeldest, und gelten auch in der Zeitreise.
- **Zurück, Schritt für Schritt** – in der Halle steht oben links über dem
  Logo der gelbe Knopf „Zurück zum Eingang“, vor der Tür oben links „Zurück
  zu RetroMind“, der zur Zeitreise führt; Ton, Google-Anmeldung und alle
  Daten kommen mit ([`lib/cameFrom.ts`](lib/cameFrom.ts),
  [`components/BackToZeitreise.tsx`](components/BackToZeitreise.tsx)).

### Am Eingang

- **Drei Buchstaben an der Tür** – ohne Kürzel (`lib/initials.ts`) steht vor
  der Tür „Neuer Spieler! Deine 3 Buchstaben“ mit der Initialen-Auswahl, die
  Tür bleibt bis dahin zu (wackelt beim Antippen). Angemeldet wird erst
  gewartet, bis Google die Buchstaben geliefert hat. Bekannte Spieler sehen
  „Willkommen zurück, LIQ!“ und in der Halle „Hi LIQ!“ (mit dem Tagesbonus
  oder als eigene Begrüßung) (`DoorInitials` in
  [`components/Entrance.tsx`](components/Entrance.tsx)).
- **Spotify-Prüfung vor der Tür** – auf Handys mit Spotify-Premium-Anmeldung
  (ganze Songs über die eigene Spotify-App, `lib/spotifyConnect.ts`) prüft
  der Eingang, ob die App als Gerät da ist; sonst ein grüner Knopf „Erst die
  Spotify-App öffnen“, nach der Rückkehr „Spotify bereit“. Abgelaufene
  Anmeldung → Knopf zur neuen Anmeldung (`SpotifyAppCheck` in
  [`components/Entrance.tsx`](components/Entrance.tsx)).

### In der Halle

- **Alte Zeitungen** – im Katalog hängen drei Titelseiten mit Neonlicht: Pong
  1975, Game Boy 1990 und PlayStation 1995, mit echten Fotos zum Lesen
  (2026-12-28, [`components/Newspaper.tsx`](../components/Newspaper.tsx)).
- **Adventskalender** – vom 1. Dezember bis 6. Januar ein Tannenbaum oben
  rechts (unter dem Preis-Knopf, mit rotem Punkt und „Tür X“, solange das
  Türchen des Tages zu ist). 24 Türchen in gemischter Reihenfolge, Nr. 24
  groß; verpasste lassen sich nachholen. Hinter jedem eine andere
  Überraschung: Münz-/Sternschnuppen-/Schneeflocken-Regen zum Fangen (15 s,
  höchstens 40 Coins), ein verstecktes Geschenk in einem Bereich der Halle
  (Katalog, Zocken, Quests, Legenden; feste Stelle pro Tag), drei
  Weihnachts-Quizfragen (30 Coins, 5 fürs Mitraten), Joker gegen den
  Endgegner (Gratis-Continue), exklusive Preise (Lichterkette, Schneefall,
  Deck the Halls, Lebkuchen-Design, Jingle Bells, Boss mit Mütze,
  Glöckchen-Coins, Weihnachts-Design, Rentierschlitten), am 23. eine
  persönliche Weihnachtskarte, am 24. die Weihnachtsshow (Schlitten,
  Feuerwerk) mit 150 Coins, Weihnachtsmütze, goldenem Schnee, Trophäe und
  Jahresrückblick; alle 24 → „Adventsprofi“. Offene Mitmach-Türchen tragen
  ein rotes „!“. Kalender-Preise stehen unter „Adventsgeschenke“ am
  Preis-Tresen. Erinnerung 1.–24.12. um 18 Uhr (Push-Thema `advent`, im
  Challenge-Cron, standardmäßig an, Glocke im Kalender). Logik in
  [`lib/advent.ts`](lib/advent.ts), Kalender in
  [`components/AdventCalendar.tsx`](components/AdventCalendar.tsx), Stand
  in `advent`/`bossJokers` im Spielstand (synchronisiert). Seit 2026-12-07
  **ein Kalender mit der Zeitreise**: gleiche Reihenfolge der Türchen, in
  RetroMind geöffnete Türchen sind hier auch offen (rotes „!“, bis das
  Geschenk abgeholt ist), und im Geschenk steht, was in RetroMind hinter
  demselben Türchen steckt, mit Link dorthin.
- **Endgegner der Woche** (bis 2026-12-09: des Tages) – unter der
  Tages-Challenge in „Zocken“ zieht jeden Montag ein Boss ein und bleibt die
  ganze Woche (Glitch-König, Mecha-Kong, Pixel-Hexe, Dr. Bit im Wechsel,
  jede fünfte Woche der Arcade-Overlord mit 4 Runden, höheren Zielen und
  doppelten Coins). Jede Runde ist ein Blitz-Spiel mit eigener Zufallsrunde
  und Ziel (steigt von Runde zu Runde), 3 Herzen, die sich jeden Tag wieder
  auffüllen, Continue für 10 Coins; wer eine laufende Runde abbricht,
  verliert ein Herz. Coins: +10/Runde, +120 Sieg, +50 makellos (nie ein Ziel
  verfehlt), +30 Erste:r in der Halle (Wochentabelle `boss` in
  `api/highscores.js`, ohne „Überholt“-Nachrichten). Trophäen Bossbezwinger,
  Makellos, Gestürzt, Boss-Jäger. Logik in [`lib/boss.ts`](lib/boss.ts),
  Kampf in [`components/BossFight.tsx`](components/BossFight.tsx), Runden
  über `minigames/bossContext.ts`; Stand in `boss` im Spielstand (synchronisiert).
- **Coins immer im Blick am Tresen** – beim Scrollen durch den Preis-Tresen
  bleibt oben eine Leiste mit den übrigen Coins und „Gesammelt x / 14“
  stehen; nach einem Kauf springt die Zahl kurz auf
  ([`components/QuestBoard.tsx`](components/QuestBoard.tsx)).
- **Knopf zum Preis-Tresen** – unter dem Controller oben rechts sitzt eine
  goldene Ticket-Münze „Tresen“; ein Tipp öffnet die Quests und scrollt
  direkt zum Preis-Tresen (`CounterCorner` in
  [`components/PlayZone.tsx`](components/PlayZone.tsx)).
- **Musikvideos** – unter der Ticket-Münze oben rechts sitzt ein kleiner
  Fernseher „Videos“: Er startet das Musikvideo zum laufenden Song, dazu gibt
  es Listen für die 70er bis 2010er, jedes einzelne Jahr und mehr von
  derselben Band. Dieselbe große Ansicht wie beim Deckenfernseher der Stube
  (`components/MusicVideos.tsx` im Hauptordner), geladen erst beim Öffnen; die
  Hallenmusik pausiert, solange ein Video zu hören ist
  ([`components/VideoCorner.tsx`](components/VideoCorner.tsx)).
- **Bild-Anleitungen** – zehn große Erklärbilder im 80er-Anleitungsheft-Look
  (mit ChatGPT erstellt, alle auf Englisch): ein Überblick über die ganze App
  beim ersten Betreten der Halle, dazu je ein Bild für Katalog, Suche, Zocken,
  Endgegner, Quests & Preis-Tresen, Stash, Trophäen, Legenden und Bestenliste,
  das beim ersten Besuch des Bereichs (bzw. vor dem ersten Bosskampf) kommt.
  Antippen vergrößert das Bild, „ⓘ Details“ öffnet die geschriebene
  Erklärung. Alle Bilder jederzeit über den Griff → „📖 Anleitungen“.
  Solange ein Bild offen ist, warten Spotify-Frage und Tagesbesuch-Hinweis.
  Bilder in `public/gaming/guide/` (WebP + Vorschau), gemerkt in
  `retromind.gaming.posters`, synchronisiert
  ([`components/GuidePosters.tsx`](components/GuidePosters.tsx)).
- **Erklärung für jeden Bereich** – Katalog, Stash, Suche, Trophäen, Zocken,
  Quests, Legenden und Bestenliste haben eine kurze geschriebene Erklärung.
  Sie öffnet sich mit „ℹ️ So geht’s“ unterm Logo (in der Bestenliste ℹ️ neben
  dem Titel) oder mit „ⓘ Details“ am Bild des Bereichs; von selbst kommt seit
  den Bild-Anleitungen nur noch das Bild. Die Quests-Erklärung sagt genau,
  wofür und wie man Coins ausgibt
  ([`components/AreaGuide.tsx`](components/AreaGuide.tsx)).
- **Metal-Logo** – das Geschwister-Logo zu RetroMind: Klingenflügel und
  Schriftzug wie dort, aber ein Joystick statt der Uhr und „Gaming“ in
  Neonfarben; es leuchtet aus der Tür und steht oben in der Halle (Vorlagen in
  [`docs/logo/`](../docs/logo/)).
- **Bereich unterm Logo** – unter „RetroMind Gaming“ steht immer, welcher
  Bereich gerade offen ist (Katalog, Stash, Suche, Trophäen, Zocken, Quests,
  Legenden).
- **Fun-Fact-Laufband** – ganz unten am Bildschirmrand,
  wie das Laufband der Zeitreise: langsam, mit dem Finger hin und her zu
  schieben, mit ‹ › eine Meldung vor oder zurück, mit Pause-Knopf. Es laufen
  Fun Facts, Erscheinungsjahre und Anekdoten zu allen Katalogspielen (ein Tipp
  öffnet das Spiel), dazu Gamer-Fakten wie die Geschichte von Mew und Mewtu
  oder die Anfänge von Yu-Gi-Oh! und Digimon; ist alles einmal durch, holt die KI frische Fakten dazu.
  Die Diskette hinter jeder Meldung legt sie in die **Grabbelkiste**, dieselbe
  wie in der Zeitreise; die Kiste vorn im Ticker zeigt alles Gesammelte.
  Die zuletzt gezeigten merkt sich das Gerät zum Zurückblättern
  ([`components/HallTicker.tsx`](components/HallTicker.tsx), Technik geteilt
  mit der Zeitreise: [`components/TickerTrack.tsx`](../components/TickerTrack.tsx),
  [`lib/tickerFeed.ts`](../lib/tickerFeed.ts)).
- **Legenden & Mythen** – eine eigene Ecke der Halle (Bereich „Legenden“ in
  der Steuerung) mit 23 berühmten Gaming-Legenden, Mythen und Fakten als
  kurze, selbst geschriebene Geschichten: die E.T.-Müllkippe, Polybius, der
  100-Yen-Engpass von Space Invaders, der verstopfte erste Pong-Automat, der
  Konami-Code, MissingNo., Mew unter dem Lastwagen, das erste Easter Egg,
  Puck-Man, Level 256, der Tetris-Absturz, die Minus-Welt, Sheng Long, Doom auf
  dem Schwangerschaftstest und mehr. Jede Karte zeigt zuerst die Behauptung,
  man rät „Wahr“, „Halb wahr“ oder „Mythos“ (oder lässt es sich einfach
  verraten), dann öffnet sich die Geschichte mit Link zu Wikipedia und, wo es
  passt, „Zum Spiel“. Aufgedeckte und richtig geratene Legenden merkt sich die
  App (`retromind.gaming.legends`, synchronisiert). Ab 8 aufgedeckten gibt es
  die Trophäe „Mythenjäger“. Im Katalog steht täglich eine **Legende des
  Tages**, im Laufband laufen die Legenden als „Legende oder wahr?“, und auf
  der Spieleseite (Info) steht die Legende zum Spiel
  ([`data/legends.ts`](data/legends.ts),
  [`components/LegendCorner.tsx`](components/LegendCorner.tsx)).
- **80er-Heavy-Metal-Intro** – beim Betreten zwei verzerrte Gitarren links
  und rechts, Bass, Solo, Schlagzeug und Hall, vorab im eigenen kleinen
  „Studio“ aufgenommen ([`lib/metalBand.ts`](lib/metalBand.ts),
  `node scripts/render-metal.mjs`, Dateien in `public/gaming/audio/`).
- **Hallenmusik** – mit Spotify-Erlaubnis echter 80er-Metal von Spotify
  (Playlist „The 100 Best Metal Songs of 80s“) in zufälliger Reihenfolge, mit
  Premium über Spotifys Browser-Player und langsamem Einblenden
  ([`lib/useHallSpotify.ts`](lib/useHallSpotify.ts)), auf dem Handy mit
  Premium als ganze Songs über die eigene Spotify-App (Spotify Connect,
  [`lib/spotifyConnect.ts`](../lib/spotifyConnect.ts); geht der Premium-Login
  verloren, steht oben „Nur Ausschnitte: für ganze Songs neu bei Spotify
  anmelden“); sonst eigene
  Chiptune-Stücke ([`lib/chiptune.ts`](lib/chiptune.ts)). Beim ersten Besuch
  fragt die Halle einmal („Metal erlauben“ oder „Lieber Chiptune“), in den
  Einstellungen unter „Hallenmusik“ lässt es sich jederzeit wechseln. Landet
  man ohne Tür direkt in der Halle (Neuladen), startet die Musik sofort, wenn
  der Browser Ton erlaubt; sonst beim ersten Tipp.
  Bleibt Premium vor dem ersten Tipp stumm, überbrückt die eigene Musik und der
  erste Tipp holt die ganzen Songs zurück; fehlt dem Browser Widevine, steht
  oben „Nur Ausschnitte: Dieser Browser kann keine ganzen Spotify-Songs
  abspielen“.
- **Metal Christmas zur Weihnachtszeit** – vom 1. November bis 6. Januar
  (oder wenn der Weihnachtslook aus der Zeitreise auf „An“ steht) spielt die
  Hallenmusik statt 80er-Metal die Spotify-Playlist „Metal Christmas“, ebenfalls
  in zufälliger Reihenfolge und mit derselben Chiptune-Absicherung.
- **Die Musik hört nie auf** – ein Wächter merkt, wenn Spotify ein paar
  Sekunden stillsteht, probiert einen anderen Song und lässt sonst die eigene
  Chiptune-Musik weiterlaufen, bis Spotify wieder spielt (neuer Versuch alle
  zwei Minuten oder mit Weiter). Ein hängendes Intro gibt nach spätestens
  einer Minute ab, der Ton wacht nach dem Entsperren des Handys wieder auf.
- **Musiksteuerung** – unten zwischen „Nach oben“ und dem „?“ der KI-Hilfe
  (über dem Laufband) und im Fenster hinter dem Griff am rechten Rand:
  Zurück, Play/Pause, Weiter und der Song in gut lesbarer Schrift (auf dem
  Handy in eigener Zeile über den Knöpfen, lange Titel laufen als
  Laufschrift durch; ein Tipp darauf öffnet die ganze Steuerung); „Mehr Musik“ öffnet die ganze Steuerung
  (Songdauer mit Balken zum Springen, Ton an/aus, Lautstärke-Regler; mit Spotify-Login auch Suche und „Musik zum
  Thema“, also der Soundtrack des offenen Spiels). Oben links steht klein,
  welcher Song spielt. Wischen nach links in der Musikleiste oder der
  Musiksteuerung spielt den nächsten Song, nach rechts den davor. Die Musik pausiert bei
  YouTube-Videos und wenn die App im Hintergrund liegt.
- **Lieblingssongs merken** – ein Herz ♡ neben dem Song (unten, hinter dem
  Griff und in der Musiksteuerung) merkt einen geilen Song, auf Wunsch mit
  eigenem Kommentar. „Meine Lieblingssongs“ in der Musiksteuerung listet alle
  gemerkten Songs, spielt sie noch einmal ab und gleicht sich mit der
  Zeitreise und allen Geräten ab
  ([`components/FavoriteSongs.tsx`](../components/FavoriteSongs.tsx)).
- **Atmosphäre** – Marcos Bild vom Innenraum der Spielhalle hinter dem
  Katalog (`public/gaming/arcade-innen.webp`), blinkende Automatenlichter,
  CRT-Effekte, ein kleiner halb durchsichtiger Mampf-Roboter mit einem Käfer
  hinterher, der unter den Knöpfen kreuz und quer läuft und Punkte frisst
  ([`components/MuncherWander.tsx`](components/MuncherWander.tsx), eigene
  Figuren statt Pac-Man, aus bei
  „Bewegung reduzieren“). Nach fünf Minuten ohne Eingabe startet der Attract
  Mode wie bei alten Automaten, die „Hall of Fame“ (jedes Spiel 6 Sekunden
  lang): Mit ◀ / ▶, Wischen oder
  den Pfeiltasten geht es zum vorherigen oder zum nächsten zufälligen Spiel,
  ein Tipp aufs Spiel öffnet seine Seite, das Herz darunter liked es, ein
  Tipp daneben führt zurück in die Halle
  ([`components/AttractMode.tsx`](components/AttractMode.tsx)).
- **Die ganze Steuerung hinter einem Griff** – am rechten Rand, auf halber
  Höhe, sitzt ein kleiner Pixel-Griff mit drei Reglern
  ([`components/ControlHandle.tsx`](components/ControlHandle.tsx)). Ein Tipp
  schiebt von rechts ein Fenster herein: oben die Bereiche (Katalog, Kisten,
  Stash, Trophäen, Zocken, Quests), die Musik, Ton an/aus, der Guru,
  Feedback, „Club verlassen“ und „Zurück zu RetroMind“, darunter alle Einstellungen. Wie in der Zeitreise.
  Ist das Fenster offen, bleibt der Griff an seinem linken Rand sichtbar und
  schließt es mit einem Tipp; das ✕ oben rechts bleibt beim Scrollen stehen.
- **Club verlassen** – im Fenster hinter dem Griff; führt zurück auf die
  Straße, die Musik ist dann wieder nur dumpf durch die Wand zu hören.
- **Kopfleiste** – Coins (ein Tipp öffnet die Quests), Punktestand (SCORE)
  und entdeckte Perlen.

### Spiele finden

- **Kuratierter Katalog** – 44 handverlesene Spiele mit eigenen Tipps
  ([`data/games.ts`](data/games.ts)), dazu die „Urzeit“ der 70er (Pong,
  Breakout, Combat, Space Invaders, Asteroids, Galaxian) als eigenes Jahrzehnt.
- **Live-Archiv** – jeder Filter wird zusätzlich über die
  Wikipedia-Kategorien („Game Boy games“, „1991 video games“ …) mit Hunderten
  Spielen gefüllt, 48 pro Seite mit „Mehr Spiele laden“
  ([`lib/archive.ts`](lib/archive.ts)).
- **Nach Jahr sortiert** – Katalog, Archivspiele und die Sammlung stehen
  nach Erscheinungsjahr, das älteste zuerst; Spiele ohne bekanntes Jahr am
  Ende. Nur die Suche bleibt nach Treffergenauigkeit sortiert.
- **Filter** – eine wischbare Zeile mit den Jahrzehnten (70er bis 2020er),
  nach Wahl eines Jahrzehnts eine zweite Zeile mit den einzelnen Jahren.
- **Konsolen-Regal** – 36 Systeme von Atari 2600 bis Switch mit Fotos von
  Wikimedia Commons, nach Hersteller sortiert, mit Suchfeld, das auch
  Spitznamen wie „PS2“, „N64“ oder „Genesis“ versteht
  ([`components/ConsolePicker.tsx`](components/ConsolePicker.tsx),
  [`data/platforms.ts`](data/platforms.ts)).
- **Suche** – findet jedes Spiel mit Wikipedia-Artikel, Spiele mit dem Begriff
  im Titel zuerst, verwandte auf Wunsch. Alte Cheats in der Suche lösen
  Easter Eggs aus.
- **Insert Coin** – ein Zufallsfund; die Münze lässt sich auch von Hand in den
  Schlitz ziehen ([`components/CoinDrop.tsx`](components/CoinDrop.tsx)).
- **Heute vor X Jahren** – unter der Suche jeden Tag ein bekanntes Spiel, das
  an diesem Datum erschienen ist, aus Wikidata
  ([`lib/onThisDay.ts`](lib/onThisDay.ts)).
- **Echte Cover, Pixelbilder als Ersatz** – seit 2026-10-16 zeigen die Karten
  wieder das echte Cover aus dem Wikipedia-Artikel des Spiels
  ([`lib/covers.ts`](lib/covers.ts)). Das ist nur erlaubt, solange RetroMind
  ein privates Angebot für Marcos Verwandte und enge Bekannte hinter der
  Gästetür bleibt (Cover gehören den Spielefirmen); wird RetroMind wieder
  öffentlich, schaltet `REAL_COVERS = false` sie ab. Darunter liegen immer
  eigene Pixelbilder, die sichtbar sind, solange ein Cover lädt oder keins
  existiert: Die 44 Katalogspiele haben je eine selbst gezeichnete Szene ihrer
  Spielwelt, alle anderen eine automatisch gebaute (Weltraum, Rennstrecke,
  Burg, Fußballplatz …), deren Thema aus dem Titel geraten wird
  ([`lib/coverArt.ts`](lib/coverArt.ts),
  [`components/PixelCover.tsx`](components/PixelCover.tsx)). Am Handy liegen
  zwei Karten nebeneinander.

### Die Spieleseite

- **Modul einlegen** – tippst du eine Karte an, schwebt das Modul heran, wird
  mit Rums und Klick in den Schacht gedrückt, die Lampe geht an, der Fernseher
  schaltet sich ein und die Seite „bootet“
  ([`components/CartInsert.tsx`](components/CartInsert.tsx)). Per Wischen
  oder ◄ ► geht es zum nächsten Spiel der Liste.
- **Überblick** – Wikipedia-Text, kuratierte Tipps und Links zu Longplays,
  GameFAQs, MobyGames, Kultboy und Handbüchern im Internet Archive.
- **KI-Guide** – ein Guide mit Google-Websuche und Quellenangaben
  (`gameGuide` in `api/gemini.js`).
- **Titelmusik beim Öffnen** – geht eine Spieleseite auf, laufen zuerst
  20 Sekunden vom Anfang des besten Soundtrack-Videos (meist die Titelmusik),
  mit „WEITER ►“ zum Überspringen; danach wartet das Gameplay-Video
  angehalten oben. Läuft über den YouTube-Player, also erst nach der
  YouTube-Zustimmung ([`components/GameDetail.tsx`](components/GameDetail.tsx)).
- **Videos** – das beliebteste YouTube-Video zum Spiel steht oben bereit und
  startet von selbst, wenn es keine Titelmusik gibt (stumm bei Ton aus), weitere im Reiter „Videos“; gesucht wird mit Titel und
  Jahr, Videos zu Nachfolgern fliegen raus (`api/youtube.js`,
  [`lib/youtube.ts`](lib/youtube.ts)).
- **Musik & TV-Werbung** – Soundtrack und alte Fernsehspots von YouTube.
- **Zeitschriften & heute** – sucht auf Knopfdruck die Testwertungen von
  damals (Power Play, ASM, Amiga Joker, Video Games, Mega Fun, Man!ac, EGM …),
  legale Wege, das Spiel heute zu spielen, und Level-Passwörter, mit Quellen
  (`gamePress` in `api/gemini.js`).
- **Fakten & Geheimnisse** – Steckbrief aus Wikidata (CC0: Entwickler,
  Designer, Komponist, Erscheinungsdaten, Reihe, Auszeichnungen,
  Verkaufszahlen, Altersfreigaben) mit Testwertungen, der ganze
  Wikipedia-Artikel in Kapiteln (CC BY-SA 4.0, deutsch oder englisch,
  Entwicklung, Musik und Kontroversen mit ★ oben) und Links in
  Spieledatenbanken wie The Cutting Room Floor, MobyGames, Lemon64 oder VGMdb
  ([`components/GameFacts.tsx`](components/GameFacts.tsx),
  [`lib/facts.ts`](lib/facts.ts)).
- **Screenshots** – nur frei lizenzierte Bilder von Wikimedia Commons, keine
  geschützten Screenshots oder Packungsbilder.
- **„Hatte ich damals“** – ein Knopf legt Spiel oder Konsole ins eigene Regal
  neben dem Stash; es kommt mit ins Google-Backup.

### Spielen und sammeln

- **Retro-Guru** – ein Chat, der in Gamer-Slang von den 80ern bis heute
  antwortet („Welches Game, Digga?“, „GG“, „no cap“)
  ([`components/GuruChat.tsx`](components/GuruChat.tsx)).
- **Selbst zocken** – ganz oben rechts im HUD ein kleiner Neon-Controller
  mit dem Schild „ZOCKEN“ (blinkt alle drei Sekunden kurz, nicht bei
  „Bewegung reduzieren“; Marcos eigenes Bild `public/gaming/play-icon.webp`). Er
  öffnet die Seite „Selbst zocken“ (derselbe Bereich wie „Zocken“ im
  Seitenpanel, [`components/PlayZone.tsx`](components/PlayZone.tsx)): oben
  „🎲 Zufallsspiel“ (dreht wie der Münzschlitz durch die Titel und startet
  ein Konsolen- oder Schnellspiel) und die Bestenliste; dann immer sichtbar
  die Tages-Challenge mit blinkendem rotem „!“ und der
  Erinnerungs-Glocke daneben; darunter vier Listen, die eingeklappt starten:
  „⚡ Blitz-Challenges“ (englisch „Lightning Challenges“, mit blinkendem
  Blitz) mit den 30-Sekunden-Spielen, „📺 Die Retro-Konsole“ als Kacheln, das
  zuletzt gespielte zuerst mit Schild „Zuletzt“ (gemerkt in
  `recentPlays`, synchronisiert), und „🕹️ Schnellspiele“ als Kacheln mit dem
  eigenen Rekord, dazu „💾 Eigene ROM spielen“ als eigene Liste.
- **Die Retro-Konsole** – auf der Seite „Selbst zocken“. Die ROM-Spiele
  sind echte alte Konsolen im Browser ([`components/EmulatorCorner.tsx`](components/EmulatorCorner.tsx),
  [`lib/emulator.ts`](lib/emulator.ts)). Der Emulator ist
  [EmulatorJS](https://github.com/EmulatorJS/EmulatorJS) (GPL 3.0), den wir
  beim Build von npm holen und selbst ausliefern (`scripts/emulator.mjs`,
  Spielseite `public/emulator/play.html`), damit keine Besucherdaten an Dritte
  gehen. Sofort spielbar sind vier freie Homebrew-Spiele, deren Macher das
  Weitergeben erlauben: „Tobu Tobu Girl“ (Game Boy, MIT / CC BY 4.0),
  „Concentration Room“ und „Thwaite“ (NES, GPL 3.0) sowie „µCity“ (Game Boy
  Color, GPL 3.0 / CC BY-SA 4.0; µCity und Thwaite unverändert aus ihrem
  Quellcode gebaut, Stand in der Lizenzdatei), Lizenzen in
  `public/emulator/roms/LICENSES.txt`. Dazu „Dein eigenes Modul“: eine
  Spieldatei vom eigenen Gerät für NES, SNES, Game Boy / Color, Game Boy
  Advance, Mega Drive / Master System / Game Gear, Atari 2600 und PC Engine.
  Auf den Spieleseiten dieser Systeme gibt es dafür „Mit eigener Datei
  spielen“. **Rechtliche Linie:** RetroMind hostet und verlinkt keine
  kommerziellen Spieldateien; eine eigene Datei bleibt auf dem Gerät.
  Tastatur, Gamepad und auf dem Handy Touch-Knöpfe; Spielstände bleiben im
  Browser.
- **Zock-Ecke** – Minispiele per Touch und Tastatur: Pixel-Memory,
  Schiebepuzzle, Farbecho, Sudoku (immer neue Rätsel mit genau einer Lösung),
  Blockstapler, Flipper, Pac-Mampf, Mauerbrecher, Snake, Weltraum-Invasion und das
  Quiz „Erkennst du das Spiel?“ (bis zu fünf Coins am Tag)
  ([`components/MiniGames.tsx`](components/MiniGames.tsx),
  [`components/minigames/`](components/minigames/)).
- **Highscore-Jagd** – fünf Automaten-Klassiker zum Immer-wieder-Spielen:
  Asteroiden (Schiff drehen, Schub, Feuer; Brocken zerfallen, Extraschiff
  alle 10.000 Punkte), Froschhüpfer (Straße und Fluss, fünf Nester, jede
  Runde schneller, tauchende Schildkröten ab Runde 2, Zeitbonus), Höhlenflug
  (ein Knopf, die Höhle wird enger und schneller, Strecke in Metern), 2048
  (Kacheln schieben und verschmelzen) und Raketenabwehr (tippen, wo die
  Abwehr explodiert, Kettenreaktionen, Bonus für Städte und Raketen, alle
  10.000 Punkte eine Stadt zurück)
  ([`components/MiniGames.tsx`](components/MiniGames.tsx),
  [`components/minigames/`](components/minigames/)).
- **Steuerung wie am Controller** – die Touch-Knöpfe der Minispiele reagieren
  schon beim Drücken, gehaltene Richtungsknöpfe laufen weiter (Blockstapler),
  Snake, Froschhüpfer und 2048 haben ein Steuerkreuz statt vier Pfeilen in
  einer Reihe, und langes Halten (z. B. im Höhlenflug) öffnet kein
  Kopieren-Menü mehr ([`components/minigames/pad.tsx`](components/minigames/pad.tsx)).
- **Blitz-Spiele** (in der Liste „Blitz-Challenges“ mit blinkendem ⚡) – sechs Spiele, gemacht für die
  Blitz-Challenge, ganz oben in „Zocken“ und gleich aufgeklappt: genau 30
  Sekunden mit 3-2-1-Countdown, und an einem Tag für alle exakt dieselbe
  Runde (Zufall aus dem Datum). Knopf-Blitz (leuchtenden Automatenknopf
  antippen), Konsolen-Sprint (bekanntes Spiel, vier Konsolen zur Wahl) und
  Jahres-Sprint (welches von zwei Spielen kam zuerst raus?) mit 72 bekannten
  Spielen von Pong bis Animal Crossing, Pixel-Blitz (kurz gezeigtes Muster
  auf 4×4 Feldern nachtippen, wird mit jedem Treffer größer), Farb-Blitz
  (Farbe der Schrift statt des Worts tippen) und Combo-Blitz (Tasten-Kombos
  ↑ ↓ ← → A B eingeben, auch per Tastatur). Ein falscher Tipp kostet einen Punkt;
  jedes hat eine eigene Highscore-Tafel
  ([`components/minigames/Blitz.tsx`](components/minigames/Blitz.tsx)).
- **Kartenspiele** – Video-Poker („Jacks or Better“, 20 Hände), Blackjack
  (10 Hände, Bank bleibt ab 17 stehen) und Solitär (Klondike, eine Karte
  ziehen, unbegrenztes Zurück, automatisches Ablegen am Ende). Gespielt wird
  nur um Spielgeld; Poker und Blackjack kommen auf die Highscore-Tafel,
  Solitär zählt die Bestzeit. Ein gemeinsames HTML-Kartendeck ohne Bilder
  ([`components/minigames/cards.tsx`](components/minigames/cards.tsx)).
- **Highscore-Tafel** – nach einer guten Runde trägst du wie am Automaten drei
  Zeichen ein, je Zeichen mit ▲/▼ oder getippt; dein Kürzel aus den
  Einstellungen steht schon da. Jedes der 25 Browser- und Blitz-Spiele hat seine Tafel,
  bei Memory und Schiebepuzzle zählen die wenigsten Züge, bei Sudoku und
  Solitär die schnellste Zeit. Die Top 10 gelten für alle Gäste
  (`api/highscores.js`, Upstash Redis; ohne Datenbank bleibt die Tafel auf
  dem Gerät), deine eigenen Einträge leuchten grün.
- **Bestenliste (Hall of Fame)** – unter „Die Retro-Konsole“ zeigt
  [`components/HallOfFame.tsx`](components/HallOfFame.tsx) alle Tafeln auf
  einem leuchtenden Röhrenbildschirm. Sie öffnet mit einer durchsuchbaren
  Liste aller Spiele untereinander (mit dem Rekord aller Gäste und dahinter
  den Initialen des Rekordhalters, `GET ?tops=1`, dazu deinem Bestwert und
  dem Wochen-Duell markiert); ein Tipp zeigt die Tafel, dazu die Tafel des Wochen-Duells,
  „Wer dich überholt hat“ und „Spielen“, „◀ Alle Spiele“ geht zurück.
- **Spiele liken** – in der Bestenliste hat jedes Spiel ein Herz (in der
  Liste und groß über der Tafel). Ein Tipp liked das Spiel, ein zweiter nimmt
  es zurück; daneben steht, wie viele Gäste es mögen, jeder zählt pro Spiel
  einmal ([`lib/likes.ts`](lib/likes.ts), `api/highscores.js` mit
  `?likes=1` und `{like}`; eigene Likes merkt sich auch das Gerät). Dasselbe
  Herz steht in der Hall-of-Fame-Show unter jedem Spiel und auf der Seite
  jedes Spiels, auch bei Fundstücken aus dem Archiv ([`components/LikeButton.tsx`](components/LikeButton.tsx)).
- **Überholt! Konkurrenzkampf um die Tafeln** – überholt dich jemand auf einer
  Tafel, legt der Server dir eine Notiz ab (er erkennt Spieler an einer
  Prüfsumme der Gäste-Anmeldung). Beim nächsten Besuch springt „Überholt!“ mit
  „Revanche!“ auf. Unter „Benachrichtigungen“ in den Einstellungen
  („Überholt!“) kommt die Nachricht als Push aufs Gerät, auch wenn die
  Spielhalle zu ist (Web Push, [`lib/rivals.ts`](lib/rivals.ts),
  [`lib/push.ts`](../lib/push.ts), die Service Worker zeigen sie an; auf
  iPhone/iPad nur in der installierten App). Ist sie aus, springt auch der
  Hinweis nicht auf; die Notizen stehen weiter in der Hall of Fame. Die Push-Schlüssel leitet der
  Server aus dem vorhandenen Geheimnis ab, optional `VAPID_PUBLIC_KEY` und
  `VAPID_PRIVATE_KEY`.
- **Dein Kürzel** – unter Einstellungen → „Your initials“ legst du dein
  Kürzel aus drei Zeichen fest (wie LIQ oder MAR). Es gilt auch in der
  Zeitreise und mit Google-Anmeldung auf allen Geräten
  ([`lib/initials.ts`](../lib/initials.ts), [`lib/sync.ts`](../lib/sync.ts)).
- **Quests und Preis-Tresen** – jeden Tag drei kleine Aufgaben und eine
  größere pro Woche. Sie bringen Coins für 14 Preise, günstigste zuerst:
  Designs (Vaporwave, Virtual Boy, Commodore, Terminal, Outrun, Famicom),
  Hallen-Musik (Weltraum, Bosskampf, Nachtfahrt, Schloss) und Effekte
  (Party-Logo, Pixel-Zeiger, Röhrenbild, VIP-Krone für 200 Coins); oben steht,
  wie viele man schon gesammelt hat
  ([`lib/quests.ts`](lib/quests.ts),
  [`components/QuestBoard.tsx`](components/QuestBoard.tsx)).
- **Tages-Challenge** (früher „Blitz-Challenge“) – jeden Tag eine kurze Aufgabe, für alle gleich: ab dem
  22. Oktober 2026 etwa jeden zweiten Tag eins der sechs Blitz-Spiele (30
  Sekunden), sonst ein Minispiel mit Zielwert in ein bis zwei Minuten (z. B.
  „Snake: futter 8 Äpfel“, „Pixel-Memory in höchstens 18 Zügen“; nie das
  Spiel des Wochen-Duells). Die Karte steht immer sichtbar oben unter „Zocken“
  (nicht mehr im Katalog), mit blinkendem rotem „!“, solange sie offen ist;
  sie startet
  das Spiel direkt; geschafft bringt einmal am Tag 25 Coins und färbt die
  Karte grün. Nach dem Spiel steht, ob es gereicht hat; die besten Ergebnisse
  des Tages stehen auf einer eigenen Tages-Tafel unter „Quests“ und nach dem
  Spiel (`day` in [`api/highscores.js`](../api/highscores.js), 3 Tage
  aufbewahrt) ([`lib/challenge.ts`](lib/challenge.ts)). Auf Wunsch kommt
  eine Push-Erinnerung, wenn die Challenge noch offen ist: an/aus und die
  Uhrzeit (12, 14, 16, 18, 19, 20 oder 21 Uhr, Standard 18 Uhr) über die
  Glocke neben der Tages-Challenge
  ([`components/ChallengeBell.tsx`](components/ChallengeBell.tsx)) oder den
  Schalter „⚡ Tages-Challenge“ unter „Benachrichtigungen“, standardmäßig aus.
  Vercel-Crons zu jeder vollen Stunde nachmittags und abends
  (`/api/cron-challenge`, `vercel.json`) schicken sie nur an Gäste, die sie
  eingeschaltet, diese Stunde gewählt und die Challenge noch nicht geschafft
  haben, höchstens einmal am Tag.
- **Serie und Wochen-Duell** – jeder Tag in Folge in der Halle bringt Coins
  (5, 10, 15 … bis 30, jeder 7. Tag 25 extra, ein verpasster Tag pro Woche
  verziehen), die Serie steht in der Kopfleiste. Jede Woche ist ein Minispiel
  (eins von elf Action-Spielen, die Highscore-Jagd ab dem 26. Oktober 2026 dabei)
  das Wochen-Duell mit eigener Highscore-Tafel der Woche (`week` in
  [`api/highscores.js`](../api/highscores.js), 30 Tage aufbewahrt)
  ([`lib/quests.ts`](lib/quests.ts)).
- **Easter Eggs** – zehn Geheimnisse (IDDQD, Rosebud oder XYZZY in der Suche,
  Konami-Code, den Mampf-Roboter fangen, aufs Logo klopfen, den Guru nach dem Sinn des
  Lebens fragen, nachts vorbeischauen …), jedes bringt einmal Coins; die Liste
  mit Tipps steht unter „Quests“ ([`lib/eggs.ts`](lib/eggs.ts)).
- **Erfolge, Sammlung und Stash** – Erfolge erscheinen als runde Pokal-Leiste
  mit weichem „Plopp“; Bereiche Katalog, Kisten, Stash, Trophäen, Zocken und
  Quests liegen im Fenster hinter dem Griff am rechten Rand.
- **Am Handy spürbar** – kurzes Rütteln beim Münzeinwurf, beim Öffnen der Tür,
  bei Erfolgen und Käufen (Android, schaltet sich mit den Soundeffekten ab).

### Einstellungen und Konto

- **Minispiele laden bei Bedarf** – jedes Minispiel und jedes Blitz-Spiel
  ist eine eigene kleine Datei, die erst beim Öffnen kommt; die Rekorde stehen
  trotzdem sofort in der Liste ([`components/minigames/bests.ts`](components/minigames/bests.ts)).
  So startet die Halle schneller ([Haupt-README](../README.md#für-alle-module)).
- **Benachrichtigungen** – in den Einstellungen ein Hauptschalter (🔔 AN /
  🔕 AUS) und je einer für „Überholt!“, Nachrichten an dich, den
  Gruppenchat und die Abend-Erinnerung an die Blitz-Challenge (beide
  standardmäßig aus). Gilt für all deine Geräte und auch in der
  Zeitreise ([Haupt-README](../README.md#für-alle-module)); „Auf diesem Gerät
  erlauben“ bzw. „Nicht auf diesem Gerät“ steuert das einzelne Gerät.
- **Plauderecke** – hinter dem Griff am rechten Rand unter „Schnellzugriff“
  („☏ PLAUDERECKE“): mit den anderen Gästen schreiben, alle zusammen oder zu
  zweit, im Pixel-Look der Halle; dieselben Gespräche wie in der Zeitreise
  (Details in der [Haupt-README](../README.md#für-alle-module)). Ein roter
  Punkt am Griff zeigt neue Nachrichten, auf Wunsch kommen Nachrichten an
  dich und aus dem Gruppenchat als Push.
- **KI-Hilfe zur App** – ganz unten rechts über dem Laufband ein „?“-Knopf
  im Pixel-Look. Er öffnet einen Chat für alle Fragen über RetroMind (Halle,
  Coins, Suche, Einstellungen, Zeitreise), der nur aus den Funktionslisten
  beider READMEs antwortet (Details in der
  [Haupt-README](../README.md#für-alle-module)). Solange der Retro-Guru offen
  ist, versteckt sich der Knopf.
- **Design wählbar** unter „Bildschirm“: „Arcade“ (Standard, dunkler
  Pixel-Look mit Neonfarben), „Modul“ (mit Google Stitch entworfen: helles
  Konsolen-Plastik, weiße Modul-Karten, Vorlage in
  [`docs/stitch/gaming/DESIGN.md`](../docs/stitch/gaming/DESIGN.md)), dazu
  „Handheld“ und „Bernstein“ und die am Tresen gekauften Designs.
- **Bildschirmfarbe** – unter „Bildschirm“ ein Regler von Blau bis Orange,
  der die ganze Halle kühler oder wärmer färbt; derselbe Regler wie in der
  Zeitreise, die Einstellung gilt in beiden Apps
  ([`lib/colorTint.ts`](../lib/colorTint.ts)).
- **Musik und Ton** – Hallenmusik (Spotify-Metal oder Chiptune-Stück),
  Musik-Lautstärke (Start bei der Hälfte), Soundeffekte, gemeinsamer
  Stummschalter.
- **Sprache** – amerikanisches Englisch als Standard, Deutsch wählbar; auch
  Guru und KI-Guide antworten in der gewählten Sprache.
- **Meine Daten** – unter „Datenschutz“ lädt „Meine Daten“ alles, was die
  App im Browser gespeichert hat, als Datei herunter, „Alles löschen“ entfernt
  es von diesem Gerät ([`lib/myData.ts`](../lib/myData.ts)).
- **Profil, immer synchron** – Sammlung, Erfolge, Highscore, Coins und
  Vorlieben liegen im `localStorage` und gleichen sich wie alles in RetroMind
  mit der Zeitreise ab ([`lib/sync.ts`](../lib/sync.ts)): über die Links
  zwischen den Apps auch ohne Anmeldung, mit Google-Login über eine
  gemeinsame Datei im privaten Drive-`appDataFolder` mit allen Geräten
  ([`lib/useCloudSync.ts`](lib/useCloudSync.ts) zeigt den Stand). Ohne
  Anmeldung steht deutlich da, dass die Coins nur auf diesem Gerät liegen.
- **Feedback** – roter Knopf im Fenster hinter dem Griff; läuft über dieselbe
  `/api/feedback` wie die Zeitreise und ist in Mail und `feedback.md` mit
  „(Gaming)“ markiert.
- **Was ist neu?** – in den Einstellungen unter „Neuigkeiten“, dieselbe
  Änderungsliste wie in RetroMind (aus `CHANGELOG.md`, über
  [`lib/whatsNew.ts`](../lib/whatsNew.ts)) im Hallen-Look, mit rotem Punkt
  für Ungelesenes ([`components/WhatsNew.tsx`](components/WhatsNew.tsx)).
- **Version** – unten in den Einstellungen „Version 2.<PR-Nummer> (<Commit>)“.
- **Neu laden bleibt auf der Seite** – Halle oder Eingang, Reiter, Filter,
  Suche und ein offenes Spiel bleiben beim Neuladen erhalten
  ([`lib/pageMemory.ts`](../lib/pageMemory.ts)).
- **Als App installierbar** – Manifest, Icons und Service Worker in
  `public/gaming/`; auf der eigenen Domain liefert
  [`scripts/edition.mjs`](../scripts/edition.mjs) ein Manifest für „/“ aus, damit
  Android das Installieren auch dort anbietet. Im Hub gibt es einen
  „Als App“-Knopf, wo der Browser das kann, und in den Einstellungen unter
  „Aufs Handy“ einen Knopf, der sonst die Schritte im Browser-Menü zeigt, plus
  eine wöchentliche Kalender-Erinnerung. Steuerung auch per Pfeiltasten und
  Gamepad.

### Datenschutz

Wie die Zeitreise öffnet sich die Gaming-Edition nur für eingeladene Gäste
(Google-Anmeldung auf der Gästeseite, Liste im Adminbereich unter „Gäste“, siehe
Haupt-README); diese Anmeldung gilt drinnen gleich als Google-Anmeldung, und
wer aus der Zeitreise herüberkommt, bringt Zugang und Anmeldung mit. Kein Tracking, eingebaute Schriften. Der Retro-Guru sagt, dass er eine KI
ist (Google Gemini, nach Googles Regeln ab 18), und die Highscore-Tafel macht
aus beleidigenden Kürzeln „XXX“. Wikipedia, Wikidata, Commons und andere
Quellen holt [`api/proxy.js`](../api/proxy.js), der Browser spricht nie direkt
mit ihnen. Spotify und YouTube laden erst nach Zustimmung (widerrufbar in den
Einstellungen). Datenschutzerklärung und Impressum liegen auch auf dieser
Domain unter `/datenschutz.html` und `/impressum.html` (englisch
`privacy.html`, `imprint.html`). Der Adminbereich `/admin/` zählt anonym und
ist auch hier über fünf Tipps auf die Überschrift „Einstellungen“ erreichbar.

## Aufbau

- `gaming/index.html` ist eine zweite Vite-Seite im Repo, ausgeliefert unter
  `/gaming/`. Einstieg [`main.tsx`](main.tsx), App
  [`GamingApp.tsx`](GamingApp.tsx), Styles [`gaming.css`](gaming.css).
- `components/` (Eingang, Spieleseite, Guru, Minispiele …), `lib/` (Musik,
  Archiv, Fakten, Quests, Eggs …), `data/` (Katalog und Plattformen).
- Gemeinsam mit der Zeitreise: `api/` (Gemini, Proxy, YouTube, Spotify,
  Highscores, Statistik, Feedback), [`lib/i18n.ts`](../lib/i18n.ts),
  [`lib/mute.ts`](../lib/mute.ts), [`lib/googleLogin.ts`](../lib/googleLogin.ts),
  [`lib/musicVolume.ts`](../lib/musicVolume.ts), der Musik-Player
  ([`components/MusicDock.tsx`](../components/MusicDock.tsx)).

## Lokal ausführen

```bash
npm install
npm run dev        # dann http://localhost:3000/gaming/
npm run dev:full   # mit den /api-Funktionen (vercel dev)
```

## Deployment

Das Vercel-Projekt `retromind-gaming` baut dasselbe Repo mit der Variable
`RETROMIND_EDITION=gaming`; [`scripts/edition.mjs`](../scripts/edition.mjs)
legt dann die Gaming-Seite unter `/` ab. Das Projekt braucht eigene Variablen:

| Variable | Zweck |
| --- | --- |
| `RETROMIND_EDITION=gaming` | Gaming-Seite als Startseite |
| `GEMINI_API_KEY` | Retro-Guru, KI-Guide, Zeitschriften-Suche |
| `VITE_GOOGLE_CLIENT_ID` | Optional: Google-Login und Cloud-Sicherung (Domain als erlaubter JavaScript-Ursprung im OAuth-Client) |
| `VITE_SPOTIFY_CLIENT_ID` | Optional: Spotify-Login (Redirect-URI `https://retromind-gaming.vercel.app/`) |
| `YOUTUBE_API_KEY` | Optional: Videosuche nach Likes sortiert |
| `GOOGLE_CLIENT_SECRET` | Optional: Google-Anmeldung bleibt über die Stunde hinaus bestehen |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Optional: Upstash Redis für Highscores und Statistik (dieselbe Datenbank wie `retromind`) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Optional: eigenes Schlüsselpaar für die Überholt-Meldung per Push; ohne sie leitet der Server eins aus `GUEST_SECRET` bzw. dem Datenbank-Token ab |

Alle Variablen erklärt die [Haupt-README](../README.md#deployment-vercel).

## Bekannte Einschränkungen

- **Spotifys eingebetteter Player** lässt sich nicht leiser stellen und nicht
  einblenden; das geht nur mit Premium am Computer.
- **Bilder**: Echte Cover nur, solange RetroMind privat bleibt (siehe oben);
  Screenshots und alles andere sind eigene Pixelszenen oder frei lizenziert.
- **The Cutting Room Floor** lässt unseren Abruf nicht durch, deshalb gibt es
  dort nur einen Link.

## Ideen und offene Punkte

Feedback-To-Dos stehen in der [Haupt-README](../README.md#to-do).

### Muss

- Zurzeit nichts.

### Sollte

- **Weitere Gaming-Stitch-Screens umsetzen:** Trophäen-Schrank mit
  Fortschrittsbalken und Seltenheit, Spieleseite mit großem Screenshot oben und
  „Frag den Game-Guru“-Leiste (Entwurf in `docs/stitch/gaming/`).
- **Mehr Spiele im kuratierten Katalog** mit eigenen Tipps.
- **Eigene Domain** (kostet Geld, erst nach Rücksprache).

### Könnte

- **Versteckte Inhalte von The Cutting Room Floor direkt zeigen:** Die Texte
  dort stehen unter CC BY 3.0 und passen zu „Fakten & Geheimnisse“
  (unbenutzte Level, Debug-Menüs, Botschaften der Entwickler). Der Server von
  tcrf.net lässt unseren Abruf aber nicht durch; dafür bräuchte es eine
  Freigabe der Betreiber.
- **Mehr eigene Szenen für das Archiv:** Oft angeschaute Archivspiele könnten
  wie die Katalogspiele ein von Hand gezeichnetes Pixelbild bekommen.
- **Mehr Easter Eggs**, z. B. in Spieleseiten oder Minispielen.
- **Endgegner ausbauen:** Push „Ein neuer Endgegner ist da“, Bosskampf-Musik
  während des Kampfs, mehr Bosse und Bosse mit Schnellspielen (Snake,
  Invaders …), ein Gemeinschafts-Boss, den alle zusammen besiegen, oder ein
  Kopfgeld auf den Ersten einer Highscore-Tafel.
- **Beliebteste Spiele zuerst:** die Bestenliste nach Likes sortieren oder ein
  „Lieblingsspiel der Halle“ auf der Startseite zeigen.
- **Mehr Blitz-Spiele:** etwa ein Sound-Sprint (welches Spiel klingt so?), dazu mehr
  Spiele für Konsolen- und Jahres-Sprint, eine Challenge-Serie mit Bonus für 7 Tage am
  Stück und Challenges für die Kartenspiele.
- **Mehr Legenden & Mythen:** weitere Geschichten (etwa „Sonic 2 hat eine
  verschollene Zone“, „Lara Crofts Name kam aus einem Telefonbuch“), eine
  Legende pro Katalogspiel und Coins für richtig geratene.
- **Echtzeit-Duelle zu zweit:** Pong, Snake oder Blockstapler gleichzeitig
  gegeneinander, direkt von Gerät zu Gerät (WebRTC). In manchen Handynetzen
  braucht das einen kostenpflichtigen Vermittlungsdienst, also erst nach
  Rücksprache.
- **Rundenbasiert gegen Freunde:** ein Gast fordert einen anderen zum
  Quiz-Duell oder Blackjack heraus, über die vorhandene Datenbank.
- **Mehr Preise am Tresen:** geheime Minispiele, Deko für die Halle (Poster,
  Neonschilder, ein Flipper im Hintergrund) und ein „Cheat“, der ein
  vergessenes Spiel als Geheimtipp aufdeckt.
- **Mehr Konsolen für die Retro-Konsole:** C64, Amiga, MS-DOS oder
  PlayStation (brauchen größere Emulator-Bausteine oder BIOS-Dateien, die wir
  nicht mitliefern dürfen) und weitere freie Homebrew-Spiele mit klarer Lizenz,
  vor allem für den Mega Drive. Die Sammlung „retrobrews“ scheidet aus: Ihre
  Spiele sind nur für diese Sammlung freigegeben.
- **Mehr Minispiele in der Zock-Ecke** (etwa Galaxian, Centipede, ein
  Wüstenlauf mit Sprungknopf oder Minesweeper) und Sudoku in mehreren
  Schwierigkeitsstufen.
- **Spielstände der Retro-Konsole synchronisieren:** Sie liegen in der
  IndexedDB des Emulators und bleiben bisher auf dem Gerät.
- **Mehr Kartenspiele:** Mau-Mau oder Texas Hold’em gegen Computer-Gegner,
  Teilen beim Blackjack, Solitär mit drei Karten ziehen oder Spider.
