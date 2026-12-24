import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const sections = {
    dashboard: [".daybook", ".journal-panels > div", ".mood-week"],
    "new-entry": [
      ".chat-top",
      ".chat-stage",
      ".chat-starters",
      ".talk-space > form",
    ],
    write: [".page-library", ".journal-canvas", ".studio-controls"],
  };
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 820 },
      reducedMotion: "no-preference",
      colorScheme: mobile ? "dark" : "light",
    });
    p.setDefaultTimeout(5000);
    await p.goto("http://127.0.0.1:5193/dashboard");
    await p.click(".language [lang=" + (mobile ? "ar" : "en") + "]");
    const header = await p.waitForSelector("header");
    const sky = await p.waitForSelector(".journal-sky");
    let from = "dashboard";
    async function visit(to, back = false, reduced = false) {
      if (back) await p.goBack();
      else {
        if (mobile) await p.click(".profile-toggle");
        await p.click(
          (mobile ? "#desk-options" : "header nav") + ' a[href="/' + to + '"]',
        );
      }
      const root = p.locator('#top[data-arrival="' + from + "-to-" + to + '"]');
      await root.locator(sections[to].at(-1)).waitFor({ state: "attached" });
      const names = await root.evaluate(
        (el, selectors) =>
          selectors.map(
            (s) => getComputedStyle(el.querySelector(s)).animationName,
          ),
        sections[to],
      );
      assert.ok(
        names.every((name) => (name === "section-arrive") !== reduced),
        [from, to, names].join(" "),
      );
      assert.ok(
        await header.evaluate((el) => el === document.querySelector("header")),
      );
      assert.ok(
        await sky.evaluate((el) => el === document.querySelector(".journal-sky")),
        "The time-of-day scene must stay mounted between sections",
      );
      await p.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((a) => a.animationName === "section-arrive")
            .map((a) => a.finished.catch(() => {})),
        ),
      );
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      from = to;
    }
    for (const to of [
      "new-entry",
      "write",
      "dashboard",
      "write",
      "new-entry",
      "dashboard",
    ])
      await visit(to);
    await visit("new-entry", true);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await visit("write", false, true);
    await p.close();
    console.log(
      "Six section reveals, Back and reduced motion passed",
      mobile ? "mobile" : "desktop",
    );
  }
} finally {
  await browser.close();
}
