import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("pageerror", error => errors.push(error.message));

async function launchGame(gameId) {
  await page.getByRole("button", { name: "Exit game" }).click().catch(() => undefined);
  await page.locator(`[data-game-id="${gameId}"]`).click();
  await page.getByRole("button", { name: /Launch game/ }).click();
  await page.locator("[data-game-launch]").waitFor();
}

try {
  const response = await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  assert.equal(response?.status(), 200);
  await page.getByRole("button", { name: "Game library" }).click();
  await page.locator('[data-game-id="migrated-nightshift"]').click();
  await page.getByRole("button", { name: /Launch game/ }).click();
  const nightshift = page.locator('[data-graphics-quality]').first();
  await nightshift.waitFor();
  await page.locator('canvas[aria-label="Interactive 3D night racing circuit"]').waitFor();

  const trigger = page.getByRole("button", { name: /Graphics quality settings/ });
  await trigger.click();
  for (const mode of ["Low", "Balanced", "High"]) {
    await page.getByRole("button", { name: new RegExp("^" + mode) }).click();
    assert.equal(await nightshift.getAttribute("data-graphics-quality"), mode.toLowerCase(), mode + " must become the active Nightshift rendering profile");
    assert.equal(await page.getByRole("button", { name: new RegExp("^" + mode) }).getAttribute("aria-pressed"), "true");
  }
  await page.getByRole("button", { name: /^Auto/ }).click();
  assert.ok(["low", "balanced", "high"].includes(await nightshift.getAttribute("data-graphics-quality")));
  assert.equal(await page.getByRole("button", { name: /^Auto/ }).getAttribute("aria-pressed"), "true");
  await page.getByRole("button", { name: /Reset to automatic/ }).click();
  assert.equal(await page.getByRole("button", { name: /^Auto/ }).getAttribute("aria-pressed"), "true");

  await page.getByRole("button", { name: "Exit game" }).click();
  await page.locator('[data-game-id="neon-drift"]').click();
  await page.getByRole("button", { name: /Launch game/ }).click();
  const neon = page.locator(".neon-drift-premium[data-graphics-quality]");
  await neon.waitFor();
  await trigger.click();
  await page.getByRole("button", { name: /^Low/ }).click();
  assert.equal(await neon.getAttribute("data-graphics-quality"), "low", "Low must be applied to Neon Drift rendering");
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.locator(".neon-drift-canvas").isVisible(), "Neon Drift canvas remains visible on mobile");
  assert.ok(await trigger.isVisible(), "Graphics quality control remains reachable on mobile");
  await page.setViewportSize({ width: 1280, height: 900 });

  await page.getByRole("button", { name: "Exit game" }).click();
  await page.locator('[data-game-id="orbit-breaker"]').click();
  await page.getByRole("button", { name: /Launch game/ }).click();
  const orbit = page.locator(".orbit-breaker-premium[data-graphics-quality]");
  await orbit.waitFor();
  await trigger.click();
  await page.getByRole("button", { name: /^Balanced/ }).click();
  assert.equal(await orbit.getAttribute("data-graphics-quality"), "balanced", "Balanced must be applied to Orbit Breaker rendering");

  await page.getByRole("button", { name: "Exit game" }).click();
  await page.locator('[data-game-id="migrated-memory"]').click();
  await page.getByRole("button", { name: /Launch game/ }).click();
  await page.locator("[data-game-launch]").waitFor();
  assert.equal(await page.getByRole("button", { name: /Graphics quality settings/ }).count(), 0, "Legacy iframe games must not show graphics controls they cannot apply");

  assert.deepEqual(errors, [], "Graphics quality interactions must not create browser runtime errors");
  process.stdout.write("PASS: Auto, Low, Balanced and High profiles adapt Nightshift, Neon Drift and Orbit Breaker; mobile controls remain reachable and legacy iframe games do not show unsupported controls.\n");
} finally {
  await browser.close();
}
