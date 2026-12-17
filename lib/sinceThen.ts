import { isGerman, LOCALE } from './i18n';

// "Seitdem passiert": the sensations between the destination date of the time
// machine and today (Marco, 2026-12-15: "Der App RetroMind fehlt noch, dass
// die Sensationen, die von Eintritt der definierten Zeit bis heute passiert
// sind, aufgezeigt werden"). Shown in the year card (components/YearWelcome)
// under "Was seitdem geschah".
//
// Hand-picked, no AI and no server: things people still talk about, with the
// month they happened, so only what came after the chosen date is listed.
// Most are the same in both languages; `only` marks a moment that is better
// known in one of them (German readers get German moments, American readers
// American ones), the same idea as lib/yearFacts.ts.

export interface Sensation {
  year: number;
  /** 1–12 */
  month: number;
  emoji: string;
  text: string;
}

type Row = [year: number, month: number, emoji: string, en: string, de: string, only?: 'en' | 'de'];

const ROWS: Row[] = [
  [1950, 2, '💳', 'The first credit card, the Diners Club card', 'Die erste Kreditkarte, die Diners-Club-Karte'],
  [1950, 10, '🐶', 'Charlie Brown and Snoopy: the first Peanuts strip', 'Charlie Brown und Snoopy: der erste Peanuts-Comic'],
  [1951, 6, '🖥️', 'UNIVAC I, one of the first computers you could buy', 'UNIVAC I, einer der ersten Computer, die man kaufen konnte'],
  [1952, 2, '👑', 'Elizabeth II becomes Queen', 'Elizabeth II. wird Königin'],
  [1952, 12, '📺', 'The first "Tagesschau"', 'Die erste „Tagesschau“', 'de'],
  [1953, 4, '🧬', 'The double helix of DNA is discovered', 'Die Doppelhelix der DNA wird entdeckt'],
  [1953, 5, '🏔️', 'Hillary and Tenzing are the first on top of Everest', 'Hillary und Tenzing stehen als Erste auf dem Mount Everest'],
  [1954, 7, '⚽', 'West Germany wins the World Cup: the "Miracle of Bern"', 'Das Wunder von Bern: Deutschland wird Weltmeister'],
  [1954, 7, '🎸', 'Elvis records "That’s All Right"', 'Elvis nimmt „That’s All Right“ auf', 'en'],
  [1955, 7, '🏰', 'Disneyland opens in California', 'Disneyland öffnet in Kalifornien'],
  [1956, 1, '🕺', 'Elvis releases "Heartbreak Hotel"', 'Elvis bringt „Heartbreak Hotel“ heraus'],
  [1956, 5, '🎤', 'The very first Eurovision Song Contest', 'Der allererste Grand Prix Eurovision'],
  [1957, 10, '🛰️', 'Sputnik, the first satellite, circles the Earth', 'Sputnik, der erste Satellit, kreist um die Erde'],
  [1958, 1, '🧱', 'The LEGO brick is filed for a patent', 'Der LEGO-Stein wird zum Patent angemeldet'],
  [1958, 7, '🚀', 'NASA is founded', 'Die NASA wird gegründet'],
  [1959, 3, '👱‍♀️', 'Barbie appears in the toy stores', 'Barbie kommt in die Spielzeugläden'],
  [1960, 5, '🔴', 'The first laser shines', 'Der erste Laser leuchtet'],
  [1960, 8, '🎶', 'The Beatles play Hamburg for the first time', 'Die Beatles spielen zum ersten Mal in Hamburg'],
  [1961, 4, '👨‍🚀', 'Yuri Gagarin is the first person in space', 'Juri Gagarin fliegt als erster Mensch ins All'],
  [1961, 8, '🧱', 'The Berlin Wall is built', 'Die Berliner Mauer wird gebaut'],
  [1962, 7, '📡', 'Telstar sends the first live TV across the Atlantic', 'Telstar überträgt das erste Live-Fernsehen über den Atlantik'],
  [1962, 10, '🍸', '"Dr. No", the first James Bond film', '„James Bond jagt Dr. No“, der erste Bond-Film'],
  [1963, 3, '💿', 'The Beatles release their first album', 'Die Beatles bringen ihr erstes Album heraus'],
  [1963, 6, '🇩🇪', 'Kennedy in Berlin: "Ich bin ein Berliner"', 'Kennedy in Berlin: „Ich bin ein Berliner“', 'de'],
  [1963, 8, '✊', 'Martin Luther King: "I have a dream"', 'Martin Luther King: „I have a dream“', 'en'],
  [1964, 2, '📺', 'The Beatles on the Ed Sullivan Show', 'Die Beatles in der Ed-Sullivan-Show'],
  [1964, 4, '🐎', 'The Ford Mustang rolls out', 'Der Ford Mustang kommt auf die Straße', 'en'],
  [1965, 3, '🧑‍🚀', 'The first walk in space', 'Der erste Weltraumspaziergang'],
  [1966, 7, '⚽', 'The Wembley goal in the World Cup final', 'Das Wembley-Tor im WM-Finale'],
  [1966, 9, '🖖', '"Star Trek" beams onto TV', '„Raumschiff Enterprise“ startet im Fernsehen', 'en'],
  [1967, 8, '🌈', 'Colour TV starts in West Germany', 'Das Farbfernsehen startet in Deutschland', 'de'],
  [1967, 12, '❤️', 'The first heart transplant', 'Die erste Herztransplantation'],
  [1968, 12, '🌍', '"Earthrise": the photo of the Earth from the Moon', '„Earthrise“: das Foto der Erde vom Mond aus'],
  [1969, 7, '🌕', 'Humans walk on the Moon', 'Menschen betreten den Mond'],
  [1969, 8, '🌼', 'Woodstock', 'Woodstock'],
  [1969, 10, '🔌', 'The first message over the ARPANET, the internet’s ancestor', 'Die erste Nachricht im ARPANET, dem Vorläufer des Internets'],
  [1970, 4, '💔', 'The Beatles split up', 'Die Beatles trennen sich'],
  [1971, 11, '🔲', 'The first microprocessor, the Intel 4004', 'Der erste Mikroprozessor, der Intel 4004'],
  [1972, 8, '🏅', 'The Olympic Games in Munich', 'Die Olympischen Spiele in München'],
  [1972, 11, '🏓', 'Pong, the first video game hit', 'Pong, der erste Videospiel-Hit'],
  [1973, 4, '📱', 'The first call from a mobile phone', 'Das erste Gespräch mit einem Handy'],
  [1973, 11, '🚗', 'Car-free Sundays during the oil crisis', 'Autofreie Sonntage in der Ölkrise', 'de'],
  [1974, 4, '🎤', 'ABBA win Eurovision with "Waterloo"', 'ABBA gewinnen den Grand Prix mit „Waterloo“'],
  [1974, 7, '🏆', 'West Germany wins the World Cup in Munich', 'Deutschland wird in München Weltmeister', 'de'],
  [1975, 4, '💾', 'Microsoft is founded', 'Microsoft wird gegründet'],
  [1975, 10, '🎹', 'Queen release "Bohemian Rhapsody"', 'Queen bringen „Bohemian Rhapsody“ heraus'],
  [1976, 1, '✈️', 'Concorde flies its first passengers', 'Die Concorde fliegt die ersten Passagiere'],
  [1976, 4, '🍎', 'Apple is founded in a garage', 'Apple wird in einer Garage gegründet'],
  [1977, 5, '⭐', '"Star Wars" opens in cinemas', '„Krieg der Sterne“ kommt ins Kino'],
  [1977, 8, '🕯️', 'Elvis Presley dies', 'Elvis Presley stirbt'],
  [1978, 6, '👾', 'Space Invaders lands in the arcades', 'Space Invaders landet in den Spielhallen'],
  [1978, 7, '👶', 'Louise Brown, the first test-tube baby', 'Louise Brown, das erste Retortenbaby'],
  [1979, 7, '🎧', 'The Sony Walkman goes on sale', 'Der Walkman von Sony kommt in die Läden'],
  [1980, 5, '🟡', 'Pac-Man appears', 'Pac-Man erscheint'],
  [1981, 8, '📺', 'MTV goes on air', 'MTV geht auf Sendung'],
  [1981, 8, '🖥️', 'The IBM PC comes out', 'Der IBM-PC kommt heraus'],
  [1982, 4, '🕊️', 'Nicole wins Eurovision with "Ein bisschen Frieden"', 'Nicole gewinnt den Grand Prix mit „Ein bisschen Frieden“', 'de'],
  [1982, 6, '👽', '"E.T." phones home', '„E.T.“ will nach Hause telefonieren'],
  [1982, 10, '💿', 'The first CDs go on sale', 'Die ersten CDs kommen in die Läden'],
  [1983, 1, '🎈', 'Nena releases "99 Luftballons"', 'Nena bringt „99 Luftballons“ heraus', 'de'],
  [1983, 5, '🌙', 'Michael Jackson moonwalks on TV for the first time', 'Michael Jackson zeigt im Fernsehen zum ersten Mal den Moonwalk'],
  [1983, 10, '📞', 'The first mobile phone network opens in the US', 'Das erste Handynetz startet in den USA', 'en'],
  [1984, 1, '📡', 'Private TV starts in Germany', 'Das Privatfernsehen startet in Deutschland', 'de'],
  [1984, 1, '🍏', 'Apple presents the Macintosh', 'Apple stellt den Macintosh vor'],
  [1984, 6, '🧩', 'Tetris is invented', 'Tetris wird erfunden'],
  [1985, 7, '🎾', 'Boris Becker wins Wimbledon at 17', 'Boris Becker gewinnt mit 17 Wimbledon', 'de'],
  [1985, 7, '🎸', 'Live Aid', 'Live Aid'],
  [1985, 9, '🍄', 'Super Mario Bros. comes out', 'Super Mario Bros. erscheint'],
  [1986, 4, '☄️', 'Halley’s Comet comes closest to the Earth', 'Der Halleysche Komet kommt der Erde am nächsten'],
  [1987, 5, '🛩️', 'Mathias Rust lands his small plane on Red Square', 'Mathias Rust landet mit seinem Sportflugzeug auf dem Roten Platz'],
  [1987, 8, '💃', '"Dirty Dancing" opens in cinemas', '„Dirty Dancing“ kommt ins Kino'],
  [1988, 10, '🥇', 'Steffi Graf wins the Golden Slam', 'Steffi Graf gewinnt den Golden Slam'],
  [1989, 3, '🌐', 'Tim Berners-Lee proposes the World Wide Web', 'Tim Berners-Lee schlägt das World Wide Web vor'],
  [1989, 4, '🎮', 'The Game Boy comes out', 'Der Game Boy erscheint'],
  [1989, 11, '🧱', 'The Berlin Wall falls', 'Die Mauer fällt'],
  [1990, 4, '🔭', 'The Hubble Space Telescope is launched', 'Das Weltraumteleskop Hubble startet'],
  [1990, 7, '🏆', 'Germany wins the World Cup in Rome', 'Deutschland wird in Rom Weltmeister'],
  [1990, 10, '🇩🇪', 'Germany is reunited', 'Die Wiedervereinigung Deutschlands'],
  [1991, 8, '🌐', 'The World Wide Web goes online for everyone', 'Das World Wide Web geht für alle online'],
  [1991, 9, '🧊', 'Ötzi, the iceman, is found in the Alps', 'Ötzi, der Mann aus dem Eis, wird in den Alpen gefunden'],
  [1992, 12, '💬', 'The first text message: "Merry Christmas"', 'Die erste SMS: „Merry Christmas“'],
  [1993, 6, '🦖', '"Jurassic Park" opens in cinemas', '„Jurassic Park“ kommt ins Kino'],
  [1994, 5, '🚄', 'The Channel Tunnel opens', 'Der Eurotunnel unter dem Ärmelkanal wird eröffnet'],
  [1994, 12, '🎮', 'The PlayStation comes out', 'Die PlayStation erscheint'],
  [1995, 7, '📦', 'Amazon sells its first book online', 'Amazon verkauft sein erstes Buch im Internet'],
  [1995, 8, '🪟', 'Windows 95 and its Start button', 'Windows 95 mit dem Start-Knopf'],
  [1995, 11, '🤠', '"Toy Story", the first computer-animated feature film', '„Toy Story“, der erste ganz am Computer gemachte Kinofilm'],
  [1996, 11, '🥚', 'The Tamagotchi hatches', 'Das Tamagotchi schlüpft'],
  [1997, 2, '🐑', 'Dolly, the first cloned sheep', 'Dolly, das erste geklonte Schaf'],
  [1997, 5, '♟️', 'The computer Deep Blue beats chess champion Kasparov', 'Der Computer Deep Blue schlägt Schachweltmeister Kasparow'],
  [1997, 6, '⚡', 'The first Harry Potter book', 'Das erste Harry-Potter-Buch'],
  [1998, 9, '🔍', 'Google is founded', 'Google wird gegründet'],
  [1998, 11, '🛰️', 'The first part of the International Space Station goes up', 'Das erste Stück der Raumstation ISS fliegt ins All'],
  [1999, 1, '💶', 'The euro starts (still without coins)', 'Der Euro startet, erst nur auf dem Konto'],
  [1999, 8, '🌑', 'A total solar eclipse over southern Germany', 'Die totale Sonnenfinsternis über Süddeutschland', 'de'],
  [2000, 1, '🎆', 'The new millennium: the Y2K bug stays harmless', 'Das neue Jahrtausend: der Millennium-Bug bleibt harmlos'],
  [2001, 1, '📚', 'Wikipedia starts', 'Wikipedia startet'],
  [2001, 10, '🎵', 'Apple presents the iPod', 'Apple stellt den iPod vor'],
  [2002, 1, '💶', 'Euro coins and notes in your wallet', 'Euro-Münzen und -Scheine im Portemonnaie'],
  [2003, 8, '☎️', 'Skype starts', 'Skype startet'],
  [2003, 10, '✈️', 'Concorde’s last flight', 'Der letzte Flug der Concorde'],
  [2004, 2, '👍', 'Facebook starts', 'Facebook startet'],
  [2005, 4, '▶️', 'The first video on YouTube', 'Das erste Video auf YouTube'],
  [2005, 11, '🇩🇪', 'Angela Merkel becomes the first woman to lead Germany', 'Angela Merkel wird die erste Bundeskanzlerin', 'de'],
  [2006, 3, '🐦', 'The first tweet', 'Der erste Tweet'],
  [2006, 6, '⚽', 'The World Cup "summer fairy tale" in Germany', 'Das Sommermärchen: die WM in Deutschland'],
  [2006, 8, '🪐', 'Pluto is no longer a planet', 'Pluto ist kein Planet mehr'],
  [2006, 11, '🎮', 'The Wii and its motion controller', 'Die Wii mit ihrem Bewegungs-Controller'],
  [2007, 1, '📱', 'Steve Jobs presents the iPhone', 'Steve Jobs stellt das iPhone vor'],
  [2008, 7, '🛍️', 'The App Store opens', 'Der App Store öffnet'],
  [2008, 9, '⚛️', 'The Large Hadron Collider at CERN starts', 'Der Teilchenbeschleuniger LHC am CERN startet'],
  [2009, 6, '🕯️', 'Michael Jackson dies', 'Michael Jackson stirbt'],
  [2009, 12, '🌿', '"Avatar" in 3D', '„Avatar“ in 3D'],
  [2010, 4, '📲', 'The iPad goes on sale', 'Das iPad kommt in die Läden'],
  [2010, 5, '🛰️', 'Lena wins Eurovision with "Satellite"', 'Lena gewinnt den Eurovision Song Contest mit „Satellite“', 'de'],
  [2010, 10, '📸', 'Instagram starts', 'Instagram startet'],
  [2011, 11, '⛏️', 'Minecraft is finished', 'Minecraft ist fertig'],
  [2012, 7, '🐴', '"Gangnam Style" dances around the world', '„Gangnam Style“ tanzt um die Welt'],
  [2012, 8, '🤖', 'The rover Curiosity lands on Mars', 'Der Rover Curiosity landet auf dem Mars'],
  [2012, 10, '🪂', 'Felix Baumgartner jumps from the edge of space', 'Felix Baumgartner springt aus 39 Kilometern Höhe'],
  [2013, 11, '🤳', '"Selfie" is the word of the year', '„Selfie“ ist das Wort des Jahres', 'en'],
  [2014, 7, '🏆', 'Germany wins the World Cup in Rio', 'Deutschland wird in Rio Weltmeister'],
  [2014, 11, '☄️', 'The lander Philae touches down on a comet', 'Die Sonde Philae landet auf einem Kometen'],
  [2015, 7, '🪐', 'The first close-up pictures of Pluto', 'Die ersten Nahaufnahmen von Pluto'],
  [2016, 2, '🌊', 'Gravitational waves are detected', 'Gravitationswellen werden nachgewiesen'],
  [2016, 7, '⚡', 'Pokémon Go sends everyone outside', 'Pokémon Go schickt alle nach draußen'],
  [2017, 3, '🎮', 'The Nintendo Switch comes out', 'Die Nintendo Switch erscheint'],
  [2018, 10, '👨‍🚀', 'Alexander Gerst commands the space station', 'Alexander Gerst ist Kommandant der Raumstation ISS', 'de'],
  [2019, 4, '🕳️', 'The first photo of a black hole', 'Das erste Foto eines Schwarzen Lochs'],
  [2020, 3, '🏠', 'The pandemic: lockdown, home office, video calls', 'Die Pandemie: Lockdown, Homeoffice, Videoanrufe'],
  [2020, 12, '💉', 'The first COVID vaccines are approved', 'Die ersten Corona-Impfstoffe werden zugelassen'],
  [2021, 12, '🔭', 'The James Webb Space Telescope is launched', 'Das Weltraumteleskop James Webb startet'],
  [2022, 9, '👑', 'Queen Elizabeth II dies after 70 years on the throne', 'Queen Elizabeth II. stirbt nach 70 Jahren auf dem Thron'],
  [2022, 11, '🤖', 'ChatGPT starts and everyone talks to an AI', 'ChatGPT startet, und alle reden mit einer KI'],
  [2023, 7, '🎀', '"Barbenheimer" in the cinemas', '„Barbenheimer“ im Kino'],
  [2024, 6, '⚽', 'The Euros at home in Germany', 'Die Heim-EM in Deutschland', 'de'],
  [2024, 7, '✨', 'Taylor Swift’s Eras Tour plays Germany', 'Taylor Swifts Eras Tour spielt in Deutschland'],
  [2025, 5, '⛪', 'Leo XIV, the first pope from the US', 'Leo XIV., der erste Papst aus den USA'],
  [2026, 2, '⛷️', 'The Winter Olympics in Milan and Cortina', 'Die Olympischen Winterspiele in Mailand und Cortina'],
  [2026, 6, '⚽', 'The first World Cup with 48 teams, in the US, Canada and Mexico', 'Die erste WM mit 48 Mannschaften, in den USA, Kanada und Mexiko'],
];

