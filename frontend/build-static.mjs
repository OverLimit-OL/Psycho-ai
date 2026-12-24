// Assemble only the public frontend for the CLI-linked Vercel preview project.
import { cpSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { join } from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
const output = join(root, "output/psychoai-playful/.vercel/output");
const site = join(output, "static");
const landing = join(root, "static/landing");
const identity = join(root, "static/identity");
const version = createHash("sha256");
for (const name of ["site.js", "site.css"])
  version.update(readFileSync(join(landing, name)));
const id = version.digest("hex").slice(0, 12);
mkdirSync(output, { recursive: true });
cpSync(landing, site, { recursive: true });
for (const name of [
  "Web",
  "tokens.css",
  "logo-dark.svg",
  "logo-ink.svg",
  "symbol-ink.svg",
  "symbol-lavender.svg",
]) {
  cpSync(join(identity, name), join(site, "static/identity", name), {
    recursive: true,
  });
}
const html = readFileSync(join(landing, "index.html"), "utf8")
  .replaceAll(/"\.\/site\.(js|css)"/g, `"/site.$1?v=${id}"`)
  .replace(
    "<head>",
    `<head>
    <meta name="robots" content="noindex,nofollow">
    <meta property="og:title" content="PsychoAI — Playful">
    <meta http-equiv="Content-Security-Policy" content="form-action 'none'">
    <script>
      if(location.pathname==="/"){
        const url=new URL(location.href);
        url.searchParams.set("concept","play");
        history.replaceState(null,"",url);
      }
    </script>`,
  );
writeFileSync(join(site, "index.html"), html);
mkdirSync(join(site, "p"), { recursive: true });
const workspace = [
  "dashboard",
  "write",
  "new-entry",
  "settings",
  "history",
  "calendar",
  "insights",
  "p/chat",
];
for (const path of [
  "login",
  "register",
  "licenses",
  "help",
  "privacy",
  ...workspace,
]) {
  const data = {
    view: path === "p/chat" ? "reader" : path === "history" ? "archive" : path,
    csrf: "",
    name: workspace.includes(path) ? "Nour Ahmed" : "",
    email: path === "settings" ? "nour@example.com" : "",
    messages: [],
    props: { staticPreview: true },
  };
  if (path === "licenses") {
    data.props.project = readFileSync(join(root, "LICENSE"), "utf8");
    const bundled = JSON.parse(
      readFileSync(join(landing, "software-licenses.json"), "utf8"),
    );
    data.props.software = bundled.filter(
      ({ name }) => !name.startsWith("@fontsource-variable/"),
    );
    data.props.fonts = [
      ["Pally", join(landing, "Pally-FFL.txt"), "ITF FFL"],
      ["Playpen Sans Arabic", join(landing, "Playpen-Sans-Arabic-LICENSE.txt")],
      ["Fraunces", join(identity, "Fraunces-LICENSE.txt")],
      ["Amiri", join(identity, "Web/fonts/Amiri-LICENSE.txt")],
      ["Readex Pro", join(landing, "Readex-Pro-LICENSE.txt")],
    ].map(([name, path, identifier = "OFL-1.1"]) => ({
      name,
      identifier,
      text: readFileSync(path, "utf8"),
    }));
    for (const entry of bundled.filter(({ name }) =>
      name.startsWith("@fontsource-variable/"),
    )) {
      const family = entry.name.split("/")[1];
      data.props.fonts.push({
        ...entry,
        name: family[0].toUpperCase() + family.slice(1),
      });
    }
  }
  // The lazy editor imports /site.js. Use the identical module URL to share React.
  const shell = workspace.includes(path)
    ? html.replace(`/site.js?v=${id}`, "/site.js")
    : html;
  writeFileSync(
    join(site, path + ".html"),
    shell.replace(
      '<div id="root">',
      () =>
        `<script type="application/json" id="view-data">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script><div id="root">`,
    ),
  );
}
const shortcuts = {
  "setup-api-key": "/settings?section=ai",
  edit: "/settings?section=account",
  "n/chat": "/write?new=1",
};
mkdirSync(join(site, "n"), { recursive: true });
for (const [path, target] of Object.entries(shortcuts)) {
  writeFileSync(
    join(site, path + ".html"),
    `<!doctype html><meta charset="utf-8"><script>location.replace("${target}"+location.hash)</script>`,
  );
}
writeFileSync(
  join(output, "config.json"),
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: "/admin/?", dest: "/index.html", status: 404 },
        { src: "/licenses/?", dest: "/licenses.html" },
        ...[...workspace, "help", "privacy", ...Object.keys(shortcuts)].map(
          (path) => ({ src: "/" + path + "/?", dest: "/" + path + ".html" }),
        ),
        { src: "/login/?", dest: "/login.html" },
        { src: "/register/?", dest: "/register.html" },
        { handle: "filesystem" },
        { src: "/", dest: "/index.html" },
      ],
    },
    null,
    2,
  ),
);
