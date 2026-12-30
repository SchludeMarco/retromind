// Arcade high score tables for the Gaming mini games, shared by all players,
// and the rivalry around them ("Konkurrenzkampf", Marco 2026-10-19): who
// overtakes you on a table leaves you a note, and on devices where you
// switched on rival alerts a push message too.
//
// GET  /api/highscores?game=pacman      → { scores: [{name, score, me?}], ready }
// GET  /api/highscores?game=pacman&week=YYYY-MM-DD → that week's table (weekly duel)
// GET  /api/highscores?game=snake&day=YYYY-MM-DD → that day's table (daily challenge)
// POST /api/highscores {game, name, score, week?, day?} → the new table; with week
//      the score also goes on that week's table (kept 30 days), with day on that
//      day's table (kept 3 days)
// The Zeitreise's year riddle uses game "jahr" with day (lib/yearRiddle.ts),
// its lost habit of the day game "habit" with week (lib/lostHabits.ts).
// The Stube's own games (stube…) also give each line the player's nickname, and pool how
//      many games were played and won: {name, score, me?, p?, nick?, games?, wins?, at?}
// POST /api/highscores {nick: "Marco"}  → my nickname on those tables; "" takes it off again
// POST /api/highscores {pool: true|false} → one game of pool against the landlord won or lost
// GET  /api/highscores?poll=YYYY-MM-DD → { votes: [{choice, name}], mine }: the Zeitreise's
//      "Damals-Umfrage" of that day (lib/thenPoll.ts), who picked what
// POST /api/highscores {poll: "YYYY-MM-DD", choice: 0-3, name} → your vote (one per guest, changeable)
// GET  /api/highscores?tops=1          → { tops: {game: {name, score, me?}} }: each game's record and its holder
// GET  /api/highscores?news=1           → { news: [{game, name, score, at}] }: who overtook me
// GET  /api/highscores?vapid=1          → { key } public key for push subscriptions
// POST /api/highscores {push: subscription | null, endpoint?, lang, topic?} → alerts on/off for this
//      device; topic "rivals" (default), "chat" or "room" (api/_push.js)
// POST /api/highscores {prefs: {on, rivals, chat, room} | null} → notification settings for all
//      devices of this guest (api/_push.js)
// POST /api/highscores {challengeWon: "YYYY-MM-DD"} → no challenge reminder for me that day
// POST /api/highscores {adventOpened: "YYYY-12-DD", app?: "tt"} → no advent reminder for me that day
//      (for the arcade calendar, or with app "tt" for the Time Travel one)
// GET  /api/highscores?likes=1          → { likes: {game: count}, mine: [game] }: who likes which game
// POST /api/highscores {like: game, on}  → like or unlike a game (one like per guest) → { count, liked };
//      game is a mini game or "g:<id>" for a game of the catalog (the Hall of Fame show, game pages)
// /api/cron-challenge → the evening reminder for the daily challenge (Vercel cron,
//      vercel.json rewrites it here as ?module=cron; api/_push.js)
// /api/chat → the chat corner (api/_chat.js; vercel.json rewrites it here as ?module=chat,
//      because the Hobby plan allows only 12 functions per deployment)
//
// Names are three letters or digits, like the initials on an arcade cabinet.
// Behind each entry the server also files a one-way hash of the guest's
// e-mail (from the guest cookie, api/_guests.js), never shown to anyone, so
// it can tell whose entry was beaten and mark your own lines. Same Upstash
// Redis as /api/stats (sorted set per game, best 50 kept). Without Redis the
// tables are empty and the app keeps its own table on the device.

import { readJsonBody } from "./_admin.js";
import { readCookie } from "./_guests.js";
import { adventOpened, challengeWon, playerOf, sendAdventReminders, sendChallengeReminders, sendPush, setPrefs, setPush, vapidKeys } from "./_push.js";
import chatHandler from "./_chat.js";

