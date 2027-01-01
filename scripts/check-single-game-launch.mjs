import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const player = readFileSync("public/legacy/play.html", "utf8");
const packageJson = JSON.parse(readFileSync("package.json", "utf8"));

assert.match(player, /var engines=\{/);
assert.match(player, /legacy:\{games:\['memory','mines','merge','snake','simon','math','scramble','capitals','typing'\],scripts:\['game-center\.js'\]/);
assert.match(player, /plus:\{games:\['runner','catch'\],scripts:\['game-center-plus\.js'\]/);
assert.match(player, /expanded:\{games:\['pursuit','nightshift','moto','garden','forge','strikers','skybound','void','chess','cards'\],scripts:\['game-center-expansion\.js','chcn-game-upgrade\.js'\]/);
assert.match(player, /selected\.scripts\.reduce/);
assert.match(player, /selected\.start\(\)/);
assert.doesNotMatch(player, /<script src=["'](?:game-center|game-center-plus|game-center-expansion|chcn-game-upgrade)\.js["']/,
  "The player must not eagerly load all game engines into one runtime.");
assert.match(player, /GAMEWAVE_LEGACY_EXIT_V1/);
assert.match(player, /gamewave-viewport-fit\\.js/);
assert.doesNotMatch(readFileSync("public/legacy/game-center.js", "utf8"), /scrollIntoView\\(/, "Dedicated gameplay must not trigger iframe page scrolling.");
assert.match(readFileSync("public/legacy/gamewave-viewport-fit.js", "utf8"), /orientationchange/);
assert.match(readFileSync("public/legacy/gamewave-viewport-fit.js", "utf8"), /gamewaveFitScale/);
assert.match(player, /window\.GCquit=exitDedicatedPlayer/);
assert.match(player, /window\.GCPlusQuitGame=exitDedicatedPlayer/);
assert.match(player, /window\.GCXQuit=exitDedicatedPlayer/);
assert.ok(packageJson.scripts.test.includes("check-single-game-launch.mjs"),
  "The single-game isolation regression check must run in the standard test command.");

console.log("PASS: only the selected game's engine is loaded and launched in its dedicated player.");
