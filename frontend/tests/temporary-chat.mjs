import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
  args: ["--use-fake-device-for-media-stream"],
});
try {
  const origin = "http://127.0.0.1:5193";
  const p = await browser.newPage({ permissions: ["microphone"] });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (
      !r.url().startsWith("blob:") &&
      (r.method() !== "GET" || new URL(r.url()).origin !== origin)
    )
      errors.push(r.method() + " unexpected request");
  });
  await p.addInitScript(() => {
    const media = navigator.mediaDevices;
    const get = media.getUserMedia.bind(media);
    media.getUserMedia = async (opts) => {
      const stream = await get(opts);
      window.testTrack = stream.getAudioTracks()[0];
      return stream;
    };
  });
  const draft = p.locator(".entry-chat textarea");
  await p.goto(origin + "/new-entry");
  await draft.waitFor();
  assert.equal(await p.locator(".entry-switch").count(), 0);
  await p.locator(".engine-link .gemini-spark").waitFor();
  for (const [width, height, lang, colorScheme] of [
    [320, 568, "en", "light"],
    [390, 844, "ar", "dark"],
    [820, 900, "ar", "light"],
    [1366, 820, "en", "light"],
  ]) {
    await p.setViewportSize({ width, height });
    await p.emulateMedia({ colorScheme });
    await p.waitForFunction(
      (theme) =>
        document.documentElement.dataset.theme === theme &&
        !document.documentElement.classList.contains("switching-theme"),
      colorScheme,
    );
    await p.click(".language [lang=" + lang + "]");
    await p.evaluate(() => document.fonts.ready);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(width),
    );
  }
  const sky = p.locator(".temporary-sky");
  await draft.fill("Draft before switching");
  for (const reducedMotion of ["reduce", "no-preference"]) {
    await p.emulateMedia({ reducedMotion });
    await p.click(".temp-toggle");
    assert.equal(
      await sky.evaluate((el) => getComputedStyle(el).animationName),
      reducedMotion === "reduce" ? "none" : "temporary-reveal",
    );
    assert.equal(await draft.inputValue(), "Draft before switching");
    if (reducedMotion === "reduce") {
      assert.equal(
        await sky.evaluate((el) => getComputedStyle(el).opacity),
        "1",
      );
      await p.click(".temp-toggle");
      assert.equal(
        await sky.evaluate((el) => getComputedStyle(el).opacity),
        "0",
      );
    }
  }
  const words = "Fictional ephemeral words";
  await draft.fill(words);

  assert.equal(await draft.inputValue(), words);
  await draft.press("Enter");
  await p.waitForSelector(".chat-response bdi");

  assert.equal(await p.innerText(".chat-mine"), words);
  assert.equal(await p.locator(".chat-save").count(), 0);
  assert.ok(await p.isDisabled(".temp-toggle"));
  await p.click(".voice-start");
  await p.waitForSelector(".voice-stop");
  await p.waitForTimeout(700);
  await p.click(".voice-stop");
  await p.waitForSelector(".voice-review audio");
  assert.equal(await p.evaluate(() => window.testTrack.readyState), "ended");
  await p.locator(".voice-review audio").evaluate(async (a) => {
    a.muted = true;
    await a.play();
    a.pause();
  });
  await p.click(".entry-send");
  await p.waitForSelector(".chat-mine audio");

  const clip = await p.getAttribute(".chat-mine audio", "src");
  await p.click(".chat-end");
  await p.click(".chat-confirm button:first-child");
  assert.equal(await p.locator(".chat-mine").count(), 2);
  await p.click(".chat-end");
  await p.click(".chat-confirm button:last-child");
  await p.waitForSelector(".chat-starters");
  assert.equal(await p.locator(".chat-mine").count(), 0);
  assert.equal(
    await p.evaluate(async (url) => {
      try {
        await fetch(url);
        return true;
      } catch {
        return false;
      }
    }, clip),
    false,
  );
  assert.ok(
    await p.evaluate(
      async (text) =>
        !JSON.stringify([localStorage, sessionStorage]).includes(text) &&
        !(await indexedDB.databases()).some(
          (x) => x.name === "psychoai-studio-v1",
        ),
      words,
    ),
  );
  await p.click(".voice-start");
  await p.waitForSelector(".voice-stop");
  await p.click('header a[href="/dashboard"]');
  await p.waitForSelector(".write-link");
  assert.equal(await p.evaluate(() => window.testTrack.readyState), "ended");
  await p.goBack();
  await draft.waitFor();
  await p.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("Denied", "NotAllowedError"));
  });
  await p.click(".voice-start");
  await p.waitForSelector(".entry-chat [role=alert]");
  await draft.fill("Still available");
  assert.ok(await p.isEnabled(".entry-send"));
  assert.deepEqual(errors, []);
  console.log("Conversation, temporary chat, microphone and cleanup passed");
} finally {
  await browser.close();
}
