import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const context = await browser.newContext({
    timezoneId: "Africa/Cairo",
    reducedMotion: "no-preference",
  });
  const p = await context.newPage();
  p.setDefaultTimeout(5000);
  const origin = "http://127.0.0.1:5193";
  await p.clock.install({ time: new Date("2026-12-24T23:57:00+02:00") });
  await p.goto(origin + "/write?new=1");
  const fire = p.locator(".profile-toggle .daily-fire");
  await p.waitForSelector(".studio-text");
  await p.click(".journal-moods button:first-child");
  await p.waitForSelector("[data-save=saved]");
  assert.equal(await fire.count(), 0);
  await p.fill(".studio-text", "A winter walk");
  await fire.waitFor();
  await fire.locator(".cel-flame-outer animate").waitFor({ state: "attached" });
  assert.equal(await fire.locator("animate").count(), 2);
  for (const width of [1366, 390, 320]) {
    await p.setViewportSize({ width, height: 820 });
    assert.ok(
      await fire.evaluate((el) => {
        const frame = el.getBoundingClientRect();
        const face = el.parentElement
          .querySelector(".profile-avatar")
          .getBoundingClientRect();
        const bar = el.closest("header").getBoundingClientRect();
        return (
          Math.abs(frame.x + frame.width / 2 - face.x - face.width / 2) < 0.1 &&
          Math.abs(
            frame.y + (frame.height * 68) / 128 - face.y - face.height / 2,
          ) < 0.1 &&
          frame.width === 40 &&
          Math.abs(face.width - 27) < 0.1 &&
          frame.top >= bar.top &&
          frame.bottom <= bar.bottom
        );
      }),
      "Flame fit at " + width,
    );
  }
  await p.setViewportSize({ width: 1366, height: 820 });
  assert.equal(await fire.locator(".cel-shard").count(), 5);
  const motion = await fire.evaluate((svg) => {
    svg.pauseAnimations();
    const body = svg.querySelector(".cel-flame-outer");
    const core = svg.querySelector(".cel-flame-inner");
    const shapes = [new Set(), new Set()];
    let covered = true;
    for (let frame = 0; frame < 24; frame++) {
      svg.setCurrentTime((frame * 1.4) / 24);
      [body, core].forEach((layer, index) =>
        shapes[index].add(layer.getTotalLength()),
      );
      for (let angle = 0; angle < 360; angle++) {
        const a = (angle * Math.PI) / 180;
        if (
          !body.isPointInFill(
            new DOMPoint(60 + 39.5 * Math.cos(a), 68 + 39.5 * Math.sin(a)),
          )
        )
          covered = false;
      }
    }
    svg.unpauseAnimations();
    return { covered, changing: shapes.every((set) => set.size > 20) };
  });
  assert.deepEqual(motion, { covered: true, changing: true });
  await p.click("header nav [href='/dashboard']");
  await p.reload();
  await fire.waitFor();
  await p.emulateMedia({ reducedMotion: "reduce" });
  await fire.locator("animate").first().waitFor({ state: "detached" });
  assert.equal(
    await fire.evaluate((svg) => svg.getAnimations({ subtree: true }).length),
    0,
  );
  for (const lang of ["ar", "en"]) {
    await p.click(".language [lang=" + lang + "]");
    await p.evaluate(() => document.fonts.ready);
    for (const width of [1366, 1200, 1199, 1131, 1100, 1021, 981]) {
      await p.setViewportSize({ width, height: 820 });
      assert.ok(
        await p.evaluate(() => {
          let [h, n, a, l] = [
            "header",
            "header nav",
            "header .actions",
            ".play-brand",
          ].map((sel) => document.querySelector(sel).getBoundingClientRect());
          return (
            Math.abs(n.x + n.width / 2 - h.x - h.width / 2) < 1 &&
            n.right + 3 < a.x &&
            n.x > l.right + 3
          );
        }),
        lang + width,
      );
    }
  }
  await p.setViewportSize({ width: 320, height: 568 });
  await p.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await p.waitForSelector('html[data-theme="dark"]');
  await p.click(".profile-toggle");
  await p.waitForSelector("#desk-options .daily-fire");
  assert.ok(
    await p
      .locator(".writing-streak")
      .evaluate(
        (label) =>
          getComputedStyle(label).color ===
          getComputedStyle(label.previousElementSibling).color,
      ),
    "Dark menu streak uses the profile name's readable text color",
  );
  await p.keyboard.press("Escape");
  await p.clock.fastForward(185000);
  await fire.waitFor({ state: "detached" });
  await p.reload();
  await p.waitForSelector(".page-row");
  assert.equal(await fire.count(), 0);
  await p.goto(origin + "/write");
  await p.fill(".studio-text", "A new thought after midnight");
  await fire.waitFor();
  await p.goto(origin + "/settings?section=account");
  await p.waitForSelector(".picture-setting .daily-fire");
  assert.ok(
    await p.locator(".picture-setting .daily-fire").evaluate((el) => {
      const frame = el.getBoundingClientRect();
      const face = el.parentElement
        .querySelector(".profile-avatar")
        .getBoundingClientRect();
      return (
        frame.width === 88 &&
        Math.abs(face.width - 59.4) < 0.1 &&
        Math.abs(face.x + face.width / 2 - frame.x - 44) < 0.1 &&
        Math.abs(
          face.y + face.height / 2 - frame.y - (frame.height * 68) / 128,
        ) < 0.1
      );
    }),
  );
  await p.click(".flame-switch");
  await fire.waitFor({ state: "detached" });
  await p.reload();
  await p.waitForSelector(".flame-switch[aria-checked=false]");
  await p.click(".profile-toggle");
  assert.match(await p.innerText(".writing-streak"), /2-day streak/);
  await p.keyboard.press("Escape");
  await p.click(".flame-switch");
  await fire.waitFor();
  console.log(
    "Writing flame, saved state, midnight, mobile menu and centered navigation passed",
  );
} finally {
  await browser.close();
}
