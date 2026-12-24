import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const p = await b.newPage({
    viewport: { width: 1366, height: 820 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(5500);
  const base = "http://127.0.0.1:5194/";
  const errors = [],
    requests = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  await p.route("**/*", (r) =>
    r.request().url().startsWith(base) ? r.continue() : r.abort(),
  );
  await p.route("**/guest_verification", (r) =>
    r.fulfill({
      json: {
        hashed: "test",
        providers: ["Gemini"],
        remaining: 10,
        day: new Date().toISOString().slice(0, 10),
      },
    }),
  );
  await p.route("**/analyze", (r) => {
    const data = r.request().postDataJSON();
    requests.push(data);
    const advice = "ما أكثر ما بقي في ذاكرتك من هذه اللحظة؟";
    return r.fulfill({
      contentType: "application/x-ndjson",
      body:
        [
          { type: "start", provider: "Gemini" },
          { type: "complete", result: { advice } },
        ]
          .map((e) => JSON.stringify({ ...e, remaining: 9 }))
          .join("\n") + "\n",
    });
  });
  const click = (s) => p.click(s);
  const send = async (text) => {
    await p.fill(".talk-space textarea", text);
    await click(".entry-send");
    await p.waitForSelector(".quick-replies");
  };
  await p.goto(base + "new-entry");
  await p.waitForSelector(".thread-new");
  await send("مشي على شاطئ البحر");
  await click(".chat-save");
  await p.waitForSelector(".studio-text");
  await p.goto(base + "new-entry");
  await p.waitForSelector(".thread-row");
  assert.equal(await p.locator(".thread-row").count(), 1);
  await send("خطتي لعطلة نهاية الأسبوع");
  await click(".thread-new");
  await send("لحظة جميلة في الحديقة");
  await p.reload();
  await p.waitForSelector(".thread-row");
  assert.equal(await p.locator(".thread-row").count(), 3);
  await p.fill(".thread-search input", "البحر");
  assert.equal(await p.locator(".thread-row").count(), 1);
  await click(".thread-row");
  await p.waitForSelector(".chat-mine");
  await send("أتذكر صوت الأمواج");
  assert.equal(requests.at(-1).history[0].user, "مشي على شاطئ البحر");
  assert.equal(await p.locator(".chat-mine").count(), 2);
  await p.waitForSelector(".thread-row[aria-current]");
  await p.screenshot({ path: "../output/playwright/chat-sidebar.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await click(".thread-open");
  await p.screenshot({ path: "../output/playwright/chat-drawer.png" });
  await click(".thread-row:nth-of-type(1)");
  await p.waitForSelector(".chat-mine");
  await click(".chat-end");
  await click(".chat-confirm button:last-child");
  await click(".thread-open");
  await p.waitForSelector(".thread-row");
  assert.equal(await p.locator(".thread-row").count(), 2);
  await click(".thread-new");
  await click(".temp-toggle");
  await send("private and temporary");
  await p.reload();
  await click(".thread-open");
  await p.waitForSelector(".thread-row");
  assert.equal(await p.locator(".thread-row").count(), 2);
  assert.ok(
    !(await p.innerText(".thread-list")).includes("private and temporary"),
  );
  await click(".thread-row");
  await click(".engine-link");
  await p.locator(".chat-options [name=mode]").last().check();
  await p.keyboard.press("Escape");
  await click(".thread-continue button");
  await p.fill(".talk-space textarea", "متابعة");
  await click(".entry-send");
  await p.waitForSelector(".thread-continue");
  assert.equal(await p.locator(".chat-mine").count(), 2);
  await p.goto(base + "history");
  await p.waitForSelector('a[href^="/p/chat?"]');
  await click('a[href^="/p/chat?"]');
  await click(".saved-talk summary");
  assert.match(await p.innerText(".saved-talk"), /البحر/);
  assert.deepEqual(errors, []);
  console.log(
    "Chat history, search, follow-up context, privacy and independent journal copy passed",
  );
} finally {
  await b.close();
}
