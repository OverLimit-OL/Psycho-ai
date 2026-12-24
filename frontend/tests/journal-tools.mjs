import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
const origin = "http://127.0.0.1:5193";
try {
  const p = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1366, height: 950 },
    timezoneId: "Africa/Cairo",
  });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.method() !== "GET" || !r.url().startsWith(origin + "/"))
      errors.push(r.url());
  });
  await p.clock.setFixedTime(new Date("2024-02-29T14:00:00+02:00"));
  const go = async (path) =>
    assert.equal((await p.goto(origin + path)).status(), 200);
  const shot = async (name) => {
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({
      path: "../output/playwright/tools-" + name + ".png",
      fullPage: true,
    });
  };
  await go("/dashboard");
  await p.click("header .language [lang=en]");
  const destinations = ["reports", "templates", "memories"];
  for (const section of [".journal-shortcuts", "#desk-options"]) {
    if (section === "#desk-options")
      await p.setViewportSize({ width: 320, height: 568 });
    for (const path of destinations) {
      if (section === "#desk-options") await p.click(".profile-toggle");
      const link = p.locator(section + ' a[href="/' + path + '"]');
      await link.waitFor();
      assert.ok(
        await link.evaluate(
          (el) => el.getBoundingClientRect().bottom <= innerHeight,
        ),
        path + " visible in " + section,
      );
      await link.click();
      await p.waitForURL(origin + "/" + path);
      await p.waitForSelector(".tool-spot,.exercise");
      await p.goBack();
      await p.waitForSelector(".journal-shortcuts");
    }
  }
  await p.setViewportSize({ width: 1366, height: 950 });
  await go("/memories");
  await p.waitForSelector(".tool-spot");
  assert.match(await p.innerText(".tool-spot"), /memories start here/);
  await p.evaluate(async () => {
    const db = await new Promise((resolve) => {
      const r = indexedDB.open("psychoai-studio-v1");
      r.onsuccess = () => resolve(r.result);
    });
    const tx = db.transaction("pages", "readwrite");
    function seed(title, date, mood, pinned = false, trash = false) {
      const created = +new Date(date + "T12:00:00"),
        text = "We walked down to the lake after breakfast.";
      const id = crypto.randomUUID();
      tx.objectStore("pages").put(
        {
          title,
          id,
          created,
          updated: created,
          text,
          mood,
          pinned,
          trash,
          folder: 0,
          content: {
            type: "doc",
            content: [{ type: "paragraph", content: [{ type: "text", text }] }],
          },
        },
        id,
      );
    }
    seed("A leap day picnic", "2020-02-29", 4);
    seed("A new trail", "2024-02-26", 3, true);
    seed("Morning light", "2024-02-28", 4);
    seed("First day of spring", "2024-02-29", 3);
    seed("Last week", "2024-02-19", 0);
    seed("Weekend", "2024-02-25", 1);
    seed("Past month", "2024-01-15", 2);
    seed("Deleted entry", "2024-02-27", 1, true, true);
    await new Promise((resolve) => (tx.oncomplete = resolve));
    db.close();
  });
  await go("/insights");
  await p.click('.tool-links a[href="/reports"]');
  const values = () => p.locator("tbody tr:first-child td").allTextContents();
  await p.waitForSelector(".report-columns");
  assert.deepEqual(await values(), ["1", "3", "+2"]);
  await shot("weekly");
  await p.click(".tool-spot a");
  await p.waitForSelector(".paper-title");
  assert.match(await p.inputValue(".paper-title"), /Weekly reflection.*2024/);
  await p.goBack();
  await p.waitForSelector(".report-columns");
  await p.click(".tool-switch a:last-child");
  await p.waitForSelector('[href*="period=month"][aria-current]');
  assert.deepEqual(await values(), ["1", "5", "+4"]);
  await shot("monthly");
  await p.click(".month-picker a:first-child");
  assert.deepEqual(await values(), ["0", "1", "+1"]);
  await p.click(".report-period>a");
  await p.click('.tool-links a[href="/memories"]');
  await p.waitForSelector(".memory-excerpt");
  assert.match(await p.innerText(".tool-spot"), /A leap day picnic/);
  assert.doesNotMatch(
    await p.innerText("main"),
    /Deleted entry|First day of spring/,
  );
  await shot("memories");
  await p.click(".tool-actions a:nth-child(2)");
  await p.waitForSelector(".paper-title");
  assert.match(await p.inputValue(".paper-title"), /A leap day picnic/);
  await p.goBack();
  await p.waitForSelector(".memory-excerpt");
  await p.click(".tool-actions button");
  assert.doesNotMatch(await p.innerText(".tool-spot"), /A leap day picnic/);
  await p.click(".tool-switch button:last-child");
  assert.match(await p.innerText(".tool-spot"), /A new trail/);
  await p.click(".tool-actions a:first-child");
  await p.waitForURL("**/p/chat?chpaV1=*");
  await p.waitForSelector('main:has-text("A new trail")');
  await p.goBack();
  await p.click('.tool-links a[href="/templates"]');
  await p.waitForSelector(".exercise");
  assert.equal(await p.locator(".exercise").count(), 6);
  await shot("templates");
  await p.click('.exercise a[href$="template=5"]');
  await p.waitForSelector(".studio-text h2");
  assert.equal(await p.locator(".studio-text h2").count(), 3);
  assert.equal(
    await p.locator(".save-state").getAttribute("data-save"),
    "draft",
  );
  await p.click(".studio-text p:first-of-type");
  await p.keyboard.type("Tea with a friend");
  await p.waitForSelector("[data-save=saved]");
  await p.reload();
  await p.waitForSelector(".studio-text");
  assert.match(await p.innerText(".studio-text"), /Tea with a friend/);
  await p.click(".library-new button:last-child");
  await p.click(".browse-templates");
  await p.waitForSelector(".exercise");
  await p.click("header .language [lang=ar]");
  await p.emulateMedia({ colorScheme: "dark" });
  for (const path of ["templates", "reports", "memories"]) {
    await go("/" + path);
    await p.waitForSelector(".exercise,.tool-spot");
    for (const width of [390, 320]) {
      await p.setViewportSize({ width, height: 840 });
      await p.evaluate(() => document.fonts.ready);
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
        path,
      );
      if (width === 390) await shot(path + "-ar");
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Reports, memory filters and reader, template drafting and saving, mobile RTL passed",
  );
} finally {
  await browser.close();
}