// Highest believable score per game, so a typo in a hand-made request
// cannot take the table over for good. `low`: fewer is better (moves, seconds).
const GAMES = {
  blocks: { max: 999_999 },
  pinball: { max: 999_999 },
  pacman: { max: 999_999 },
  senso: { max: 200 },
  breakout: { max: 999_999 },
  snake: { max: 9_999 },
  invaders: { max: 999_999 },
  poker: { max: 99_999 },
  blackjack: { max: 9_999 },
  quiz: { max: 5 },
  memory: { max: 999, low: true, min: 8 },
  puzzle: { max: 9_999, low: true, min: 1 },
  sudoku: { max: 86_400, low: true, min: 10 },
  solitaire: { max: 86_400, low: true, min: 10 },
  asteroids: { max: 9_999_999 },
  frogger: { max: 999_999 },
  copter: { max: 999_999 },
  merge: { max: 9_999_999 },
  missile: { max: 9_999_999 },
  // The Blitz games: 30 seconds each (gaming/components/minigames/Blitz.tsx).
  blitzbuttons: { max: 300 },
  blitzconsole: { max: 120 },
  blitzyear: { max: 120 },
  blitzpixel: { max: 60 },
  blitzcolor: { max: 200 },
  blitzcombo: { max: 600 },
  // The boss of the week (gaming/lib/boss.ts): rounds above goal, hearts, continues.
  boss: { max: 9_999 },
  // The games that stand in the Stube (lib/roomGames.ts): points, wins in a row, darts from 301.
  stubeflipper: { max: 9_999_999 },
  stubekicker: { max: 999 },
  stubedart: { max: 999, low: true, min: 6 },
  stubebillard: { max: 999 },
  // The Zeitreise's year riddle of the day (lib/yearRiddle.ts): 100, 80, 60, 40 or 20 points.
  jahr: { max: 100, min: 20 },
  // The Zeitreise's "lost habit of the day" (lib/lostHabits.ts): habits done that week, 1 to 7.
  habit: { max: 7, min: 1 },
};
const KEEP = 50;
const SHOW = 10;
const NEWS_KEEP = 20;
const NEWS_DAYS = 30;

const redisUrl = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const redisToken = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const configured = () => !!(redisUrl() && redisToken());

