import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("pageerror", error => errors.push(error.message));
try {
  const response = await page.goto("http://127.0.0.1:4173/benchmarks/device-compatibility.html", { waitUntil: "networkidle" });
  assert.equal(response?.status(), 200);
  assert.equal(await page.title(), "GameWave Device Compatibility Lab");
  await page.getByRole("heading", { name: "Device Compatibility Lab" }).waitFor();
  for (const family of ["Apple iPhone", "Android phones", "Tablets", "Windows PCs", "Apple Mac", "Handheld gaming PCs", "Chromebooks", "Linux computers"]) await page.getByRole("heading", { name: family }).waitFor();
  await page.locator("#model").fill("QA Test Device");
  await page.locator("#os").fill("QA OS");
  await page.getByRole("button", { name: "Run capability check" }).click();
  assert.match(await page.locator("#status").innerText(), /Capability check complete/);
  for (const capability of ["WebGL 2", "WebGL 1", "WebGPU", "WebRTC", "Camera / microphone API", "Screen capture API", "Gamepad API", "Web Audio"]) await page.getByRole("cell", { name: capability, exact: true }).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.locator("#refresh").isVisible());
  assert.deepEqual(errors, []);
  process.stdout.write("PASS: device compatibility lab loads, checks capabilities, lists major device families and remains usable on mobile.\\n");
} finally { await browser.close(); }
