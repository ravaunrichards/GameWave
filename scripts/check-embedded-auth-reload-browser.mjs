import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.GAMEWAVE_TEST_URL ?? "http://127.0.0.1:4173";
const parentOrigin = "https://tikora-frontend-v2-tgs5.onrender.com";
const gameWaveOrigin = "https://gamewave-web.onrender.com";
const userId = "00000000-0000-4000-8000-000000000001";
const harness = `<!doctype html><html><head><meta charset="utf-8"><title>TIKORA GameWave bridge test</title></head>
<body>
  <output id="ready">0</output><output id="acks">0</output><output id="ack-user"></output>
  <iframe id="gamewave" title="GameWave" referrerpolicy="strict-origin" src="${gameWaveOrigin}/?embedded=1"></iframe>
  <script>
    const frame = document.getElementById("gamewave");
    const profile = { userId: "${userId}", displayName: "CI Test Player", username: "ci-player", avatarUrl: null, coverUrl: null };
    const sendProfile = () => frame.contentWindow.postMessage({
      type: "TIKORA_PROFILE_SYNC_V1", version: 1, profileRevision: "ci-profile-revision", profile
    }, "${gameWaveOrigin}");
    window.addEventListener("message", event => {
      if (event.origin !== "${gameWaveOrigin}" || event.source !== frame.contentWindow) return;
      if (event.data?.type === "GAMEWAVE_READY_V1" && event.data.version === 1) {
        document.getElementById("ready").textContent = String(Number(document.getElementById("ready").textContent) + 1);
        sendProfile();
      }
      if (event.data?.type === "GAMEWAVE_PROFILE_SYNC_ACK_V1" && event.data.version === 1) {
        document.getElementById("acks").textContent = String(Number(document.getElementById("acks").textContent) + 1);
        document.getElementById("ack-user").textContent = event.data.userId || "";
      }
    });
  </script>
</body></html>`;

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  await context.route(parentOrigin + "/**", route => route.fulfill({ status: 200, contentType: "text/html", body: harness }));
  await context.route(gameWaveOrigin + "/**", async route => {
    const url = new URL(route.request().url());
    const response = await fetch(baseURL + url.pathname + url.search);
    await route.fulfill({
      status: response.status,
      contentType: response.headers.get("content-type") ?? "application/octet-stream",
      body: Buffer.from(await response.arrayBuffer())
    });
  });
  const page = await context.newPage();
  page.on("pageerror", error => { throw error; });
  await page.goto(parentOrigin + "/gamewave-bridge-harness", { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForFunction(() => Number(document.getElementById("acks")?.textContent ?? 0) >= 1, null, { timeout: 30000 });
  const frame = page.locator("#gamewave");
  await frame.evaluate(element => { element.src = element.src; });
  await page.waitForFunction(() => Number(document.getElementById("ready")?.textContent ?? 0) >= 2 && Number(document.getElementById("acks")?.textContent ?? 0) >= 2, null, { timeout: 30000 });
  const result = await page.evaluate(() => ({
    readyCount: Number(document.getElementById("ready").textContent),
    ackCount: Number(document.getElementById("acks").textContent),
    acknowledgedUserId: document.getElementById("ack-user").textContent
  }));
  assert.ok(result.readyCount >= 2, "GameWave must announce readiness on initial load and reload");
  assert.ok(result.ackCount >= 2, "TIKORA must successfully resync the profile after iframe reload");
  assert.equal(result.acknowledgedUserId, userId, "The reloaded iframe must acknowledge the current TIKORA user");
  console.log(JSON.stringify({ test: "embedded-profile-resync-after-iframe-reload", ...result, passed: true }));
  await context.close();
} finally {
  await browser.close();
}
