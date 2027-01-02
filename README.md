# RetroMind

**Zeitreise: https://retromind.vercel.app** · **Gaming-Edition: https://retromind-gaming.vercel.app**

RetroMind ist eine interaktive, KI-gestützte Reise durch die eigene
Vergangenheit. Die App führt Jahrzehnt für Jahrzehnt (1960–2010) zurück,
stellt persönliche Erinnerungsfragen, **sammelt die Antworten** und fasst sie
zu einem exportierbaren **Erinnerungs-Buch** zusammen. Die Gaming-Edition
macht dasselbe für Videospiele ab 1970 – nach oben offen, aktuell mit
Einträgen bis 2026, und es kommt laufend neues Material dazu.

Alle Änderungen an beiden Apps stehen in der [CHANGELOG.md](CHANGELOG.md).
Die Gaming-Edition hat zusätzlich eine eigene [README](gaming/README.md) und
[CHANGELOG](gaming/CHANGELOG.md).

## Wofür es RetroMind gibt

- **Erinnerungen wecken:** Bilder, Stichworte, Musik und Fragen aus der
  eigenen Kindheit und Jugend holen Dinge zurück, an die man lange nicht
  gedacht hat.
- **Erinnerungen festhalten:** Was dabei hochkommt, wird nicht nur erzählt,
  sondern aufgeschrieben und landet in einem Buch, das man ausdrucken,
  verschenken oder weitergeben kann.
- **Wiederentdecken:** Die Gaming-Edition hilft, vergessene Spiele von
  damals wiederzufinden, mit Bildern, Hintergründen, Tipps und Links zum
  Weiterspielen oder Anschauen.

## Warum RetroMind entwickelt wurde

RetroMind ist ein eigenständiges Projekt von Marco Schlude, ursprünglich in
Google AI Studio als Prototyp entstanden und im Umfeld der Sm@rt-App-Familie
zu einer vollständigen App ausgebaut. Die Idee: Erinnerungen gehen verloren,
wenn niemand nachfragt. Eine App, die gezielt und persönlich nachfragt, den
Ton und die Musik der jeweiligen Zeit trifft und das Ergebnis als Buch
festhält, macht aus Nostalgie etwas Bleibendes. Dabei gilt: Die Daten gehören
den Nutzer:innen. Alles bleibt zuerst auf dem eigenen Gerät, eine Sicherung im
eigenen Google Drive ist freiwillig, und es gibt keinen zentralen Speicher.

## Was RetroMind kann

### Zeitreise

- **Schnelldurchlauf** ([`components/QuickTour.tsx`](components/QuickTour.tsx),
  [`lib/quickTour.ts`](lib/quickTour.ts)) – für alle mit wenig Zeit: Der Knopf
  unter der Stube (und unter der Themenauswahl) startet einen Flug durch das Foto des Zimmers, elf Stationen
  mit je einem Satz, zum schnellen Durchtippen oder Wischen. „Ausprobieren“
  öffnet den Bereich, danach geht es an der nächsten Station weiter; am Ende
  stehen alle Bereiche zum Antippen.
- **Antwortet auf jede Berührung** – jeder Knopf, jede Karte und jeder Link
  gibt sofort ein leises Holz-„Tock“, ein kurzes Summen auf dem Handy, einen
  Lichtring vom Finger aus und ein kleines Nachfedern; jeder Knopf zündet dazu
  ein kleines Feuerwerk in Feuerfarben, je größer der Knopf, desto größer.
  Zwischen den Halten
  blättert hörbar eine Seite um, der neue Halt gleitet von der Seite herein,
  in die die Reise geht, und ein Lichtstreif zieht vorbei. Inhalte schweben
  beim Scrollen nacheinander herein, Fenster öffnen sich mit einem „Plopp“,
  gespeicherte Erinnerungen werden mit Spieluhr-Glöckchen und Sternen und
  Herzen gefeiert. Im Hintergrund tanzt Staub im Licht (Glühwürmchen in
  Nachtschicht), der Sekundenzeiger der Reiseuhr tickt, und nach einer Weile
  ohne Tippen atmet der Knopf zum nächsten Halt. Alle Klänge sind selbst
  erzeugt, kurz und leise; bei weniger Bewegung bleibt nur ein ruhiges
  Aufleuchten ([`lib/microFx.ts`](lib/microFx.ts),
  [`lib/uiSounds.ts`](lib/uiSounds.ts),
  [`components/AmbientLife.tsx`](components/AmbientLife.tsx)).
- **Sofort gespeichert** ([`lib/drafts.ts`](lib/drafts.ts)) – jede Auswahl und jeder
  Text in einer Frage liegt ab dem Antippen auf dem Gerät. Nach einem Neustart der App
  steht alles wieder da, bis die Frage beantwortet oder übersprungen ist. Von allem
  Gespeicherten liegt eine zweite Kopie in IndexedDB
  ([`lib/safeStore.ts`](lib/safeStore.ts)), die auch ein hartes Beenden übersteht.
- **Der rote Faden** ([`lib/redThread.ts`](lib/redThread.ts),
  [`components/StubeHub.tsx`](components/StubeHub.tsx)) – nach dem Start wird nichts
  gefragt: Ein Ding in der Stube leuchtet und sagt, wozu es da ist („Fang hier an“),
  danach das nächste, bis zu drei Stationen je Tag und Reiseziel. Wer etwas anderes will,
  tippt einfach das an. Der Tacho nennt dieselbe Station.
- **Dein Thema** ([`lib/topics.ts`](lib/topics.ts), [`lib/topicQuiz.ts`](lib/topicQuiz.ts),
  [`components/TopicCheck.tsx`](components/TopicCheck.tsx),
  [`components/TopicTeaser.tsx`](components/TopicTeaser.tsx)) – auf der Karte
  unter der Stube (bis 2027-01-02 bei jedem Start): „Was interessiert dich gerade am meisten?“ mit zwölf Themen (Hobbys und
  Spielzeug sind seit 2026-12-30 eines davon). Dann
  drei Fragen dazu, eine über einen selbst (die Antwort kommt ins
  Erinnerungsbuch) und zwei zum Raten mit einer kleinen Geschichte. Fragen über
  einen selbst haben Antworten zum Antippen und ein Feld für eigene Worte,
  überspringen lässt sich jede. Oben rechts
  führt ein Knopf in den passenden Bereich, bei Gaming in RetroMind Gaming. Die
  Karte unter dem Zimmer merkt sich das Thema. Wer keine Fragen will, tippt oben
  auf „Direkt in die Stube ✕“.
- **Deine Gaming-Jugend** ([`lib/youthGames.ts`](lib/youthGames.ts),
  [`lib/youthGamesMore.ts`](lib/youthGamesMore.ts) mit zusammen rund 170 Spielen und Reihen,
  [`lib/gameYouth.ts`](lib/gameYouth.ts), [`components/GameRound.tsx`](components/GameRound.tsx),
  [`components/GameYouth.tsx`](components/GameYouth.tsx)) – im Thema Gaming
  sechs Cover aus der eigenen Jugend zum Antippen und eine kleine
  Frage (auch die Blitz-Mission fragt nach den eigenen Spielen). Der
  Bereich hinter der Spielkonsole im Jugendzimmer und der pinken Karte zeigt das
  Regal nach Jahren, die Sammlung EA Sports BIG, alle Teile einer Reihe zum
  Abhaken, Videos und Platz für die eigene Geschichte. Eigene Spiele
  ([`components/AddGame.tsx`](components/AddGame.tsx)) kommen einzeln, in eine
  bekannte oder in eine eigene Reihe dazu, auch ohne Treffer im Archiv. Der Katalog ist von Hand
  für eine Jugend zwischen etwa 1990 und 2010 gebaut; wer in einer anderen Zeit
  jung war, sieht den Bereich nicht.
- **Foto-Stube als Startseite** ([`components/StubeHub.tsx`](components/StubeHub.tsx),
  [`lib/daylight.ts`](lib/daylight.ts), [`phases/IntroPhase.tsx`](phases/IntroPhase.tsx),
  Fotos in [`public/stube/`](public/stube/)) –
  im Fotoalbum ist die Startseite kein langer Schlauch mehr, sondern ein
  fotorealistisches Wohnzimmer der frühen 80er (mit ChatGPT erzeugt, in vier
  Lichtstimmungen: Sonnenaufgang, Tag, Abend mit Lampe, Nacht mit Mond).
  Jeder Gegenstand ist ein Bereich: der Wandkalender „Gegenwart“
  (Live-Nachrichten, Heute im Spiel und der Brief), der Fernseher (Videos aus dem
  Reisejahr in dreizehn Programmen, [`components/StubeTv.tsx`](components/StubeTv.tsx)),
  der Computer (Heimcomputer im Jugendzimmer der 80er, PC in dem der 90er und in
  den Zimmern der 2000er; öffnet die Spielhalle sofort, ohne Zwischenseite), das Kassettenradio (Radio, Musik
  meiner Kindheit, Lieblingssongs), das Fotoalbum auf dem Couchtisch
  (Zugfahrt, Buch, dein Jahr, Heute damals, Familienbuch), das Fenster (startet Back to
  the Future sofort mit dem Zeitsprung, ohne Zwischenseite) und das Telefon (Gäste-Chat, RetroMind
  immer zur Hand). Ein Tipp lässt den Gegenstand aufleuchten und zoomt in den
  Bereich, „Zurück in die Stube“ oder die Zurück-Taste des Handys führt
  wieder hinein. Rote Zettel zeigen, was offen ist („4 offen“ am Kalender,
  „Neu“ am Telefon bei neuen Nachrichten, am Fenster bis Back to the Future
  einmal offen war). Das Bild lebt: der Fernseher flimmert, die Lampe glüht,
  im Sonnenlicht tanzt Staub, aus dem Radio steigen Noten, das Zimmer atmet
  langsam und bewegt sich mit, wenn man das Handy neigt; Regen und Schnee vom
  Fensterwetter laufen über die Scheibe. Das Zimmer bleibt von Haus aus
  dunkel, nur Neon, Lichterketten und Bildschirme leuchten, und auch die Seite
  drumherum, die geöffneten Bereiche und die Karte „Als Nächstes“ bleiben
  dunkel wie der Start ([`components/darkAreas.css`](components/darkAreas.css)). Auf Wunsch
  („Auto“ an der Deckenlampe) wechselt das Licht zu jeder vollen
  Stunde und folgt der echten Sonne: Sonnenauf- und -untergang werden für
  heute ausgerechnet (am Ort des Fensterwetters, sonst Mitte Deutschlands),
  und die vier Fotos blenden passend ineinander; tief in der Nacht wird es
  bis 2 Uhr noch etwas dunkler. Darunter steht, welches Licht gerade ist und
  wann die Sonne auf- und untergeht.
  Unter dem Bild lässt sich das Zimmer umschalten
  ([`lib/stubeRoom.ts`](lib/stubeRoom.ts), Fotos in
  [`public/stube/90er/`](public/stube/90er/)): neben dem Wohnzimmer der
  80er gibt es ein Jugendzimmer der 90er mit der typischen Unordnung
  (Klamotten auf dem Boden, Pizzakarton, Konsole mit Kabelsalat,
  durchsichtiges Telefon, Kompaktanlage, Poster, Leuchtsterne an der Decke,
  Freundebuch auf dem Sitzsack). Alle Bereiche, Lichtstimmungen und Effekte
  gibt es dort genauso, dazu glüht die Lavalampe.
  Welches Zimmer man sieht, entscheidet das Alter am Reiseziel: 0–12 das
  Kinderzimmer voller Spielzeug, 13–21 das unordentliche Jugendzimmer (je
  nach Jahr im Stil der 70er, 80er, 90er oder 2000er), sonst das
  aufgeräumte Wohnzimmer (ab 2000 das moderne); von Hand gewählt gilt es bis zum nächsten Ziel. Von den neuen
  Zimmern gibt es nur Tagfotos (ChatGPT); Morgen, Abend und Nacht überträgt
  [`scripts/stube-rooms.py`](scripts/stube-rooms.py) aus den Lichtbildern des
  Wohnzimmers. Die beiden Zimmer der 2000er baut
  [`scripts/stube-rooms-2000.py`](scripts/stube-rooms-2000.py), mit eigenen
  Deckenlampen. Tapeten, im Wohnzimmer auch Vorhänge und Sessel, tragen die
  Farben von Jahrzehnt und Alter ([`lib/stubeStyle.ts`](lib/stubeStyle.ts));
  die Flächen schneidet [`scripts/stube-colors.py`](scripts/stube-colors.py)
  aus den Fotos aus.
  Ein Tipp auf die Deckenlampe stellt das Licht von Hand um: „Auto“ (echte
  Sonne), Morgen, Tag, Abend, Nacht und wieder „Dunkel“. Das Schild an der Lampe zeigt,
  was gerade gewählt ist, darunter führt „zurück zu dunkel“
  direkt zurück. Der Wechsel fließt: das nächste Bild wird erst fertig
  geladen, dann blenden Foto, Lampenschein, Staub und Fernsehflimmern in
  etwa 2,5 Sekunden ineinander über (auch beim stündlichen Lichtwechsel).
  Am **Fernseher** der Stube wird beim ersten Mal nach den Sendern und dann nach den
  Sendungen von früher gefragt ([`components/TvAsk.tsx`](components/TvAsk.tsx), Listen in
  [`lib/youthTv.ts`](lib/youthTv.ts), nach Geburtsjahr gefiltert: 4 bis 20 Jahre); die
  gewählten laufen dort als eigene Programme mit ihren Intros
  ([`components/StubeTv.tsx`](components/StubeTv.tsx)). Die Frage in zwei Schritten
  teilt sich der Fernseher mit der Haustür
  ([`components/TwoStepAsk.tsx`](components/TwoStepAsk.tsx)).
  Unter der Decke hängt ein Fernseher, in dem ohne Ende Musikvideos aus dem
  Reisejahr und den Jahren drumherum laufen
  ([`components/CeilingTv.tsx`](components/CeilingTv.tsx), gerendert mit
  [`scripts/stube-ceiling-tv.py`](scripts/stube-ceiling-tv.py)): nur mit vollen
  Effekten und nach der Einwilligung für YouTube, stumm neben der eigenen Musik,
  der kleine Lautsprecher daran schaltet den Ton an. Ein Tipp auf den Fernseher
  öffnet das Video groß ([`components/MusicVideos.tsx`](components/MusicVideos.tsx),
  auch ohne volle Effekte), darunter passende Videos zum Antippen: aus dem
  Reisejahr, von derselben Band, aus den Jahren drumherum und aus dem Jahrzehnt.
  Ist ein Fernseher stumm, läuft die eigene Musik weiter.
  Rechts geht die Stube in ein offenes Kaminzimmer mit flackerndem Feuer über
  ([`components/Annexes.tsx`](components/Annexes.tsx), gerendert mit
  [`scripts/stube-weite.py`](scripts/stube-weite.py), die Balken an den
  Übergängen mit [`scripts/stube-balken.py`](scripts/stube-balken.py)); am PC
  reicht das Zimmer fast über die ganze Bildschirmbreite.
  Rechts davon endet das Haus in einer Diele mit der Haustür
  ([`components/FrontDoor.tsx`](components/FrontDoor.tsx), ebenfalls
  `scripts/stube-weite.py`) in der Seitenwand: Antippen, „Sicher raus? (Vorsicht:
  Gefährlich)“ bejahen, dann reißt eine Böe sie auf, Blätter wehen herein, das Handy
  vibriert kräftig, und man steht draußen; zurück geht es durch dieselbe Tür von außen.
  Draußen gilt immer das echte Tageslicht (`useStreetLight` in
  [`lib/daylight.ts`](lib/daylight.ts)). Am Weg stehen Bäume, deren hängende Äste
  sich im Takt des Windes biegen, den man hört
  ([`components/StreetTrees.tsx`](components/StreetTrees.tsx), gerendert mit
  [`scripts/strasse-baeume.py`](scripts/strasse-baeume.py)), und manchmal regnet es
  zufällig ([`components/StreetWeather.tsx`](components/StreetWeather.tsx),
  [`lib/streetWeather.ts`](lib/streetWeather.ts)). Der Wind ist eine echte Aufnahme
  (freesound.org 640662 von felix.blume, CC0), der Regen auch (523722 von
  klankbeeld, CC BY 4.0; der Name steht unten am Aushang); beides schneidet
  [`scripts/strasse-wetter.py`](scripts/strasse-wetter.py). Unterwegs erscheinen
  zufällige Dinge aus Kindheit, Jugend und Erwachsenenleben, passend zum Geburtsjahr
  ([`components/WayThings.tsx`](components/WayThings.tsx),
  [`lib/wayThings.ts`](lib/wayThings.ts), Bilder von Wikimedia Commons, als Aufkleber
  ausgeschnitten in [`lib/stickers.ts`](lib/stickers.ts)); was wichtig war,
  lässt sich ins Erinnerungsbuch merken und steht im Fotoalbum unter „Fundstücke vom Weg“
  ([`components/WayFinds.tsx`](components/WayFinds.tsx)). Drei
  Ghettoblaster spielen dazu Songs der Jugend als 30-Sekunden-Ausschnitte: Beim ersten
  Verlassen des Hauses wird einmal nach Genres und dann nach Bands gefragt
  ([`components/MusicAsk.tsx`](components/MusicAsk.tsx),
  [`lib/youthBands.ts`](lib/youthBands.ts)), gespielt wird, was diese Bands zwischen dem
  12. und 20. Lebensjahr veröffentlicht haben; wer überspringt, hört eine feste Mischung
  über `api/spotify-preview`, auf Wunsch ganz in Spotify
  ([`lib/streetSongs.ts`](lib/streetSongs.ts),
  [`components/StreetRadio.tsx`](components/StreetRadio.tsx), gerendert mit
  [`scripts/strasse-radio.py`](scripts/strasse-radio.py)).
  Von dort führt eine Straße zur Kneipe
  ([`components/Street.tsx`](components/Street.tsx), gerendert mit
  [`scripts/stube-strasse.py`](scripts/stube-strasse.py)), die von neu und sauber
  zu alt und dreckig wird. Schritte, Umgebung und Musik altern mit
  ([`lib/streetSound.ts`](lib/streetSound.ts), gebaut mit
  [`scripts/strasse-ton.py`](scripts/strasse-ton.py) aus CC0-Aufnahmen und „Iron
  House“). Antippen kann man Telefonzelle, Kaugummiautomat, Fahrrad, Klingel,
  Litfaßsäule, Neonschild, Katze, Dose und Pfütze; an Silvester gibt es Raketen.
  Am rechten Ende ist eine alte, verratzte Tür mit Blechschild
  ([`components/PubDoor.tsx`](components/PubDoor.tsx), gerendert mit
  [`scripts/stube-door.py`](scripts/stube-door.py)): Antippen, sie knarrt auf,
  und man steht im „S’Kneiple“; einfach hinüberwischen geht nicht. Ein
  Backsteinpfeiler mit Leuchtschild und eine rostige Kette
  ([`scripts/stube-absperrung.py`](scripts/stube-absperrung.py)) trennen den
  Eingang von der Straße. Zur Tür hin wird es dunkler und nebliger, die eigene
  Musik ganz leise (in der Spotify-App pausiert sie), die Kneipenmusik klingt
  durchs Holz, der Weg dorthin ist zäh und voller schwerer Schritte, und über der Tür flackert eine alte Glühbirne mit Wackelkontakt.
  Hinter der Tür liegt der Hobbyraum
  ([`components/HobbyRoom.tsx`](components/HobbyRoom.tsx), gerendert mit
  [`scripts/stube-hobby.py`](scripts/stube-hobby.py) in denselben vier
  Lichtstimmungen): Flipper, Tischkicker (gegen den Computer oder zu zweit an
  einem Handy), Dart (301), dahinter eine Gaststube mit Tischen, Kachelofen und
  Fenstern zur Stadt (ebenfalls `scripts/stube-weite.py`) und im Hinterzimmer Billard (8-Ball gegen den Wirt
  oder zu zweit; der Finger führt den Queue hinter der Weißen, die Kraft zieht
  man unten nach links, Plus und Minus stellen beides fein ein, Hinweise stehen über dem Tisch, gestoßen wird
  erst per Knopf; [`lib/billard.ts`](lib/billard.ts), Raum aus
  [`scripts/stube-billard.py`](scripts/stube-billard.py)) zum Selberspielen
  ([`components/roomgames/`](components/roomgames/)), mit Bestenliste (die vom Billard
  hängt als krakelig mit Kreide beschriebene Tafel hinter dem Tisch, antippen zeigt Spiele, Siege und
  Quote und schreibt den eigenen Nickname an;
  [`components/PoolBoard.tsx`](components/PoolBoard.tsx)), dazu ein
  Tresen mit Kaffeemaschine und Zapfhahn. Er ist eine kleine Eckkneipe: eine
  einzige Glühlampe, dichte Rauchschwaden
  ([`scripts/kneipe-rauch.py`](scripts/kneipe-rauch.py)), Aschenbecher,
  verschlissene Barhocker.
  Am Tresen sitzen bei jedem Besuch zwei oder drei Stammgäste, trinken,
  rauchen, reden miteinander, prosten sich zu und brummeln beim Antippen
  ([`components/PubGuests.tsx`](components/PubGuests.tsx), gerendert mit
  [`scripts/stube-guests.py`](scripts/stube-guests.py)).
  Im Hintergrund läuft eine echte Bar, und immer wieder stößt jemand an
  (freesound.org 636042 von USBMED_Ambiences_Sound_Library, CC BY 4.0, und
  179438 von HDM2013, CC BY 3.0, geschnitten mit
  [`scripts/kneipe-bar.py`](scripts/kneipe-bar.py); die Namen stehen unten am
  Aushang). Ab und zu rülpst ein Gast, und irgendwo zischt eine Bierdose auf
  (freesound.org 250087 von squashy555 und 718391 von Lauerviolence, beide CC0,
  geschnitten mit [`scripts/kneipe-gast.py`](scripts/kneipe-gast.py)). Die Tür knarzt beim
  Rein- und Rausgehen und fällt hinter einem zu (freesound.org
  367157 von jittels, CC BY-NC 3.0, also nur, solange RetroMind kein Geld verdient;
  geschnitten mit [`scripts/kneipe-tuer.py`](scripts/kneipe-tuer.py)). Drinnen klingen Türglocke und eine
  Soul-Ballade aus der Musikbox ([`lib/pubSound.ts`](lib/pubSound.ts);
  freesound.org 817423 von SergeQuadrado, CC BY-NC 4.0, also nur, solange
  RetroMind kein Geld verdient; vorbereitet mit
  [`scripts/kneipe-ballade.py`](scripts/kneipe-ballade.py)), die eigene Musik wird
  beim Öffnen der Tür leiser und wartet so lange (in der Android-App dämpft
  Android dafür die Spotify-App, `duck` in
  [`SpotifyRemotePlugin.java`](android-app/native/SpotifyRemotePlugin.java)); ein Tipp auf die Musikbox schaltet für diesen Besuch um, und draußen ist alles wie zuvor.
  Außerdem hängt dort ein Aushang mit Marken, Konsolen, Games, Spielzeug,
  Naschen, Technik und Fernsehen von damals zum Abhaken, mit freien Bildern von
  Wikimedia Commons und den Hüllen der Games ([`lib/oldBrands.ts`](lib/oldBrands.ts)).
  Beim Antippen schwingt die Lampe wie ein echtes Pendel an der Decke aus
  (sie ist aus den Fotos ausgeschnitten, [`public/stube/lampe/`](public/stube/lampe/),
  die Fotos darunter sind ohne Lampe).
  Das Fenster ist gekippt, und es weht herein
  ([`components/StubeWind.tsx`](components/StubeWind.tsx)): Spitzengardinen,
  Vorhänge, Pflanzen und Kalender bewegen sich, die Lampe schwingt leicht mit.
  Die Windstärke wechselt alle paar Sekunden zufällig zwischen fast windstill,
  Brise und Böe; bei Gewitter im Fensterwetter weht es stärker. Der Wind ruht,
  solange ein Bereich offen oder die Stube nicht zu sehen ist; bei „weniger
  Bewegung“, ohne WebGL oder auf überforderten Handys bleibt das Foto still.
  Gekipptes Fenster und Bewegungskarte (`wind.webp`) erzeugt
  [`scripts/stube-window.py`](scripts/stube-window.py).
  Die Zimmer der 2000er, 90er und 80er haben **Tiefe (Parallax)**: Beim Wischen
  durchs Zimmer, Neigen oder mit der Maus bewegt sich Nahes gegen Fernes, und
  etwa alle 20 Sekunden schaut sich die Stube kurz von selbst um. Dieselbe
  WebGL-Schicht zeichnet dafür das ganze Foto nach einer Tiefenkarte
  (`tiefe.webp`, eine je Zimmer für alle vier Lichter, aus
  [`scripts/stube-depth.py`](scripts/stube-depth.py)); Lampe, Farben und
  Tippflächen wandern mit. Nur das Kinderzimmer bewegt sich noch
  als ganzes Bild.
  **Doppelt so breit** sind bisher das Jugend- und das Wohnzimmer der 2000er und die
  Jugendzimmer der 70er, 80er und 90er: Ein zweites Foto
  schließt rechts an ([`scripts/stube-wide.py`](scripts/stube-wide.py)), und
  [`scripts/stube-join.py`](scripts/stube-join.py) macht daraus einen Raum ohne
  sichtbare Naht. Darin stehen ein PC, in den 70ern ein Telespiel (Spielhalle), Pinnwand (Helden deiner
  Jugend), Bücherregal („Damals & heute“) und Modelleisenbahn (Zugfahrt).
  **Am Computer** nutzt die ganze App die Bildschirmbreite
  ([`components/wide.css`](components/wide.css)): Man sieht das ganze Zimmer
  samt Weg zum Kneiple, Bereiche und Fragen legen sich nebeneinander.
  **Durchs Zimmer wischen** ([`components/useStubePan.ts`](components/useStubePan.ts)):
  Das Zimmer ist gut 1,4-mal so breit wie sein Rahmen. Seitliches Wischen (oder
  Ziehen mit der Maus) verschiebt den Ausschnitt, er läuft weich nach und bleibt
  stehen; hoch und runter scrollt weiter die Seite. Pfeile am Rand nennen, was
  dort liegt und offen ist, und führen hin. Verschoben wird per CSS, das geht
  auch ohne WebGL, ohne Tiefe und bei „weniger Bewegung“ (dann ohne Nachlaufen).
  Solange niemand eingreift, **schwenkt der Blick von selbst** ganz langsam
  durchs Zimmer, hin und her. Tippen, Wischen, die Pfeile, die Tastatur oder ein
  geöffneter Bereich beenden das, bis man das nächste Mal in die Stube kommt;
  bei „weniger Bewegung“ bleibt der Blick stehen.
