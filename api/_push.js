// Web Push for both editions (VAPID; no outside service besides the
// browser's own push server). One subscription per device, filed under the
// guest's player hash (api/highscores.js playerId) in rm:hs:push:<pid>.
// Topics: "rivals" (someone passed you on a high score table), "chat" (a
// direct message for you in the chat corner, api/_chat.js) and "room" (a new
// message in the chat room "Everyone") and "challenge" (Gaming: in the evening,
// when today's daily challenge is still open; off unless switched on,
// Marco 2026-10-21).
// Since PR #266 the guest's notification settings (lib/push.ts) live once per
// player in rm:hs:pushprefs:<pid> and apply to all their devices: a main
// switch plus one per topic. Players who never opened those settings keep
// the old per-device topics (subscriptions from before topics existed count
// as "rivals"). Files starting with "_" are not routes.
// One message per phone (Marco 2026-11-30: three "daily challenge" pushes at
// once, from the installed arcade, a Chrome tab of the main app and an old
// Chrome sign-up): every sign-up now records its site (host), a hash of the
// browser (ua) and when the app last checked in (at; lib/push.ts
// refreshDevice). sendPush picks one sign-up per browser, only the live
// sites, and for the arcade's own reminders only the arcade.

import crypto from "node:crypto";
import webpush from "web-push";
import { ADMIN_EMAIL } from "./_guests.js";

const PUSH_DAYS = 180;
export const TOPICS = ["rivals", "chat", "room", "challenge", "advent"];
// New feedback, only for Marco (2026-12-27). Not a guest setting: it goes to
// every device he signed up, unless he switched all notifications off.
const FEEDBACK = "feedback";
// When the daily challenge reminder comes (Berlin time, full hours; Marco
// 2026-11-27: "Zeitmäßig umstellen"). Same list as lib/push.ts; vercel.json
// has one daily cron per UTC hour that can land on these hours in winter and
// summer, and each run sends to the players whose hour it is.
export const CHALLENGE_HOURS = [12, 14, 16, 18, 19, 20, 21];
export const DEFAULT_CHALLENGE_HOUR = 18;
const hourOf = (h) => (CHALLENGE_HOURS.includes(Number(h)) ? Number(h) : DEFAULT_CHALLENGE_HOUR);

const redisUrl = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const redisToken = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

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

const pushKey = (pid) => `rm:hs:push:${pid}`;
const prefsKey = (pid) => `rm:hs:pushprefs:${pid}`;
// Players who want the evening reminder, and who already made today's challenge.
const REMIND = "rm:ch:remind";
// Players who want the advent calendar reminder (Dec 1–24 at 18:00 Berlin, Marco
// 2026-11-28), and who already opened today's door.
const ADVENT = "rm:adv:remind";
const ADVENT_HOUR = 18;
const openedKey = (day, pid) => `rm:adv:opened:${day}:${pid}`;
// The Time Travel calendar (lib/advent.ts) has its own doors (Marco,
// 2026-12-01: the reminder is for both calendars): today's Time Travel door,
// and who has opened one this season (so the reminder knows they use it).
const ttOpenedKey = (day, pid) => `rm:adv:tt:${day}:${pid}`;
const TT_SEEN = "rm:adv:tt:seen";
const wonKey = (day, pid) => `rm:ch:won:${day}:${pid}`;

/** The player behind a guest's e-mail: a short one-way hash (same as the high score tables). */
export const playerOf = (email) =>
  crypto.createHash("sha256").update(`retromind-player|${String(email).toLowerCase()}`).digest("hex").slice(0, 16);

// Without VAPID_* settings the key pair is derived from the same secret as
// the guest cookie, so alerts work without any extra setup.
export function vapidKeys() {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  }
  const secret = process.env.GUEST_SECRET || redisToken();
  if (!secret) return null;
  const priv = crypto.createHash("sha256").update(`retromind-vapid|${secret}`).digest();
  const ecdh = crypto.createECDH("prime256v1");
  ecdh.setPrivateKey(priv);
  const b64 = (buf) => buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return { publicKey: b64(ecdh.getPublicKey()), privateKey: b64(priv) };
}

