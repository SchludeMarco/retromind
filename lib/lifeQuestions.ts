import { isGerman, tr } from './i18n';
import { hitOf } from './yearFacts';

// "Wie war's damals?" (Marco, 2026-12-02: "eher so ein Frage-Antwort-Spiel …
// so kann man sich seine Vergangenheit zusammen basteln"). The app asks about
// things from your life, you pick an answer from a catalog that fits your
// year of birth or write your own, and every answer becomes a building block
// on your life line (components/LifeQuestions.tsx), in the year it happened.
//
// Each question knows roughly how old you were (`age`), so the year can be
// guessed from the birthday and moved by the person. The catalog answers carry
// the years they were around; the card shows the ones near that year, and
// some only in one language (a Trabant for German readers, a Ford Pinto for
// American ones). Answers are stored as memory-book pages with the id
// "lq-<question id>" and their year (CapturedMemory.year), so they sync with
// the rest of the journey and show up in the book.

export type Chapter = 'child' | 'teen' | 'young' | 'later';

/** [label, first year, last year, only in this language]; a label pair is [English, German]. */
export type CatalogItem = [label: string | [en: string, de: string], from: number, to: number, only?: 'en' | 'de'];

export interface LifeQuestion {
  id: string;
  /** About how old you were. */
  age: number;
  /** Things that didn't exist before then (the first mobile phone of someone born in 1950 came late). */
  notBefore?: number;
  q: [en: string, de: string];
  /** The block's name on the life line. */
  short: [en: string, de: string];
  /** Answers from the catalog; 'hits' = the No. 1 hits of the years around. */
  answers: CatalogItem[] | 'hits';
  /** Several answers fit (collections, sweets, posters …): the cards can all be
   *  ticked, the answer is the list (Marco, 2026-12-06: "mehrere Antworten
   *  auswählen"). Questions about a first or a single thing stay one pick. */
  multi?: boolean;
}

const NOW = new Date().getFullYear();
const ALWAYS: [number, number] = [1900, 2100];
const any = (label: CatalogItem[0], only?: 'en' | 'de'): CatalogItem => [label, ALWAYS[0], ALWAYS[1], only];