- **Live-Nachrichten in der „Gegenwart“** ([`components/LiveNews.tsx`](components/LiveNews.tsx)) –
  der Wandkalender der Stube zeigt ganz oben Livestreams von
  Nachrichtensendern über deren eigene YouTube-Streams (bis 2026-12-22 in Back
  to the Future). Startet erst auf „Live einschalten“ oder mit einem Tipp in
  der Senderliste, die immer alle Sender zeigt. Ist ein gewählter Sender gerade
  nicht live, laufen seine neuesten Videos; nur solange noch keiner gewählt
  wurde, übernimmt der nächste. „Weiter“ zum nächsten Sender, großes Bild quer; die Musik pausiert solange und kommt beim Ausschalten oder
  Schließen zurück. YouTube lädt erst nach Zustimmung (dieselbe wie beim
  Jahresvideo, widerrufbar in den Einstellungen).
- **Motor in der Stube** ([`lib/stubeEngine.ts`](lib/stubeEngine.ts),
  [`components/EngineSwitch.tsx`](components/EngineSwitch.tsx)) – leise läuft
  der Golf vom App-Start im Leerlauf mit (Schleife aus derselben
  CC0-Aufnahme). Unter Musik wird er leiser, bei Fernsehen, Nachrichten,
  Ansagen, im Hintergrund und bei „Ton aus“ ist er still. „Motor an / Motor
  aus“ unter dem Zimmer schaltet ihn ab, gemerkt pro Gerät.
- **Alte Zeitungen an der Wand** ([`components/Newspaper.tsx`](components/Newspaper.tsx),
  Seiten in [`lib/newspapers.ts`](lib/newspapers.ts), Plätze in
  [`lib/wallThings.ts`](lib/wallThings.ts)): gerahmte Titelseiten des erfundenen
  „RetroMind Kurier“ mit echten Ereignissen des Jahrzehnts und echten, frei
  lizenzierten Pressefotos von Wikimedia Commons (über den eigenen Server, mit
  Urheber und Lizenz). Antippen, und die Zeitung wirbelt groß ins Bild. Auch im
  Hobbyraum und in der Gaming-Edition. Ist ein Foto nicht zu haben, steht dort
  eine Zeichnung oder das Jahr.
- **Marken von früher hinter der Theke** ([`components/OldPosters.tsx`](components/OldPosters.tsx),
  [`lib/oldPosters.ts`](lib/oldPosters.ts)): acht Marken mit bekannten,
  freien Bildern von Wikimedia Commons (Coca-Cola, VW Käfer, Game Boy, Walkman,
  Atari 2600, Polaroid, C64, Michelin), der Name groß darüber. Vier hängen dort,
  beim nächsten Besuch die anderen vier. Antippen, und eins rollt sich groß aus,
  mit Urheber und Lizenz. Sie liegen über den gerenderten Plakaten der Fotos.
- **Leuchten und Neon in der Stube** ([`components/StubeGlow.tsx`](components/StubeGlow.tsx)):
  Fernseher und Computer zeigen kleine gezeichnete Szenen (Sonnenuntergang,
  Testbild, Farbwirbel, Weltraumspiel, Labyrinth) und färben die Wand mit
  ihrem Licht. Dazu Lichterketten, Neonrahmen, pulsierende
  Lautsprecher mit Equalizer, Licht und Signal an der Eisenbahn, funkelnde
  Leuchtsterne; Farben je Jahrzehnt, nachts am stärksten. „Party“ unter dem
  Zimmer schaltet wandernde Scheinwerfer und Discokugel dazu, gemerkt pro
  Gerät. Bei „Bewegung reduzieren“ steht alles still.
- **Song zu den Spotify-Lieblingssongs** ([`components/FavoriteSongs.tsx`](components/FavoriteSongs.tsx)
  `SpotifyLike`) – der grüne Knopf mit Herz und Spotify-Zeichen in der
  Musikleiste legt den laufenden Song in die Lieblingssongs auf Spotify und
  nimmt ihn beim zweiten Tipp wieder heraus; ohne Anmeldung bietet er sie an.
  Die Musikleiste steht auch unten in jedem geöffneten Bereich der Stube
  (Telefon, Radio, Fotoalbum …), in den Karten der Gegenwart und oben über den
  Spielen im Hobbyraum ([`components/MusicBar.tsx`](components/MusicBar.tsx)), ein Tipp auf den Titel öffnet den Player mit
  „Zur Playlist hinzufügen“.
- **Stube als Einstieg mit „Next:“** ([`components/Interview.tsx`](components/Interview.tsx) `NextStep`,
  [`phases/IntroPhase.tsx`](phases/IntroPhase.tsx), [`App.tsx`](App.tsx)) – die App öffnet in der
  Stube, die Zugfahrt startet nur auf Wunsch. Ein grün umrandeter Kasten
  „Next:“ (deutsch „Als Nächstes:“) zeigt genau einen nächsten Schritt
  (Jahresrätsel → offene Zugfahrt-Frage → Adventstür → Frage des Tages → Buch, darüber die Liste „Heute“) mit einem
  Knopf, der direkt hinführt. Im Fotoalbum steht er direkt unter der Foto-Stube,
  in den anderen Designs und auf jedem Halt direkt über „Willkommen im Jahr …“.
  Der dicke grüne Rahmen blinkt schnell und kräftig, solange heute noch etwas
  ansteht, und ruht, wenn alles erledigt ist. Ist alles erledigt, ist der
  Kasten eingeklappt, zeigt aber schon, was morgen kommt („Morgen: Tür 10
  im Adventskalender und eine neue Frage des Tages.“), und klappt per
  Tippen auf; „Tür öffnen“ öffnet die Tür von
  heute direkt, auch wenn der Kalender schon offen ist. Darunter steht immer
  das nächste große Ereignis nach dem Reisedatum mit Bild
  ([`components/NextEvent.tsx`](components/NextEvent.tsx), `nextBigEvent` in
  [`lib/sinceThen.ts`](lib/sinceThen.ts)); ein Tipp öffnet Bild, Text und
  Wikipedia-Link dazu.
- **Einsteigen und Heimkehr** ([`components/Interview.tsx`](components/Interview.tsx),
  [`lib/trainSounds.ts`](lib/trainSounds.ts)) – Stube und Zugfahrt blenden in
  beide Richtungen langsam ineinander über: beim Einsteigen mit lautem „tut
  tuuut“, beim Aussteigen werden die Fahrgeräusche dabei leise.
- **Station geschafft** ([`components/train/StationStamp.tsx`](components/train/StationStamp.tsx),
  [`components/Interview.tsx`](components/Interview.tsx)) – am Ende jeder
  Station der Zugfahrt landet ein Stempel „Erzählt“ mit Funken, Plopp und
  kurzem Vibrieren, dazu „Herzlichen Glückwunsch! Station … abgeschlossen“.
  Vor der Weiterfahrt zeigt eine Anzeigetafel im Fenster „Der Zug fährt ab –
  Vorsicht! Nächster Halt: …“ mit Pfiff und Hupe. Jede Antwort der Station
  lässt sich antippen und neu beantworten; „Station wiederholen“ und „Neu
  starten“ (mit Rückfrage) gibt es am Stationsende und im Fahrplan.
- **Zeitreise als Zugfahrt: das Lebensinterview**
  ([`lib/interview.ts`](lib/interview.ts),
  [`lib/trainStations.ts`](lib/trainStations.ts),
  [`components/Interview.tsx`](components/Interview.tsx),
  [`components/train/TrainParts.tsx`](components/train/TrainParts.tsx)) –
  die ganze Reise ist ein geführtes Interview, gestaltet als Zugfahrt
  (verspielt und rund, Entwurf mit Lovable, Schriften Baloo 2 und Nunito).
  Jedes Kapitel ist eine Station mit erfundenem Namen, Bahnhofsuhr mit
  eigener Uhrzeit, rundem Emaille-Schild, Wetter, Stimmung und einer eigenen
  fahrenden Landschaft im Fenster (Parallax aus SVG, Regen, Schnee, Blätter,
  Sterne; ruhig bei „Bewegung reduzieren“): Bahnhof Morgenrot (Ankommen,
  06:40, Morgennebel), Kinderwiese (Kindheit, 15:20, Sommersonne),
  Regenbogenallee (Jugend, 19:50, Regen in der Dämmerung); Sternenstadt,
  Herbsthausen, Schneeglück und die Endstation Buchbinderei stehen schon
  im Fahrplan. Eine Frage pro Bildschirm, Antworten als Karten (mehrere
  gleichzeitig, außer wo nur eine passt) oder in eigenen Worten mit
  Spracheingabe, Folgefragen greifen frühere Antworten auf. Name und
  Geburtstag sind die ersten Fragen („Uhr zurückdrehen“ lässt die
  Bahnhofsuhr rückwärts rasen) und ersetzen die Fahrkarte. Alle vier
  Antworten ein **kurzer Halt** im Jahr der Antwort (Nr. 1 Hit, Damals
  angesagt, Damals & heute, „Aussteigen in die Stube von …“), am Ende einer
  Station ein Rückblick, der **Fahrplan** zeigt alle Stationen mit Stand.
  **Überraschungswetter** ([`lib/trainWeather.ts`](lib/trainWeather.ts)):
  meistens ruhig, manchmal Sturm, Hagel, Gewitter oder Schnee nach
  Jahreszeit, neu gewürfelt an jeder Station und jede Minute; Regen ist
  **Zauberregen** (leuchtende Tropfen, Funkeln, Regenbogen). Weiter- und
  Zurückfahren ist animiert (Landschaft zieht schneller vorbei, dann sanfte
  Überblendung), Wetter blendet über Sekunden, die Bahnhofsuhr läuft langsam
  weiter. **Fahrgeräusche** ([`lib/trainSounds.ts`](lib/trainSounds.ts),
  echte Aufnahmen in `public/audio/train/`, kostenlos von Pixabay): Zughorn
  bei jeder Abfahrt und Ankunft, durchgehendes Schienenrattern solange der
  Zug rollt (schneller bei der Fahrt, etwas leiser beim Halt, nie weg),
  zufällig alle 20 bis 65 Sekunden „tut tut“; dazu
  hörbares Wetter aus Web Audio. Alles still bei Ton aus. Jedes
  „Weiterfahren“ fährt los: Knopf sinkt ein („🚂 Es geht los …“, kurze
  Vibration), Horn und kurzer Fahrtschub im Fenster, dann gleitet der
  Bildschirm langsam zur nächsten Frage (auch beim Einsteigen nach 1,6 s);
  ohne Antwort wackeln die Karten
  und ein Hinweis erscheint.
  Antworten sind Seiten im Erinnerungsbuch (`iv-<frage>` bzw. `lq-<frage>`
  mit Jahr) und stehen in `retromind.interview` (synchronisiert). In der
  Stube zeigt die Karte „Deine Zugfahrt durchs Leben“ die nächste Frage und
  „Wieder einsteigen“; der Griff am rechten Rand öffnet den Fahrplan.
- **„Wie war’s damals?“ – der Fragenkatalog**
  ([`lib/lifeQuestions.ts`](lib/lifeQuestions.ts),
  [`components/LifeQuestions.tsx`](components/LifeQuestions.tsx)) – die
  Fragen mit Jahr in der Zugfahrt (Lieblingsspielzeug, erste Platte, …)
  kommen aus diesem Katalog. Rund 25 Fragen über das eigene Leben, jede mit einem Katalog von
  Antworten, die je nach Jahr und Sprache passen (Trabant und Kadett auf
  Deutsch, Pinto und Mustang auf Englisch; bei „erste Platte“ und „unser
  Lied“ die Nr. 1 Hits der Jahre um das geschätzte Jahr), „Mehr …“ für alle,
  viele mit einem kleinen freien Bild von Wikimedia Commons
  ([`lib/answerPics.ts`](lib/answerPics.ts), auch im Themen-Check und in der
  Damals-Umfrage; beim Quiz erscheint das Bild erst mit der Lösung),
  dazu ein Feld für die eigene Antwort mit Spracheingabe. Das Jahr schätzt
  die App aus dem Geburtsjahr und dem typischen Alter, es lässt sich mit
  − und + verschieben. Danach **antwortet die Zeitmaschine**: das Jahr groß,
  sein Satz („das Jahr von …“), der Nr. 1 Hit mit „▶ Reinhören“ (nur mit
  erlaubter Musik), ein Stichwort „Damals angesagt“ und ein Paar aus
  „Damals & heute“. Jede Antwort ist eine Seite im Erinnerungsbuch (Id
  `lq-<frage>`, mit Jahr) und ein Baustein der **Lebensleiste**: Kapitel
  Kindheit, Jugend, Junge Jahre und Später mit „x von y erzählt“ und
  Fortschrittsbalken, leere Stellen („?“) stellen die nächste Frage, ein
  Tipp auf einen Baustein zeigt ihn wieder, ändert ihn oder **reist in sein
  Jahr** (Zielzeit = Geburtstag in diesem Jahr, mit Zeitmaschine und
  Ankunft). Ist
  ein Kapitel ganz erzählt, gibt es als Belohnung einen **Brief aus diesem
  Lebensabschnitt** („Liebes Ich von damals …“), der als Seite ins Buch
  kommt. In der Stube liegt danach immer die nächste Fragekarte (Karte
  „Wie war’s damals?“ unter der Stube, eine Fragekarte auf dem
  Beistelltisch zum Antippen), die Lebensleiste öffnet sich auch über den
  Griff am rechten Rand. Keine KI und keine eigene Server-Funktion: alles
  aus vorhandenen Listen, synchronisiert mit der Reise.
- **„Heute im Spiel“ statt langer Karten-Schlange** ([`components/TodayBoard.tsx`](components/TodayBoard.tsx)) –
  die vier täglichen Karten (Jahresrätsel, vergessene Gewohnheit,
  Damals-Umfrage, Frage des Tages) liegen auf der Startseite direkt unter dem
  grünen „Als Nächstes“-Kasten als vier bunte Kacheln (2 × 2) mit Zähler
  „x/4“, Fortschrittsbalken und Serie. Offene Kacheln tragen „Neu“ oder
  „Offen“ und wackeln ab und zu, erledigte bekommen einen grünen Haken. Ein
  Tipp öffnet die Karte in einem Fenster, das von unten hereingleitet; ist sie
  erledigt, führt „Weiter: …“ direkt zur nächsten offenen. „Überspringen“ oben
  links legt eine Karte für heute beiseite ([`lib/todaySkip.ts`](lib/todaySkip.ts)):
  Sie zählt nicht mehr als offen, aber auch nicht als erledigt, und lässt sich
  am selben Tag nachholen. Die Startseite ist
  dadurch etwa ein Drittel kürzer. Die Sprünge zum Jahresrätsel und zur Frage
  des Tages (grüner Kasten, Seitenleiste) öffnen jetzt dieses Fenster.
