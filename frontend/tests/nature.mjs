import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 900 },
    reducedMotion: "reduce",
  });
  const origin = "http://127.0.0.1:5193";
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const recordings = new Set();
  p.on("request", (r) => {
    const url = new URL(r.url());
    if (url.pathname.endsWith(".mp3")) {
      if (url.origin !== origin) errors.push(r.url());
      recordings.add(url.pathname);
    }
    if (r.resourceType() === "media" || r.method() !== "GET")
      errors.push(r.url());
  });
  p.setDefaultTimeout(4500);
  // Measure the signal at the output of the actual Web Audio graph.
  await p.addInitScript(() => {
    window.loops = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.loops.push([this.loop, this.buffer.duration]);
      return start.apply(this, args);
    };
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (target, ...args) {
      if (target === this.context.destination) {
        const analyser = this.context.createAnalyser();
        connect.call(this, analyser);
        window.level = () => {
          const samples = new Float32Array(analyser.fftSize);
          analyser.getFloatTimeDomainData(samples);
          return Math.max(...samples.map(Math.abs));
        };
        // Compare how much high-frequency detail reaches the speakers.
        window.brightness = () => {
          const samples = new Float32Array(analyser.fftSize);
          analyser.getFloatTimeDomainData(samples);
          let energy = 0,
            difference = 0;
          for (let i = 1; i < samples.length; i++) {
            energy += samples[i] ** 2;
            difference += (samples[i] - samples[i - 1]) ** 2;
          }
          return Math.sqrt(difference / energy);
        };
        window.context = this.context;
      }
      return connect.call(this, target, ...args);
    };
  });
  await p.goto(origin + "/settings?section=account");
  await p.click("header .language [lang=en]");
  const shot = (name) =>
    p.screenshot({ path: "../output/playwright/nature-" + name + ".png" });
  const controls = p.locator(".pref-card .nature-controls");
  await controls.scrollIntoViewIfNeeded();
  await shot("settings");
  assert(await p.evaluate(() => !window.context));
  assert.equal(recordings.size, 0);
  assert.equal(await p.locator(".licenses-link").getAttribute("href"), "/licenses");
  assert.equal(await p.locator(".nature-credits").count(), 0);
  await controls.locator(".sound-player button").click();
  const profiles = [];
  for (let i = 0; i < 3; i++) {
    if (i) await controls.locator(".sound-scenes button").nth(i).click();
    await p.waitForFunction((n) => window.loops.length === n, i + 1);
    await p.waitForTimeout(900);
    const peak = await p.evaluate(() => window.level());
    console.log("Scene", i, "peak", peak);
    assert(peak > 0.0001 && peak < 1);
    const profile = await p.evaluate(async () => {
      const values = [];
      for (let j = 0; j < 20; j++) {
        values.push(window.brightness());
        await new Promise((resolve) => setTimeout(resolve, 80));
      }
      return values.sort((a, b) => a - b)[10];
    });
    profiles.push(profile);
  }
  assert.equal(recordings.size, 3);
  const loops = await p.evaluate(() => window.loops);
  assert(loops.every(([loop, duration]) => loop && Math.abs(duration - 40) < 0.1));
  console.log("Median brightness", profiles);
  const [rain, surf, wind] = profiles;
  assert(
    rain > surf * 1.25 && surf > wind * 1.25,
    "Scenes should have distinct spectra",
  );
  // A late response must never replace the final choice.
  await controls.locator(".sound-scenes").evaluate((el) => {
    const buttons = el.querySelectorAll("button");
    for (const button of buttons) button.click();
  });
  await p.waitForTimeout(800);
  assert.equal(await p.evaluate(() => window.loops.length), 3);
  await controls.locator("input").fill("0");
  await p.waitForFunction(() => window.level() < 0.0001);
  await controls.locator("input").fill("22");
  await p.click('header a[href="/write"]');
  await p.waitForSelector(".studio");
  await p.waitForFunction(() => window.level() > 0.001);
  await p.click(".focus-toggle");
  await p.click(".studio .nature-trigger");
  await p.waitForSelector(".nature-dialog[open]");
  await shot("focus");
  await p.click(".nature-dialog .sound-player button");
  await p.waitForFunction(() => window.context.state === "suspended");
  await p.keyboard.press("Escape");
  await p.reload();
  await p.click("header .nature-trigger");
  assert(await p.evaluate(() => !window.context));
  assert.equal(await p.inputValue(".nature-dialog input"), "22");
  assert.equal(
    await p.locator(".nature-dialog [aria-pressed=true]").innerText(),
    "Soft breeze",
  );
  await p.keyboard.press("Escape");
  await p.click("header .language [lang=ar]");
  await p.emulateMedia({ colorScheme: "dark" });
  for (const width of [1024, 981, 390, 360, 320]) {
    await p.setViewportSize({ width, height: 800 });
    await p.waitForTimeout(180);
    const overflow = await p
      .locator("header")
      .evaluate((el) => el.scrollWidth - el.clientWidth);
    console.log(width, "overflow", overflow);
    await p.click("header .nature-trigger");
    await shot(String(width));
    await p.keyboard.press("Escape");
    assert(overflow <= 2);
  }
  assert.deepEqual(errors, []);
  console.log("Nature sounds passed");
} finally {
  await browser.close();
}
