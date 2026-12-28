import { portrait, type Portrait } from './heroes';
import { tr } from './i18n';
import { viaProxy } from './privacy';

// Old newspapers on the walls (Marco, 2026-12-28: "Kannst du nicht irgendwelche
// Bilder von Zeitungen von früher oder so verwenden?"). The front pages of real
// papers of those years are still protected, so the paper is our own, the
// "RetroMind Kurier"; the events, dates and numbers are real, and so are the
// press photos: freely licensed ones from Wikimedia Commons, fetched through our
// server, with author and license under the large page (components/Newspaper.tsx).

export type PaperId = 'sputnik' | 'mond' | 'kaefer' | 'wm74' | 'columbia' | 'mauer' | 'sofi' | 'wm06' | 'wm14' | 'webb' | 'pong' | 'gameboy' | 'playstation';

export interface Paper {
  year: number;
  date: string;
  /** What one reads from afar, on the wall. */
  short: string;
  headline: string;
  sub: string;
  text: string[];
  caption: string;
  /** Files on Wikimedia Commons, the first one that can be had counts. */
  photos: string[];
  /** Where the file names its makers at too great length. */
  credit?: string;
  /** Where to look when the photo is cropped (object-position). */
  focus?: string;
  /** Shown if no photo can be had, else the year: public/stube/bild/<drawing>-bg.webp. */
  drawing?: string;
}

