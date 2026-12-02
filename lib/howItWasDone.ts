// "So machte man's" (Marco, 2026-12-02: "dass man gesagt kriegt was früher
// so und so gemacht wurde ... und wie man das dafür aber heute macht und ob
// das sinnvoller ist und im Prinzip wie viel sinnvoller"): the second tab of
// "Damals & heute" in Erkunden. Each card shows how an everyday job was done
// back then and how it is done today, with an honest rating on the
// Sinnvoll-Meter from -5 (back then was clearly better) to +5 (today's way
// makes far more sense), the reasons behind it, one fact and the other side
// of the coin.
//
// Like lib/glossary.ts the two languages are separate lists, not
// translations: an American family had the milkman and a station wagon, a
// German one had Waschtag and the Kohleofen. `decade` is when the old way was
// everyday life (a key of DECADES_DB).

import { isGerman } from './i18n';

export type WayTopic = 'home' | 'road' | 'talk' | 'media' | 'money' | 'health' | 'kids' | 'shop';

/** The reasons a rating rests on. Each is -2 (clearly worse today) .. +2 (clearly better today). */
export type WayReason = 'time' | 'money' | 'health' | 'planet' | 'together';

export interface WayEntry {
  id: string;
  decade: string;
  topic: WayTopic;
  /** The job, e.g. "Wäsche waschen". */
  title: string;
  /** How it was done back then. */
  then: string;
  /** How it is done today. */
  now: string;
  /** -5 (back then clearly better) .. +5 (today far more sensible). */
  score: number;
  reasons: Partial<Record<WayReason, number>>;
  /** One sentence with a concrete number or fact behind the rating. */
  fact: string;
  /** The other side: what was better back then (score > 0) or is better today (score < 0). */
  flip: string;
}