const topicsOf = (record) => (Array.isArray(record.topics) ? record.topics : ["rivals"]);

/**
 * Switches a topic on or off for this device. `body.push` is the browser's
 * subscription (on) or null (off, with `body.endpoint`); without `body.topic`
 * off removes the device altogether ("Delete my data"). Returns
 * { ok, topics } with the topics this device still gets.
 */
const LIVE_HOSTS = ["retromind.vercel.app", "retromind-gaming.vercel.app"];
const GAMING_HOST = "retromind-gaming.vercel.app";
const TT_HOST = "retromind.vercel.app";
/** Reminders that belong to the arcade alone. */
const GAMING_TOPICS = ["challenge", "advent"];

export async function setPush(pid, body, userAgent = "") {
  const endpoint = String(body.push?.endpoint || body.endpoint || "");
  if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000) return { ok: false };
  const topic = TOPICS.includes(body.topic) || body.topic === FEEDBACK ? body.topic : null;
  const field = crypto.createHash("sha256").update(endpoint).digest("hex").slice(0, 16);
  const [raw] = await redis([["HGET", pushKey(pid), field]]);
  let old = null;
  try {
    old = raw ? JSON.parse(raw) : null;
  } catch {
    /* broken entry: start over */
  }
  if (!body.push) {
    const left = old && topic ? topicsOf(old).filter((t) => t !== topic) : [];
    if (left.length) await redis([["HSET", pushKey(pid), field, JSON.stringify({ ...old, topics: left })]]);
    else await redis([["HDEL", pushKey(pid), field]]);
    return { ok: true, topics: left };
  }
  const { keys } = body.push;
  if (!keys || typeof keys.p256dh !== "string" || typeof keys.auth !== "string") return { ok: false };
  // A check-in (body.refresh) only renews site, browser and time, it asks for no topic.
  const topics = body.refresh && old ? topicsOf(old) : [...new Set([...(old ? topicsOf(old) : []), topic || "rivals"])];
  const host = /^[a-z0-9.-]{1,100}(:\d+)?$/.test(String(body.host || "")) ? String(body.host) : old?.host;
  const ua = userAgent ? crypto.createHash("sha256").update(String(userAgent)).digest("hex").slice(0, 12) : old?.ua;
  const sub = {
    subscription: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } },
    lang: body.lang === "de" ? "de" : "en",
    topics,
    ...(host ? { host } : {}),
    ...(ua ? { ua } : {}),
    at: Date.now(),
  };
  await redis([
    ["HSET", pushKey(pid), field, JSON.stringify(sub)],
    ["EXPIRE", pushKey(pid), PUSH_DAYS * 86_400],
  ]);
  return { ok: true, topics };
}

/**
 * The player's notification settings for all devices ({ on, rivals, chat,
 * room }, all booleans), or null to delete them ("Delete my data"). Returns
 * { ok, prefs }.
 */
export async function setPrefs(pid, prefs) {
  if (prefs === null) {
    await redis([["DEL", prefsKey(pid)], ["SREM", REMIND, pid], ["SREM", ADVENT, pid]]);
    return { ok: true, prefs: null };
  }
  if (!prefs || typeof prefs !== "object") return { ok: false };
  const clean = { on: prefs.on !== false };
  for (const t of TOPICS) clean[t] = prefs[t] === true;
  clean.challengeHour = hourOf(prefs.challengeHour);
  await redis([
    ["SET", prefsKey(pid), JSON.stringify(clean), "EX", PUSH_DAYS * 86_400],
    clean.on && clean.challenge ? ["SADD", REMIND, pid] : ["SREM", REMIND, pid],
    clean.on && clean.advent ? ["SADD", ADVENT, pid] : ["SREM", ADVENT, pid],
  ]);
  return { ok: true, prefs: clean };
}

/**
 * Which sign-ups get a message: one per browser (the newest check-in), only
 * on the live sites, and the arcade's reminders only in the arcade. Sign-ups
 * from before 2026-11-30 carry no site; once the player's apps have checked
 * in, those old ones are left out (they are the duplicates).
 */
