import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.GAMEWAVE_TEST_URL ?? "http://127.0.0.1:4173";
const browser = await chromium.launch({
  headless: true,
  args: [
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader"
  ]
});

async function launchNightshift(page) {
  await page.goto(baseURL, { waitUntil: "networkidle", timeout: 60000 });
  await page.getByRole("button", { name: "Explore games" }).click();
  const card = page.locator('[data-game-id="migrated-nightshift"]');
  await card.waitFor({ state: "visible" });
  await card.click();
  const launchStage = page.locator(".game-launch-stage");
  await launchStage.waitFor({ state: "visible", timeout: 10000 });
  assert.equal(await launchStage.locator(".game-launch-title b").textContent(), "Nightshift Racing");
  assert.equal(await page.locator(".game-card").count(), 0, "Nightshift must replace the catalogue instead of leaving other games on screen");
  assert.equal(await page.locator(".sidebar").evaluate(element => getComputedStyle(element).display), "none", "Nightshift gameplay must hide library navigation");
  await page.locator(".nightshift3d-stage canvas").waitFor({ state: "visible", timeout: 30000 });
}

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await launchNightshift(page);

  const canvas = page.locator(".nightshift3d-stage canvas");
  await page.getByRole("button", { name: "Garage" }).click();
  const electricBluePaint = page.getByRole("button", { name: "Paint Electric Blue" });
  await electricBluePaint.click();
  await page.waitForFunction(() => document.querySelector(".nightshift3d-stage canvas")?.getAttribute("data-car-paint") === "electric-blue");
  assert.equal(await canvas.getAttribute("data-car-paint"), "electric-blue", "Garage paint selection must update the 3D player vehicle");
  await page.getByLabel("Wheel finish").selectOption("brushed-silver");
  await page.getByLabel("Rear spoiler").selectOption("track");
  assert.equal(await canvas.getAttribute("data-wheel-finish"), "brushed-silver", "Wheel finish selection must be applied to the 3D player vehicle");
  assert.equal(await canvas.getAttribute("data-spoiler"), "track", "Spoiler selection must be applied to the 3D player vehicle");

  await page.reload({ waitUntil: "networkidle" });
  await launchNightshift(page);
  const restoredCanvas = page.locator(".nightshift3d-stage canvas");
  assert.equal(await restoredCanvas.getAttribute("data-car-paint"), "electric-blue", "Vehicle paint must persist after reload");
  assert.equal(await restoredCanvas.getAttribute("data-wheel-finish"), "brushed-silver", "Wheel finish must persist after reload");
  assert.equal(await restoredCanvas.getAttribute("data-spoiler"), "track", "Spoiler choice must persist after reload");

  await page.getByRole("button", { name: "Race", exact: true }).click();
  await page.getByLabel("Race event", { exact: true }).selectOption("sprint");
  await page.getByLabel("Track conditions", { exact: true }).selectOption("wet");
  await page.getByRole("button", { name: "Apply event & restart" }).click();
  assert.equal(await restoredCanvas.getAttribute("data-race-mode"), "sprint", "Race event selection must apply a one-lap sprint");
  assert.equal(await restoredCanvas.getAttribute("data-weather"), "wet", "Wet track conditions must be applied to the race");
  assert.match(await page.locator(".nightshift3d-stats").textContent(), /LAP\s*1\/1/, "Sprint HUD must show the correct one-lap target");

  await page.getByRole("button", { name: "Garage" }).click();
  await page.getByLabel("Engine tune").selectOption("2");
  await page.getByLabel("Tyre grip").selectOption("1");
  await page.getByLabel("Nitro capacity").selectOption("3");
  await page.getByRole("button", { name: "Apply upgrades & restart" }).click();
  assert.equal(await restoredCanvas.getAttribute("data-engine-level"), "2", "Engine tune must be applied to the next race");
  assert.equal(await restoredCanvas.getAttribute("data-grip-level"), "1", "Tyre grip upgrade must be applied to the next race");
  assert.equal(await restoredCanvas.getAttribute("data-nitro-level"), "3", "Nitro capacity upgrade must be applied to the next race");

  const renderer = await canvas.evaluate(element => {
    const gl = element.getContext("webgl");
    if (!gl) return { available: false, width: element.width, height: element.height };
    return {
      available: true,
      width: element.width,
      height: element.height,
      renderer: String(gl.getParameter(gl.RENDERER)),
      glError: gl.getError()
    };
  });
  assert.equal(renderer.available, true, "Nightshift must create a real WebGL rendering context");
  assert.ok(renderer.width > 0 && renderer.height > 0, "The WebGL canvas must have a non-zero drawing buffer");
  assert.equal(renderer.glError, 0, "The initial Nightshift WebGL frame must not report a GL error");

  await page.keyboard.down("ArrowUp");
  await page.waitForTimeout(1100);
  await page.keyboard.up("ArrowUp");
  const desktopSpeed = Number(await page.locator(".nightshift3d-speed strong").textContent());
  assert.ok(desktopSpeed > 0, "Keyboard throttle input must accelerate the 3D player vehicle");

  await page.keyboard.down("ArrowUp");
  await page.keyboard.down("Space");
  await page.waitForTimeout(550);
  await page.keyboard.up("Space");
  await page.keyboard.up("ArrowUp");
  const nitroPercent = Number(await restoredCanvas.getAttribute("data-nitro-percent"));
  assert.ok(nitroPercent < 100, "Nitro must consume a visible finite boost reserve while accelerating");

  await page.locator(".nightshift3d-actions button", { hasText: "Pause" }).click();
  await page.getByText("PAUSED", { exact: true }).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Resume race" }).click();
  await page.getByText("PAUSED", { exact: true }).waitFor({ state: "hidden" });

  await page.getByRole("button", { name: "Classic 2D" }).click();
  const classicFrame = page.locator(".nightshift-classic-shell iframe");
  await classicFrame.waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Switch to 3D edition" }).click();
  await canvas.waitFor({ state: "visible" });

  assert.deepEqual(pageErrors, [], "The desktop gameplay session must not produce uncaught page errors");
  console.log(JSON.stringify({ test: "desktop-webgl-gameplay", passed: true, renderer: renderer.renderer, desktopSpeedKph: desktopSpeed }));

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });
  const mobileErrors = [];
  mobile.on("pageerror", error => mobileErrors.push(error.message));
  await launchNightshift(mobile);
  const mobileCanvas = mobile.locator(".nightshift3d-stage canvas");
  const mobileSize = await mobileCanvas.evaluate(element => ({ width: element.width, height: element.height }));
  assert.ok(mobileSize.width > 0 && mobileSize.height > 0, "The mobile WebGL canvas must be sized for the device viewport");

  const throttle = mobile.getByRole("button", { name: "Accelerate" });
  await throttle.dispatchEvent("pointerdown", { pointerId: 7, pointerType: "touch", isPrimary: true, button: 0, buttons: 1 });
  await mobile.waitForTimeout(900);
  await throttle.dispatchEvent("pointerup", { pointerId: 7, pointerType: "touch", isPrimary: true, button: 0, buttons: 0 });
  const mobileSpeed = Number(await mobile.locator(".nightshift3d-speed strong").textContent());
  assert.ok(mobileSpeed > 0, "Mobile touch throttle must accelerate the 3D player vehicle");
  assert.deepEqual(mobileErrors, [], "The mobile gameplay session must not produce uncaught page errors");
  console.log(JSON.stringify({ test: "mobile-touch-gameplay", passed: true, canvas: mobileSize, mobileSpeedKph: mobileSpeed }));
} finally {
  await browser.close();
}
