import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
const origin = "http://127.0.0.1:5193";
try {
  const p = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1366, height: 820 },
  });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.method() !== "GET" || !r.url().startsWith(origin))
      errors.push(r.url());
  });
  const go = async (path) =>
    assert.equal((await p.goto(origin + path)).status(), 200);
  await go("/dashboard");
  await p.click(".language [lang=en]");
  await p.click(".recent-pages .page-row");
  await p.waitForSelector(".entry-reader");
  assert.match(await p.innerText(".entry-reader"), /friend/);
  await p.click(".archive-links a:first-child");
  await p.waitForSelector(".archive-row");
  assert.equal(await p.locator(".archive-row").count(), 6);
  await p.click('.archive-tabs a[href="/history"]');
  await p.waitForSelector(".archive-empty");
  await p.click("header nav [href='/new-entry']");
  await p.fill(".entry-chat textarea", "Blue hills");
  await p.press(".entry-chat textarea", "Enter");
  await p.waitForSelector(".chat-response bdi");
  await p.click(".chat-save");
  await p.waitForSelector(".studio-text");
  await p.click('header nav [href="/dashboard"]');
  await p.waitForSelector(".recent-pages .page-row");
  assert.match(await p.innerText(".recent-pages"), /Blue hills/);
  await p.click(".recent-pages .panel-line a");
  await p.waitForSelector(".archive-row");
  await p.fill(".archive-tools input", "unmatched");
  await p.waitForSelector(".archive-empty button");
  await p.click(".archive-empty button");
  await p.click(".archive-tools button");
  await p.waitForSelector(".archive-empty");
  await p.click(".archive-tools button");
  await p.fill(".archive-tools input", "hills");
  await p.click(".archive-row");
  await p.waitForSelector(".reading-copy .ProseMirror");
  assert.equal(await p.innerText(".reading-copy"), "Blue hills");
  assert.equal(
    await p.getAttribute(".reading-copy .ProseMirror", "contenteditable"),
    "false",
  );
  const url = p.url();
  await p.reload();
  await p.click(".saved-talk summary");
  assert.match(await p.innerText(".saved-talk"), /Blue hills/);
  await p.click(".archive-action");
  await p.waitForSelector(".studio-text");
  assert.equal(await p.innerText(".studio-text"), "Blue hills");
  await p.locator(".studio-text").fill("Green fields");
  await p.waitForSelector("[data-save=saved]");
  await p.goto(url);
  await p.waitForSelector(".reading-copy .ProseMirror");
  assert.equal(await p.innerText(".reading-copy"), "Green fields");
  await go("/p/chat?chpaV1=missing");
  await p.waitForSelector(".archive [role=status]");
  await p.getByText(/unavailable in this browser/).waitFor();
  for (const [lang, width, colorScheme] of [
    ["ar", 320, "light"],
    ["en", 390, "dark"],
    ["en", 1366, "light"],
  ]) {
    await p.setViewportSize({ width, height: 760 });
    await p.emulateMedia({ colorScheme });
    await p.click(".language [lang=" + lang + "]");
    for (const [route, selector] of [
      ["/history", ".archive-row"],
      [url.slice(origin.length), ".reading-copy"],
      ["/help", ".info-page details"],
      ["/privacy", ".info-page section"],
      ["/", "footer a[href='/help']"],
    ]) {
      await go(route);
      await p.waitForSelector(selector, { state: "attached" });
      if (route === "/help") {
        await p.click("details summary");
        await p.waitForSelector("details[open] a");
      }
      await p.evaluate(() => document.fonts.ready);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        lang + route + width,
      );
    }
  }
  for (const [path, dest, selector] of [
    ["/edit", "/settings?section=account", ".info-links"],
    ["/setup-api-key", "/settings?section=ai", ".provider"],
    ["/n/chat", "/write", ".studio-text"],
  ]) {
    await go(path);
    await p.waitForSelector(selector);
    assert.equal(p.url(), origin + dest);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Public information, history, reader, editing and shortcuts passed",
  );
} finally {
  await browser.close();
}
