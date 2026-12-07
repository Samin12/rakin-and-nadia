// Rakin & Nadia · local preview server. Zero dependencies.
//   node server.mjs            -> http://localhost:8846
//   PORT=9000 node server.mjs
// Serves public/ exactly as GitHub Pages would (static files, relative paths), with
// HTTP Range support so audio/video seek normally. The same files can be served from
// any sub-path (e.g. https://samin12.github.io/rakin-and-nadia/) with no changes.
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, join, normalize, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "public");
const PORT = Number(process.env.PORT || 8846);
const HOST = process.env.HOST || "0.0.0.0";
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon",
  ".mp4": "video/mp4", ".mp3": "audio/mpeg", ".ics": "text/calendar; charset=utf-8", ".txt": "text/plain; charset=utf-8",
};

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    // Mirror the GitHub Pages sub-path locally too: /rakin-and-nadia/... -> /...
    path = path.replace(/^\/rakin-and-nadia(?=\/|$)/, "") || "/";
    if (path.endsWith("/")) path += "index.html";
    const file = normalize(join(ROOT, path));
    if (file !== ROOT && !file.startsWith(ROOT + sep)) { res.writeHead(403).end(); return; }
    const st = await stat(file).catch(() => null);
    if (!st || !st.isFile()) { res.writeHead(404, { "content-type": "text/plain" }).end("Not found"); return; }
    const type = TYPES[extname(file).toLowerCase()] || "application/octet-stream";
    const headers = { "content-type": type, "accept-ranges": "bytes", "cache-control": file.endsWith("clips.json") ? "no-store" : "no-cache" };
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
    if (range) {
      const start = range[1] ? Number(range[1]) : Math.max(0, st.size - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), st.size - 1) : st.size - 1;
      if (start >= st.size || start > end) { res.writeHead(416, { "content-range": `bytes */${st.size}` }).end(); return; }
      res.writeHead(206, { ...headers, "content-range": `bytes ${start}-${end}/${st.size}`, "content-length": end - start + 1 });
      if (req.method === "HEAD") return res.end();
      createReadStream(file, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, { ...headers, "content-length": st.size });
    if (req.method === "HEAD") return res.end();
    createReadStream(file).pipe(res);
  } catch (e) {
    res.writeHead(500).end();
  }
}).listen(PORT, HOST, () => {
  console.log(`Rakin & Nadia · http://localhost:${PORT}/  (also /rakin-and-nadia/)`);
});