- **Jahresrätsel „Welches Jahr ist das?“** ([`lib/yearRiddle.ts`](lib/yearRiddle.ts),
  [`components/YearRiddle.tsx`](components/YearRiddle.tsx)) – jeden Tag ein
  Jahr zum Raten, für alle Gäste dasselbe, als leuchtendes Zeitmaschinen-Display
  über der Frage des Tages. Hinweise kommen aus den vorhandenen Listen
  (Ereignisse aus „Was seitdem geschah“, Nr.-1-Hit, Jahrzehnt, „das Jahr
  von …“), Jahreszahlen darin sind abgedeckt. Fünf Versuche mit Jahresrad
  (−10, −1, +1, +10, Schieber), jeder Fehlversuch sagt „später“ oder „früher“,
  grenzt den Bereich ein und deckt den nächsten Hinweis auf. Punkte 100, 80,
  60, 40, 20; mit Kürzel landet man in der **Tabelle von heute**
  ([`api/highscores.js`](api/highscores.js), Spiel `jahr` mit Tagestabelle,
  ohne „Überholt“-Mitteilungen). **Serie** (🔥 Tage in Folge) und
  **„Freunde herausfordern“** teilen das Ergebnis Wordle-artig als Quadrate
  ohne Lösung (Teilen-Menü, sonst WhatsApp und Zwischenablage). Der Spielstand
  liegt unter `retromind.riddle` und wird synchronisiert; „Neu“-Schild, bis
  das erste Rätsel gespielt ist.
- **Vergessene Gewohnheit des Tages** ([`lib/lostHabits.ts`](lib/lostHabits.ts),
  [`components/LostHabit.tsx`](components/LostHabit.tsx)) – unter dem
  Jahresrätsel jeden Tag eine Karte im warmen Sepia-Look mit etwas, das man
  früher ständig gemacht hat und heute kaum noch macht, obwohl es sich lohnt
  (40 handverlesene Gewohnheiten, zweisprachig, für alle Gäste am selben Tag
  dieselbe; jeden dritten Tag stattdessen eines von zehn **Hobbys von früher**,
  von Skateboard bis LAN-Party): „Früher“, „Warum es noch heute gut ist“ und eine kleine
  Challenge. „Hab ich gemacht“ hakt den Tag ab; die Anzahl der Woche geht mit
  Kürzel in die Wochentabelle „Old-School-Helden dieser Woche“
  ([`api/highscores.js`](api/highscores.js), Spiel `habit` mit Wochentabelle,
  ohne „Überholt“-Mitteilungen). Gespeichert unter `retromind.habits`,
  synchronisiert.
- **Damals-Umfrage** ([`lib/thenPoll.ts`](lib/thenPoll.ts),
  [`components/ThenPoll.tsx`](components/ThenPoll.tsx)) – unter der
  vergessenen Gewohnheit jeden Tag eine Multiple-Choice-Frage über früher
  (Essen, Spielzeug, Konsolen, Hobbys, was cool und was uncool war; 38
  Fragen, zweisprachig, für alle am selben Tag dieselbe). Erst nach dem
  eigenen Tipp erscheinen die Antworten der anderen als Balken mit Prozent
  und Kürzeln ([`api/highscores.js`](api/highscores.js) `?poll=Tag`, eine
  Stimme pro Gast, änderbar, 14 Tage gespeichert). Eigene Wahl unter
  `retromind.poll`, synchronisiert.
- **„Heute“ im grünen „Als Nächstes“-Kasten** ([`components/Interview.tsx`](components/Interview.tsx)
  `NextStep`) – über dem nächsten Schritt stehen alle täglichen Aufgaben zum
  Abhaken (Jahresrätsel, Adventstür bis zum 24., Frage des Tages) mit „Heute:
  x von y erledigt“, Fortschrittsbalken und Serie; jede führt mit einem Tipp
  hin. Das offene Jahresrätsel ist der erste Schritt, danach wie bisher
  Zugfahrt, Adventstür, Frage des Tages, Buch.
- **Jeden Tag etwas Neues** – unter der Stube: die **Frage des Tages**
  ([`lib/dailyQuestion.ts`](lib/dailyQuestion.ts),
  [`components/DailyQuestion.tsx`](components/DailyQuestion.tsx)), jeden Tag
  eine andere und für alle dieselbe; die Antwort wird eine Seite im
  Erinnerungsbuch. Fragen, die es auch in „Wie war’s damals?“ gibt, bekommen
  Antworten zum Antippen und ein Jahr und werden so auch ein Baustein der
  Lebensleiste. **Heute in deiner Jugend**
  ([`components/YouthToday.tsx`](components/YouthToday.tsx)): was an diesem
  Datum geschah, als man 6 bis 20 war (Wikipedia „Was geschah am …“ über den
  eigenen Proxy), mit der Nr. 1 des Jahres. Ein **Brief „Seit deinem letzten
  Besuch“** ([`components/WelcomeBackLetter.tsx`](components/WelcomeBackLetter.tsx),
  [`lib/visits.ts`](lib/visits.ts)) begrüßt alle, die nach zwei Tagen oder
  mehr wiederkommen, mit Neuigkeiten aus „Was ist neu?“ und dem Familienbuch.
- **Familienbuch** ([`components/FamilyBook.tsx`](components/FamilyBook.tsx),
  [`api/_family.js`](api/_family.js)) – jeden Montag eine Frage für alle
  eingeladenen Gäste, alle lesen alle Antworten, frühere Wochen zum
  Zurückblättern. Antworten gehen erst nach einer einmaligen Einwilligung an
  den Server (Upstash), zugeordnet einem Hash der Gast-E-Mail aus dem
  Gast-Cookie; ändern, löschen und „Alle meine Daten löschen“ entfernen sie.
- **Als App aufs Handy und Kalender-Erinnerung**
  ([`lib/install.ts`](lib/install.ts), [`components/StayInTouch.tsx`](components/StayInTouch.tsx),
  [`lib/calendarReminder.ts`](lib/calendarReminder.ts)) – Manifest, Symbole und
  Service Worker ([`public/manifest.webmanifest`](public/manifest.webmanifest),
  [`public/sw.js`](public/sw.js)). „Auf den Startbildschirm“ auf der Startseite
  und in den Einstellungen installiert mit einem Tipp, wo Chrome das anbietet,
  sonst zeigt es die Schritte für Android, iPhone oder Computer. Manifest und
  Symbole liegen vor der Gästetür, weil Android sie ohne Cookie abruft.
  „In meinen Kalender“ lädt eine `.ics`-Datei mit einer Erinnerung jeden
  Sonntag um 10 Uhr, „Google Kalender“ öffnet dieselbe als Vorlage.
- **Gast-Link ohne E-Mail** ([`api/_guests.js`](api/_guests.js),
  [`admin/AdminApp.tsx`](admin/AdminApp.tsx)) – im Admin-Bereich unter „Gäste“
  macht „Gast-Link ohne E-Mail“ einen Gast ohne Google-Konto
  (`gast-xxxxxx@gast.retromind`, nur RetroMind, Gaming und Back to the Future)
  und zeigt je einen Link für alle drei. Der Link trägt die signierte Adresse und
  setzt beim Öffnen das normale Gast-Cookie (`/api/admin?view=guestpass`). Er
  gilt, solange der Gast auf der Liste steht; „Entfernen“ schaltet ihn ab.
- **Gemütliche Stube zum Anfassen** – oben auf der Startseite, in allen
  Designs, eine gezeichnete Stube (Couch mit Häkeldecke, Stehlampe,
  dampfender Tee, Holzofen, schlafende Katze, Röhrenfernseher und in der
  Ecke ein leuchtender Spielautomat unter einem Neonschild „GAMING“), deren
  Fenster die echte Tageszeit zeigt, dazu eine Begrüßung mit Namen passend
  zur Uhrzeit. Alles darin lässt sich antippen, mit kleinen Geräuschen und
  kurzem Summen auf dem Handy: Der Fernseher startet oder setzt die Reise
  fort, Lampe und Ofen gehen an und aus (der brennende Ofen knistert hörbar),
  die Katze schnurrt, das Fenster schaltet das echte Wetter ein, Bild und
  Bücher führen zu Erkunden und Erinnerungsbuch, und der Spielautomat
  (Invader auf dem Bildschirm, blinkende Münzschlitze) fährt hoch und führt
  in RetroMind – Gaming. Retro Warm hat dazu
  Tapeten-Hintergrund, Papierkarten und Holzleisten. Auf Wunsch zeigt das
  Fenster das echte Wetter (Regen, Schnee, Gewitter, Nebel, Wolken) über
  Open-Meteo, mit Standort oder eingegebenem Ort, nur nach Einschalten
  ([`components/CozyRoom.tsx`](components/CozyRoom.tsx),
  [`lib/roomSounds.ts`](lib/roomSounds.ts), [`lib/weather.ts`](lib/weather.ts)).
  Nach der Landung ist die Stube **im Stil deines Jahrzehnts eingerichtet**
  (Tapete, Couch, Kissen, Vorhänge und ein Radio der Zeit auf der
  Fensterbank, je nach Jahrzehnt), auch in den Stuben-Ecken
  ([`lib/roomEra.ts`](lib/roomEra.ts), [`components/EraDecor.tsx`](components/EraDecor.tsx)).
- **Reiseziel-Datum frei wählbar** – auf dem Startbildschirm und unter der
  Stube zeigt die rote Zeile der Zeitschaltkreise die **Zielzeit**: ein Tipp
  darauf öffnet die Datumsauswahl des Handys oder Browsers. Ohne eigene Wahl
  ist es **das Datum von heute in dem Jahr, in dem man 16 war** (wandert jeden
  Tag mit; wer noch keine 16 ist, startet am Geburtstag), ohne Geburtstag der
  30.12.1989. Das Jahrzehnt
  des Datums richtet die Stube ein und wählt die Musik (mit Spotify-Login die
  Hits der Jahre rund um das Datum), Ankunfts-Show, Jahresvideo und
  Roboterstimme reisen in genau dieses Jahr. „↺ Zurück zu heute, als du 16 warst“
  setzt es zurück; das Jahrzehnt in den Einstellungen verschiebt das Datum ins
  gewählte Jahrzehnt. Ein selbst gewähltes Datum wird
  gespeichert und synchronisiert und gilt für den Tag, an dem es gewählt wurde ([`lib/travelDate.ts`](lib/travelDate.ts),
  [`components/TravelDatePicker.tsx`](components/TravelDatePicker.tsx)).
  Der Schalter **„Musik meiner Kindheit“** (unter der Zielzeit und in den
  Einstellungen, standardmäßig aus) lässt die Musik im Jahrzehnt der eigenen
  Kindheit, egal welches Datum gewählt ist; die Stube folgt weiter dem Datum
  ([`lib/childhoodMusic.ts`](lib/childhoodMusic.ts)). Eine neue Zielzeit
  ist eine **neue Zeitreise**: Die Zeitmaschine zieht dich mit Strudel,
  Uhrenrasen, Donner und weißem Blitz hinein wie beim Start
  ([`components/TimeWarp.tsx`](components/TimeWarp.tsx)). Im Strudel
  blitzen beim Start und bei jeder neuen Zeitreise kurz ein paar Symbole des
  Ziel-Jahrzehnts auf, nur als verwaschene, leuchtende Umrisse (z. B.
  Walkman und Zauberwürfel für die 80er, Tamagotchi und Diskette für die
  90er; [`components/DecadeGhosts.tsx`](components/DecadeGhosts.tsx)). Die
  Zeit-Tafel kommt aus dem Blitz und rattert zum neuen Datum, die Roboterstimme nennt das Jahr,
  dann ist die Stube neu eingerichtet; die Musik wechselt in diese Zeit, in
  der Weihnachtszeit auch statt der Weihnachtsmusik.
- **Was seitdem geschah** ([`lib/sinceThen.ts`](lib/sinceThen.ts),
  [`components/YearWelcome.tsx`](components/YearWelcome.tsx)) – in der
  Karte „Willkommen im Jahr …“ (über jedem Halt, im Fotoalbum unter „Dein
  Jahr“) öffnet „✨ Was seitdem geschah“ eine Zeitleiste mit den großen
  Sensationen von der Zielzeit bis heute: rund 140 handverlesene Ereignisse
  von 1950 bis 2026, jedes mit Monat, damit nur zählt, was nach dem
  gewählten Datum geschah. Einige gibt es nur auf Deutsch oder nur auf
  Englisch (Wunder von Bern, Mustang). Erst acht, dann „Alle … bis heute
  zeigen“; am Ende „Heute“ mit dem Weg in Back to the Future. Keine KI,
  kein Server. Neue Sensationen kommen als Zeile in `lib/sinceThen.ts` dazu.
- **Logo = zurück in die Stube** – ein Tipp auf die geflügelte Uhr oben
  führt von jeder Station direkt in die Stube
  ([`components/WarmChrome.tsx`](components/WarmChrome.tsx))
- **Stuben-Ecke in jeder Station** – über jeder Station der Reise steht eine
  eigene Ecke der Stube (Sessel, Fernseher, Plattenspieler, Schreibtisch,
  Bücherregal, Kuchen), mit der schlafenden Katze und je einem Ding zum
  Antippen ([`components/StationCorner.tsx`](components/StationCorner.tsx)).
- **Helden deiner Jugend** – eine Sparte beim Erkunden: die Helden jedes
  Jahrzehnts als Poster an der Wand (deutsche und amerikanische Auswahl),
  dazu ein Omni-Suchfeld, das beim Tippen von selbst sucht und neben Namen
  auch Beschreibungen versteht („der Typ mit dem sprechenden Auto“; Gemini
  findet die passenden Wikipedia-Artikel, jeder wird gegen Wikipedia
  geprüft). Jeder Held hat eine eigene Seite mit Steckbrief aus Wikidata
  (CC0), dem ganzen Wikipedia-Artikel in Kapiteln (CC BY-SA, deutsch oder
  englisch) und einem Foto nur von Wikimedia Commons unter freier Lizenz,
  immer mit Quelle, Urheber und Lizenz; alles über `/api/proxy`. „Meine
  Erinnerung dazu“ öffnet eine persönliche Frage fürs Erinnerungsbuch
  ([`phases/HeroesSection.tsx`](phases/HeroesSection.tsx),
  [`lib/heroes.ts`](lib/heroes.ts)).
- **Omas Kochbuch** – eine Sparte beim Erkunden: Leckereien von damals als
  Rezepte, zwei pro Jahrzehnt (60er bis 2010er, die eigene Zeit zuerst),
  in einem Rezeptbuch mit Lesezeichen und Karteikarten. Jedes Rezept hat
  Omas Geschichte, Zutaten zum Abhaken, Schritte, Omas Tipp und eine Frage
  fürs Erinnerungsbuch. Alle Texte sind selbst geschrieben, auf Englisch
  (US-Maße) und Deutsch
  ([`phases/CookbookSection.tsx`](phases/CookbookSection.tsx),
  [`lib/recipes.ts`](lib/recipes.ts)).
- **Damals & heute** – eine Sparte beim Erkunden: ein kleines Wörterbuch,
  das Begriffe und Dinge von damals neben das stellt, was sie heute sind
  (Wählscheibentelefon → Smartphone, Bandsalat → Ladekreis, dufte → nice).
  Jedes Paar hat eine kurze Erklärung und zwei Beispielsätze: so sagte man
  es damals, so sagt man es heute. Lesezeichen für die Jahrzehnte (60er bis
  2010er, die eigene Zeit zuerst), Themen zum Filtern (Technik,
  Jugendsprache, Alltag, Geld, Fernsehen & Musik, Spiele), eine Suche über
  alle Jahrzehnte, ein Ratespiel („Heute“ abdecken und antippen) und
  „Erinnern“ fürs Erinnerungsbuch. Die englische Fassung hat eigene,
  amerikanische Begriffe statt Übersetzungen, je rund 47 Paare pro Sprache
  ([`phases/GlossarySection.tsx`](phases/GlossarySection.tsx),
  [`lib/glossary.ts`](lib/glossary.ts)).
- **So machte man’s** – der zweite Reiter in „Damals & heute“: Wie hat
  man Alltägliches früher erledigt, wie macht man es heute, und wie viel
  sinnvoller ist der heutige Weg? Jede Karte (Waschtag → Waschmaschine,
  Autoatlas → Navi, Reparieren → Wegwerfen …) hat ein Sinnvoll-Meter von
  −5 („früher viel besser“) bis +5 („heute viel sinnvoller“). Man schiebt
  erst seinen eigenen Tipp, dann wird aufgedeckt: Wertung, Gründe als
  Pfeile (Zeit, Geld, Gesundheit & Sicherheit, Umwelt, Miteinander), ein
  Fakt mit Zahl und die andere Seite („Was früher besser war“). Filter
  „Heute besser“, „Früher besser“, „Geschmackssache“; die Karten der
  eigenen Zeit kommen zuerst, und eine Zeile zählt, wie oft man richtig
  lag. Rund 28 Karten auf Deutsch und 26 eigene amerikanische auf Englisch
  ([`phases/WaysSection.tsx`](phases/WaysSection.tsx),
  [`lib/howItWasDone.ts`](lib/howItWasDone.ts)).
- **Weihnachtszeit** – vom 1. November bis 6. Januar öffnet in Omas
  Kochbuch die Weihnachtsbäckerei (Plätzchen, Bratäpfel, Kinderpunsch), und
  die Zeitreise trägt Weihnachtslook: Lichterkette oben, viele kleine
  blinkende Lichter und Schnee hinter den Seiten, Weihnachtsrot als Akzent,
  und im Radio laufen Weihnachtslieder (Spotify „Christmas Hits“),
  ab dem 25. Dezember stattdessen „Metal Christmas“ wie in der Spielhalle. Bis
  Heiligabend klingt alle ein
  bis zwei Minuten leise ein Schlittenglocken-Jingle, jedes dritte
  Mal mit „Ho ho ho“ (stumm bei ausgeschaltetem Ton, einzeln abschaltbar,
  [`lib/xmasSounds.ts`](lib/xmasSounds.ts)). In den Einstellungen „Weihnachtslook“:
  Automatisch, jetzt an oder aus
  ([`lib/season.ts`](lib/season.ts),
  [`components/ChristmasDeco.tsx`](components/ChristmasDeco.tsx)).
- **Adventskalender** – ab dem 1. Dezember ein Tannenbaum oben rechts beim
  Gaming-Joystick (auf jeder Seite; er leuchtet mit der
  Tageszahl, solange das heutige Türchen zu ist, und öffnet den Kalender
  direkt, [`components/AdventCorner.tsx`](components/AdventCorner.tsx)) und
  eine Kachel beim Erkunden. **Ein Kalender für beide Apps** (seit
  2026-12-07): gleiche Türchen in gleicher Reihenfolge wie in der Spielhalle,
  hinter jedem Türchen die Zeitreise-Überraschung und darunter das
  Spielhallen-Geschenk mit „In der Spielhalle abholen“ (`?adventDoor=N`).
  Welche Türchen offen sind, steht in einem gemeinsamen Schlüssel
  (`markOpened` in [`lib/advent.ts`](lib/advent.ts)), der wie alle
  „retromind…“-Daten zwischen den Apps und Geräten reist. Die Erinnerung um
  18 Uhr (1.–24.12.) kommt einmal für den gemeinsamen Kalender
  (`adventMessage` in [`api/_push.js`](api/_push.js)). Inhalt der Zeitreise-Türchen:
  24 verstreute Türchen auf grünem Grund, jeden Tag geht eins mehr auf
  (bis 6. Januar bleiben alle offen, danach verschwindet die Kachel). Dahinter ein
  Weihnachtslied fürs Radio, ein Rezept aus Omas Weihnachtsbäckerei, eine
  Geschichte von Weihnachten damals oder eine Frage fürs Erinnerungsbuch.
  Geöffnete Türchen merkt sich das Gerät; mit „Weihnachtslook: an“ gibt es
  vor Dezember eine Vorschau mit allen Türchen
  ([`phases/AdventSection.tsx`](phases/AdventSection.tsx),
  [`lib/advent.ts`](lib/advent.ts)).
- **Geführte Reise in 7 Halten** – `intro → onboarding → induction → exploration → diary → book → finish`
  (Zuhause, Dein Profil, Deine Zeit, Erkunden, Tagebuch, Erinnerungsbuch,
  Ankunft). Jeder Halt heißt überall gleich
  ([`lib/stations.ts`](lib/stations.ts)) und endet mit einem großen Knopf
  „Nächster Halt: …“ und einem leisen Weg zurück
  ([`components/PhaseNav.tsx`](components/PhaseNav.tsx)).
- **80er-Auto neben der Uhr** – rechts neben der Kaminuhr auf dem
  Willkommensbildschirm steht ein fotorealistisches dunkelrotes 80er-Coupé
  nachts auf nasser Straße, nah aufs Heck gezoomt, mit gut lesbarem Kennzeichen
  „RTRMIND“, „TURBO“-Aufkleber auf der Heckscheibe und sanft glühenden
  Rücklichtern; beim Start der Zeitreise fährt es davon
  ([`components/RetroCar.tsx`](components/RetroCar.tsx), Bild:
  [`public/splash/retro-car.webp`](public/splash/retro-car.webp)).