async function redis(commands) {
  const res = await fetch(`${redisUrl()}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${redisToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error(`redis ${res.status}`);
  return (await res.json()).map((r) => {
    if (r.error) throw new Error(`redis: ${r.error}`);
    return r.result;
  });
}

const key = (game) => `rm:hs:${game}`;
const weekKey = (game, week) => `rm:hs:w:${week}:${game}`;
const dayKey = (game, day) => `rm:hs:d:${day}:${game}`;
const newsKey = (pid) => `rm:hs:news:${pid}`;
// The guests who like a game ("Spiel liken", Marco 2026-10-21): a set of player hashes, so each guest counts once.
const likesKey = (game) => `rm:hs:likes:${game}`;
// Nicknames for the tables of the Stube's games, and what was played at the pool table
// (Marco, 2026-12-30: "die tatsächlichen Nicknames und Scores"): hashes by player.
const NICKS_KEY = "rm:hs:nicks";
const POOL_KEY = "rm:hs:pool";
const cleanNick = (v) => String(v || "").replace(/[\p{C}<>]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16).trim();
const pollKey = (day) => `rm:poll:${day}`;
// Every catalog game or archive find that has had a like, so a GET knows which sets to count.
const LIKED_KEY = "rm:hs:liked";
const LIKED_MAX = 1000;
const likeable = (g) => Object.hasOwn(GAMES, g) || /^g:[a-z0-9-]{1,60}$/.test(g);
// The weekly duel's week is the Monday it starts on; at most a day or two ahead (time zones).
const validWeek = (w) =>
  typeof w === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(w) &&
  new Date(`${w}T12:00:00Z`).getUTCDay() === 1 &&
  Math.abs(Date.parse(`${w}T12:00:00Z`) - Date.now()) < 9 * 86_400_000;
// The daily challenge's day is the player's local date; at most a day off (time zones).
const validDay = (d) =>
  typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && Math.abs(Date.parse(`${d}T12:00:00Z`) - Date.now()) < 2 * 86_400_000;

// Three-letter words nobody should see on a public board (English and
// German swear words and Nazi codes).
const BLOCKED = new Set([
  "ASS", "FUK", "FUC", "FCK", "FKU", "CUM", "DIK", "DIC", "COC", "COK", "KKK", "NIG", "NGR", "FAG", "SEX",
  "TIT", "PIS", "PUS", "WTF", "NSU", "SS1", "HH1", "AH1", "SAU", "ARS", "FIK", "FOT", "NAZ", "HJ1",
  "SH1", "SKH", "H88", "J88", "A88", "S88", "N88", "C18", "K18", "S18",
]);

/** The player behind a request: a short one-way hash of the guest's e-mail, or null (no guest cookie). */
async function playerId(req) {
  const guest = await readCookie(req.headers.cookie);
  if (!guest) return null;
  return playerOf(guest.email);
}

// Members are "NAME:random" (older entries) or "NAME:random:player".
function parse(flat, me) {
  const out = [];
  for (let i = 0; i + 1 < flat.length; i += 2) {
    const [name, , pid] = String(flat[i]).split(":");
    const entry = { name, score: Number(flat[i + 1]), pid: pid || null };
    out.push(entry);
  }
  return me === undefined ? out : out.map(({ name, score, pid }) => (me && pid === me ? { name, score, me: true } : { name, score }));
}

const range = (k, low, n = SHOW) => ["ZRANGE", k, 0, n - 1, ...(low ? [] : ["REV"]), "WITHSCORES"];

async function table(game, week, me, day) {
  const stube = game.startsWith("stube");
  // All that is kept: the app shows everyone's best only, and one player may have many lines.
  const [flat] = await redis([range(day ? dayKey(game, day) : week ? weekKey(game, week) : key(game), GAMES[game].low, stube ? KEEP : SHOW)]);
  const rows = parse(flat || [], me ?? null);
  if (!stube) return rows;
  const pids = parse(flat || []).map((e) => e.pid);
  const who = [...new Set(pids.filter(Boolean))];
  if (!who.length) return rows;
  const pool = game === "stubebillard";
  const [nicks, played] = await redis([
    ["HMGET", NICKS_KEY, ...who],
    ...(pool ? [["HMGET", POOL_KEY, ...who.flatMap((p) => [`${p}:g`, `${p}:w`, `${p}:at`])]] : []),
  ]);
  return rows.map((r, i) => {
    const n = who.indexOf(pids[i]);
    if (n < 0) return r;
    const [games, wins, at] = (played || []).slice(n * 3, n * 3 + 3).map((v) => Number(v) || 0);
    // p: which lines belong to one player, without saying who.
    return { ...r, p: n, ...(nicks?.[n] ? { nick: nicks[n] } : {}), ...(games ? { games, wins, at } : {}) };
  });
}

const GAME_NAMES = {
  blocks: ["Block Stacker", "Blockstapler"],
  pinball: ["Pinball", "Flipper"],
  pacman: ["Pac-Munch", "Pac-Mampf"],
  senso: ["Color Echo", "Farbecho"],
  breakout: ["Brick Bash", "Mauerbrecher"],
  snake: ["Snake", "Snake"],
  invaders: ["Space Invasion", "Weltraum-Invasion"],
  poker: ["Video Poker", "Video-Poker"],
  blackjack: ["Blackjack", "Blackjack"],
  quiz: ["Name That Game", "Spiele-Quiz"],
  memory: ["Pixel Memory", "Pixel-Memory"],
  puzzle: ["Slide Puzzle", "Schiebepuzzle"],
  sudoku: ["Sudoku", "Sudoku"],
  solitaire: ["Solitaire", "Solitär"],
  asteroids: ["Asteroids", "Asteroiden"],
  frogger: ["Frog Hop", "Froschhüpfer"],
  copter: ["Cave Copter", "Höhlenflug"],
  merge: ["2048", "2048"],
  missile: ["Missile Defense", "Raketenabwehr"],
  blitzbuttons: ["Button Blitz", "Knopf-Blitz"],
  blitzconsole: ["Console Sprint", "Konsolen-Sprint"],
  blitzyear: ["Year Sprint", "Jahres-Sprint"],
  blitzpixel: ["Pixel Blitz", "Pixel-Blitz"],
  blitzcolor: ["Color Blitz", "Farb-Blitz"],
  blitzcombo: ["Combo Blitz", "Combo-Blitz"],
  boss: ["the boss of the week", "Endgegner der Woche"],
  jahr: ["the year riddle", "Jahresrätsel"],
  habit: ["the lost habit of the day", "Vergessene Gewohnheit des Tages"],
};

function sendAlerts(pid, game, name) {
  return sendPush(pid, "rivals", (lang) => {
    const de = lang === "de";
    const gameName = GAME_NAMES[game][de ? 1 : 0];
    return {
      title: de ? "⚔️ Überholt!" : "⚔️ You’ve been beaten!",
      body: de ? `${name} hat dich bei ${gameName} überholt. Revanche?` : `${name} just beat you at ${gameName}. Rematch?`,
      tag: `rm-rival-${game}`,
      game,
    };
  });
}

/** Leaves a note (and push alerts) for everyone whose best entry on the table the new score just passed. */
async function notifyBeaten(before, game, name, score, me) {
  // The news is read and opened by the Gaming edition; the Stube's own games stay quiet.
  if (game.startsWith("stube")) return;
  const low = GAMES[game].low;
  const better = (a, b) => (low ? a < b : a > b);
  // Only news when it changes the order: whoever was already behind your old best hears nothing new.
  const myBest = me ? before.find((e) => e.pid === me)?.score : undefined;
  const beaten = new Set();
  const seen = new Set();
  for (const e of before) {
    if (!e.pid || seen.has(e.pid)) continue;
    seen.add(e.pid); // tables are sorted best first, so this is each player's best entry
    const wasBehind = myBest !== undefined && !better(e.score, myBest);
    if (e.pid !== me && better(score, e.score) && !wasBehind) beaten.add(e.pid);
  }
  if (!beaten.size) return;
  const note = JSON.stringify({ game, name, score, at: Date.now() });
  await redis(
    [...beaten].flatMap((pid) => [
      ["LPUSH", newsKey(pid), note],
      ["LTRIM", newsKey(pid), 0, NEWS_KEEP - 1],
      ["EXPIRE", newsKey(pid), NEWS_DAYS * 86_400],
    ])
  );
  await Promise.all([...beaten].map((pid) => sendAlerts(pid, game, name).catch((e) => console.error("highscores push:", e?.message || e))));
}

/** Vercel's daily cron call: with CRON_SECRET set Vercel sends it as a bearer token, else only its user agent tells. */
async function cron(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const secret = process.env.CRON_SECRET;
  const ok = secret ? req.headers.authorization === `Bearer ${secret}` : /^vercel-cron\//.test(req.headers["user-agent"] || "");
  if (!ok) return res.status(401).json({ error: "cron_only" });
  if (!configured()) return res.status(200).json({ sent: 0, ready: false });
  try {
    const challenge = await sendChallengeReminders();
    // The advent calendar reminder rides along (Dec 1–24, 18:00 in Germany).
    const advent = await sendAdventReminders().catch((e) => {
      console.error("advent cron:", e?.message || e);
      return { advent: 0 };
    });
    return res.status(200).json({ ...challenge, ...advent });
  } catch (e) {
    console.error("challenge cron:", e?.message || e);
    return res.status(200).json({ sent: 0, ok: false });
  }
}

export default async function handler(req, res) {
  if (req.query?.module === "chat") return chatHandler(req, res);
  if (req.query?.module === "cron") return cron(req, res);
  res.setHeader("Cache-Control", "no-store");
  const body = req.method === "POST" ? await readJsonBody(req) : {};

  if (req.method === "GET" && req.query?.vapid) {
    const keys = vapidKeys();
    return res.status(200).json({ key: keys?.publicKey ?? null });
  }
  if (!configured()) {
    if (req.query?.news) return res.status(200).json({ news: [], ready: false });
    if (req.query?.likes) return res.status(200).json({ likes: {}, mine: [], ready: false });
    if (req.query?.tops) return res.status(200).json({ tops: {}, ready: false });
    if (req.method === "POST" && "like" in body) return res.status(200).json({ ok: false, ready: false });
    if (req.method === "POST" && ("nick" in body || "pool" in body)) return res.status(200).json({ ok: false, ready: false });
    if (req.query?.poll || (req.method === "POST" && "poll" in body)) return res.status(200).json({ votes: [], mine: null, ready: false });
    if (req.method === "POST" && ("push" in body || "prefs" in body || "challengeWon" in body || "adventOpened" in body)) return res.status(200).json({ ok: false });
  }
  const me = configured() ? await playerId(req) : null;

  try {
    if (req.method === "GET" && req.query?.news) {
      if (!me) return res.status(200).json({ news: [], ready: true });
      const [items] = await redis([["LRANGE", newsKey(me), 0, NEWS_KEEP - 1]]);
      const news = (items || []).flatMap((s) => {
        try {
          return [JSON.parse(s)];
        } catch {
          return [];
        }
      });
      return res.status(200).json({ news, ready: true });
    }
    if (req.method === "GET" && req.query?.tops) {
      // The record holder's initials beside each game in the Hall of Fame list (Marco, 2026-10-21).
      const games = Object.keys(GAMES);
      const firsts = await redis(games.map((g) => range(key(g), GAMES[g].low, 1)));
      const tops = {};
      games.forEach((g, i) => {
        const [top] = parse(firsts[i] || [], me);
        if (top) tops[g] = top;
      });
      return res.status(200).json({ tops, ready: true });
    }
    if (req.method === "GET" && req.query?.likes) {
      const [catalog] = await redis([["SRANDMEMBER", LIKED_KEY, LIKED_MAX]]);
      const games = [...Object.keys(GAMES), ...(catalog || []).filter(likeable)];
      const counts = await redis(games.map((g) => ["SCARD", likesKey(g)]));
      const mine = me ? await redis(games.map((g) => ["SISMEMBER", likesKey(g), me])) : [];
      const likes = {};
      games.forEach((g, i) => {
        if (counts[i]) likes[g] = Number(counts[i]);
      });
      return res.status(200).json({ likes, mine: games.filter((_, i) => Number(mine[i]) === 1), ready: true });
    }
    if (req.method === "POST" && "like" in body) {
      const game = String(body.like || "");
      if (!likeable(game)) return res.status(400).json({ error: "unknown_game" });
      if (!me) return res.status(200).json({ ok: false, ready: true });
      if (!Object.hasOwn(GAMES, game) && body.on !== false) {
        // The catalog is the app's, not the server's: cap the list so made-up ids cannot grow it for good.
        const [known, size] = await redis([["SISMEMBER", LIKED_KEY, game], ["SCARD", LIKED_KEY]]);
        if (!Number(known) && Number(size) >= LIKED_MAX) return res.status(200).json({ ok: false, ready: true });
        await redis([["SADD", LIKED_KEY, game]]);
      }
      const [, count] = await redis([[body.on === false ? "SREM" : "SADD", likesKey(game), me], ["SCARD", likesKey(game)]]);
      return res.status(200).json({ ok: true, count: Number(count), liked: body.on !== false, ready: true });
    }
    if ((req.method === "GET" && req.query?.poll) || (req.method === "POST" && "poll" in body)) {
      // The "Damals-Umfrage" (Marco, 2026-12-19): one vote per guest and day, with initials, so
      // friends see who else picked the same answer. Kept 14 days.
      const day = req.method === "POST" ? body.poll : req.query.poll;
      if (!validDay(day)) return res.status(400).json({ error: "bad_day" });
      const k = pollKey(day);
      if (req.method === "POST") {
        const choice = Math.floor(Number(body.choice));
        if (!(choice >= 0 && choice <= 3)) return res.status(400).json({ error: "bad_choice" });
        if (!me) return res.status(200).json({ votes: [], mine: null, ok: false, ready: true });
        let name = String(body.name || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
        if (BLOCKED.has(name)) name = "XXX";
        await redis([["HSET", k, me, `${choice}:${name.length === 3 ? name : ""}`], ["EXPIRE", k, 14 * 86_400]]);
      }
      const [flat] = await redis([["HGETALL", k]]);
      const votes = [];
      let mine = null;
      for (let i = 0; i + 1 < (flat || []).length; i += 2) {
        const [c, name] = String(flat[i + 1]).split(":");
        votes.push({ choice: Number(c), name: name || "" });
        if (me && flat[i] === me) mine = Number(c);
      }
      return res.status(200).json({ votes, mine, ready: true });
    }
    if (req.method === "POST" && "nick" in body) {
      if (!me) return res.status(200).json({ ok: false, ready: true });
      const nick = cleanNick(body.nick);
      if (BLOCKED.has(nick.toUpperCase())) return res.status(400).json({ error: "bad_nick" });
      await redis([nick ? ["HSET", NICKS_KEY, me, nick] : ["HDEL", NICKS_KEY, me]]);
      return res.status(200).json({ ok: true, nick, ready: true });
    }
    if (req.method === "POST" && "pool" in body) {
      if (!me) return res.status(200).json({ ok: false, ready: true });
      await redis([["HINCRBY", POOL_KEY, `${me}:g`, 1], ["HINCRBY", POOL_KEY, `${me}:w`, body.pool === true ? 1 : 0], ["HSET", POOL_KEY, `${me}:at`, Date.now()]]);
      return res.status(200).json({ ok: true, ready: true });
    }
    if (req.method === "POST" && "push" in body) {
      if (!me) return res.status(200).json({ ok: false });
      return res.status(200).json(await setPush(me, body, req.headers?.["user-agent"] || ""));
    }
    if (req.method === "POST" && "challengeWon" in body) {
      if (!me) return res.status(200).json({ ok: false });
      return res.status(200).json(await challengeWon(me, body.challengeWon));
    }
    if (req.method === "POST" && "adventOpened" in body) {
      if (!me) return res.status(200).json({ ok: false });
      return res.status(200).json(await adventOpened(me, body.adventOpened, body.app === "tt" ? "tt" : "gaming"));
    }
    if (req.method === "POST" && "prefs" in body) {
      if (!me) return res.status(200).json({ ok: false });
      return res.status(200).json(await setPrefs(me, body.prefs));
    }
  } catch (e) {
    console.error("highscores:", e?.message || e);
    return res.status(200).json({ news: [], likes: {}, mine: [], tops: {}, ok: false, ready: false });
  }

  const game = String((req.method === "POST" ? body.game : req.query?.game) || "");
  if (!Object.hasOwn(GAMES, game)) return res.status(400).json({ error: "unknown_game" });
  if (!configured()) return res.status(200).json({ scores: [], ready: false });
  const { low, max, min = 1 } = GAMES[game];

  try {
    if (req.method === "GET") {
      const week = validWeek(req.query?.week) ? req.query.week : null;
      const day = validDay(req.query?.day) ? req.query.day : null;
      return res.status(200).json({ scores: await table(game, week, me, day), ready: true });
    }
    if (req.method !== "POST") {
      res.setHeader("Allow", "GET, POST");
      return res.status(405).end();
    }
    let name = String(body.name || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
    // Everyone sees the board, so rude or hateful initials become "XXX".
    if (BLOCKED.has(name)) name = "XXX";
    const score = Math.floor(Number(body.score));
    if (name.length !== 3 || !(score >= min) || score > max) return res.status(400).json({ error: "bad_entry" });
    const member = `${name}:${Math.random().toString(36).slice(2, 8)}${me ? `:${me}` : ""}`;
    const week = validWeek(body.week) ? body.week : null;
    const day = validDay(body.day) ? body.day : null;
    const [beforeFlat] = await redis([range(key(game), low)]);
    // Trim from the worse end: the lowest scores, or for "fewer is better" the highest.
    const trim = (k) => (low ? ["ZREMRANGEBYRANK", k, KEEP, -1] : ["ZREMRANGEBYRANK", k, 0, -(KEEP + 1)]);
    const commands = [["ZADD", key(game), score, member], trim(key(game))];
    if (week) {
      commands.push(["ZADD", weekKey(game, week), score, member], trim(weekKey(game, week)), ["EXPIRE", weekKey(game, week), 30 * 86_400]);
    }
    if (day) {
      commands.push(["ZADD", dayKey(game, day), score, member], trim(dayKey(game, day)), ["EXPIRE", dayKey(game, day), 3 * 86_400]);
    }
    await redis(commands);
    try {
      // The boss table is a week's list of slayers, not a duel: nobody gets "beaten" news for it.
      // The year riddle is a daily table where many tie at 100: no "beaten" news either.
      if (game !== "boss" && game !== "jahr" && game !== "habit") await notifyBeaten(parse(beforeFlat || []), game, name, score, me);
    } catch (e) {
      console.error("highscores notify:", e?.message || e);
    }
    return res.status(200).json({ scores: await table(game, null, me), week: week ? await table(game, week, me) : undefined, day: day ? await table(game, null, me, day) : undefined, ready: true });
  } catch (e) {
    console.error("highscores:", e?.message || e);
    return res.status(200).json({ scores: [], ready: false });
  }
}
