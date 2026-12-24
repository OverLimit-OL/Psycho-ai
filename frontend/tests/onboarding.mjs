import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  for (const [width, lang, scheme] of [
    [320, "ar", "dark"],
    [1366, "en", "light"],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 320 ? 620 : 850 },
      colorScheme: scheme,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (r.method() !== "GET") errors.push(r.method());
    });
    const url = process.env.HOME_URL || "http://127.0.0.1:5193/dashboard";
    await p.goto(url);
    const click = (s) => p.click(s);
    const shot = async (name) => {
      await p.evaluate(() => document.fonts.ready);
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll("dialog[open]")].every(
              (d) => d.scrollWidth <= d.clientWidth,
            ),
        ),
      );
      await p.screenshot({
        path: "../output/playwright/onboarding-" + name + "-" + lang + ".png",
      });
    };
    await p.waitForSelector(".welcome-strip");
    await click("header .language [lang=" + lang + "]");
    await shot("home");
    await click(".welcome-strip .welcome-action");
    await shot("setup");
    await p.fill(".first-steps input", "Taylor");
    await click(".first-steps fieldset button:nth-child(2)");
    await click(".welcome-skip");
    await p.reload();
    await p.waitForSelector(".hello");
    assert.equal(await p.locator(".welcome-strip").count(), 0);
    assert.ok(!(await p.innerText(".hello")).includes("Taylor"));
    await click(".welcome-replay");
    assert.equal(await p.inputValue(".first-steps input"), "");
    await p.fill(".first-steps input", "Robin");
    await click(".first-steps fieldset button:nth-child(3)");
    await click(".first-steps .direct-write");
    const question = ".welcome-question span";
    const first = await p.innerText(question);
    await click(".welcome-question button");
    const chosen = await p.innerText(question);
    assert.notEqual(chosen, first);
    await shot("prompt");
    await click(".welcome-footer button");
    assert.equal(await p.inputValue(".first-steps input"), "Robin");
    await click(".first-steps .direct-write");
    await click(".first-steps a.welcome-action");
    await p.waitForSelector(".studio-text");
    assert.equal(await p.getAttribute("html", "data-color"), "sage");
    assert.ok((await p.innerText(".studio")).includes(chosen));
    await p.fill(".studio-text", "A fictional walk");
    await p.waitForSelector("[data-save=saved]");
    await p.goto(url);
    await p.waitForSelector(".hello");
    assert.match(await p.innerText(".hello"), /Robin/);
    await p.evaluate(() => localStorage.removeItem("psychoai.welcome.v1"));
    await p.reload();
    await p.waitForSelector(".page-row");
    assert.equal(await p.locator(".welcome-strip").count(), 0);
    await p.goto(url + "?onboarding=1");
    await p.waitForSelector(".first-steps dialog[open]");
    assert.equal(p.url(), url);
    await click(".first-steps .direct-write");
    await click(".welcome-footer a");
    await p.waitForSelector(".studio-text");
    assert.equal((await p.innerText(".studio-text")).trim(), "");
    assert.deepEqual(errors, []);
    await p.close();
    console.log("Onboarding passed", lang, width);
  }
} finally {
  await browser.close();
}