const DE: WayEntry[] = [
  // --- 1960er ---------------------------------------------------------------
  { id: 'de-waschtag', decade: '1960', topic: 'home', title: 'Wäsche waschen', then: 'Montag war Waschtag: einweichen, im Kessel kochen, auf dem Waschbrett rubbeln, auswringen, auf die Leine.', now: 'Wäsche in die Maschine, Programm wählen, später aufhängen oder in den Trockner.', score: 5, reasons: { time: 2, health: 1, planet: -1 }, fact: 'Ein Waschtag mit Kessel und Waschbrett dauerte von früh bis abends und war Schwerstarbeit, meist für die Frauen. Heute sind es ein paar Minuten Handgriffe.', flip: 'Wäsche an der Leine in der Sonne braucht keinen Strom und riecht bis heute am besten.' },
  { id: 'de-kohleofen', decade: '1960', topic: 'home', title: 'Heizen', then: 'Kohleofen in jedem Zimmer: Briketts aus dem Keller schleppen, anheizen, Asche raustragen. Schlafzimmer blieben oft kalt.', now: 'Zentralheizung oder Wärmepumpe, das Thermostat regelt alles.', score: 4, reasons: { time: 2, health: 2, planet: 1 }, fact: 'Kohleöfen machten im Winter den Smog in den Städten. Heute ist die Luft in deutschen Städten viel sauberer.', flip: 'Ein knisternder Ofen war gemütlich, und die Familie saß abends im einzigen warmen Zimmer zusammen.' },
  { id: 'de-abwasch', decade: '1960', topic: 'home', title: 'Abwaschen', then: 'Nach dem Essen von Hand spülen, einer wäscht, einer trocknet ab.', now: 'Geschirr in die Spülmaschine, fertig.', score: 3, reasons: { time: 2, planet: 1, together: -1 }, fact: 'Eine moderne Spülmaschine braucht für ein volles Programm meist weniger Wasser als der Abwasch von Hand.', flip: 'Beim gemeinsamen Abtrocknen wurde geredet. So mancher Familienstreit wurde am Spülbecken geklärt.' },
  { id: 'de-einmachen', decade: '1960', topic: 'shop', title: 'Vorräte', then: 'Obst und Gemüse aus dem Garten einkochen, Gläser im Keller, im Winter gab es, was da war.', now: 'Alles jederzeit im Supermarkt, Erdbeeren auch im Dezember.', score: 1, reasons: { time: 2, health: 1, planet: -2, together: -1 }, fact: 'Erdbeeren im Winter haben oft Tausende Kilometer hinter sich. Eingekochtes aus dem Garten hatte null.', flip: 'Einkochen war Familienarbeit, und man wusste genau, was im Glas war.' },
  { id: 'de-tante-emma', decade: '1960', topic: 'shop', title: 'Einkaufen', then: 'Beim Tante-Emma-Laden um die Ecke, man kannte sich, notfalls ließ man anschreiben.', now: 'Großer Supermarkt mit Auto oder Lieferung per App.', score: 1, reasons: { time: 1, money: 2, together: -2 }, fact: 'Im Supermarkt ist vieles billiger und die Auswahl riesig. Dafür sind viele kleine Läden in den Dörfern verschwunden.', flip: 'Beim Einkaufen hat man Nachbarn getroffen und erfahren, was im Ort los ist.' },

  // --- 1970er ---------------------------------------------------------------
  { id: 'de-gurt', decade: '1970', topic: 'road', title: 'Autofahren', then: 'Ohne Gurt, die Kinder turnten auf der Rückbank oder saßen auf dem Schoß.', now: 'Gurt, Kindersitz und Airbag sind selbstverständlich.', score: 5, reasons: { health: 2 }, fact: '1970 starben in Westdeutschland über 19.000 Menschen im Straßenverkehr. 2023 waren es in ganz Deutschland rund 2.800, bei viel mehr Autos.', flip: 'Ehrlich gesagt: keine. Das hier ist heute einfach besser.' },
  { id: 'de-rauchen', decade: '1970', topic: 'health', title: 'Rauchen', then: 'Geraucht wurde überall: im Büro, im Zug, im Restaurant, im Auto mit Kindern. Aschenbecher standen auf jedem Tisch.', now: 'Rauchfreie Büros, Kneipen, Züge und Flugzeuge.', score: 5, reasons: { health: 2, money: 1 }, fact: 'Die Nichtraucherschutzgesetze kamen in Deutschland 2007 und 2008. Seitdem atmet niemand mehr am Arbeitsplatz fremden Rauch.', flip: 'Die Raucherecke war manchmal der Ort, an dem man die Kollegen kennenlernte.' },
  { id: 'de-ferngespraech', decade: '1970', topic: 'talk', title: 'Weit weg telefonieren', then: 'Ferngespräche waren teuer, also kurzfassen, am besten nach 18 Uhr oder am Wochenende.', now: 'Videoanruf um die halbe Welt, praktisch kostenlos und so lange man will.', score: 4, reasons: { money: 2, together: 2 }, fact: 'Ein Gespräch nach Amerika kostete damals mehrere Mark pro Minute. Heute zahlt man dafür nichts extra.', flip: 'Weil es teuer war, hat man sich gut überlegt, was man sagen wollte.' },
  { id: 'de-brief', decade: '1970', topic: 'talk', title: 'Kontakt halten', then: 'Briefe und Postkarten schreiben, tagelang auf Antwort warten.', now: 'Kurze Nachricht im Chat, Antwort in Sekunden.', score: 1, reasons: { time: 2, money: 1, together: -1 }, fact: 'Ein Brief brauchte innerhalb Deutschlands ein bis zwei Tage, ins Ausland oft eine Woche und länger.', flip: 'Ein Brief war persönlich, mit eigener Handschrift. Viele bewahren alte Briefe bis heute auf, alte Chats eher nicht.' },
  { id: 'de-fotos', decade: '1970', topic: 'media', title: 'Fotografieren', then: 'Film mit 24 oder 36 Bildern einlegen, zum Entwickeln bringen und eine Woche warten.', now: 'Handykamera, unbegrenzt viele Fotos, sofort sehen und teilen.', score: 2, reasons: { money: 2, time: 2, together: -1 }, fact: 'Ein Film mit Entwickeln kostete oft über 10 Mark, also mehr als 30 Pfennig pro Bild, und die Hälfte war verwackelt.', flip: 'Man hat bewusster fotografiert, und die Fotoalben wurden wirklich angeschaut. Heute versinken die Bilder im Handy.' },
  { id: 'de-mehrweg', decade: '1970', topic: 'shop', title: 'Verpackung', then: 'Milch in der Pfandflasche, Einkaufsnetz oder Korb, Obst lose.', now: 'Viel Einweg: Tetrapak, Plastikschale, Folie um die Gurke.', score: -2, reasons: { planet: -2, time: 1 }, fact: 'Deutschland erzeugt heute über 200 Kilo Verpackungsmüll pro Kopf und Jahr.', flip: 'Plastiktüten an der Kasse sind seit 2022 verboten, und Mehrweg kommt zurück. Und manches hält verpackt länger frisch.' },
  { id: 'de-kochen', decade: '1970', topic: 'health', title: 'Abendessen', then: 'Jeden Tag frisch gekocht, nach Omas Kochbuch, alle am Tisch.', now: 'Oft Fertiggericht, Lieferdienst oder schnell nebenbei.', score: -2, reasons: { health: -2, money: -1, time: 2, together: -1 }, fact: 'Frisch gekocht hat meist weniger Zucker, Salz und Zusatzstoffe als Fertigessen.', flip: 'Heute muss niemand mehr jeden Tag stundenlang am Herd stehen, und das war fast immer die Mutter.' },
  { id: 'de-schulweg', decade: '1970', topic: 'kids', title: 'Schulweg', then: 'Zu Fuß oder mit dem Rad, allein oder mit den Nachbarskindern.', now: 'Oft das Elterntaxi bis vor die Schultür.', score: -3, reasons: { health: -1, planet: -2, together: -1 }, fact: 'Kinder, die zu Fuß zur Schule gehen, kommen wacher an und lernen, sich selbst im Verkehr zurechtzufinden.', flip: 'Damals verunglückten viel mehr Kinder auf der Straße. Heute sind die Wege sicherer.' },
  { id: 'de-gluehbirne', decade: '1970', topic: 'home', title: 'Licht', then: 'Glühbirne mit 60 oder 100 Watt, die nach einem Jahr durchbrannte.', now: 'LED-Lampe mit unter 10 Watt, die viele Jahre hält.', score: 4, reasons: { money: 2, planet: 2 }, fact: 'Eine LED braucht für dasselbe Licht rund 80 bis 90 Prozent weniger Strom als eine Glühbirne.', flip: 'Das warme Licht der Glühbirne vermissen viele, und gute LEDs können es heute nachmachen.' },

  // --- 1980er ---------------------------------------------------------------
  { id: 'de-stadtplan', decade: '1980', topic: 'road', title: 'Den Weg finden', then: 'Autoatlas auf dem Schoß, der Beifahrer liest vor, und an der Tankstelle fragen.', now: 'Navi oder Karten-App, mit Stau-Warnung.', score: 4, reasons: { time: 2, money: 1, health: 1 }, fact: 'Ohne Navi verfuhr man sich ständig. Heute sagt das Handy sogar die Ankunftszeit auf die Minute voraus.', flip: 'Wer mit Karte fuhr, kannte sich aus und hatte die Gegend im Kopf. Heute verlässt man sich blind aufs Handy.' },
  { id: 'de-bank', decade: '1980', topic: 'money', title: 'Bankgeschäfte', then: 'Zum Schalter gehen, Überweisungsträger ausfüllen, Kontoauszüge am Drucker holen.', now: 'Banking-App, Überweisung in Sekunden, rund um die Uhr.', score: 3, reasons: { time: 2, money: 1 }, fact: 'Eine Überweisung brauchte damals oft mehrere Tage. Die Echtzeitüberweisung ist heute in Sekunden da.', flip: 'Man kannte seinen Bankberater, und Betrug per Mail oder SMS gab es nicht.' },
  { id: 'de-reparieren', decade: '1980', topic: 'home', title: 'Wenn etwas kaputtgeht', then: 'Fernseher zum Radio- und Fernsehtechniker, Socken stopfen, Fahrrad selbst flicken.', now: 'Meist wegwerfen und neu kaufen.', score: -3, reasons: { planet: -2, money: -1, time: 1 }, fact: 'Europa wirft jedes Jahr Millionen Tonnen Elektrogeräte weg. Viele davon wären reparierbar.', flip: 'Neue Geräte brauchen oft viel weniger Strom, und Repair-Cafés und das Recht auf Reparatur kommen gerade zurück.' },
  { id: 'de-draussen', decade: '1980', topic: 'kids', title: 'Nachmittag der Kinder', then: 'Raus und spielen, bis die Straßenlaternen angehen. Keiner wusste genau, wo man war.', now: 'Mehr drinnen, mit Bildschirm und festen Terminen.', score: -3, reasons: { health: -2, together: -1 }, fact: 'Laut Studien bewegen sich die meisten Kinder in Deutschland heute weniger als die empfohlene Stunde am Tag.', flip: 'Eltern können ihre Kinder heute jederzeit erreichen, und Kinder lernen schon früh mit Technik umzugehen.' },
  { id: 'de-fernsehen', decade: '1980', topic: 'media', title: 'Fernsehen', then: 'Drei Programme, Sendeschluss in der Nacht, und am Samstagabend sah ganz Deutschland dasselbe.', now: 'Streaming rund um die Uhr, jeder schaut, was er will.', score: 0, reasons: { time: 1, money: -1, together: -2 }, fact: '„Wetten, dass..?“ hatte zu den besten Zeiten über 20 Millionen Zuschauer. So eine Sendung gibt es heute kaum noch.', flip: 'Heute verpasst man nichts mehr und muss nicht auf Wiederholungen hoffen.' },
  { id: 'de-musik', decade: '1980', topic: 'media', title: 'Musik hören', then: 'Platten und Kassetten kaufen, Lieder aus dem Radio mitschneiden.', now: 'Streaming mit fast jedem Lied der Welt.', score: 2, reasons: { money: 2, time: 1, together: -1 }, fact: 'Eine LP kostete rund 20 Mark. Für ein Streaming-Abo im Monat hört man heute mehr Musik, als man je kaufen konnte.', flip: 'Man hörte Alben ganz durch, die Platten gehörten einem wirklich, und das Cover war ein Kunstwerk.' },
  { id: 'de-sonne', decade: '1980', topic: 'health', title: 'Im Sommer', then: 'Mit Babyöl in die Sonne legen, je brauner, desto besser.', now: 'Sonnencreme mit hohem Lichtschutzfaktor, Schatten, Hut.', score: 4, reasons: { health: 2 }, fact: 'Hautkrebs gehört heute zu den häufigsten Krebsarten. Ein guter Sonnenschutz senkt das Risiko deutlich.', flip: 'Man war viel draußen, und das tut auch gut, nur eben mit Schutz.' },
  { id: 'de-nachrichten', decade: '1980', topic: 'media', title: 'Nachrichten', then: 'Morgens die Zeitung, abends um 20 Uhr die Tagesschau.', now: 'Push-Nachrichten und Newsfeeds rund um die Uhr.', score: 0, reasons: { time: 1, health: -1 }, fact: 'Viele Menschen schauen heute über 100 Mal am Tag aufs Handy.', flip: 'Wichtiges erfährt man heute sofort, zum Beispiel eine Unwetterwarnung.' },

  // --- 1990er ---------------------------------------------------------------
  { id: 'de-lexikon', decade: '1990', topic: 'talk', title: 'Etwas nachschlagen', then: 'Im Brockhaus im Wohnzimmerschrank oder in der Stadtbücherei.', now: 'Suchmaschine oder Online-Lexikon auf dem Handy.', score: 4, reasons: { time: 2, money: 2 }, fact: 'Ein vollständiger Brockhaus kostete mehrere Tausend Mark. Heute ist Wissen für alle gratis.', flip: 'Im Lexikon stand geprüftes Wissen. Im Internet muss man selbst herausfinden, was stimmt.' },
  { id: 'de-verabreden', decade: '1990', topic: 'talk', title: 'Sich verabreden', then: 'Feste Uhrzeit, fester Ort, und dann warten. Wer zu spät kam, wurde halt nicht gefunden.', now: '„Schreib mir, wenn du da bist.“', score: 1, reasons: { time: 1, together: -1 }, fact: 'Ohne Handy wartete man im Zweifel 20 Minuten unter der Bahnhofsuhr.', flip: 'Damals war man pünktlicher und verlässlicher, weil Absagen nicht so einfach ging.' },
  { id: 'de-reisen', decade: '1990', topic: 'road', title: 'Urlaub buchen', then: 'Im Reisebüro mit dem Katalog, Geld vorher in Lire oder Peseten tauschen.', now: 'Online buchen, mit Euro oder Karte zahlen.', score: 3, reasons: { time: 2, money: 2, planet: -1 }, fact: 'Seit 2002 muss man in den meisten Ländern Europas kein Geld mehr wechseln.', flip: 'Die Beratung im Reisebüro war persönlich. Und weil Fliegen teurer war, flog man auch seltener.' },
  { id: 'de-fax', decade: '1990', topic: 'money', title: 'Im Büro', then: 'Briefe tippen, kopieren, faxen, Akten im Schrank.', now: 'E-Mail, PDF, alles digital.', score: 3, reasons: { time: 2, planet: 1, health: -1 }, fact: 'Für Bürokram wurden ganze Kellerräume voller Akten gebraucht. Heute passt das auf einen USB-Stick.', flip: 'Feierabend war Feierabend. Heute schauen viele auch abends noch ihre Dienst-Mails an.' },
  { id: 'de-zocken', decade: '1990', topic: 'media', title: 'Zusammen zocken', then: 'Zu zweit vor der Konsole, oder Freunde auf dem Sofa mit vier Controllern.', now: 'Online mit Freunden und Fremden, jeder bei sich zu Hause.', score: 0, reasons: { together: -1, time: 1 }, fact: 'Heute spielen Millionen Menschen gleichzeitig online zusammen.', flip: 'Man kann heute mit Freunden spielen, die weit weg wohnen, und findet immer Mitspieler.' },

  // --- 2000er ---------------------------------------------------------------
  { id: 'de-bargeld', decade: '2000', topic: 'money', title: 'Bezahlen', then: 'Bargeld im Portemonnaie, abends nachzählen, was übrig ist.', now: 'Karte oder Handy ans Lesegerät halten.', score: 2, reasons: { time: 1, money: -1 }, fact: 'Wer bar zahlt, gibt laut Studien oft weniger aus, weil man das Geld weggehen sieht.', flip: 'Mit Bargeld hatte man den Überblick, und es funktioniert auch, wenn das Netz ausfällt.' },
];

