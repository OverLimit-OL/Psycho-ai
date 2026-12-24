import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.setDefaultTimeout(5000);
  const origin = "http://127.0.0.1:5193";
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.method() !== "GET" || new URL(r.url()).origin !== origin)
      errors.push(r.method() + " unexpected request");
  });
  await p.goto(origin + "/dashboard");
  await p.click(".language [lang=en]");
  await p.click('header a[href="/new-entry"]');
  await p.waitForSelector(".entry-chat");
  assert.equal(p.url(), origin + "/new-entry");
  await p.reload();
  assert.equal(
    await p.innerText("header nav [aria-current]"),
    "Talk it through",
  );
  const draft = p.locator(".entry-chat textarea");
  await draft.waitFor();
  for (const [width, height, lang, colorScheme] of [
    [320, 568, "en", "light"],
    [390, 844, "ar", "dark"],
    [1366, 820, "en", "light"],
  ]) {
    await p.setViewportSize({ width, height });
    await p.emulateMedia({ colorScheme });
    await p.click(".language [lang=" + lang + "]");
    await p.evaluate(() => document.fonts.ready);
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.querySelector(".chat-starters").getBoundingClientRect()
            .bottom <=
            document.querySelector(".entry-chat form").getBoundingClientRect()
              .top,
      ),
    );
  }
  await p.click(".chat-starters button:first-child");
  assert.match(await draft.inputValue(), /smiled/);
  await p.click(".chat-starters button:first-child");
  assert.equal(await draft.inputValue(), "");
  await draft.fill("My own words");
  await p.click(".chat-starters button:first-child");
  await p.click(".chat-starters button:last-child");
  assert.equal(
    await draft.inputValue(),
    "My own words\nI’m trying to make sense of ",
  );
  await p.click(".chat-starters button:last-child");
  assert.equal(await draft.inputValue(), "My own words");
  await draft.fill("A long line\n".repeat(20));
  assert.equal((await draft.boundingBox()).height, 180);
  await draft.fill("The lake");
  assert.equal((await draft.boundingBox()).height, 52);
  await draft.press("Shift+Enter");
  await p.keyboard.insertText("was quiet.");
  await draft.press("Enter");
  await p.waitForSelector(".chat-response bdi");
  await p.waitForSelector(".quick-replies button");
  await p.click(".quick-replies button:first-child");
  assert.ok(await draft.inputValue());
  await p.click(".language [lang=ar]");
  await draft.fill("مساء هادئ");
  await p.click(".chat-actions .entry-send");
  await p.locator(".chat-response bdi").nth(1).waitFor();
  assert.match(
    await p.locator(".chat-response bdi").last().innerText(),
    /\p{Script=Arabic}/u,
  );
  assert.equal(await p.locator(".chat-response .talk-spark-badge").count(), 2);
  assert.equal(await p.locator(".quick-replies").count(), 1);
  await p.click(".chat-save");
  await p.waitForSelector(".studio-text");
  await p.reload();
  await p.waitForSelector(".studio-text");
  assert.equal(
    (await p.innerText(".studio-text")).replace(/\s+/g, " "),
    "The lake was quiet. مساء هادئ",
  );
  assert.equal(await p.locator(".page-open").count(), 1);
  await p.click(".reflect-toggle");
  await p.waitForSelector(".conversation .bubble");
  assert.equal(await p.locator(".conversation .bubble").count(), 4);
  await p.goBack();
  await draft.waitFor();
  assert.equal(await draft.inputValue(), "");
  assert.equal(await p.locator(".chat-mine").count(), 0);
  assert.deepEqual(errors, []);
  console.log("New entry journey passed");
} finally {
  await browser.close();
}
