import { useSyncExternalStore } from 'react';

// What one watched on TV back then: asked once, as one goes to the TV of the Stube for the
// first time (Marco, 2027-01-02: "TV Sendungen von früher … Umfrage: Sender, Darauf
// Sendungen"). First the stations, then what ran on them in one's childhood and youth
// (components/TvAsk.tsx); the chosen shows become programmes of the TV
// (components/StubeTv.tsx). The German stations in both languages, since that is what the
// guests grew up with.

/** Show, and the years in which it ran there, reruns included; no end: it still does, or did for long. */
type Show = [string, number, number?];
export interface Station { id: string; icon: string; name: string; shows: Show[] }

export const STATIONS: Station[] = [
  { id: 'superrtl', icon: '🌈', name: 'Super RTL', shows: [['SpongeBob Schwammkopf', 2002, 2009], ['Cosmo & Wanda', 2003, 2012], ['Kim Possible', 2003, 2010], ['Typisch Andy!', 2002, 2010], ['Jimmy Neutron', 2003, 2009], ['Hey Arnold!', 1997, 2008], ['CatDog', 1999, 2007], ['Rockos modernes Leben', 1998, 2005], ['Doug', 1998, 2004], ['Die Biber Brüder', 1998, 2005], ['Oggy und die Kakerlaken', 1999, 2012], ['Disneys Große Pause', 1998, 2007], ['Mighty Ducks', 1998, 2003], ['Weihnachtsmann & Co. KG', 1997], ['Disneys Gummibärenbande', 1995, 2005], ['DuckTales', 1995, 2007], ['Goofy und Max', 1995, 2004], ['Gargoyles', 1996, 2003], ['Chip und Chap', 1995, 2005], ['Darkwing Duck', 1996, 2005], ['Lilo & Stitch', 2004, 2011], ['Disneys Pepper Ann', 1999, 2005], ['Disneys Fillmore', 2003, 2009], ['American Dragon', 2006, 2012], ['Phineas und Ferb', 2008, 2014], ['Hannah Montana', 2007, 2013], ['Ninjago', 2011], ['Toggo TV', 2002, 2012], ['Art Attack', 1998, 2009], ['Super Toy Club', 1998, 2006], ['WOW – Die Entdeckerzone', 2002, 2014], ['Woozle Goozle', 2013], ['Bob der Baumeister', 2000, 2015], ['Thomas und seine Freunde', 2000, 2018], ['Dora', 2003, 2012], ['Die Dinos', 1995, 2004], ['Clarissa', 1998, 2003], ['Mini Playback Show', 1995, 2000], ['Mr. Bean', 2002, 2014], ['Upps! – Die Pannenshow', 2002], ['Li-La-Launebär', 1995, 1997], ['Peter Steiners Theaterstadl', 1995, 2005]] },
  { id: 'rtl2', icon: '⚡', name: 'RTL II', shows: [['Dragon Ball', 1999, 2012], ['Dragon Ball Z', 2001, 2012], ['Dragon Ball GT', 2006, 2012], ['Pokémon', 1999, 2013], ['Digimon', 2000, 2010], ['One Piece', 2003, 2013], ['Naruto', 2006, 2013], ['Detektiv Conan', 2002, 2007], ['Yu-Gi-Oh!', 2003, 2013], ['Yu-Gi-Oh! GX', 2006, 2012], ['Sailor Moon', 1997, 2004], ['InuYasha', 2003, 2007], ['Ranma ½', 2002, 2006], ['Shin Chan', 2002, 2009], ['Beyblade', 2004, 2012], ['Shaman King', 2006, 2009], ['Dr. Slump', 2002, 2006], ['Monster Rancher', 2001, 2005], ['Flint Hammerhead', 2001, 2005], ['Jeanne, die Kamikaze-Diebin', 2001, 2006], ['DoReMi', 2001, 2007], ['Wedding Peach', 2001, 2005], ['Hamtaro', 2002, 2006], ['Duel Masters', 2004, 2007], ['MegaMan NT Warrior', 2004, 2007], ['Pretty Cure', 2005, 2008], ['Dinosaur King', 2008, 2011], ['Die Kickers', 1994, 2005], ['Mila Superstar', 1993, 2004], ['Captain Tsubasa – Die tollen Fußballstars', 1995, 2004], ['Saber Rider & The Star Sheriffs', 1994, 2002], ['Lady Oscar', 1994, 2001], ['Missis Jo und ihre fröhliche Familie', 1996, 2003], ['Z wie Zorro', 1995, 2001], ['Calimero', 1995, 2002], ['Big Brother', 2000, 2015], ['Popstars', 2000, 2001], ['Stargate', 1999, 2010], ['24', 2003, 2009], ['Frauentausch', 2003], ['Grip – Das Motormagazin', 2007], ['Die Geissens', 2011], ['Berlin – Tag & Nacht', 2011], ['Die Kochprofis', 2005, 2015], ['Heroes', 2007, 2011], ['King of Queens', 2001, 2012]] },
  { id: 'rtl', icon: '🔴', name: 'RTL', shows: [['Gute Zeiten, schlechte Zeiten', 1992], ['Alarm für Cobra 11', 1996], ['Wer wird Millionär?', 1999], ['Deutschland sucht den Superstar', 2002], ['Ich bin ein Star – Holt mich hier raus!', 2004], ['Die ultimative Chart Show', 2003], ['Unter uns', 1994], ['Alles was zählt', 2006], ['Ritas Welt', 1999, 2006], ['Die Camper', 1997, 2007], ['Das Amt', 1997, 2005], ['Nikola', 1997, 2007], ['Mein Leben & Ich', 2001, 2010], ['RTL Samstag Nacht', 1993, 1998], ['Freitag Nacht News', 1999, 2006], ['Der Clown', 1998, 2003], ['Medicopter 117', 1998, 2007], ['CSI: Miami', 2004, 2013], ['Dr. House', 2006, 2013], ['Monk', 2004, 2011], ['Die Super Nanny', 2004, 2011], ['Raus aus den Schulden', 2007, 2015], ['Bauer sucht Frau', 2005], ['Power Rangers', 1994, 2003], ['Li-La-Launebär', 1988, 1994], ['Knight Rider', 1985, 1998], ['Das A-Team', 1987, 1998], ['Ein Colt für alle Fälle', 1989, 1998], ['Eine schrecklich nette Familie', 1992, 1996], ['Wer ist hier der Boss?', 1992, 1997], ['Columbo', 1991, 2003], ['Beverly Hills, 90210', 1992, 2001], ['Melrose Place', 1994, 2000], ['Hercules', 1995, 2002], ['Xena', 1996, 2002], ['Der Preis ist heiß', 1989, 1997], ['Tutti Frutti', 1990, 1993], ['Alles Nichts Oder?!', 1988, 1992], ['Mini Playback Show', 1990, 1998], ['Traumhochzeit', 1992, 2000], ['Die 100.000 Mark Show', 1993, 2000], ['Hans Meiser', 1992, 2001], ['Bärbel Schäfer', 1995, 2002], ['Springfield Story', 1987, 1999], ['Formel 1', 1991, 2020], ['Hör mal, wer da hämmert', 1996, 2006], ['South Park', 1999, 2003], ['Prison Break', 2007, 2010]] },
  { id: 'pro7', icon: '7️⃣', name: 'ProSieben', shows: [['Die Simpsons', 1994], ['Futurama', 2000, 2015], ['TV total', 1999], ['Galileo', 1998], ['Scrubs', 2003, 2012], ['How I Met Your Mother', 2008, 2018], ['The Big Bang Theory', 2009], ['Two and a Half Men', 2005, 2018], ['Malcolm mittendrin', 2001, 2010], ['American Dad', 2006, 2018], ['Family Guy', 2002, 2018], ['Charmed', 1999, 2010], ['Buffy – Im Bann der Dämonen', 1998, 2006], ['Angel – Jäger der Finsternis', 2001, 2006], ['Akte X', 1994, 2003], ['Lost', 2005, 2010], ['Supernatural', 2007, 2018], ['Desperate Housewives', 2005, 2012], ['Grey’s Anatomy', 2006], ['Germany’s Next Topmodel', 2006], ['Popstars', 2003, 2015], ['Schlag den Raab', 2006, 2015], ['Wok-WM', 2003, 2015], ['Bullyparade', 1997, 2002], ['Switch reloaded', 2007, 2012], ['Stromberg', 2004, 2012], ['Quatsch Comedy Club', 1997, 2010], ['Kalkofes Mattscheibe', 2003, 2008], ['Joko & Klaas: Circus HalliGalli', 2013, 2017], ['taff', 1995], ['Arabella', 1994, 2004], ['Andreas Türck', 1998, 2002], ['Emergency Room', 1995, 2008], ['Eine schrecklich nette Familie', 1996, 2003], ['Alf', 1993, 2002], ['Roseanne', 1990, 2000], ['Bill Cosby Show', 1989, 1999], ['Parker Lewis', 1991, 1998], ['MacGyver', 1991, 1998], ['Animaniacs', 1995, 2002], ['Pinky und der Brain', 1996, 2003], ['Familie Feuerstein', 1990, 2000], ['Batman', 1994, 2001], ['Babylon 5', 1995, 2002]] },
  { id: 'sat1', icon: '🔵', name: 'Sat.1', shows: [['Navy CIS', 2005], ['Die Harald Schmidt Show', 1995, 2003], ['ran – Bundesliga', 1992, 2003], ['Die Wochenshow', 1996, 2002], ['Genial daneben', 2003, 2011], ['Schillerstraße', 2004, 2011], ['Ladykracher', 2002, 2013], ['Sechserpack', 2003, 2010], ['Was guckst du?!', 2001, 2005], ['Richterin Barbara Salesch', 1999, 2012], ['Richter Alexander Hold', 2001, 2013], ['Lenßen & Partner', 2003, 2009], ['Niedrig und Kuhnt', 2003, 2013], ['K11 – Kommissare im Einsatz', 2003, 2014], ['Verliebt in Berlin', 2005, 2007], ['Edel & Starck', 2002, 2005], ['Der letzte Bulle', 2010, 2014], ['Danni Lowinski', 2010, 2014], ['Wolffs Revier', 1992, 2006], ['Der Bulle von Tölz', 1996, 2009], ['Kommissar Rex', 1994, 2008], ['Für alle Fälle Stefanie', 1995, 2005], ['Star Trek: The Next Generation', 1994, 2003], ['Raumschiff Voyager', 1996, 2003], ['Deep Space Nine', 1994, 2002], ['Glücksrad', 1988, 1998], ['Geh aufs Ganze!', 1992, 2003], ['Bube, Dame, Hörig', 1996, 2000], ['Herzblatt', 1998, 2005], ['Britt', 2001, 2013], ['Vera am Mittag', 1996, 2006], ['Zack! Comedy nach Maß', 2006, 2009], ['Kerner', 1998, 2001], ['The Voice of Germany', 2011], ['Promi Big Brother', 2013]] },
  { id: 'kabel1', icon: '🟠', name: 'kabel eins', shows: [['King of Queens', 2005, 2018], ['Eine schrecklich nette Familie', 2000, 2014], ['Hör mal, wer da hämmert', 2002, 2014], ['Alle lieben Raymond', 2006, 2013], ['Star Trek', 1999, 2012], ['Abenteuer Auto', 1999, 2014], ['Abenteuer Leben', 2000], ['Rosins Restaurants', 2009], ['Mein Lokal, dein Lokal', 2013], ['Cold Case', 2005, 2013], ['Ghost Whisperer', 2007, 2014], ['Bonanza', 1995, 2008], ['Unsere kleine Farm', 1995, 2010], ['Die Waltons', 1995, 2008], ['Bill Cosby Show', 1997, 2005], ['Familie Feuerstein', 1997, 2007], ['Tom und Jerry', 1999, 2008], ['Bugs Bunny', 1999, 2007], ['Glücksrad', 1998, 2002], ['Hugo', 1994, 1998]] },
  { id: 'vox', icon: '🎈', name: 'VOX', shows: [['Das perfekte Dinner', 2006], ['Goodbye Deutschland!', 2006], ['Auto Mobil', 1995], ['Ally McBeal', 1998, 2004], ['Gilmore Girls', 2004, 2010], ['Die Höhle der Löwen', 2014], ['Shopping Queen', 2012], ['Sing meinen Song', 2014], ['CSI – Den Tätern auf der Spur', 2001, 2014], ['Criminal Intent', 2004, 2014], ['Hautnah – Die Tierklinik', 1998, 2009], ['hundkatzemaus', 2001], ['Wildes Wohnzimmer', 2003, 2009], ['Spiegel TV', 1993, 2014], ['McLeods Töchter', 2005, 2012], ['Der Hundeprofi', 2008], ['Kochduell', 1997, 2005], ['Neon Genesis Evangelion', 2000, 2003]] },
  { id: 'kika', icon: '🐘', name: 'KiKA', shows: [['Schloss Einstein', 1998], ['Bernd das Brot', 2000], ['Tabaluga tivi', 1997, 2011], ['Die Sendung mit der Maus', 1997], ['logo!', 1997], ['Löwenzahn', 1997], ['Unser Sandmännchen', 1997], ['KIKA Live', 2003], ['Wissen macht Ah!', 2001], ['Die Pfefferkörner', 1999], ['Siebenstein', 1997, 2015], ['Teletubbies', 1999, 2009], ['1, 2 oder 3', 1997], ['Beutolomäus', 1999, 2014], ['Tigerenten Club', 1997], ['H2O – Plötzlich Meerjungfrau', 2007, 2014], ['Chi Rho', 1999, 2004], ['Au Schwarte!', 1999, 2008], ['Flipper & Lopaka', 1999, 2012], ['Briefe von Felix', 2002, 2012], ['Jim Knopf', 1999, 2008], ['Pingu', 1997, 2008], ['Shaun das Schaf', 2007], ['Dein Song', 2008], ['Dragon Hunters', 2006, 2012], ['Yakari', 2008]] },
  { id: 'nick', icon: '🟧', name: 'Nickelodeon / NICK', shows: [['SpongeBob Schwammkopf', 2005], ['iCarly', 2008, 2018], ['Drake & Josh', 2005, 2014], ['Zoey 101', 2005, 2013], ['Avatar – Der Herr der Elemente', 2006, 2015], ['Danny Phantom', 2005, 2012], ['Ned’s ultimativer Schulwahnsinn', 2005, 2012], ['Victorious', 2010, 2018], ['Big Time Rush', 2010, 2016], ['Cosmo & Wanda', 2005, 2018], ['Jimmy Neutron', 2005, 2012], ['Die Pinguine aus Madagascar', 2009, 2017], ['Dora', 2005, 2018], ['Rugrats', 1995, 2010], ['Hey Arnold!', 1997, 2012], ['Aaahh!!! Monster', 1996, 1998], ['Rockos modernes Leben', 1995, 1998], ['Ren & Stimpy', 1995, 1998], ['Clarissa', 1995, 1998], ['Doug', 1995, 1998], ['Kenan & Kel', 1997, 2008]] },
  { id: 'ard', icon: '1️⃣', name: 'Das Erste / ARD', shows: [['Die Sendung mit der Maus', 1971], ['Tigerenten Club', 1996], ['Disney Club', 1991, 2001], ['Marienhof', 1992, 2011], ['Verbotene Liebe', 1995, 2015], ['Tatort', 1970], ['Sportschau', 1961], ['Lindenstraße', 1985, 2020], ['Großstadtrevier', 1986], ['In aller Freundschaft', 1998], ['Türkisch für Anfänger', 2006, 2010], ['Berlin, Berlin', 2002, 2005], ['Verstehen Sie Spaß?', 1980], ['Herzblatt', 1987, 1998], ['Musikantenstadl', 1983, 2015], ['Der Fahnder', 1985, 2001], ['Käpt’n Blaubär Club', 1993, 2001], ['Sesamstraße', 1973, 2005], ['Augsburger Puppenkiste', 1953, 1997], ['Pan Tau', 1970, 1995], ['Meister Eder und sein Pumuckl', 1982, 1999], ['Plumpaquatsch', 1972, 1977], ['Fury', 1958, 1975], ['Lassie', 1958, 1985], ['Dallas', 1981, 1991], ['Magnum', 1984, 1991], ['Beat-Club', 1965, 1972], ['Musikladen', 1972, 1984], ['Formel Eins', 1983, 1990], ['Am laufenden Band', 1974, 1979], ['Einer wird gewinnen', 1964, 1987], ['Auf Los geht’s los', 1977, 1986], ['Ein Herz und eine Seele', 1974, 1990], ['Spiel ohne Grenzen', 1965, 1980], ['Familie Hesselbach', 1960, 1970], ['Pippi Langstrumpf', 1971, 1990]] },
  { id: 'zdf', icon: '2️⃣', name: 'ZDF', shows: [['Wetten, dass..?', 1981, 2014], ['Löwenzahn', 1981], ['1, 2 oder 3', 1977], ['logo!', 1988], ['Siebenstein', 1988], ['pur+', 2005], ['Michel aus Lönneberga', 1980, 2010], ['Wickie und die starken Männer', 1974, 2005], ['Die Biene Maja', 1976, 2005], ['Heidi', 1977, 2005], ['Pinocchio', 1977, 1995], ['Sindbad', 1978, 1995], ['Nils Holgersson', 1981, 1998], ['Alice im Wunderland', 1984, 1998], ['Captain Future', 1980, 1985], ['Die Schlümpfe', 1983, 1995], ['Die Fraggles', 1983, 1992], ['Es war einmal … das Leben', 1990, 2000], ['Küstenwache', 1997, 2016], ['Achterbahn', 1992, 2002], ['Das Traumschiff', 1981], ['Derrick', 1974, 1998], ['Der Alte', 1977], ['Ein Fall für Zwei', 1981], ['SOKO 5113', 1978, 2020], ['Aktenzeichen XY … ungelöst', 1967], ['Die Schwarzwaldklinik', 1985, 1995], ['Diese Drombuschs', 1983, 1995], ['Forsthaus Falkenau', 1989, 2013], ['ALF', 1988, 1993], ['Ein Colt für alle Fälle', 1983, 1988], ['Der Denver-Clan', 1983, 1993], ['Raumschiff Enterprise', 1972, 1988], ['Die Straßen von San Francisco', 1974, 1985], ['Bonanza', 1967, 1980], ['ZDF-Hitparade', 1969, 2000], ['disco', 1971, 1982], ['Dalli Dalli', 1971, 1986], ['Der große Preis', 1974, 1993], ['Die Pyramide', 1979, 1994], ['Ronny’s Pop Show', 1982, 1988], ['Neues aus der Anstalt', 2007, 2013], ['heute-show', 2009], ['Pippi Langstrumpf', 1980, 2012], ['Flipper', 1966, 1988], ['Daktari', 1969, 1985], ['Die Simpsons', 1991, 1994], ['Raumschiff Enterprise – Das nächste Jahrhundert', 1990, 1994]] },
  { id: 'viva', icon: '🎶', name: 'VIVA', shows: [['Interaktiv', 1995, 2006], ['VIVA Top 100', 1995, 2018], ['Get the Clip', 2003, 2011], ['Fast Forward', 1998, 2004], ['Was geht ab?', 1997, 2004], ['Club Rotation', 1997, 2005], ['Wordcup', 1996, 2003], ['Comet', 1995, 2011], ['Zelluloid', 1997, 2003]] },
  { id: 'mtv', icon: '📼', name: 'MTV', shows: [['Jackass', 2000, 2010], ['Pimp My Ride', 2004, 2012], ['TRL – Total Request Live', 2001, 2011], ['Celebrity Deathmatch', 1998, 2008], ['Beavis and Butt-Head', 1993, 2005], ['Viva La Bam', 2004, 2010], ['Wildboyz', 2003, 2010], ['Dismissed', 2002, 2007], ['Room Raiders', 2004, 2010], ['Date My Mom', 2005, 2010], ['Next', 2006, 2011], ['Punk’d', 2003, 2011], ['MTV Cribs', 2001, 2012], ['The Osbournes', 2002, 2007], ['Newlyweds', 2003, 2007], ['My Super Sweet 16', 2005, 2012], ['MTV Made', 2003, 2011], ['Dirty Sanchez', 2003, 2009], ['Unter Ulmen', 2002, 2004], ['MTV Masters', 1999, 2009], ['MTV Unplugged', 1990, 2018], ['Headbangers Ball', 1988, 2003], ['Yo! MTV Raps', 1988, 1999], ['MTV’s Most Wanted', 1992, 1996], ['Daria', 1997, 2005], ['South Park', 2004, 2008], ['Game One', 2006, 2011], ['Jersey Shore', 2010, 2014], ['Cowboy Bebop', 2003, 2006]] },
  { id: 'giga', icon: '🎮', name: 'NBC Europe / GIGA', shows: [['GIGA', 1998, 2006], ['GIGA Games', 1999, 2009], ['Late Night with Conan O’Brien', 1994, 2008], ['The Tonight Show with Jay Leno', 1993, 2004]] },
  { id: 'dsf', icon: '⚽', name: 'DSF / Eurosport', shows: [['Doppelpass', 1995], ['Takeshi’s Castle', 1999, 2008], ['Wrestling', 1993, 2012], ['La Ola', 1993, 2001], ['Bundesliga Pur', 2000, 2017], ['Motorvision', 1998, 2012], ['American Gladiators', 1993, 1998], ['Darts-WM', 2004]] },
  { id: 'tele5', icon: '⭐', name: 'Tele 5', shows: [['Bim Bam Bino', 1988, 1992], ['Saber Rider', 1989, 1992], ['Hopp oder Top', 1990, 1992], ['Ruck Zuck', 1988, 1992], ['Star Trek', 2006], ['Kalkofes Mattscheibe', 2012], ['SchleFaZ', 2013, 2023], ['Stargate', 2009]] },
  { id: 'disney', icon: '🏰', name: 'Disney Channel', shows: [['Phineas und Ferb', 2014], ['Kim Possible', 2014], ['Hannah Montana', 2014, 2018], ['Violetta', 2014, 2018], ['Gravity Falls', 2014], ['Jessie', 2014, 2020], ['Micky Maus Wunderhaus', 2014], ['Soy Luna', 2016, 2020]] },
  { id: 'dff', icon: '📡', name: 'DDR-Fernsehen', shows: [['Unser Sandmännchen', 1959, 1991], ['Ein Kessel Buntes', 1972, 1991], ['Polizeiruf 110', 1971, 1991], ['Spuk unterm Riesenrad', 1979, 1991], ['Mach mit, mach’s nach, mach’s besser', 1964, 1991], ['Willi Schwabes Rumpelkammer', 1955, 1990], ['Aktuelle Kamera', 1952, 1990], ['Zur See', 1977, 1991], ['Archiv des Todes', 1980, 1991], ['rund', 1973, 1988], ['elf99', 1989, 1991]] },
];