const EN: WayEntry[] = [
  // --- 1960s ----------------------------------------------------------------
  { id: 'en-wringer', decade: '1960', topic: 'home', title: 'Doing the laundry', then: 'A wringer washer in the basement, feeding every sheet through the rollers, then out to the clothesline.', now: 'Toss it in the machine, pick a cycle, move it to the dryer.', score: 5, reasons: { time: 2, health: 1, planet: -1 }, fact: 'Laundry day with a wringer took most of a day each week, and fingers got caught in the rollers.', flip: 'Sheets dried on the line in the sun cost nothing to dry and smelled great.' },
  { id: 'en-dishes', decade: '1960', topic: 'home', title: 'The dishes', then: 'One person washes, one dries, every night after dinner.', now: 'Load the dishwasher and walk away.', score: 3, reasons: { time: 2, planet: 1, together: -1 }, fact: 'A modern dishwasher usually uses less water for a full load than washing the same dishes by hand.', flip: 'Drying dishes side by side was where families talked through the day.' },
  { id: 'en-milkman', decade: '1960', topic: 'shop', title: 'Getting milk', then: 'The milkman left glass bottles on the porch and took the empties back.', now: 'Plastic jugs and cartons from the supermarket.', score: -2, reasons: { planet: -2, time: 1 }, fact: 'A glass milk bottle could be washed and refilled dozens of times.', flip: 'Today you can get milk any hour of the day, and in a lot more kinds.' },
  { id: 'en-mainstreet', decade: '1960', topic: 'shop', title: 'Shopping', then: 'The corner store and Main Street, where the owner knew your name.', now: 'The big-box store, or a delivery app.', score: 1, reasons: { time: 1, money: 2, together: -2 }, fact: 'Big stores made many things much cheaper, while many small-town Main Streets emptied out.', flip: 'Shopping meant running into neighbors and hearing the town news.' },

  // --- 1970s ----------------------------------------------------------------
  { id: 'en-seatbelt', decade: '1970', topic: 'road', title: 'Riding in the car', then: 'No seat belts, kids rolling around the back of the station wagon.', now: 'Seat belts, car seats and airbags for everyone.', score: 5, reasons: { health: 2 }, fact: 'In 1970 the US had about 4.7 traffic deaths per 100 million miles driven. Today it is about 1.3.', flip: 'Honestly, none. This one is simply better today.' },
  { id: 'en-smoking', decade: '1970', topic: 'health', title: 'Smoking', then: 'Smoking at the office, in restaurants, even on airplanes, with ashtrays in every armrest.', now: 'Smoke-free offices, restaurants and flights.', score: 5, reasons: { health: 2, money: 1 }, fact: 'Smoking on all domestic US flights was banned in 1990.', flip: 'The smoking area was sometimes where you got to know your coworkers.' },
  { id: 'en-longdistance', decade: '1970', topic: 'talk', title: 'Calling far away', then: 'Long distance was expensive, so you waited until after 11 PM or the weekend and kept it short.', now: 'Video calls across the world, free and as long as you like.', score: 4, reasons: { money: 2, together: 2 }, fact: 'A few minutes coast to coast could cost several dollars back then, a lot of money at the time.', flip: 'Because it cost money, people thought about what they really wanted to say.' },
  { id: 'en-letters', decade: '1970', topic: 'talk', title: 'Keeping in touch', then: 'Letters and postcards, then days of waiting for an answer.', now: 'A quick text, an answer in seconds.', score: 1, reasons: { time: 2, money: 1, together: -1 }, fact: 'Many people still keep shoeboxes of old letters. Old texts are rarely saved.', flip: 'A handwritten letter was personal, and you could read it again years later.' },
  { id: 'en-film', decade: '1970', topic: 'media', title: 'Taking pictures', then: 'A roll of 24 or 36, dropped at the drugstore, back in a week.', now: 'The phone camera, unlimited shots, shared in a second.', score: 2, reasons: { money: 2, time: 2, together: -1 }, fact: 'With film and developing, every picture cost real money, and half of them came back blurry.', flip: 'People took fewer, more careful pictures, and actually looked at their photo albums.' },
  { id: 'en-cooking', decade: '1970', topic: 'health', title: 'Dinner', then: 'Home cooked most nights, everyone at the table at six.', now: 'Often takeout, a frozen meal or eating on the go.', score: -2, reasons: { health: -2, money: -1, time: 2, together: -1 }, fact: 'Home-cooked meals usually have less sugar, salt and additives than takeout and ready meals.', flip: 'Nobody has to spend hours at the stove every day anymore, and that was almost always Mom.' },
  { id: 'en-walk', decade: '1970', topic: 'kids', title: 'Getting to school', then: 'Walking or biking, alone or with the neighborhood kids.', now: 'Often a ride to the door, in a long car line.', score: -3, reasons: { health: -1, planet: -2, together: -1 }, fact: 'In 1969 about half of US kids walked or biked to school. Today it is only around one in eight.', flip: 'Far more children were hit by cars back then. Streets are safer for kids today.' },
  { id: 'en-bulb', decade: '1970', topic: 'home', title: 'Light bulbs', then: 'A 60 or 100 watt bulb that burned out within a year.', now: 'An LED under 10 watts that lasts for years.', score: 4, reasons: { money: 2, planet: 2 }, fact: 'An LED uses about 75 to 90 percent less power than an incandescent bulb for the same light.', flip: 'Many people miss the warm glow, and good LEDs can now copy it.' },

  // --- 1980s ----------------------------------------------------------------
  { id: 'en-map', decade: '1980', topic: 'road', title: 'Finding the way', then: 'A road atlas in the glove box, the passenger reading the map, asking at the gas station.', now: 'GPS or a map app, with traffic warnings.', score: 4, reasons: { time: 2, money: 1, health: 1 }, fact: 'Your phone now predicts your arrival time to the minute, and routes you around the jam.', flip: 'If you drove with a map, you really knew your way around. Today many trust the phone blindly.' },
  { id: 'en-checks', decade: '1980', topic: 'money', title: 'Banking', then: 'Standing in line at the teller, writing checks, balancing the checkbook.', now: 'A banking app, deposits by photo, transfers in seconds.', score: 3, reasons: { time: 2, money: 1 }, fact: 'A check could take days to clear. Many transfers now arrive almost instantly.', flip: 'You knew your banker, and phishing texts did not exist.' },
  { id: 'en-repair', decade: '1980', topic: 'home', title: 'When something breaks', then: 'The TV went to the repair shop, socks got darned, you fixed your own bike.', now: 'Mostly throw it out and buy new.', score: -3, reasons: { planet: -2, money: -1, time: 1 }, fact: 'The world throws away tens of millions of tons of electronics every year, much of it repairable.', flip: 'New devices often use far less power, and repair cafés and right-to-repair laws are coming back.' },
  { id: 'en-streetlights', decade: '1980', topic: 'kids', title: 'Kids after school', then: 'Outside until the streetlights came on. Nobody knew exactly where you were.', now: 'More time indoors, with screens and scheduled activities.', score: -3, reasons: { health: -2, together: -1 }, fact: 'Most kids today get less than the recommended hour of activity a day.', flip: 'Parents can reach their kids anytime, and kids grow up at home with technology.' },
  { id: 'en-tv', decade: '1980', topic: 'media', title: 'Watching TV', then: 'Three networks and PBS, the TV Guide, and everyone watched the same show on Thursday night.', now: 'Streaming around the clock, everyone watches their own thing.', score: 0, reasons: { time: 1, money: -1, together: -2 }, fact: 'The last episode of M*A*S*H in 1983 drew over 100 million viewers. Hardly any show comes close today.', flip: 'You never miss anything now, and no more waiting for summer reruns.' },
  { id: 'en-music', decade: '1980', topic: 'media', title: 'Listening to music', then: 'Records and tapes from the store, songs taped off the radio.', now: 'Streaming with nearly every song in the world.', score: 2, reasons: { money: 2, time: 1, together: -1 }, fact: 'One album cost about as much as a month of streaming does today.', flip: 'You listened to whole albums, owned them for real, and the cover art was art.' },
  { id: 'en-tanning', decade: '1980', topic: 'health', title: 'Summer sun', then: 'Baby oil and a foil reflector, the darker the better.', now: 'Sunscreen with high SPF, shade, a hat.', score: 4, reasons: { health: 2 }, fact: 'Skin cancer is the most common cancer in the US. Regular sunscreen lowers the risk a lot.', flip: 'People were outside a lot, and that is good for you too, just with protection.' },
  { id: 'en-news', decade: '1980', topic: 'media', title: 'The news', then: 'The morning paper and the evening news at 6:30.', now: 'Push alerts and feeds all day long.', score: 0, reasons: { time: 1, health: -1 }, fact: 'Many people check their phone more than 100 times a day.', flip: 'You learn about important things right away, like a storm warning.' },

  // --- 1990s ----------------------------------------------------------------
  { id: 'en-encyclopedia', decade: '1990', topic: 'talk', title: 'Looking something up', then: 'The encyclopedia set on the shelf, or a trip to the library.', now: 'A search engine or online encyclopedia on your phone.', score: 4, reasons: { time: 2, money: 2 }, fact: 'A full encyclopedia set cost over a thousand dollars. Today knowledge is free for everyone.', flip: 'The encyclopedia was checked by experts. Online you have to figure out yourself what is true.' },
  { id: 'en-meetup', decade: '1990', topic: 'talk', title: 'Meeting up', then: '“Meet you at the mall fountain at three.” And then you waited.', now: '“Text me when you get there.”', score: 1, reasons: { time: 1, together: -1 }, fact: 'Without a cell phone, you might wait 20 minutes not knowing if your friend was coming.', flip: 'People were more on time and kept their word, because canceling was hard.' },
  { id: 'en-travel', decade: '1990', topic: 'road', title: 'Booking a trip', then: 'A travel agent, paper tickets, traveler’s checks.', now: 'Book online, pay by card anywhere.', score: 3, reasons: { time: 2, money: 2, planet: -1 }, fact: 'Traveler’s checks were how you carried money safely abroad. Today a card works almost everywhere.', flip: 'A good travel agent knew things no website does. And since flying was pricier, people flew less.' },
  { id: 'en-fax', decade: '1990', topic: 'money', title: 'At the office', then: 'Typing memos, copying, faxing, filing cabinets everywhere.', now: 'Email, PDFs, everything digital.', score: 3, reasons: { time: 2, planet: 1, health: -1 }, fact: 'Whole rooms of filing cabinets now fit on a thumb drive.', flip: 'When you left the office, work stayed there. Today many check work email at night.' },
  { id: 'en-couch', decade: '1990', topic: 'media', title: 'Playing games together', then: 'Four controllers, one TV, friends on the couch.', now: 'Online with friends and strangers, each at home.', score: 0, reasons: { together: -1, time: 1 }, fact: 'Today millions of people play online together at the same moment.', flip: 'You can play with friends who live far away, and there is always someone online.' },

  // --- 2000s ----------------------------------------------------------------
  { id: 'en-cash', decade: '2000', topic: 'money', title: 'Paying', then: 'Cash in your wallet, counting what is left at night.', now: 'Tap a card or your phone.', score: 2, reasons: { time: 1, money: -1 }, fact: 'Studies suggest people spend less with cash, because they see the money leave.', flip: 'Cash kept you on budget, and it works even when the network is down.' },
];

