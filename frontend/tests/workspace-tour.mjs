import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  for (const [width, height, lang] of [
    [320, 568, "ar"],
    [1366, 820, "en"],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      reducedMotion: width === 320 ? "reduce" : "no-preference",
      colorScheme: width === 320 ? "dark" : "light",
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (r.method() !== "GET") errors.push(r.method());
    });
    const base = process.env.HOME_URL || "http://127.0.0.1:5193/dashboard";
    const click = (s) => p.click(s);
    await p.goto(base);
    await click("header .language [lang=" + lang + "]");
    await click(".welcome-strip .welcome-action");
    await p.fill(".first-steps input", "Robin");
    await click(".tour-start");
    const stages = [
      ["navigation", "#top > header"],
      ["controls", "#top > header .actions"],
      ["dashboard", ".mood-choice", ".cast-row button:nth-child(4)"],
      ["tools", ".journal-shortcuts"],
      ["access", ".guest-access .access-main"],
      ["recent", ".recent-pages .panel-line"],
      ["week", ".week-view .metric-tabs", ".metric-tabs button:last-child"],
      [
        "feelings",
        ".mood-week .week-heading",
        ".week-pager button:first-child",
      ],
      ["new-entry", ".temp-toggle", ".temp-toggle"],
      ["insights", ".month-picker", ".month-picker a"],
      ["calendar", ".month-grid", ".month-day"],
      ["reports", ".tool-switch", ".tool-switch a:last-child"],
      ["memories", ".tool-switch", ".tool-switch button:last-child"],
      ["templates", ".exercise"],
      ["write", ".journal-moods"],
    ];
    for (const [i, [view, selector, tryIt]] of stages.entries()) {
      await p.waitForSelector(selector);
      await p.waitForSelector(".tour-ring");
      await p.waitForFunction(
        (i) =>
          document.querySelectorAll(".tour-track [data-filled=true]").length ===
          i + 1,
        i,
      );
      await p.waitForTimeout(width === 320 ? 140 : 740);
      const layout = await p.evaluate(() => {
        const card = document
          .querySelector(".tour-card")
          .getBoundingClientRect();
        const target = document
          .querySelector(".tour-ring")
          .getBoundingClientRect();
        return [
          card.x,
          card.y,
          card.right,
          card.bottom,
          target.x,
          target.y,
          target.right,
          target.bottom,
        ].map(Math.round);
      });
      console.log(view, lang, layout.join(","));
      const [x, y, r, d, a, c, e, f] = layout;
      assert.ok(x >= 0 && y >= 0 && r <= width && d <= height);
      assert.ok(r <= a || d <= c || x >= e || y >= f, "Guide covers " + view);
      if (view === "navigation")
        assert.equal(await p.locator(".tour-destinations a").count(), 5);
      if (view === "dashboard") {
        assert.equal(
          await p
            .locator(".hello")
            .innerText()
            .then((s) => s.includes("Robin")),
          true,
        );
      }
      await p.screenshot({
        path: "../output/playwright/tour-" + view + "-" + lang + ".png",
      });
      if (tryIt) {
        const hint = await p.innerText(".tour-card p");
        await click(tryIt);
        await p.waitForFunction(
          (h) => document.querySelector(".tour-card p")?.textContent !== h,
          hint,
        );
      }
      if (view === "new-entry") {
        await click(".tour-back");
        await p.waitForSelector('.tour-card[data-stop="feelings"]');
        await click(".tour-next");
        await p.waitForSelector(".temp-toggle");
      }
      await click(".tour-next");
    }
    await p.waitForSelector(".tour-card", { state: "detached" });
    assert.ok(
      await p.evaluate(() => document.activeElement.matches(".studio-text")),
    );
    await p.clock.install();
    await p.goto(base + "?tour=1");
    await p.waitForSelector(".tour-card");
    await click(".tour-picker");
    await p.waitForSelector(".tour-map");
    assert.equal(await p.locator(".tour-map > *").count(), stages.length);
    await p.screenshot({
      path: "../output/playwright/tour-map-" + lang + ".png",
    });
    await click('.tour-map a[href="/templates"]');
    await p.waitForSelector(".exercise");
    await click(".tour-shuffle");
    await p.waitForFunction(() => {
      const second = document
        .querySelectorAll(".exercise")[1]
        .getBoundingClientRect();
      const ring = document.querySelector(".tour-ring").getBoundingClientRect();
      return (
        Math.abs(second.left - ring.left - 5) < 2 &&
        Math.abs(second.top - ring.top - 5) < 2 &&
        ring.bottom <= innerHeight
      );
    });
    await click(".tour-picker");
    await click('.tour-map a[href="/dashboard"]:nth-child(8)');
    await p.waitForSelector(".cast-row");
    await click(".tour-play");
    await p.clock.fastForward(9100);
    await p.waitForSelector(".temp-toggle", { timeout: 14500 });
    await click(".temp-toggle");
    await p.waitForSelector(
      '.tour-card[data-playing="false"] .tour-friend .lucide-check',
    );
    await click(".tour-back");
    await click(".tour-picker");
    await click('.tour-map a[href="/dashboard"]:nth-child(3)');
    await click(".cast-row button:nth-child(4)");
    await p.waitForSelector(".tour-friend .lucide-check");
    assert.ok(
      (await p.innerText(".tour-card p")).includes(
        await p.innerText(".write-now p"),
      ),
    );
    await p.keyboard.press("Escape");
    await p.waitForSelector(".tour-card", { state: "detached" });
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