- **Roter Faden: die Uhr führt durch die Reise** – vom Willkommensbildschirm
  bis zum Erinnerungsbuch ist die Kaminuhr das Leitbild, Stube, Fernseher
  und Buch begleiten sie nur. Über jedem Halt steht in allen Designs die
  Reiseleiste: eine kleine Uhr, deren Zeiger auf den aktuellen Halt zeigt,
  „Halt 4 von 7“ mit Namen, beim Erkunden mit Brotkrumen („Erkunden ›
  Musik“), die sieben Halte zum Antippen und der Weg zurück
  ([`components/JourneyBar.tsx`](components/JourneyBar.tsx)). Beim Lesen
  springt man über den Griff am rechten Rand zu jedem Halt.
  Ein gemeinsames Design-System (Abstände, Kanten, Schatten, Knöpfe,
  Überschriften) beschreibt [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md).
- **Motor im Leerlauf** – auf dem Startbildschirm zittert alles wie an einem
  laufenden Motor, unten links qualmen zwei rostige Auspuffrohre, dazu Rost,
  Dreck, Motoröl, das langsam am Logo herunterläuft, und Funken; der Druck auf „Start“ gibt Gas, mit
  Flammen, Funkenregen, Rauchwolke und Handy-Vibration
  ([`components/Exhaust.tsx`](components/Exhaust.tsx),
  [`components/EngineGrime.tsx`](components/EngineGrime.tsx),
  [`components/LogoOil.tsx`](components/LogoOil.tsx), `rmIdle`/`rmRev` in
  `index.css`). Danach rollt der Startbildschirm als
  Garagentor hoch und gibt die Uhr frei. Dort zittert die Zielzeit-Anzeige
  mit, um „Ab in die Vergangenheit“ läuft ein Licht im Kreis, und beim Tippen
  sprüht der Knopf Funken. Bei „Bewegung
  reduzieren“ bleibt alles ruhig.
- **Zündung und Intro** – beim App-Start wird ein VW Golf 3 angelassen und
  springt an (echte Aufnahme, CC0, Quelle im Impressum), solange der Start-Knopf
  wartet; nach dem Druck auf „Start“ dreht sich der Schlüssel, der Anlasser
  rattert, und der Motor heult mit Rauch und Funken auf (`turnKey`, `KEY_MS`,
  gut 3 Sekunden, `public/audio/retromind-key.mp3`, gemischt mit
  `scripts/render-key.sh`). Erst dann rollt das Garagentor hoch und die
  Intro-Melodie startet, und eine halbe Sekunde, nachdem der Startbildschirm weg ist,
  wird „Retro Mind“ gesungen (`ENGINE_URL`, `INTRO_START`, `GATE_OPEN_MS`).
  Lässt der Browser noch
  keinen Ton zu, steht vorher nur ein Knopf „Los geht’s“ da, dessen
  Schlüssel sich beim Tippen umdreht. Name, Slogan und „Start“ pulsieren
  dort langsam und sanft im Gleichtakt; beim Druck dreht sich der Schlüssel mit Schwung, rüttelt wie
  ein Anlasser im Schloss, und Android-Handys vibrieren mit.
  Unten rechts schalten ein runder Knopf den Ton und ein beschrifteter Schalter
  die Vibration (an, bis man sie ausschaltet) sofort aus und an, für die ganze App.
  Jeder Tipp, jedes Wischen, jeder Buchstabe und die Zurück-Taste vibrieren spürbar ([`lib/tapFeel.ts`](lib/tapFeel.ts)),
  der Bildschirm wackelt mit, außer beim Zielen und auf dem Spielfeld ([`lib/screenShake.ts`](lib/screenShake.ts)), in der Android-App
  brummt es schon beim Öffnen
  ([`HapticsPlugin.java`](android-app/native/HapticsPlugin.java)) ([`lib/haptics.ts`](lib/haptics.ts),
  [`lib/clockSounds.ts`](lib/clockSounds.ts) `ENGINE_URL`,
  [`components/SplashScreen.tsx`](components/SplashScreen.tsx)).
- **Die Zeitmaschine saugt dich ein** – ein Druck auf den Flux-Knopf „Go back in time“ zieht
  Schrift, Knopf und Uhr in einer Spirale ins Zifferblatt, Lichtringe rasen
  zur Mitte, ein heller Kern wächst, bis alles Licht ist, und dann öffnet
  sich das Licht von der Mitte her wie eine Blende. Dazu rasen die Ticks der
  Uhr immer schneller zu einem Surren, ein Brummen steigt auf und eiert immer
  schneller, ein Luftsog schwillt an, und bei der Ankunft schlägt der Gong (beim
  Jahrzehntwechsel; beim Start vom Willkommens-Bildschirm ohne Gong).
  Alles beginnt leise und wird lauter, nie ein Knall, und bleibt still, wenn
  der Ton aus ist ([`lib/clockSounds.ts`](lib/clockSounds.ts) `playWarp`).
- **Gaming-Joystick oben rechts** – ganz oben rechts steht in allen Designs
  ein kleiner Neon-Joystick mit dem Schild „GAMING“, der alle drei Sekunden
  kurz aufflackert (in Retro Warm in der
  oberen Leiste, sonst oben rechts auf der Seite). Ein Tipp führt zu
  RetroMind – Gaming, genauso wie der Spielautomat in der Stube und der Knopf
  „Zum Modul: Gaming“ im Schnellzugriff; alle nehmen Ton- und Google-Einstellung mit
  ([`components/GamingCorner.tsx`](components/GamingCorner.tsx),
  [`lib/gamingLink.ts`](lib/gamingLink.ts)).
- **Personalisiertes Onboarding** – Name, Geburtsdatum, optional Geschlecht,
  Interessen und Lieblingsbands (freiwillig, eigene Eingabe oder per Tipp aus
  „Ideen gefällig?“: zuerst Bands, die zu deinen Favoriten passen, dann
  „Legenden aller Zeiten“ wie Elvis oder Michael Jackson, dann die großen
  Namen jedes Fünf-Jahres-Abschnitts seit dem Geburtsjahr,
  [`lib/favoriteBands.ts`](lib/favoriteBands.ts); ✕ an einem Vorschlag heißt
  „passt nicht zu mir / kenn ich nicht“ und blendet ihn aus; auch in den
  Einstellungen änderbar, fließt in die persönlichen Fragen ein; ab zwei
  Namen ist die Liste gebündelt: „♪ 12 Favoriten“ mit den ersten Namen, ein
  Tipp auf „Alle zeigen“ klappt alle auf). Darunter
  die zugeklappte **Schatzkiste**: Lieblingsfiguren aus Film und Spiel,
  besondere Spiele, Bücher und Comics, besondere Orte und Ereignisse,
  Gerüche, alte Läden, Kartenspiele und Sprüche aus Filmen und Spielen, mit
  Ideen nach Jahrzehnten passend zum Geburtsjahr. Der Inhalt fließt in die
  Fragen der Reise und ins Erinnerungs-Buch
  ([`lib/treasures.ts`](lib/treasures.ts),
  [`components/TreasureChest.tsx`](components/TreasureChest.tsx)). Das Kindheits-
  Jahrzehnt wird berechnet (das Jahrzehnt, in dem du etwa 8 warst) und auf
  1960–2010 begrenzt. Die Einstimmung nennt dazu dein Geburtsjahr und deine
  ungefähren Grundschuljahre und sagt ehrlich, wenn dein Jahrzehnt noch
  fehlt und RetroMind deshalb beim nächstgelegenen startet. Alles selbst
  angegeben – RetroMind "verifiziert" kein Alter/Geschlecht über Dritte,
  weil keiner der Logins (Google, Spotify) das überhaupt hergibt.
- **Jahrzehnt-Impressionen** – kuratierte Zeit-„Postkarten“ je Dekade
  ([`constants.ts`](constants.ts)); wo ein echtes gemeinfreies Bild hinterlegt ist
  (z. B. NASA-Mondlandung), wird es gezeigt, sonst greift eine typografische Karte.
  Ehrlich als *symbolische Impressionen* gekennzeichnet.
- **Erinnerungs-Wand** – Stichworte aus fünf Jahrzehnten, sortiert nach deinen
  Interessen. Pro Stichwort eine **KI-generierte persönliche Frage** und ein
  Antwortfeld – **mit Spracheingabe** (Web Speech API) wo verfügbar. Antworten
  landen automatisch im Buch. Aufgeteilt in **Sparten** (Musik, Technik,
  Spielzeug, Alltag & Mode, Naschen & Essen, Foto-Labor): Die Übersicht zeigt
  nur Kacheln, eine Sparte öffnet sich erst beim Antippen, mit ihren Dingen
  Jahrzehnt für Jahrzehnt, deins zuerst. Unterwegs ist das Logo oben nur noch
  klein.
- **Memory-Labor** – eigene Sparte „📷 Foto-Labor“; altes Foto hochladen (client-seitig verkleinert), von
  **Gemini** beschreiben lassen und die Beschreibung als Erinnerung übernehmen;
  optional per **Veo** zu einem kurzen Video animieren (benötigt Google-Billing).
- **Echte Hits dieser Dekade** – Ära-Wahl und Spotifys offizielle „All Out …“-
  Playlist der gewählten Dekade als Embed, plus UI-Sounds. Sobald man einmal
  irgendwo klickt/tippt (Browser verlangen diese Interaktion, bevor Ton laufen
  darf) und die Startseite nach dem Start erscheint, spielt sofort die Playlist
  automatisch im Hintergrund, Lied für Lied in zufälliger Reihenfolge (der
  Spotify-Player kann kein Shuffle, deshalb liest
  [`api/spotify-tracks.js`](api/spotify-tracks.js) die Titelliste der
  Playlist, ohne sie fängt sie wie früher oben an) – streamt direkt von
  Spotify (wird nie von uns gehostet) und in Spotifys eigener, von uns nicht
  regelbarer Lautstärke, da die Embed-API dafür keine Schnittstelle bietet.
  Mit Spotify-Login kommen die Songs aus den eigenen Jahren: Für die Jahre
  des Jahrzehnts, in denen man 6 bis 19 war, sucht die App je eine
  „Hits <Jahr>“-Playlist und mischt ihre Songs; der Player zeigt dann
  „Hits von 1983–1989“ ([`lib/youthMusic.ts`](lib/youthMusic.ts)). Ohne
  Login bleibt es bei der Dekaden-Playlist. Ganze Songs statt
  30-Sekunden-Ausschnitten gibt es mit Spotify Premium: am Computer über
  Spotifys Browser-Player, auf dem Handy über die eigene Spotify-App
  (Spotify Connect, [`lib/spotifyConnect.ts`](lib/spotifyConnect.ts); siehe
  Spotify-Login unten). Sonst spielt der eingebettete Player Ausschnitte,
  außer man ist im selben Browser bei Spotify angemeldet.
  Nach der Zeitreise-Animation kommt aus dem weißen Licht direkt die
  **Ankunfts-Show** ([`components/ArrivalShow.tsx`](components/ArrivalShow.tsx);
  rastet das Jahr ein, gibt das Handy einen kräftigen Stoß),
  danach fliegt man durch die Jahreszahl ins dunkle Zimmer, das den ganzen
  Bildschirm füllt: **die Landung** ([`lib/landing.ts`](lib/landing.ts)). Im
  Takt springen fünf Lichter an, und sofort kommt die
  **Blitz-Mission** ([`components/BlitzMission.tsx`](components/BlitzMission.tsx),
  [`lib/mission.ts`](lib/mission.ts)): drei Fragen rund ums Reisejahr mit je einem
  Tipp (Was geschah? Welcher Hit? Was war zuerst da?), 22 MPH für den Tacho und
  ein großer Knopf zur nächsten Aufgabe, darunter „Ab in die Zukunft“; erst dann wird das Zimmer wieder zur
  Karte. Dort hängt oben rechts immer der runde Knopf **NOS Injection**
  ([`components/LandingCall.tsx`](components/LandingCall.tsx),
  [`components/Afterburner.tsx`](components/Afterburner.tsx),
  [`lib/afterburner.ts`](lib/afterburner.ts)): drei Sekunden gehalten zündet
  Stufe 2 mit Flammen, Refrain und Partylicht; von selbst meldet er sich seit
  2026-12-25 nicht mehr (kleine Animationen wie Zählwerk, Entziffern und
  gezeichneter Haken: [`components/fx/`](components/fx/)). Der Beat
  ([`lib/landingBeat.ts`](lib/landingBeat.ts)) ist aus Marcos Song „Iron
  House“ (Google Flow Music) vorab geschnitten
  ([`scripts/render-beat.py`](scripts/render-beat.py)) und macht der eigenen
  Spotify-Musik Platz, sobald sie spielt. Der Tunnel jedes
  Jahrzehnts und die Landung in jedem Zimmer sind vorab gerechnete Filme
  ([`scripts/film/`](scripts/film/README.md)); [`lib/films.ts`](lib/films.ts)
  lädt nur die beiden des gewählten Ziels, nach den Start-Tönen. Fehlt der Film,
  zeichnet die App alles selbst. So läuft die Ankunfts-Show:
  die große Zeit-Tafel (Gegenwart grün, Ziel rot) rattert von heute zurück bis
  zur Zielzeit (heute, als man 16 war, oder gewähltes Datum), rastet mit Blitz, Druckwellen und Schlag ein, dann steht
  das Zieljahr riesig da mit dem, wofür das Jahr steht („1989 … das Jahr
  des Mauerfalls“, [`lib/yearFacts.ts`](lib/yearFacts.ts)), Dinge des
  Jahrzehnts und die eigenen Fotos und Begriffe fliegen heraus, und ein paar
  Sekunden des Nummer-1-Hits des Jahres (US-Jahrescharts, Ausschnitt über
  `/api/spotify-preview`) klingen als Fanfare, die langsam ausblendet; läuft
  schon Musik, spielt sie ruhig weiter und der Hit wird nicht eingeblendet
  (die Zeile mit dem Hit steht nur da, solange er wirklich läuft). Ein
  Tipp überspringt die Show. Danach steht über der auftauenden Stube fünf
  Sekunden lang ein Gruß in einzeln hüpfenden Buchstaben, je nach Alter am
  Reiseziel: 0–12 bunt „… in deiner Kindheit!“, 13–21 blau „… in deiner
  Jugend!“, sonst hell „Willkommen zurück!“ ([`components/YouthGreeting.tsx`](components/YouthGreeting.tsx)). Beim Einrasten der Tafel sagt nach einem kurzen Synth-Sog
  eine **klare Männerstimme mit einem Hauch Roboter** „Welcome back“, in beiden Sprachen auf Englisch (aufgenommener Clip aus
  einem freien Sprachmodell, [`public/audio/voice/`](public/audio/voice/README.md));
  währenddessen tritt die Musik kurz zurück (Premium wird leiser, der
  eingebettete Player pausiert einen Moment, die Fanfare taucht ab,
  [`lib/musicDuck.ts`](lib/musicDuck.ts)). Beim Start beginnt die
  Hintergrundmusik erst nach dieser Begrüßung (spätestens nach 14 s), und
  die Hit-Fanfare bleibt beim Start stumm. Ohne Clip spricht die
  natürlichste Stimme des Geräts. Beim Wechsel des Jahrzehnts sagt eine
  **Roboterstimme** „Welcome to the year 1980“ ([`lib/robotVoice.ts`](lib/robotVoice.ts),
  Sprachausgabe des Browsers, tief und langsam). Alles still bei
  ausgeschaltetem Ton. Über jedem
  Halt steht der Satz groß, darunter wartet ein **Jahresrückblick-Video**
  aus diesem Jahr von YouTube, das erst auf Tippen startet ([`components/YearWelcome.tsx`](components/YearWelcome.tsx),
  über `/api/youtube`; erst nach Zustimmung, abwählbar in den Einstellungen
  unter „Videos“; die Spotify-Musik pausiert solange).
  Die Musik steuert man in der unteren Reihe zwischen „Nach oben“ und dem
  „?“ der KI-Hilfe (und auch im Fenster hinter dem Griff am rechten Rand):
  Zurück, Play/Pause und Weiter als richtige Knöpfe und daneben gut lesbar,
  was läuft ([`components/MusicMini.tsx`](components/MusicMini.tsx)). „Mehr
  Musik“ öffnet die ganze **Musiksteuerung**
  ([`components/MusicDock.tsx`](components/MusicDock.tsx)) über die halbe
  Seite: welche Musik und welcher Song gerade läuft, wie weit er ist und wie
  lang er dauert (Balken zum Springen, auch ohne Spotify-Login), Lautstärke,
  Suche und ein Knopf für Ton an/aus. Unter dem Song führt **„In Spotify
  öffnen“** zum Song bei Spotify (auf dem Handy in die Spotify-App, wo er
  sich einer Playlist hinzufügen lässt), und mit Spotify-Login legt **„Zur
  Playlist hinzufügen“** ihn direkt in eine eigene Playlist oder die
  Lieblingssongs, „− Playlists zuklappen“ schließt die Liste wieder
  ([`components/SpotifySongActions.tsx`](components/SpotifySongActions.tsx));
  das gilt auch in Back to the Future, das RetroMinds Musikleiste zeigt.
  Wischen nach links in der Musikleiste oder der Musiksteuerung spielt den
  nächsten Song, nach rechts den davor ([`hooks/useSwipe.ts`](hooks/useSwipe.ts)).
  Weiter spielt den nächsten Zufallssong, Zurück
  den Song davor. Lange Songtitel werden kleiner geschrieben und laufen, wenn
  das nicht reicht, als Laufschrift durch. In der Gaming-Halle steht oben
  links in kleiner Schrift, welcher Song gerade spielt; ein Tipp darauf
  öffnet ebenfalls die Musiksteuerung.
- **Zurück-Taste:** Von jeder Station und aus der Zugfahrt führt die Zurück-Taste
  des Handys in die Stube statt aus der App (`lib/backStep.ts`). In der Stube und
  während der Landung fragt sie erst nach: „Noch einmal drücken zum Beenden“
  (`components/LeaveGuard.tsx`).
- **Typisches an den Wänden:** Jedes Jahrzehnt von 1960 bis heute hat eigene
  Gegenstände an den Wänden, je für Wohnstube, Jugend- und Kinderzimmer
  (`lib/wallThings.ts`). Modelliert und gerechnet mit Blender
  (`scripts/stube-wall.py`, danach `scripts/stube-wall-webp.py`).
- **Das Zimmer ruft:** Nach 20 Sekunden ohne Tipp klingelt das Telefon, flackert
  der Fernseher oder pfeift die Eisenbahn, höchstens dreimal pro Besuch
  (`components/useRoomCall.ts`). Beim zweiten Start am selben Tag läuft die
  Ankunft doppelt so schnell (`lib/landing.ts`, `quick`).
- **Die Dinge erwachen:** Fernseher, Radio, Kalender, Eisenbahn und Fotoalbum
  öffnen sich mit einem kurzen, vorab gerechneten Film, der aus ihnen
  herauswächst (`lib/thingFilms.ts`, `scripts/film/things.py`, zusammen rund
  2 MB). Geladen werden die Filme erst, wenn man im Zimmer steht; bei „weniger
  Bewegung“, im Datensparmodus und auf breiten Bildschirmen entfallen sie.
- **Anderes Datum:** Der leuchtende Knopf ganz oben links zeigt, in welcher Zeit
  man gerade ist, und öffnet jederzeit die Wahl des nächsten Ziels: Jahrzehnt,
  Jahr, dazu Tag und Monat (voreingestellt der Geburtstag)
  (`components/album/AlbumChrome.tsx`, `components/YearPicker.tsx`).
- **Tacho in der Stube:** Jede Aktion gibt Gas (22 MPH fürs Mitmachen, 11 fürs
  Anschauen), der Tacho zeigt immer nur einen nächsten Schritt. Bei 88 MPH
  heißt er „In eine andere Zeit“ (darunter das Jahr, in dem man gerade ist): Jahrzehnt und Jahr wählen (oder „Überrasch
  mich“), dann startet der Zeitsprung. Er sitzt als schmale Leiste unter dem
  Zimmer (`lib/speedo.ts`, `components/Speedometer.tsx`,
  `components/YearPicker.tsx`).
- **Nostalgie-Begleiter** – Chat auf Gemini-Basis, mit echtem Gesprächsverlauf.
- **Perspektivwechsel** – nach einer gespeicherten Erinnerung lässt sich eine
  Frage erzeugen, die denselben Moment aus Sicht einer anderen Person von
  damals erzählen lässt (Freund:in, Geschwister, Elternteil); die Antwort
  landet als eigene Erinnerung im Buch (`perspectiveQuestion` in
  [`api/gemini.js`](api/gemini.js)).
- **Erinnerungs-Buch** – formatierte Zusammenfassung aller Erinnerungen + freier
  Notiz. Export als **PDF (Druckdialog)**, **Textdatei** oder **`.json`-Sitzung**;
  `.json` lässt sich auf einem anderen Gerät wieder laden.