const monthIndex = (year: number, month: number) => year * 12 + (month - 1);

/**
 * Everything on the list that happened after the destination date ("YYYY-MM-DD")
 * and up to today, oldest first. The month of the date itself is left out,
 * since the list only knows months: 9 November 1989 is not "since" 30 November.
 */
export function sensationsSince(date: string, today: Date = new Date()): Sensation[] {
  const y = Number(date.slice(0, 4));
  const m = Number(date.slice(5, 7));
  if (!y || !m) return [];
  const from = monthIndex(y, m);
  const to = monthIndex(today.getFullYear(), today.getMonth() + 1);
  const lang = isGerman ? 'de' : 'en';
  return ROWS.filter(([ry, rm, , , , only]) => {
    const at = monthIndex(ry, rm);
    return at > from && at <= to && (!only || only === lang);
  }).map(([year, month, emoji, en, de]) => ({ year, month, emoji, text: isGerman ? de : en }));
}

// The big ones get a Wikipedia article (English title): they can stand in the
// green "Als Nächstes" box as the next big event after the destination date,
// with a picture and more about them on a tap (Marco, 2026-12-16: "unter
// ‚als nächstes' sollte das nächst größere Event (mit Bild) ab dem Datum
// stehen, zu dem man in der Zeit eingestiegen ist").
const BIG: Record<string, string> = {
  'Elizabeth II becomes Queen': 'Elizabeth II',
  'Hillary and Tenzing are the first on top of Everest': '1953 British Mount Everest expedition',
  'West Germany wins the World Cup: the "Miracle of Bern"': 'Miracle of Bern',
  'Disneyland opens in California': 'Disneyland',
  'Sputnik, the first satellite, circles the Earth': 'Sputnik 1',
  'NASA is founded': 'NASA',
  'Yuri Gagarin is the first person in space': 'Vostok 1',
  'The Berlin Wall is built': 'Berlin Wall',
  'Martin Luther King: "I have a dream"': 'I Have a Dream',
  'The first walk in space': 'Voskhod 2',
  'The Wembley goal in the World Cup final': '1966 FIFA World Cup final',
  '"Earthrise": the photo of the Earth from the Moon': 'Earthrise',
  'Humans walk on the Moon': 'Apollo 11',
  'Woodstock': 'Woodstock',
  'The Olympic Games in Munich': '1972 Summer Olympics',
  'Pong, the first video game hit': 'Pong',
  'ABBA win Eurovision with "Waterloo"': 'Eurovision Song Contest 1974',
  'West Germany wins the World Cup in Munich': '1974 FIFA World Cup',
  'Microsoft is founded': 'Microsoft',
  'Concorde flies its first passengers': 'Concorde',
  'Apple is founded in a garage': 'Apple Inc.',
  'Elvis Presley dies': 'Elvis Presley',
  'The Sony Walkman goes on sale': 'Walkman',
  'MTV goes on air': 'MTV',
  'The IBM PC comes out': 'IBM Personal Computer',
  'The first CDs go on sale': 'Compact disc',
  'Apple presents the Macintosh': 'Macintosh 128K',
  'Live Aid': 'Live Aid',
  'Halley’s Comet comes closest to the Earth': 'Halley\'s Comet',
  'The Game Boy comes out': 'Game Boy',
  'The Berlin Wall falls': 'Fall of the Berlin Wall',
  'The Hubble Space Telescope is launched': 'Hubble Space Telescope',
  'Germany wins the World Cup in Rome': '1990 FIFA World Cup',
  'Germany is reunited': 'German reunification',
  'The World Wide Web goes online for everyone': 'World Wide Web',
  'Ötzi, the iceman, is found in the Alps': 'Ötzi',
  'The Channel Tunnel opens': 'Channel Tunnel',
  'The PlayStation comes out': 'PlayStation (console)',
  'Windows 95 and its Start button': 'Windows 95',
  'Dolly, the first cloned sheep': 'Dolly (sheep)',
  'The computer Deep Blue beats chess champion Kasparov': 'Deep Blue versus Garry Kasparov',
  'Google is founded': 'Google',
  'The first part of the International Space Station goes up': 'International Space Station',
  'The euro starts (still without coins)': 'Euro',
  'A total solar eclipse over southern Germany': 'Solar eclipse of August 11, 1999',
  'Wikipedia starts': 'Wikipedia',
  'Apple presents the iPod': 'iPod',
  'Euro coins and notes in your wallet': 'Euro banknotes',
  'Facebook starts': 'Facebook',
  'The first video on YouTube': 'YouTube',
  'The World Cup "summer fairy tale" in Germany': '2006 FIFA World Cup',
  'Pluto is no longer a planet': 'Pluto',
  'Steve Jobs presents the iPhone': 'iPhone (1st generation)',
  'The Large Hadron Collider at CERN starts': 'Large Hadron Collider',
  'The rover Curiosity lands on Mars': 'Curiosity (rover)',
  'Felix Baumgartner jumps from the edge of space': 'Red Bull Stratos',
  'Germany wins the World Cup in Rio': '2014 FIFA World Cup',
  'The lander Philae touches down on a comet': 'Philae (spacecraft)',
  'The first close-up pictures of Pluto': 'New Horizons',
  'Gravitational waves are detected': 'First observation of gravitational waves',
  'The Nintendo Switch comes out': 'Nintendo Switch',
  'The first photo of a black hole': 'Event Horizon Telescope',
  'The pandemic: lockdown, home office, video calls': 'COVID-19 pandemic',
  'The James Webb Space Telescope is launched': 'James Webb Space Telescope',
  'Queen Elizabeth II dies after 70 years on the throne': 'Death and state funeral of Elizabeth II',
  'ChatGPT starts and everyone talks to an AI': 'ChatGPT',
  'The Euros at home in Germany': 'UEFA Euro 2024',
  'Leo XIV, the first pope from the US': 'Pope Leo XIV',
  'The Winter Olympics in Milan and Cortina': '2026 Winter Olympics',
  'The first World Cup with 48 teams, in the US, Canada and Mexico': '2026 FIFA World Cup',
};