// In the order they're asked: the chapters take turns, so the life line grows
// everywhere at once instead of the childhood first.
export const LIFE_QUESTIONS: LifeQuestion[] = [
  {
    id: 'toy', multi: true, age: 7,
    q: ['What was your favorite toy?', 'Was war dein Lieblingsspielzeug?'],
    short: ['Favorite toy', 'Lieblingsspielzeug'],
    answers: [
      any(['Teddy bear', 'Teddybär']), any(['Doll', 'Puppe']),
      [['Matchbox cars', 'Matchbox-Autos'], 1953, 2100], ['Lego', 1958, 2100], ['Barbie', 1959, 2100],
      [['Hula hoop', 'Hula-Hoop-Reifen'], 1958, 1972], [['Carrera racetrack', 'Carrera-Bahn'], 1963, 2000, 'de'],
      ['Easy-Bake Oven', 1963, 1995, 'en'], ['Hot Wheels', 1968, 2100, 'en'], ['Big Wheel', 1969, 1990, 'en'],
      ['Playmobil', 1974, 2100], [['Rubik’s Cube', 'Zauberwürfel'], 1980, 1990], [['Star Wars figures', 'Star-Wars-Figuren'], 1978, 1990],
      [['He-Man figures', 'He-Man-Figuren'], 1982, 1990], ['Cabbage Patch Kids', 1983, 1990, 'en'], ['Transformers', 1984, 1995],
      [['My Little Pony', 'My Little Pony'], 1983, 1995], ['Game Boy', 1989, 2003], ['Polly Pocket', 1989, 2000],
      ['Tamagotchi', 1996, 2001], ['Furby', 1998, 2002], [['Pokémon cards', 'Pokémon-Karten'], 1999, 2012],
      ['Nintendo DS', 2004, 2013], ['Bratz', 2001, 2010], ['Fidget Spinner', 2017, 2019], [['Tablet', 'Tablet'], 2011, 2100],
    ],
  },
  {
    id: 'firstRecord', age: 13,
    q: ['What was the first record, tape or CD you bought yourself?', 'Was war die erste Platte, Kassette oder CD, die du dir selbst gekauft hast?'],
    short: ['First record', 'Erste Platte'],
    answers: 'hits',
  },
  {
    id: 'firstCar', age: 18,
    q: ['What was your first car?', 'Was war dein erstes Auto?'],
    short: ['First car', 'Erstes Auto'],
    answers: [
      [['VW Beetle', 'VW Käfer'], 1950, 1985], [['Citroën 2CV', 'Ente (2CV)'], 1950, 1990], ['Fiat 500', 1957, 1977],
      ['Trabant', 1958, 1991, 'de'], ['Renault 4', 1961, 1992, 'de'], ['Opel Kadett', 1962, 1991, 'de'],
      ['Ford Escort', 1968, 2000], ['Ford Capri', 1969, 1986, 'de'], ['Opel Manta', 1970, 1988, 'de'], ['Audi 80', 1972, 1995, 'de'],
      ['VW Golf', 1974, 2100], ['VW Polo', 1975, 2100, 'de'], ['Ford Fiesta', 1976, 2100], ['Fiat Panda', 1980, 2003, 'de'],
      ['Opel Corsa', 1982, 2100, 'de'], ['Smart', 1998, 2100, 'de'], [['Mercedes /8', 'Mercedes Strich-Acht'], 1968, 1985, 'de'],
      ['Chevy Bel Air', 1950, 1975, 'en'], ['Chevy Nova', 1962, 1985, 'en'], ['Ford Mustang', 1964, 2100, 'en'],
      ['Pontiac Firebird', 1967, 2002, 'en'], ['Toyota Corolla', 1968, 2100, 'en'], ['AMC Gremlin', 1970, 1980, 'en'],
      ['Ford Pinto', 1971, 1985, 'en'], ['Honda Civic', 1973, 2100, 'en'], ['Ford Taurus', 1986, 2010, 'en'],
      ['Jeep Wrangler', 1987, 2100, 'en'], ['Dodge Neon', 1994, 2006, 'en'],
      [['The family station wagon', 'Den alten Kombi der Eltern'], 1955, 2000],
      any(['A moped or motorbike', 'Ein Mofa oder Motorrad']), any(['Never had one', 'Hatte keins']),
    ],
  },
  {
    id: 'tv', multi: true, age: 7,
    q: ['Which children’s show did you love to watch?', 'Welche Kindersendung hast du am liebsten geschaut?'],
    short: ['Favorite show', 'Lieblingssendung'],
    answers: [
      ['Sandmännchen', 1959, 2100, 'de'], ['Augsburger Puppenkiste', 1953, 1995, 'de'], ['Die Sendung mit der Maus', 1971, 2100, 'de'],
      ['Sesamstraße', 1973, 2100, 'de'], ['Wickie und die starken Männer', 1974, 1988, 'de'], ['Biene Maja', 1976, 1988, 'de'],
      ['Heidi', 1977, 1988, 'de'], ['Rappelkiste', 1973, 1984, 'de'], ['Löwenzahn', 1981, 2020, 'de'], ['Meister Eder und sein Pumuckl', 1982, 1995, 'de'],
      ['Die Schlümpfe', 1983, 1998, 'de'], ['Siebenstein', 1988, 2015, 'de'], ['Teletubbies', 1999, 2006, 'de'], ['Peppa Wutz', 2005, 2100, 'de'],
      ['Howdy Doody', 1947, 1962, 'en'], ['Captain Kangaroo', 1955, 1984, 'en'], ['Mister Rogers’ Neighborhood', 1968, 2001, 'en'],
      ['Sesame Street', 1969, 2100, 'en'], ['Scooby-Doo', 1969, 1992, 'en'], ['Schoolhouse Rock!', 1973, 1986, 'en'], ['The Smurfs', 1981, 1992, 'en'],
      ['He-Man', 1983, 1990, 'en'], ['Teenage Mutant Ninja Turtles', 1987, 1997, 'en'], ['Rugrats', 1991, 2004, 'en'], ['Barney', 1992, 2005, 'en'],
      ['Blue’s Clues', 1996, 2007, 'en'], ['Dora the Explorer', 2000, 2014, 'en'], ['Bluey', 2018, 2100, 'en'],
      ['Tom & Jerry', 1960, 2000], ['SpongeBob', 1999, 2100], ['Pokémon', 1998, 2010], ['Paw Patrol', 2013, 2100],
    ],
  },
  {
    id: 'phone', age: 15,
    q: ['How did you call your friends as a teenager?', 'Wie hast du als Jugendliche:r mit Freunden telefoniert?'],
    short: ['On the phone', 'Telefonieren'],
    answers: [
      [['Phone in the hallway, long cord', 'Telefon im Flur mit langer Schnur'], 1950, 1995], [['From the phone booth', 'Aus der Telefonzelle'], 1950, 2005],
      [['Party line', 'Gemeinschaftsanschluss'], 1950, 1975], [['Cordless phone', 'Schnurlostelefon'], 1986, 2008], [['Pager', 'Pager'], 1990, 2000],
      [['Flip phone', 'Klapphandy'], 1996, 2009], ['Nokia 3310', 2000, 2007], ['SMS', 1996, 2012], ['ICQ', 1997, 2006], ['MSN Messenger', 1999, 2010, 'en'],
      ['BlackBerry', 2003, 2012], [['Smartphone', 'Smartphone'], 2008, 2100], ['WhatsApp', 2010, 2100], ['Snapchat', 2012, 2100], ['FaceTime', 2011, 2100],
      any(['We just rang the doorbell', 'Wir haben einfach geklingelt']),
    ],
  },
  {
    id: 'poster', multi: true, age: 14,
    q: ['Which poster hung on your wall?', 'Welches Poster hing bei dir an der Wand?'],
    short: ['Poster', 'Poster'],
    answers: [
      ['Elvis', 1955, 1965], [['Bravo pin-up', 'Bravo-Starschnitt'], 1959, 1998, 'de'], ['The Beatles', 1963, 1972], ['Winnetou', 1962, 1972, 'de'],
      ['The Rolling Stones', 1964, 1982], ['Jimi Hendrix', 1967, 1975], ['David Bowie', 1972, 1985], ['ABBA', 1974, 1983],
      ['Farrah Fawcett', 1976, 1981, 'en'], ['Star Wars', 1977, 1990], [['Lamborghini Countach', 'Lamborghini Countach'], 1975, 1995], ['Nena', 1983, 1987, 'de'],
      ['Michael Jackson', 1982, 1995], ['Madonna', 1984, 1993], ['Duran Duran', 1983, 1988], ['Bon Jovi', 1986, 1993], ['Modern Talking', 1985, 1988, 'de'],
      ['New Kids on the Block', 1988, 1992], ['Take That', 1991, 1997], ['Nirvana', 1991, 1996], ['Backstreet Boys', 1995, 2002], ['Spice Girls', 1996, 2000],
      ['Leonardo DiCaprio', 1997, 2001], ['Britney Spears', 1999, 2005], ['Linkin Park', 2000, 2008], ['Tokio Hotel', 2005, 2010, 'de'],
      ['Justin Bieber', 2010, 2016], ['One Direction', 2011, 2016], ['BTS', 2017, 2100], ['Billie Eilish', 2019, 2100], ['Taylor Swift', 2008, 2100],
      any(['A horse', 'Ein Pferd']), any(['My football club', 'Mein Fußballverein']),
    ],
  },
  {
    id: 'firstJob', age: 16,
    q: ['What was your first job?', 'Was war dein erster Job?'],
    short: ['First job', 'Erster Job'],
    answers: [
      any(['Paper route', 'Zeitungen austragen']), any(['Babysitting', 'Babysitten']), any(['Waiting tables', 'Kellnern']),
      any(['Stocking shelves', 'Regale einräumen']), any(['Summer job in a factory', 'Ferienjob in der Fabrik']), any(['Tutoring', 'Nachhilfe geben']),
      any(['Mowing lawns', 'Rasen mähen']), any(['On the farm or in the harvest', 'Auf dem Bauernhof oder bei der Ernte']),
      [['Fast food', 'Bei McDonald’s'], 1971, 2100], [['Video store', 'In der Videothek'], 1980, 2008], ['Lifeguard', 1950, 2100, 'en'],
      [['Delivering pizza', 'Pizza ausfahren'], 1985, 2100], [['Apprenticeship', 'Lehre / Ausbildung'], 1950, 2100, 'de'],
    ],
  },
  {
    id: 'sweets', multi: true, age: 8,
    q: ['Which sweets did you buy with your pocket money?', 'Welche Süßigkeiten hast du dir vom Taschengeld gekauft?'],
    short: ['Sweets', 'Süßigkeiten'],
    answers: [
      [['Candy cigarettes', 'Kaugummi-Zigaretten'], 1950, 1995], [['Sherbet powder', 'Brausepulver'], 1950, 1995, 'de'], ['Ahoj-Brause', 1950, 2100, 'de'],
      ['Esspapier', 1960, 1998, 'de'], [['Liquorice wheels', 'Lakritzschnecken'], 1950, 2100], [['Mixed bag', 'Gemischte Tüte'], 1965, 2001, 'de'],
      ['Wundertüte', 1950, 1990, 'de'], ['Raider', 1970, 1991, 'de'], ['Hubba Bubba', 1979, 2100], ['Prickel Pit', 1980, 2002, 'de'],
      ['Center Shock', 1985, 2005, 'de'], ['Nimm2', 1962, 2100, 'de'], ['Haribo', 1950, 2100, 'de'],
      ['Bazooka gum', 1950, 1995, 'en'], ['Pixy Stix', 1952, 2100, 'en'], ['Pop Rocks', 1975, 2100, 'en'], ['Ring Pop', 1979, 2100, 'en'],
      ['Nerds', 1983, 2100, 'en'], ['Sour Patch Kids', 1985, 2100, 'en'], ['Push Pop', 1986, 2005, 'en'], ['Warheads', 1990, 2010, 'en'], ['Gushers', 1991, 2010, 'en'],
    ],
  },
  {
    id: 'musicPlayer', multi: true, age: 14,
    q: ['What did you play your music on?', 'Womit hast du Musik gehört?'],
    short: ['Music player', 'Musik hören'],
    answers: [
      [['Record player', 'Plattenspieler'], 1950, 1992], [['Transistor radio', 'Kofferradio'], 1955, 1978], [['Jukebox', 'Musikbox'], 1950, 1975],
      [['Cassette recorder', 'Kassettenrekorder'], 1968, 1996], [['8-track', '8-Spur'], 1965, 1982, 'en'], ['Walkman', 1979, 1998],
      [['Boombox', 'Ghettoblaster'], 1980, 1993], [['Radio with a mixtape', 'Radio und Mixtape'], 1972, 1998], ['Discman', 1985, 2002],
      ['MiniDisc', 1993, 2003], [['MP3 player', 'MP3-Player'], 1999, 2009], ['iPod', 2001, 2012], [['My phone', 'Handy'], 2005, 2100], ['Spotify', 2010, 2100],
    ],
  },
  {
    id: 'film', multi: true, age: 14,
    q: ['Which film at the cinema did you never forget?', 'Welchen Film hast du im Kino gesehen und nie vergessen?'],
    short: ['Cinema', 'Kino'],
    answers: [
      ['Ben Hur', 1959, 1963], [['Dr. No', 'James Bond jagt Dr. No'], 1962, 1966], [['Winnetou', 'Winnetou'], 1963, 1968, 'de'], [['The Sound of Music', 'Meine Lieder – meine Träume'], 1965, 1969],
      [['2001: A Space Odyssey', '2001: Odyssee im Weltraum'], 1968, 1972], ['Easy Rider', 1969, 1973], [['The Godfather', 'Der Pate'], 1972, 1976],
      [['Jaws', 'Der weiße Hai'], 1975, 1979], ['Star Wars', 1977, 1983], ['Grease', 1978, 1982], [['E.T.', 'E.T. – Der Außerirdische'], 1982, 1986],
      [['Back to the Future', 'Zurück in die Zukunft'], 1985, 1989], ['Top Gun', 1986, 1990], ['Dirty Dancing', 1987, 1991], [['Otto – Der Film', 'Otto – Der Film'], 1985, 1989, 'de'],
      ['Pretty Woman', 1990, 1994], ['Jurassic Park', 1993, 1997], [['The Lion King', 'Der König der Löwen'], 1994, 1998], ['Titanic', 1997, 2001],
      ['Matrix', 1999, 2003], ['Harry Potter', 2001, 2011], [['The Lord of the Rings', 'Der Herr der Ringe'], 2001, 2005], ['Avatar', 2009, 2013],
      [['The Avengers', 'Marvel’s The Avengers'], 2012, 2019], [['Frozen', 'Die Eiskönigin'], 2013, 2017], ['Barbie', 2023, 2100],
    ],
  },
  {
    id: 'hangout', multi: true, age: 15,
    q: ['Where did you hang out with your friends?', 'Wo habt ihr euch als Jugendliche getroffen?'],
    short: ['Hangout', 'Treffpunkt'],
    answers: [
      any(['At the bus stop', 'An der Bushaltestelle']), any(['At the ice cream parlor', 'In der Eisdiele']), any(['At the pool', 'Im Freibad']),
      any(['At the playground', 'Auf dem Spielplatz']), any(['In someone’s garage', 'In einer Garage']), any(['At the disco', 'In der Disco']),
      [['Youth club', 'Im Jugendzentrum'], 1968, 2100], [['In the party basement', 'Im Partykeller'], 1955, 1995], [['At the arcade', 'In der Spielhalle'], 1978, 1996],
      [['At McDonald’s', 'Bei McDonald’s'], 1975, 2100], ['At the mall', 1975, 2100, 'en'], ['At the diner', 1950, 1990, 'en'], [['At the roller rink', 'Auf der Rollschuhbahn'], 1970, 1988],
      [['Online', 'Online, im Chat'], 1998, 2100], ['Discord', 2016, 2100],
    ],
  },
  {
    id: 'firstHome', age: 21,
    q: ['What was your first own home like?', 'Wie war deine erste eigene Wohnung?'],
    short: ['First home', 'Erste Wohnung'],
    answers: [
      any(['A tiny one-room flat', 'Eine winzige Einzimmerwohnung']), any(['A student dorm', 'Ein Studentenwohnheim']), any(['Living with my partner', 'Gleich mit dem Partner zusammen']),
      [['A shared flat', 'Eine WG'], 1968, 2100], [['A rented room', 'Ein Zimmer zur Untermiete'], 1950, 1985], [['Old building with coal stoves', 'Altbau mit Ofenheizung'], 1950, 1992, 'de'],
      ['Plattenbau', 1970, 1995, 'de'], ['A basement apartment', 1950, 2100, 'en'], ['Army barracks', 1950, 2100, 'en'], any(['Still at my parents’', 'Noch bei den Eltern']),
    ],
  },
  {
    id: 'collect', multi: true, age: 9,
    q: ['What did you collect as a child?', 'Was hast du als Kind gesammelt?'],
    short: ['Collection', 'Sammlung'],
    answers: [
      any(['Stamps', 'Briefmarken']), any(['Stones and shells', 'Steine und Muscheln']), any(['Bottle caps', 'Kronkorken']),
      [['Marbles', 'Murmeln'], 1950, 1985], [['Football stickers', 'Panini-Sticker'], 1970, 2100], [['Kinder Surprise figures', 'Überraschungsei-Figuren'], 1974, 2012, 'de'],
      ['Diddl-Blätter', 1995, 2004, 'de'], ['Baseball cards', 1950, 2100, 'en'], ['Garbage Pail Kids', 1985, 1990, 'en'], ['Pogs', 1993, 1998, 'en'],
      ['Beanie Babies', 1995, 2001, 'en'], [['Pokémon cards', 'Pokémon-Karten'], 1999, 2100], [['Smurf figures', 'Schlumpf-Figuren'], 1975, 1995, 'de'], [['Stickers in an album', 'Glanzbilder'], 1950, 1990],
    ],
  },
  {
    id: 'hobby', multi: true, age: 13,
    q: ['Which hobbies could you lose hours in?', 'Bei welchen Hobbys hast du früher die Zeit vergessen?'],
    short: ['Hobbies', 'Hobbys'],
    answers: [
      any(['Football', 'Fußball']), any(['Building dens', 'Buden bauen']), any(['Drawing', 'Zeichnen']),
      ['BMX', 1980, 2100], ['Skateboard', 1977, 2100], [['LAN parties', 'LAN-Partys'], 1996, 2010], [['Inline skating', 'Inliner fahren'], 1992, 2008],
      [['Tuning virtual cars', 'Autos tunen (im Spiel)'], 2001, 2012], [['Trading cards', 'Sammelkarten'], 1996, 2100], [['Streetball', 'Streetball'], 1990, 2010],
      [['Making mixtapes', 'Mixtapes aufnehmen'], 1972, 2000], [['Burning CDs', 'CDs brennen'], 1998, 2010], [['Slot car racing', 'Carrera-Bahn'], 1963, 1995],
      [['Model building', 'Modellbau'], 1955, 1995], [['Model railway', 'Modelleisenbahn'], 1950, 1990], [['CB radio', 'CB-Funk'], 1975, 1995],
      [['Typing in programs', 'Programme abtippen'], 1980, 1992], [['Moped tinkering', 'Am Mofa schrauben'], 1955, 1995], [['Breakdance', 'Breakdance'], 1983, 2005],
    ],
  },
  {
    id: 'firstMobile', age: 18, notBefore: 1994,
    q: ['What was your first mobile phone?', 'Was war dein erstes Handy?'],
    short: ['First mobile', 'Erstes Handy'],
    answers: [
      [['Car phone', 'Autotelefon'], 1980, 1996], ['Motorola StarTAC', 1996, 2001], ['Nokia 3210', 1999, 2003], ['Nokia 3310', 2000, 2006],
      ['Siemens S35', 1999, 2003, 'de'], ['Ericsson T28', 1999, 2002], ['Motorola Razr', 2004, 2009], ['BlackBerry', 2003, 2012],
      [['Sony Ericsson walkman phone', 'Sony Ericsson Walkman-Handy'], 2005, 2010], ['iPhone', 2007, 2100], ['Samsung Galaxy', 2010, 2100],
      [['A prepaid phone', 'Ein Prepaid-Handy'], 1997, 2012],
    ],
  },
  {
    id: 'pet', multi: true, age: 9,
    q: ['Which pet did you have, or wish you had?', 'Welches Haustier hattest du, oder hättest du gern gehabt?'],
    short: ['Pet', 'Haustier'],
    answers: [
      any(['A dog', 'Einen Hund']), any(['A cat', 'Eine Katze']), any(['A budgie', 'Einen Wellensittich']), any(['A hamster', 'Einen Hamster']),
      any(['A guinea pig', 'Ein Meerschweinchen']), any(['A rabbit', 'Ein Kaninchen']), any(['Goldfish', 'Goldfische']), any(['A tortoise', 'Eine Schildkröte']),
      any(['A horse (in my dreams)', 'Ein Pferd (in meinen Träumen)']), ['Tamagotchi', 1996, 2001], any(['None', 'Keins']),
    ],
  },
  {
    id: 'fashion', multi: true, age: 16,
    q: ['Which fashion did you wear with pride?', 'Welche Mode hast du stolz getragen?'],
    short: ['Fashion', 'Mode'],
    answers: [
      [['Petticoat', 'Petticoat'], 1950, 1963], [['Miniskirt', 'Minirock'], 1965, 1976], [['Bell-bottoms', 'Schlaghose'], 1966, 1980], [['Platform shoes', 'Plateauschuhe'], 1971, 1980],
      [['Perm', 'Dauerwelle'], 1977, 1991], [['Mullet', 'Vokuhila'], 1980, 1993], [['Shoulder pads', 'Schulterpolster'], 1981, 1992], [['Carrot jeans', 'Karottenjeans'], 1982, 1991],
      [['Neon and leggings', 'Neonfarben und Leggings'], 1983, 1992], [['Shell suit', 'Ballonseide-Trainingsanzug'], 1985, 1994], [['Baggy pants', 'Baggy Pants'], 1992, 2004],
      [['Buffalo platforms', 'Buffalo-Schuhe'], 1995, 2001], [['Crop top', 'Bauchfrei'], 1994, 2005], [['Trucker cap', 'Trucker-Cap'], 2002, 2007],
      [['Skinny jeans', 'Röhrenjeans'], 2006, 2017], ['Chucks', 1960, 2100], [['Leather jacket', 'Lederjacke'], 1955, 2100], [['Jeans jacket', 'Jeansjacke'], 1965, 2100],
    ],
  },
  {
    id: 'firstComputer', age: 14, notBefore: 1980,
    q: ['What was your first computer?', 'Was war dein erster Computer?'],
    short: ['First computer', 'Erster Computer'],
    answers: [
      ['Apple II', 1977, 1990], ['Commodore VC 20', 1981, 1986, 'de'], ['Commodore 64', 1982, 1994], ['ZX Spectrum', 1982, 1990],
      ['Schneider CPC', 1984, 1990, 'de'], ['Macintosh', 1984, 2100], ['Atari ST', 1985, 1993], ['Amiga 500', 1987, 1994],
      [['A 386 or 486 PC', 'Ein 386er oder 486er'], 1988, 1997], [['A Windows 95 PC', 'Ein PC mit Windows 95'], 1995, 2001], ['iMac', 1998, 2006],
      [['A laptop', 'Ein Laptop'], 2000, 2100], [['A tablet', 'Ein Tablet'], 2010, 2100],
    ],
  },
  {
    id: 'dreamJob', multi: true, age: 8,
    q: ['What did you want to be when you grew up?', 'Was wolltest du werden, wenn du groß bist?'],
    short: ['Dream job', 'Traumberuf'],
    answers: [
      any(['Train driver', 'Lokführer:in']), any(['Firefighter', 'Feuerwehr']), any(['Police officer', 'Polizist:in']), any(['Vet', 'Tierärzt:in']),
      any(['Teacher', 'Lehrer:in']), any(['Pilot', 'Pilot:in']), any(['Nurse or doctor', 'Krankenschwester oder Ärzt:in']), any(['Footballer', 'Fußballprofi']),
      any(['Rock star', 'Rockstar']), [['Astronaut', 'Astronaut:in'], 1961, 2100], [['Programmer', 'Programmierer:in'], 1985, 2100], ['YouTuber', 2012, 2100],
    ],
  },
  {
    id: 'firstConcert', age: 16,
    q: ['What was your first concert?', 'Was war dein erstes Konzert?'],
    short: ['First concert', 'Erstes Konzert'],
    answers: [
      ['Elvis', 1956, 1977], ['The Beatles', 1963, 1966], ['The Rolling Stones', 1964, 2100], ['Udo Jürgens', 1965, 2014, 'de'], ['Led Zeppelin', 1969, 1980],
      ['Queen', 1974, 1991], ['ABBA', 1974, 1982], ['Peter Maffay', 1975, 2100, 'de'], ['Bruce Springsteen', 1975, 2100], ['AC/DC', 1977, 2100],
      ['Michael Jackson', 1984, 2009], ['Madonna', 1985, 2100], ['Genesis', 1978, 1993], ['Bon Jovi', 1986, 2100], ['Die Toten Hosen', 1985, 2100, 'de'],
      ['Herbert Grönemeyer', 1984, 2100, 'de'], ['Guns N’ Roses', 1987, 1994], ['Metallica', 1988, 2100], ['Take That', 1991, 1996], ['Backstreet Boys', 1995, 2002],
      ['Die Fantastischen Vier', 1992, 2100, 'de'], ['Robbie Williams', 1997, 2100], ['Britney Spears', 1999, 2010], ['Coldplay', 2002, 2100],
      ['Helene Fischer', 2010, 2100, 'de'], ['Taylor Swift', 2008, 2100], ['Ed Sheeran', 2012, 2100], any(['A town festival', 'Ein Stadtfest']),
    ],
  },
  {
    id: 'firstTrip', age: 18,
    q: ['Where did your first trip without your parents go?', 'Wohin ging deine erste Reise ohne Eltern?'],
    short: ['First trip alone', 'Erste Reise allein'],
    answers: [
      [['Italy', 'Italien'], 1955, 2100], [['Lake Garda', 'Gardasee'], 1955, 2100, 'de'], [['North Sea or Baltic', 'Nord- oder Ostsee'], 1950, 2100, 'de'],
      [['Lake Balaton', 'Plattensee'], 1960, 1995, 'de'], [['Mallorca', 'Mallorca'], 1965, 2100], [['Interrail', 'Interrail'], 1972, 2100], [['Paris', 'Paris'], 1950, 2100],
      [['London', 'London'], 1960, 2100], ['Ibiza', 1975, 2100], [['Camping', 'Zelten'], 1950, 2100], [['Road trip', 'Roadtrip'], 1960, 2100],
      ['Spring break in Florida', 1960, 2100, 'en'], ['Grand Canyon', 1950, 2100, 'en'], ['New York', 1950, 2100],
    ],
  },
  {
    id: 'gadget', multi: true, age: 10,
    q: ['Which gadget was the big new thing at home?', 'Welches Gerät war bei euch zu Hause die große Neuheit?'],
    short: ['New at home', 'Neu zu Hause'],
    answers: [
      [['Fridge', 'Kühlschrank'], 1950, 1963], [['Washing machine', 'Waschmaschine'], 1952, 1972], [['Television', 'Fernseher'], 1952, 1966], [['Freezer chest', 'Gefriertruhe'], 1960, 1976],
      [['Colour TV', 'Farbfernseher'], 1966, 1982], [['Remote control', 'Fernbedienung'], 1975, 1990], [['VCR', 'Videorekorder'], 1978, 1996], [['Microwave', 'Mikrowelle'], 1976, 1993],
      [['Push-button phone', 'Tastentelefon'], 1975, 1990], [['Cable TV', 'Kabelfernsehen'], 1980, 1996], [['Home computer', 'Heimcomputer'], 1982, 1995],
      [['Internet modem', 'Internet mit Modem'], 1995, 2004], [['DVD player', 'DVD-Player'], 1998, 2007], [['Wi-Fi', 'WLAN'], 2003, 2012],
      [['Flat-screen TV', 'Flachbildfernseher'], 2005, 2013], [['Smart speaker', 'Smarter Lautsprecher'], 2016, 2100],
    ],
  },
  {
    id: 'bike', age: 10,
    q: ['What kind of bike did you have?', 'Was für ein Fahrrad hattest du?'],
    short: ['Bike', 'Fahrrad'],
    answers: [
      any(['Mum’s or Dad’s old bike', 'Das alte Rad von Mama oder Papa']), [['Folding bike', 'Klapprad'], 1965, 1988], [['Chopper bike', 'Bonanzarad'], 1968, 1985],
      ['Schwinn Sting-Ray', 1963, 1982, 'en'], [['Racing bike', 'Rennrad'], 1950, 2100], ['BMX', 1978, 2100], [['Mountain bike', 'Mountainbike'], 1988, 2100],
      [['E-bike', 'E-Bike'], 2012, 2100], [['A scooter', 'Einen Roller'], 1950, 2100], any(['None', 'Keins']),
    ],
  },
  {
    id: 'firstGame', age: 10, notBefore: 1972,
    q: ['What was your first video game?', 'Was war dein erstes Videospiel?'],
    short: ['First video game', 'Erstes Videospiel'],
    answers: [
      ['Pong', 1972, 1981], ['Space Invaders', 1978, 1985], [['Atari 2600', 'Atari 2600'], 1977, 1988], ['Pac-Man', 1980, 1990], ['Donkey Kong', 1981, 1990],
      [['Something on the C64', 'Etwas auf dem C64'], 1982, 1993], ['Super Mario Bros.', 1985, 1995], ['Tetris', 1988, 1998], ['Sonic', 1991, 1999], ['Mario Kart', 1992, 2100],
      ['Pokémon', 1996, 2100], ['Die Sims', 2000, 2012], ['Wii Sports', 2006, 2012], ['Minecraft', 2011, 2100], ['Fortnite', 2017, 2100], any(['I never played', 'Ich habe nie gespielt']),
    ],
  },
  {
    id: 'loveMet', age: 24,
    q: ['Where did you meet the love of your life?', 'Wo hast du deine große Liebe kennengelernt?'],
    short: ['Big love', 'Große Liebe'],
    answers: [
      any(['At school', 'In der Schule']), any(['At work', 'Bei der Arbeit']), any(['On holiday', 'Im Urlaub']), any(['Through friends', 'Über Freunde']),
      any(['At university', 'Im Studium']), any(['In a club or team', 'Im Verein']), any(['At the disco', 'In der Disco']),
      [['At dancing school', 'In der Tanzschule'], 1950, 2005, 'de'], [['Personal ad', 'Über eine Kontaktanzeige'], 1950, 2002], [['Online', 'Im Internet'], 1998, 2100],
      ['Tinder', 2013, 2100], any(['Still looking', 'Ich suche noch']),
    ],
  },
  {
    id: 'weddingSong', age: 28,
    q: ['Which song played at your wedding or your first dance?', 'Welches Lied lief bei deiner Hochzeit oder eurem ersten Tanz?'],
    short: ['Our song', 'Unser Lied'],
    answers: 'hits',
  },
];