/** The years of one's childhood and youth, 4 to 20; null while the year of birth is unknown. */
export const tvYears = (birthYear: number | null): [number, number] | null => (birthYear ? [birthYear + 4, birthYear + 20] : null);
const fits = ([, from, to = 2100]: Show, y: [number, number] | null) => !y || (from <= y[1] && to >= y[0]);
/** What one could have watched on a station then. */
export const showsOf = (s: Station, birthYear: number | null) => s.shows.filter((x) => fits(x, tvYears(birthYear))).map(([name]) => name);
/** Stations with at least three shows of those years. */
export const stationsFor = (birthYear: number | null) => STATIONS.filter((s) => showsOf(s, birthYear).length > 2);

export interface YouthTv {
  stations: string[];
  /** Stations of the visitor's own words. */
  ownStations: string[];
  shows: string[];
}
const KEY = 'retromind.youthTv';
const listeners = new Set<() => void>();
let raw: string | null = null;
let value: YouthTv | null = null;
/** What was chosen; null: never asked. Skipped: nothing in it. Read anew, as it may come from another device. */
export function youthTv(): YouthTv | null {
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
    value = v && typeof v === 'object' ? { stations: list(v.stations), ownStations: list(v.ownStations), shows: list(v.shows) } : null;
  } catch {
    value = null;
  }
  return value;
}
export function saveYouthTv(v: YouthTv) {
  value = v;
  raw = JSON.stringify(v);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    raw = null; // for this visit only
  }
  listeners.forEach((l) => l());
}
export const useYouthTv = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, youthTv, () => null);

export interface ShowList { id: string; icon: string; /** '' for one's own. */ name: string; shows: string[] }
/** The chosen shows, each once, under the first chosen station it ran on. */
export function showLists(v: YouthTv | null): ShowList[] {
  if (!v) return [];
  const left = new Set(v.shows);
  const lists: ShowList[] = STATIONS.filter((s) => v.stations.includes(s.id)).map((s) => ({
    id: s.id, icon: s.icon, name: s.name, shows: s.shows.map(([n]) => n).filter((n) => left.delete(n)),
  }));
  lists.push({ id: 'own', icon: '📺', name: '', shows: [...left] });
  return lists.filter((l) => l.shows.length);
}
