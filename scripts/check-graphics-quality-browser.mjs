import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--use-gl=swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("pageerror", error => errors.push(error.message));

try {
  const response = await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  assert.equal(response?.status(), 200);
  await page.getByRole("button", { name: "Game library" }).click();
  await page.locator('[data-game-id="migrated-nightshift"]').click();
  await page.getByRole("button", { name: /Launch game/ }).click();
  const game = page.locator("[data-graphics-quality]");
  await game.waitFor();
  await page.locator('canvas[aria-label="Interactive 3D night racing circuit"]').waitFor();

  const trigger = page.getByRole("button", { name: /Graphics quality settings/ });
  await trigger.click();
  for (const mode of ["Low", "Balanced", "High"]) {
    await page.getByRole("button", { name: new RegExp("^" + mode) }).click();
    assert.equal(await game.getAttribute("data-graphics-quality"), mode.toLowerCase(), mode + " must become the active rendering profile");
    assert.equal(await page.getByRole("button", { name: new RegExp("^" + mode) }).getAttribute("aria-pressed"), "true");
  }

  await page.getByRole("button", { name: /^Auto/ }).click();
  assert.ok(["low", "balanced", "high"].includes(await game.getAttribute("data-graphics-quality")));
  assert.equal(await page.getByRole("button", { name: /^Auto/ }).getAttribute("aria-pressed"), "true");
  await page.getByRole("button", { name: /Reset to automatic/ }).click();
  assert.equal(await page.getByRole("button", { name: /^Auto/ }).getAttribute("aria-pressed"), "true");

  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.locator('canvas[aria-label="Interactive 3D night racing circuit"]').isVisible());
  assert.ok(await trigger.isVisible());
  assert.deepEqual(errors, [], "Graphics quality interactions must not create browser runtime errors");
  process.stdout.write("PASS: Auto, Low, Balanced and High profiles control the Nightshift renderer and remain usable on mobile.\n");
} finally {
  await browser.close();
}
