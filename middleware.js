// "Nur für Eingeladene" (Marco, 2026-10-15): RetroMind is a private offer for
// the people Marco invited, not a public website. Every request needs the
// signed guest cookie from /gate.html (api/_guests.js); without it pages
// redirect to the gate and API calls get 401. Open without a cookie: the gate
// itself, the legal pages, the admin API (it checks Google itself; the gate
// signs in through it) and the approve link in the feedback mail. The guest
// list is checked again at most once a day, so removing someone takes effect
// within a day. Links between the two domains carry a guest's access along
// as a one-time code (takeHandoff). Preview deployments are left alone (Vercel protects those).

import { next } from "@vercel/functions";
import {
  HANDOFF_PARAM,
  RECHECK_AFTER,
  clearCookie,
  guestsConfigured,
  isGuest,
  makeCookie,
  editionAppId,
  mayUseApp,
  noAccessPage,
  readCookie,
  redeemHandoff,
  takeHandoffGoogle,
} from "./api/_guests.js";
import { keepCookie } from "./api/_googleKeep.js";

const OPEN = [
  /^\/gate\.html$/,
  /^\/(datenschutz|privacy|impressum|imprint)\.html$/,
  /^\/legal\.css$/,
  /^\/retromind-logo-header\.webp$/,
  /^\/favicon\.ico$/,
  /^\/robots\.txt$/,
  // Installing as an app: Android fetches the manifest and its icons without
  // the guest cookie, so a closed door here made "Install app" disappear.
  // They hold no personal data.
  /^\/(gaming\/)?(manifest\.webmanifest|sw\.js|apple-touch-icon\.png|icon-(192|512|maskable-512)\.png|favicon-48\.png)$/,
  /^\/api\/admin$/,
  /^\/api\/feedback-approve$/,
  // Vercel's daily cron comes without a guest cookie; the handler checks it itself.
  /^\/api\/cron-challenge$/,
];

export const config = {
  // Built JavaScript and CSS hold no personal data and stay out of the check,
  // which saves middleware calls; the pages that load them are checked. The
  // same goes for the emulator (public GPL software and free homebrew games,
  // several files per game start).
  matcher: ["/((?!assets/|emulator/).*)"],
};

const isPage = (request) =>
  request.headers.get("sec-fetch-mode") === "navigate" || (request.headers.get("accept") || "").includes("text/html");

function deny(request, url) {
  if (url.pathname.startsWith("/api/") || !isPage(request)) {
    return new Response(JSON.stringify({ error: "guests_only" }), {
      status: 401,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
  const gate = new URL("/gate.html", url);
  gate.searchParams.set("next", url.pathname + url.search);
  return new Response(null, {
    status: 302,
    headers: { Location: gate.toString(), "Cache-Control": "no-store", "Set-Cookie": clearCookie() },
  });
}

// A missing or unreachable guest database must never turn a protected app open.
function serviceUnavailable(request, url) {
  const headers = { "Cache-Control": "no-store", "Retry-After": "30" };
  if (url.pathname.startsWith("/api/") || !isPage(request)) {
    return new Response(JSON.stringify({ error: "guest_access_temporarily_unavailable" }), {
      status: 503,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  }
  return new Response(
    "<!doctype html><html lang=\"de\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Kurzzeitig nicht erreichbar</title><body style=\"font:16px system-ui;max-width:38rem;margin:12vh auto;padding:1.5rem;background:#081525;color:#e8eef8\"><h1>RetroMind ist kurzzeitig nicht erreichbar.</h1><p>Die Zugangsdatenbank kann gerade nicht geprüft werden. Bitte versuche es in wenigen Minuten erneut.</p></body></html>",
    { status: 503, headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } },
  );
}

function denyApp(request, url, edition) {
  if (url.pathname.startsWith("/api/")) {
    return new Response(JSON.stringify({ error: "app_access_denied" }), {
      status: 403,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
  if (isPage(request)) {
    return new Response(noAccessPage(edition), {
      status: 403,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  return new Response("app_access_denied", {
    status: 403,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

// Coming from the other edition with a one-time code (api/admin.js ?view=handoff):
// the guest gets this domain's cookie and the same address without the code.
async function takeHandoff(url) {
  const code = url.searchParams.get(HANDOFF_PARAM);
  const clean = new URL(url);
  clean.searchParams.delete(HANDOFF_PARAM);
  const headers = new Headers({ Location: clean.toString(), "Cache-Control": "no-store" });
  try {
    const email = await redeemHandoff(code);
    if (email && (await isGuest(email))) {
      headers.append("Set-Cookie", await makeCookie(email));
      // The kept Google sign-in comes along (api/_googleKeep.js).
      const google = await takeHandoffGoogle(code);
      if (google) headers.append("Set-Cookie", keepCookie(google));
    }
  } catch {
    // Database hiccup: the guest just meets the door once more.
  }
  return new Response(null, { status: 302, headers });
}

export default async function middleware(request) {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return next();

  const url = new URL(request.url);
  if (url.searchParams.has(HANDOFF_PARAM)) return takeHandoff(url);
  if (OPEN.some((re) => re.test(url.pathname))) return next();

  // Fail closed: without a configured guest store, protected routes return 503.
  if (!guestsConfigured()) return serviceUnavailable(request, url);

  const guest = await readCookie(request.headers.get("cookie"));
  if (!guest) return deny(request, url);

  // Check membership and app entitlement for pages AND API requests. This also
  // makes removals and changed app permissions effective on the next request.
  const edition = editionAppId(url.hostname, url.pathname);
  let active;
  let allowed;
  try {
    active = await isGuest(guest.email);
    if (!active) return deny(request, url);
    allowed = await mayUseApp(guest.email, edition);
  } catch {
    // A Redis/network error is not proof of authorization: fail closed.
    return serviceUnavailable(request, url);
  }

  if (!allowed) return denyApp(request, url, edition);

  // Refresh the signed cookie only after a successful live authorization check.
  if (guest.age > RECHECK_AFTER) {
    return next({ headers: { "Set-Cookie": await makeCookie(guest.email) } });
  }
  return next();
}
