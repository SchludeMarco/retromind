import { useSyncExternalStore } from 'react';
import { tr } from './i18n';
import { dayKey } from './dailyQuestion';

// "Damals-Umfrage" (Marco, 2026-12-19): one multiple-choice question a day
// about back then, "What did you love to eat? What did you play? What was
// cool?", four answers to tap, the same for every guest. Only after your tap
// you see what the others picked, with their initials ("your brother was
// Team Game Boy too!"). Votes go to api/highscores.js (?poll=day), one per
// guest; your own pick also lives under `retromind.poll` (synced).

export interface ThenPoll {
  emoji: string;
  q: [string, string];
  options: [string, string][];
}

const KEY = 'retromind.poll';
const START = '2026-12-19';
const KEEP_DAYS = 60;

export const POLLS: ThenPoll[] = [
  { emoji: '🍽️', q: ['What did you love to eat as a kid?', 'Was hast du als Kind am liebsten gegessen?'], options: [['Fish fingers', 'Fischstäbchen'], ['Spaghetti Bolognese', 'Spaghetti Bolognese'], ['Pancakes', 'Pfannkuchen'], ['Fries with ketchup', 'Pommes mit Ketchup']] },
  { emoji: '🎮', q: ['Which console was yours?', 'Welche Konsole war deine?'], options: [['Game Boy', 'Game Boy'], ['NES / Super Nintendo', 'NES / Super Nintendo'], ['Sega Mega Drive', 'Sega Mega Drive'], ['PlayStation', 'PlayStation']] },
  { emoji: '🧸', q: ['What did you play with most?', 'Womit hast du am meisten gespielt?'], options: [['LEGO', 'LEGO'], ['Playmobil', 'Playmobil'], ['Barbie / dolls', 'Barbie / Puppen'], ['Matchbox cars', 'Matchbox-Autos']] },
  { emoji: '⚽', q: ['What was your hobby?', 'Was war dein Hobby?'], options: [['Sports club', 'Sportverein'], ['Music / instrument', 'Musik / Instrument'], ['Reading comics', 'Comics lesen'], ['Hanging out outside', 'Draußen rumhängen']] },
  { emoji: '😎', q: ['What was really cool back then?', 'Was war damals richtig cool?'], options: [['A walkman', 'Ein Walkman'], ['BMX bike', 'BMX-Rad'], ['Branded sneakers', 'Marken-Turnschuhe'], ['Your own TV in your room', 'Eigener Fernseher im Zimmer']] },
  { emoji: '🙈', q: ['What was totally uncool?', 'Was war total uncool?'], options: [['Clothes from your older sibling', 'Klamotten vom großen Geschwister'], ['Going to bed before 8', 'Vor acht ins Bett'], ['Shopping with mom', 'Mit Mama einkaufen'], ['School photos', 'Schulfotos']] },
  { emoji: '🍬', q: ['Your favorite sweets?', 'Deine Lieblingssüßigkeit?'], options: [['Gummy bears', 'Gummibärchen'], ['Chocolate bar', 'Schokoriegel'], ['Sherbet / fizzy powder', 'Brausepulver'], ['Chewing gum', 'Kaugummi']] },
  { emoji: '📺', q: ['What did you watch after school?', 'Was hast du nach der Schule geschaut?'], options: [['Cartoons', 'Zeichentrick'], ['Music videos', 'Musikvideos'], ['Soap operas', 'Daily Soaps'], ['Nothing, I was outside', 'Nichts, ich war draußen']] },
  { emoji: '🎵', q: ['How did you listen to music?', 'Wie hast du Musik gehört?'], options: [['Cassettes', 'Kassetten'], ['Records', 'Schallplatten'], ['CDs', 'CDs'], ['Radio', 'Radio']] },
  { emoji: '🚲', q: ['How did you get to school?', 'Wie bist du zur Schule gekommen?'], options: [['On foot', 'Zu Fuß'], ['By bike', 'Mit dem Rad'], ['By bus', 'Mit dem Bus'], ['Mom or dad drove', 'Mama oder Papa hat gefahren']] },
  { emoji: '🏖️', q: ['Where did the summer holidays go?', 'Wohin ging es in den Sommerferien?'], options: [['Italy or Spain', 'Italien oder Spanien'], ['The seaside at home', 'An die Nord- oder Ostsee'], ['Camping', 'Camping'], ['Stayed home', 'Zu Hause geblieben']] },
  { emoji: '📞', q: ['How did you reach your friends?', 'Wie hast du deine Freunde erreicht?'], options: [['Landline phone', 'Festnetztelefon'], ['Just rang the doorbell', 'Einfach geklingelt'], ['Notes in class', 'Zettel im Unterricht'], ['First mobile / SMS', 'Erstes Handy / SMS']] },
  { emoji: '🎒', q: ['What was in your school bag?', 'Was war in deinem Schulranzen?'], options: [['Scout school bag', 'Scout-Ranzen'], ['Pencil case with gadgets', 'Federmäppchen mit Extras'], ['Collectible stickers', 'Sammelbildchen'], ['A secret snack', 'Ein heimlicher Snack']] },
  { emoji: '🃏', q: ['What did you collect?', 'Was hast du gesammelt?'], options: [['Football stickers', 'Fußball-Sticker'], ['Pokémon cards', 'Pokémon-Karten'], ['Stamps', 'Briefmarken'], ['Overlay stickers / Tazos', 'Überraschungsei-Figuren / Tazos']] },
  { emoji: '🥤', q: ['Your drink back then?', 'Dein Getränk damals?'], options: [['Capri-Sun', 'Capri-Sonne'], ['Cola', 'Cola'], ['Squash / syrup', 'Sirup / Saft'], ['Milk', 'Milch']] },
  { emoji: '💇', q: ['Your hairstyle back then?', 'Deine Frisur damals?'], options: [['Mullet', 'Vokuhila'], ['Curtains / middle part', 'Mittelscheitel'], ['Gel spikes', 'Gel-Stacheln'], ['Whatever mom cut', 'Was Mama geschnitten hat']] },
  { emoji: '🎂', q: ['What was a must at birthday parties?', 'Was durfte auf keiner Geburtstagsfeier fehlen?'], options: [['Pot-banging game', 'Topfschlagen'], ['Treasure hunt', 'Schnitzeljagd'], ['Chocolate kiss eating', 'Schokokuss-Wettessen'], ['Disco in the living room', 'Disco im Wohnzimmer']] },
  { emoji: '🕹️', q: ['Which game did you play most?', 'Welches Spiel hast du am meisten gespielt?'], options: [['Tetris', 'Tetris'], ['Super Mario', 'Super Mario'], ['Snake on the phone', 'Snake auf dem Handy'], ['Board games', 'Brettspiele']] },
  { emoji: '🏃', q: ['What did you play outside?', 'Was habt ihr draußen gespielt?'], options: [['Hide and seek', 'Verstecken'], ['Football', 'Fußball'], ['Elastics / hopscotch', 'Gummitwist / Hüpfekästchen'], ['Building dens', 'Buden bauen']] },
  { emoji: '🎬', q: ['How did you watch films?', 'Wie habt ihr Filme geschaut?'], options: [['Video rental store', 'Videothek'], ['Taped from TV', 'Vom Fernsehen aufgenommen'], ['Cinema', 'Kino'], ['Sunday night movie on TV', 'Sonntagsfilm im Fernsehen']] },
  { emoji: '👕', q: ['Your fashion statement?', 'Dein Mode-Statement?'], options: [['Shell suit', 'Ballonseide-Trainingsanzug'], ['Band T-shirt', 'Band-T-Shirt'], ['Baggy jeans', 'Baggy-Jeans'], ['Neon everything', 'Alles in Neon']] },
  { emoji: '🍕', q: ['The best fast food back then?', 'Das beste Fast Food damals?'], options: [['Burger chain', 'Burger-Kette'], ['Pizza', 'Pizza'], ['Döner / kebab', 'Döner'], ['Bratwurst at the stand', 'Bratwurst an der Bude']] },
  { emoji: '📚', q: ['What did you read?', 'Was hast du gelesen?'], options: [['Comics', 'Comics'], ['Adventure books', 'Abenteuerbücher'], ['Teen magazines', 'Jugendzeitschriften'], ['Hardly anything', 'Kaum etwas']] },
  { emoji: '🎤', q: ['Who was on your wall?', 'Wer hing bei dir an der Wand?'], options: [['A pop star', 'Ein Popstar'], ['A football player', 'Ein Fußballer'], ['A movie star', 'Ein Filmstar'], ['A car or a motorbike', 'Ein Auto oder Motorrad']] },
  { emoji: '🧃', q: ['Your school break snack?', 'Dein Pausenbrot?'], options: [['Bread with Nutella', 'Nutellabrot'], ['Cheese or ham sandwich', 'Käse- oder Wurstbrot'], ['Fruit', 'Obst'], ['Bought at the kiosk', 'Am Kiosk gekauft']] },
  { emoji: '🎄', q: ['Best Christmas present ever?', 'Bestes Weihnachtsgeschenk ever?'], options: [['A console', 'Eine Konsole'], ['A bike', 'Ein Fahrrad'], ['A big LEGO set', 'Ein großes LEGO-Set'], ['A stereo', 'Eine Stereoanlage']] },
  { emoji: '😱', q: ['What scared you as a kid?', 'Wovor hattest du als Kind Angst?'], options: [['The dark cellar', 'Dem dunklen Keller'], ['Monsters under the bed', 'Monstern unterm Bett'], ['The dentist', 'Dem Zahnarzt'], ['Nothing at all', 'Gar nichts']] },
  { emoji: '💌', q: ['How did you ask someone out?', 'Wie hast du jemanden gefragt, ob er mit dir geht?'], options: [['Note: yes / no / maybe', 'Zettel: Ja / Nein / Vielleicht'], ['Through a friend', 'Über einen Freund'], ['Face to face', 'Persönlich'], ['Never dared', 'Nie getraut']] },
  { emoji: '🏫', q: ['Your favorite school subject?', 'Dein Lieblingsfach?'], options: [['PE', 'Sport'], ['Art', 'Kunst'], ['Maths', 'Mathe'], ['Break time', 'Die Pause']] },
  { emoji: '💸', q: ['What did your pocket money go on?', 'Wofür ging dein Taschengeld drauf?'], options: [['Sweets', 'Süßigkeiten'], ['Magazines / comics', 'Zeitschriften / Comics'], ['Music', 'Musik'], ['Saved it', 'Gespart']] },
  { emoji: '🌙', q: ['What did you do on Saturday night?', 'Was hast du samstagabends gemacht?'], options: [['Big TV show with the family', 'Große Samstagabendshow mit der Familie'], ['Out with friends', 'Mit Freunden unterwegs'], ['Disco / party', 'Disco / Party'], ['Gaming', 'Zocken']] },
  { emoji: '🐶', q: ['Your pet back then?', 'Dein Haustier damals?'], options: [['Dog', 'Hund'], ['Cat', 'Katze'], ['Hamster / guinea pig', 'Hamster / Meerschweinchen'], ['None, sadly', 'Leider keins']] },
  { emoji: '🎧', q: ['Your music style as a teen?', 'Deine Musikrichtung als Teenager?'], options: [['Pop', 'Pop'], ['Rock / Metal', 'Rock / Metal'], ['Hip-Hop', 'Hip-Hop'], ['Techno / Dance', 'Techno / Dance']] },
  { emoji: '🍦', q: ['Your ice cream back then?', 'Dein Eis damals?'], options: [['Ice lolly', 'Wassereis'], ['Cornetto / cone', 'Eis in der Waffel'], ['Ice cream parlor scoop', 'Kugel aus der Eisdiele'], ['Big family pack', 'Familienpackung']] },
  { emoji: '💻', q: ['Your first computer moment?', 'Dein erster Computer-Moment?'], options: [['C64 / Amiga', 'C64 / Amiga'], ['Windows PC', 'Windows-PC'], ['At school', 'In der Schule'], ['Much later', 'Viel später']] },
  { emoji: '🚗', q: ['Long car trips meant…', 'Lange Autofahrten hießen …'], options: [['“Are we there yet?”', '„Sind wir bald da?“'], ['Cassettes and singing', 'Kassetten und Mitsingen'], ['Sleeping in the back', 'Hinten schlafen'], ['Fighting with siblings', 'Streit mit den Geschwistern']] },
  { emoji: '🏆', q: ['What were you best at?', 'Worin warst du am besten?'], options: [['Sports', 'Sport'], ['Drawing or crafting', 'Malen oder Basteln'], ['Making people laugh', 'Leute zum Lachen bringen'], ['Video games', 'Videospiele']] },
  { emoji: '⏰', q: ['When did you have to be home?', 'Wann musstest du zu Hause sein?'], options: [['When the streetlights came on', 'Wenn die Laternen angingen'], ['For dinner', 'Zum Abendessen'], ['At a fixed time', 'Zu einer festen Uhrzeit'], ['Nobody checked', 'Hat keiner kontrolliert']] },
];

