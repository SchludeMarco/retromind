// Admin area backend (only for ADMIN_EMAIL, see api/_admin.js), next to the
// usage numbers in api/stats.js:
// GET  ?view=feedback        → all entries of feedback.md
// POST {action, id}          → "accept": copy into the README as a To Do (like
//                              the link in the feedback mail), "done": tick it
//                              off without a To Do (only feedback.md changes,
//                              which triggers no Vercel build)
// GET  ?view=pushkey         → public key for this device's push sign-up
// POST {action:"feedbackPush", push, host, lang} → feedback alerts on this device
// POST {action:"feedbackPushTest"} → a test alert; how many devices took it
// GET  ?view=live            → which commit each domain serves vs. master
// GET  ?view=version         → public: the commit of this deployment
// GET  ?view=gate            → public: Google client id for /gate.html
// POST {action:"guestLogin", token} → public: Google token of an invited
//                              guest → signed cookie (see api/_guests.js)
// POST {action:"guestLogout"} → public: removes that cookie
// GET  ?view=handoff&to=URL  → public: link to the other domain; a signed-in
//                              guest gets a one-time code along (api/_guests.js)
// GET  ?view=apphandoff      → public: signed-in guest → one-time code for the
//                              Android app (sign-in happened in Chrome)
// GET  ?view=google          → public: whether Google sign-ins can be kept
// POST {action:"googleCode", code} → public: sign-in code → token + kept
//                              sign-in cookie (api/_googleKeep.js)
// POST {action:"googleRefresh"} → public: fresh token from that cookie
// POST {action:"googleSignOut"} → public: removes it (this device only)
// GET  ?view=pass&to=URL     → public: Gästepass für Marcos andere Apps
//                              (APP_ORIGINS); ohne Anmeldung erst zur Gästetür
// POST {action:"appRedeem", code} / {action:"appGuest", email} → nur mit
//                              Header x-apps-secret: Pass einlösen / Gast prüfen
// GET  ?view=guests          → the guest list (+ access: which guests may use
//                              only some apps, for Omni Admin)
// POST {action:"guestAdd"|"guestRemove", email, apps?} → change the guest list
// POST {action:"guestApps", email, apps} → apps a guest may use (null = all)
// POST {action:"guestPassCreate"}  → new guest without e-mail + its links
// POST {action:"guestPassLink", email} → the links of such a guest again
// GET  ?view=guestpass&code=…&next=/… → public: opens a guest link (cookie)

import {
  FEEDBACK_PATH,
  README_PATH,
  addTodo,
  findEntry,
  listEntries,
  markAccepted,
  markDone,
  readFile,
  storeConfigured,
  updateFile,
} from "./_feedbackStore.js";
import { cors, isAdmin, readJsonBody } from "./_admin.js";
import { sendFeedbackPush, setFeedbackPush, vapidKeys } from "./_push.js";
import {
  ADMIN_EMAIL,
  addGuest,
  HANDOFF_ORIGINS,
  HANDOFF_PARAM,
  APP_ORIGINS,
  APP_PASS_PATH,
  appIdForOrigin,
  listAccess,
  mayUseApp,
  noAccessPage,
  setGuestApps,
  appSecretOk,
  addPassGuest,
  isPassGuest,
  makePassCode,
  readPassCode,
  redeemHandoff,
  clearCookie,
  createHandoff,
  googleEmail,
  guestsConfigured,
  isGuest,
  listGuests,
  makeCookie,
  normalizeEmail,
  parkHandoffGoogle,
  readCookie,
  removeGuest,
  validEmail,
} from "./_guests.js";
import {
  clearKeepCookie,
  exchangeCode,
  keepConfigured,
  readKeepValue,
  refreshFromCookie,
} from "./_googleKeep.js";

