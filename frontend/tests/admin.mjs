import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";

const server = spawn(
  process.env.PYTHON || "../venv/bin/python",
  ["-B", "tests/preview.py", "--admin"],
  { stdio: ["pipe", "pipe", "inherit"] },
);
const [port, password] = (await once(server.stdout, "data"))[0]
  .toString()
  .trim()
  .split(" ");
const base = "http://127.0.0.1:" + port;
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
const output = "../output/playwright/admin";
mkdirSync(output, { recursive: true });
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 360, height: 800 }
        : { width: 1360, height: 920 },
      colorScheme: mobile ? "dark" : "light",
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) =>
      r
        .request()
        .url()
        .startsWith(base + "/")
        ? r.continue()
        : r.abort(),
    );
    await p.addInitScript(
      (lang) => localStorage.setItem("psychoai.lang", lang),
      mobile ? "ar" : "en",
    );
    const capture = async (name) => {
      await p.waitForSelector("main h1");
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({
        path: output + "/" + (mobile ? "ar-" : "en-") + name + ".png",
        fullPage: true,
      });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name,
      );
    };
    await p.goto(base + "/?concept=play");
    assert.equal(p.url(), base + "/");
    await p.waitForSelector("#top.play .friends");
    await p.goto(base + "/admin-dashboard");
    assert.equal(p.url(), base + "/admin-login");
    await capture("login");
    await p.fill("[name=email]", "admin@example.org");
    await p.fill("[name=password]", password);
    await p.click("form .start");
    await p.waitForSelector(".admin-summary");
    await capture("dashboard");
    await p.click(".usage-head a");
    await p.waitForSelector(".key-list");
    await p.click(".usage-period button:last-child");
    await capture("keys");
    const key = "fixture-primary";
    const first = p.locator(".key-list li").first();
    const changeKey = async (selector, value) => {
      await first.locator(selector).click();
      const modal = first.locator("dialog[open]");
      if (value) await modal.locator("[name=key]").fill(value);
      await modal.locator("[name=password]").fill(password);
      await Promise.all([
        p.waitForNavigation(),
        modal.locator(".start").click(),
      ]);
      await p.waitForSelector(".notice.success");
      assert(!(await p.content()).includes(key));
    };
    await changeKey(".key-add", key);
    await changeKey(".key-controls > button:first-child");
    await changeKey(".key-controls > button:first-child");
    await changeKey(".key-controls > .danger");
    await p.goto(base + "/admin-dashboard");
    await p.click(".admin-heading a");
    await p.waitForSelector(".admin-list li");
    await capture("users");
    assert.equal(await p.locator(".admin-list li").count(), 20);
    await p.click(".admin-pages a");
    await p.waitForURL("**/*page=2");
    await p.waitForSelector(".admin-list li");
    assert.equal(await p.locator(".admin-list li").count(), mobile ? 4 : 5);
    await p.fill("[name=q]", mobile ? "reader21@" : "reader24@");
    await p.selectOption("select[name=method]", "google");
    await p.click(".admin-search button");
    await p.waitForURL("**/*method=google");
    await p.waitForSelector(".admin-list li");
    assert.equal(await p.locator(".admin-list li").count(), 1);
    await p.click("li > .danger");
    await capture("confirm");
    await p.keyboard.press("Escape");
    await p.click("li > .danger");
    await p.fill("[name=confirm]", await p.locator("dialog small").innerText());
    await p.fill("[name=password]", password);
    await p.click("dialog .danger");
    await p.waitForSelector(".notice.success");
    assert.equal(await p.locator(".admin-list li").count(), 0);
    if (mobile) await p.click(".menu");
    await p.click('form[action="/admin-logout"] button:visible');
    await p.waitForURL("**/admin-login");
    await p.goto(base + "/admin-users");
    assert.equal(p.url(), base + "/admin-login");
    assert.deepEqual(errors, []);
    await p.close();
  }
  console.log("Admin desktop and mobile journeys passed");
} finally {
  await browser.close();
  server.stdin.end();
}
