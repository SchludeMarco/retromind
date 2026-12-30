import { CapturedMemory, UserProfile } from '../types';
import { INTEREST_LABELS } from '../constants';
import { tr } from './i18n';
import { fitsPerson, questionById as lifeById } from './lifeQuestions';

// "Das Lebensinterview" (Marco, 2026-12-02: "eher so eine geführte Eingabe
// … komplett"): the whole time travel is one guided interview, one question
// per screen, chapter by chapter, and follow-up questions pick up what you
// said before ("Du hattest einen Golf II. Welche Farbe hatte er?").
//
// Step 1 (this file): the chapters Ankommen, Kindheit and Jugend. Questions
// with `life` use the catalog of lib/lifeQuestions.ts (answers to tap, a
// year) and are stored as memory-book pages "lq-<id>" like before; the
// profile questions write the profile (name, birthday, interests, bands);
// all others become pages "iv-<id>". Where you are is derived from what is
// answered, so it syncs with the rest of the journey (key below).

export type InterviewChapter = 'arrive' | 'child' | 'teen';
export const INTERVIEW_CHAPTERS: InterviewChapter[] = ['arrive', 'child', 'teen'];

export type QuestionKind = 'name' | 'date' | 'chips' | 'multi' | 'text' | 'bands' | 'life';

export interface Answer {
  /** What was answered, in the words shown (a chip's label or your own text). */
  v: string;
  /** The chip's id, so follow-ups don't depend on the language (the first one picked). */
  opt?: string;
  /** All picked cards (several can be picked, Marco 2026-12-02). */
  opts?: string[];
  /** A second line, e.g. the name of the place. */
  extra?: string;
  skipped?: boolean;
  at: number;
}
export type Answers = Record<string, Answer>;

export interface Ctx {
  profile: UserProfile;
  birthYear: number | null;
  answers: Answers;
  memories: CapturedMemory[];
}

export interface Option {
  id: string;
  label: string;
}

export interface InterviewQuestion {
  id: string;
  chapter: InterviewChapter;
  kind: QuestionKind;
  q: (c: Ctx) => string;
  /** A small line under the question. */
  hint?: (c: Ctx) => string | null;
  /** "Du hast gesagt: …" above a follow-up question. */
  ref?: (c: Ctx) => string | null;
  options?: (c: Ctx) => Option[];
  /** A text field under the chips (the place, the names). */
  extra?: { label: () => string; placeholder: () => string };
  /** Only one card can be picked (e.g. how many siblings). */
  single?: boolean;
  /** The question in lib/lifeQuestions.ts whose catalog and year it uses. */
  life?: string;
  /** Only asked when this holds (follow-ups). */
  when?: (c: Ctx) => boolean;
  /** Name and birthday can't be skipped. */
  required?: boolean;
}

const o = (id: string, en: string, de: string): Option => ({ id, label: tr(en, de) });

// --- reading answers ---------------------------------------------------------

export const ivMemoryId = (id: string) => `iv-${id}`;
const lifeMemory = (c: Ctx, life: string) => c.memories.find((m) => m.id === `lq-${life}`);

/** The answer to a question (an interview answer or the life page), or null. */
export function answerOf(c: Ctx, id: string): string | null {
  const a = c.answers[id];
  if (a && !a.skipped) return a.v;
  const q = QUESTIONS.find((x) => x.id === id);
  if (q?.life) return lifeMemory(c, q.life)?.answer ?? null;
  return null;
}
const optOf = (c: Ctx, id: string) => (c.answers[id]?.skipped ? undefined : c.answers[id]?.opt);
const first = (name: string) => name.trim().split(/\s+/)[0] || '';
const place = (c: Ctx) => {
  const p = c.answers.grewUp?.extra?.trim();
  return p && !c.answers.grewUp?.skipped ? p : '';
};
const said = (c: Ctx, id: string) => {
  const v = answerOf(c, id);
  return v ? tr(`You said: ${v}`, `Du hast gesagt: ${v}`) : null;
};
const isNone = (v: string | null) => !v || /^(none|keins|never had one|hatte keins|i never played|ich habe nie gespielt)$/i.test(v.trim());

// --- the questions, in the order they are asked --------------------------------