/** The cards in the current language. */
export const WAYS: WayEntry[] = isGerman ? DE : EN;

export type WayFilter = 'all' | 'better' | 'worse' | 'even';

/** better: today clearly makes more sense (+2 and up); worse: back then was better (-2 and below); even: in between. */
export function matchesFilter(e: WayEntry, f: WayFilter): boolean {
  if (f === 'better') return e.score >= 2;
  if (f === 'worse') return e.score <= -2;
  if (f === 'even') return e.score > -2 && e.score < 2;
  return true;
}

/** Cards of the journey's own decade first, then the rest by decade. */
export function waysInOrder(focusDecade: string): WayEntry[] {
  const own = WAYS.filter((e) => e.decade === focusDecade);
  const rest = WAYS.filter((e) => e.decade !== focusDecade).sort((a, b) => a.decade.localeCompare(b.decade));
  return [...own, ...rest];
}

// Your guesses on the Sinnvoll-Meter, kept per card. Like every retromind.*
// key they travel with the one-app sync between devices.
const KEY = 'retromind.ways.guesses';
/** A number is a guess; null means revealed without guessing. */
export type Guesses = Record<string, number | null>;

export function loadGuesses(): Guesses {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

export function saveGuesses(g: Guesses): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(g));
  } catch {
    /* private mode: guesses just aren't kept */
  }
}
