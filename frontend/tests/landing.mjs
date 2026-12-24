import assert from "node:assert/strict";

export async function checkLanding(page, draft) {
  const posts = [];
  const track = (request) => {
    if (request.method() === "POST") posts.push(request.url());
  };
  page.on("request", track);
  const preview = page.locator(".preview-toggle");
  await preview.focus();
  await page.keyboard.press("Enter");
  const example = page.locator("#practice-example .example-copy");
  await example.waitFor();
  assert.ok(!(await example.innerText()).includes(draft));
  const question = page.locator(".question button").first();
  await question.focus();
  await page.keyboard.press("Space");
  assert.equal(await question.getAttribute("aria-expanded"), "true");
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  for (const [lang, colorScheme, width] of [
    ["ar", "light", 1366],
    ["en", "dark", 390],
  ]) {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme });
    await page.waitForSelector(
      'html[lang="' + lang + '"][data-theme="' + colorScheme + '"]',
    );
    await page.locator(".theme-trigger").click();
    await page.keyboard.press("Tab");
    await page.waitForSelector("#theme-options button:focus");
    await page.evaluate(() => document.fonts.ready);
    const issues = await page.evaluate(async () =>
      (
        await window.axe.run({
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
          },
        })
      ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    );
    assert.deepEqual(issues, []);
    await page.keyboard.press("Escape");
    await page.waitForSelector(".theme-trigger:focus");
    await page.locator('.language button[aria-pressed="false"]').click();
  }
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 1280, height: 720 });
  await question.click();
  await preview.click();
  await example.waitFor({ state: "hidden" });
  assert.equal(await page.inputValue("#scratchpad"), draft);
  page.off("request", track);
  assert.deepEqual(posts, []);
}

export async function checkPlayfulLanguage(page) {
  const draft = "أذكر أنني مشيت اليوم.";
  await page.locator(".friends button").last().click();
  await page.fill("#scratchpad", draft);
  await page.click(".preview-toggle");
  const measure = () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      const nodes = document.querySelectorAll(
        ".play-brand, .play-nav a, .language button, .theme-trigger, .login, .menu, h1, .friends button, .play-actions a, .prompt, .scratch, textarea, #sample, #week, #data, #begin, #faq",
      );
      return [...nodes].map((node) => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return [x, y, width, height];
      });
    });
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.locator("#scratchpad").scrollIntoViewIfNeeded();
    const baseline = await measure();
    for (const lang of ["en", "ar"]) {
      // A locator click can scroll a sticky header into view before sending
      // pointer events. Click its visible coordinates to measure real scroll drift.
      const box = await page
        .locator(`.language button[lang="${lang}"]`)
        .boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForSelector(`html[lang="${lang}"]`);
      const after = await measure();
      after.forEach((box, i) =>
        box.forEach((value, j) => {
          assert.ok(
            Math.abs(value - baseline[i][j]) <= 1,
            `Language switch at ${width}px moved element ${i} from ${baseline[i]} to ${box}`,
          );
        }),
      );
      assert.equal(
        await page.locator("#scratchpad").getAttribute("dir"),
        lang === "ar" ? "rtl" : "ltr",
      );
      assert.equal(await page.inputValue("#scratchpad"), draft);
      assert.equal(
        await page
          .locator(".friends button")
          .last()
          .getAttribute("aria-pressed"),
        "true",
      );
      assert.ok(await page.locator(".example-copy").isVisible());
    }
  }
  await page.setViewportSize({ width: 1280, height: 720 });
}
