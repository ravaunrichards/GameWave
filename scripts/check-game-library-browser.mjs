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
  const consoleErrors = [];
  page.on("pageerror", error => failures.push(error.message));
  page.on("console", message => { if (message.type() === "error") consoleErrors.push(message.text()); });

  for (const [id, expectedName] of legacyGames) {
    const startErrors = failures.length;
    console.log("Launching viewport regression game:", id);
    await page.goto(baseURL + "/legacy/play.html?game=" + encodeURIComponent(id), { waitUntil: "load", timeout: 45000 });
    const card = page.locator("#gcPanel .gc-card");
    try {
      await card.waitFor({ state: "visible", timeout: 20000 });
    } catch (error) {
      const diagnostic = await page.evaluate(() => ({
        url: location.href,
        panelText: document.querySelector("#gcPanel")?.textContent?.slice(0, 500) ?? "",
        panelHtml: document.querySelector("#gcPanel")?.innerHTML?.slice(0, 1200) ?? "",
        scripts: Array.from(document.scripts).map(script => script.src).filter(Boolean)
      }));
      diagnostic.pageErrors = failures;
      diagnostic.consoleErrors = consoleErrors;
      throw new Error(id + " did not render its player card: " + JSON.stringify(diagnostic) + "; " + error.message);
    }
    const fitProbe = await page.evaluate(() => {
      const card = document.querySelector("#gcPanel .gc-card");
      const hookType = typeof window.GameWaveFitActiveGame;
      try { if (hookType === "function") window.GameWaveFitActiveGame(); }
      catch (error) { return { hookType, error: error.stack || error.message, card: Boolean(card) }; }
      return { hookType, card: Boolean(card), scale: card?.dataset.gamewaveFitScale || null,
        zoom: card?.style.zoom || null, width: card?.style.width || null };
    });
    console.log("GameWave fit hook probe:", id, JSON.stringify(fitProbe));
    assert.equal(fitProbe.hookType, "function", id + " must load the viewport fitter before launch");
    await page.waitForFunction(() => Boolean(document.querySelector("#gcPanel .gc-card")?.dataset.gamewaveFitScale), null, { timeout: 5000 });
    await page.waitForTimeout(120);

    const viewportFit = await page.locator("#gcPanel .gc-card").evaluate(element => {
      const rect = element.getBoundingClientRect();
      return {
        width: window.innerWidth, height: window.innerHeight,
        left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom,
        documentWidth: document.documentElement.scrollWidth, documentHeight: document.documentElement.scrollHeight,
        scale: Number(element.dataset.gamewaveFitScale)
      };
    });
    assert.ok(viewportFit.left >= -2 && viewportFit.top >= -2 && viewportFit.right <= viewportFit.width + 2 && viewportFit.bottom <= viewportFit.height + 2,
      id + " gameplay card must fit the entire active viewport: " + JSON.stringify(viewportFit));
    assert.ok(viewportFit.documentWidth <= viewportFit.width + 2 && viewportFit.documentHeight <= viewportFit.height + 2,
      id + " must not require iframe page scrolling: " + JSON.stringify(viewportFit));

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
      const chessRoot = page.locator("#gcxDom");
      await chessRoot.waitFor({ state: "visible", timeout: 15000 });
      const status = chessRoot.locator("#chMsg");
      const cell = (square) => page.locator('#gcxDom [data-i="' + square + '"]');
      await status.waitFor({ state: "visible", timeout: 15000 });

      // Each move waits for the source square to become visibly selected and
      // then for the board's authoritative turn marker to change. This avoids
      // racing the DOM re-render between the two real user clicks.
      const selectSquare = async (square) => {
        await cell(square).evaluate(element => element.click());
        try {
          await page.waitForFunction((index) => {
            const selected = document.querySelector('#gcxDom #chBoard [data-i="' + index + '"]');
            return (selected?.getAttribute("style") ?? "").toLowerCase().includes("#f6e05e");
          }, square, { timeout: 5000 });
        } catch (error) {
          const diagnostic = await page.evaluate((index) => Array.from(document.querySelectorAll("#gcxDom")).map((root, rootIndex) => {
            const selected = root.querySelector('#chBoard [data-i="' + index + '"]');
            const board = root.querySelector("#chBoard");
            const status = root.querySelector("#chMsg");
            return {
              rootIndex,
              rootVisible: Boolean(root.getClientRects().length),
              mode: root.querySelector("#chMode")?.textContent ?? null,
              boardExists: Boolean(board),
              boardTurn: board?.getAttribute("data-turn") ?? null,
              statusText: status?.textContent ?? null,
              statusTurn: status?.getAttribute("data-turn") ?? null,
              squareText: selected?.textContent ?? null,
              squareStyle: selected?.getAttribute("style") ?? null,
              squareCount: root.querySelectorAll("#chBoard [data-i]").length
            };
          }), square);
          console.log("CHESS_SELECTION_DIAGNOSTIC " + JSON.stringify(diagnostic));
          throw error;
        }
      };
      const move = async (from, to, expectedTurn) => {
        await selectSquare(from);
        await cell(to).evaluate(element => element.click());
        await page.waitForFunction((turn) => {
          return document.querySelector("#gcxDom #chBoard")?.getAttribute("data-turn") === turn;
        }, expectedTurn, { timeout: 8000 });
      };

      await chessRoot.locator("#chMode").click();
      assert.match(await chessRoot.locator("#chMode").textContent(), /2 Players/);
      await cell(52).waitFor({ state: "visible", timeout: 5000 });

      await move(52, 36, "b");
      assert.equal(await cell(36).textContent(), "♙", "e2-e4 must move the white pawn to e4");
      assert.equal(await status.getAttribute("data-halfmove"), "0", "a pawn move must reset the halfmove clock");
      assert.equal(await status.getAttribute("data-position-count"), "1", "the opening position must not be counted as a duplicate");

      await move(12, 28, "w");
      const moveCountBeforeIllegal = await status.getAttribute("data-move-count");
      await selectSquare(63);
      await cell(47).evaluate(element => element.click());
      assert.equal(await status.getAttribute("data-move-count"), moveCountBeforeIllegal, "blocked rook move must not be committed");
      assert.equal(await cell(63).textContent(), "♖", "rook must remain on its original square");

      await chessRoot.locator("#chUndo").click();
      assert.equal(await status.getAttribute("data-move-count"), "1", "two-player Undo should revert the last local move");
      assert.equal(await status.getAttribute("data-turn"), "b");
      await chessRoot.locator("#chNew").click();
      assert.equal(await status.getAttribute("data-move-count"), "0");
      assert.equal(await status.getAttribute("data-position-count"), "1");
      assert.equal(await status.getAttribute("data-halfmove"), "0");

      const repetitionMoves = [[62,45],[6,21],[45,62],[21,6],[62,45],[6,21],[45,62],[21,6]];
      let nextTurn = "b";
      for (const [from, to] of repetitionMoves) {
        await move(from, to, nextTurn);
        nextTurn = nextTurn === "b" ? "w" : "b";
      }
      await page.waitForFunction(() => document.querySelector("#gcxDom #chMsg")?.textContent?.toLowerCase().includes("threefold repetition"), null, { timeout: 8000 });
      assert.equal(await status.getAttribute("data-position-count"), "3", "returning to the initial position three times must trigger threefold repetition");

      await chessRoot.locator("#chNew").click();
      await chessRoot.locator("#chMode").click();
      await selectSquare(52);
      await cell(36).evaluate(element => element.click());
      await chessRoot.locator("#chNew").click();
      await page.waitForTimeout(280);
      assert.equal(await status.getAttribute("data-turn"), "w", "stale AI response must not change side-to-move after New Game");
      assert.equal(await status.getAttribute("data-move-count"), "0", "stale AI response must not add moves to a new board");
      assert.equal(await status.getAttribute("data-position-count"), "1", "new game must retain a single initial position");
      console.log(JSON.stringify({ id, launched: true, legalOpening: true, illegalMoveRejected: true, undoNew: true, threefoldDraw: true, staleAiCancelled: true }));
    } else if (id === "void") {
      const field = page.locator("#gcxCanvas");
      await field.waitFor({ state: "visible" });
      await page.waitForFunction(() => document.querySelector("#gcxCanvas")?.hasAttribute("data-player-x"), null, { timeout: 5000 });
      const beforeX = Number(await field.getAttribute("data-player-x"));
      await page.bringToFront();
      await field.evaluate(canvas => { canvas.tabIndex = 0; canvas.focus({ preventScroll: true }); });
      await field.click({ force: true });
      await field.focus();
      assert.equal(await field.evaluate(canvas => document.activeElement === canvas), true, "Void Frontier gameplay canvas must retain keyboard focus");
      await page.keyboard.down("ArrowRight");
      try {
        await page.waitForFunction(
          before => Number(document.querySelector("#gcxCanvas")?.getAttribute("data-player-x")) > before + 30,
          beforeX,
          { timeout: 3000 },
        );
      } finally {
        await page.keyboard.up("ArrowRight");
      }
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
      await page.bringToFront();
      await page.waitForFunction(() => document.querySelector("#gcxCanvas")?.hasAttribute("data-player-x"), null, { timeout: 5000 });
      const beforeRun = Number(await field.getAttribute("data-player-x"));
      await field.evaluate((canvas) => canvas.focus({ preventScroll: true }));
      assert.equal(await field.evaluate((canvas) => document.activeElement === canvas), true, "Skybound gameplay canvas must receive keyboard focus");
      await page.keyboard.down("ArrowRight");
      try {
        await page.waitForFunction((baseline) => {
          const canvas = document.querySelector("#gcxCanvas");
          return Number(canvas?.getAttribute("data-player-x")) > baseline + 20;
        }, beforeRun, { timeout: 5000 });
      } finally {
        await page.keyboard.up("ArrowRight");
      }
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
  await app.waitForFunction(() => {
    const covers = Array.from(document.querySelectorAll("[data-game-cover]"));
    return covers.length === 23 && new Set(covers.map(cover => cover.getAttribute("data-game-cover"))).size === 23;
  }, null, { timeout: 10000 });
  const coverAudit = await app.locator("[data-game-cover]").evaluateAll(covers => ({ count:covers.length, unique:new Set(covers.map(cover => cover.getAttribute("data-game-cover"))).size, accessible:covers.every(cover => Boolean(cover.getAttribute("aria-label"))) }));
  assert.equal(coverAudit.count, 23, "Every title must have a dedicated cover illustration");
  assert.equal(coverAudit.unique, 23, "Cover illustrations must never be mismatched or shared");
  assert.equal(coverAudit.accessible, true, "Every cover must expose accessible identifying text");

  const thumbnailFitAudit = await app.locator("[data-game-cover]").evaluateAll(covers => covers.map(cover => {
    const art = cover.closest(".premium-game-art");
    const image = cover.getBoundingClientRect();
    const frame = art?.getBoundingClientRect();
    const style = getComputedStyle(cover);
    return {
      game: cover.getAttribute("data-game-cover"),
      fillsCard: Boolean(frame && Math.abs(image.left - frame.left) <= 1 && Math.abs(image.top - frame.top) <= 1 &&
        Math.abs(image.width - frame.width) <= 1 && Math.abs(image.height - frame.height) <= 1),
      positioned: style.position,
      display: style.display
    };
  }));
  assert.equal(thumbnailFitAudit.length, 23, "Every game must have a thumbnail fit measurement");
  assert.ok(thumbnailFitAudit.every(item => item.fillsCard && item.positioned === "absolute" && item.display !== "none"),
    "Every game thumbnail must cover its entire card artwork frame without shrinking or leaving letterbox gaps");

  const libraryScroll = app.locator(".library-scroll-region");
  const desktopScrollAudit = await libraryScroll.evaluate(element => ({
    clientHeight: element.clientHeight,
    scrollHeight: element.scrollHeight,
    overflowY: getComputedStyle(element).overflowY,
    scrollbarWidth: getComputedStyle(element).scrollbarWidth,
    right: element.getBoundingClientRect().right,
    gridRight: element.querySelector(".game-grid")?.getBoundingClientRect().right ?? 0
  }));
  assert.ok(desktopScrollAudit.scrollHeight > desktopScrollAudit.clientHeight, "Desktop Game Library must have a genuinely scrollable viewport");
  assert.equal(desktopScrollAudit.overflowY, "auto", "Desktop Game Library must allow vertical scrolling");
  assert.ok(desktopScrollAudit.right >= desktopScrollAudit.gridRight, "The scroll track must sit on the right edge of the game collection");
  await libraryScroll.evaluate(element => { element.scrollTop = element.scrollHeight; });
  await app.waitForFunction(() => {
    const region = document.querySelector(".library-scroll-region");
    const last = region?.querySelector(".game-card:last-child");
    if (!region || !last) return false;
    const viewport = region.getBoundingClientRect();
    const card = last.getBoundingClientRect();
    return card.bottom <= viewport.bottom + 2 && card.top >= viewport.top - 2;
  }, null, { timeout: 5000 });
  await libraryScroll.evaluate(element => { element.scrollTop = 0; });

  const mobileLibrary = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobileLibrary.goto(baseURL, { waitUntil: "networkidle", timeout: 60000 });
  await mobileLibrary.getByRole("button", { name: "Explore games" }).click();
  const mobileThumbnailAudit = await mobileLibrary.locator("[data-game-cover]").evaluateAll(covers => covers.map(cover => {
    const art = cover.closest(".premium-game-art");
    const image = cover.getBoundingClientRect();
    const frame = art?.getBoundingClientRect();
    return Boolean(frame && Math.abs(image.left - frame.left) <= 1 && Math.abs(image.top - frame.top) <= 1 &&
      Math.abs(image.width - frame.width) <= 1 && Math.abs(image.height - frame.height) <= 1);
  }));
  assert.equal(mobileThumbnailAudit.length, 23, "All 23 game covers must be present on mobile");
  assert.ok(mobileThumbnailAudit.every(Boolean), "Every mobile thumbnail must fill its card artwork frame");
  const mobileScroll = mobileLibrary.locator(".library-scroll-region");
  const mobileAudit = await mobileScroll.evaluate(element => ({
    clientHeight: element.clientHeight,
    scrollHeight: element.scrollHeight,
    overflowY: getComputedStyle(element).overflowY
  }));
  assert.ok(mobileAudit.scrollHeight > mobileAudit.clientHeight, "Mobile Game Library must expose a scrollable viewport");
  assert.equal(mobileAudit.overflowY, "auto", "Mobile Game Library must support vertical scrolling");
  await mobileScroll.evaluate(element => { element.scrollTop = element.scrollHeight; });
  await mobileLibrary.waitForFunction(() => {
    const region = document.querySelector(".library-scroll-region");
    const last = region?.querySelector(".game-card:last-child");
    return Boolean(region && last && last.getBoundingClientRect().bottom <= region.getBoundingClientRect().bottom + 2);
  }, null, { timeout: 5000 });
  await mobileLibrary.locator('[data-game-id="migrated-memory"]').click();
  const mobileStage = mobileLibrary.locator(".game-launch-stage");
  await mobileStage.waitFor({ state: "visible", timeout: 10000 });
  assert.equal(await mobileLibrary.locator(".game-card").count(), 0, "Mobile launch must show only the selected game");
  assert.equal(await mobileLibrary.locator(".sidebar").evaluate(element => getComputedStyle(element).display), "none",
    "Mobile gameplay must hide the library navigation");
  const mobileFrameAudit = await mobileLibrary.locator(".game-launch-viewport > *").evaluate(element => {
    const bounds = element.getBoundingClientRect();
    const viewport = element.parentElement.getBoundingClientRect();
    return { width: bounds.width, height: bounds.height, viewportWidth: viewport.width, viewportHeight: viewport.height,
      insideViewport: bounds.left >= viewport.left - 1 && bounds.top >= viewport.top - 1 &&
        bounds.right <= viewport.right + 1 && bounds.bottom <= viewport.bottom + 1 };
  });
  assert.ok(mobileFrameAudit.width > 0 && mobileFrameAudit.height > 0 &&
    mobileFrameAudit.width <= mobileFrameAudit.viewportWidth + 1 &&
    mobileFrameAudit.height <= mobileFrameAudit.viewportHeight + 1,
    "Mobile gameplay must scale to the available screen without oversized dimensions");
  assert.equal(mobileFrameAudit.insideViewport, true, "Mobile gameplay must stay inside the visible play area");
  await mobileLibrary.close();
  console.log(JSON.stringify({ test: "game-library-scrollbar", desktop: true, mobile: true, lastGameReachable: true }));

  for (const id of ["neon-drift", "orbit-breaker"]) {
    await app.locator('[data-game-id="' + id + '"]').click();
    const stage = app.locator(".game-launch-stage");
    await stage.waitFor({ state: "visible", timeout: 10000 });
    const gameFrame = app.locator(".game-launch-viewport > *");
    const frameAudit = await gameFrame.evaluate(element => {
      const bounds = element.getBoundingClientRect();
      const viewport = element.parentElement.getBoundingClientRect();
      return {
        width: bounds.width, height: bounds.height,
        insideViewport: bounds.left >= viewport.left - 1 && bounds.top >= viewport.top - 1 &&
          bounds.right <= viewport.right + 1 && bounds.bottom <= viewport.bottom + 1
      };
    });
    assert.ok(frameAudit.width > 0 && frameAudit.height > 0 && frameAudit.width <= 1281 && frameAudit.height <= 761,
      id + " must use the capped, comfortable game frame rather than an oversized surface");
    assert.equal(frameAudit.insideViewport, true, id + " game frame must remain fully inside the responsive play viewport");
    assert.equal(await app.locator(".game-card").count(), 0, id + " launch must remove every other game card");
    assert.equal(await app.locator(".sidebar").evaluate(element => getComputedStyle(element).display), "none", id + " launch must hide the library navigation");
    assert.equal(await stage.getAttribute("data-windowed"), "false", id + " must start in the full-page gameplay view");
    const canvas = id === "neon-drift" ? app.locator(".game-launch-stage canvas[data-neon-canvas]") : app.locator(".game-launch-stage canvas.neon-canvas");
    await canvas.waitFor({ state: "visible", timeout: 20000 });
    const size = await canvas.evaluate(element => ({ width: element.width, height: element.height }));
    assert.ok(size.width > 0 && size.height > 0, id + " must initialize a drawable Canvas 2D surface");
    if (id === "neon-drift") {
      await stage.getByRole("button", { name: "Minimize to windowed size" }).click();
      assert.equal(await stage.getAttribute("data-windowed"), "true");
      const bounds = await stage.boundingBox();
      assert.ok(bounds && bounds.width < 1440 && bounds.height < 900, "Windowed mode must restore a comfortable smaller play area");
      await stage.getByRole("button", { name: "Expand game to full view" }).click();
      assert.equal(await stage.getAttribute("data-windowed"), "false");
    }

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
      const neon = app.locator(".neon3d-shell");
      await neon.waitFor({ state: "visible" });
      const speed = neon.locator("[data-neon-speed]");
      const beforeSpeed = Number.parseInt(await speed.textContent() ?? "0", 10);
      await app.keyboard.down("ArrowUp");
      try {
        await app.waitForFunction(
          before => Number.parseInt(document.querySelector("[data-neon-speed]")?.textContent ?? "0", 10) > before,
          beforeSpeed,
          { timeout: 3000 },
        );
      } finally {
        await app.keyboard.up("ArrowUp");
      }
      const afterSpeed = Number.parseInt(await speed.textContent() ?? "0", 10);
      assert.ok(afterSpeed > beforeSpeed, "Neon Drift keyboard throttle must accelerate the 3D vehicle");
      await neon.getByRole("button", { name: "Pause race" }).click();
      await app.locator('.neon3d-shell[data-paused="true"]').waitFor({ state: "visible" });
      await neon.getByRole("button", { name: "Resume race" }).click();
      await app.locator('.neon3d-shell[data-paused="false"]').waitFor({ state: "visible" });
      await neon.locator(".neon3d-minimap").waitFor({ state: "visible" });
      await neon.getByLabel("PAINT").selectOption("cyan");
      assert.equal(await neon.getByLabel("PAINT").inputValue(), "cyan");
      console.log(JSON.stringify({ id, launched: true, canvas: size, keyboardAccelerated: true, pauseResume: true, minimap: true, vehiclePaint: "cyan" }));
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
      try {
        await app.waitForFunction(
          before => {
            const game = document.querySelector(".orbit-breaker-premium");
            return game?.getAttribute("data-touch-direction") === "-1" &&
              Number(game.getAttribute("data-paddle-x")) < before;
          },
          beforeTouch,
          { timeout: 1800 },
        );
      } finally {
        await touchLeft.dispatchEvent("pointerup", { pointerId: 9, pointerType: "touch", isPrimary: true, button: 0, buttons: 0 });
      }
      const afterTouch = Number(await orbit.getAttribute("data-paddle-x"));
      assert.ok(afterTouch < beforeTouch, "Orbit Breaker mobile touch input must move the paddle to the left");
      await app.waitForFunction(() => document.querySelector(".orbit-breaker-premium")?.getAttribute("data-touch-direction") === "0");
      console.log(JSON.stringify({ id, launched: true, canvas: size, keyboardPaddleMoved: true, pauseResume: true, touchPaddleMoved: true }));
    } else {
      console.log(JSON.stringify({ id, launched: true, canvas: size }));
    }
    await app.locator(".game-launch-stage").getByRole("button", { name: /Exit/i }).click();
  }

  const migratedCatalog = [
    ["migrated-memory","Memory Match"],["migrated-mines","Mines"],["migrated-merge","Number Merge"],
    ["migrated-snake","Snake"],["migrated-simon","Simon Says"],["migrated-math","Math Challenge"],
    ["migrated-scramble","Word Scramble"],["migrated-capitals","Capital Cities"],["migrated-typing","Typing Test"],
    ["migrated-runner","Lane Runner"],["migrated-catch","Star Catch"],["migrated-pursuit","Street Pursuit"],
    ["migrated-nightshift","Nightshift Racing"],["migrated-moto","Velocity Moto"],["migrated-garden","Garden Guardians"],
    ["migrated-forge","Battle Forge"],["migrated-strikers","World Strikers"],["migrated-skybound","Skybound Adventure"],
    ["migrated-void","Void Frontier"],["migrated-chess","Grandmaster Canvas"],["migrated-cards","Card Arena"]
  ];
  for (const [id, title] of migratedCatalog) {
    await app.locator('[data-game-id="' + id + '"]').click();
    const stage = app.locator(".game-launch-stage");
    await stage.waitFor({ state: "visible", timeout: 10000 });
    assert.equal(await stage.locator(".game-launch-title b").textContent(), title, id + " must open its correctly named dedicated screen");
    assert.equal(await app.locator(".game-card").count(), 0, id + " must not leave the old library on screen");
    if (id === "migrated-nightshift") {
      // Nightshift's default launch is the original GameWave 3D experience,
      // not the legacy iframe. Verify the 3D canvas first, then verify that
      // the explicit Classic 2D action opens the matching legacy runtime.
      const nightshift3d = stage.locator(".nightshift3d");
      await nightshift3d.waitFor({ state: "visible", timeout: 10000 });
      await nightshift3d.locator("canvas[aria-label='Interactive 3D night racing circuit']").waitFor({ state: "visible", timeout: 10000 });
      await nightshift3d.getByRole("button", { name: "Classic 2D" }).click();
      const frame = stage.locator("iframe");
      await frame.waitFor({ state: "attached", timeout: 10000 });
      assert.ok((await frame.getAttribute("src")).includes("game=nightshift"), "Nightshift Classic 2D must launch its matching legacy runtime");
      console.log(JSON.stringify({ id, launched: true, defaultMode: "3d", classicMode: "2d-iframe" }));
    } else {
      const frame = stage.locator("iframe");
      await frame.waitFor({ state: "attached", timeout: 10000 });
      assert.ok((await frame.getAttribute("src")).includes("game=" + id.replace("migrated-","")), id + " must launch its own matching runtime");
      if (id === "migrated-memory" || id === "migrated-runner" || id === "migrated-pursuit") {
        const legacyPlayer = app.frameLocator(".game-launch-stage iframe");
        const innerExit = id === "migrated-memory"
          ? legacyPlayer.getByRole("button", { name: /Quit/ })
          : legacyPlayer.getByRole("button", { name: /Back to games/ });
        await innerExit.click();
        await app.locator('.game-card[data-game-id="' + id + '"]').waitFor({ state: "visible", timeout: 5000 });
        assert.equal(await app.locator(".game-launch-stage").count(), 0, id + " legacy exit must close the dedicated player");
        assert.equal(await app.locator(".game-card").count(), 23, id + " legacy exit must return to the outer GameWave library");
        assert.equal(await app.locator("iframe").count(), 0, id + " must not leave a nested Game Centre iframe open");
        console.log(JSON.stringify({ id, legacyExitReturnsToOuterLibrary: true, nestedCataloguePrevented: true }));
        continue;
      }
    }
    await stage.getByRole("button", { name: "Exit game" }).click();
    await app.locator('.game-card[data-game-id="' + id + '"]').waitFor({ state: "visible", timeout: 5000 });
  }

  await app.getByRole("button", { name: "Creator studio" }).click();
  await app.getByRole("button", { name: "Layout editor" }).click();
  const layoutStudio = app.locator(".layout-studio");
  await layoutStudio.waitFor({ state: "visible", timeout: 10000 });
  const layoutBounds = await layoutStudio.boundingBox();
  assert.ok(layoutBounds && layoutBounds.height > 500, "Layout Editor must open as its own full-page workspace");
  await app.getByRole("button", { name: "Discover & play" }).click();
  await app.getByRole("button", { name: "Command center" }).click();
  await app.locator(".hero").waitFor({ state: "visible", timeout: 5000 });

  assert.deepEqual(appErrors, [], "The GameWave navigation and direct launch flow must not produce uncaught errors");
  console.log(JSON.stringify({ test: "full-existing-library-launch-smoke", passed: true, legacyGames: legacyGames.length, firstPartyGames: 2, directLaunches: migratedCatalog.length + 2, uniqueCovers: coverAudit.unique, windowedRestore: true, dropdownNavigation: true, fullPageLayoutStudio: true }));
  // Verify full-game fit on a phone in portrait and landscape.
  for (const viewport of [{ width: 390, height: 640 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport);
    for (const id of ["memory", "chess"]) {
      await page.goto(baseURL + "/legacy/play.html?game=" + encodeURIComponent(id), { waitUntil: "load", timeout: 45000 });
      await page.waitForFunction(() => Boolean(document.querySelector("#gcPanel .gc-card")?.dataset.gamewaveFitScale), null, { timeout: 15000 });
      const fit = await page.locator("#gcPanel .gc-card").evaluate(element => {
        const rect = element.getBoundingClientRect();
        return { width: innerWidth, height: innerHeight, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom,
          documentWidth: document.documentElement.scrollWidth, documentHeight: document.documentElement.scrollHeight };
      });
      assert.ok(fit.left >= -2 && fit.top >= -2 && fit.right <= fit.width + 2 && fit.bottom <= fit.height + 2,
        id + " must fit " + viewport.width + "x" + viewport.height + ": " + JSON.stringify(fit));
      assert.ok(fit.documentWidth <= fit.width + 2 && fit.documentHeight <= fit.height + 2,
        id + " must not scroll at " + viewport.width + "x" + viewport.height + ": " + JSON.stringify(fit));
    }
  }

} finally {
  await browser.close();
}