export const PAPERS: Record<PaperId, Paper> = {
  sputnik: {
    year: 1957,
    date: tr('Saturday, October 5, 1957', 'Samstag, 5. Oktober 1957'),
    short: tr('SPUTNIK BEEPS!', 'SPUTNIK PIEPT!'),
    headline: tr('IT BEEPS FROM SPACE!', 'ES PIEPT AUS DEM ALL!'),
    sub: tr('Sputnik is the first satellite to circle the Earth', 'Sputnik umkreist als erster Satellit die Erde'),
    text: [
      tr('Since yesterday the Earth has had a second moon: the Soviet Union has launched Sputnik, a ball of metal 58 centimeters across that weighs just under 84 kilograms.', 'Seit gestern hat die Erde einen zweiten Mond: Die Sowjetunion hat Sputnik gestartet, eine Metallkugel mit 58 Zentimetern Durchmesser und knapp 84 Kilogramm Gewicht.'),
      tr('It goes round the globe once in about 96 minutes and sends a beep that radio amateurs all over the world can hear.', 'In rund 96 Minuten fliegt er einmal um den Globus und sendet dabei ein Piepsen, das Funkamateure in aller Welt hören.'),
      tr('With it the race to space has begun.', 'Damit hat der Wettlauf ins All begonnen.'),
    ],
    caption: tr('A replica of Sputnik 1', 'Ein Nachbau von Sputnik 1'),
    photos: ['Sputnik asm.jpg'],
  },
  mond: {
    year: 1969,
    date: tr('Monday, July 21, 1969', 'Montag, 21. Juli 1969'),
    short: tr('ON THE MOON!', 'AUF DEM MOND!'),
    headline: tr('MAN ON THE MOON!', 'DER MENSCH AUF DEM MOND!'),
    sub: tr('Half the world stays up all night in front of the TV', 'Die halbe Welt sitzt nachts vor dem Fernseher'),
    text: [
      tr('At 3:56 a.m. German time Neil Armstrong steps from the ladder of the lunar module into the dust of the moon. Buzz Aldrin follows him a little later.', 'Um 3.56 Uhr deutscher Zeit steigt Neil Armstrong von der Leiter der Mondfähre in den Staub des Mondes. Wenig später folgt ihm Buzz Aldrin.'),
      tr('Michael Collins circles above them in the command module, all alone.', 'Michael Collins kreist währenddessen ganz allein in der Kommandokapsel über ihnen.'),
      tr('Hundreds of millions of people watch live. The two collect more than 21 kilograms of moon rock.', 'Hunderte Millionen Menschen sehen live zu. Über 21 Kilogramm Mondgestein nehmen die beiden mit.'),
    ],
    caption: tr('Buzz Aldrin on the moon, photographed by Neil Armstrong', 'Buzz Aldrin auf dem Mond, fotografiert von Neil Armstrong'),
    photos: ['Aldrin Apollo 11 original.jpg'],
    focus: '50% 30%',
    drawing: 'apollo',
  },
  kaefer: {
    year: 1972,
    date: tr('Friday, February 18, 1972', 'Freitag, 18. Februar 1972'),
    short: tr('BEETLE RECORD!', 'KÄFER-REKORD!'),
    headline: tr('THE BEETLE IS WORLD CHAMPION!', 'DER KÄFER IST WELTMEISTER!'),
    sub: tr('15,007,034 built: no car has been made more often', '15 007 034 Stück: Kein Auto wurde öfter gebaut'),
    text: [
      tr('It runs and runs and runs: yesterday car number 15,007,034 rolled off the line. That takes the record from Ford’s Model T, the “Tin Lizzie”.', 'Er läuft und läuft und läuft: Gestern rollte Wagen Nummer 15 007 034 vom Band. Damit ist der Rekord von Fords „Tin Lizzie“, dem Modell T, gebrochen.'),
      tr('Whole families go on vacation in it, with the suitcases on the roof and the kids behind the back seat.', 'Ganze Familien fahren mit ihm in den Urlaub, die Koffer auf dem Dach und die Kinder hinter der Rückbank.'),
    ],
    caption: tr('Beetle on the test track in Wolfsburg, 1973', 'Käfer auf der Teststrecke in Wolfsburg, 1973'),
    photos: ['Bundesarchiv B 145 Bild-F038805-0013, Wolfsburg, VW Autowerk, Teststrecke, Käfer.jpg', 'Bundesarchiv B 145 Bild-F038788-0014, Wolfsburg, VW Autowerk, Käfer.jpg'],
  },
  wm74: {
    year: 1974,
    date: tr('Monday, July 8, 1974', 'Montag, 8. Juli 1974'),
    short: tr('CHAMPIONS!', 'WELTMEISTER!'),
    headline: tr('WORLD CHAMPIONS!', 'WELTMEISTER!'),
    sub: tr('2–1 against the Netherlands: Müller scores the winner', '2:1 gegen Holland: Müller macht das Siegtor'),
    text: [
      tr('What a final in Munich! After barely two minutes the Dutch lead by a penalty, and no German has touched the ball yet.', 'Was für ein Finale in München! Nach nicht einmal zwei Minuten führt Holland durch einen Elfmeter, da hat noch kein Deutscher den Ball berührt.'),
      tr('Paul Breitner equalizes from the spot, and just before half-time Gerd Müller turns and shoots: 2–1.', 'Paul Breitner gleicht vom Punkt aus, und kurz vor der Pause dreht sich Gerd Müller und schießt: 2:1.'),
      tr('Then Sepp Maier holds everything. Captain Franz Beckenbauer lifts the new trophy.', 'Danach hält Sepp Maier alles. Kapitän Franz Beckenbauer reckt den neuen Pokal in die Höhe.'),
    ],
    caption: tr('The World Cup final in Munich', 'Das WM-Finale in München'),
    photos: ['Bundesarchiv Bild 183-N0716-0311, Fußball-WM, BRD - Niederlande 2-1.jpg'],
  },
  columbia: {
    year: 1981,
    date: tr('Monday, April 13, 1981', 'Montag, 13. April 1981'),
    short: tr('LIFTOFF!', 'ABGEHOBEN!'),
    headline: tr('LIFTOFF FOR COLUMBIA!', 'COLUMBIA HEBT AB!'),
    sub: tr('The first space shuttle flies into orbit', 'Das erste Space Shuttle fliegt in den Weltraum'),
    text: [
      tr('It takes off like a rocket and is to land like a plane: yesterday Columbia lifted off in Florida, exactly 20 years after Yuri Gagarin’s first flight.', 'Er startet wie eine Rakete und soll landen wie ein Flugzeug: Gestern hob die Raumfähre Columbia in Florida ab, genau 20 Jahre nach dem ersten Flug von Juri Gagarin.'),
      tr('On board are John Young and Robert Crippen. For the first time a spacecraft is meant to fly again and again.', 'An Bord sind John Young und Robert Crippen. Zum ersten Mal soll ein Raumschiff immer wieder fliegen können.'),
    ],
    caption: tr('Columbia’s first launch on April 12, 1981', 'Der erste Start der Columbia am 12. April 1981'),
    photos: ['Space Shuttle Columbia launching.jpg'],
    focus: '50% 45%',
  },
  mauer: {
    year: 1989,
    date: tr('Friday, November 10, 1989', 'Freitag, 10. November 1989'),
    short: tr('WALL IS OPEN!', 'MAUER OFFEN!'),
    headline: tr('THE WALL IS OPEN!', 'DIE MAUER IST OFFEN!'),
    sub: tr('Berlin lies in each other’s arms', 'Berlin liegt sich in den Armen'),
    text: [
      tr('A slip of paper and the words “immediately, without delay”: in the evening Günter Schabowski announces the new travel rules, and thousands walk to the crossings.', 'Ein Zettel und die Worte „sofort, unverzüglich“: Am Abend verkündet Günter Schabowski die neue Reiseregelung, und Tausende laufen zu den Grenzübergängen.'),
      tr('Shortly before midnight the barrier at Bornholmer Straße goes up. Strangers hug, sparkling wine flows, Trabis honk their way down the Ku’damm.', 'Kurz vor Mitternacht geht an der Bornholmer Straße der Schlagbaum hoch. Fremde umarmen sich, Sekt fließt, Trabis hupen sich über den Ku’damm.'),
      tr('After 28 years the Wall has lost its terror.', 'Nach 28 Jahren hat die Mauer ihren Schrecken verloren.'),
    ],
    caption: tr('Checkpoint Charlie on the night the Wall fell', 'Checkpoint Charlie in der Nacht des Mauerfalls'),
    photos: ['Bundesarchiv Bild 183-1989-1110-018, Berlin, Checkpoint Charlie, Nacht des Mauerfalls.jpg'],
    drawing: 'tor',
  },
  sofi: {
    year: 1999,
    date: tr('Thursday, August 12, 1999', 'Donnerstag, 12. August 1999'),
    short: tr('NIGHT AT NOON!', 'MITTAGS NACHT!'),
    headline: tr('NIGHT AT NOON!', 'MITTAGS WURDE ES NACHT!'),
    sub: tr('Millions gaze at the sky through cardboard glasses', 'Millionen starren mit Pappbrille in den Himmel'),
    text: [
      tr('Birds fall silent, street lights come on, it gets cold: around half past twelve the moon slid in front of the sun right across southern Germany.', 'Vögel verstummen, Laternen gehen an, es wird kühl: Gegen halb eins schob sich der Mond quer über Süddeutschland vor die Sonne.'),
      tr('In many places clouds spoiled the view. Where they parted, people cheered and cried.', 'Vielerorts verdarben Wolken die Sicht. Wo sie aufrissen, wurde gejubelt und geweint.'),
      tr('Those who missed it need patience: Germany’s next total eclipse is due on September 3, 2081.', 'Wer es verpasst hat, braucht Geduld: Die nächste totale Sonnenfinsternis in Deutschland kommt am 3. September 2081.'),
    ],
    caption: tr('The eclipse of August 11, 1999, seen from France', 'Die Finsternis vom 11. August 1999, gesehen in Frankreich'),
    photos: ['Solar eclipse 1999 4.jpg'],
    drawing: 'sofi',
  },
  wm06: {
    year: 2006,
    date: tr('Saturday, June 10, 2006', 'Samstag, 10. Juni 2006'),
    short: tr('WHAT A START!', 'TRAUMSTART!'),
    headline: tr('WHAT A START!', 'WAS FÜR EIN AUFTAKT!'),
    sub: tr('4–2 against Costa Rica: the summer fairy tale begins', '4:2 gegen Costa Rica: Das Sommermärchen beginnt'),
    text: [
      tr('Six minutes in, Philipp Lahm curls the ball into the top corner, and a whole country jumps up from its camping chairs.', 'Sechs Minuten sind gespielt, da zirkelt Philipp Lahm den Ball in den Winkel, und ein ganzes Land springt aus den Campingstühlen.'),
      tr('Klose scores twice, Frings hits it from far out. Flags on every car, big screens in every town, and the sun is shining.', 'Klose trifft doppelt, Frings haut ihn aus der Ferne rein. Fahnen an jedem Auto, Leinwände in jeder Stadt, und die Sonne scheint.'),
    ],
    caption: tr('World Cup fever in Dortmund, June 10, 2006', 'WM-Fieber in Dortmund am 10. Juni 2006'),
    photos: ['2006-06-10 Dortmund Fussball-WM Stadion am Bahnhof.jpg'],
    drawing: 'sommer06',
  },
  wm14: {
    year: 2014,
    date: tr('Monday, July 14, 2014', 'Montag, 14. Juli 2014'),
    short: tr('FOURTH STAR!', 'VIERTER STERN!'),
    headline: tr('THE FOURTH STAR!', 'DER VIERTE STERN!'),
    sub: tr('1–0 against Argentina: Götze turns Rio black, red and gold', '1:0 gegen Argentinien: Götze macht Rio schwarz-rot-gold'),
    text: [
      tr('Minute 113 at the Maracanã: Schürrle crosses, Götze takes it on his chest and volleys it in. World champions!', '113. Minute im Maracanã: Schürrle flankt, Götze nimmt den Ball mit der Brust und trifft im Fallen. Weltmeister!'),
      tr('Only days before, the team had beaten Brazil 7–1. It is the fourth title after 1954, 1974 and 1990.', 'Erst Tage zuvor hatte die Elf Brasilien mit 7:1 besiegt. Es ist der vierte Titel nach 1954, 1974 und 1990.'),
    ],
    caption: tr('After the final in Rio de Janeiro', 'Nach dem Finale in Rio de Janeiro'),
    photos: ['Agencia-brasil-novas-jogo20140714 0012.jpg'],
  },
  webb: {
    year: 2022,
    date: tr('Wednesday, July 13, 2022', 'Mittwoch, 13. Juli 2022'),
    short: tr('DEEP IN SPACE!', 'BLICK INS ALL!'),
    headline: tr('DEEPER INTO SPACE THAN EVER!', 'SO TIEF WIE NIE INS ALL!'),
    sub: tr('The Webb telescope shows its first pictures', 'Das Webb-Teleskop zeigt seine ersten Bilder'),
    text: [
      tr('They look like mountains in the moonlight, but they are clouds of gas and dust in which stars are being born, about 7,600 light-years away.', 'Es sieht aus wie ein Gebirge im Mondlicht, doch es sind Wolken aus Gas und Staub, in denen Sterne geboren werden, rund 7600 Lichtjahre entfernt.'),
      tr('The James Webb Space Telescope looks right through the dust with infrared eyes. It sits about 1.5 million kilometers from the Earth.', 'Das James-Webb-Teleskop schaut mit Infrarotaugen einfach durch den Staub hindurch. Es steht rund 1,5 Millionen Kilometer von der Erde entfernt.'),
    ],
    caption: tr('The “Cosmic Cliffs” in the Carina Nebula', 'Die „kosmischen Klippen“ im Carinanebel'),
    credit: 'NASA, ESA, CSA, STScI',
    photos: ['NASA’s Webb Reveals Cosmic Cliffs, Glittering Landscape of Star Birth.jpg', 'Cosmic Cliffs in the Carina Nebula - left.png'],
  },
  pong: {
    year: 1975,
    date: tr('Christmas 1975', 'Weihnachten 1975'),
    short: tr('PONG IS HERE!', 'PONG IST DA!'),
    headline: tr('THE TV PLAYS ALONG!', 'DER FERNSEHER SPIELT MIT!'),
    sub: tr('Pong moves from the arcade into the living room', 'Pong zieht aus der Kneipe ins Wohnzimmer'),
    text: [
      tr('Two bars, one square ball, and nobody wants to go to bed: in the USA Atari’s Pong is the hit under the Christmas tree.', 'Zwei Balken, ein eckiger Ball, und keiner will ins Bett: In den USA ist Ataris Pong der Renner unter dem Weihnachtsbaum.'),
      tr('Since 1972 the game has been swallowing coins in bars. Now a small box is plugged into the TV, and off you go.', 'Seit 1972 schluckt das Spiel in Kneipen Münzen. Jetzt steckt man einen kleinen Kasten an den Fernseher, und los geht es.'),
    ],
    caption: tr('The Pong console for the home, 1975', 'Die Pong-Konsole für zu Hause, 1975'),
    photos: ['TeleGames-Atari-Pong.jpg'],
  },
  gameboy: {
    year: 1990,
    date: tr('Friday, September 28, 1990', 'Freitag, 28. September 1990'),
    short: tr('HELLO GAME BOY!', 'HALLO GAME BOY!'),
    headline: tr('THE GAME BOY IS HERE!', 'DER GAME BOY IST DA!'),
    sub: tr('Four batteries, one Tetris, and recess is never boring again', 'Vier Batterien, ein Tetris, und nie wieder Langeweile in der Pause'),
    text: [
      tr('Gray, chunky and with a green screen: Nintendo’s handheld is now in German stores too. Japan has had it since April 1989.', 'Grau, klobig und mit grünem Bildschirm: Nintendos Spielgerät für die Hosentasche gibt es jetzt auch bei uns. In Japan ist es schon seit April 1989 zu haben.'),
      tr('Tetris comes in the box. With the link cable you play against your best friend, until one of you runs out of batteries.', 'Tetris liegt gleich bei. Mit dem Link-Kabel spielt man gegen den besten Freund, bis bei einem die Batterien leer sind.'),
    ],
    caption: tr('The Game Boy from Nintendo', 'Der Game Boy von Nintendo'),
    photos: ['Game-Boy-FL.jpg', 'Game-Boy-Original.jpg'],
    focus: '50% 28%',
    drawing: 'arcade',
  },
  playstation: {
    year: 1995,
    date: tr('Friday, September 29, 1995', 'Freitag, 29. September 1995'),
    short: tr('PLAYSTATION!', 'PLAYSTATION!'),
    headline: tr('GAME ON FOR THE PLAYSTATION!', 'DIE PLAYSTATION LEGT LOS!'),
    sub: tr('Sony takes on Nintendo and Sega', 'Sony fordert Nintendo und Sega heraus'),
    text: [
      tr('From today Sony’s gray box is on sale in Europe. The games come on CD and look like nothing the living room has seen before.', 'Ab heute steht Sonys graue Kiste in Europa in den Läden. Die Spiele kommen auf CD und sehen aus wie nichts, was das Wohnzimmer bisher kannte.'),
      tr('Racing in 3D, fighting in 3D, and a new startup sound that nobody will ever forget.', 'Rennen in 3D, Kämpfe in 3D und dazu ein Startgeräusch, das keiner je vergisst.'),
    ],
    caption: tr('The PlayStation with controller and memory card', 'Die PlayStation mit Controller und Speicherkarte'),
    photos: ['PSX-Console-wController.jpg'],
    drawing: 'arcade',
  },
};

const found = new Map<PaperId, Promise<Portrait | null>>();
/** The photo of a page; asked for once per visit, a failure may be tried again. */
export function paperPhoto(id: PaperId): Promise<Portrait | null> {
  let p = found.get(id);
  if (!p) {
    p = (async () => {
      for (const file of PAPERS[id].photos) {
        const got = await portrait(file, 640).catch(() => null);
        if (got) return got;
      }
      found.delete(id);
      return null;
    })();
    found.set(id, p);
  }
  return p;
}

/** Loads the photo ahead, so it is in the frame on arrival. */
export const wantPaper = (id: PaperId) =>
  void paperPhoto(id).then((p) => {
    if (p) new Image().src = viaProxy(p.src);
  });