- **Fortsetzen** – die komplette Sitzung liegt im `localStorage`; ein Reload bietet
  „Weitermachen“ an.
- **Google-Login (optional)** – „Mit Google anmelden“ hält die Reise zusätzlich
  im **eigenen Google Drive** der Nutzer:in synchron (privater `appDataFolder`,
  nur für RetroMind, für niemand sonst sichtbar; siehe „Eine App, immer
  synchron“). Kein zentraler Server-Speicher: jede Person hat ihre eigenen
  Erinnerungen in ihrem eigenen Konto (**dezentral**) und macht auf jedem Gerät
  dort weiter, wo sie war. Mit Google angemeldet entfällt
  die Start-Abfrage von Name und Geburtsdatum, sobald beides bekannt ist (Name
  aus dem Google-Profil, Geburtstag aus der eigenen Eingabe oder der
  Drive-Sicherung). Die Anmeldung fragt nur Basisrechte (Name, E-Mail, Bild)
  und den privaten Drive-App-Ordner ab, keine sensiblen Rechte; die
  OAuth-App läuft deshalb „In Produktion“ ohne Testnutzer-Liste, und allein die
  Gästeliste entscheidet, wer reinkommt;
  ändern lässt es sich in den Einstellungen unter „Deine Angaben“. Ohne Google
  fragt die App beim ersten Mal; danach bleiben die Angaben auf dem Gerät und
  die Abfrage entfällt bei jedem weiteren Besuch. „Mit Google anmelden“ und
  „Mit Spotify anmelden“ stehen in den Einstellungen unter „Konten
  (freiwillig)“, samt Abmelden; Googles Skript lädt erst, wenn man nach dem
  Knopf greift.
- **Die ganze Steuerung hinter einem Griff** – am rechten Rand, auf halber
  Höhe, sitzt in allen Designs ein kleiner Griff mit drei Reglern, schon auf
  dem Willkommensbildschirm ([`components/ControlHandle.tsx`](components/ControlHandle.tsx)).
  Ein Tipp schiebt von rechts ein Fenster mit allem herein: oben die sieben
  Halte der Zeitreise (der aktuelle markiert), die Musik, Ton an/aus, der
  Begleiter, ein Knopf „Spielhalle“ direkt in die Gaming-Edition,
  „Fragen zur App“ (die KI-Hilfe, früher das runde „?“) und
  darunter alle Einstellungen samt „Wie RetroMind mit deinen Daten umgeht“.
  Seit 2026-12-25 sitzt er auch im Zuhause am Rand; das runde „M“ oben rechts
  und sein eigenes Menü sind weg. „Nach oben“
  gibt es nur noch auf großen Bildschirmen. Ein roter Punkt am Griff
  meldet Neues unter „Was ist neu?“. Ist das Fenster offen, bleibt
  der Griff an seinem linken Rand sichtbar und schließt es mit einem Tipp;
  das ✕ oben rechts bleibt beim Scrollen stehen.
- **Design „Fotoalbum“** (das einzige seit 2026-12-25, [`components/album/`](components/album/AlbumChrome.tsx),
  [`lib/theme.ts`](lib/theme.ts)) – ein durchgehender Look wie ein Fotoalbum
  aus dem Wohnzimmerschrank: cremefarbenes Papier, Petrol, 70er-Orange und
  Senfgelb, Überschriften in Fraunces, Text in Atkinson Hyperlegible (für
  gute Lesbarkeit gemacht). Oben eine Begrüßung mit Datum, Reiseziel und
  Adventskalender; unten eine feste Leiste
  mit fünf Bereichen für das, was man fast jeden Tag öffnet (seit 2026-12-21):
  Zuhause (die Stube), Gegenwart (öffnet den Wandkalender, eine rote Zahl zeigt,
  wie viele Tagesspiele noch offen sind), Radio (öffnet das Kassettenradio),
  Spielhalle (springt sofort in RetroMind Gaming, ohne Zwischenseite) und Future (startet die Reise nach Back to the Future sofort, mit
  dem Zeitsprung über der Stube; ihr Emblem ragt leuchtend aus der Leiste). Gegenwart und Radio leuchten in der
  Leiste, solange ihr Bereich in der Stube offen ist. Zugfahrt und
  Erinnerungen liegen im Fotoalbum auf dem Couchtisch. Läuft Musik, sitzt
  der Musik-Streifen (Zurück, Play/Pause, Weiter, Titel) direkt über der
  Leiste. Kein Schnee über dem
  Text.
  An ein paar Stellen ist es edel: die Leiste unten aus genarbtem Leder mit
  Naht und Messingknopf für den aktiven Bereich, die orangen Knöpfe in Hochglanz mit Lichtreflex und die
  Spielhallen-Karte in Klavierlack ([`index.css`](index.css), Ende).
  Auch die Zugfahrt trägt den Album-Look
  ([`components/train/trainAlbum.css`](components/train/trainAlbum.css)):
  helles Papier statt dunklem Holz, Fenster im Petrol-Rahmen wie ein Foto,
  ruhige gerade Antwortkarten (gewählt = Petrol) und ein klarer orangefarbener
  „Weiterfahren“-Knopf.
  Die Spielhalle zeigt im Dezember die Adventstür
  des Tages.
- **Spotify-Login (optional)** – „Mit Spotify anmelden“ (Authorization Code +
  PKCE, komplett clientseitig, kein eigener Auth-Server) holt Name und
  Premium-/Free-Status ab. Mit **Spotify Premium** läuft die Musik
  (Zeitreise und Gaming-Halle) über Spotifys eigenen Browser-Player
  ([`lib/spotifyPremium.ts`](lib/spotifyPremium.ts), Web Playback SDK): ganze
  Songs, und die Musik wird beim Start und beim Fortsetzen über etwa
  6 Sekunden langsam lauter. Auf Handy und Tablet (iPhone, iPad, Android),
  wo Spotify seinen Browser-Player nicht unterstützt, spielen Zeitreise und
  Gaming-Halle mit Premium über die **eigene Spotify-App** (Spotify Connect,
  [`lib/spotifyConnect.ts`](lib/spotifyConnect.ts)): ganze Songs, die App
  spielt sie, RetroMind steuert Song, Pause, Weiter und Zurück und fragt alle
  2 Sekunden ab, was läuft. Findet sie keine Spotify-App (sie muss offen
  oder kurz vorher offen gewesen sein), sagt das der Hinweis unten auf dem
  Willkommens-Bildschirm und das Musik-Panel („Spotify-App öffnen“; das Logo
  oben bleibt frei); ein Tipp öffnet die App, und zurück in RetroMind (oder spätestens nach 15 Sekunden) findet sie
  RetroMind von selbst und spielt ganze Songs (ein einmal gefundenes Handy
  merkt sich RetroMind und bittet Spotify bei geschlossener App zuerst, die
  Musik dorthin zu übergeben; auf Android steht dazu der
  Tipp, in der Spotify-App „Spotify Connect im Hintergrund“ einzuschalten,
  dann muss die App gar nicht offen sein; eine Webseite kann Spotify nicht
  unbemerkt im Hintergrund starten); Logins von vor dieser Funktion
  bitten einmal um eine neue Anmeldung (Erlaubnis
  `user-read-playback-state`). Beim Verlassen der Seite hält die App an.
  Die stündliche Erneuerung der Anmeldung teilen sich alle Teile der App
  (Spotify gibt jeden Erneuerungs-Schlüssel nur einmal her), bei
  Netzfehlern bleibt die Anmeldung erhalten. **Die App merkt sich, dass
  man mit Spotify angemeldet war** (auch über Geräte hinweg): Geht die
  Anmeldung verloren (Schlüssel fehlt oder Spotify nimmt ihn nicht mehr,
  etwa nach Spotifys sechs Monaten), geht sie beim Öffnen von selbst zu
  Spotify; wer dort noch angemeldet ist, kommt ohne Rückfrage sofort
  zurück, es wirkt wie ein kurzes Neuladen (höchstens alle 10 Minuten,
  nach einem Abbruch erst am nächsten Tag wieder). Ein abgelehnter
  Schlüssel wird nicht mehr gelöscht, weil das Löschen sich auf alle
  Geräte übertrug. Klappt das nicht, steht oben „Nur Ausschnitte: für
  ganze Songs neu bei Spotify anmelden“. Schon auf dem Willkommensbildschirm der Zeitreise prüft
  RetroMind auf dem Handy, ob die Spotify-App bereit ist (wie vor der Tür
  der Gaming-Halle): Wenn nicht, öffnet ein grüner, pulsierender Knopf sie;
  zurück in RetroMind steht dort „Spotify bereit: auf der Reise ganze
  Songs“, und die Reise startet gleich mit vollen Titeln. Ist die Anmeldung
  abgelaufen, bietet der Knopf die neue Anmeldung an. Unter „Echte Hits
  deines Jahrzehnts“ steht dazu der Schalter **„Ganze Songs (Spotify
  Premium)“** (gemerkt, anfangs an, so groß wie der Musik-Schalter und
  Spotify-grün, wenn an): Ist er an, prüft der
  Willkommensbildschirm auf jedem Gerät, ob ganze Songs laufen werden, und
  bietet sonst an, was hilft (antwortet die Prüfung nicht binnen drei
  Sekunden, erscheint der Knopf trotzdem): bei Spotify anmelden, die Spotify-App öffnen,
  oder er sagt, dass Spotify Free bzw. dieser Browser nur 30-Sekunden-
  Ausschnitte spielt (bei Spotify Free mit dem Knopf „Mit Premium-Konto
  anmelden“, der Spotify nach dem Konto fragen lässt). Passt der
  Startbildschirm nicht aufs Display, lässt er sich scrollen. Ist er aus, wird nichts geprüft
  ([`lib/fullSongs.ts`](lib/fullSongs.ts)); die Gaming-Tür prüft weiter mit
  [`hooks/useSpotifyAppCheck.ts`](hooks/useSpotifyAppCheck.ts).
  Ob ein Konto Premium hat, verrät Spotify seit Februar 2026 nicht mehr
  (`product` fehlt in `/v1/me`); RetroMind behandelt darum nur ein
  ausdrücklich als Free gemeldetes Konto als Free
  (`isSpotifyPremium` in [`lib/spotifyAuth.ts`](lib/spotifyAuth.ts)).
  Ohne Premium, ohne Anmeldung oder wenn Spotifys Player nicht startet,
  bleibt es beim eingebetteten Player. Kommt über Spotifys Player nach dem Start kein Song (Spotify lehnt
  das Abspielen ab oder es bleibt still), übernimmt nach spätestens etwa
  10 Sekunden von selbst der eingebettete Player. In der Gaming-Edition liegt die Anmeldung in den Einstellungen unter
  „Hallenmusik“. Ohne konfigurierte Spotify-Client-ID bleibt der Button
  unsichtbar.
- **Mehr Musik mit Spotify-Login** – Angemeldet bietet der Musik-Player
  (Zeitreise und Gaming) eine Suche nach Songs, Alben und Künstler:innen,
  einen Fortschrittsbalken zum Springen und mit Premium Lautstärkeregler,
  Albumcover und Vor/Zurück innerhalb von Alben
  ([`lib/spotifyApi.ts`](lib/spotifyApi.ts), [`components/MusicDock.tsx`](components/MusicDock.tsx)).
  „Musik zum Thema“ spielt von selbst Passendes: Musik-Begriffe der Zeitreise
  ihren Hit (Feld `song` in `constants.ts`), Spiele in Gaming ihren
  Soundtrack. Beim Schließen läuft wieder die normale Musik.
- **Lautstärke-Regler** – Im Musik-Player und in den Gaming-Einstellungen
  („Musik-Lautstärke“) stellst du die Musik lauter oder leiser; sie startet
  bei der Hälfte. Der Regler gilt für das Metal-Intro, die Chiptune-Stücke
  und Spotifys Premium-Player im Browser
  ([`lib/musicVolume.ts`](lib/musicVolume.ts)). Spotifys eingebetteter Player
  lässt sich von keiner Webseite leiser stellen; dort sagt der Player, dass
  die Lautstärketasten des Geräts helfen.
- **Lieblingssongs merken** ([`lib/favoriteSongs.ts`](lib/favoriteSongs.ts),
  [`components/FavoriteSongs.tsx`](components/FavoriteSongs.tsx)) – läuft ein
  geiler Song, merkt ihn ein Tipp aufs Herz ♡ neben dem Titel: im kleinen
  Musik-Player der Zeitreise und in der Musiksteuerung beider Apps. Danach
  geht eine kleine Karte auf, in die man freiwillig einen Kommentar schreibt
  (warum er so gut ist, wo man ihn zuerst gehört hat); „Entfernen“ nimmt ihn
  wieder raus. In der Musiksteuerung listet „Meine Lieblingssongs“ alle
  gemerkten Songs mit Kommentar, woher sie kamen (etwa „Musik der 80er“ oder
  Hallenmusik) und Datum; ▶ spielt einen davon noch einmal, ✎ ändert den
  Kommentar. Die Liste gleicht sich wie alle Daten zwischen Zeitreise,
  Gaming-Halle und Geräten ab. **Mit Spotify-Login legt das Herz den Song
  stattdessen direkt in die eigenen Spotify-Lieblingssongs** (`PUT
  /v1/me/library`), ein zweiter Tipp nimmt ihn wieder raus (`DELETE`), und
  das Herz ist schon gefüllt, wenn der Song dort bereits liegt
  (`GET /v1/me/library/contains`, Erlaubnis `user-library-read`; ältere
  Logins sehen das erst nach der nächsten Anmeldung). Eine kurze Zeile
  unten bestätigt es. Ohne Login bleibt alles wie oben.
- **Farbe der Stube** – in den Einstellungen unter der Schriftgröße: acht
  Farben für die Tapete oder „Wie die Zeit“. Sie gilt bis zum nächsten
  Zeitsprung, denn jede Zeit bringt ihre eigene Farbe und Dekoration mit
  ([`lib/stubeStyle.ts`](lib/stubeStyle.ts),
  [`components/StubeColorControl.tsx`](components/StubeColorControl.tsx)).
  Den Regler von Blau bis Orange gibt es nur noch in der Gaming-Edition
  ([`lib/colorTint.ts`](lib/colorTint.ts)).
- **Barrierefreiheit** – Schriftgrößen-Umschalter (A / A+ / A++), größere Grund-
  schrift, Fokus-Ringe, Tastatur-/Esc-Bedienung und Fokus-Falle in Dialogen,
  `prefers-reduced-motion`, ARIA-Labels.
- **Feedback-Button** – ein leuchtender Knopf „💌 Feedback geben“ ganz unten in
  den Einstellungen (Griff am rechten Rand). Darüber
  kann jede Nutzer:in Wünsche, Ideen, Lob oder Tadel zur App hinterlassen; die Nachricht kommt per E-Mail
  an die Betreiber:in an (optional: eigene E-Mail-Adresse für eine Antwort).
  Zusätzlich wird jedes Feedback (ohne E-Mail-Adresse) in
  [feedback.md](feedback.md) gespeichert. Ein Link in der Mail übernimmt es
  nach Zustimmung als To Do unten in diese README.
  Ohne konfigurierten Versand (siehe unten) meldet der Button, dass Feedback
  hier nicht zugestellt werden kann.
- **Datenschutz-Hinweis** im Intro; **Error Boundary** gegen weiße Seiten.

- **„Was ist neu?“** – in den Einstellungen; zeigt die Einträge der
  [CHANGELOG.md](CHANGELOG.md) direkt in der App ([`lib/whatsNew.ts`](lib/whatsNew.ts)),
  ein kleiner roter Punkt am Griff am rechten Rand meldet Neues seit dem
  letzten Blick.
- **Metal-Intro mit Sänger** ([`lib/clockSounds.ts`](lib/clockSounds.ts),
  `public/audio/retromind-intro.mp3`) – der Willkommens-Bildschirm beginnt mit
  Marcos eigenem Metal-Jingle (erstellt mit Google Flow Music): die Band setzt
  sofort ein und ein Metal-Sänger ruft „RetroMind – The power of your past!“,
  auf gut sechs Sekunden geschnitten. Die Aufnahme wird über einen Limiter
  um rund 3,5 dB angehoben (`RECORDING_LIFT`), damit sie so laut ist wie die
  Musik nach dem Start. Während er „Retro Mind“ ruft, leuchtet
  der große Schriftzug hellgelb auf (`INTRO_NAME_AT`/`INTRO_NAME_END`), das
  Handy gibt einen kräftigen Stoß, und
  während des Rufs nach dem Start leuchtet die Unterzeile „The power of your
  past“ gelb. Danach laufen die Zeiger der
  Kaminuhr los (bis dahin stehen sie still), und statt ihres Tickens läuft der Song
  einfach am Stück weiter, ohne Pause oder Lautstärkesprung; am Songende
  springt er nahtlos zurück auf den Gitarrenteil (eine Aufnahme ab dem
  Band-Einsatz bis zum Ende, Schleife ab `INTRO_LOOP_FROM`; lädt sie nicht,
  tickt die Uhr wie früher). Spielt
  einmal pro Besuch, sobald der Browser Ton erlaubt (sonst ab dem ersten
  Tippen), und ist still, wenn der Ton aus ist; lädt die Aufnahme nicht,
  startet die Uhr einfach so.
  Der Spruch ist auch RetroMinds Slogan und steht als Untertitel auf dem
  Willkommens-Bildschirm und unter dem Logo der Startseite. Wenn der Sänger
  ihn im weiterlaufenden Song ruft, leuchtet der Untertitel gelb auf
  (`INTRO_SLOGAN_AT`), genau wie der Name beim Ruf „Retro Mind“.
  Beim Druck auf Start heult ein Motor auf, eine Stimme flüstert „The power of
  your past“ (Marcos Flüstern aus Google Flow Music), und mit dem weißen Licht
  schlägt ein Beamer ein (`public/audio/retromind-launch.mp3`, gut 5 Sekunden,
  gemischt mit `scripts/render-launch.sh`; Motor und Beamer von freesound.org,
  CC0, Quellen im Impressum); währenddessen ist der Sog
  der Zeitmaschine leiser; einen Gong gibt es beim Start nicht mehr, es geht
  direkt in die Musik der Stube.
- **Willkommens-Bildschirm im Zeitreisefilm-Look** – vor einer alten Kaminuhr,
  die laut und zweimal pro Sekunde tickt, zucken ab und zu Blitze über den
  Himmel (einer schlägt in die Uhr) und erhellen kurz den Raum, auf der Uhr
  spiegelt sich jeder Blitz (Messingrand und Glas glänzen auf seiner Seite,
  `MantelClock` `lightning`); zu jedem
  kracht und grollt synthetischer Donner, nah laut, fern leiser und später
  ([`lib/clockSounds.ts`](lib/clockSounds.ts) `playThunder`). „RetroMind“
  steht als Metal-Schriftzug in Chrom und Feuer da, mit einer Feuerspur darunter. Darunter
  zeigen Zeitschaltkreise die Zielzeit (das gewählte Datum, sonst heute,
  als du 16 warst, sonst der 30.12.1989; antippen zum Ändern) und die Gegenwart. Die Uhr hat ihren eigenen Platz
  zwischen Zeitschaltkreisen und Knopf, ihr Zifferblatt ist auf jedem
  Bildschirm frei zu sehen (`.splash-clock-slot`). Sie zeigt die echte Uhrzeit,
  ein roter Sekundenzeiger springt jede Sekunde; gezeichnet ist sie in Ebenen,
  damit nur die Zeiger neu gemalt werden. Der Sog in die Uhr (Wirbel,
  Lichtringe, heller Kern) läuft auf einer einzigen Leinwand (`WarpVortex`),
  damit auch ältere Handys nicht ins Ruckeln kommen. Der Flux-Knopf „Go back in time“ / „Ab
  in die Vergangenheit“ hat ein leuchtendes Emblem und einen Tacho: Beim Drücken
  rast er auf 88 MPH, die Blitze schlagen ohne Pause ein, zwei Feuerspuren
  ziehen über den Boden, und die Zeitmaschine startet (siehe oben): Der Motor
  heult auf, eine Stimme flüstert „The power of your past“, der Beamer schlägt ein, und es geht ohne Gong direkt in die Stube. Gleicher Look in allen Designs; mit
  „Bewegung reduzieren“ stehen die Blitze still und blass am Himmel. Nur die
  Stimmung ist vom Film geliehen, kein Logo, keine Schrift, kein Filmbild
  ([`components/SplashScreen.tsx`](components/SplashScreen.tsx)). Alles synthetisiert
  ([`lib/clockSounds.ts`](lib/clockSounds.ts)) und still, wenn der Ton aus
  ist. Lässt der Browser noch keinen Ton zu, steht die Uhr bis zum ersten
  Antippen, dann spielt das Metal-Intro und sie tickt los (auch auf dem Handy, auch mit dem Stumm-Schalter des iPhones);
  danach zeigt ein kurz hüpfender Lautsprecher „die Uhr läuft“, damit man
  auch ohne Ton sieht, dass der Tipp angekommen ist. In
  den Einstellungen führt „Zurück zum Willkommensbildschirm“ jederzeit wieder
  dorthin; die Musik pausiert so lange und spielt danach weiter.
  Unter dem Knopf sitzt ein Schalter „Echte Hits deines Jahrzehnts“: Hier
  wird die Musik von Spotify erlaubt, mit kurzem Datenschutz-Hinweis. Wer ihn
  nicht anfasst, wird erst nach dem Namensformular gefragt, nicht mittendrin.
