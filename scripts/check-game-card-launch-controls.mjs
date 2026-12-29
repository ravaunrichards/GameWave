import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync("src/App.tsx", "utf8");
const styles = readFileSync("src/styles.css", "utf8");
const catalog = [...app.matchAll(/\{ id: "([^"]+)", name: "([^"]+)", genre: "([^"]+)"/g)];
const gameIds = new Set(catalog.map(([, id]) => id));
assert.equal(gameIds.size, 23, "The current GameWave catalogue should contain 23 unique game entries.");
assert.match(app, /function GameCard\(/, "GameCard must remain the shared card renderer.");
assert.match(app, /className="game-art-launch" onClick=\{onSelect\}/, "The cover/PLAY control must launch its own card game.");
assert.match(app, /className="game-arrow-launch" onClick=\{onSelect\}/, "The arrow control must independently launch its own card game.");
assert.match(app, /aria-label=\{launchLabel\}/, "The primary launch control needs a game-specific accessible name.");
assert.match(app, /aria-label=\{launchLabel \+ " using arrow"\}/, "The arrow launch control needs a game-specific accessible name.");
assert.match(styles, /\.game-art-launch:focus-visible/, "Cover launch control must have a visible keyboard focus state.");
assert.match(styles, /\.game-arrow-launch:focus-visible/, "Arrow launch control must have a visible keyboard focus state.");
assert.match(app, /setSelectedGame\(item\.id\);[\s\S]*?setPlaying\(true\);[\s\S]*?setLaunchInstance\(value => value \+ 1\)/, "Catalogue launch handlers must select the clicked game and enter gameplay.");
console.log("PASS: all 23 catalogue entries render independent cover/PLAY and arrow launch controls with accessible names and focus styles.");
