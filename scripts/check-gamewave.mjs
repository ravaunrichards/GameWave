import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";

const required = [
  "src/App.tsx",
  "src/games/NeonDrift.tsx",
  "src/hooks/useGamepads.ts",
  "src/lib/capabilities.ts",
  "src/lib/capture.ts",
  "docs/DELIVERY_CHECKLIST.md",
  ".env.example"
];
for (const path of required) assert.ok(existsSync(path), `Missing required GameWave file: ${path}`);

const app = readFileSync("src/App.tsx", "utf8");
const game = readFileSync("src/games/NeonDrift.tsx", "utf8");
const capture = readFileSync("src/lib/capture.ts", "utf8");
const env = readFileSync(".env.example", "utf8");

assert.match(app, /INDEPENDENT GAMING PLATFORM/);
assert.match(app, /<NeonDrift/);
assert.match(game, /getGamepads/);
assert.match(game, /ArrowLeft/);
assert.match(game, /touchDirection/);
assert.match(capture, /getDisplayMedia/);
assert.match(capture, /getUserMedia/);
assert.match(capture, /stream\.getTracks\(\)\.forEach/);
assert.doesNotMatch(env, /(service_role|secret|private_key|password)\s*=/i);

console.log(`GameWave integrity checks passed (${required.length} required files).`);
