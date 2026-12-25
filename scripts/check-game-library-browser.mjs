import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.GAMEWAVE_TEST_URL ?? "http://127.0.0.1:4173";
const legacyGames = [
  ["memory", "Memory Match"],
  ["mines", "Mines"],
  ["merge", "Number Merge"],
  ["snake", "Snake"],
  ["simon", "Simon Says"],
  ["math", "Math Challenge"],
  ["scramble", "Word Scramble"],
  ["capitals", "Capital Cities"],
  ["typing", "Typing Test"],
  ["runner", "Lane Runner"],
  ["catch", "Star Catch"],
  ["pursuit", "Street Pursuit"],
  ["nightshift", "Nightshift Racing"],
  ["moto", "Velocity Moto"],
  ["garden", "Garden Guardians"],
  ["forge", "Battle Forge"],
  ["strikers", "World Strikers"],
  ["skybound", "Skybound Adventure"],
  ["void", "Void Frontier"],
  ["chess", "Grandmaster Canvas"],
  ["cards", "Card Arena"]
];

const browser = await chromium.launch({
  headless: true,
  args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
});

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  const failures = [];
  page.on("pageerror", error => failures.push(error.message));

  for (const [id, expectedName] of legacyGames) {
    const startErrors = failures.length;
    await page.goto(baseURL + "/legacy/play.html?game=" + encodeURIComponent(id), { waitUntil: "load", timeout: 45000 });
    const card = page.locator("#gcPanel .gc-card");
    await card.waitFor({ state: "visible", timeout: 20000 });
    await page.waitForTimeout(350);

    const result = await page.locator("#gcPanel").evaluate(panel => {
      const cardElement = panel.querySelector(".gc-card");
      const title = cardElement?.querySelector(".gc-bar h3")?.textContent?.trim() ?? "";
      const text = cardElement?.textContent?.trim() ?? "";
      const canvas = cardElement?.querySelector("canvas");
      const interactive = cardElement?.querySelector("button,input,select,[onclick]");
      const gameOver = cardElement?.querySelector(".gcx-overlay,.game-over");
      return {
        title,
        textLength: text.length,
        canvas: Boolean(canvas),
        canvasWidth: canvas?.width ?? 0,
        canvasHeight: canvas?.height ?? 0,
        interactive: Boolean(interactive),
        hasVisiblePlayerSurface: Boolean(canvas || panel.querySelector("#gcxDom") || cardElement?.querySelector("#gcBoard"))
      };
    });

    assert.ok(result.title.length > 0, id + " must render a real game title");
    assert.ok(result.textLength > 15, id + " must render a game interface");
    assert.ok(result.hasVisiblePlayerSurface, id + " must expose a real game/player surface");
    assert.ok(result.interactive || result.canvas, id + " must expose at least one gameplay input or canvas");
    assert.ok(failures.length === startErrors, id + " produced an uncaught browser error: " + failures.slice(startErrors).join("; "));

    if (id === "chess") {
      const board = page.locator("#chBoard");
      try {
        await board.waitFor({ state: "visible", timeout: 8000 });
      } catch (error) {
        const chessDom = await page.evaluate(() => {
          const board = document.querySelector("#chBoard");
          const root = document.querySelector("#gcxDom");
          const rect = board?.getBoundingClientRect();
          return {
            boardCount: document.querySelectorAll("#chBoard").length,
            boardHtml: board?.outerHTML.slice(0, 550) ?? null,
            boardDisplay: board ? getComputedStyle(board).display : null,
            boardVisibility: board ? getComputedStyle(board).visibility : null,
            boardRect: rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null,
            rootHtml: root?.innerHTML.slice(0, 900) ?? null
          };
        });
        console.log(JSON.stringify({ id, chessStartupPanel: await page.locator("#gcPanel").innerText().catch(() => "<panel unavailable>"), chessDom }));
        throw error;
      }
      await page.locator("#chMode").click();
      assert.match(await page.locator("#chMode").textContent(), /2 Players/);

      await page.locator('#chBoard [data-i="52"]').click();
      await page.locator('#chBoard [data-i="36"]').click();
      await page.waitForFunction(() => document.querySelector("#chBoard")?.getAttribute("data-turn") === "b");
      assert.equal(await page.locator('#chBoard [data-i="36"]').textContent(), "♙", "e2-e4 must move the white pawn to e4");
      assert.equal(await board.getAttribute("data-halfmove"), "0", "a pawn move must reset the halfmove clock");
      assert.equal(await board.getAttribute("data-position-count"), "1", "the opening position must not be counted as a duplicate");

      await page.locator('#chBoard [data-i="12"]').click();
      await page.locator('#chBoard [data-i="28"]').click();
      await page.waitForFunction(() => document.querySelector("#chBoard")?.getAttribute("data-turn") === "w");
      const moveCountBeforeIllegal = await board.getAttribute("data-move-count");
      await page.locator('#chBoard [data-i="63"]').click();
      await page.locator('#chBoard [data-i="47"]').click();
      assert.equal(await page.locator("#chBoard").getAttribute("data-move-count"), moveCountBeforeIllegal, "blocked rook move must not be committed");
      assert.equal(await page.locator('#chBoard [data-i="63"]').textContent(), "♖", "rook must remain on its original square");

      await page.locator("#chUndo").click();
      assert.equal(await page.locator("#chBoard").getAttribute("data-move-count"), "1", "two-player Undo should revert the last local move");
      assert.equal(await page.locator("#chBoard").getAttribute("data-turn"), "b");
      await page.locator("#chNew").click();
      assert.equal(await page.locator("#chBoard").getAttribute("data-move-count"), "0");
      assert.equal(await page.locator("#chBoard").getAttribute("data-position-count"), "1");
      assert.equal(await page.locator("#chBoard").getAttribute("data-halfmove"), "0");

      await page.evaluate(() => {
        const moves = [[62,45],[6,21],[45,62],[21,6],[62,45],[6,21],[45,62],[21,6]];
        for (const [from,to] of moves) {
          document.querySelector('#chBoard [data-i="' + from + '"]').click();
          document.querySelector('#chBoard [data-i="' + to + '"]').click();
        }
      });
      await page.waitForFunction(() => document.querySelector("#chMsg")?.textContent?.includes("threefold repetition"));
      assert.equal(await page.locator("#chBoard").getAttribute("data-position-count"), "3", "returning to the initial position three times must trigger threefold repetition");

      await page.locator("#chNew").click();
      await page.locator("#chMode").click();
      await page.evaluate(() => {
        document.querySelector('#chBoard [data-i="52"]').click();
        document.querySelector('#chBoard [data-i="36"]').click();
        document.querySelector("#chNew").click();
      });
      await page.waitForTimeout(280);
      assert.equal(await page.locator("#chBoard").getAttribute("data-turn"), "w", "stale AI response must not change side-to-move after New Game");
      assert.equal(await page.locator("#chBoard").getAttribute("data-move-count"), "0", "stale AI response must not add moves to a new board");
      assert.equal(await page.locator("#chBoard").getAttribute("data-position-count"), "1", "new game must retain a single initial position");
      console.log(JSON.stringify({ id, launched: true, legalOpening: true, illegalMoveRejected: true, undoNew: true, threefoldDraw: true, staleAiCancelled: true }));
    } else if (id === "void") {
      const field = page.locator("#gcxCanvas");
      await field.waitFor({ state: "visible" });
      const beforeX = Number(await field.getAttribute("data-player-x"));
      await page.keyboard.down("ArrowRight");
      await page.waitForTimeout(350);
      await page.keyboard.up("ArrowRight");
      const afterX = Number(await field.getAttribute("data-player-x"));
      assert.ok(afterX > beforeX + 30, "Void Frontier movement input must move the ship");
      await page.waitForFunction(() => Number(document.querySelector("#gcxCanvas")?.getAttribute("data-shots-fired") || 0) > 0, null, { timeout: 8000 });
      const shotsFired = Number(await field.getAttribute("data-shots-fired"));
      assert.ok(shotsFired > 0, "Void Frontier auto-targeting cannon must fire at a hostile");
      assert.ok(Number(await field.getAttribute("data-hp")) > 0, "Void Frontier player hull must remain initialized");
      console.log(JSON.stringify({ id, launched: true, canvas: result.canvas, movement: afterX - beforeX, shotsFired }));
    } else if (id === "skybound") {
      const field = page.locator("#gcxCanvas");
      await field.waitFor({ state: "visible" });
      const beforeRun = Number(await field.getAttribute("data-player-x"));
      await page.keyboard.down("ArrowRight");
      await page.waitForTimeout(350);
      await page.keyboard.up("ArrowRight");
      const afterRun = Number(await field.getAttribute("data-player-x"));
      assert.ok(afterRun > beforeRun + 20, "Skybound Adventure right input must move the player");

      const beforeJumpY = Number(await field.getAttribute("data-player-y"));
      await page.keyboard.down("Space");
      await page.waitForTimeout(130);
      await page.keyboard.up("Space");
      const jumpCount = Number(await field.getAttribute("data-jump-count"));
      const afterJumpY = Number(await field.getAttribute("data-player-y"));
      assert.ok(jumpCount > 0, "Skybound Adventure jump input must trigger a jump");
      assert.ok(afterJumpY < beforeJumpY, "Skybound Adventure jump input must move the player upward");
      await page.locator("#gcxPause").click();
      await page.getByText(/Paused/).waitFor({ state: "visible" });
      assert.match(await page.locator("#gcxPause").textContent(), /Resume/);
      await page.locator("#gcxPause").click();
      console.log(JSON.stringify({ id, launched: true, canvas: result.canvas, runningInput: afterRun - beforeRun, jumpCount, jumpDelta: beforeJumpY - afterJumpY, pauseResume: true }));
    } else if (id === "strikers") {
      const shoot = page.locator('#gcxStage button[data-act="shoot"]');
      const pass = page.locator('#gcxStage button[data-act="pass"]');
      const field = page.locator("#gcxCanvas");
      await shoot.waitFor({ state: "visible" });
      await pass.waitFor({ state: "visible" });
      await page.locator("#gcxPause").click();
      await page.getByText("Paused", { exact: false }).waitFor({ state: "visible" });
      await page.locator("#gcxPause").click();

      await shoot.dispatchEvent("pointerdown", { pointerId: 14, pointerType: "touch", isPrimary: true, button: 0, buttons: 1 });
      await shoot.dispatchEvent("pointerup", { pointerId: 14, pointerType: "touch", isPrimary: true, button: 0, buttons: 0 });
      await page.waitForFunction(() => Number(document.querySelector("#gcxCanvas")?.getAttribute("data-shots") || 0) > 0);
      const shots = Number(await field.getAttribute("data-shots"));
      assert.ok(shots > 0, "World Strikers Shoot action must execute when a player is in possession");

      await page.reload({ waitUntil: "load" });
      await page.locator("#gcxStage button[data-act='pass']").waitFor({ state: "visible" });
      const passButton = page.locator("#gcxStage button[data-act='pass']");
      await passButton.dispatchEvent("pointerdown", { pointerId: 15, pointerType: "touch", isPrimary: true, button: 0, buttons: 1 });
      await passButton.dispatchEvent("pointerup", { pointerId: 15, pointerType: "touch", isPrimary: true, button: 0, buttons: 0 });
      await page.waitForFunction(() => Number(document.querySelector("#gcxCanvas")?.getAttribute("data-passes") || 0) > 0);
      const passes = Number(await page.locator("#gcxCanvas").getAttribute("data-passes"));
      assert.ok(passes > 0, "World Strikers Pass action must execute when a player is in possession");
      console.log(JSON.stringify({ id, launched: true, canvas: result.canvas, pauseResume: true, shootExecuted: shots, passExecuted: passes }));
    } else {
      console.log(JSON.stringify({ id, expectedName, launched: true, title: result.title, canvas: result.canvas, interactive: result.interactive }));
    }
  }

  const app = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const appErrors = [];
  app.on("pageerror", error => appErrors.push(error.message));
  await app.goto(baseURL, { waitUntil: "networkidle", timeout: 60000 });
  await app.getByRole("button", { name: "Explore games" }).click();

  for (const id of ["neon-drift", "orbit-breaker"]) {
    await app.locator('[data-game-id="' + id + '"]').click();
    await app.getByRole("button", { name: /Launch game/i }).click();
    const canvas = app.locator(".game-launch-stage canvas.neon-canvas");
    await canvas.waitFor({ state: "visible", timeout: 20000 });
    const size = await canvas.evaluate(element => ({ width: element.width, height: element.height }));
    assert.ok(size.width > 0 && size.height > 0, id + " must initialize a drawable Canvas 2D surface");

    if (id === "skybound") {
      const field = page.locator("#gcxCanvas");
      await field.waitFor({ state: "visible" });
      const beforeRun = Number(await field.getAttribute("data-player-x"));
      await page.keyboard.down("ArrowRight");
      await page.waitForTimeout(350);
      await page.keyboard.up("ArrowRight");
      const afterRun = Number(await field.getAttribute("data-player-x"));
      assert.ok(afterRun > beforeRun + 20, "Skybound Adventure right input must move the player");

      const beforeJumpY = Number(await field.getAttribute("data-player-y"));
      await page.keyboard.down("Space");
      await page.waitForTimeout(130);
      await page.keyboard.up("Space");
      const jumpCount = Number(await field.getAttribute("data-jump-count"));
      const afterJumpY = Number(await field.getAttribute("data-player-y"));
      assert.ok(jumpCount > 0, "Skybound Adventure jump input must trigger a jump");
      assert.ok(afterJumpY < beforeJumpY, "Skybound Adventure jump input must move the player upward");
      await page.locator("#gcxPause").click();
      await page.getByText(/Paused/).waitFor({ state: "visible" });
      assert.match(await page.locator("#gcxPause").textContent(), /Resume/);
      await page.locator("#gcxPause").click();
      console.log(JSON.stringify({ id, launched: true, canvas: result.canvas, runningInput: afterRun - beforeRun, jumpCount, jumpDelta: beforeJumpY - afterJumpY, pauseResume: true }));
    } else if (id === "strikers") {
      const shoot = page.locator('#gcxStage button[data-act="shoot"]');
      const pass = page.locator('#gcxStage button[data-act="pass"]');
      const field = page.locator("#gcxCanvas");
      await shoot.waitFor({ state: "visible" });
      await pass.waitFor({ state: "visible" });
      await page.locator("#gcxPause").click();
      await page.getByText(/Paused/).waitFor({ state: "visible" });
      assert.match(await page.locator("#gcxPause").textContent(), /Resume/);
      await page.locator("#gcxPause").click();
      assert.match(await page.locator("#gcxPause").textContent(), /Pause/);

      await shoot.dispatchEvent("pointerdown", { pointerId: 14, pointerType: "touch", isPrimary: true, button: 0, buttons: 1 });
      await shoot.dispatchEvent("pointerup", { pointerId: 14, pointerType: "touch", isPrimary: true, button: 0, buttons: 0 });
      await page.waitForFunction(() => Number(document.querySelector("#gcxCanvas")?.getAttribute("data-shots") || 0) > 0);
      const shots = Number(await field.getAttribute("data-shots"));
      assert.ok(shots > 0, "World Strikers Shoot action must update actual game state");

      await page.reload({ waitUntil: "load" });
      const passAfterReload = page.locator('#gcxStage button[data-act="pass"]');
      await passAfterReload.waitFor({ state: "visible" });
      await passAfterReload.dispatchEvent("pointerdown", { pointerId: 15, pointerType: "touch", isPrimary: true, button: 0, buttons: 1 });
      await passAfterReload.dispatchEvent("pointerup", { pointerId: 15, pointerType: "touch", isPrimary: true, button: 0, buttons: 0 });
      await page.waitForFunction(() => Number(document.querySelector("#gcxCanvas")?.getAttribute("data-passes") || 0) > 0);
      const passes = Number(await page.locator("#gcxCanvas").getAttribute("data-passes"));
      assert.ok(passes > 0, "World Strikers Pass action must update actual game state");
      console.log(JSON.stringify({ id, launched: true, canvas: result.canvas, pauseResume: true, shootExecuted: shots, passExecuted: passes }));
    } else if (id === "neon-drift") {
      const neon = app.locator(".neon-drift-premium");
      await neon.waitFor({ state: "visible" });
      const before = Number(await neon.getAttribute("data-player-x"));
      await neon.locator(".neon-drift-canvas").click({ position: { x: 400, y: 370 } });
      await app.keyboard.down("ArrowRight");
      await app.waitForTimeout(450);
      await app.keyboard.up("ArrowRight");
      const after = Number(await neon.getAttribute("data-player-x"));
      assert.ok(after > before, "Neon Drift keyboard input must move the ship to the right");
      await app.keyboard.press("p");
      await app.locator('.neon-drift-premium[data-neon-paused="true"]').waitFor({ state: "visible" });
      await app.getByText("PAUSED", { exact: true }).waitFor({ state: "visible" });
      await app.keyboard.press("p");
      await app.locator('.neon-drift-premium[data-neon-paused="false"]').waitFor({ state: "visible" });
      const touchLeft = neon.getByRole("button", { name: "Move left" });
      const beforeTouch = Number(await neon.getAttribute("data-player-x"));
      await touchLeft.dispatchEvent("pointerdown", { pointerId: 8, pointerType: "touch", isPrimary: true, button: 0, buttons: 1 });
      await app.waitForTimeout(350);
      await touchLeft.dispatchEvent("pointerup", { pointerId: 8, pointerType: "touch", isPrimary: true, button: 0, buttons: 0 });
      const afterTouch = Number(await neon.getAttribute("data-player-x"));
      assert.ok(afterTouch < beforeTouch, "Neon Drift touch input must move the ship to the left");
      await neon.getByLabel("Neon Drift difficulty").selectOption("expert");
      assert.equal(await neon.getByLabel("Neon Drift difficulty").inputValue(), "expert");
      console.log(JSON.stringify({ id, launched: true, canvas: size, keyboardMoved: true, pauseResume: true, touchMoved: true, difficultySetting: "expert" }));
    } else if (id === "orbit-breaker") {
      const orbit = app.locator(".orbit-breaker-premium");
      await orbit.waitFor({ state: "visible" });
      const before = Number(await orbit.getAttribute("data-paddle-x"));
      const configuredControls = await orbit.locator(".orbit-control-status").textContent();
      await orbit.locator(".orbit-canvas").click({ position: { x: 400, y: 390 } });
      await app.keyboard.down("ArrowRight");
      await app.waitForTimeout(650);
      await app.keyboard.up("ArrowRight");
      const after = Number(await orbit.getAttribute("data-paddle-x"));
      console.log(JSON.stringify({ test: "orbit-breaker-keyboard-controls", before, after, configuredControls }));
      assert.ok(after > before, "Orbit Breaker keyboard input must move the paddle to the right");
      await app.keyboard.press("p");
      await app.locator('.orbit-breaker-premium[data-orbit-paused="true"]').waitFor({ state: "visible" });
      await app.getByText("PAUSED", { exact: true }).waitFor({ state: "visible" });
      await app.keyboard.press("p");
      await app.locator('.orbit-breaker-premium[data-orbit-paused="false"]').waitFor({ state: "visible" });
      const touchLeft = orbit.getByRole("button", { name: "Move left" });
      const beforeTouch = Number(await orbit.getAttribute("data-paddle-x"));
      await touchLeft.dispatchEvent("pointerdown", { pointerId: 9, pointerType: "touch", isPrimary: true, button: 0, buttons: 1 });
      await app.waitForTimeout(350);
      await touchLeft.dispatchEvent("pointerup", { pointerId: 9, pointerType: "touch", isPrimary: true, button: 0, buttons: 0 });
      const afterTouch = Number(await orbit.getAttribute("data-paddle-x"));
      assert.ok(afterTouch < beforeTouch, "Orbit Breaker mobile touch input must move the paddle to the left");
      console.log(JSON.stringify({ id, launched: true, canvas: size, keyboardPaddleMoved: true, pauseResume: true, touchPaddleMoved: true }));
    } else {
      console.log(JSON.stringify({ id, launched: true, canvas: size }));
    }
    await app.locator(".game-launch-stage").getByRole("button", { name: /Exit/i }).click();
  }

  assert.deepEqual(appErrors, [], "The first-party 2D game launch flow must not produce uncaught errors");
  console.log(JSON.stringify({ test: "full-existing-library-launch-smoke", passed: true, legacyGames: legacyGames.length, firstPartyGames: 2 }));
} finally {
  await browser.close();
}
