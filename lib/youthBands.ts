import { useSyncExternalStore } from 'react';
import { tr } from './i18n';

// What one listened to in one's youth: asked once, as one leaves the house (Marco,
// 2027-01-02: "beim Verlassen des Hauses initial gefragt werden welche Musikgenres in der
// Jugend am liebsten gehört wurden … Auflistung der bands die in Frage kommen"). First the
// genres, then the bands of those genres that were around in one's youth
// (components/MusicAsk.tsx); songs of the chosen ones play on the street
// (lib/streetSongs.ts).

/** Band, and the years in which one listened to it; no end: a classic ever since. */
type Band = [string, number, number?];
export interface Genre { id: string; icon: string; en: string; de: string; bands: Band[] }

export const GENRES: Genre[] = [
  { id: 'emo', icon: '🖤', en: 'Emocore', de: 'Emocore', bands: [['Silverstein', 2003], ['My Chemical Romance', 2002], ['The Used', 2002], ['Taking Back Sunday', 2002], ['Hawthorne Heights', 2004], ['Senses Fail', 2002], ['Story of the Year', 2003], ['Funeral for a Friend', 2003], ['Underoath', 2002], ['Alexisonfire', 2002], ['Thursday', 2001], ['Finch', 2002], ['From First to Last', 2004], ['Escape the Fate', 2006], ['Saosin', 2003], ['Thrice', 2000], ['Aiden', 2004], ['Jimmy Eat World', 1999], ['Dashboard Confessional', 2000], ['Brand New', 2001], ['A Day to Remember', 2007], ['Pierce the Veil', 2007], ['Sleeping With Sirens', 2010], ['Fugazi', 1988, 2003], ['Sunny Day Real Estate', 1994, 2001]] },
  { id: 'melodeath', icon: '⚔️', en: 'Melodic Death Metal', de: 'Melodic Death Metal', bands: [['Scar Symmetry', 2005], ['Solution .45', 2010], ['Miseration', 2007], ['In Flames', 1994], ['Soilwork', 1998], ['Dark Tranquillity', 1993], ['At the Gates', 1992], ['Arch Enemy', 1996], ['Children of Bodom', 1997], ['Amon Amarth', 1998], ['Insomnium', 2002], ['Sonic Syndicate', 2005, 2014], ['Mercenary', 2002], ['Kalmah', 2000], ['Norther', 2002, 2012], ['Hypocrisy', 1992], ['The Black Dahlia Murder', 2003], ['Omnium Gatherum', 2003], ['Disarmonia Mundi', 2004], ['Dethklok', 2007], ['Carcass', 1988], ['Be’lakor', 2007]] },
  { id: 'metal', icon: '🤘', en: 'Heavy Metal', de: 'Heavy Metal', bands: [['Slipknot', 1999], ['Metallica', 1983], ['Iron Maiden', 1980], ['Judas Priest', 1976], ['Black Sabbath', 1970], ['Megadeth', 1986], ['Slayer', 1984], ['Pantera', 1990], ['Motörhead', 1977], ['Ozzy Osbourne', 1980], ['Dio', 1983], ['Manowar', 1982], ['Helloween', 1985], ['Accept', 1981], ['Saxon', 1980], ['Blind Guardian', 1990], ['Sepultura', 1989], ['Machine Head', 1994], ['Lamb of God', 2003], ['Volbeat', 2005], ['Disturbed', 2000], ['Five Finger Death Punch', 2007], ['Trivium', 2005], ['Hammerfall', 1997], ['Nightwish', 1998], ['Rammstein', 1995], ['Ghost', 2010]] },
  { id: 'rock', icon: '🎸', en: 'Rock', de: 'Rock', bands: [['Stone Sour', 2002], ['Corey Taylor', 2020], ['Foo Fighters', 1995], ['Nickelback', 2001], ['3 Doors Down', 2000], ['Creed', 1997], ['Alter Bridge', 2004], ['Shinedown', 2003], ['Three Days Grace', 2003], ['Breaking Benjamin', 2002], ['Seether', 2002], ['Queens of the Stone Age', 2000], ['AC/DC', 1975], ['Guns N’ Roses', 1987], ['Bon Jovi', 1984], ['Aerosmith', 1973], ['Queen', 1973], ['Led Zeppelin', 1969], ['Deep Purple', 1968], ['Pink Floyd', 1967], ['The Rolling Stones', 1963], ['The Who', 1965, 1985], ['The Doors', 1967, 1980], ['Dire Straits', 1978, 1995], ['Status Quo', 1968, 1995], ['Scorpions', 1975], ['Kiss', 1974], ['U2', 1980], ['Red Hot Chili Peppers', 1989], ['Die Toten Hosen', 1983], ['Die Ärzte', 1983]] },
  { id: 'metalcore', icon: '💥', en: 'Metalcore', de: 'Metalcore', bands: [['Killswitch Engage', 2002], ['As I Lay Dying', 2003], ['Bullet for My Valentine', 2005], ['Atreyu', 2002], ['All That Remains', 2004], ['August Burns Red', 2005], ['Parkway Drive', 2005], ['Caliban', 2001], ['Heaven Shall Burn', 2002], ['Bring Me the Horizon', 2006], ['Avenged Sevenfold', 2001], ['Architects', 2007], ['Asking Alexandria', 2009], ['The Devil Wears Prada', 2006], ['Unearth', 2004], ['Shadows Fall', 2002, 2014]] },
  { id: 'numetal', icon: '🧢', en: 'Nu Metal', de: 'Nu Metal', bands: [['Korn', 1994], ['Limp Bizkit', 1997], ['Linkin Park', 2000], ['Slipknot', 1999], ['System of a Down', 1998], ['Papa Roach', 2000], ['Deftones', 1995], ['P.O.D.', 1999, 2008], ['Mudvayne', 2000, 2010], ['Static-X', 1999, 2010], ['Drowning Pool', 2001, 2012], ['Evanescence', 2003], ['Godsmack', 1998], ['Staind', 1999], ['Crazy Town', 1999, 2004], ['Guano Apes', 1997, 2006]] },
  { id: 'punk', icon: '🧷', en: 'Punk & pop punk', de: 'Punk & Pop-Punk', bands: [['Green Day', 1994], ['Blink-182', 1997], ['The Offspring', 1994], ['Sum 41', 2000], ['Good Charlotte', 2001], ['Simple Plan', 2002], ['Fall Out Boy', 2003], ['Paramore', 2005], ['Yellowcard', 2003], ['New Found Glory', 2000], ['Rise Against', 2003], ['Bad Religion', 1982], ['NOFX', 1988], ['Billy Talent', 2003], ['Ramones', 1976], ['Sex Pistols', 1976, 1990], ['The Clash', 1977, 1990], ['Die Toten Hosen', 1983], ['Die Ärzte', 1983], ['WIZO', 1991, 2005], ['Beatsteaks', 2002]] },
  { id: 'grunge', icon: '🧥', en: 'Grunge & alternative', de: 'Grunge & Alternative', bands: [['Nirvana', 1989], ['Pearl Jam', 1991], ['Soundgarden', 1989], ['Alice in Chains', 1990], ['Stone Temple Pilots', 1992], ['The Smashing Pumpkins', 1991], ['Radiohead', 1993], ['Placebo', 1996], ['Rage Against the Machine', 1992], ['Faith No More', 1989], ['R.E.M.', 1987], ['The Cure', 1980], ['Bush', 1994, 2005], ['Hole', 1994, 2002], ['Muse', 1999]] },
  { id: 'indie', icon: '🎧', en: 'Indie & Britpop', de: 'Indie & Britpop', bands: [['Oasis', 1994], ['Blur', 1991], ['Pulp', 1994, 2003], ['The Verve', 1995, 2009], ['Arctic Monkeys', 2005], ['The Killers', 2004], ['Franz Ferdinand', 2004], ['Bloc Party', 2005], ['The Strokes', 2001], ['Kings of Leon', 2003], ['Coldplay', 2000], ['The Smiths', 1983], ['Wir sind Helden', 2003, 2012], ['Tocotronic', 1995], ['Kraftklub', 2011], ['Mumford & Sons', 2009]] },
  { id: 'pop', icon: '🎤', en: 'Pop', de: 'Pop', bands: [['Michael Jackson', 1979], ['Madonna', 1983], ['ABBA', 1974], ['Whitney Houston', 1985], ['Prince', 1982], ['a-ha', 1985, 1995], ['Roxette', 1988, 2002], ['Phil Collins', 1981, 2000], ['Robbie Williams', 1997], ['Britney Spears', 1998], ['Christina Aguilera', 1999], ['Shakira', 2001], ['Rihanna', 2005], ['Lady Gaga', 2008], ['Katy Perry', 2008], ['Adele', 2008], ['Bruno Mars', 2010], ['Ed Sheeran', 2011], ['Taylor Swift', 2008], ['The Beatles', 1962], ['Bee Gees', 1967, 1990]] },
  { id: 'boygroups', icon: '🕺', en: 'Boy & girl groups', de: 'Boy- & Girlgroups', bands: [['Backstreet Boys', 1995], ['Take That', 1991], ['*NSYNC', 1997, 2003], ['Spice Girls', 1996, 2002], ['Westlife', 1999, 2012], ['Boyzone', 1994, 2002], ['East 17', 1992, 1999], ['New Kids on the Block', 1988, 1996], ['No Angels', 2001, 2009], ['Destiny’s Child', 1998, 2006], ['Monrose', 2006, 2011], ['US5', 2005, 2010], ['One Direction', 2011, 2018], ['Tic Tac Toe', 1995, 2003], ['The Kelly Family', 1994, 2004]] },
  { id: 'hiphop', icon: '🎙️', en: 'Hip-hop', de: 'Hip-Hop', bands: [['Eminem', 1999], ['2Pac', 1991], ['The Notorious B.I.G.', 1994], ['Dr. Dre', 1992], ['Snoop Dogg', 1993], ['50 Cent', 2003], ['Jay-Z', 1996], ['Wu-Tang Clan', 1993], ['Cypress Hill', 1991], ['Run-D.M.C.', 1984, 2000], ['Public Enemy', 1987, 1999], ['Beastie Boys', 1986], ['OutKast', 1996, 2008], ['Kanye West', 2004], ['Lil Wayne', 2004], ['Nelly', 2000, 2010], ['Kendrick Lamar', 2012], ['Drake', 2010]] },
  { id: 'deutschrap', icon: '🎚️', en: 'German rap', de: 'Deutschrap', bands: [['Die Fantastischen Vier', 1992], ['Fettes Brot', 1995], ['Absolute Beginner', 1996], ['Samy Deluxe', 2000], ['Freundeskreis', 1997, 2003], ['Sido', 2004], ['Bushido', 2003], ['Kool Savas', 2001], ['Deichkind', 2000], ['Peter Fox', 2008], ['Casper', 2011], ['Marteria', 2010], ['Cro', 2012], ['K.I.Z', 2007], ['Haftbefehl', 2010], ['Apache 207', 2019]] },
  { id: 'rnb', icon: '💜', en: 'Soul & R&B', de: 'Soul & R&B', bands: [['Stevie Wonder', 1966], ['Marvin Gaye', 1964], ['Aretha Franklin', 1967], ['Diana Ross', 1970, 1990], ['Usher', 1997], ['Alicia Keys', 2001], ['Beyoncé', 2003], ['TLC', 1992, 2003], ['Mary J. Blige', 1992], ['Boyz II Men', 1991, 2002], ['Aaliyah', 1994, 2005], ['Ne-Yo', 2006], ['Amy Winehouse', 2003], ['Seal', 1990, 2005]] },
  { id: 'dance', icon: '🪩', en: 'Eurodance', de: 'Eurodance', bands: [['Scooter', 1994], ['Snap!', 1990, 1999], ['Dr. Alban', 1990, 1999], ['2 Unlimited', 1991, 1999], ['Culture Beat', 1993, 1999], ['Haddaway', 1993, 1999], ['Masterboy', 1993, 1999], ['Mr. President', 1995, 2001], ['DJ BoBo', 1993, 2004], ['La Bouche', 1994, 2000], ['Ace of Base', 1992, 2002], ['Eiffel 65', 1999, 2004], ['Cascada', 2005, 2012], ['Vengaboys', 1998, 2003], ['Groove Coverage', 2002, 2008]] },
  { id: 'techno', icon: '🔊', en: 'Techno, house & trance', de: 'Techno, House & Trance', bands: [['The Prodigy', 1992], ['Daft Punk', 1996], ['Faithless', 1996, 2011], ['The Chemical Brothers', 1995], ['Paul van Dyk', 1996], ['ATB', 1999], ['Tiësto', 2001], ['WestBam', 1990, 2005], ['Marusha', 1994, 2000], ['Sven Väth', 1992], ['Paul Kalkbrenner', 2004], ['David Guetta', 2004], ['Avicii', 2011], ['Kraftwerk', 1974], ['Underworld', 1994, 2008]] },
  { id: 'wave', icon: '🎹', en: 'Synth pop, new wave & NDW', de: 'Synthie-Pop, Wave & NDW', bands: [['Depeche Mode', 1981], ['Duran Duran', 1982, 1996], ['Eurythmics', 1983, 1992], ['Pet Shop Boys', 1985], ['Tears for Fears', 1983, 1993], ['New Order', 1983, 1995], ['Alphaville', 1984, 1992], ['Modern Talking', 1984, 2003], ['Nena', 1983], ['Falco', 1982, 1999], ['Trio', 1981, 1987], ['Ideal', 1980, 1985], ['Spider Murphy Gang', 1981, 1990], ['Hubert Kah', 1982, 1990], ['Extrabreit', 1981, 1988]] },
  { id: 'disco', icon: '✨', en: 'Disco & funk', de: 'Disco & Funk', bands: [['Bee Gees', 1975, 1985], ['Donna Summer', 1975, 1985], ['Boney M.', 1976, 1986], ['Chic', 1977, 1984], ['Earth, Wind & Fire', 1974, 1988], ['Gloria Gaynor', 1974, 1985], ['Village People', 1977, 1985], ['Kool & The Gang', 1974, 1988], ['KC and the Sunshine Band', 1975, 1984], ['Jamiroquai', 1993, 2010]] },
  { id: 'schlager', icon: '🌹', en: 'Schlager', de: 'Schlager', bands: [['Udo Jürgens', 1966], ['Roland Kaiser', 1980], ['Howard Carpendale', 1970], ['Wolfgang Petry', 1985, 2006], ['Matthias Reim', 1990], ['Andrea Berg', 2001], ['Helene Fischer', 2007], ['Peter Maffay', 1970], ['Marianne Rosenberg', 1971, 1990], ['Nicole', 1981, 1995], ['Roy Black', 1966, 1985], ['Peter Alexander', 1956, 1985]] },
  { id: 'rocknroll', icon: '🛼', en: 'Rock ’n’ roll', de: 'Rock ’n’ Roll', bands: [['Elvis Presley', 1955, 1977], ['Chuck Berry', 1955, 1970], ['Little Richard', 1955, 1970], ['Buddy Holly', 1957, 1968], ['Jerry Lee Lewis', 1957, 1970], ['Bill Haley & His Comets', 1954, 1968], ['The Everly Brothers', 1957, 1968], ['Peter Kraus', 1956, 1966]] },
];