export function pickDevices(subs, topic, site = null) {
  const known = subs.filter((s) => s.host);
  let pool = known.length ? known.filter((s) => LIVE_HOSTS.includes(s.host)) : subs;
  // site "tt": a message about Time Travel goes to Time Travel where it can.
  if (site === "tt" && pool.some((s) => s.host === TT_HOST)) pool = pool.filter((s) => s.host === TT_HOST);
  else if (GAMING_TOPICS.includes(topic) && pool.some((s) => s.host === GAMING_HOST)) pool = pool.filter((s) => s.host === GAMING_HOST);
  const best = new Map();
  for (const s of pool) {
    const key = s.ua || s.field;
    const had = best.get(key);
    if (!had || (s.at || 0) > (had.at || 0)) best.set(key, s);
  }
  return [...best.values()];
}

/**
 * Sends `message(lang)` → {title, body, tag, chat?} to every device of the
 * player, if their settings allow the topic (without settings: the devices
 * that asked for it). `site` "tt" prefers the Time Travel devices (pickDevices).
 * Returns { sent, off }: how many devices took it, and whether the settings said no.
 */
export async function sendPush(pid, topic, message, site = null) {
  const keys = vapidKeys();
  if (!keys) return { sent: 0, off: false };
  const [subs, rawPrefs] = await redis([["HGETALL", pushKey(pid)], ["GET", prefsKey(pid)]]);
  let prefs = null;
  try {
    prefs = rawPrefs ? JSON.parse(rawPrefs) : null;
  } catch {
    /* broken entry: fall back to the device topics */
  }
  // Switched off for all devices, in general or for this topic.
  if (prefs && (prefs.on === false || (topic !== FEEDBACK && prefs[topic] !== true))) return { sent: 0, off: true };
  if (!subs || !subs.length) return { sent: 0, off: false };
  webpush.setVapidDetails("https://retromind-gaming.vercel.app", keys.publicKey, keys.privateKey);
  const gone = [];
  const all = [];
  for (let i = 0; i < subs.length; i += 2) {
    try {
      all.push({ field: subs[i], ...JSON.parse(subs[i + 1]) });
    } catch {
      gone.push(subs[i]);
    }
  }
  const targets = pickDevices(all.filter((sub) => prefs || topic === FEEDBACK || topicsOf(sub).includes(topic)), topic, site);
  let sent = 0;
  await Promise.all(
    targets.map(async (sub) => {
      try {
        await webpush.sendNotification(sub.subscription, JSON.stringify(message(sub.lang === "de" ? "de" : "en")), { TTL: 86_400, timeout: 5000 });
        sent++;
      } catch (e) {
        // The browser dropped the subscription (app removed, permission taken back).
        if (e?.statusCode === 404 || e?.statusCode === 410) gone.push(sub.field);
        else console.error("push:", e?.statusCode || e?.message || e);
      }
    })
  );
  if (gone.length) await redis([["HDEL", pushKey(pid), ...gone]]);
  return { sent, off: false };
}

/** Tells Marco about new feedback; a tap opens the feedback tab of the admin area. */
export function sendFeedbackPush({ id, categoryLabel, text }) {
  const short = text.replace(/\s+/g, " ");
  return sendPush(
    playerOf(ADMIN_EMAIL),
    FEEDBACK,
    () => ({
      title: `💌 RetroMind Feedback: ${categoryLabel}`,
      body: short.length > 140 ? `${short.slice(0, 139)}…` : short,
      tag: `rm-feedback-${id}`,
      open: "/admin/?tab=feedback",
    }),
    "tt"
  );
}

/** Signs Marco's device up for the feedback alerts (api/admin.js checked that it is him). */
export const setFeedbackPush = (push, body, userAgent) =>
  setPush(playerOf(ADMIN_EMAIL), { push, topic: FEEDBACK, host: body.host, lang: body.lang }, userAgent);

// --- Evening reminder for the daily challenge (gaming/lib/challenge.ts) ---

/** Today in Germany, where the guests live (the app counts days by the device's clock). */
const berlinDay = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
/** The hour in Germany right now (0–23). */
const berlinHour = () => Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Berlin" }).format(new Date()));