const REPO = process.env.FEEDBACK_GITHUB_REPO || "SchludeMarco/retromind";
const BRANCH = process.env.FEEDBACK_GITHUB_BRANCH || "master";
const DOMAINS = [
  { id: "zeitreise", label: "Zeitreise", url: "https://retromind.vercel.app", project: "retromind" },
  { id: "gaming", label: "Gaming", url: "https://retromind-gaming.vercel.app", project: "retromind-gaming" },
];
// Commits that only touch these files are skipped by vercel.json's ignoreCommand.
const NO_BUILD_FILES = ["feedback.md"];

const unescape = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">");

async function github(path) {
  const token = process.env.FEEDBACK_GITHUB_TOKEN;
  const res = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "retromind-admin",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`github ${path}: ${res.status}`);
  return res.json();
}

async function feedbackList(res) {
  if (!storeConfigured()) return res.status(200).json({ configured: false, entries: [] });
  const { content } = await readFile(FEEDBACK_PATH);
  const entries = listEntries(content).map((e) => ({ ...e, text: unescape(e.text) }));
  return res.status(200).json({ configured: true, entries });
}

async function feedbackAction(body, res) {
  if (!storeConfigured()) return res.status(503).json({ error: "not_configured" });
  const { action, id } = body;
  if (typeof id !== "string" || !/^fb-[\w-]+$/.test(id)) return res.status(400).json({ error: "bad_id" });
  const { content } = await readFile(FEEDBACK_PATH);
  const entry = findEntry(content, id);
  if (!entry) return res.status(404).json({ error: "not_found" });
  if (entry.status !== "offen") return res.status(409).json({ error: "not_open", status: entry.status });

  if (action === "accept") {
    // README first, then the status, so a failure in between can be retried.
    await updateFile(
      README_PATH,
      (readme) => addTodo(readme, { id, date: entry.date, categoryLabel: entry.categoryLabel, text: entry.text }),
      `README: To Do aus Feedback (${id})`,
    );
    await updateFile(FEEDBACK_PATH, (c) => markAccepted(c, id), `Feedback übernommen (${id})`);
    return res.status(200).json({ status: "übernommen" });
  }
  if (action === "done") {
    await updateFile(FEEDBACK_PATH, (c) => markDone(c, id), `Feedback erledigt (${id})`);
    return res.status(200).json({ status: "erledigt" });
  }
  return res.status(400).json({ error: "bad_action" });
}

// A guest signs in with Google on /gate.html; invited addresses get the cookie
// that middleware.js asks for.
async function guestLogin(body, res) {
  if (!guestsConfigured()) return res.status(503).json({ error: "not_configured" });
  try {
    const email = await googleEmail(String(body.token || ""));
    if (!email) return res.status(401).json({ error: "bad_token" });
    if (!(await isGuest(email))) return res.status(403).json({ error: "not_invited", email });
    res.setHeader("Set-Cookie", await makeCookie(email));
    return res.status(200).json({ ok: true, email });
  } catch (err) {
    console.error("guest login failed", err);
    return res.status(502).json({ error: "upstream" });
  }
}

// The Google sign-in that stays (api/_googleKeep.js).
async function googleKeep(req, body, res) {
  if (!keepConfigured()) return res.status(503).json({ error: "not_configured" });
  try {
    if (body.action === "googleCode") {
      const out = await exchangeCode(String(body.code || ""));
      if (!out) return res.status(401).json({ error: "bad_code" });
      if (out.cookie) res.setHeader("Set-Cookie", out.cookie);
      return res.status(200).json({ accessToken: out.accessToken, expiresIn: out.expiresIn, kept: !!out.cookie });
    }
    if (body.action === "googleRefresh") {
      const out = await refreshFromCookie(req.headers.cookie);
      if (!out.accessToken) {
        if (out.gone) res.setHeader("Set-Cookie", clearKeepCookie());
        return res.status(out.gone ? 401 : 502).json({ error: out.gone ? "signed_out" : "upstream" });
      }
      res.setHeader("Set-Cookie", out.cookie);
      return res.status(200).json({ accessToken: out.accessToken, expiresIn: out.expiresIn });
    }
    if (body.action === "googleSignOut") {
      // Only this device forgets it: revoking at Google would end the kept
      // sign-in on the person's other devices as well.
      res.setHeader("Set-Cookie", clearKeepCookie());
      return res.status(200).json({ ok: true });
    }
  } catch (err) {
    console.error("google keep failed", err);
    return res.status(502).json({ error: "upstream" });
  }
  return res.status(400).json({ error: "bad_action" });
}

