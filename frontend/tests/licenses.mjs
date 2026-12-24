import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const origin = "http://127.0.0.1:5193";
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(origin + "/");
  await page.click('footer a[href="/licenses"]');
  await page.waitForURL(origin + "/licenses");
  await page.reload();
  for (const [lang, colorScheme, width] of [
    ["en", "light", 1200],
    ["ar", "dark", 360],
    ["en", "dark", 320],
  ]) {
    await page.setViewportSize({ width, height: 840 });
    await page.emulateMedia({ colorScheme });
    await page.click("header .language [lang=" + lang + "]");
    await page.waitForSelector(
      "main[dir=" + (lang === "ar" ? "rtl" : "ltr") + "]",
    );
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: "../output/playwright/licenses-" + width + ".png",
    });
    assert.equal(await page.locator(".credit-row").count(), 8);
    assert.equal(
      await page
        .locator("main pre")
        .evaluateAll((nodes) =>
          nodes.every((el) => el.textContent.length > 100),
        ),
      true,
    );
    const search = page.getByRole("searchbox");
    await search.fill("lucide-react");
    const results = page.locator("main section:last-child details");
    assert.equal(await results.count(), 1);
    await results.locator("summary").click();
    await results.locator("pre").waitFor();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await search.fill("imaginary-nonmatching");
    await page.getByRole("status").waitFor();
    await search.fill("");
    console.log(
      lang,
      width,
      await page.locator("main details").count(),
      "notices",
    );
  }
  await page.goto(origin + "/settings?section=account");
  const popup = page.waitForEvent("popup");
  await page.click(".licenses-link");
  const tab = await popup;
  await tab.waitForSelector(".licenses-page main");
  assert.equal(tab.url(), origin + "/licenses");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