const toUtc = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)));
const mod = (n: number, m: number) => ((n % m) + m) % m;

export function pollNumber(day = dayKey()): number {
  return Math.max(1, Math.round((toUtc(day) - toUtc(START)) / 86_400_000) + 1);
}

/** Today's question, the same for everyone; every question once before any comes back. */
export function pollOfDay(day = dayKey()): ThenPoll {
  let step = 11;
  while (gcd(step, POLLS.length) !== 1) step++;
  return POLLS[mod((pollNumber(day) - 1) * step, POLLS.length)];
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}

export const say = (pair: [string, string]) => tr(pair[0], pair[1]);

// ---- your own pick per day ----

type Store = Record<string, number>;
const listeners = new Set<() => void>();
let current: Store = read();

function read(): Store {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') return raw;
  } catch {
    /* fresh start */
  }
  return {};
}

if (typeof window !== 'undefined') {
  const reread = () => {
    const fresh = read();
    if (JSON.stringify(fresh) !== JSON.stringify(current)) {
      current = fresh;
      listeners.forEach((fn) => fn());
    }
  };
  window.addEventListener('focus', reread);
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) reread();
  });
}

export function usePollPicks(): Store {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => current,
    () => current
  );
}

export const myPick = (day = dayKey()): number | undefined => current[day];

export function setPick(choice: number, day = dayKey()) {
  const next: Store = { ...current, [day]: choice };
  const keys = Object.keys(next).sort().slice(-KEEP_DAYS);
  current = Object.fromEntries(keys.map((k) => [k, next[k]]));
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* still applies for this visit */
  }
  listeners.forEach((fn) => fn());
}

export const everPicked = () => Object.keys(current).length > 0;
