// Shared by Flask and the standalone Play build.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const landing = join(root, "static/landing");
const identity = join(root, "static/identity");
const notices = {};
notices.project = readFileSync(join(root, "LICENSE"), "utf8");
const bundled = JSON.parse(
  readFileSync(join(landing, "software-licenses.json"), "utf8"),
);
notices.software = bundled.filter(
  ({ name }) => !name.startsWith("@fontsource-variable/"),
);
notices.fonts = [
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
  notices.fonts.push({
    ...entry,
    name: family[0].toUpperCase() + family.slice(1),
  });
}
writeFileSync(join(landing, "notices.json"), JSON.stringify(notices));
