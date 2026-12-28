/* Signs in, out and on a device with the two examples, which must be running. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)("playwright");
const site = "http://localhost:8080";
const shop = "http://localhost:8081";
const secret = "example-only-secret-0123456789abcdef";
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const signIn = async (password = "correct horse") => {
    await page.fill("[name=user]", "ada");
    await page.fill("[name=password]", password);
    await page.click("button");
  };
  await page.goto(shop);
  await page.click("#in");
  await signIn("wrong");
  await page.waitForSelector("text=That did not work");
  await signIn();
  await page.waitForSelector("text=asks for: openid, email");
  await page.click("[value=deny]");
  await page.waitForSelector("text=Sign-in failed");
  await page.goto(`${shop}/sign-in`);
  await page.click("[value=allow]");
  await page.waitForURL(`${shop}/`);
  assert.equal(await page.textContent("#user"), "ada@example.test");

  /* The app signs the user out of both. */
  await page.click("#out");
  await page.waitForSelector("#in");
  await page.goto(site);
  await page.click("a[href='/login'], a[href=login], a");

  /* No question the second time. Signing out at the site reaches the app. */
  await signIn();
  await page.waitForSelector("text=Signed in as ada");
  await page.goto(`${shop}/sign-in`);
  await page.waitForSelector("#user");
  await page.goto(site);
  await page.click("button");
  await page.waitForSelector("text=You are signed out");
  await page.waitForTimeout(500);
  await page.goto(shop);
  assert.equal(await page.locator("#in").count(), 1);

  /* A device. */
  const post = (path, fields) => fetch(site + path, {
    method: "POST",
    headers: { Authorization: `Basic ${btoa(`shop:${secret}`)}` },
    body: new URLSearchParams(fields),
  });
  const device = await (await post("/oauth2/device_authorization", { scope: "openid email" })).json();
  await page.goto(device.verification_uri_complete);
  await signIn();
  assert.equal(await page.inputValue("[name=user_code]"), device.user_code);
  await page.click("button");
  await page.click("[value=allow]");
  await page.waitForSelector("text=You can go back to your device");
  const tokens = await (await post("/oauth2/token", {
    grant_type: "urn:ietf:params:oauth:grant-type:device_code",
    device_code: device.device_code,
  })).json();
  assert.ok(tokens.access_token, JSON.stringify(tokens));
  const headers = { Authorization: `Bearer ${tokens.access_token}` };
  assert.equal((await (await fetch(`${site}/oauth2/userinfo`, { headers })).json()).email, "ada@example.test");

  /* A link from elsewhere cannot sign anyone out, and a form without our value is refused. */
  await page.goto(`${site}/oauth2/logout`);
  await page.waitForSelector("text=Do you want to sign out?");
  assert.equal((await fetch(`${site}/logout`, { method: "POST", body: "decision=allow" })).status, 403);
  assert.equal((await fetch(`${site}/oauth2/authorize`, { method: "POST", body: "client_id=nobody" })).status, 400);
  console.log("ok");
} finally {
  await browser.close();
}
