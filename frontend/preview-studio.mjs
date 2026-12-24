// Serve only the public static build. Never expose the workspace or Flask database.
import { createServer, request } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, join } from "node:path";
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
    // Local preview only. Do not put admin pages in the static release.
    if (
      process.env.PSYCHOAI_LOCAL_ADMIN === "1" &&
      (page.startsWith("/admin-") || page.startsWith("/static/landing/"))
    ) {
      const upstream = request(
        {
          hostname: "127.0.0.1",
          port: 5196,
          path: url.pathname + url.search,
          method: req.method,
          headers: req.headers,
        },
        (response) => {
          res.writeHead(response.statusCode, response.headers);
          response.pipe(res);
        },
      );
      upstream.on("error", () => {
        if (!res.headersSent) res.writeHead(502);
        res.end("Local admin service unavailable");
      });
      req.pipe(upstream);
      return;
    }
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
    res.writeHead(404, { "Content-Type": mime[".html"] });
    res.end(await readFile(join(root, "404.html")).catch(() => "404"));
  }
}).listen(5193, "127.0.0.1", () => console.log("http://127.0.0.1:5193/write"));