export const QUESTIONS: InterviewQuestion[] = [
  // Ankommen ------------------------------------------------------------------
  {
    id: 'name', chapter: 'arrive', kind: 'name', required: true,
    q: () => tr('Welcome aboard. What’s your name?', 'Willkommen an Bord. Wie heißt du?'),
    hint: () => tr('So the time machine knows whom it’s taking along.', 'Damit die Zeitmaschine weiß, wen sie mitnimmt.'),
  },
  {
    id: 'birthday', chapter: 'arrive', kind: 'date', required: true,
    q: (c) => tr(`When were you born, ${first(c.profile.name)}?`, `Wann bist du geboren, ${first(c.profile.name)}?`),
    hint: () => tr('Your birthday sets the clock: it decides which decades, songs and questions come.', 'Dein Geburtstag stellt die Uhr: Er bestimmt, welche Jahrzehnte, Lieder und Fragen kommen.'),
  },
  {
    id: 'grewUp', chapter: 'arrive', kind: 'chips',
    q: () => tr('Where did you grow up?', 'Wo bist du aufgewachsen?'),
    options: () => [o('city', 'In the city', 'In der Stadt'), o('village', 'In a village', 'Auf dem Dorf'), o('suburb', 'In the suburbs', 'Am Stadtrand'), o('moved', 'Here and there', 'Mal hier, mal da')],
    extra: { label: () => tr('What was the place called?', 'Wie hieß der Ort?'), placeholder: () => tr('e.g. Springfield', 'z. B. Kirchdorf') },
  },
  {
    id: 'siblings', chapter: 'arrive', kind: 'chips', single: true,
    q: (c) => (place(c) ? tr(`Who else lived with you in ${place(c)}: did you have brothers or sisters?`, `Wer war in ${place(c)} noch mit dabei: Hattest du Geschwister?`) : tr('Did you have brothers or sisters?', 'Hattest du Geschwister?')),
    options: () => [o('none', 'No, only child', 'Nein, Einzelkind'), o('one', 'One', 'Eins'), o('two', 'Two', 'Zwei'), o('more', 'Three or more', 'Drei oder mehr')],
  },
  {
    id: 'siblingNames', chapter: 'arrive', kind: 'text',
    when: (c) => !!optOf(c, 'siblings') && optOf(c, 'siblings') !== 'none',
    ref: (c) => said(c, 'siblings'),
    q: (c) => (optOf(c, 'siblings') === 'one' ? tr('What’s your brother’s or sister’s name?', 'Wie heißt dein Bruder oder deine Schwester?') : tr('What are your siblings’ names?', 'Wie heißen deine Geschwister?')),
  },
  {
    id: 'home', chapter: 'arrive', kind: 'chips',
    q: () => tr('What was your home like?', 'Wie habt ihr gewohnt?'),
    options: () => [o('house', 'Our own house', 'Im eigenen Haus'), o('flat', 'A rented flat', 'In einer Mietwohnung'), o('farm', 'On a farm', 'Auf einem Bauernhof'), o('block', 'In a high-rise', 'Im Hochhaus'), o('grand', 'With the grandparents', 'Bei den Großeltern')],
  },
  {
    id: 'interests', chapter: 'arrive', kind: 'multi',
    q: () => tr('What fascinated you most as a child?', 'Was hat dich als Kind am meisten begeistert?'),
    hint: () => tr('Tap as many as you like.', 'Tippe so viele an, wie du magst.'),
    options: () => Object.keys(INTEREST_LABELS).map((id) => ({ id, label: INTEREST_LABELS[id] })),
  },
  {
    id: 'bands', chapter: 'arrive', kind: 'bands',
    q: () => tr('Which music did you love listening to?', 'Welche Musik hast du am liebsten gehört?'),
    hint: () => tr('Bands or singers, as many as you like.', 'Bands oder Sänger:innen, so viele du magst.'),
  },

  // Kindheit -------------------------------------------------------------------
  { id: 'toy', chapter: 'child', kind: 'life', life: 'toy', q: () => tr('What was your favorite toy?', 'Was war dein Lieblingsspielzeug?') },
  {
    id: 'toyFrom', chapter: 'child', kind: 'chips',
    when: (c) => !!answerOf(c, 'toy'),
    ref: (c) => said(c, 'toy'),
    q: () => tr('How did you get it?', 'Wie bist du dazu gekommen?'),
    options: () => [o('xmas', 'For Christmas', 'Zu Weihnachten'), o('bday', 'For my birthday', 'Zum Geburtstag'), o('grand', 'From my grandparents', 'Von Oma und Opa'), o('saved', 'Saved up for it', 'Selbst gespart'), o('handme', 'Handed down', 'Von den Großen geerbt')],
  },
  { id: 'tv', chapter: 'child', kind: 'life', life: 'tv', q: () => tr('Which children’s show did you love to watch?', 'Welche Kindersendung hast du am liebsten geschaut?') },
  {
    id: 'bestFriend', chapter: 'child', kind: 'text',
    q: () => tr('What was the name of your best friend at primary school?', 'Wie hieß dein bester Freund oder deine beste Freundin in der Grundschule?'),
  },
  {
    id: 'bestFriendDid', chapter: 'child', kind: 'text',
    when: (c) => !!answerOf(c, 'bestFriend'),
    q: (c) => tr(`What did you and ${answerOf(c, 'bestFriend')} get up to?`, `Was hast du mit ${answerOf(c, 'bestFriend')} angestellt?`),
  },
  {
    id: 'schoolWay', chapter: 'child', kind: 'chips',
    q: (c) => (place(c) ? tr(`How did you get to school in ${place(c)}?`, `Wie bist du in ${place(c)} zur Schule gekommen?`) : tr('How did you get to primary school?', 'Wie bist du zur Grundschule gekommen?')),
    options: () => [o('walk', 'On foot', 'Zu Fuß'), o('bike', 'By bike', 'Mit dem Fahrrad'), o('bus', 'By school bus', 'Mit dem Schulbus'), o('car', 'Parents drove me', 'Mit dem Elterntaxi'), o('tram', 'By tram or train', 'Mit Straßenbahn oder Zug')],
  },
  { id: 'sweets', chapter: 'child', kind: 'life', life: 'sweets', q: () => tr('Which sweets did you buy with your pocket money?', 'Welche Süßigkeiten hast du dir vom Taschengeld gekauft?') },
  { id: 'pet', chapter: 'child', kind: 'life', life: 'pet', q: () => tr('Which pet did you have, or wish you had?', 'Welches Haustier hattest du, oder hättest du gern gehabt?') },
  {
    id: 'petName', chapter: 'child', kind: 'text',
    when: (c) => !isNone(answerOf(c, 'pet')) && !/dream|träum|tamagotchi/i.test(answerOf(c, 'pet') || ''),
    ref: (c) => said(c, 'pet'),
    // Several pets ticked (2026-12-07): ask for all their names.
    q: (c) => ((answerOf(c, 'pet') || '').includes(', ') ? tr('What were their names?', 'Wie hießen sie?') : tr('What was its name?', 'Wie hieß es?')),
  },
  { id: 'collect', chapter: 'child', kind: 'life', life: 'collect', q: () => tr('What did you collect?', 'Was hast du gesammelt?') },
  { id: 'dreamJob', chapter: 'child', kind: 'life', life: 'dreamJob', q: () => tr('What did you want to be when you grew up?', 'Was wolltest du werden, wenn du groß bist?') },
  { id: 'gadget', chapter: 'child', kind: 'life', life: 'gadget', q: () => tr('Which gadget was the big new thing at home?', 'Welches Gerät war bei euch zu Hause die große Neuheit?') },

  // Jugend ----------------------------------------------------------------------
  { id: 'firstRecord', chapter: 'teen', kind: 'life', life: 'firstRecord', q: () => tr('What was the first record, tape or CD you bought yourself?', 'Was war die erste Platte, Kassette oder CD, die du dir selbst gekauft hast?') },
  { id: 'musicPlayer', chapter: 'teen', kind: 'life', life: 'musicPlayer', q: (c) => (answerOf(c, 'firstRecord') ? tr(`And what did you play “${answerOf(c, 'firstRecord')}” on?`, `Und worauf lief „${answerOf(c, 'firstRecord')}“?`) : tr('What did you play your music on?', 'Womit hast du Musik gehört?')) },
  { id: 'poster', chapter: 'teen', kind: 'life', life: 'poster', q: () => tr('Which poster hung on your wall?', 'Welches Poster hing bei dir an der Wand?') },
  { id: 'hangout', chapter: 'teen', kind: 'life', life: 'hangout', q: (c) => (place(c) ? tr(`Where did you and your friends hang out in ${place(c)}?`, `Wo habt ihr euch in ${place(c)} als Jugendliche getroffen?`) : tr('Where did you hang out with your friends?', 'Wo habt ihr euch als Jugendliche getroffen?')) },
  { id: 'hobby', chapter: 'teen', kind: 'life', life: 'hobby', q: () => tr('Which hobbies could you lose hours in?', 'Bei welchen Hobbys hast du früher die Zeit vergessen?') },
  { id: 'fashion', chapter: 'teen', kind: 'life', life: 'fashion', q: () => tr('Which fashion did you wear with pride?', 'Welche Mode hast du stolz getragen?') },
  { id: 'firstConcert', chapter: 'teen', kind: 'life', life: 'firstConcert', q: () => tr('What was your first concert?', 'Was war dein erstes Konzert?') },
  {
    id: 'concertWith', chapter: 'teen', kind: 'text',
    when: (c) => !!answerOf(c, 'firstConcert') && !/festival|stadtfest/i.test(answerOf(c, 'firstConcert') || ''),
    ref: (c) => said(c, 'firstConcert'),
    q: () => tr('Who did you go with?', 'Mit wem warst du dort?'),
  },
  {
    id: 'crush', chapter: 'teen', kind: 'text',
    q: () => tr('Who was your first crush?', 'Wer war dein erster Schwarm?'),
    hint: () => tr('A name, a star from the poster, or skip it: your call.', 'Ein Name, ein Star vom Poster, oder überspringen: wie du magst.'),
  },
  { id: 'film', chapter: 'teen', kind: 'life', life: 'film', q: () => tr('Which film at the cinema did you never forget?', 'Welchen Film hast du im Kino gesehen und nie vergessen?') },
  { id: 'phone', chapter: 'teen', kind: 'life', life: 'phone', q: () => tr('How did you call your friends?', 'Wie hast du mit Freunden telefoniert?') },
  { id: 'firstGame', chapter: 'teen', kind: 'life', life: 'firstGame', q: () => tr('What was your first video game?', 'Was war dein erstes Videospiel?') },
];

