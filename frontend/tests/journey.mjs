import { checkLanding, checkPlayfulLanguage } from "./landing.mjs";
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
const output = "../output/workspace";
mkdirSync(output, { recursive: true });
const server = spawn(
  process.env.PYTHON || "../venv/bin/python",
  ["-B", "tests/preview.py"],
  { stdio: ["pipe", "pipe", "inherit"] },
);
const [port, adminPassword] = (await once(server.stdout, "data"))[0]
  .toString()
  .trim()
  .split(" ");
const base = "http://127.0.0.1:" + port;
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.setDefaultTimeout(3200);
  const errors = [];
  p.on("dialog",d=>d.accept());
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith(base + "/")) return route.continue();
    if (url.startsWith("https://accounts.google.com/gsi/client"))
      return route.fulfill({
        contentType: "application/javascript",
        body: 'window.google={accounts:{id:{initialize(c){this.c=c},renderButton(node){node.innerHTML="<button>Google</button>";node.onclick=()=>this.c.callback({credential:"fixture"})}}}}',
      });
    return route.abort();
  });
  const nav = async (path) => {
    await p.goto(base + path);
    await p.waitForSelector("h1");
  };
  const click = (sel) => p.locator(sel).first().click();
  const submit = async (sel, path) => {
    await click(sel);
    await p.waitForURL((u) => u.pathname === path);
    await p.waitForSelector("h1");
  };
  const fill = (name, v) => p.fill('[name="' + name + '"]', v);
  async function check(view) {
    await p.waitForSelector("h1");
    for (const width of [1366, 390, 320]) {
      await p.setViewportSize({ width, height: width > 500 ? 868 : 844 });
      await p.evaluate(() => document.fonts.ready);
      const size = await p.evaluate(() => document.documentElement.scrollWidth);
      if (width !== 320)
        await p.screenshot({
          path: output + "/" + view + "-" + width + ".png",
          fullPage: true,
        });
      if (size !== width) errors.push([view, width, size]);
    }
    console.log(view);
  }
  async function checkAccount() {
    const password = p.locator('[name="password"]');
    assert.equal(await p.locator(".desk-art").count(), 1);
    assert.equal(await p.locator(".variant-picker").count(), 0);
    assert.equal(
      await p.locator(".authBody > a").getAttribute("href"),
      new URL(p.url()).pathname === "/login" ? "/register" : "/login",
    );
    if (new URL(p.url()).pathname === "/login") {
      await click('[aria-controls="password-help"]');
      assert.ok(await p.locator("#password-help").isVisible());
      await click('[aria-controls="password-help"]');
      assert.ok(await p.locator("#password-help").isHidden());
    }
    async function checkEyes(closed) {
      const faces = await p
        .locator(".welcome-friends .friend")
        .evaluateAll((friends) =>
          friends.map((friend) => [
            getComputedStyle(friend).opacity,
            getComputedStyle(friend.querySelector(".eyes-open")).opacity,
            getComputedStyle(friend.querySelector(".eyes-shut")).opacity,
          ]),
        );
      assert.deepEqual(
        faces,
        Array(3).fill(closed ? ["1", "0", "1"] : ["1", "1", "0"]),
      );
    }
    await checkEyes(false);
    await password.fill("sample");
    await checkEyes(true);
    await click(".secret button");
    await click('.language [lang="en"]');
    assert.equal(await password.getAttribute("type"), "text");
    await checkEyes(true);
    await click(".secret button");
    await click('.language [lang="ar"]');
    assert.equal(await password.getAttribute("type"), "password");
    await checkEyes(false);
    await password.fill("");
  }
  // Interrupt the entrance on both routes and revisit the first form.
  await p.emulateMedia({ reducedMotion: "no-preference" });
  for (const first of ["/login", "/register"]) {
    await p.setViewportSize(
      first === "/login"
        ? { width: 390, height: 844 }
        : { width: 1366, height: 868 },
    );
    await nav(first);
    await p.waitForSelector('.desk-art[data-phase="drawing"]');
    await submit(".authBody > a", first === "/login" ? "/register" : "/login");
    await p.waitForSelector('.desk-art[data-phase="complete"]');
    await p.goBack();
    await p.waitForSelector('.desk-art[data-phase="complete"]');
    await p.goForward();
    await p.waitForSelector('.desk-art[data-phase="complete"]');
    await p.reload();
    await p.waitForSelector('.desk-art[data-phase="drawing"]');
    await submit(".authBody > a", first);
    await p.waitForSelector('.desk-art[data-phase="complete"]');
    await p.evaluate(() => sessionStorage.removeItem("psychoai.accountIntro"));
  }
  await p.emulateMedia({ reducedMotion: "reduce" });
  await nav("/?concept=play");
  await checkPlayfulLanguage(p);
  await nav("/");
  await click('.play-actions a[href="#practice"]');
  const note = "One line. سطر واحد.";
  await p.fill("#scratchpad", note);
  await checkLanding(p, note);
  await click(".prompt button");
  const download = p.waitForEvent("download");
  await click(".tools button:first-child");
  assert.equal(readFileSync(await (await download).path(), "utf8"), note);
  await click(".tools button:last-child");
  assert.equal(await p.inputValue("#scratchpad"), "");
  await click(".tools button:last-child");
  assert.equal(await p.inputValue("#scratchpad"), note);
  await click(".tabs button:last-child");
  await click("a.next");
  await click(".measures button:nth-child(2)");
  await click(".week-bars button:nth-child(4)");
  assert.match(await p.locator(".excerpt small").textContent(), /٣|3/);
  await submit("main .start", "/register");
  await check("register");
  await checkAccount();
  await fill("name", "Demo Person");
  await fill("email", "demo@example.org");
  await fill("password", "Temp!4321");
  await p.check("[name=terms]");
  await submit("form .start", "/login");
  await check("login");
  await checkAccount();
  await fill("email", "demo@example.org");
  await fill("password", "Temp!4321");
  await submit("form .start", "/dashboard");
  await p.waitForSelector(".blank-pages");
  await check("dashboard");
  const cells = p.locator(".mood-week td button");
  const marked = p.locator(".mood-week td button[aria-pressed=true]");
  assert.equal(await cells.count(), 35);
  await cells.nth(6).click();
  await cells.last().click();
  await nav("/dashboard?variant=3");
  assert.equal(await marked.count(), 2);
  assert.equal(await p.locator(".daybook .spiral svg").count(), 8);
  await click(".week-pager button:first-child");
  assert.equal(await marked.count(), 0);
  await click(".week-pager button:last-child");
  assert.ok(await p.locator(".week-pager button:last-child").isDisabled());
  await cells.last().click();
  assert.equal(await marked.count(), 1);
  await nav("/history");
  await check("empty");
  await submit(".quiet .start", "/n/chat");
  await nav("/dashboard");
  await click(".cast-row button:nth-child(4)");
  const firstQuestion = await p.locator(".write-now p").innerText();
  await submit(".write-link", "/n/chat");
  await nav("/setup-api-key"+new URL(p.url()).hash);
  await check("setup");
  await fill("api_key", "local-example-key");
  await submit("form .start", "/n/chat");
  assert.equal(
    await p.locator("textarea").getAttribute("placeholder"),
    firstQuestion,
  );
  await check("write");
  await click(".menu");
  await p.waitForSelector(".drawer");
  await p.keyboard.press("Escape");
  assert.equal(await p.locator(".drawer").count(), 0);
  const words = 'أفكر في اجتماع الغد. A & B <example> "here"';
  await p.fill("textarea", words);
  await click(".compose .start");
  await p.check("[value=headache]");
  await check("context");
  await p.route(
    "**/analyze",
    (route) => route.fulfill({ status: 400, json: { error: "fixture" } }),
    { times: 1 },
  );
  await click("fieldset .start");
  await p.waitForSelector("[role=alert]");
  await click("fieldset button[type=button]");
  assert.equal(await p.inputValue("textarea"), words);
  await click(".compose .start");
  await click("fieldset .start");
  await p.waitForSelector(".reading");
  await check("result");
  await nav("/history");
  await check("history");
  const csv = await p.request.get(base + "/download_history");
  assert(!(await csv.text()).includes("example&gt;"));
  await p.waitForSelector(".story");
  assert(decodeURIComponent(await p.locator("a[download]").getAttribute("href")).includes("A & B <example>"));
  await click(".story");
  await p.waitForSelector(".reading");
  assert.equal(await p.locator("details p").textContent(), words);
  assert.equal(
    await p.locator(".task span").first().textContent(),
    "اكتب فكرة للغد",
  );
  await click(".actions button[lang]");
  await click(".theme-trigger");
  await click("#theme-options button:nth-child(2)");
  await check("saved-en");
  await nav("/n/chat");
  await p.fill("textarea", "A quieter evening");
  await click(".compose .start");
  await p.check("[value=headache]");
  await click("fieldset .start");
  await p.waitForSelector(".reading");
  await nav("/history");
  await check("trends-en");
  assert.equal(await p.locator(".story").count(), 2);
  await click(".history .sheet .line button");
  assert(await p.locator(".history .sheet .line button").first().isDisabled());
  await click(".history .sheet .row button:nth-child(2)");
  assert.equal(
    await p.locator(".history .sheet .row [aria-pressed=true]").innerText(),
    "Stress",
  );
  await nav("/dashboard");
  await p.waitForSelector(".page-row");
  assert.equal(await p.locator(".page-row").count(), 2);
  assert.equal(await p.locator(".page-row .entry-mood").count(), 2);
  assert.deepEqual(
    await p
      .locator(".mood-week tbody tr")
      .evaluateAll((rows) => rows.map((r) => r.dataset.mood)),
    ["4", "3", "2", "1", "0"],
  );
  const range = p.locator(".range-dialog input");
  async function checkRange() {
    const chart = await p
      .locator(".day-bars>div")
      .evaluateAll((days) => days.map((d) => d.title));
    const tracker = await p
      .locator(".mood-week time")
      .evaluateAll((days) => days.map((d) => d.dateTime));
    assert.equal(chart.length, 7);
    assert.deepEqual(chart, tracker);
    return chart;
  }
  const latest = await checkRange();
  await click(".range-button");
  assert.equal(await range.getAttribute("max"), latest[6]);
  await range.fill("9999-12-31");
  assert.ok(await range.evaluate((el) => el.validity.rangeOverflow));
  await range.fill("2024-03-02");
  await click('.range-dialog [type="submit"]');
  assert.equal((await checkRange())[4], "2024-02-29");
  await click(".week-pager button:first-child");
  assert.equal((await checkRange())[6], "2024-02-24");
  await click(".range-button");
  await click(".range-dialog button:first-child");
  await click('.range-dialog [type="submit"]');
  assert.deepEqual(await checkRange(), latest);
  await click(".cast-row button:last-child");
  const question = await p.locator(".write-now p").innerText();
  assert.equal(await p.locator(".desk-picker").count(), 0);
  await click(".profile-toggle");
  assert.ok(await p.locator('#desk-options a[href="/settings"]').isVisible());
  assert.equal(await p.locator('#desk-options a[href="/setup-api-key"]').count(), 0);
  await p.keyboard.press("Escape");
  assert.equal(await p.locator("#desk-options").count(), 0);
  await click(".metric-tabs button:nth-child(2)");
  assert.equal(await p.locator(".day-bars b").last().innerText(), "3");
  await check("dashboard-en");
  await submit(".write-link", "/n/chat");
  assert.equal(
    await p.locator("textarea").getAttribute("placeholder"),
    question,
  );

  await nav("/settings");
  await check("settings-en");
  await fill("name", "Sample Person");
  await click("form .start");
  await p.waitForSelector(".notice.success");
  assert.equal(await p.inputValue("[name=name]"), "Sample Person");
  await click(".line > .danger");
  await click("dialog button[type=button]");
  await nav("/logout");
  await nav("/login");
  await submit(".google button", "/dashboard");
  await nav("/settings");
  await click(".line > .danger");
  await submit("dialog .danger", "/");
  await nav("/admin-login");
  await check("admin-login");
  await fill("email", "admin@example.org");
  await fill("password", adminPassword);
  await submit("form .start", "/admin-dashboard");
  await nav("/admin-dashboard");
  await check("admin-dashboard");
  await nav("/admin-users");
  await fill("q", "Sample");
  await click("form .start");
  await p.waitForURL("**/admin-users?q=Sample*");
  await check("users");
  assert.equal(await p.locator(".admin-list li").count(), 1);
  assert(!/scrypt:|local-example-key|gAAAA/.test(await p.content()));
  await click(".admin-list li > .danger");
  await fill("confirm", await p.locator("dialog small").innerText());
  await fill("password", adminPassword);
  await click("dialog .danger");
  await p.waitForSelector(".notice.success");
  if (await p.locator(".menu").isVisible()) await click(".menu");
  await submit('form[action="/admin-logout"] button:visible', "/admin-login");
  await nav("/test");
  for (const path of ["/admin", "/admin/"]) {
    const response = await p.goto(base + path);
    assert.equal(response.status(), 404);
    await p.locator(".cat-code img").evaluate((image) => image.decode());
    await p.click('.language button[lang="en"]');
    assert.match(await p.innerText("h1"), /found a cat/);
    await p.click('.language button[lang="ar"]');
    assert.match(await p.innerText("h1"), /وجدت/);
  }
  await nav("/missing");
  assert.equal(await p.locator(".cat-code").count(), 1);
  await check("404");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.stdin.end();
}