export interface BigEvent extends Sensation {
  /** English Wikipedia article title, for the picture and the details. */
  wiki: string;
}

/**
 * The next big event after the destination date ("YYYY-MM-DD"), up to today:
 * the first entry with an article on the list, by the same month rule as
 * sensationsSince. Null when nothing big comes after the date any more.
 */
export function nextBigEvent(date: string, today: Date = new Date()): BigEvent | null {
  const y = Number(date.slice(0, 4));
  const m = Number(date.slice(5, 7));
  if (!y || !m) return null;
  const from = monthIndex(y, m);
  const to = monthIndex(today.getFullYear(), today.getMonth() + 1);
  const lang = isGerman ? 'de' : 'en';
  const row = ROWS.find(([ry, rm, , en, , only]) => {
    const at = monthIndex(ry, rm);
    return at > from && at <= to && (!only || only === lang) && !!BIG[en];
  });
  if (!row) return null;
  const [year, month, emoji, en, de] = row;
  return { year, month, emoji, text: isGerman ? de : en, wiki: BIG[en] };
}

/** "Nov 1989" / "Nov. 1989" */
export function monthLabel(s: Sensation): string {
  return new Date(s.year, s.month - 1, 15).toLocaleDateString(LOCALE, { month: 'short', year: 'numeric' });
}

/**
 * Everything on the list from one year, in list order, for the given
 * language (default: the app's). The year riddle (lib/yearRiddle.ts) takes
 * its hints from here.
 */
export function sensationsOfYear(year: number, lang: 'en' | 'de' = isGerman ? 'de' : 'en'): Sensation[] {
  return ROWS.filter(([ry, , , , , only]) => ry === year && (!only || only === lang)).map(([y, month, emoji, en, de]) => ({
    year: y,
    month,
    emoji,
    text: lang === 'de' ? de : en,
  }));
}