// A link to the other edition: guests carry their access along (see
// createHandoff); everyone else simply lands at the other door.
async function handoff(req, res) {
  let target;
  try {
    target = new URL(String(req.query?.to || ""));
  } catch {
    return res.status(400).json({ error: "bad_target" });
  }
  if (!HANDOFF_ORIGINS.includes(target.origin)) return res.status(400).json({ error: "bad_target" });
  target.searchParams.delete(HANDOFF_PARAM);
  try {
    const guest = guestsConfigured() ? await readCookie(req.headers.cookie) : null;
    if (guest) {
      const code = await createHandoff(guest.email);
      target.searchParams.set(HANDOFF_PARAM, code);
      const google = readKeepValue(req.headers.cookie);
      if (google) await parkHandoffGoogle(code, google);
    }
  } catch (err) {
    console.error("handoff failed", err);
  }
  res.setHeader("Location", target.toString());
  return res.status(302).end();
}

// Back into the Android app (Marco 2026-12-19: Google-Anmeldung in der App tut
// nichts). Google blocks sign-ins inside the app's WebView, so the app opens
// /gate.html?app=1 in Chrome; once the guest is signed in there, this hands
// out a one-time code (with the kept Google sign-in parked under it) that the
// app redeems in its own WebView, like a link to the other domain.
async function appHandoff(req, res) {
  try {
    const guest = guestsConfigured() ? await readCookie(req.headers.cookie) : null;
    if (!guest) return res.status(401).json({ error: "guests_only" });
    const code = await createHandoff(guest.email);
    const google = readKeepValue(req.headers.cookie);
    if (google) await parkHandoffGoogle(code, google);
    return res.status(200).json({ code });
  } catch (err) {
    console.error("app handoff failed", err);
    return res.status(502).json({ error: "upstream" });
  }
}

// Gästepass für Marcos andere Apps (api/_guests.js, APP_ORIGINS).
async function appPass(req, res) {
  let target;
  try {
    target = new URL(String(req.query?.to || ""));
  } catch {
    return res.status(400).json({ error: "bad_target" });
  }
  if (!APP_ORIGINS.includes(target.origin)) return res.status(400).json({ error: "bad_target" });
  const back = target.pathname + target.search;
  let guest = null;
  try {
    guest = guestsConfigured() ? await readCookie(req.headers.cookie) : null;
    if (guest && !(await isGuest(guest.email))) guest = null;
    // Invited, but not to this app (Omni Admin): a short note instead of the door.
    if (guest && !(await mayUseApp(guest.email, appIdForOrigin(target.origin)))) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.status(403).send(noAccessPage(appIdForOrigin(target.origin)));
    }
  } catch (err) {
    console.error("app pass failed", err);
  }
  if (!guest) {
    const self = `/api/admin?view=pass&to=${encodeURIComponent(target.toString())}`;
    res.setHeader("Location", `/gate.html?next=${encodeURIComponent(self)}`);
    return res.status(302).end();
  }
  const pass = new URL(APP_PASS_PATH, target.origin);
  pass.searchParams.set("code", await createHandoff(guest.email));
  pass.searchParams.set("next", back);
  res.setHeader("Location", pass.toString());
  return res.status(302).end();
}

