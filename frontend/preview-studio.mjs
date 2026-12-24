// Serve only the public static build. Never expose the workspace or Flask database.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(
  new URL("../output/psychoai-playful/.vercel/output/static/", import.meta.url),
);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".ico": "image/x-icon",
};
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const page = url.pathname.replace(/\/$/, "");
    const target = resolve(
      root,
      "." +
        (!page || page === "/admin"
          ? "/index.html"
          : extname(page)
            ? page
            : page + ".html"),
    );
    if (!target.startsWith(root) || !mime[extname(target)]) throw Error();
    const body = await readFile(target);
    res.writeHead(page === "/admin" ? 404 : 200, {
      "Content-Type": mime[extname(target)],
      "Cache-Control": "no-store",
    });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(5193, "127.0.0.1", () => console.log("http://127.0.0.1:5193/write"));
