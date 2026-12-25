import type { TopicId } from './topics';

// The quiz questions of the topics after the start (lib/topics.ts), picked and
// written by hand: only things that no longer change. The first answer is the
// right one, they are shuffled when asked. Each has one line to tell afterwards.

type Pair = [en: string, de: string];
type Answer = string | Pair;
export type QuizRow = [q: Pair, answers: [Answer, Answer, Answer], fact: Pair];

export const QUIZ: Record<TopicId, QuizRow[]> = {
  gaming: [
    [['In which game did Mario first appear?', 'In welchem Spiel tauchte Mario zum ersten Mal auf?'], ['Donkey Kong', 'Super Mario Bros.', 'Mario Bros.'], ['In 1981, and back then he was still called Jumpman.', 'Das war 1981, und er hieß damals noch Jumpman.']],
    [['Which game came in the box with the first Game Boy?', 'Welches Spiel lag dem ersten Game Boy bei uns bei?'], ['Tetris', 'Super Mario Land', 'Pokémon'], ['It sold the Game Boy to parents, too.', 'Damit wollten auf einmal auch die Eltern an den Game Boy.']],
    [['Who made the Burnout series?', 'Wer hat die Burnout-Reihe entwickelt?'], ['Criterion Games', 'EA Black Box', 'Rockstar'], ['Criterion later built Need for Speed games as well.', 'Criterion hat später auch Teile von Need for Speed gebaut.']],
    [['Which Need for Speed brought neon tuning and street races at night?', 'Welches Need for Speed brachte Neon-Tuning und nächtliche Straßenrennen?'], ['Underground', 'Porsche Unleashed', 'Hot Pursuit 2'], ['It came out in 2003, two years after the first “The Fast and the Furious”.', 'Es kam 2003 raus, zwei Jahre nach dem ersten „The Fast and the Furious“.']],
    [['Which console sold best of these?', 'Welche dieser Konsolen hat sich am besten verkauft?'], ['PlayStation 2', 'Wii', 'Nintendo 64'], ['More than 150 million. Many bought it as a DVD player, too.', 'Über 150 Millionen Mal. Viele kauften sie auch als DVD-Player.']],
    [['Which color is none of the original Pac-Man ghosts?', 'Welche Farbe hat keiner der ursprünglichen Pac-Man-Geister?'], [['Green', 'Grün'], ['Pink', 'Rosa'], 'Orange'], ['They are called Blinky, Pinky, Inky and Clyde.', 'Sie heißen Blinky, Pinky, Inky und Clyde.']],
    [['How does the Konami code begin?', 'Wie beginnt der Konami-Code?'], [['Up, up, down, down', 'Hoch, hoch, runter, runter'], ['Left, right, left, right', 'Links, rechts, links, rechts'], ['A, B, A, B', 'A, B, A, B']], ['It first hid in Gradius for the NES in 1986.', 'Zum ersten Mal steckte er 1986 in Gradius für das NES.']],
    [['On which console did Crash Bandicoot start out?', 'Auf welcher Konsole startete Crash Bandicoot?'], ['PlayStation', 'Nintendo 64', 'Sega Saturn'], ['In 1996, from the studio that later made The Last of Us.', '1996, von dem Studio, das später The Last of Us gemacht hat.']],
  ],
  music: [
    [['What was the first music video on MTV?', 'Was war das erste Musikvideo auf MTV?'], ['Video Killed the Radio Star', 'Thriller', 'Take On Me'], ['By The Buggles, on August 1, 1981.', 'Von den Buggles, am 1. August 1981.']],
    [['In which city was Metallica founded?', 'In welcher Stadt wurde Metallica gegründet?'], ['Los Angeles', 'New York', 'Seattle'], ['In 1981, through an ad in a newspaper.', '1981, über eine Zeitungsanzeige.']],
    [['Whose mascot is Eddie?', 'Zu welcher Band gehört Eddie?'], ['Iron Maiden', 'Megadeth', 'Motörhead'], ['He is on every studio album cover of the band.', 'Er ist auf jedem Studioalbum der Band zu sehen.']],
    [['Who sang “99 Luftballons”?', 'Von wem ist „99 Luftballons“?'], ['Nena', 'Falco', 'Trio'], ['The German version made it to No. 2 in the US.', 'Sogar in den USA kam die deutsche Fassung auf Platz 2.']],
    [['When did the first Walkman go on sale?', 'Wann kam der erste Walkman in den Handel?'], ['1979', '1969', '1989'], ['It had two headphone jacks, so two could listen.', 'Er hatte zwei Kopfhörerbuchsen, damit man zu zweit hören konnte.']],
    [['How many minutes of music fit on the first audio CDs?', 'Wie viele Minuten Musik passten auf die ersten Audio-CDs?'], ['74', '60', '90'], ['Enough for all of Beethoven’s Ninth.', 'Genug für Beethovens komplette Neunte.']],
  ],
  screen: [
    [['Which car is the time machine in “Back to the Future”?', 'Welches Auto ist die Zeitmaschine in „Zurück in die Zukunft“?'], ['DeLorean', 'Chevrolet Camaro', 'Ford Mustang'], ['In an early script it was a refrigerator.', 'In einem frühen Drehbuch war es noch ein Kühlschrank.']],
    [['What was the first full-length film made entirely on computers?', 'Was war der erste komplett am Computer entstandene Kinofilm?'], ['Toy Story', 'Shrek', 'Ice Age'], ['It reached theaters in 1995.', 'Er kam 1995 ins Kino.']],
    [['What kind of car was K.I.T.T. in “Knight Rider”?', 'Was für ein Auto war K.I.T.T. in „Knight Rider“?'], ['Pontiac Firebird Trans Am', 'Chevrolet Corvette', 'Dodge Charger'], ['Built on the 1982 model, with a red light running in the nose.', 'Auf Basis des Modells von 1982, mit rotem Lauflicht in der Nase.']],
    [['How many Oscars did “Titanic” win?', 'Wie viele Oscars gewann „Titanic“?'], ['11', '7', '14'], ['Only “Ben-Hur” and the third “The Lord of the Rings” won as many.', 'So viele haben nur noch „Ben Hur“ und der dritte „Herr der Ringe“.']],
    [['What is the café in “Friends” called?', 'Wie heißt das Café in „Friends“?'], ['Central Perk', 'Monk’s Café', 'Café Nervosa'], ['The name plays on Central Park.', 'Der Name spielt auf den Central Park an.']],
    [['Who trained the Ninja Turtles?', 'Wer hat die Ninja Turtles ausgebildet?'], ['Splinter', 'Shredder', 'Krang'], ['The turtles are named after painters and sculptors of the Renaissance.', 'Benannt sind die Turtles nach Künstlern der Renaissance.']],
  ],
  cars: [
    [['Which car followed the Beetle at VW in 1974?', 'Welches Auto trat 1974 bei VW die Nachfolge des Käfers an?'], [['Golf (Rabbit)', 'Golf'], 'Polo', 'Corrado'], ['Its sharp edges came from Giorgetto Giugiaro.', 'Seine Kanten zeichnete Giorgetto Giugiaro.']],
    [['Which orange car does Brian drive at the end of the first “The Fast and the Furious”?', 'Welches orange Auto fährt Brian am Ende vom ersten „The Fast and the Furious“?'], ['Toyota Supra', 'Nissan Skyline', 'Mazda RX-7'], ['The movie car sold for $550,000 in 2021.', 'Das Filmauto wurde 2021 für 550.000 Dollar versteigert.']],
    [['What does nitrous oxide do in an engine?', 'Was bewirkt Lachgas im Motor?'], [['It brings extra oxygen', 'Es bringt mehr Sauerstoff'], ['It burns like gasoline', 'Es brennt wie Benzin'], ['It cleans the exhaust', 'Es reinigt die Abgase']], ['More oxygen means more fuel can burn, and that gives the kick.', 'Mit mehr Sauerstoff verbrennt mehr Benzin, und das gibt den Schub.']],
    [['Who built the Countach, the poster car of the 80s?', 'Wer baute den Countach, das Posterauto der 80er?'], ['Lamborghini', 'Ferrari', 'Maserati'], ['The name is an exclamation of amazement in the dialect of Piedmont.', 'Der Name ist ein erstaunter Ausruf im Dialekt des Piemont.']],
    [['What drives a turbocharger?', 'Was treibt einen Turbolader an?'], [['The exhaust gas', 'Die Abgase'], ['The battery', 'Die Batterie'], ['The headwind', 'Der Fahrtwind']], ['That is why old turbos only kicked in after a moment: the turbo lag.', 'Deshalb kam der Schub früher erst nach einem Moment: das Turboloch.']],
    [['What did Ferrari celebrate with the F40?', 'Was feierte Ferrari mit dem F40?'], [['40 years of Ferrari', '40 Jahre Ferrari'], ['40 Grand Prix wins', '40 Grand-Prix-Siege'], ['40 valves', '40 Ventile']], ['It was the last model Enzo Ferrari approved himself.', 'Er war das letzte Modell, das Enzo Ferrari selbst abgesegnet hat.']],
  ],
  sport: [
    [['Who won the 1990 World Cup?', 'Wer wurde 1990 Fußball-Weltmeister?'], [['West Germany', 'Deutschland'], ['Argentina', 'Argentinien'], ['Italy', 'Italien']], ['Andreas Brehme scored the only goal of the final from the spot.', 'Andreas Brehme schoss das einzige Tor im Finale per Elfmeter.']],
    [['At which Olympics did the basketball “Dream Team” play?', 'Bei welchen Spielen trat das „Dream Team“ im Basketball an?'], ['Barcelona 1992', 'Seoul 1988', 'Sydney 2000'], ['With Jordan, Magic Johnson and Larry Bird on one team.', 'Mit Jordan, Magic Johnson und Larry Bird in einer Mannschaft.']],
    [['Which number made Michael Jordan famous?', 'Mit welcher Nummer wurde Michael Jordan berühmt?'], ['23', '32', '10'], ['After his first comeback he wore 45 for a while.', 'Nach seinem ersten Comeback trug er eine Weile die 45.']],
    [['How many Formula One titles did Michael Schumacher win?', 'Wie viele Formel-1-Titel holte Michael Schumacher?'], ['7', '5', '9'], ['Five of them in a row with Ferrari, 2000 to 2004.', 'Fünf davon am Stück mit Ferrari, von 2000 bis 2004.']],
    [['How old was Boris Becker when he first won Wimbledon?', 'Wie alt war Boris Becker bei seinem ersten Wimbledon-Sieg?'], ['17', '19', '21'], ['In 1985, and he wasn’t even seeded.', 'Das war 1985, und er war nicht einmal gesetzt.']],
    [['Which trick made Tony Hawk history in 1999?', 'Mit welchem Trick schrieb Tony Hawk 1999 Geschichte?'], [['The 900', 'Der 900'], ['The kickflip', 'Der Kickflip'], ['The ollie', 'Der Ollie']], ['Two and a half spins in the air, after many falls that same night.', 'Zweieinhalb Drehungen in der Luft, nach vielen Stürzen am selben Abend.']],
  ],
  food: [
    [['What was Twix called in Germany until 1991?', 'Wie hieß Twix in Deutschland bis 1991?'], ['Raider', 'Banjo', 'Marathon'], ['The ad line about the new name is still quoted today.', 'Der Werbespruch zur Umbenennung wird bis heute zitiert.']],
    [['Where did Germany’s first McDonald’s open in 1971?', 'Wo eröffnete 1971 der erste McDonald’s in Deutschland?'], [['Munich', 'München'], 'Hamburg', 'Frankfurt'], ['A hamburger cost 95 pfennigs.', 'Ein Hamburger kostete 95 Pfennig.']],
    [['What is there most of in Nutella?', 'Wovon steckt in Nutella am meisten?'], [['Sugar', 'Zucker'], ['Hazelnuts', 'Haselnüsse'], ['Cocoa', 'Kakao']], ['Hazelnuts make up about 13 percent.', 'Haselnüsse sind es rund 13 Prozent.']],
    [['What does Haribo stand for?', 'Wofür steht Haribo?'], ['Hans Riegel, Bonn', 'Harald Richter, Bochum', 'Halle, Riesa, Borna'], ['Hans Riegel founded it in 1920 and invented the gummy bear two years later.', 'Hans Riegel gründete die Firma 1920 und erfand zwei Jahre später den Gummibären.']],
    [['Where was Hawaiian pizza invented?', 'Wo wurde die Pizza Hawaii erfunden?'], [['Canada', 'Kanada'], 'Hawaii', ['Italy', 'Italien']], ['In 1962. “Hawaiian” was the brand on the can of pineapple.', '1962. „Hawaiian“ hieß die Marke auf der Ananasdose.']],
    [['Why does popping candy crackle?', 'Warum knistert Knisterzucker?'], [['Trapped carbon dioxide', 'Eingeschlossenes Kohlendioxid'], ['Tiny salt crystals', 'Winzige Salzkristalle'], ['Citric acid', 'Zitronensäure']], ['The sugar melts on the tongue and sets the gas free.', 'Auf der Zunge schmilzt der Zucker und das Gas wird frei.']],
  ],
  toys: [
    [['What does the name LEGO mean?', 'Was bedeutet der Name LEGO?'], [['Play well', 'Spiel gut'], ['Little brick', 'Kleiner Stein'], ['Build high', 'Bau hoch']], ['From the Danish “leg godt”.', 'Vom dänischen „leg godt“.']],
    [['When did the Tamagotchi hatch in Japan?', 'Wann schlüpfte das Tamagotchi in Japan?'], ['1996', '1989', '2002'], ['A year later schools around the world were banning it.', 'Ein Jahr später war es an vielen Schulen schon verboten.']],
    [['Which country does the Rubik’s Cube come from?', 'Aus welchem Land kommt der Zauberwürfel?'], [['Hungary', 'Ungarn'], 'Japan', ['Sweden', 'Schweden']], ['Ernő Rubik needed about a month to solve his own cube.', 'Ernő Rubik brauchte selbst rund einen Monat, um ihn zu lösen.']],
    [['Which language did a new Furby speak?', 'Welche Sprache sprach ein neuer Furby?'], [['Furbish', 'Furbisch'], ['Klingon', 'Klingonisch'], ['Simlish', 'Simlisch']], ['With time it used more and more real words.', 'Mit der Zeit benutzte er immer mehr echte Wörter.']],
    [['Who is the teddy bear named after?', 'Nach wem ist der Teddybär benannt?'], [['President Roosevelt', 'US-Präsident Roosevelt'], ['A circus bear', 'Einem Zirkusbären'], ['The inventor’s son', 'Dem Sohn des Erfinders']], ['Theodore “Teddy” Roosevelt refused to shoot a captured bear in 1902.', 'Theodore „Teddy“ Roosevelt wollte 1902 einen gefangenen Bären nicht erschießen.']],
    [['When did the first Playmobil figures come out?', 'Wann kamen die ersten Playmobil-Figuren heraus?'], ['1974', '1958', '1985'], ['Knights, construction workers and Native Americans were first.', 'Den Anfang machten Ritter, Bauarbeiter und Indianer.']],
  ],
  fashion: [
    [['Who made Buffalo platform sneakers world famous?', 'Wer machte die Buffalo-Plateauschuhe weltberühmt?'], ['Spice Girls', 'Madonna', 'Roxette'], ['The company behind them is German.', 'Die Firma dahinter kommt aus Deutschland.']],
    [['Which series did “The Rachel” haircut come from?', 'Aus welcher Serie stammt der Haarschnitt „The Rachel“?'], ['Friends', 'Baywatch', 'Beverly Hills, 90210'], ['Jennifer Aniston herself didn’t like it much.', 'Jennifer Aniston selbst mochte ihn gar nicht besonders.']],
    [['Who got the patent for jeans with rivets in 1873?', 'Wer bekam 1873 das Patent auf Hosen mit Nieten?'], ['Levi Strauss & Jacob Davis', 'Henry Lee', 'Calvin Klein'], ['The tailor Davis had the idea, Strauss had the money.', 'Der Schneider Davis hatte die Idee, Strauss das Geld.']],
    [['Which pants made MC Hammer famous for more than music?', 'Mit welchen Hosen fiel MC Hammer auf?'], [['Baggy harem pants', 'Weite Haremshosen'], ['Bell-bottoms', 'Schlaghosen'], ['Leather shorts', 'Kurze Lederhosen']], ['In the US they are still called Hammer pants.', 'In den USA heißen sie bis heute Hammer pants.']],
    [['What is the Nike logo called?', 'Wie heißt das Logo von Nike?'], ['Swoosh', 'Flash', 'Wave'], ['A student drew it in 1971 for 35 dollars.', 'Eine Studentin zeichnete es 1971 für 35 Dollar.']],
    [['Who wore the famous cone bra on tour in 1990?', 'Wer trug 1990 auf Tour das berühmte Korsett mit den spitzen Körbchen?'], ['Madonna', 'Cher', 'Cyndi Lauper'], ['Jean Paul Gaultier designed it.', 'Entworfen hat es Jean Paul Gaultier.']],
  ],
  tech: [
    [['Which game made the Nokia 3310 a legend?', 'Welches Spiel machte das Nokia 3310 zur Legende?'], ['Snake', 'Tetris', 'Pong'], ['The phone sold about 126 million times.', 'Das Handy wurde rund 126 Millionen Mal verkauft.']],
    [['What does the 64 in Commodore 64 stand for?', 'Wofür steht die 64 beim Commodore 64?'], [['64 kilobytes of memory', '64 Kilobyte Speicher'], ['64 colors', '64 Farben'], ['64 bits', '64 Bit']], ['It could show 16 colors.', 'Farben konnte er 16.']],
    [['What did the first text message say in 1992?', 'Was stand 1992 in der ersten SMS?'], ['Merry Christmas', 'Hello World', 'Can you hear me?'], ['It was sent from a computer to a mobile phone.', 'Verschickt wurde sie von einem Computer an ein Handy.']],
    [['How much fits on a 3.5-inch floppy disk (HD)?', 'Wie viel passt auf eine 3,5-Zoll-Diskette (HD)?'], ['1.44 MB', '14.4 MB', '144 MB'], ['A single phone photo would need several of them.', 'Für ein einziges Handyfoto bräuchte man mehrere davon.']],
    [['When did the first iPhone come out?', 'Wann kam das erste iPhone raus?'], ['2007', '2003', '2010'], ['It had no app store yet; that came a year later.', 'Einen App Store hatte es noch nicht, der kam ein Jahr später.']],
    [['What is the green hill on the Windows XP desktop?', 'Was ist der grüne Hügel auf dem Windows-XP-Desktop?'], [['A real photo from California', 'Ein echtes Foto aus Kalifornien'], ['A computer graphic', 'Eine Computergrafik'], ['A painting', 'Ein Gemälde']], ['Charles O’Rear took it by the side of the road in 1996.', 'Charles O’Rear hat es 1996 am Straßenrand aufgenommen.']],
  ],
  friends: [
    [['What does ICQ stand for when you say it out loud?', 'Was steckt hinter dem Namen ICQ, laut gesprochen?'], ['I seek you', 'I see queue', 'Internet Chat Quick'], ['Its “Uh-oh!” still sticks in many ears.', 'Das „Ah-oh!“ haben viele bis heute im Ohr.']],
    [['How many characters fit in one text message?', 'Wie viele Zeichen passten in eine SMS?'], ['160', '140', '255'], ['That is why everybody wrote abbreviations like “CU”.', 'Darum schrieb man Abkürzungen wie „HDGDL“.']],
    [['On which site did you rank your eight best friends?', 'Auf welcher Seite sortierte man seine acht besten Freunde?'], ['MySpace', 'Facebook', 'ICQ'], ['Your first friend there was always Tom, one of the founders.', 'Der erste Freund war immer Tom, einer der Gründer.']],
    [['What does LAN stand for in “LAN party”?', 'Wofür steht LAN bei der LAN-Party?'], ['Local Area Network', 'Late All Night', 'Long Access Node'], ['First came hauling the monitor, then untangling the cables.', 'Erst Monitor schleppen, dann Kabel entwirren.']],
    [['When did Facebook open to everyone?', 'Ab wann durften bei Facebook alle mitmachen?'], ['2006', '2001', '2010'], ['Before that you needed a school or company address.', 'Vorher brauchte man eine Adresse von Schule, Uni oder Firma.']],
    [['How did the Tamagotchis of 2004 make friends?', 'Wie freundeten sich die Tamagotchis von 2004 an?'], [['By infrared', 'Per Infrarot'], ['By Wi-Fi', 'Per WLAN'], ['By text message', 'Per SMS']], ['Held close together, they could even marry.', 'Dicht aneinandergehalten konnten sie sogar heiraten.']],
  ],
  world: [
    [['In which year did the Berlin Wall fall?', 'In welchem Jahr fiel die Berliner Mauer?'], ['1989', '1987', '1991'], ['On the evening of November 9.', 'Am Abend des 9. November.']],
    [['Since when can you pay with euro bills and coins?', 'Seit wann zahlt man bar mit dem Euro?'], ['2002', '1999', '2005'], ['Since New Year’s Day. In the banks it had existed since 1999.', 'Seit dem Neujahrstag. Auf dem Konto gab es ihn schon ab 1999.']],
    [['What kind of animal was the clone Dolly?', 'Was für ein Tier war der Klon Dolly?'], [['A sheep', 'Ein Schaf'], ['A cow', 'Eine Kuh'], ['A dog', 'Ein Hund']], ['Born in Scotland in 1996 and named after Dolly Parton.', '1996 in Schottland geboren und nach Dolly Parton benannt.']],
    [['How long did the Concorde take from London to New York?', 'Wie lange brauchte die Concorde von London nach New York?'], [['About 3½ hours', 'Etwa 3½ Stunden'], ['About 1½ hours', 'Etwa 1½ Stunden'], ['About 6 hours', 'Etwa 6 Stunden']], ['By local time you landed before you had taken off.', 'Nach Ortszeit landete man, bevor man gestartet war.']],
    [['Why did people fear the year 2000 bug?', 'Warum fürchtete man den Millennium-Bug?'], [['Years were stored with two digits', 'Jahre waren zweistellig gespeichert'], ['A virus had been announced', 'Ein Virus war angekündigt'], ['Satellites were too old', 'Satelliten waren zu alt']], ['For many computers “00” could just as well have been 1900.', 'Für viele Computer hätte „00“ auch 1900 sein können.']],
    [['When did a total solar eclipse darken the south of Germany?', 'Wann verdunkelte eine totale Sonnenfinsternis Süddeutschland?'], ['1999', '1995', '2003'], ['On August 11, and in many places clouds got in the way.', 'Am 11. August, und vielerorts kamen Wolken dazwischen.']],
  ],
  future: [
    [['Which year does Marty travel to in “Back to the Future Part II”?', 'In welches Jahr reist Marty in „Zurück in die Zukunft II“?'], ['2015', '2010', '2020'], ['To October 21, a day fans still celebrate.', 'Auf den 21. Oktober, den Fans bis heute feiern.']],
    [['For whom does time pass more slowly?', 'Für wen vergeht die Zeit langsamer?'], [['Someone flying very fast', 'Für jemanden, der sehr schnell fliegt'], ['Someone standing still', 'Für jemanden, der stillsteht'], ['It is the same for all', 'Für alle gleich']], ['Einstein’s time dilation. The clocks of GPS satellites have to allow for it.', 'Einsteins Zeitdilatation. Die Uhren der GPS-Satelliten müssen das ausgleichen.']],
    [['What does the grandfather paradox ask?', 'Worum geht es beim Großvater-Paradoxon?'], [['Can you prevent your own birth?', 'Kann man die eigene Geburt verhindern?'], ['Can you live forever?', 'Kann man ewig leben?'], ['Can you meet your future self?', 'Kann man sein späteres Ich treffen?']], ['If you did, who would have traveled back?', 'Wenn ja: Wer wäre dann zurückgereist?']],
    [['What does the Fermi paradox ask?', 'Welche Frage stellt das Fermi-Paradoxon?'], [['Where are all the aliens?', 'Wo sind denn alle Außerirdischen?'], ['How old is the universe?', 'Wie alt ist das Universum?'], ['Is there a second Earth?', 'Gibt es eine zweite Erde?']], ['Enrico Fermi is said to have asked it over lunch in 1950.', 'Enrico Fermi soll sie 1950 beim Mittagessen gestellt haben.']],
    [['Which man-made thing is farthest from Earth?', 'Welches von Menschen gebaute Ding ist am weitesten weg?'], ['Voyager 1', 'New Horizons', 'Pioneer 10'], ['Launched in 1977, with a golden record for aliens on board.', '1977 gestartet, mit einer goldenen Schallplatte für Außerirdische an Bord.']],
    [['Who sent people to the Moon in a novel back in 1865?', 'Wer schickte schon 1865 in einem Roman Menschen zum Mond?'], ['Jules Verne', 'H. G. Wells', 'Isaac Asimov'], ['He had them start in Florida, like Apollo a century later.', 'Er ließ sie in Florida starten, wie gut hundert Jahre später Apollo.']],
  ],
};