- **Fortschritt des Erinnerungsbuchs** – jede beantwortete Frage ist eine
  Seite, das Tagebuch eine weitere; ein Balken zeigt „x von 10 Seiten“ auf der
  Startseite, in der Etappe „Erinnerungsbuch“ und über dem Buch selbst
  ([`components/BookProgress.tsx`](components/BookProgress.tsx)).
- **Aufwachen wie aus einer Zeitkapsel** – beim Öffnen löst sich ein
  schwarzes Pixelraster Kästchen für Kästchen auf, dazu ein tiefer Ton und
  eine tiefe, langsame Stimme, die „Welcome“ sagt
  ([`components/BootOverlay.tsx`](components/BootOverlay.tsx)). Über der
  ganzen App liegt (außer in Retro Warm) ein Röhrenbildschirm-Look mit
  Streifen und gelegentlichem Flackern, Fotos wirken wie verblasste Abzüge.
  Auf Handy und Tablet (und in der Android-App) kommt er ohne Weichzeichner
  und Farbfilter aus und flackert nur durch Verschieben und Ausblenden, damit
  nichts ruckelt; dort blinken auch nur halb so viele Weihnachtslichter.
- **Kopfbereich mit Logo** – das Metal-Logo: eine Uhr mit Klingenflügeln und
  Blitzzeigern, darunter „RetroMind“ in Chrom und Feuer, mit dem Slogan „The
  power of your past“ als Untertitel. Ab und zu zieht ein Lichtschimmer
  darüber (nicht bei weniger Bewegung). Die Vektor-Vorlagen für
  Logo, Schriftzug und Emblem (die kleine Uhr mit silbernen Flügeln in der
  Kopfleiste) liegen in [`docs/logo/`](docs/logo/), das App-Symbol entsteht
  daraus mit [`scripts/app-icon.py`](scripts/app-icon.py). In `docs/logo/`
  liegen auch die für
  das Geschwister-Logo von RetroMind Gaming; die von Back to the Future liegen
  in dessen eigenem Repo.
- **Ein Design: Fotoalbum** – Retro Warm, Klassisch und Nachtschicht sind seit
  2026-12-25 nicht mehr wählbar ([`lib/theme.ts`](lib/theme.ts)); Farben stehen
  in [`index.css`](index.css).
  Das gedruckte Erinnerungs-Buch bleibt immer im klassischen Papier-Look.

### Back to the Future (eigene App)

