import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(error.message));

try {
  const response = await page.goto("http://127.0.0.1:4173/benchmarks/3d-engine.html", { waitUntil: "networkidle" });
  assert.equal(response?.status(), 200, "3D benchmark page must return HTTP 200");
  assert.equal(await page.title(), "GameWave 3D Engine Lab");
  await page.locator("canvas#view").waitFor();
  await page.getByRole("button", { name: "Run Three.js" }).waitFor();
  await page.getByRole("button", { name: "Run Babylon.js" }).waitFor();
  await page.getByRole("combobox", { name: "Benchmark quality" }).selectOption("high");
  assert.equal(await page.locator("#quality").inputValue(), "high");
  assert.equal(await page.locator("#stop").isDisabled(), true, "Stop must remain disabled before a benchmark starts");
  assert.match(await page.locator("#status").innerText(), /Choose an engine to begin/);\n  assert.equal(await page.locator("#memoryEstimate").innerText(), "200.0 MiB", "PBR canvas memory estimate must be visible");
  assert.deepEqual(pageErrors, [], "Benchmark page must not produce JavaScript module or runtime errors");

  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.locator("canvas#view").isVisible(), "Benchmark canvas must remain visible on a mobile viewport");
  assert.deepEqual(pageErrors, [], "Responsive layout must not introduce browser errors");
  process.stdout.write("PASS: 3D engine benchmark page loads, its module initializes, controls are interactive, and mobile layout remains visible.\n");
} finally {
  await browser.close();
}
