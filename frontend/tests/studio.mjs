// Run against the local static build with npm run preview:studio running.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const p = await b.newPage({
    viewport: { width: 1366, height: 900 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(4000);
  const origin = "http://127.0.0.1:5193";
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.method() !== "GET" || new URL(r.url()).origin !== origin)
      errors.push(r.method() + " external or write request");
  });
  const el = (s) => p.locator(s).first();
  const saved = () =>
    p.waitForSelector('[data-save="saved"]', { state: "attached" });
  await p.goto(origin + "/dashboard");
  await p.click(".language [lang=en]");
  await p.click(".cast-row button:nth-child(4)");
  const question = await el(".write-now p").innerText();
  const header = await p.waitForSelector("header");
  await p.click(".write-link");
  await p.waitForSelector(".studio-text");
  assert.ok(
    await header.evaluate((node) => node === document.querySelector("header")),
  );
  assert.equal(await el("header nav [aria-current]").innerText(), "My journal");
  assert.equal(await el(".paper-question span").innerText(), question);
  assert.ok(await el(".reflect-toggle").isDisabled());
  assert.ok(await el("#reflection-hint").isVisible());
  assert.equal(await el(".page-body").evaluate((e) => e.offsetWidth), 720);
  await p.click(".shuffle");
  await p.waitForFunction(
    (q) => document.querySelector(".paper-question span")?.innerText !== q,
    question,
  );
  await p.click('[aria-label="Dismiss question"]');
  await p.waitForSelector(".paper-question", { state: "detached" });
  await p.click(".journal-moods button:nth-child(5)");
  await p.fill(".paper-title", "By the lake");
  await p.press(".paper-title", "Enter");
  await p.keyboard.type("This is my journal.");
  assert.ok(await el(".reflect-toggle").isEnabled());
  assert.equal(await p.locator("#reflection-hint").count(), 0);
  await p.keyboard.press("Control+a");
  await p.click(".paragraph-style .style-trigger");
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("Enter");
  await p.waitForSelector(".studio-text h1");
  assert.equal(
    await p.evaluate(() => window.getSelection().toString().trimEnd()),
    "This is my journal.",
  );
  await p.click(".paragraph-style .style-trigger");
  assert.equal(
    await el(".style-options [aria-checked=true]").innerText(),
    "Heading 1",
  );
  await p.click(".style-options button:first-child");
  await p.waitForSelector(".studio-text p");
  await p.click(".paper-tools [title=Bold]");
  await p.waitForSelector(".studio-text strong");
  await p.keyboard.press("End");
  await p.keyboard.press("Enter");
  await p.keyboard.insertText("صباح هادئ على ضفاف البحيرة.");
  await saved();
  await p.reload();
  await p.waitForSelector(".studio-text strong");
  assert.equal(await el(".paper-title").inputValue(), "By the lake");
  assert.equal(
    await p
      .locator(".studio-text p")
      .last()
      .evaluate((e) => getComputedStyle(e).direction),
    "rtl",
  );
  assert.equal(
    await el(".journal-moods [aria-pressed=true]").innerText(),
    "Happy",
  );
  await p.click(".entry-type .style-trigger");
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("Enter");
  assert.equal(await el(".entry-type .style-trigger").innerText(), "Gratitude");
  await saved();
  await p.reload();
  await p.waitForSelector(".studio-text");
  assert.equal(await el(".entry-type .style-trigger").innerText(), "Gratitude");
  await p.click(".journal-filters button:nth-child(2)");
  assert.equal(await p.locator(".page-open").count(), 0);
  await p.click(".journal-filters button:nth-child(3)");
  assert.equal(await p.locator(".page-open").count(), 1);
  await p.click(".journal-filters button:first-child");
  await p.click(".page-item [title=Pin]");
  await p.click(".library-new button:last-child");
  await p.click(".studio-dialog[open] > button:last-child");
  await p.waitForSelector(".studio-text input[type=checkbox]");
  await p.click(".studio-text input[type=checkbox]");
  await saved();
  await p.reload();
  await p.waitForSelector(".studio-text input:checked");
  await p.click(".focus-toggle");
  await p.waitForSelector(".page-library", { state: "hidden" });
  await p.keyboard.press("Escape");
  await p.fill(".find-pages input", "lake");
  await p.click(".page-open");
  await p.waitForSelector(".studio-text strong");
  await p.click('[title="Move to trash"]');
  await p.click(".studio-dialog[open] button:first-child");
  assert.equal(await p.locator(".page-open").count(), 1);
  await p.click('[title="Move to trash"]');
  await p.click(".studio-dialog[open] .studio-primary");
  await p.waitForSelector(".entry-row", { state: "detached" });
  await p.click(".deleted-entries");
  await p.click("[title=Restore]");
  await p.waitForSelector(".studio-text strong");
  await p.click(".reflect-toggle");
  await p.waitForSelector(".thinking");
  await p.waitForSelector(".meters");
  assert.equal(await p.locator("[role=meter]").count(), 3);
  const followup = await el(".insight-content p:last-of-type").innerText();
  await p.click(".insight-content button");
  await saved();
  assert.ok((await el(".studio-text").innerText()).includes(followup));
  await p.click('[title="Show prompt"]');
  const download = p.waitForEvent("download");
  await p.click('.page-bottom [title="Export entry"]');
  assert.equal((await download).suggestedFilename(), "By the lake.html");
  await p.click(".language [lang=ar]");
  assert.equal(
    await el(".library-title h1").evaluate((e) => getComputedStyle(e).fontSize),
    "25px",
  );
  for (const lang of ["en", "ar"]) {
    await p.click(".language [lang=" + lang + "]");
    await p.evaluate(() => document.fonts.ready);
    for (const width of [1440, 1152, 1080, 821, 390, 320]) {
      await p.setViewportSize({ width, height: 750 });
      assert.ok(
        await el(".page-bottom").evaluate(
          (e) => e.scrollWidth <= e.clientWidth,
        ),
      );
      assert.ok(
        await el(".entry-export").evaluate(
          (e) => e.offsetWidth === 38 && e.offsetHeight === 38,
        ),
      );
      assert.ok(
        await el(".page-body").evaluate((e) => {
          const edge = e.dir === "rtl" ? "right" : "left";
          const positions = [
            ".paper-meta svg",
            ".paper-title",
            ".writing-field",
            ".paper-question",
          ].map(
            (selector) =>
              e.querySelector(selector).getBoundingClientRect()[edge],
          );
          return Math.max(...positions) - Math.min(...positions) < 1;
        }),
      );
      const bar = el(".paper-tools");
      const fits = () => bar.evaluate((e) => e.scrollWidth <= e.clientWidth);
      assert.ok(await fits());
      assert.ok(
        await el(".studio-controls").evaluate((row) => {
          const tops = Array.from(row.querySelectorAll("button"))
            .filter((button) => button.offsetWidth)
            .map((button) => button.getBoundingClientRect().top);
          return (
            Math.max(...tops) - Math.min(...tops) < 1 &&
            row.scrollWidth <= row.clientWidth
          );
        }),
      );
      await p.click(".paragraph-style .style-trigger");
      assert.ok(
        await el(".style-options").evaluate((e) => {
          const menu = e.getBoundingClientRect(),
            paper = e.closest(".journal-canvas").getBoundingClientRect();
          return (
            menu.left >= paper.left &&
            menu.right <= paper.right &&
            menu.bottom <= paper.bottom
          );
        }),
      );
      await p.keyboard.press("Escape");
      assert.equal(await p.locator(".style-options").count(), 0);
      await p.click(".entry-type .style-trigger");
      assert.ok(
        await el(".entry-type .style-options").evaluate((e) => {
          const menu = e.getBoundingClientRect(),
            body = e.closest(".page-body").getBoundingClientRect();
          return (
            menu.left >= body.left &&
            menu.right <= body.right &&
            menu.bottom <= body.bottom
          );
        }),
      );
      await p.keyboard.press("Escape");
      const more = el(".more-tools");
      if (await more.isVisible()) {
        await more.click();
        assert.ok(await fits());
        assert.ok(await el(".paragraph-style .style-trigger").isVisible());
        await more.click();
      }
      assert.ok(await el(".paper-meta").evaluate((e) => e.offsetHeight < 45));
    }
  }
  await p.click(".library-toggle");
  await p.click(".library-new button:first-child");
  const direction = (selector) =>
    el(selector).evaluate((node) => getComputedStyle(node).direction);
  assert.equal(await direction(".paper-title"), "rtl");
  assert.equal(await direction(".studio-text p"), "rtl");
  await p.fill(".paper-title", "Morning");
  assert.equal(await direction(".paper-title"), "ltr");
  await p.fill(".paper-title", "تجربة");
  assert.equal(await direction(".paper-title"), "rtl");
  await p.fill(".studio-text", "أكتب دون مفتاح");
  await saved();
  await p.reload();
  await p.waitForSelector(".studio-text");
  assert.equal(await el(".studio-text").innerText(), "أكتب دون مفتاح");
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
  const mobileHeader = await p.waitForSelector("header");
  await p.click(".profile-toggle");
  await p.click('#desk-options a[href="/dashboard"]');
  await p.waitForSelector(".write-link");
  await p.goBack();
  await p.waitForSelector(".studio-text");
  assert.equal(await el(".studio-text").innerText(), "أكتب دون مفتاح");
  await p.click(".profile-toggle");
  await p.click('#desk-options a[href="/new-entry"]');
  await p.waitForSelector(".entry-chat");
  await p.click(".profile-toggle");
  await p.click('#desk-options a[href="/write"]');
  await p.click(".library-toggle");
  await p.click(".library-new button:first-child");
  await p.waitForSelector(
    ".studio-text:empty, .studio-text .is-empty, .studio-text p:has(br)",
  );
  await p.waitForSelector("[data-save=draft]", { state: "attached" });
  assert.equal(await el(".paper-title").inputValue(), "");
  assert.ok(
    await mobileHeader.evaluate(
      (node) => node === document.querySelector("header"),
    ),
  );
  await p.setViewportSize({ width: 1366, height: 900 });
  await p.waitForSelector(".page-library");
  const before = await p.locator(".page-open").count();
  const historyLink = p.locator(".library-label .journal-history");
  assert.equal(await historyLink.getAttribute("href"), "/history");
  assert.equal(await historyLink.locator("svg").count(), 1);
  assert.equal(await p.locator(".studio-controls .journal-history").count(), 0);
  for (let n = 0; n < 3; n++) await p.click(".library-new button:first-child");
  await p.fill(".studio-text", "   ");
  await p.click(".entry-type .style-trigger");
  await p.click(".entry-type .style-options button:nth-child(2)");
  await p.reload();
  await p.waitForSelector(".studio-text");
  assert.equal(await p.locator(".page-open").count(), before);
  await p.click(".journal-moods button:first-child");
  await saved();
  assert.equal(await p.locator(".page-open").count(), before + 1);
  await p.click(".library-new button:first-child");
  await p.fill(".studio-text", "A fresh entry");
  await saved();
  await p.reload();
  await p.waitForSelector(".studio-text");
  assert.equal(await p.locator(".page-open").count(), before + 2);
  assert.equal(await p.innerText(".studio-text"), "A fresh entry");
  // Slash commands use the same local picker and rich-text document as the toolbar.
  await p.click(".library-new button:first-child");
  await p.setInputFiles(".format-slot input[type=file]", {
    name: "broken.png",
    mimeType: "image/png",
    buffer: Buffer.from("invalid image"),
  });
  await p.click(".format-slot [role=alert]");
  assert.equal(await p.locator(".studio-text img").count(), 0);
  await p.click(".studio-text");
  await p.keyboard.type("/");
  await p.waitForSelector(".slash-menu");
  await p.keyboard.press("ArrowDown");
  assert.equal(
    await el(".slash-menu [aria-selected=true] bdi").innerText(),
    "/todo",
  );
  await p.keyboard.press("Escape");
  assert.equal(await el(".studio-text").innerText(), "/");
  await p.keyboard.type("pic");
  await p.waitForSelector(
    '.slash-menu [aria-selected=true] bdi:text-is("/pic")',
  );
  const chooser = p.waitForEvent("filechooser");
  await p.keyboard.press("Enter");
  await (
    await chooser
  ).setFiles({
    name: "pixel.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await p.waitForSelector(".studio-text img");
  await saved();
  await p.reload();
  await p.waitForSelector(".studio-text img");
  assert.equal((await p.innerText(".studio-text")).trim(), "");
  await p.click(".library-new button:first-child");
  await p.click(".focus-toggle");
  await p.click(".studio-text");
  await p.keyboard.insertText("/مهام");
  await p.click(".slash-menu button");
  await p.waitForSelector(".studio-text input[type=checkbox]");
  await p.keyboard.type("https://example.org/pic");
  assert.equal(await p.locator(".slash-menu").count(), 0);
  await saved();
  // Backgrounds belong to one entry. A paper choice alone isn't journal content.
  await p.keyboard.press("Escape");
  await p.click(".library-new button:first-child");
  const previousCount = await p.locator(".page-open").count();
  const background = ".paper-writing > .paper-image";
  const picker = () => p.click(".background-trigger");
  const applyPaper = () => p.click(".picker-actions button:last-child");
  await picker();
  assert.equal(await p.locator(".paper-swatches img").count(), 5);
  await p.click('[data-paper="moonrise"]');
  await p.fill(".paper-strength input", "26");
  await applyPaper();
  await p.waitForSelector(background);
  assert.equal(await p.locator(".page-open").count(), previousCount);
  await p.fill(".studio-text", "A quiet evening");
  await saved();
  await p.reload();
  await p.waitForSelector(background);
  const preset = await el(background).getAttribute("src");
  assert.equal(await el(background).evaluate((e) => e.style.opacity), "0.26");
  await picker();
  await p.click('[data-paper="plain"]');
  await p.keyboard.press("Escape");
  assert.equal(await el(background).getAttribute("src"), preset);
  await picker();
  const upload = ".paper-upload input";
  await p.setInputFiles(upload, {
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("not an image"),
  });
  await p.waitForSelector(".picker-error");
  await p.setInputFiles(upload, "landing/open-book.webp");
  await p.waitForSelector(".paper-upload [aria-pressed=true]");
  await applyPaper();
  await saved();
  await p.reload();
  await p.waitForSelector(background);
  assert.ok(
    await el(background).evaluate(async (e) => {
      await e.decode();
      return e.src.startsWith("blob:") && e.naturalWidth > 0;
    }),
  );
  await p.click(".focus-toggle");
  assert.equal(await p.locator(background).count(), 0);
  await p.keyboard.press("Escape");
  await p.waitForSelector(background);
  await p.click(".library-new button:first-child");
  await p.waitForSelector("[data-save=draft]", { state: "attached" });
  assert.equal(await p.locator(background).count(), 0);
  await p.click('.page-open:has-text("A quiet evening")');
  await p.waitForSelector(background);
  await picker();
  await p.click('[data-paper="plain"]');
  await applyPaper();
  await saved();
  await p.reload();
  await p.waitForSelector(".studio-text");
  assert.equal(await p.locator(background).count(), 0);
  assert.equal(await p.innerText(".studio-text"), "A quiet evening");
  await p.goto(origin + "/write?new=1");
  await p.waitForSelector(".studio-text");
  for (const lang of ["en", "ar"]) {
    await p.click(".language [lang=" + lang + "]");
    await p.evaluate(() => document.fonts.ready);
    for (const [width, height] of [
      [320, 568],
      [320, 640],
      [390, 844],
      [844, 390],
      [568, 320],
    ]) {
      await p.setViewportSize({ width, height });
      for (const selector of [
        ".studio-controls",
        ".entry-export",
        ".reflect-toggle",
      ]) {
        await assertInViewport(selector);
      }
      if (height > width) {
        const paper = await el(".page-body").boundingBox();
        const field = await el(".writing-field").boundingBox();
        assert.ok(
          field.y + 32 <= paper.y + paper.height,
          "First writing line should be visible",
        );
      } else {
        for (const menu of [".paragraph-style", ".entry-type"]) {
          await p.click(menu + " .style-trigger");
          await p.keyboard.press("End");
          assert.ok(
            await p
              .locator(".style-options button:last-child")
              .evaluate((button) => {
                const rect = button.getBoundingClientRect();
                return (
                  document.activeElement === button &&
                  button.contains(
                    document.elementFromPoint(rect.left + 12, rect.bottom - 4),
                  )
                );
              }),
            menu + " last option should be reachable",
          );
          await p.keyboard.press("Escape");
        }
        await p.click(".studio-text");
        await p.click(".more-tools");
        await p.keyboard.press("Escape");
        assert.equal(
          await el(".more-tools").getAttribute("aria-expanded"),
          "false",
        );
        await el(".page-body").evaluate((paper) => (paper.scrollTop = 0));
      }
    }
  }
  async function assertInViewport(selector) {
    const box = await el(selector).boundingBox();
    assert.ok(
      box && box.y >= 0 && box.y + box.height <= p.viewportSize().height,
      selector + " should fit the mobile viewport",
    );
  }
  assert.deepEqual(errors, []);
  console.log("Studio journey passed");
} finally {
  await b.close();
}
