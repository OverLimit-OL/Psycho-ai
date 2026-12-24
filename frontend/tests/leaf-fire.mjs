import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const p = await browser.newPage({ reducedMotion: "no-preference" });
  p.setDefaultTimeout(4000);
  const origin = "http://127.0.0.1:5193";
  await p.goto(origin + "/write?new=1");
  await p.fill(".studio-text", "A walk in the park");
  await p.waitForSelector(".daily-fire");
  const settings = origin + "/settings?section=account";
  const leaves = p.locator(".settings-leaves > span");
  const burning = p.locator(".burning-leaf");
  async function setup() {
    await p.goto(settings);
    await p.waitForSelector(".picture-setting .profile-avatar");
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(550);
    // A single leaf per click, with a repeatable trajectory.
    await p.evaluate(() => {
      Math.random = () => 0.2;
    });
  }
  await setup();
  const box = await p.locator(".picture-setting .lit-avatar").boundingBox();
  const x = box.x + box.width / 2;
  await p.mouse.click(x, box.y - 55);
  await leaves.waitFor();
  assert.equal(await burning.count(), 0);
  await burning.waitFor();
  assert.ok(
    await burning.evaluate(
      (el) => getComputedStyle(el, "::before").animationName === "leaf-ignite",
    ),
  );
  await leaves.waitFor({ state: "detached" });
  await p.mouse.click(x + 200, box.y);
  await leaves.waitFor();
  await p.waitForTimeout(550);
  assert.equal(await burning.count(), 0);
  assert.equal(await leaves.count(), 1);

  await setup();
  await p.click(".profile-toggle");
  await burning.first().waitFor();
  await p.keyboard.press("Escape");
  await p.click(".flame-switch");
  await setup();
  assert.equal(await p.locator(".lit-avatar").count(), 0);
  await p.click(".picture-setting .profile-avatar");
  await leaves.waitFor();
  await p.waitForTimeout(650);
  assert.equal(await leaves.count(), 1);
  assert.equal(await burning.count(), 0);
  await p.click(".flame-switch");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await setup();
  await p.click(".picture-setting .lit-avatar");
  await leaves.waitFor();
  assert.equal(await burning.count(), 0);
  assert.ok(
    await leaves.evaluate(
      (el) => el.getBoundingClientRect().bottom >= innerHeight - 30,
    ),
  );
  console.log(
    "Leaf ignition, cleanup, distance, navbar, frame switch and reduced motion passed",
  );
} finally {
  await browser.close();
}