export const genreName = (g: Genre) => tr(g.en, g.de);

/** The years of one's youth, 12 to 20; null while the year of birth is unknown. */
export const youthYears = (birthYear: number | null): [number, number] | null => (birthYear ? [birthYear + 12, birthYear + 20] : null);
const fits = ([, from, to = 2100]: Band, y: [number, number] | null) => !y || (from <= y[1] && to >= y[0]);
/** The bands of a genre one could have listened to then. */
export const bandsOf = (g: Genre, birthYear: number | null) => g.bands.filter((b) => fits(b, youthYears(birthYear))).map(([name]) => name);
/** Genres with at least three bands of those years. */
export const genresFor = (birthYear: number | null) => GENRES.filter((g) => bandsOf(g, birthYear).length > 2);

export interface YouthMusic {
  genres: string[];
  /** Genres of the visitor's own words. */
  ownGenres: string[];
  bands: string[];
}
const KEY = 'retromind.youthMusic';
const listeners = new Set<() => void>();
let raw: string | null = null;
let value: YouthMusic | null = null;
/** What was chosen; null: never asked. Skipped: nothing in it. Read anew, as it may come from another device. */
export function youthMusic(): YouthMusic | null {
  let now: string | null = null;
  try {
    now = localStorage.getItem(KEY);
  } catch {
    return value;
  }
  if (now === raw) return value;
  raw = now;
  try {
    const v = JSON.parse(now ?? 'null');
    const list = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : []);
    value = v && typeof v === 'object' ? { genres: list(v.genres), ownGenres: list(v.ownGenres), bands: list(v.bands) } : null;
  } catch {
    value = null;
  }
  return value;
}
export function saveYouthMusic(v: YouthMusic) {
  value = v;
  raw = JSON.stringify(v);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    raw = null; // for this visit only
  }
  listeners.forEach((l) => l());
}
export const useYouthMusic = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, youthMusic, () => null);