// ---------------------------------------------------------------------------

export const lifeMemoryId = (questionId: string) => `lq-${questionId}`;
export const isLifeMemoryId = (id: string) => id.startsWith('lq-');

export function questionById(id: string): LifeQuestion | undefined {
  return LIFE_QUESTIONS.find((q) => q.id === id);
}

export const questionText = (q: LifeQuestion) => tr(q.q[0], q.q[1]);
export const shortText = (q: LifeQuestion) => tr(q.short[0], q.short[1]);

/** The year it probably happened, from the birth year; never in the future. */
export function guessYear(q: LifeQuestion, birthYear: number | null): number {
  const born = birthYear ?? 1975;
  return Math.min(NOW, Math.max(born + q.age, q.notBefore ?? 0));
}

/** Questions that make sense for this person (the first car of a ten-year-old doesn't). */
export function fitsPerson(q: LifeQuestion, birthYear: number | null): boolean {
  const born = birthYear ?? 1975;
  return born + q.age <= NOW;
}

const label = (l: CatalogItem[0]) => (typeof l === 'string' ? l : tr(l[0], l[1]));

/**
 * The catalog answers for a year: first the ones from that time (closest
 * first, at most `max`), with `all` every answer in this language, by how far
 * from the year they are.
 */
export function catalogFor(q: LifeQuestion, year: number, all = false, max = 9): string[] {
  if (q.answers === 'hits') {
    const span = all ? 6 : 2;
    const out: string[] = [];
    for (let d = 0; d <= span; d++) {
      for (const y of d === 0 ? [year] : [year - d, year + d]) {
        const h = hitOf(y);
        if (h) out.push(`${h.title} – ${h.artist}`);
      }
    }
    return out.slice(0, all ? 20 : 5);
  }
  const lang = isGerman ? 'de' : 'en';
  const mine = q.answers.filter((a) => !a[3] || a[3] === lang);
  const gap = (a: CatalogItem) => (year < a[1] ? a[1] - year : year > a[2] ? year - a[2] : 0);
  const timeless = (a: CatalogItem) => a[1] <= ALWAYS[0] && a[2] >= ALWAYS[1];
  if (all) return [...mine].sort((a, b) => gap(a) - gap(b)).map((a) => label(a[0]));
  const near = mine.filter((a) => !timeless(a) && gap(a) <= 2);
  const always = mine.filter(timeless);
  return [...near.slice(0, Math.max(0, max - Math.min(always.length, 3))), ...always].slice(0, max).map((a) => label(a[0]));
}

