import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const p = await b.newPage({
    viewport: { width: 1366, height: 880 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const origin = "http://127.0.0.1:5193";
  p.on("request", (r) => {
    if (
      r.method() !== "GET" ||
      (!r.url().startsWith(origin) && !r.url().startsWith("data:"))
    )
      errors.push(r.method());
  });
  p.setDefaultTimeout(4500);
  const settings = origin + "/settings?section=account";
  const shot = (name) =>
    p.screenshot({ path: "../output/playwright/profile-" + name + ".png" });
  const open = () => p.click(".picture-setting > button");
  const save = () => p.click(".picture-dialog .primary");
  const choose = () => p.click(".picture-options button:nth-child(4)");
  await p.goto(settings);
  await p.click("header .language [lang=en]");
  await open();
  await choose();
  await shot("choose");
  await p.keyboard.press("Escape");
  assert.equal(await p.innerText(".profile-toggle bdi"), "NA");
  await open();
  await choose();
  await save();
  await p.waitForSelector(".profile-toggle .friend");
  await p.click('header a[href="/write"]');
  await p.waitForSelector(".studio");
  await p.click(".profile-toggle");
  await p.waitForSelector("#desk-options .friend");
  await shot("menu");
  await p.goto(settings);
  await open();
  await p.setInputFiles(".picture-dialog input[type=file]", {
    name: "invalid.png",
    mimeType: "image/png",
    buffer: Buffer.from("invalid"),
  });
  await p.waitForSelector(".picture-dialog [role=alert]");
  const test = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 600;
    c.height = 300;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#c3854c";
    ctx.fillRect(0, 0, 300, 300);
    ctx.fillStyle = "#267653";
    ctx.fillRect(300, 0, 300, 300);
    return c.toDataURL().split(",")[1];
  });
  const picker = p.waitForEvent("filechooser");
  await p.click(".picture-dialog .picture-actions button:first-of-type");
  await (
    await picker
  ).setFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: Buffer.from(test, "base64"),
  });
  await p.waitForSelector(".picture-crop");
  await p.press(".picture-crop input", "End");
  await p.waitForFunction(
    () =>
      document
        .querySelector(".picture-preview canvas")
        .getContext("2d")
        .getImageData(2, 2, 1, 1).data[0] < 80,
  );
  await save();
  await p.goto(origin + "/dashboard");
  await p.waitForSelector(".profile-toggle img");
  assert.equal(
    await p.locator(".profile-toggle img").evaluate((img) => img.naturalWidth),
    256,
  );
  await p.goto(settings);
  await p.click(".theme-choices button:nth-child(2)");
  await p.click("header .language [lang=ar]");
  await p.setViewportSize({ width: 375, height: 800 });
  await p.click(".profile-toggle");
  await p.waitForSelector("#desk-options .profile-avatar img");
  await shot("mobile-menu");
  await p.keyboard.press("Escape");
  await open();
  await shot("mobile");
  assert(
    await p
      .locator(".picture-dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await p.click(".picture-actions button:nth-of-type(2)");
  await save();
  await p.reload();
  await p.waitForSelector(".picture-setting");
  assert.equal(await p.innerText(".picture-setting .profile-avatar"), "NA");
  assert.deepEqual(errors, []);
  console.log("Profile pictures passed");
} finally {
  await b.close();
}
