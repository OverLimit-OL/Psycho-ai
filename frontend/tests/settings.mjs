import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const b = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
const origin = "http://127.0.0.1:5193";
try {
  const p = await b.newPage({
    viewport: { width: 1366, height: 940 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (
      (!r.url().startsWith(origin) && !r.url().startsWith("blob:")) ||
      r.method() !== "GET"
    )
      errors.push(r.method() + " unexpected request");
  });
  const shot = (name) =>
    p.screenshot({
      path: "../output/playwright/settings-" + name + ".png",
      fullPage: true,
    });
  const loc = (s) => p.locator(s);
  const tab = (i) => loc(".pref-rail button").nth(i).click();
  const save = () =>
    p.waitForSelector("[data-save=saved],[data-save=ready]", {
      state: "attached",
    });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const settings = async () => {
    await save();
    await p.click(".profile-toggle");
    await p.click('#desk-options [href="/settings"]');
    await p.waitForSelector(".quota");
  };
  await p.goto(origin + "/dashboard");
  const header = await p.waitForSelector("header");
  await p.click(".profile-toggle");
  await p.click('#desk-options [href="/settings"]');
  await p.waitForSelector(".quota");
  assert(await header.evaluate((e) => e.isConnected));
  const x = () =>
    loc(".pref-rail").evaluate((e) => e.getBoundingClientRect().x);
  const ar = await x();
  await p.click("header .language [lang=en]");
  assert.equal(ar, await x());
  await shot("engine");
  await p.check("[value=backup]");
  await p.check("[value=personal]");
  const input = loc(".secret input");
  assert.equal(await input.getAttribute("type"), "password");
  await input.fill("dummy");
  await click("Show key");
  assert.equal(await input.getAttribute("type"), "text");
  await click("Check format");
  await p.waitForSelector(".invalid");
  const test = "AIzaSy" + "d".repeat(33);
  await input.fill(test);
  await click("Check format");
  await click("Save Key");
  assert(
    !(await p.evaluate(() => JSON.stringify(localStorage))).includes(test),
  );
  await click("Remove");
  assert(await loc("[value=shared]").isChecked());
  await tab(1);
  await click("🧭 Practical & Grounded");
  await tab(2);
  await p.fill(".pref-row label input", "Test Reader");
  await click("Save");
  assert.equal(await loc(".profile-toggle bdi").innerText(), "TR");
  await click("Change Password");
  for (const f of await loc("form input").all()) await f.fill("dummy-pass");
  await click("Validate preview");
  await click("Dark");
  await p.waitForSelector("html[data-theme=dark]");
  await shot("profile");
  const palette = (color) => loc('[name="app-color"][value="' + color + '"]');
  assert(await palette("periwinkle").isChecked());
  await p.emulateMedia({ colorScheme: "light" });
  await palette("device").check();
  await p.waitForSelector('html[data-color=device][data-theme=light][data-preference=system]');
  await p.emulateMedia({ colorScheme: "dark" });
  await p.waitForSelector('html[data-color=device][data-theme=dark]');
  await p.reload();
  await p.waitForSelector('[name="app-color"][value=device]:checked');
  for (const color of ["ocean", "rose", "apricot", "sage"]) {
    await palette(color).check();
    assert.equal(await loc("html").getAttribute("data-color"), color);
  }
  await p.reload();
  await p.waitForSelector('[name="app-color"][value=sage]:checked');
  await p.click(".pref-stack .language [lang=ar]");
  assert.equal(await loc("html").getAttribute("dir"), "rtl");
  await p.setViewportSize({ width: 375, height: 812 });
  for (const i of [0, 1, 2]) {
    await tab(i);
    if (i === 0) await p.check("[value=personal]");
    await shot("mobile" + i);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await p.click(".pref-stack .language [lang=en]");
  await p.setViewportSize({ width: 1366, height: 940 });
  await tab(0);
  await p.check("[value=shared]");
  await p.click('header a[href="/new-entry"]');
  await p.waitForSelector(".entry-chat");
  await p.click('header a[href="/write"]');
  await p.click(".library-new button:first-child");
  assert.equal(await loc("html").getAttribute("data-color"), "sage");
  await p.fill(".paper-title", "=demo");
  await p.fill(".studio-text", "A fictional entry");
  await p.click(".reflect-toggle");
  await p.waitForSelector(".meters");
  const quota = () => loc(".reply-form bdi").innerText();
  assert.equal(await quota(), "9/10");
  await shot("drawer");
  for (const [i, message] of ["First", "ثانياً"].entries()) {
    await p.fill(".reply-form textarea", message);
    await p.press(".reply-form textarea", "Enter");
    await loc(".bubble:not(.mine)").nth(i).waitFor();
    assert.equal(await quota(), 8 - i + "/10");
  }
  assert.match(await loc(".bubble:not(.mine)").first().innerText(), /minutes/);
  await shot("thread");
  await save();
  await p.reload();
  await p.click(".reflect-toggle");
  await p.waitForSelector(".bubble");
  assert.equal(await loc(".bubble").count(), 4);
  assert.equal(await quota(), "7/10");
  await settings();
  assert.equal(
    await loc("[role=progressbar]").getAttribute("aria-valuenow"),
    "7",
  );
  await tab(1);
  await p.check(".provider:last-child input");
  await p.click('header a[href="/new-entry"]');
  await p.waitForSelector(".entry-chat");
  await p.click('header a[href="/write"]');
  await p.click(".library-new button:first-child");
  await p.fill(".studio-text", "Different entry");
  await p.click(".reflect-toggle");
  await p.waitForSelector(".meters");
  assert.equal(await loc(".reply-form,.bubble").count(), 0);
  await settings();
  await tab(2);
  for (const format of ["JSON", "CSV"]) {
    const download = p.waitForEvent("download");
    await click(format);
    const content = await readFile(await (await download).path(), "utf8");
    if (format === "JSON")
      assert.equal(
        JSON.parse(content).find((x) => x.title === "=demo").conversation
          .length,
        2,
      );
    else assert(content.includes("'=demo"));
  }
  await click("Delete Account");
  await p.fill("dialog input", "DELETE");
  await click("Confirm preview");
  await click("Delete All Entries");
  await p.fill("dialog input", "delete");
  assert(await loc("dialog .primary").isDisabled());
  await click("Cancel");
  await p.click(".pref-stack .language [lang=ar]");
  await click("مسح جميع التدوينات");
  await p.fill("dialog input", "حذف");
  await p.click("dialog .primary");
  await p.waitForSelector("dialog[open]", { state: "detached" });
  const download = p.waitForEvent("download");
  await click("JSON");
  assert.deepEqual(
    JSON.parse(await readFile(await (await download).path(), "utf8")),
    [],
  );
  assert.deepEqual(errors, []);
  console.log("Settings and conversation flow passed");
} finally {
  await b.close();
}