async function appApi(req, body, res) {
  if (!appSecretOk(req.headers["x-apps-secret"], body.app)) return res.status(403).json({ error: "forbidden" });
  try {
    const email =
      body.action === "appRedeem" ? await redeemHandoff(body.code) : normalizeEmail(body.email);
    let guest = !!email && (await isGuest(email));
    // Apps that say who they are only let in guests allowed for them (Omni Admin).
    if (guest && typeof body.app === "string") guest = await mayUseApp(email, body.app);
    return res.status(200).json({ guest, email: guest ? email : null });
  } catch (err) {
    console.error("app api failed", err);
    return res.status(502).json({ error: "upstream" });
  }
}

// Gast-Link ohne E-Mail (api/_guests.js): the link sets the guest cookie.
async function guestPass(req, res) {
  const next = String(req.query?.next || "/");
  // Only a path of this site: browsers read "/\\host" and "/<tab>/host" as another one.
  const target = /^\/(?![\/\\])[^\\\x00-\x1f]*$/.test(next) ? next : "/";
  try {
    const email = guestsConfigured() ? await readPassCode(req.query?.code) : null;
    if (email && (await isGuest(email))) {
      res.setHeader("Set-Cookie", await makeCookie(email));
      res.setHeader("Location", target);
      return res.status(302).end();
    }
  } catch (err) {
    console.error("guest pass failed", err);
  }
  // Unknown or switched-off link: the normal door.
  res.setHeader("Location", `/gate.html?next=${encodeURIComponent(target)}`);
  return res.status(302).end();
}

async function passLinks(email) {
  // Each destination gets its own code because every guest link is single-use.
  const [mainCode, gamingCode, futureCode] = await Promise.all([
    makePassCode(email),
    makePassCode(email),
    makePassCode(email),
  ]);
  return {
    email,
    retromind: `${HANDOFF_ORIGINS[0]}/api/admin?view=guestpass&code=${encodeURIComponent(mainCode)}`,
    gaming: `${HANDOFF_ORIGINS[1]}/api/admin?view=guestpass&code=${encodeURIComponent(gamingCode)}`,
    // Back to the Future is its own app: the link sets the guest cookie here
    // and goes on through the normal pass for Marco's other apps (appPass).
    future: `${HANDOFF_ORIGINS[0]}/api/admin?view=guestpass&code=${encodeURIComponent(futureCode)}&next=${encodeURIComponent(
      `/api/admin?view=pass&to=${encodeURIComponent("https://retromind-back-to-the-future.vercel.app/")}`,
    )}`,
  };
}

async function liveCheck(res) {
  const master = await github(`commits/${BRANCH}`);
  const domains = await Promise.all(
    DOMAINS.map(async (d) => {
      const out = { ...d, sha: null, state: "unreachable", behind: 0 };
      try {
        const r = await fetch(`${d.url}/api/admin?view=version`, { cache: "no-store" });
        const v = r.ok ? await r.json() : null;
        out.sha = v?.sha || null;
      } catch {
        return out;
      }
      if (!out.sha) {
        out.state = "unknown";
        return out;
      }
      if (out.sha === master.sha) {
        out.state = "current";
        return out;
      }
      try {
        const cmp = await github(`compare/${out.sha}...${master.sha}`);
        out.behind = cmp.ahead_by || 0;
        const files = (cmp.files || []).map((f) => f.filename);
        out.state = files.length && files.every((f) => NO_BUILD_FILES.includes(f)) ? "current" : "stale";
      } catch {
        out.state = "stale";
      }
      return out;
    }),
  );
  return res.status(200).json({
    master: { sha: master.sha, message: String(master.commit?.message || "").split("\n")[0], date: master.commit?.committer?.date },
    domains,
  });
}

