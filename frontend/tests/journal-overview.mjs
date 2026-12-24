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
  await go("/write");
  await p.click(".language [lang=en]");
  await p.waitForSelector(".page-library .journal-history");
  assert.equal(await p.locator(".studio-controls .journal-history").count(), 0);
  await p.click(".page-library .journal-history");
  await p.waitForSelector(".archive-empty");
  await p.click('header nav [href="/calendar"]');
  await p.waitForSelector(".month-day");
  assert.equal(await p.locator("[data-filled=true]").count(), 0);
  await p.click('header nav [href^="/insights"]');
  await p.waitForSelector(".insight-tip");
  await p.evaluate(async () => {
    const db = await new Promise((resolve) => {
      const req = indexedDB.open("psychoai-studio-v1");
      req.onsuccess = () => resolve(req.result);
    });
    const tx = db.transaction("pages", "readwrite");
    const save = (day, hour, mood, trash = false) => {
      const id = crypto.randomUUID(),
        text = "A quiet morning";
      tx.objectStore("pages").put(
        {
          id,
          title: "Notes " + day + " · " + hour,
          text,
          mood,
          trash,
          created: new Date(2024, 1, day, hour).getTime(),
          updated: Date.now(),
          content: {
            type: "doc",
            content: [{ type: "paragraph", content: [{ type: "text", text }] }],
          },
        },
        id,
      );
    };
    save(1, 7, 3);
    save(1, 15, 2);
    save(1, 21, 0);
    save(2, 23, 4);
    save(3, 5, 3);
    save(19, 10, undefined);
    save(29, 11, 1);
    save(4, 9, 3, true);
    save(0, 17, 2);
    await new Promise((resolve) => (tx.oncomplete = resolve));
    db.close();
  });
  await go("/insights?date=2024-02-01");
  await p.waitForSelector(".writing-stats strong");
  assert.deepEqual(await p.locator(".writing-stats strong").allTextContents(), [
    "7",
    "21",
    "5",
    "3",
  ]);
  assert.equal(await p.innerText('.mood-line[data-mood="3"] b'), "2");
  assert.equal(
    await p.innerText(
      '.mood-periods tbody tr:first-child [data-mood="3"] span',
    ),
    "2",
  );
  await p.click(".chart-head button:last-child");
  assert.equal(
    await p.getAttribute(".writing-bars a:first-child", "data-count"),
    "9",
  );
  await p.click(".writing-bars a:first-child");
  await p.waitForSelector(".day-item");
  assert.equal(await p.locator(".day-item").count(), 3);
  assert.equal(await p.locator(".month-day").count(), 29);
  await p.click(".month-day:last-child");
  await p.click(".day-item");
  await p.waitForSelector(".reading-copy");
  assert.match(await p.innerText(".entry-reader h1"), /29/);
  await p.goBack();
  await p.waitForSelector('.month-day[aria-current="date"]');
  assert.match(
    await p.getAttribute('.month-day[aria-current="date"]', "href"),
    /02-29/,
  );
  await p.click(".month-picker a:last-child");
  assert.equal(await p.locator(".month-day").count(), 31);
  await p.click(".month-picker a:first-child");
  for (const [width, lang, colorScheme] of [
    [1366, "en", "light"],
    [320, "ar", "dark"],
    [390, "en", "light"],
    [980, "ar", "light"],
  ]) {
    await p.setViewportSize({ width, height: 840 });
    await p.emulateMedia({ colorScheme });
    await p.click(".language [lang=" + lang + "]");
    for (const view of ["calendar", "insights"]) {
      if (width <= 980) await p.click(".profile-toggle");
      const nav = width <= 980 ? "#desk-options" : "header nav";
      await p.click(nav + ' a[href="/' + view + '"]');
      assert.match(p.url(), /date=2024-02-01/);
      assert.equal(
        await p.getAttribute("header nav:not(.drawer) [aria-current]", "href"),
        "/" + view,
      );
      await p.waitForSelector(
        view === "calendar" ? ".month-day" : ".mood-line",
      );
      await p.evaluate(() => document.fonts.ready);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        view + width,
      );
      if (process.env.SHOTS)
        await p.screenshot({
          path: process.env.SHOTS + "/" + view + width + ".png",
          fullPage: true,
        });
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Journal sidebar, monthly stats, day details, RTL and leap year passed",
  );
} finally {
  await browser.close();
}
