// The 30-second preview of a song, for the muffled music in front of the
// gaming hall (Marco, 2026-10-08: outside it should sound dull and bassy, but
// be exactly the song that plays inside). Spotify's own player can't be run
// through a filter in the browser, so the door plays this short clip of the
// same song through a low-pass instead, and inside Spotify plays it in full.
//
// GET /api/spotify-preview?track=<spotify id>&q=<title · artist>
// 1. Spotify's public embed page of the track names its preview clip
//    (p.scdn.co/mp3-preview/…).
// 2. If there is none, Deezer's public search finds the same song by title
//    and artist and has a preview clip too.
// The clip is fetched here on the server and passed on as audio, so the
// visitor's browser never contacts Spotify's or Deezer's preview servers.
// With strict=1 only a song that is really by that artist will do (the boom boxes on
// the street, lib/streetSongs.ts); q may then be an artist alone: the best-known song,
// named in X-Song-Title.
// GET /api/spotify-preview?band=<name>&from=<year>&to=<year>: JSON, songs of a band from
// those years ({ songs: [{ id, title, year }] }); ?deezer=<id> is then the clip of one.
// Nothing from the visitor's request goes upstream except the song. 404 when
// no clip is found; the app then plays its own muffled recording.

const TRACK_ID = /^[A-Za-z0-9]{22}$/;
const USER_AGENT = "Mozilla/5.0 (compatible; RetroMind/2.0; +https://retromind.vercel.app)";
const PREVIEW_HOSTS = [/^p\.scdn\.co$/, /^cdns?-preview-[a-z0-9-]+\.dzcdn\.net$/, /^cdnt-preview\.dzcdn\.net$/];
// Vercel functions answer with at most 4.5 MB; a 30 s mp3 is well below 1 MB.
const MAX_BYTES = 4 * 1024 * 1024;

async function spotifyPreview(id) {
  try {
    const res = await fetch(`https://open.spotify.com/embed/track/${id}`, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "en;q=0.8" },
    });
    if (!res.ok) return null;
    const html = await res.text();
    const m = html.match(/https:\\?\/\\?\/p\.scdn\.co\\?\/mp3-preview\\?\/[A-Za-z0-9]+/);
    return m ? m[0].replace(/\\\//g, "/") : null;
  } catch {
    return null;
  }
}

const plain = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "");

async function deezerPreview(q, strict) {
  const [rawTitle, artist] = q.split(" · ");
  // Spotify's "Run to the Hills - 2015 Remaster": Deezer knows the song by its plain title.
  const title = (rawTitle || "").replace(/\s+-\s+.*$/, "").trim();
  if (!title) return null;
  const query = artist ? `${artist.split(",")[0].trim()} ${title}` : title;
  try {
    const res = await fetch(`https://api.deezer.com/search?limit=${strict ? 15 : 1}&q=${encodeURIComponent(query)}`, {
      headers: { "User-Agent": USER_AGENT },
    });
    if (!res.ok) return null;
    const data = await res.json();
    let hits = (Array.isArray(data?.data) ? data.data : []).filter((h) => !strict || h?.preview);
    if (strict) {
      const who = plain(artist || rawTitle);
      hits = hits.filter((h) => plain(h.artist?.name) === who);
      // Rather the song itself than a live or remixed one.
      if (artist) hits = hits.filter((h) => plain(h.title).includes(plain(title))).sort((a, b) => a.title.length - b.title.length);
    }
    const url = hits[0]?.preview;
    return typeof url === "string" && url.startsWith("https://") ? { url, title: hits[0].title_short || hits[0].title } : null;
  } catch {
    return null;
  }
}

const deezer = async (path) => {
  const res = await fetch(`https://api.deezer.com${path}`, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`deezer ${res.status}`);
  const data = await res.json();
  // Deezer answers 200 with an error inside, for instance when asked too often.
  if (data?.error) throw new Error(`deezer ${data.error.code}`);
  return data;
};
const LATER = /anniversary|remaster|best of|greatest|collection|essential|anthology|\blive\b/i;
const NOT_THE_SONG = /\b(live|remix|mix|demo|acoustic|instrumental|karaoke|interview|commentary|intro|outro|interlude|radio edit)\b/i;