/** A player made today's challenge: no reminder for them tonight. */
export async function challengeWon(pid, day) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return { ok: false };
  await redis([["SET", wonKey(day, pid), "1", "EX", 2 * 86_400]]);
  return { ok: true };
}

/**
 * Sends the reminder to everyone who switched it on, hasn't made today's
 * challenge and picked the hour it is now in Germany (default 18:00). Runs
 * once per UTC hour in the afternoon and evening (Vercel crons, vercel.json;
 * both projects run them); each player gets at most one reminder a day.
 */
export async function sendChallengeReminders() {
  const day = berlinDay();
  const hour = berlinHour();
  const [players] = await redis([["SMEMBERS", REMIND]]);
  if (!players?.length) return { day, hour, sent: 0 };
  const rows = await redis(players.flatMap((pid) => [["GET", prefsKey(pid)], ["EXISTS", wonKey(day, pid)]]));
  const due = players.filter((pid, i) => {
    if (rows[2 * i + 1]) return false;
    let wanted = DEFAULT_CHALLENGE_HOUR;
    try {
      wanted = hourOf(JSON.parse(rows[2 * i])?.challengeHour);
    } catch {
      /* broken entry: the default hour */
    }
    return wanted === hour;
  });
  if (!due.length) return { day, hour, sent: 0 };
  const first = await redis(due.map((pid) => ["SET", `rm:ch:sent:${day}:${pid}`, "1", "NX", "EX", 2 * 86_400]));
  const open = due.filter((_, i) => first[i] === "OK");
  await Promise.all(
    open.map((pid) =>
      sendPush(pid, "challenge", (lang) =>
        lang === "de"
          ? { title: "⚡ Deine Tages-Challenge wartet", body: "Noch offen: ein, zwei Minuten in der Spielhalle, 25 Coins. Um Mitternacht kommt die nächste.", tag: "rm-challenge", open: "/gaming/" }
          : { title: "⚡ Your daily challenge is waiting", body: "Still open: a minute or two in the arcade, 25 Coins. A new one starts at midnight.", tag: "rm-challenge", open: "/gaming/" }
      ).catch((e) => console.error("challenge push:", e?.message || e))
    )
  );
  return { day, hour, sent: open.length };
}

// --- Advent calendar (gaming/lib/advent.ts, Marco 2026-11-28) ---

/**
 * A player opened today's door, in the arcade or (app "tt") in Time Travel:
 * no reminder for that calendar tonight.
 */
export async function adventOpened(pid, day, app = "gaming") {
  if (typeof day !== "string" || !/^\d{4}-12-(0[1-9]|1\d|2[0-4])$/.test(day)) return { ok: false };
  if (app === "tt") {
    await redis([
      ["SET", ttOpenedKey(day, pid), "1", "EX", 2 * 86_400],
      ["SADD", TT_SEEN, pid],
      ["EXPIRE", TT_SEEN, 60 * 86_400],
    ]);
  } else {
    await redis([["SET", openedKey(day, pid), "1", "EX", 2 * 86_400]]);
  }
  return { ok: true };
}

/**
 * Tonight's advent message for one player: which doors are still shut
 * (arcade, Time Travel or both) and where it goes. Pure, for the tests.
 */