// --- where you are --------------------------------------------------------------

export function questionByIdIv(id: string): InterviewQuestion | undefined {
  return QUESTIONS.find((q) => q.id === id);
}

/** The questions asked of this person, in order (follow-ups only when they fit). */
export function visibleQuestions(c: Ctx): InterviewQuestion[] {
  return QUESTIONS.filter((q) => {
    if (q.life) {
      const l = lifeById(q.life);
      if (l && !fitsPerson(l, c.birthYear)) return false;
    }
    return !q.when || q.when(c);
  });
}

export function isAnswered(q: InterviewQuestion, c: Ctx): boolean {
  if (q.kind === 'name') return !!c.profile.name.trim();
  if (q.kind === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(c.profile.birthDate);
  if (c.answers[q.id]) return true;
  if (q.kind === 'multi') return c.profile.interests.length > 0;
  if (q.kind === 'bands') return c.profile.favoriteArtists.length > 0;
  if (q.life) return !!lifeMemory(c, q.life);
  return false;
}

/** The next question to ask (null: everything of this step is told). */
export function nextOpen(c: Ctx, after?: string): InterviewQuestion | null {
  const list = visibleQuestions(c);
  const start = after ? list.findIndex((q) => q.id === after) + 1 : 0;
  return list.slice(start).find((q) => !isAnswered(q, c)) ?? list.find((q) => !isAnswered(q, c)) ?? null;
}

export function chapterProgress(ch: InterviewChapter, c: Ctx): { done: number; total: number } {
  const list = visibleQuestions(c).filter((q) => q.chapter === ch);
  return { done: list.filter((q) => isAnswered(q, c)).length, total: list.length };
}

export const chapterTitle = (ch: InterviewChapter) =>
  ch === 'arrive' ? tr('Arriving', 'Ankommen') : ch === 'child' ? tr('Childhood', 'Kindheit') : tr('Youth', 'Jugend');

export const chapterNumber = (ch: InterviewChapter) => INTERVIEW_CHAPTERS.indexOf(ch) + 1;

/** The years a chapter covers, for its heading. */
export function chapterSpan(ch: InterviewChapter, birthYear: number | null): string {
  if (!birthYear || ch === 'arrive') return '';
  return ch === 'child' ? `${birthYear}–${birthYear + 12}` : `${birthYear + 13}–${birthYear + 19}`;
}

/** How far the whole interview is (for the Stube and the overview). */
export function interviewProgress(c: Ctx): { done: number; total: number } {
  const list = visibleQuestions(c);
  return { done: list.filter((q) => isAnswered(q, c)).length, total: list.length };
}

// --- stored answers ---------------------------------------------------------------

// A "retromind" key, so it travels with the rest of the journey (lib/sync.ts).
const KEY = 'retromind.interview';
const listeners = new Set<() => void>();

export function readAnswers(): Answers {
  try {
    return (JSON.parse(localStorage.getItem(KEY) || '{}') as Answers) || {};
  } catch {
    return {};
  }
}

export function writeAnswer(id: string, a: Answer | null) {
  const next = { ...readAnswers() };
  if (a) next[id] = a;
  else delete next[id];
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((fn) => fn());
}

export function onAnswers(fn: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) fn();
  };
  listeners.add(fn);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}