export default async function handler(req, res) {
  if (cors(req, res)) return;
  res.setHeader("Cache-Control", "no-store");
  const view = req.query?.view;

  if (req.method === "GET" && view === "version") {
    return res.status(200).json({ sha: process.env.VERCEL_GIT_COMMIT_SHA || null });
  }
  if (req.method === "GET" && view === "gate") {
    return res.status(200).json({
      clientId: process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || null,
      configured: guestsConfigured(),
    });
  }
  if (req.method === "GET" && view === "handoff") return handoff(req, res);
  if (req.method === "GET" && view === "apphandoff") return appHandoff(req, res);
  if (req.method === "GET" && view === "pass") return appPass(req, res);
  if (req.method === "GET" && view === "guestpass") return guestPass(req, res);
  if (req.method === "GET" && view === "google") return res.status(200).json({ keep: keepConfigured() });
  const body = req.method === "POST" ? await readJsonBody(req) : {};
  if (req.method === "POST" && String(body.action || "").startsWith("google")) return googleKeep(req, body, res);
  if (req.method === "POST" && (body.action === "appRedeem" || body.action === "appGuest")) return appApi(req, body, res);
  if (req.method === "POST" && body.action === "guestLogin") return guestLogin(body, res);
  if (req.method === "POST" && body.action === "guestLogout") {
    res.setHeader("Set-Cookie", clearCookie());
    return res.status(200).json({ ok: true });
  }
  if (!(await isAdmin(req))) return res.status(403).json({ error: "forbidden" });

  try {
    if (req.method === "GET" && view === "guests") {
      if (!guestsConfigured()) return res.status(200).json({ configured: false, guests: [], admin: ADMIN_EMAIL });
      const [guests, access] = await Promise.all([listGuests(), listAccess()]);
      return res.status(200).json({ configured: true, guests, access, admin: ADMIN_EMAIL });
    }
    if (req.method === "POST" && body.action === "guestPassCreate") {
      if (!guestsConfigured()) return res.status(503).json({ error: "not_configured" });
      const links = await passLinks(await addPassGuest());
      const [guests, access] = await Promise.all([listGuests(), listAccess()]);
      return res.status(200).json({ guests, access, links });
    }
    if (req.method === "POST" && body.action === "guestPassLink") {
      const email = normalizeEmail(body.email);
      if (!isPassGuest(email) || !(await isGuest(email))) return res.status(404).json({ error: "not_found" });
      return res.status(200).json({ links: await passLinks(email) });
    }
    if (req.method === "POST" && ["guestAdd", "guestRemove", "guestApps"].includes(body.action)) {
      const email = normalizeEmail(body.email);
      if (!validEmail(email)) return res.status(400).json({ error: "bad_email" });
      const apps = Array.isArray(body.apps) ? body.apps.map(String) : null;
      if (body.action === "guestAdd") {
        await addGuest(email);
        await setGuestApps(email, apps);
      } else if (body.action === "guestApps") {
        if (body.apps !== null && (!apps || apps.length === 0)) return res.status(400).json({ error: "bad_apps" });
        await setGuestApps(email, apps);
      } else await removeGuest(email);
      const [guests, access] = await Promise.all([listGuests(), listAccess()]);
      return res.status(200).json({ guests, access });
    }
    if (req.method === "GET" && view === "feedback") return await feedbackList(res);
    if (req.method === "GET" && view === "pushkey") return res.status(200).json({ key: vapidKeys()?.publicKey || null });
    if (req.method === "POST" && body.action === "feedbackPush") {
      if (!body.push) return res.status(400).json({ error: "bad_push" });
      const { ok } = await setFeedbackPush(body.push, body, req.headers["user-agent"] || "");
      return res.status(ok ? 200 : 400).json({ ok });
    }
    if (req.method === "POST" && body.action === "feedbackPushTest") {
      const de = body.lang === "de";
      return res.status(200).json(
        await sendFeedbackPush({ id: "test", categoryLabel: "Test", text: de ? "Klappt! So meldet sich neues Feedback." : "It works! This is how new feedback shows up." })
      );
    }
    if (req.method === "POST") return await feedbackAction(body, res);
    if (req.method === "GET" && view === "live") return await liveCheck(res);
  } catch (err) {
    console.error("admin failed", err);
    return res.status(502).json({ error: "upstream" });
  }
  return res.status(400).json({ error: "bad_request" });
}
