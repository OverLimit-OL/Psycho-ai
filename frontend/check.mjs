import { mkdirSync } from "node:fs";
mkdirSync("../output/playwright", { recursive: true });
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.BROWSER_PATH ?? "/usr/bin/brave-browser",
});
const p = await b.newPage();
p.setDefaultTimeout(3000);
const url = process.env.PREVIEW_URL ?? "http://127.0.0.1:5187/";
const errors = [];
p.on("pageerror", (x) => errors.push(x.message));
p.on("response", (x) => {
  if (x.status() >= 400) errors.push(x.url());
});
for (const c of ["journal", "night", "precision"]) {
  await p.goto(url + "?concept=" + c);
  await p.waitForSelector("h1");
  for (const lang of ["ar", "en"]) {
    assert.equal(await p.locator("html").getAttribute("lang"), lang);
    for (const width of [1920, 1440, 1024, 768, 390]) {
      await p.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await p.evaluate(() => document.fonts.ready);
      assert(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll("a,button")].every(
              (el) => parseFloat(getComputedStyle(el).fontSize) >= 12,
            ),
        ),
      );
      if (width === 1440 || width === 390)
        await p.screenshot({
          path: "../output/playwright/" + c + "-" + lang + "-" + width + ".png",
          animations: "disabled",
        });
      if (width === 390) {
        await p.click(".menu");
        assert.equal(
          await p.locator(".drawer .login").getAttribute("href"),
          "/login",
        );
        await p.keyboard.press("Escape");
        await p.locator(".drawer").waitFor({ state: "hidden" });
      }
    }
    assert.equal(
      await p.locator("main .cta").getAttribute("href"),
      "/register",
    );
    await p.click(".lang");
    await p.reload();
    await p.waitForSelector("h1");
  }
  if (c === "precision") {
    await p.locator(".tabs button").nth(1).click();
    assert.equal(await p.locator(".score strong").textContent(), "6/10");
  }
  await p.emulateMedia({ reducedMotion: "reduce" });
  assert(await p.evaluate(() => !document.getAnimations().length));
  await p.emulateMedia({ reducedMotion: "no-preference" });
  console.log(c, "ok");
}
for (const path of ["", "login", "register"])
  assert.equal((await p.request.get(url + path)).status(), 200);
assert.deepEqual(errors, []);
await b.close();
