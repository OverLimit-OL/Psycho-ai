import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";

const server = spawn(
  process.env.PYTHON || "../venv/bin/python",
  ["-B", "tests/preview.py"],
  { stdio: ["pipe", "pipe", "pipe"] },
);
let logs = "";
server.stderr.on("data", (bytes) => (logs += bytes));
const [port] = (await once(server.stdout, "data"))[0].toString().split(" ");
const base = "http://127.0.0.1:" + port;
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || "/usr/bin/brave-browser",
});
const p = await browser.newPage({ reducedMotion: "reduce" });
p.setDefaultTimeout(5000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
await p.route("**/*", (r) =>
  r
    .request()
    .url()
    .startsWith(base + "/")
    ? r.continue()
    : r.abort(),
);
const go = (path) => p.goto(base + path);
const click = (s) => p.click(s);
const fill = (name, value) => p.fill('input[name="' + name + '"]', value);
const submit = async (selector, path) => {
  await Promise.all([
    p.waitForURL(base + path, { waitUntil: "domcontentloaded" }),
    click(selector),
  ]);
};
const settings = "/settings?section=account";
const logout = async () => {
  await click(".desk-account > button");
  await submit('#desk-options a[href="/logout"]', "/");
};
try {
  await go("/guest");
  await p.waitForSelector(".blank-pages,.page-row");
  await go("/register");
  await fill("name", "نور أحمد");
  await fill("email", "tester@example.org");
  await fill("password", "Fictional!123");
  await p.check("[name=terms]");
  await submit("form .start", "/login");
  const login = async (email, password) => {
    await fill("email", email);
    await fill("password", password);
    await p.check("[name=remember]");
    await submit("form .start", "/dashboard");
    await p.waitForSelector(".blank-pages,.page-row");
  };
  await login("tester@example.org", "Fictional!123");
  assert.ok(
    (await p.context().cookies()).find((c) => c.name === "session").expires > 0,
  );
  await p.click("header .language [lang=en]");
  await go("/write?new=1");
  await p.locator(".studio-text").fill("Private account entry");
  await p.waitForFunction(async () =>
    (await indexedDB.databases()).some((d) =>
      d.name.startsWith("psychoai-studio-v1."),
    ),
  );
  await p.waitForTimeout(650);
  await go("/history");
  await p.waitForSelector(".archive-row");
  await go(settings);
  await fill("name", "Noor Example");
  await fill("email", "updated@example.org");
  await fill("current_password", "Fictional!123");
  await click('form[action="/edit"] button');
  await p.waitForSelector(".notice.success");
  assert.equal(await p.inputValue("input[name=email]"), "updated@example.org");
  await p.getByRole("button", { name: "Change Password", exact: true }).click();
  await fill("current_password", "Fictional!123");
  await fill("new_password", "Fictional!456");
  await fill("confirmation", "Fictional!456");
  await Promise.all([
    p.waitForNavigation(),
    click('form[action="/change-password"] button'),
  ]);
  await p.waitForSelector(".notice.success");
  await logout();
  await go("/history");
  await p.waitForSelector(".archive-empty");
  await go("/login");
  await login("updated@example.org", "Fictional!456");
  await go("/history");
  await p.waitForSelector(".archive-row");
  await p.setViewportSize({ width: 390, height: 844 });
  await go(settings);
  await p.waitForSelector("form[action='/edit']");
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await p.getByRole("button", { name: "Delete Account", exact: true }).click();
  await p.fill("dialog[open] input[type=password]", "Fictional!456");
  await p.fill("dialog[open] input:not([type=password])", "DELETE");
  await submit("dialog[open] button.primary", "/login");
  await go("/dashboard");
  assert.equal(await p.getAttribute("html", "data-workspace"), null);
  await p.route("https://accounts.google.com/gsi/client", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: 'window.google={accounts:{id:{initialize(c){this.c=c},renderButton(node){node.innerHTML="<button>Google</button>";node.onclick=()=>this.c.callback({credential:"fixture"})}}}}',
    }),
  );
  await go("/login");
  await submit(".google button", "/dashboard");
  await p.waitForSelector(".blank-pages");
  await go(settings);
  await p.waitForSelector("input[name=email]");
  assert.equal(
    await p.inputValue("input[name=email]"),
    "demo-google@example.org",
  );
  assert.ok(
    await p.locator("input[name=email]").evaluate((field) => field.readOnly),
  );
  assert.equal(
    await p.locator('button:has-text("Change Password")').count(),
    0,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Account registration, remembered login, local journal isolation, email, profile, password, logout, re-login, deletion and simulated Google sign-in passed",
  );
} catch (e) {
  console.error(p.url(), errors, logs.slice(-820));
  await p.screenshot({ path: "/tmp/account-fail.png" });
  throw e;
} finally {
  await browser.close();
  server.stdin.end();
}
