// Streams a generated Veo video through the server so the API key (needed as a
// query parameter on the download endpoint) never appears in the browser.

import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

export default async function handler(req, res) {
  const apiKey = process.env.GEMINI_API_KEY;
  const uri = typeof req.query.uri === "string" ? req.query.uri : "";

  if (!apiKey) {
    res.status(503).end("Server configured without a key.");
    return;
  }

  let target;
  try {
    target = new URL(uri);
  } catch {
    res.status(400).end("Invalid URL.");
    return;
  }
  // Only the Gemini API's own files. Other googleapis.com hosts (Cloud Storage
  // for one) serve anybody's content, and their owners could read our key in
  // their access logs.
  if (target.origin !== "https://generativelanguage.googleapis.com" || !/^\/[\w.]+\/files\//.test(target.pathname)) {
    res.status(400).end("Source not allowed.");
    return;
  }

  target.searchParams.set("key", apiKey);

  try {
    const upstream = await fetch(target.toString());
    if (!upstream.ok || !upstream.body) {
      res.status(502).end("Video could not be loaded.");
      return;
    }
    res.setHeader("Content-Type", upstream.headers.get("content-type") || "video/mp4");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="retromind-ki-video.mp4"'
    );
    // Passed on piece by piece: in one piece Vercel allows only 4.5 MB.
    res.status(200);
    await pipeline(Readable.fromWeb(upstream.body), res);
  } catch (e) {
    console.error("video proxy error:", e?.message || e);
    if (res.headersSent) res.destroy();
    else res.status(502).end("Video proxy error.");
  }
}
