import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const p = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 820 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    window.clips = [];
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.ctx = this.context;
      window.clips.push({ loop: this.loop, length: this.buffer.duration });
      return start.apply(this, args);
    };
  });
  await p.goto("http://127.0.0.1:5193/settings?section=account");
  const controls = p.locator(".pref-card .nature-controls");
  const wind = controls.locator(".wind-secret");
  const choices = controls.locator(".sound-scenes button");
  await choices.nth(1).tap();
  await wind.tap();
  await wind.tap();
  assert.equal(await choices.count(), 3);
  await wind.tap();
  assert.equal(await choices.count(), 6);
  assert.equal(await p.evaluate(() => window.clips.length), 0);
  await choices.nth(3).tap();
  await controls.locator(".sound-player button").tap();
  await p.waitForFunction(() => window.clips.length === 1);
  await controls.locator("input").fill("14");
  await p.click("header .language [lang=en]");
  await p.click("header .nature-trigger");
  const dialog = p.locator(".nature-dialog");
  const buttons = dialog.locator(".sound-scenes button");
  assert.equal(await buttons.nth(3).getAttribute("aria-pressed"), "true");
  for (const i of [4, 5]) {
    await buttons.nth(i).tap();
    await p.waitForFunction((n) => window.clips.length === n, i - 2);
  }
  assert.deepEqual(
    await p.evaluate(() =>
      window.clips.map((c) => c.loop && Math.round(c.length)),
    ),
    [12, 16, 32],
  );
  await p.setViewportSize({ width: 320, height: 720 });
  await dialog.screenshot({ path: "../output/playwright/unlocked.png" });
  assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await p.keyboard.press("Escape");
  await p.setViewportSize({ width: 1280, height: 860 });
  await p.click('header a[href="/write"]');
  await p.waitForSelector(".studio");
  assert.equal(await p.evaluate(() => window.ctx.state), "running");
  await p.click("header .nature-trigger");
  assert.equal(
    await dialog.locator("[aria-pressed=true]").innerText(),
    "Carpet cleaning",
  );
  await dialog.locator(".sound-player button").tap();
  await p.waitForFunction(() => window.ctx.state === "suspended");
  await p.reload();
  await p.click("header .nature-trigger");
  assert.equal(await buttons.count(), 3);
  assert.equal(
    await dialog.locator("[aria-pressed=true]").innerText(),
    "Ocean waves",
  );
  for (let i = 0; i < 3; i++) await dialog.locator(".wind-secret").tap();
  assert.equal(await buttons.count(), 6);
  assert.equal(await dialog.locator("input").inputValue(), "14");
  assert.equal(await p.evaluate(() => window.clips.length), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Silent unlock, three independent loops, journal, pause, refresh reset and re-unlock passed",
  );
} finally {
  await browser.close();
}
