import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const p = await context.newPage();
  p.setDefaultTimeout(5000);
  const origin = "http://127.0.0.1:5193";
  await p.goto(origin + "/new-entry");
  await p.click(".language [lang=en]");
  const draft = p.locator(".entry-chat textarea");
  const options = p.locator(".chat-options");
  const open = () => p.click(".engine-link");
  await draft.fill("My first thought");
  await open();
  await options.locator("[value=backup]").check();
  await options.locator(".tones button").last().click();
  await p.keyboard.press("Escape");
  assert.equal(await draft.inputValue(), "My first thought");
  assert.match(await p.innerText(".engine-link"), /Backup AI/);
  await draft.press("Enter");
  await p.waitForSelector(".chat-response bdi");
  assert.match(await p.innerText(".chat-response"), /five minutes/);
  await draft.fill("My next thought");
  await open();
  await options.locator("[name=mode]").last().check();
  await options.locator(".options-head button").click();
  await draft.waitFor({ state: "hidden" });
  const settings = await p.context().newPage();
  await settings.goto(origin + "/settings?section=chat");
  await settings.waitForSelector(".tones");
  assert.ok(await settings.locator("[name=mode]").last().isChecked());
  assert.equal(
    await settings.locator(".tones button").last().getAttribute("aria-pressed"),
    "true",
  );
  await settings.locator("[name=mode]").first().check();
  await draft.waitFor();
  assert.equal(await draft.inputValue(), "My next thought");
  await settings.goto(origin + "/settings?section=ai");
  assert.ok(await settings.isChecked("[value=backup]"));
  await settings.check("[value=shared]");
  await p.waitForSelector(".engine-link .gemini-spark");
  assert.equal(await p.locator(".chat-response .gemini-spark").count(), 0);
  await p.setViewportSize({ width: 320, height: 568 });
  await p.emulateMedia({ colorScheme: "dark" });
  await p.click(".language [lang=ar]");
  await open();
  await options.locator("[value=personal]").check();
  await options.locator(".secret input").fill("AIza" + "a".repeat(28));
  await options.locator(".key-drawer .pref-row > button").first().click();
  await options.locator(".key-drawer .primary").click();
  assert.ok(await options.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await p.keyboard.press("Escape");
  assert.equal(p.url(), origin + "/new-entry");
  assert.equal(await draft.inputValue(), "My next thought");
  assert.equal(await p.locator(".chat-response").count(), 1);
  assert.match(await p.getAttribute(".engine-link", "aria-label"), /الشخصي/);
  console.log("In-chat preferences and Settings synchronization passed");
} finally {
  await browser.close();
}
