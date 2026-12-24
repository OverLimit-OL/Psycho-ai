import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
const server = spawn(
  process.env.PYTHON || "../venv/bin/python",
  ["-B", "tests/preview.py"],
  { stdio: ["pipe", "pipe", "inherit"] },
);
const [port] = (await once(server.stdout, "data"))[0].toString().split(" ");
const base = "http://127.0.0.1:" + port;
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const p = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1000, height: 900 },
  });
  const errors = [];
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(base + "/")
      ? r.continue()
      : r.abort(),
  );
  p.setDefaultTimeout(6500);
  const go = (path) => p.goto(base + path);
  const fill = (name, value) => p.fill('[name="' + name + '"]', value);
  const submit = async (path) => {
    await p.click("form .start");
    await p.waitForURL(base + path);
  };
  await go("/");
  await p.click('a[href="/guest"]');
  await p.waitForSelector(".guest-access");
  await p.click(".guest-access summary");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.emulateMedia({ colorScheme: "dark" });
  await p.evaluate(() => document.fonts.ready);
  await p
    .locator(".guest-access")
    .screenshot({ path: "../output/playwright/guest-mobile.png" });
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await p.emulateMedia({ colorScheme: "light" });
  await p.setViewportSize({ width: 1366, height: 990 });
  await p.waitForSelector(".dashboard");
  await p.click(".language [lang=en]");
  await p
    .locator(".guest-access")
    .screenshot({ path: "../output/playwright/guest-home.png" });
  await p.click(".guest-access a");
  await p.waitForSelector(".secret input");
  await p.check("[value=shared]");
  await p.click('header a[href="/new-entry"]');
  await p.fill(".talk-space textarea", "Try fallback");
  await p.evaluate(() => {
    window.partialLengths = [];
    const observer = new MutationObserver(() => {
      const text = document.querySelector(
        ".reply-body[aria-busy] bdi",
      )?.textContent;
      if (text) window.partialLengths.push(text.length);
      if (document.querySelector(".inspect-reply")) observer.disconnect();
    });
    observer.observe(document.querySelector(".chat-log"), {
      childList: true,
      subtree: true,
      characterData: true,
    });
  });
  await p.click(".entry-send");
  await p.waitForSelector(".reply-body[aria-busy] .show-flow", {
    state: "attached",
  });
  await p.waitForSelector(".inspect-reply");
  const lengths = await p.evaluate(() => window.partialLengths);
  const finalLength = (await p.innerText(".chat-response bdi")).length;
  assert.ok(
    lengths.some((n) => n > 0 && n < finalLength),
    JSON.stringify(lengths),
  );
  assert.equal(await p.locator(".chat-response figure").count(), 0);
  await p.screenshot({ path: "../output/playwright/chat-text.png" });
  async function checkGraph() {
    await p.click(".show-flow");
    await p.waitForFunction(
      () => document.querySelector(".chat-diagram[open] img")?.naturalWidth > 0,
    );
    assert.match(
      await p.getAttribute(".chat-diagram img", "alt"),
      /اجتماع الغد/,
    );
    await p.keyboard.press("Escape");
    await p.waitForSelector(".chat-diagram[open]", { state: "detached" });
  }
  await checkGraph();
  await p.click(".inspect-reply");
  const dialog = p.locator(".response-inspector");
  const raw = JSON.parse(await dialog.locator("pre").first().innerText());
  assert.equal(raw.result.advice, await p.innerText(".chat-response bdi"));
  await dialog.locator("summary").click();
  const lines = (await dialog.locator("details pre").textContent())
    .split("\n")
    .map((line) => JSON.parse(line));
  assert.equal(lines[0].type, "start");
  assert.equal(lines.at(-1).type, "complete");
  assert.ok(lines.some((e) => e.type === "preview"));
  await p.keyboard.press("Escape");
  await p.waitForSelector(".quick-replies");
  const quota = async () =>
    (await (await p.request.get(base + "/guest_verification")).json())
      .remaining;
  assert.equal(await quota(), 9);
  await p.click('header a[href="/write"]');
  await p.fill(".studio-text", "A fictional walk");
  await p.click(".reflect-toggle");
  await p.click(".insight-content button");
  await p.waitForSelector(".insight-content img");
  await p.waitForSelector(".reply-form");
  await p.waitForSelector("[data-save=saved]");
  assert.equal(await quota(), 8);
  await p.reload();
  await p.click(".reflect-toggle");
  await p.waitForSelector(".insight-content img");
  assert.equal(await quota(), 8);
  await go("/settings");
  await p.waitForSelector(".quota");
  await p.check("[value=personal]");
  const secret = "AQ." + "f".repeat(47) + "_-x";
  await p.fill(".secret input", secret);
  await p.getByRole("button", { name: "Check format" }).click();
  await p.getByRole("button", { name: "Save Key" }).click();
  await go("/new-entry");
  await p.fill(".talk-space textarea", "A fictional day");
  await p.click(".entry-send");
  await p.waitForSelector(".quick-replies");
  assert.equal(await quota(), 8);
  assert.equal(
    await p.evaluate((k) => JSON.stringify(localStorage).includes(k), secret),
    false,
  );
  await p.click(".chat-save");
  await p.waitForSelector(".studio-text");
  const id = await p.evaluate(() => sessionStorage.getItem("studio.active"));
  await go("/p/chat?chpaV1=" + encodeURIComponent(id));
  await p.click(".saved-talk summary");
  await checkGraph();
  assert.equal(await quota(), 8);
  await go("/settings");
  await p.getByRole("button", { name: "Remove", exact: true }).click();
  assert.equal(
    await p.evaluate((k) => JSON.stringify(sessionStorage).includes(k), secret),
    false,
  );
  await p.route("**/guest_verification", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      json: { ...(await response.json()), remaining: 0 },
    });
  });
  await go("/new-entry");
  await p.click(".chat-actions small button");
  await p.waitForSelector(".secret input");
  await p.unroute("**/guest_verification");
  await p.route("**/guest_verification", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      json: { ...(await response.json()), providers: [] },
    });
  });
  await go("/guest");
  await p.waitForSelector(
    ".access-summary:has-text('Shared AI is unavailable')",
  );
  await p.unroute("**/guest_verification");
  await go("/register");
  await fill("name", "Stream Example");
  await fill("email", "stream@example.org");
  await fill("password", "Local!4321");
  await p.check("[name=terms]");
  await submit("/login");
  await fill("email", "stream@example.org");
  await fill("password", "Local!4321");
  await submit("/dashboard");
  await go("/n/chat");
  await p.fill("textarea", "Try fallback");
  await p.click(".compose .start");
  await p.check("[value=headache]");
  await p.click("fieldset .start");
  await p.waitForSelector(".live-reflection:has-text('Cerebras')");
  await p.waitForFunction(
    () =>
      document.querySelector(".live-reflection img")?.naturalWidth > 0 &&
      document.querySelector(".live-reflection .prose")?.textContent.length > 5,
  );
  await p
    .locator(".live-reflection")
    .screenshot({ path: "../output/playwright/analysis-stream.png" });
  await p.waitForSelector(".reading");
  await p.waitForFunction(
    () => document.querySelector(".reading img")?.naturalWidth > 0,
  );
  await p
    .locator(".reflection-flow")
    .screenshot({ path: "../output/playwright/analysis-flow.png" });
  await go("/account/history");
  await p.waitForSelector(".story");
  assert.equal(await p.locator(".story").count(), 1);
  await p.click(".story");
  await p.waitForSelector(".reading .reflection-flow img");
  await go("/n/chat");
  await p.fill("textarea", "A quiet day");
  await p.click(".compose .start");
  await p.check("[value=headache]");
  await p.click("fieldset .start");
  await p.click(".live-reflection button");
  await p.waitForSelector(".live-reflection", { state: "detached" });
  await p.click("fieldset button[type=button]");
  assert.equal(await p.inputValue("textarea"), "A quiet day");
  await go("/account/history");
  await p.waitForSelector(".story");
  assert.equal(await p.locator(".story").count(), 1);
  assert.deepEqual(errors, []);
  console.log(
    "Opt-in failover, live diagram and text, saved history and cancellation passed",
  );
} finally {
  await browser.close();
  server.stdin.end();
}