export function adventMessage({ date, arcadeShut, ttShut }) {
  if (!arcadeShut && !ttShut) return null;
  const big = date === 24;
  const site = arcadeShut ? null : "tt";
  const open = arcadeShut ? "/gaming/" : "/?advent=1";
  const tag = "rm-advent";
  return {
    site,
    message: (lang) => {
      const de = lang === "de";
      // Since 2026-12-07 one calendar for both apps (lib/advent.ts): a door opened in
      // either app counts in both, so this is the usual case.
      if (arcadeShut && ttShut)
        return big
          ? de
            ? { title: "🎁 Heute ist das große Türchen dran!", body: "Hinter Türchen 24 warten dein großes Weihnachtsgeschenk für die Spielhalle und eine Überraschung für die Zeitreise. Frohe Weihnachten!", tag, open }
            : { title: "🎁 Today is the big door!", body: "Behind door 24: your big Christmas present for the arcade and a surprise for Time Travel. Merry Christmas!", tag, open }
          : de
            ? { title: `🎄 Türchen ${date} wartet auf dich`, body: "Hinter dem heutigen Türchen stecken ein Geschenk für die Spielhalle und eine Überraschung für die Zeitreise.", tag, open }
            : { title: `🎄 Door ${date} is waiting for you`, body: "Behind today's door: a present for the arcade and a surprise for Time Travel.", tag, open };
      if (arcadeShut)
        return big
          ? de
            ? { title: "🎁 Heute ist das große Türchen dran!", body: "Türchen 24 im Adventskalender der Spielhalle: dein großes Weihnachtsgeschenk wartet. Frohe Weihnachten!", tag, open }
            : { title: "🎁 Today is the big door!", body: "Door 24 in the arcade's advent calendar: your big Christmas present is waiting. Merry Christmas!", tag, open }
          : de
            ? { title: `🎄 Türchen ${date} wartet auf dich`, body: "Im Adventskalender der Spielhalle liegt heute ein neues Geschenk. Mach es auf!", tag, open }
            : { title: `🎄 Door ${date} is waiting for you`, body: "A new present is waiting in the arcade's advent calendar today. Open it!", tag, open };
      return big
        ? de
          ? { title: "🎁 Heute ist das große Türchen dran!", body: "Türchen 24 im Adventskalender der Zeitreise wartet. Frohe Weihnachten!", tag, open }
          : { title: "🎁 Today is the big door!", body: "Door 24 in the Time Travel advent calendar is waiting. Merry Christmas!", tag, open }
        : de
          ? { title: `🎄 Türchen ${date} wartet auf dich`, body: "Im Adventskalender der Zeitreise ist heute ein neues Türchen dran. Mach es auf!", tag, open }
          : { title: `🎄 Door ${date} is waiting for you`, body: "A new door is waiting in the Time Travel advent calendar today. Open it!", tag, open };
    },
  };
}

/**
 * From December 1 to 24, at 18:00 in Germany: "Door X is waiting" to everyone
 * who wants it and hasn't opened today's door yet; on the 24th the big door.
 * Rides along with the challenge cron (one run per UTC hour).
 */
export async function sendAdventReminders() {
  const day = berlinDay();
  const [, month, date] = day.split("-").map(Number);
  if (month !== 12 || date > 24 || berlinHour() !== ADVENT_HOUR) return { advent: 0 };
  const [players, seen] = await redis([["SMEMBERS", ADVENT], ["SMEMBERS", TT_SEEN]]);
  if (!players?.length) return { advent: 0 };
  const ttUsers = new Set(seen || []);
  const rows = await redis(
    players.flatMap((pid) => [["EXISTS", openedKey(day, pid)], ["EXISTS", ttOpenedKey(day, pid)], ["HVALS", pushKey(pid)]])
  );
  const due = [];
  players.forEach((pid, i) => {
    const hosts = (rows[3 * i + 2] || []).map((raw) => {
      try {
        return JSON.parse(raw).host || null;
      } catch {
        return null;
      }
    });
    // Time Travel counts for anyone who opened a door there this season or
    // gets messages on the Time Travel site.
    const usesTT = ttUsers.has(pid) || hosts.includes(TT_HOST);
    const plan = adventMessage({ date, arcadeShut: !rows[3 * i], ttShut: usesTT && !rows[3 * i + 1] });
    if (plan) due.push({ pid, plan });
  });
  if (!due.length) return { advent: 0 };
  const first = await redis(due.map(({ pid }) => ["SET", `rm:adv:sent:${day}:${pid}`, "1", "NX", "EX", 2 * 86_400]));
  const open = due.filter((_, i) => first[i] === "OK");
  await Promise.all(
    open.map(({ pid, plan }) =>
      sendPush(pid, "advent", plan.message, plan.site).catch((e) => console.error("advent push:", e?.message || e))
    )
  );
  return { advent: open.length };
}