/** Which chapter of a life a year belongs to. */
export function chapterOf(year: number, birthYear: number | null): Chapter {
  const age = year - (birthYear ?? 1975);
  return age < 13 ? 'child' : age < 20 ? 'teen' : age < 30 ? 'young' : 'later';
}

export const CHAPTERS: Chapter[] = ['child', 'teen', 'young', 'later'];

/** The chapter's years: [from, to] (the last one runs to today). */
export function chapterYears(c: Chapter, birthYear: number | null): [number, number] {
  const b = birthYear ?? 1975;
  const [a, z] = c === 'child' ? [0, 12] : c === 'teen' ? [13, 19] : c === 'young' ? [20, 29] : [30, Math.max(30, NOW - b)];
  return [b + a, Math.min(NOW, b + z)];
}

export const chapterName = (c: Chapter) =>
  c === 'child' ? tr('Childhood', 'Kindheit') : c === 'teen' ? tr('Youth', 'Jugend') : c === 'young' ? tr('Young years', 'Junge Jahre') : tr('Later on', 'Später');

/** How many questions a chapter has for this person (where its guessed year falls). */
export function chapterQuestions(c: Chapter, birthYear: number | null): LifeQuestion[] {
  return LIFE_QUESTIONS.filter((q) => fitsPerson(q, birthYear) && chapterOf(guessYear(q, birthYear), birthYear) === c);
}

/** The next question to ask: the first one not answered yet (and not skipped this time). */
export function nextQuestion(answered: Set<string>, birthYear: number | null, skipped: string[] = []): LifeQuestion | null {
  const open = LIFE_QUESTIONS.filter((q) => fitsPerson(q, birthYear) && !answered.has(q.id));
  return open.find((q) => !skipped.includes(q.id)) ?? open[0] ?? null;
}

/** The three questions right after the ticket. */
export function warmupQuestions(birthYear: number | null): LifeQuestion[] {
  return ['toy', 'firstRecord', 'firstCar', 'tv', 'phone', 'poster']
    .map((id) => questionById(id)!)
    .filter((q) => fitsPerson(q, birthYear))
    .slice(0, 3);
}

/** The decade a year furnishes the Stube in (1960–2020, like the rest of the app). */
export const decadeOfYear = (year: number) => String(Math.min(2020, Math.max(1960, Math.floor(year / 10) * 10)));