Seit 2026-12-16 öffnet sich an dieser Stelle **Back to the Future**: eine
eigene App mit eigenem Repo
([`SchludeMarco/retromind-back-to-the-future`](https://github.com/SchludeMarco/retromind-back-to-the-future))
und eigener Adresse (https://retromind-back-to-the-future.vercel.app), nur
noch mit der Zukunft: Zeitsprung (+1 bis +50 Jahre), Steht fest (Termine und
Trends), Vermutungen & Was wäre wenn (mit „Glaub ich / Niemals“) und die
Zeitkapsel. Sie ersetzt RetroMind Horizon (vorher „Timetravel“, Repo
`retromind---timetravel`), das mit Rückblick und „Damals dachte man…“ aus
RetroMind herausgenommen wurde; das alte Repo bleibt als Archiv. Die
Code-Namen hier (`Timetravel…`) sind geblieben. RetroMind verlinkt die App
([`lib/timetravelLink.ts`](lib/timetravelLink.ts)) über die eigene Tür
(`/api/admin?view=pass`), die den Gast mit einem Einmal-Code hinüberreicht;
die Sprache reist als `?lang=` mit, ein Bereich als `area=` (`sprung`,
`labor`, `fest`, `vermutung`, `kapsel`).

**Wie eine App** ([`components/TimetravelPortal.tsx`](components/TimetravelPortal.tsx)):
Die App öffnet sich über dieser Seite (Iframe), mit einem Zeitsprung als
Übergang: die Seite wird leicht unscharf, ein Kreis öffnet sich von der
angetippten Stelle, darin ein Neon-Gitter, das zum Horizont rast,
Lichtstreifen und Ringe in Orange und Pink, der Jahreszähler läuft von heute
30 Jahre nach vorn (langsam los, schnell in der Mitte, bremsend vor dem
Ziel; gut 3 Sekunden, der Rücksprung knapp 3). Dazu läuft seit 2026-12-21 die Musik „Sad Dramatic Time Loop“ (AudioCoffee, freesound.org; die ersten 16 Sekunden, `public/audio/future-time-loop.mp3`), die nach der Ankunft ausblendet, damit der Startton von Back to the Future zu hören ist (Gaming behält seinen Level-up-Klang; vorher lud sich die Maschine hörbar auf, steigendes
Summen und Rauschen), Blitze zucken um das Symbol, Sterne schießen aus der
Mitte, auf dem Höhepunkt bebt der Bildschirm; bei der Ankunft Knall mit
hellem Klang, weißer Blitz, Druckwelle und zwei Feuerspuren, aus denen die
App auftaucht (seit 2026-12-16). Danach spielt Back to the Future seine eigene Start-Animation mit Startton (RetroMind schickt ihm dafür `rm-tt:shown`, das Iframe darf Ton abspielen, die Musik bleibt so lange leiser; seit 2026-12-18). Der Rückweg ist ein eigener Sprung: die
Maschine fährt hörbar herunter, Tunnel, Blitze und Sterne laufen rückwärts,
der Jahreszähler rast mit dem RetroMind-Symbol zurück ins Heute, bei der
Landung Knall mit fallendem Klang, Blitz und Druckwelle, dann schließt sich
der Kreis an der angetippten Stelle. Die Sprung-Klänge laufen über einen verstärkten Ausgang mit Limiter, und die Musik tritt währenddessen in beide Richtungen zurück (Premium-Player leiser, eingebetteter Player kurz pausiert, [`lib/musicDuck.ts`](lib/musicDuck.ts)), bis der Ankunfts- bzw. Landeklang verklungen ist (seit 2026-12-17). Alles still bei ausgeschaltetem Ton. Zurück geht es über „RetroMind“
oben in der App, die Zurück-Taste des Handys oder Esc: alles läuft
rückwärts. Die Musik läuft weiter, ihre Leiste steht auch unter der App. Die
App behält in jedem Look ihren eigenen Neon-Nachtlook. Nach dem Schließen
bleibt sie geladen und steht beim nächsten Öffnen, wo man war. Weil Browser
eingebetteten Seiten fremde Cookies sperren, gibt ihre Tür bei `embed=1` ein
Gäste-Token für 12 Stunden aus. Antwortet etwas anderes, wird es mit
„‹ RetroMind“ gezeigt; antwortet nichts, gibt es „Nochmal versuchen“ und „In
neuem Tab öffnen“. Bei „Bewegung reduzieren“ gibt es statt des Sprungs ein
ruhiges Überblenden.

- **Fotoalbum-Look:** eigener Bereich „Future“ in der Leiste unten
  ([`components/album/AlbumChrome.tsx`](components/album/AlbumChrome.tsx)),
  der den Zeitsprung sofort startet; unter der Stube eine Karte direkt ins Denklabor; ein Punkt, bis sie einmal offen
  war; dazu „⚡ Back to the Future“ im Menü.
- **Gästeliste:** `back-to-the-future` steht in `APP_IDS`, `APP_ORIGINS`
  und den App-Namen ([`api/_guests.js`](api/_guests.js)), also in Omni Admin
  einzeln freigebbar (`retromind-timetravel` ist dort raus). Die App fragt
  mit einem eigenen Schlüssel nach: `APP_SECRET_BACK_TO_THE_FUTURE` hier
  gleich `APPS_GUEST_SECRET` dort.

### Edition „RetroMind – Gaming“ (`/gaming/`)

**Wie eine App mit RetroMind** (seit 2026-12-19): Gaming öffnet sich wie
Back to the Future über dieser Seite, in derselben Ebene
([`components/TimetravelPortal.tsx`](components/TimetravelPortal.tsx) mit
`kind="gaming"`, Anfragen über [`lib/gamingLink.ts`](lib/gamingLink.ts)):
Joystick-Ecke, Spielautomat in der Stube, Spielhalle im Fotoalbum und
„Zum Modul: Gaming“ starten einen Sprung in Pink und Gelb zurück in die
Spielhallen-Jahre (Zähler bis 1982), mit denselben Klängen; der Rückweg rast
zurück. Der Zähler startet und landet im aktuellen Reisejahr (`fromYear`,
sonst heute; seit 2026-12-19, auch bei Back to the Future). Die RetroMind-Musik blendet beim Sprung in die Halle über
2,5 Sekunden aus und hält an, nach der Landung zurück blendet sie wieder ein
(`holdMusic` in [`lib/musicDuck.ts`](lib/musicDuck.ts)); unter Gaming steht
keine Musikleiste. Geladen wird `/gaming/?embed=1` von dieser Adresse, also ohne
Gästepass (Cookie, Sprache und Ton sind schon geteilt). Die Edition meldet
sich mit `rm-tt:ready`, „Zurück zu RetroMind“ schickt dort `rm-tt:close`
([`gaming/lib/embedded.ts`](gaming/lib/embedded.ts)), ein Adventstürchen für
RetroMind öffnet die ganze Seite. Mittelklick oder Strg/Cmd-Klick öffnet
weiter die eigene Adresse in einem Tab.

Die Gaming-Edition (https://retromind-gaming.vercel.app) hat eine eigene
**[README](gaming/README.md)** mit allen Funktionen und offenen Ideen und eine
eigene **[CHANGELOG](gaming/CHANGELOG.md)**. Kurz: eine verranzte Spielhalle im
Regen mit Neonschild und Metal durch die Wand, drinnen ein Katalog vergessener
Spiele von den 1970ern bis heute (44 handverlesene plus Hunderte aus dem
Wikipedia-Archiv, 36 Konsolen), echte Cover (nur im privaten Gästekreis, sonst eigene Pixelbilder), Spieleseiten
mit KI-Guide, Videos, alten Testwertungen und „Fakten & Geheimnisse“, ein
Retro-Guru im Gamer-Slang, Zock-Ecke mit Minispielen und Highscore-Tafel,
Quests, eine kurze Blitz-Challenge am Tag, Coins, Preis-Tresen und Easter Eggs. Lokal: `npm run dev`, dann
`http://localhost:3000/gaming/`.

### Für alle Module

- **Zehn kleine Animationen** ([`lib/magicFx.ts`](lib/magicFx.ts),
  [`components/fx/`](components/fx)) – seit 2026-12-23 in RetroMind und Gaming.
  Für die ganze App auf einmal: magnetische Knöpfe, gleitende Reiter (jede
  `role="tablist"` und jede Reihe mit `data-glide`), Neigen beim Wischen
  (`data-tilt="x"` oder `"y"`) und Fenster, die aus dem angetippten Knopf
  wachsen (`growFromTap`). Als Bausteine: `ToggleKnob`, `HoldButton` (Halten
  zum Bestätigen, auch mit Tastatur und Vorleseprogramm), `ProgressButton`,
  `Skeleton`/`Handoff`; dazu das Herz in `FavoriteSongs` und die Lupe im
  Wörterbuch. Bewegt wird nur, was der Grafikchip nebenbei kann; bei
  „weniger Bewegung“ steht alles still.
- **Schlanker Start mit Anzeige** ([`lib/preload.ts`](lib/preload.ts),
  [`components/PreloadStatus.tsx`](components/PreloadStatus.tsx)) – Logo und
  Slogan stehen schon fertig in der Seite ([`index.html`](index.html)) und
  sind da, bevor die App geladen ist. Während der Start-Knopf (🔑) zu sehen
  ist, lädt RetroMind nur die Start-Töne (Motor, Zündschlüssel, Jingle, Zeitreise-Start) und
  dekodiert sie; so lange ist der Knopf grau („Lädt noch …“). Kommt das Laden
  30 Sekunden lang gar nicht voran (Verbindung weg), gibt er den Start
  trotzdem frei. Alles andere lädt erst beim Öffnen: die Teile der Zeitreise
  (Quiz, Kochbuch, What's New …) beim Antippen, RetroMind Gaming und Back to
  the Future während des Zeitsprungs dorthin; in der Tafel steht darum nur RetroMind. Die
  Stube lädt nur das Foto der aktuellen Tageszeit. Neue große Fotos macht
  [`scripts/shrink-photos.py`](scripts/shrink-photos.py) kleiner.
  Sind die Töne da, kommen ein kurzer Hinweis und ein „Bling“
  ([`lib/preloadSounds.ts`](lib/preloadSounds.ts)); still bei
  ausgeschaltetem Ton und vor dem ersten Tippen.

- **Effekte in drei Stufen** ([`lib/powerMode.ts`](lib/powerMode.ts),
  [`lib/lean.css`](lib/lean.css)) – in den Einstellungen beider Apps, der
  **Sparmodus** auch als Knopf auf der Startseite. *Sparen*: Die Stube ist das
  reine Foto, nichts wird live berechnet (kein Wind, keine Tiefe, kein Rauch,
  kein laufendes Öl), die Deko steht still; die vorab gerechneten Filme
  bleiben. *Normal* (Vorgabe): Wind und Tiefe laufen gröber und ruhen während
  Landung und NOS Injection. *Voll*: alle Effekte, und die Stube lädt die
  Fotos aller Tageszeiten vor. Schafft ein Handy auf der Startseite weniger
  als 24 Bilder pro Sekunde oder kommt es später in der Stube nicht mit,
  geht es von selbst eine Stufe herunter, mit kurzem Hinweis
  ([`components/SmoothNote.tsx`](components/SmoothNote.tsx)), auch wenn man die Stufe
  selbst gewählt hat; wer danach wieder hochstellt, behält sie. Was in der Stube
  weit vom Ausschnitt liegt (Kaminzimmer, Straße, Kneipe), wird nicht gezeichnet.
  Wer den Knopf aus *Voll* heraus an- und wieder ausschaltet, landet wieder
  bei *Voll*.
  Gilt je Gerät und wandert nicht über das Google-Konto mit.

- **Benachrichtigungen an/aus** ([`lib/push.ts`](lib/push.ts),
  [`api/_push.js`](api/_push.js)) – in den Einstellungen beider Apps der
  Bereich „Benachrichtigungen“: ein Hauptschalter und je ein Schalter für
  Nachrichten an dich (Plauderecke), den Gruppenchat „Alle zusammen“ (jede
  neue Nachricht, standardmäßig aus), die Überholt-Meldung der
  Gaming-Edition und die abendliche Erinnerung an die offene Blitz-Challenge
  (standardmäßig aus). Die Auswahl liegt einmal pro Gast auf dem Server
  (`rm:hs:pushprefs:<Prüfsumme>`) und gilt für alle Geräte und beide Apps;
  der Server schickt nur, was sie erlaubt. Pro Gerät erlaubt man Mitteilungen
  einmal im Browser („Auf diesem Gerät erlauben“ / „Nicht auf diesem
  Gerät“). Ist alles oder die Überholt-Meldung aus, springt auch der
  „Überholt!“-Hinweis in der Halle nicht auf. Wer die Einstellungen noch nie
  geöffnet hat, behält die Auswahl von vorher.
- **Plauderecke: Chat mit den anderen Gästen**
  ([`components/GuestChat.tsx`](components/GuestChat.tsx),
  [`lib/chat.ts`](lib/chat.ts), [`api/_chat.js`](api/_chat.js)) – in beiden
  Apps hinter dem Griff am rechten Rand unter „Schnellzugriff“ („Plauderecke“,
  Gaming „☏ PLAUDERECKE“). Eingeladene Gäste schreiben sich dort, alle
  zusammen im Raum „Alle zusammen“ oder zu zweit. Beim ersten Öffnen wählt
  man einen Namen für den Chat (vorgeschlagen: der Reisename bzw. das
  Kürzel) und stimmt zu, dass Name und Nachrichten 30 Tage auf dem Server
  liegen; erst dann sieht man, wer sonst dabei ist. Eigene Nachrichten lassen
  sich mit ✕ löschen (Marco kann im Raum jede löschen), „Chat verlassen“
  löscht Name, Nachrichten und Gespräche, „Alle meine Daten löschen“ ebenso.
  Neue Nachrichten zeigt ein roter Punkt am Griff und am Knopf; was gelesen
  ist, gleicht sich zwischen den Apps und Geräten ab. Wer mag, bekommt Direktnachrichten
  und, falls eingeschaltet, jede neue Nachricht im Raum als Push aufs Gerät
  (Schalter im Chat und unter „Benachrichtigungen“ in den Einstellungen, siehe
  oben); ein Tipp darauf öffnet das Gespräch. Weil Vercel Hobby keine Dauerverbindungen
  kennt, fragt die App bei offenem Gespräch alle 4 Sekunden nach, sonst einmal
  pro Minute (nur wer beigetreten ist). Speicher: dieselbe Upstash-Datenbank,
  je Gespräch höchstens 300 Nachrichten, 20 Nachrichten pro Minute; ein Gast
  ist in beiden Editionen dieselbe Person. `/api/chat` läuft über
  `api/highscores.js` (Rewrite in `vercel.json`, wegen der 12 Funktionen).
- **KI-Hilfe zur App** ([`components/HelpBot.tsx`](components/HelpBot.tsx)) –
  ganz unten rechts in beiden Apps ein runder „?“-Knopf (über dem Laufband,
  weit weg vom Griff in der Mitte des rechten Rands). Er öffnet einen Chat,
  dem man jede Frage über RetroMind stellen kann, mit drei Beispielfragen zum
  Einstieg. Die KI (Google Gemini, `api/gemini.js`, Persona „help“) bekommt
  die Funktionslisten beider READMEs mit („Was RetroMind kann“ und „Was die
  Gaming-Edition kann“) und antwortet nur daraus, in der gewählten Sprache;
  was dort nicht steht, sagt sie ehrlich und verweist auf Feedback. Darum
  bleibt sie mit jeder README-Änderung von selbst aktuell. Solange die Hilfe
  offen ist, ist der Griff ausgeblendet; sie schließt den Chat-Begleiter
  (Zeitreise) bzw. den Retro-Guru (Gaming) und umgekehrt.
- **Dein Kürzel** ([`lib/initials.ts`](lib/initials.ts),
  [`components/InitialsPicker.tsx`](components/InitialsPicker.tsx)) – in den
  Einstellungen beider Apps gibt man ein eigenes Kürzel aus drei Zeichen
  (A–Z, 0–9) ein, wie auf den Highscore-Tafeln alter Flipper: je Zeichen mit
  ▲/▼ oder getippt. Gaming trägt es an jeder Highscore-Tafel schon ein. Es
  gleicht sich wie alle Daten ab (siehe „Eine App, immer synchron“) und gilt
  so in beiden Apps und mit Google-Anmeldung auf allen Geräten. Die frühere
  eigene Datei `retromind-initials.json` wird beim ersten Abgleich übernommen
  und gelöscht.
- **Schneller Start** ([`lib/lazyLoad.ts`](lib/lazyLoad.ts),
  [`vite.config.ts`](vite.config.ts)) – beide Apps laden beim Öffnen nur, was
  der erste Bildschirm braucht. „Was ist neu?“ (das ganze CHANGELOG), die
  Erkunden-Ecken Helden, Omas Kochbuch, Adventskalender und Damals & heute
  sowie jedes Gaming-Minispiel sind eigene Dateien, die erst beim Öffnen
  kommen. Den App-Code kündigt die Seite im HTML an, so lädt er parallel zum
  Daten-Abgleich. Fehlt nach einem Update eine alte Datei, lädt die Seite
  einmal neu.
- **Neu laden bleibt auf der Seite** ([`lib/pageMemory.ts`](lib/pageMemory.ts))
  – beide Apps merken sich pro Browser-Tab die offene Seite (Zeitreise: Etappe
  und ob der Willkommensbildschirm schon vorbei ist; Gaming: Halle oder Eingang,
  Reiter, Filter, Suche, offenes Spiel). Ein Neuladen landet dort wieder; ein
  neuer Tab oder späterer Besuch beginnt am Start.
- **Fenster bleiben, wo man ist** ([`components/Modal.tsx`](components/Modal.tsx))
  – offene Fenster (Einstellungen, Was ist neu, Feedback und andere) behalten
  ihre Scroll-Position, auch wenn im Hintergrund die Musik zum nächsten Lied
  wechselt. Der Fokus springt nur beim Öffnen auf den ersten Knopf.
- **Versionsnummer** ([`vite.config.ts`](vite.config.ts)) – unten in den
  Einstellungen beider Apps steht „Version 2.<PR-Nummer> (<Commit>)“, damit man
  sieht, welcher Stand gerade läuft.
- **Englisch als Standardsprache, Deutsch wählbar** ([`lib/i18n.ts`](lib/i18n.ts))
  – beide Apps sind komplett in amerikanischem Englisch. In den Einstellungen
  lässt sich unter „Language“ auf Deutsch umschalten; die Wahl wird im Browser
  gespeichert. Auch die KI (Fragen, Fotoanalyse, Chat, Retro-Guru, Spieleguides)
  antwortet in der gewählten Sprache. Die rechtlichen Seiten gibt es auf
  Englisch (`privacy.html`, `imprint.html`) und Deutsch.
- **Ein Stummschalter** ([`lib/mute.ts`](lib/mute.ts)) – „Ton an/aus“ im
  Fenster hinter dem Griff schaltet jedes Modul stumm, auch über verschiedene Adressen hinweg
  (`?mute=1/0`). Neue Module nutzen denselben Schalter. Liegt die App im
  Hintergrund (andere App oder anderer Tab vorne), gilt sie automatisch als
  stumm und spielt beim Zurückkehren weiter.
- **Leiser Start mit Warnschild** ([`lib/startupFade.ts`](lib/startupFade.ts),
  [`components/LoudSign.tsx`](components/LoudSign.tsx)) – die ersten Klänge
  beim Öffnen (Uhr und Gong der Zeitreise, Bass vor der Tür, Tür und Intro in Gaming)
  steigen über etwa 10 Sekunden aus der Stille an, damit niemand angeschrien
  wird und Zeit bleibt, den Ton auszuschalten. Solange der Ton an ist, steht
  rechts neben dem Startknopf ein eingeschlagenes Holzschild „Warning, extreme
  loud!“. Bei Ton aus vergräbt es sich im Boden, bei Ton an kommt es wieder
  heraus.
- **„Nach oben“-Knopf** ([`hooks/useScrolledDown.ts`](hooks/useScrolledDown.ts)) –
  unten links, erscheint erst nach etwas Scrollen und bringt sanft zurück an den
  Seitenanfang. In der Zeitreise (alle Designs) und in der Gaming-Halle; er
  sitzt auf derselben Höhe wie der „?“-Knopf der KI-Hilfe unten rechts, über
  dem Laufband.
- **Eine Google-Anmeldung** ([`lib/googleLogin.ts`](lib/googleLogin.ts)) –
  freiwillig, gilt für alle Module, öffnet nie ungefragt ein Fenster.
- **Lokal zuerst** – alle Daten liegen auf dem Gerät; die Cloud im eigenen
  Google Drive ist ein Angebot, keine Pflicht.
- **Eine App, immer synchron** ([`lib/sync.ts`](lib/sync.ts),
  [`lib/handoff.ts`](lib/handoff.ts)) – Zeitreise und Gaming-Edition halten
  alle `retromind…`-Daten im `localStorage` gleich, obwohl sie auf zwei
  Adressen laufen. Links zwischen den Apps tragen die Daten im `#`-Teil der
  Adresse mit (geht nie an einen Server). Mit Google-Anmeldung liegt alles in
  einer Datei `retromind-sync.json` im privaten Drive-`appDataFolder`, die
  beide Apps teilen: gelesen vor dem Start der App, geschrieben kurz nach
  jeder Änderung, neu geprüft jede Minute und beim Zurückkehren in den Tab
  (dann lädt die Seite neu und bleibt, wo sie war). Jeder Schlüssel trägt die
  Zeit seiner letzten Änderung, der neuere gewinnt. Trifft ein Gerät zum
  ersten Mal auf einen anderen Cloud-Stand, fragt es einmal (Cloud empfohlen).
  Auch die Anmeldungen gelten in beiden Apps: die Spotify-Anmeldung
  (Refresh-Token) gleicht sich wie jeder Schlüssel ab, die Google-Anmeldung
  reist mit jedem Link zwischen den Apps (sie kann nicht aus der Cloud kommen,
  weil man für die Cloud angemeldet sein muss) und bleibt pro Gerät erhalten
  (siehe „Google bleibt angemeldet“). Nicht abgeglichen werden der
  Google-Token selbst, die Spotify/YouTube-Zustimmung und Zwischenspeicher. Die alten Sicherungen `retromind-session.json` und
  `retromind-gaming.json` werden beim ersten Abgleich übernommen.
- **Google bleibt angemeldet** ([`api/_googleKeep.js`](api/_googleKeep.js)) –
  Google gibt dem Browser nur Schlüssel für eine Stunde, und eine Erneuerung im
  Browser öffnet immer ein Fenster. Deshalb läuft der Anmelde-Tipp über Googles
  Code-Ablauf: Der Server tauscht den Code gegen einen Refresh-Token, legt ihn
  verschlüsselt im HttpOnly-Cookie `rm_gkeep` ab (nur `/api/admin` sieht es)
  und holt daraus ohne Fenster neue Stunden-Schlüssel, beim App-Start vor dem
  Cloud-Abgleich und immer, wenn einer abläuft. Links zwischen den Apps nehmen
  das Cookie über den Gäste-Einmal-Code mit. Abmelden löscht es nur auf diesem
  Gerät (bei Google zu widerrufen würde alle Geräte abmelden). Braucht
  `GOOGLE_CLIENT_SECRET` in beiden Vercel-Projekten; ohne bleibt es bei der
  Stunden-Anmeldung.
- **Datenschutz (DSGVO)** ([`lib/privacy.ts`](lib/privacy.ts)) – kein Tracking.
  Schriften sind eingebaut (`@fontsource`, keine Google Fonts). Wikipedia-Texte,
  Bilder, Vorschaubilder und Klänge von fremden Servern holt
  [`api/proxy.js`](api/proxy.js) (nur erlaubte Adressen, Vercel-CDN-Cache), der
  Browser spricht nie direkt mit ihnen. Spotify (Zeitreise und Gaming-Halle) und YouTube (beide)
  laden erst nach Zustimmung, widerrufbar in den Einstellungen; Googles
  Anmelde-Skript lädt erst, wenn jemand zum Anmelde-Knopf greift.
  In den Einstellungen beider Apps lädt „Meine Daten herunterladen“ alles,
  was RetroMind im Browser gespeichert hat, als Datei herunter, und „Alle
  meine Daten löschen“ entfernt es ([`lib/myData.ts`](lib/myData.ts)).
  Chat-Begleiter, Retro-Guru und KI-Videos sind als KI gekennzeichnet (AI
  Act); weil Google die Gemini-API erst ab 18 erlaubt, bleibt die KI in der
  Zeitreise aus, wenn das Geburtsdatum unter 18 ergibt. Der Hit-Ausschnitt
  bei der Ankunft spielt nur nach „Musik erlauben“. Welche Daten wohin
  gehen, steht im [Verzeichnis der Verarbeitungstätigkeiten](docs/verarbeitungsverzeichnis.md).
  [Datenschutzerklärung](public/datenschutz.html) und
  [Impressum](public/impressum.html) liegen als statische Seiten unter
  `/datenschutz.html` und `/impressum.html` auf beiden Domains und sind in der
  Fußzeile und in den Einstellungen verlinkt.

- **Nur für eingeladene Gäste** ([`middleware.js`](middleware.js),
  [`public/gate.html`](public/gate.html), [`api/_guests.js`](api/_guests.js))
  – beide Domains sind ein privates Angebot (Marco, 2026-10-15: kostenlos und
  ohne öffentliches Impressum). Ohne das signierte Cookie `rm_guest` leitet
  die Vercel-Middleware Seiten auf die Gästeseite um und beantwortet API-Aufrufe
  mit 401. Auf der Gästeseite meldet man sich mit Google an; `api/admin.js`
  prüft die Adresse gegen die Gästeliste (Upstash-Set `rm:guests`, Marco ist
  immer drin) und setzt das Cookie (30 Tage, höchstens täglich neu geprüft).
  Marco pflegt die Liste im Adminbereich unter „Gäste“. Offen bleiben die
  Rechtsseiten, `/api/admin` und der Freigabe-Link aus der Feedback-Mail;
  Vorschau-Deployments sind ausgenommen. Ohne Upstash-Datenbank bleibt die
  App offen. Die Anmeldung an der Tür fragt nach denselben Google-Rechten wie
  die App und legt die Sitzung dort ab, wo [`lib/googleLogin.ts`](lib/googleLogin.ts)
  sie sucht, also ist man drinnen gleich mit Google angemeldet. Links zwischen
  den Domains (`withGoogleParam`) laufen über `/api/admin?view=handoff`: ein
  Einmal-Code (2 Minuten, Upstash) bringt den Gästezugang mit, die
  Google-Sitzung reist im `#`-Teil der Adresse.

- **Eine Gästeliste für alle Apps** ([`api/admin.js`](api/admin.js)
  `?view=pass`, `appRedeem`, `appGuest`; [`api/_guests.js`](api/_guests.js)
  `APP_ORIGINS`) – ToolPulse, Sm@rtCraft 3.0, Rumble, AI Investment Manager,
  MS Akku und AboCheck nutzen die RetroMind-Gästeliste (Marco, 2026-11-26).
  Ihre Tür leitet zu `/api/admin?view=pass&to=URL`; ein angemeldeter Gast
  bekommt einen Einmal-Code (2 Minuten), den die App über `/_gate/pass`
  serverseitig mit `APPS_GUEST_SECRET` einlöst und dann ihr eigenes Cookie
  setzt. Wer nicht angemeldet ist, geht vorher durch `/gate.html`.

- **Gäste nur für einzelne Apps** ([`api/_guests.js`](api/_guests.js)
  `mayUseApp`, Upstash-Hash `rm:guest-apps`) – Marco legt in
  [Omni Admin](https://omni-admin-eta.vercel.app) fest, welche Apps ein Gast
  benutzen darf (2026-11-26). Ohne Eintrag gelten wie bisher alle Apps.
  RetroMind und RetroMind Gaming sind dabei getrennte Apps (`retromind`,
  `retromind-gaming`, 2026-11-27); die Middleware erkennt die Edition an der
  Domain bzw. am Pfad `/gaming/` (`editionAppId`).
  `?view=pass` gibt nur für erlaubte Apps einen Gästepass aus, sonst eine
  kurze Seite „Kein Zugang“; dieselbe Seite zeigt die Middleware Gästen ohne
  RetroMind-Freigabe (ihr Cookie bleibt, damit die Tür weiter Pässe für die
  anderen Apps ausgibt). `?view=guests` liefert die Freigaben als `access`
  mit, `guestApps` ändert sie. `appGuest` prüft die App, wenn sie ihre ID als
  `app` mitschickt.

- **Adminbereich mit Nutzungszahlen** ([`admin/`](admin/AdminApp.tsx),
  [`api/stats.js`](api/stats.js), [`lib/usage.ts`](lib/usage.ts)) – unter
  `/admin/` auf beiden Domains, bewusst nirgends in den Apps verlinkt. Marco
  kommt über die Adresse hinein oder mit einem versteckten Zugang: fünfmal
  schnell auf die Überschrift „Einstellungen“ tippen (Zeitreise und Gaming).
  Zeigt für
  beide Editionen Besucher pro Tag, Besuche über 7/30/90 Tage und App-Starts
  insgesamt, als Balken und als Tabelle, dazu „Wiederkommen“: wie lange der
  letzte Besuch des Geräts beim Start her war (erster Besuch, gestern, bis
  eine Woche, bis ein Monat, länger; seit 18.10.2026). Den Zugang prüft der Server: Das
  Google-Token muss zur App gehören und zu `ADMIN_EMAIL` (Standard
  marco.schlude@gmail.com). Gezählt wird anonym ohne Cookies: ein Einweg-Hash
  aus IP, Browser und einem Tageswert, der nach zwei Tagen gelöscht wird, landet
  in einem HyperLogLog-Zähler in Upstash Redis (kostenlos über den Vercel
  Marketplace). Ohne verbundene Datenbank zählt nichts, die App läuft normal.
  Vier Reiter: **Nutzung** (dazu Geräte Handy/Tablet/Computer, Anteil der als
  App installierten Starts und die beliebtesten Jahrzehnte, Spiele und
  Minispiele, diesen Monat und insgesamt), **Gäste** (wer RetroMind öffnen
  darf: einladen und entfernen), **Feedback** (alle Einträge aus
  `feedback.md`, mit „Als To Do übernehmen“ und „Erledigt“, siehe
  [`api/admin.js`](api/admin.js); „Hier einschalten“ schickt Marco bei jedem neuen
  Feedback eine Push-Nachricht, ein Tipp darauf öffnet `/admin/?tab=feedback`) und **Live-Check** (welchen Commit
  beide Domains ausliefern, verglichen mit `master`, mit Link zum Redeploy in
  Vercel, wenn eine Domain veraltet ist).

- **Android-App (`android-app/`):** RetroMind gibt es auch als echte
  Android-App, eine schlanke Capacitor-Hülle um https://retromind.vercel.app.
  App-Symbol (zwei Ebenen, füllt jede Symbolform) und dunkles Startbild mit dem
  Metal-Logo kommen aus [`android-app/native/icon/`](android-app/native/icon/).
  Die Inhalte kommen live von Vercel, jede Änderung an der Web-App ist also
  sofort auch in der App. Die GitHub Action
  [`.github/workflows/android.yml`](.github/workflows/android.yml) baut die
  APK in der Cloud (kein Rechner nötig) und hängt sie als `RetroMind.apk` an
  das GitHub-Release „android“; neu gebaut wird nur, wenn sich `android-app/`
  ändert (oder per „Run workflow“). Der Build gibt der App auch die Erlaubnis
  zum Vibrieren, ohne die Android jedes Brummen still verschluckt. Nur in der App: Beim Start verbindet sich
  RetroMind unsichtbar mit der Spotify-App, die dann im Hintergrund ganze
  Songs spielt, während RetroMind vorne bleibt ([`lib/spotifyRemote.ts`](lib/spotifyRemote.ts),
  eigenes Plugin [`android-app/native/SpotifyRemotePlugin.java`](android-app/native/SpotifyRemotePlugin.java)
  mit Spotifys App Remote SDK 0.8.0, Apache 2.0). Play, Pause, Skip und die
  Songanzeige laufen direkt über die Spotify-App, auch ohne Spotify-Anmeldung
  in RetroMind. Bis RetroMind nach dem Startbildschirm die eigene Musik
  startet, hält es Spotify angehalten. Von sich aus holt die App Spotify nie nach vorne;
  klappt die Verbindung nicht, steht der Grund nur im Musikplayer, und erst ein Tipp
  auf „Spotify-App öffnen“ lässt Spotify einmal um Erlaubnis fragen
  ([`lib/nativeApp.ts`](lib/nativeApp.ts)). Voraussetzung im
  Spotify Developer Dashboard (Settings → „Android packages“): Paketname
  `app.vercel.retromind` mit dem SHA-1 des Signierschlüssels, der im Build
  unter „Fixed signing key“ steht (Schlüssel `android-app/native/retromind-debug.keystore`, SHA-1 `41:F0:D1:CB:9A:E6:2D:66:FD:2E:15:C9:67:79:DE:BB:4D:AC:8B:50`).
  Google sperrt Anmeldungen in eingebetteten Browsern, darum öffnet die App
  die Gästetür zum Anmelden in Chrome (`/gate.html?app=1`, Plugin
  `@capacitor/browser`); danach führt ein Link `app.vercel.retromind://login`
  mit einem Einmal-Code (`/api/admin?view=apphandoff`) zurück in die App,
  die damit Gäste-Cookie und bleibende Google-Anmeldung bekommt.

## Architektur

```
Browser (React/Vite SPA)  ──fetch──▶  /api/gemini   (Vercel Function)  ──▶  Google Gemini / Veo
                          ──fetch──▶  /api/video    (Vercel Function)  ──▶  Veo-Download (streamt)
                          ──fetch──▶  /api/feedback (Vercel Function)  ──▶  Resend (E-Mail) + GitHub (feedback.md)
                          ──fetch──▶  /api/proxy    (Vercel Function)  ──▶  Wikipedia, Wikidata, Commons, Open-Meteo …
                          ──fetch──▶  /api/spotify-tracks, /api/spotify-preview ──▶  Spotify (Titellisten, Ausschnitte; Deezer als Ersatz)
                          ──fetch──▶  /api/youtube  (Vercel Function)  ──▶  YouTube-Suche (Gaming)
                          ──fetch──▶  /api/highscores, /api/stats, /api/admin ──▶  Upstash Redis (Highscores, anonyme Zählung)
                          ──OAuth──▶  Google Identity Services          ──▶  Login + Drive-Access-Token
                          ──fetch──▶  Google Drive API (appDataFolder)  ──▶  retromind-sync.json im eigenen Drive der Nutzer:in
                          ──fetch──▶  /api/family  (→ /api/stats)        ──▶  Upstash Redis (Familienbuch, nur mit Einwilligung)
                          ──OAuth──▶  Spotify Accounts (PKCE, Redirect)  ──▶  Login + Premium-/Free-Status
                          ──fetch──▶  Spotify Web API + Web Playback SDK ──▶  Premium: ganze Songs im Browser oder in der Spotify-App
```

Vercel Hobby erlaubt höchstens 12 Functions. Neue Server-Teile kommen deshalb
in bestehende Functions (`api/_*.js` sind Bausteine ohne eigenen Endpunkt,
z. B. `_family.js` in `stats.js`, `_guests.js` und `_googleKeep.js` in
`admin.js`).

Der **Gemini-Schlüssel liegt ausschließlich serverseitig** (Vercel-Env-Var
`GEMINI_API_KEY`) und ist nie im Client-Bundle. `@google/genai` wird nur von den
Functions genutzt.

Der **Google-Login läuft komplett clientseitig** über Google Identity Services
(kein eigener Auth-Server, keine Sessions/Cookies auf unserer Seite). Der dabei
ausgestellte Access-Token wird nur im Speicher gehalten (nie persistiert) und
ausschließlich genutzt, um die Sync-Datei im `appDataFolder` der Nutzer:in zu
lesen/schreiben – ein versteckter, App-eigener Bereich ihres Google Drive, den
weder andere Apps noch wir einsehen können.

Der **Spotify-Login läuft ebenfalls komplett clientseitig**, über Authorization
Code + PKCE (kein Client-Secret nötig, dafür ein voller Seiten-Redirect zu
`accounts.spotify.com` und zurück, da Spotify anders als Google keine
Popup-/Silent-Renewal-API anbietet). Der Access-Token bleibt im Speicher; nur
der Refresh-Token landet in `localStorage` (und gleicht sich zwischen den Apps
und über das eigene Drive ab, siehe „Eine App, immer synchron“), sonst könnte man nach einem Reload
nicht ohne erneuten Consent-Screen angemeldet bleiben. Abgefragt werden nur
Name, E-Mail und Premium-/Free-Status (`GET /v1/me`). Die eigenen Playlists
liest RetroMind nur, wenn man in der Musiksteuerung „Zur Playlist hinzufügen“
öffnet (`GET /v1/me/playlists`), und schreibt nur den gewählten Song hinein
(`POST /v1/playlists/{id}/items`, Lieblingssongs über `PUT /v1/me/library`;
Rechte `playlist-read-private`, `playlist-read-collaborative`,
`playlist-modify-public`, `playlist-modify-private`, `user-library-modify`).
Ältere Logins ohne diese Rechte werden gebeten, sich einmal neu anzumelden. Nur
mit Premium auf dem Handy fragen Zeitreise und Gaming-Halle zusätzlich ab,
welche Spotify-Geräte es gibt und was gerade läuft (`user-read-playback-state`),
um die Musik über die Spotify-App zu spielen. Gemerkt wird davon nur das
gefundene Handy (Kennung, Name, Typ) unter `rm-spotify-device` im Browser,
damit RetroMind die Musik später auch bei geschlossener App dorthin übergeben
kann; dieser Schlüssel gleicht sich nicht ab.

## Tech-Stack

- **React 19** + **TypeScript** (strict), Build über **Vite 6**
- **Tailwind CSS 4** (über `@tailwindcss/vite` im Build) + eigenes Retro-Theme in [`index.css`](index.css)
- **Vercel Functions** (`api/*.js`) als KI-Proxy · **@google/genai** (Gemini + Veo)
- Web Speech API (Diktat), `window.print()` (PDF), `localStorage` (Sitzung)
- **Google Identity Services** (Login + OAuth-Token) · **Google Drive API**
  (`appDataFolder`) für die optionale, dezentrale Sitzungs-Sicherung
- **Spotify** (iFrame-Embed, Web API, Web Playback SDK) · **YouTube** (Gaming)
- **Wikipedia, Wikidata, Wikimedia Commons** über den eigenen Proxy ·
  **Open-Meteo** (Wetter im Stubenfenster)
- **Upstash Redis** (Vercel Marketplace) für Highscores und anonyme Zählung ·
  **Resend** für Feedback-Mails
- Web Audio (selbst erzeugte Klänge, Chiptune, Metal-Aufnahmen) · PWA
  (Zeitreise und Gaming installierbar)

## Lokal ausführen

**Voraussetzungen:** Node.js ≥ 18

```bash
npm install
cp .env.example .env.local        # GEMINI_API_KEY eintragen

# Nur Frontend (KI-Funktionen zeigen den Demo-Hinweis):
npm run dev

# Mit /api-Funktionen (empfohlen):
npm i -g vercel && npm run dev:full   # = vercel dev
```

| Skript              | Zweck                                   |
| ------------------- | --------------------------------------- |
| `npm run dev`       | Vite-Dev-Server (Port 3000)             |
| `npm run dev:full`  | `vercel dev` – Frontend **und** `/api`  |
| `npm run build`     | Produktions-Build nach `dist/`          |
| `npm run typecheck` | `tsc --noEmit`                          |
| `npm run changelog:gaming` | erzeugt `gaming/CHANGELOG.md` aus der `CHANGELOG.md` |

## Deployment (Vercel)

1. Repo in Vercel importieren (Framework-Preset **Vite** wird erkannt, siehe
   [`vercel.json`](vercel.json)).
2. **Environment Variable** setzen: `GEMINI_API_KEY` = dein Gemini-Schlüssel
   (Settings → Environment Variables). Ohne diese Variable läuft die App im
   Fallback-Modus (Fragen aus der Sammlung, keine Bild-/Video-/Chat-KI).
3. Redeploy. Fertig.

| Variable                 | Ort         | Beschreibung                                              |
| ------------------------ | ----------- | ---------------------------------------------------------- |
| `GEMINI_API_KEY`         | Vercel-Env  | Google-Gemini-API-Schlüssel (nur serverseitig)              |
| `VITE_SPOTIFY_CLIENT_ID` | Vercel-Env  | Optional: Client-ID einer Spotify-App ([developer.spotify.com](https://developer.spotify.com/dashboard), APIs „Web API“ + „Web Playback SDK“, Redirect-URIs `https://retromind.vercel.app/` und `https://retromind-gaming.vercel.app/`) für „Mit Spotify anmelden“; in beiden Vercel-Projekten setzen |
| `VITE_GOOGLE_CLIENT_ID`  | Vercel-Env  | Optional: OAuth-Client-ID für „Mit Google anmelden” (Login + Drive-Sicherung); ohne sie bleibt der Button ausgeblendet |
| `RESEND_API_KEY`         | Vercel-Env  | Optional: API-Schlüssel von [resend.com](https://resend.com) für den Feedback-Versand (nur serverseitig) |
| `FEEDBACK_TO_EMAIL`      | Vercel-Env  | Optional: Ziel-E-Mail-Adresse für eingereichtes Feedback; ohne `RESEND_API_KEY` + diese Variable meldet der Feedback-Button „nicht verfügbar” |
| `FEEDBACK_FROM_EMAIL`    | Vercel-Env  | Optional: Absenderadresse der Feedback-Mail (Standard: Resend-Sandbox-Adresse) |
| `YOUTUBE_API_KEY`        | Vercel-Env  | Optional (Gaming): Schlüssel für die YouTube Data API v3. Damit sortiert die Videosuche nach Likes; ohne ihn liest `api/youtube.js` die öffentliche YouTube-Suche (nur Aufrufe) |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Vercel-Env | Werden automatisch gesetzt, wenn eine Upstash-Redis-Datenbank (Vercel → Storage, Free-Plan, Region Frankfurt) mit dem Projekt verbunden ist. Dieselbe Datenbank mit `retromind` **und** `retromind-gaming` verbinden, dann zeigt der Adminbereich beide Editionen |
| `ADMIN_EMAIL`            | Vercel-Env  | Optional: Google-Konto mit Zugang zum Adminbereich (Standard marco.schlude@gmail.com) |
| `GOOGLE_CLIENT_SECRET`   | Vercel-Env  | Optional: Client-Secret desselben Google-OAuth-Clients; damit bleibt die Google-Anmeldung über die Stunde hinaus bestehen (Cookie `rm_gkeep`), in beiden Vercel-Projekten setzen |
| `GUEST_SECRET`           | Vercel-Env  | Optional: Schlüssel für die Gäste-Cookies der Gästetür; ohne ihn dient der Redis-Token als Schlüssel |
| `FEEDBACK_GITHUB_TOKEN`  | Vercel-Env  | Optional: GitHub-Token (fein granuliert, nur dieses Repo, „Contents: Read and write“). Speichert Feedback in `feedback.md` und ermöglicht den „Als To Do übernehmen“-Link in der Mail |

## Bekannte Einschränkungen

- **Veo-Video** braucht ein Google-Cloud-Projekt mit aktivem Billing; ohne das
  meldet das Labor einen Fehler statt eines Videos.
- **Vorschau-Modell** für Video (`veo-3.1-fast-generate-preview`) – ID kann sich
  ändern. Text/Vision/Chat nutzen GA-Modelle.
- **Bilder** sind bewusst symbolisch (Lizenzgründe) und als solche
  gekennzeichnet. Echte Fotos gibt es nur, wo die Lizenz es erlaubt: das
  NASA-Foto und die Heldenbilder von Wikimedia Commons unter freier Lizenz.
- **Geräteübergreifender Sync braucht Google** – ohne Anmeldung gleichen sich
  nur Zeitreise und Gaming auf demselben Gerät ab (über die Links), sonst hilft
  der `.json`-Export/Import. Mit Anmeldung gewinnt pro Schlüssel der neuere
  Stand; ändert man auf zwei Geräten gleichzeitig dieselbe Sache (z. B. die
  Reise), gewinnt die spätere Änderung, es wird nichts zusammengeführt. Eine
  geöffnete Seite zeigt Änderungen von anderswo erst beim Zurückkehren in den
  Tab. Sehr große Reisen mit vielen Fotos reisen nicht im Link mit, nur über
  die Cloud.
- **Google fragt einmal pro Gerät nach Zustimmung:** Damit die Anmeldung
  bleibt, zeigt Google beim Anmelde-Tipp jedes Mal den Zustimmungs-Bildschirm,
  das passiert aber nur einmal pro Gerät. Ohne `GOOGLE_CLIENT_SECRET` in Vercel
  oder solange die App in der Google Cloud Console im Status „Testen“ steht
  (dann laufen Refresh-Tokens nach 7 Tagen ab), will Google nach einer Stunde
  bzw. einer Woche wieder einen Tipp.
- **Spotify-Einblenden nur mit Premium:** Der eingebettete Spotify-Player
  bietet keine Lautstärke an. Langsam lauter wird die Spotify-Musik nur mit
  Premium-Anmeldung am Computer: auf Handy und Tablet (iPhone, iPad, Android)
  unterstützt Spotify seinen Browser-Player nicht. Dort spielt die Zeitreise
  und die Gaming-Halle ganze Songs über die Spotify-App, deren Lautstärke aber
  die des Handys ist. Ist die App zu, braucht es auf dem iPhone einen Tipp zum
  Öffnen; auf Android hilft „Spotify Connect im Hintergrund“.

## Pflege dieses Repos

- **[CHANGELOG.md](CHANGELOG.md):** Jede Änderung an der App bekommt dort einen
  Eintrag (neueste oben, unter „Unreleased“).
- **README.md:** Neue Funktionen kommen unter „Was RetroMind kann“, neue Ideen
  unten unter „Ideen und offene Punkte“; Umgesetztes wird dort gestrichen.
- **[gaming/README.md](gaming/README.md):** dasselbe für die Gaming-Edition
  (Funktionen und Ideen der Gaming-Edition stehen dort, nicht hier).
- **[gaming/CHANGELOG.md](gaming/CHANGELOG.md):** wird automatisch aus der
  CHANGELOG.md erzeugt: Nach jeder Änderung auf `master` baut GitHub sie neu
  und speichert sie ([`.github/workflows/gaming-changelog.yml`](.github/workflows/gaming-changelog.yml),
  [`scripts/gaming-changelog.mjs`](scripts/gaming-changelog.mjs)); dieser
  Schritt kostet keinen Vercel-Build. Von Hand geht es mit
  `npm run changelog:gaming`. Nicht von Hand bearbeiten.
- **[feedback.md](feedback.md):** Feedback aus der App landet hier
  automatisch. Unter „To Do“ in dieser README erscheint es erst, wenn Marco
  über den Link in der Feedback-Mail zustimmt. Erledigte To Dos werden
  gestrichen und im CHANGELOG vermerkt.
- **[`_removed_content/`](_removed_content/):** Entfernte Teile der App werden
  hier aufbewahrt statt gelöscht (wird nicht gebaut oder ausgeliefert).
- **Automatische Prüfung:** Bei jedem Pull Request prüft GitHub
  ([`.github/workflows/check.yml`](.github/workflows/check.yml)) mit
  `npm run typecheck` und dem Vercel-Build, ob alles fehlerfrei baut.

## Lizenz

[MIT](LICENSE) © 2026 Marco Schlude

## Ideen und offene Punkte

### To Do

Feedback aus der App, dem Marco zugestimmt hat (über den Link in der
Feedback-Mail). Alles Eingegangene steht in [feedback.md](feedback.md).

### Muss

- **Gemini-Tarif prüfen, für beide Schlüssel:** Google erlaubt Apps mit
  Nutzern in der EU nur die bezahlte Gemini-API, und im kostenlosen Tarif
  trainiert Google mit den Eingaben (auch Fotos). Zeitreise und Gaming haben
  in Vercel verschiedene `GEMINI_API_KEY`; in AI Studio prüfen, dass beide zu
  einem Projekt mit Abrechnung gehören.
- **YouTube-API-Schlüssel eintragen:** Ohne `YOUTUBE_API_KEY` liest
  `api/youtube.js` die YouTube-Suchseite aus, was YouTubes Bedingungen
  verbieten. Schlüssel für die YouTube Data API v3 anlegen und in beiden
  Vercel-Projekten eintragen; danach den Notweg entfernen.
- **Musik-Ausschnitte über den eigenen Server klären:** `api/spotify-preview.js`
  holt 30-Sekunden-Clips bei Spotify/Deezer und spielt sie über unseren
  Server aus (Tür der Gaming-Halle, Ankunft in der Zeitreise). Das ist
  urheberrechtlich das größte offene Risiko; sicherer wäre, Ausschnitte nur
  über den offiziellen Spotify-Player zu spielen.

### Sollte

- **Wettergeräusche als echte Aufnahmen:** Regen, Wind, Donner usw. wie
  Horn und Rattern durch kostenlose Aufnahmen (Pixabay) ersetzen, die Marco
  aussucht.
- **Zugfahrt weiterbauen:** die Stationen Sternenstadt (Junge Jahre),
  Herbsthausen (Später) und Schneeglück (Heute) mit eigenen Fragen, Briefe
  pro Station, und die Endstation Buchbinderei, in der die Antworten zur
  Lebensgeschichte werden. Danach die alte Reiseleiste archivieren und
  Erkunden als Abstecher vom Zug aus.
- **Die anderen Apps schicken bei der täglichen Gästeprüfung ihre App-ID mit**
  (`appGuest` mit `app`): Dann wirkt das Wegnehmen einer einzelnen App
  spätestens nach einem Tag. Bisher greift es erst, wenn der Gast in der
  App neu durch die Tür muss; ganz entfernte Gäste fliegen weiter nach
  spätestens einem Tag raus.

- **Design-System auf die übrigen Bildschirme übertragen:** Die Halte der
  Reise und die Reiseleiste nutzen es schon
  ([`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md)); Einstellungen, die
  Fenster (Erinnerungsfrage, Postkarten, Feedback), die Startseite und die
  Helden-Seiten haben noch eigene Knopf- und Kartenstile.
- **Weitere Stitch-Screens umsetzen:** Fragen-Seite mit Tipp, Diktat und
  passendem Song, Einstellungen als eigene Seite mit Lautstärke-Regler und
  Toneffekte-Schalter (Stitch-Entwurf in `docs/stitch/`).
- **Eigene Domain** für Zeitreise und Gaming-Edition (kostet Geld, erst nach
  Rücksprache).

### Könnte

Ideen nur für die Gaming-Edition stehen in deren
[README](gaming/README.md#ideen-und-offene-punkte).

- **Themen ausbauen:** mehr Fragen je Thema, auf Wunsch von der KI, und zeigen,
  welches Thema die Freunde gerade gewählt haben.
- **Gaming-Jugend für alle:** Katalog um die 70er/80er und die Zeit nach 2010
  erweitern und die Regale der Gäste vergleichen („Das hattet ihr beide“).
- **Jahresrätsel ausbauen:** abends eine Erinnerung per Mitteilung, wenn das
  Rätsel noch offen ist (wie bei der Tages-Challenge der Spielhalle), eine
  Wochen- oder Monatswertung mit Pokal im Profil, und ein Hörhinweis mit dem
  Nr.-1-Hit als Ausschnitt.
- **Vergessene Gewohnheit ausbauen:** in die Liste „Heute“ aufnehmen,
  Gäste eigene vergessene Gewohnheiten vorschlagen lassen, und ein Foto als
  Beweis zur Challenge.
- **Gemeinsame Zeitleiste der Freunde:** Gäste hängen eigene Fotos oder kurze
  Geschichten an ein Jahr („1998, unser erster Urlaub“), alle sehen sie.
- **Zeitkapsel:** eine Nachricht an sich selbst oder die anderen, die sich erst
  an einem gewählten Datum öffnet (passt zu Back to the Future).

- **„Was seitdem geschah“ ausbauen:** die Liste jedes Jahr um die neuen
  Sensationen ergänzen, ein Tipp auf ein Ereignis als Erinnerungsfrage
  („Wo warst du, als …?“) fürs Erinnerungsbuch, und Ereignisse aus dem
  eigenen Leben (Lebensleiste) in die Zeitleiste einreihen.
- **„Wie war’s damals?“ weiter ausbauen:** mehr Fragen (besonders für
  „Später“: Hochzeit, Kinder, Umzüge), Fotos zu einem Baustein, die
  Lebensleiste als Seite im ausgedruckten Erinnerungsbuch, und „Vergleiche
  mit der Familie“: dieselbe Frage im Familienbuch und die Antworten der
  anderen nebeneinander.
- **Noch kleinerer Start:** Einstellungen, Stube (CozyRoom) und die
  Spieldaten der Gaming-Halle (Katalog, Cover-Szenen, Legenden) könnten
  ebenfalls erst bei Bedarf laden; das spart weitere 20 bis 30 KB.
- **Ruhezeit für Benachrichtigungen:** nachts (etwa 22 bis 7 Uhr) keine
  Mitteilungen, sie kommen gesammelt am Morgen; dazu ein Gruppenchat-Modus
  „nur wenn ich eine Weile nicht da war“, damit ein lebhafter Raum nicht
  dauernd brummt.

- **Chat: Bilder, Reaktionen und „gelesen“:** Fotos von damals in die
  Plauderecke schicken, mit 👍 oder ❤️ auf eine Nachricht antworten und sehen,
  ob sie gelesen wurde. Bilder bräuchten einen Speicher dafür (Vercel Blob
  hat ein kostenloses Kontingent, sonst erst nach Rücksprache).
- **Chat: Gruppen und Erwähnungen:** eigene Räume (etwa „Familie“ oder
  „Spieleabend“) und @Name, das auch im gemeinsamen Raum eine Mitteilung
  schickt.
- **Chat-Aufsicht im Admin-Bereich:** ein Reiter, in dem Marco den Raum
  überblickt und Gäste aus dem Chat nimmt.
- **Gleichzeitige Änderungen zusammenführen:** Der Abgleich nimmt pro
  Schlüssel den neueren Stand. Wer auf zwei Geräten gleichzeitig reist oder
  sammelt, verliert die ältere Änderung; Erinnerungen und Sammlungen ließen
  sich stattdessen zusammenlegen (wie es die Gaming-Edition früher tat).
- **Änderungen sofort zeigen statt beim Zurückkehren:** Eine offene Seite
  übernimmt Änderungen von anderswo erst beim nächsten Wechsel in den Tab.

- **Griff wahlweise links:** Für Linkshänder:innen könnte der Griff in den
  Einstellungen an den linken Rand wandern.
- **Echte Roboterstimme und ausgesuchte Jahresvideos:** Statt der
  Sprachausgabe des Browsers (klingt je nach Gerät anders) eine einmal
  aufgenommene Roboterstimme für jedes Jahr, und statt des ersten
  Suchtreffers von YouTube ein von Hand ausgesuchtes Video pro Jahr.
- **Bessere deutsche Stimme:** Das deutsche „Willkommen zurück“ kommt aus
  dem frei lizenzierten Thorsten-Modell in der kleinen Qualitätsstufe; eine
  höhere Stufe (oder eine eigene Aufnahme) klänge noch natürlicher.

- **Deutsche Nummer-1-Hits:** Die Fanfare der Ankunfts-Show nimmt die Nr. 1
  der US-Jahrescharts; für die deutsche Sprache könnte es die Nr. 1 der
  deutschen Jahrescharts sein (z. B. 1989 „Looking for Freedom“), sobald die
  Liste geprüft ist.

- **Mehr Leben in den Fenstern:** Postkarten, die sich beim Öffnen umdrehen,
  und Erinnerungsfragen, deren Text wie auf einer Schreibmaschine erscheint.

- **Helden-Seite mit mehr Material:** Zu einem Helden könnten passende
  Musik (Spotify), freie Videos von Wikimedia Commons und verwandte Helden
  („Wer gehörte noch dazu?“) angezeigt werden.

- **Weihnachten in der Stube:** In der Weihnachtszeit könnte die Stube
  einen Christbaum und einen Adventskranz bekommen (Schnee vor dem Fenster
  gibt es schon, wenn es draußen wirklich schneit).
- **Mehr Rezepte in Omas Kochbuch:** Eigene Rezepte der Familie
  hinzufügen (mit Foto aus dem Memory-Labor) und ins Erinnerungsbuch
  übernehmen; das Kochbuch könnte auch als Ecke in der Stube auftauchen.
- **Mehr aus „Damals & heute“:** ein „Wort von damals“ jeden Tag auf der
  Startseite, eigene Begriffe der Familie hinzufügen (mit eigenem
  Beispielsatz), regionale Wörter (Bayern, Ruhrpott, Berlin, DDR) und die
  Beispielsätze vorlesen lassen. Die Gaming-Edition könnte ein eigenes
  Spieler-Wörterbuch bekommen (Modul → Download, Joypad → Controller,
  Speicherkarte → Cloud-Speicherstand).
- **Mehr aus „So machte man’s“:** „So sehen es die anderen Gäste“ (der
  Durchschnitt aller Tipps neben der eigenen Wertung), eigene Karten der
  Familie („So haben wir das gemacht“) und einzelne Karten als Frage im
  Fragespiel „Wie war’s damals?“.
- **Adventskalender jedes Jahr neu:** Für jedes Jahr eine andere Füllung
  der 24 Türchen, damit es im nächsten Dezember wieder Überraschungen gibt.


- **Jahrzehnt 2020er (und 1950er) in der Zeitreise:** Wer nach etwa 2012
  geboren ist, hatte seine Grundschulzeit in den 2020ern, wer vor etwa 1952
  geboren ist, in den 1950ern. Beide starten bisher beim nächstgelegenen
  Jahrzehnt; eigene Inhalte dafür würden passen.

- **Weitere Editionen** nach dem Vorbild der Gaming-Edition, z. B. Musik,
  Film & Fernsehen oder Spielzeug, mit gemeinsamem Stummschalter und
  gemeinsamer Anmeldung.
- **Erinnerungs-Buch als gestaltetes PDF** mit Fotos aus dem Memory-Labor,
  statt über den Druckdialog.
- **Erinnerungen teilen:** Ein Buch oder einzelne Erinnerungen mit Familie
  und Freund:innen teilen, die eigene Erinnerungen ergänzen (das Familienbuch
  mit der Wochenfrage ist ein erster Schritt).
- **Die eigene Seite mit anderen teilen, wie bei Instagram** (Marco,
  2026-10-18): ein Profil mit Lieblingsbands, Schatzkiste und ausgewählten
  Erinnerungen, das andere Gäste ansehen können. Braucht Speicher auf dem
  Server, eine Einwilligung pro Person und eine Entscheidung, wer was sehen
  darf.
- **Erinnerung per Push oder Mail:** Eine Nachricht, wenn die Frage der Woche
  da ist oder jemand im Familienbuch geantwortet hat. Braucht eine
  ausdrückliche Einwilligung und gespeicherte Daten pro Person (Push-Schlüssel
  oder E-Mail-Adresse mit Double-Opt-in); Push klappt auf dem iPhone nur bei
  installierter App, Mails über Resend sind im kleinen Rahmen kostenlos.
- **Video im Memory-Labor ohne Google-Billing**, z. B. durch eine animierte
  Diashow statt Veo.
