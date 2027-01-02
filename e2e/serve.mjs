/**
 * Serves the built site the way GitHub Pages does: static files, with
 * index.html returned for any unknown path so client-side routes work.
 */
import http from "http";
import { readFile } from "fs/promises";
import { extname, join, normalize } from "path";

const ROOT = new URL("../frontend/dist/", import.meta.url).pathname;
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json",
  ".ico": "image/x-icon", ".woff2": "font/woff2",
};

http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  // normalize + the ROOT prefix check keeps "../" out of the served tree.
  const target = normalize(join(ROOT, path === "/" ? "index.html" : path));

  try {
    if (!target.startsWith(ROOT)) throw new Error("outside root");
    const body = await readFile(target);
    res.writeHead(200, { "Content-Type": TYPES[extname(target)] || "application/octet-stream" });
    res.end(body);
  } catch {
    // SPA fallback, as deploy-pages.yml sets up with 404.html.
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(await readFile(join(ROOT, "index.html")));
  }
}).listen(Number(process.env.SITE_PORT || 39700), () =>
  console.log(`site on ${process.env.SITE_PORT || 39700}`));