/** Songs of a band that came out in those years; else the last ones before; else its best known. */
async function bandSongs(band, from, to) {
  const found = await deezer(`/search/artist?limit=15&q=${encodeURIComponent(band)}`);
  const artist = (found.data ?? []).filter((a) => plain(a.name) === plain(band)).sort((a, b) => (b.nb_fan ?? 0) - (a.nb_fan ?? 0))[0];
  if (!artist) return [];
  const all = new Map();
  const add = (t, year) => {
    const key = plain(t.title_short || t.title);
    if (!t.preview || !key || NOT_THE_SONG.test(t.title) || (t.duration ?? 200) < 75) return;
    if (!all.has(key)) all.set(key, { id: t.id, title: t.title_short || t.title, year, rank: t.rank ?? 0 });
  };
  const albums = ((await deezer(`/artist/${artist.id}/albums?limit=100`)).data ?? [])
    .map((a) => ({ id: a.id, title: a.title, type: a.record_type, fans: a.fans ?? 0, year: Number(String(a.release_date).slice(0, 4)) }))
    .filter((a) => a.year > 1900 && a.type !== "compile" && !LATER.test(a.title));
  const rank = (a, b) => (a.type === "album" ? 0 : 1) - (b.type === "album" ? 0 : 1) || b.fans - a.fans;
  let pick = albums.filter((a) => a.year >= from && a.year <= to).sort(rank);
  if (!pick.length) pick = albums.filter((a) => a.year < from).sort((a, b) => b.year - a.year);
  const tracks = await Promise.all(pick.slice(0, 5).map((a) => deezer(`/album/${a.id}/tracks?limit=40`).then((d) => [a, d.data ?? []], () => [a, []])));
  for (const [a, list] of tracks) for (const t of [...list].sort((x, y) => (y.rank ?? 0) - (x.rank ?? 0)).slice(0, 7)) add(t, a.year);
  if (!all.size) for (const t of (await deezer(`/artist/${artist.id}/top?limit=15`)).data ?? []) add(t, null);
  return [...all.values()].sort((a, b) => b.rank - a.rank).slice(0, 18).map(({ id, title, year }) => ({ id, title, year }));
}

async function deezerClip(id) {
  try {
    const url = (await deezer(`/track/${id}`)).preview;
    return typeof url === "string" && url.startsWith("https://") ? url : null;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).end();
  }
  const track = String(req.query?.track ?? "");
  const q = String(req.query?.q ?? "").slice(0, 160);
  const band = String(req.query?.band ?? "").trim().slice(0, 80);
  if (band) {
    const year = (v, or) => (/^\d{4}$/.test(String(v ?? "")) ? Number(v) : or);
    try {
      const songs = await bandSongs(band, year(req.query?.from, 1900), year(req.query?.to, 2100));
      res.setHeader("Cache-Control", "private, max-age=86400");
      return res.status(200).json({ songs });
    } catch (e) {
      console.error("band songs:", e?.message || e);
      res.setHeader("Cache-Control", "no-store");
      return res.status(502).json({ error: "upstream" });
    }
  }
  const clip = String(req.query?.deezer ?? "");
  if (clip && !/^\d{1,15}$/.test(clip)) return res.status(400).json({ error: "bad_track" });
  if (track && !TRACK_ID.test(track)) return res.status(400).json({ error: "bad_track" });
  if (!track && !q && !clip) return res.status(400).json({ error: "no_song" });

  const strict = req.query?.strict === "1";
  const fromTrack = track ? await spotifyPreview(track) : null;
  const found = !fromTrack && q ? await deezerPreview(q, strict) : null;
  const url = clip ? await deezerClip(clip) : fromTrack || found?.url;
  const notFound = () => {
    res.setHeader("Cache-Control", "public, s-maxage=3600");
    return res.status(404).json({ error: "no_preview" });
  };
  if (!url) return notFound();
  let target;
  try {
    target = new URL(url);
  } catch {
    return notFound();
  }
  if (!PREVIEW_HOSTS.some((re) => re.test(target.hostname))) return notFound();

  let upstream;
  try {
    upstream = await fetch(target, { headers: { "User-Agent": USER_AGENT } });
  } catch {
    return res.status(502).json({ error: "upstream" });
  }
  const type = upstream.headers.get("content-type") || "audio/mpeg";
  if (!upstream.ok || !type.startsWith("audio/")) return notFound();
  const body = Buffer.from(await upstream.arrayBuffer());
  if (body.length > MAX_BYTES) return res.status(413).json({ error: "too_large" });

  res.setHeader("Content-Type", type);
  if (strict && found?.title) res.setHeader("X-Song-Title", encodeURIComponent(found.title));
  // Only the visitor's own browser may keep the clip; our CDN stores no copy
  // of someone else's recording.
  res.setHeader("Cache-Control", "private, max-age=86400");
  return res.status(200).send(body);
}
