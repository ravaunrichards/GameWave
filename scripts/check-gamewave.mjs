import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";

const required = [
  "src/App.tsx",
  "src/games/NeonDrift.tsx",
  "src/hooks/useGamepads.ts",
  "src/lib/capabilities.ts",
  "src/lib/capture.ts",\n  "src/lib/controller-profile.ts",\n  "src/lib/multiplayer.ts",\n  "src/components/ControllerSettings.tsx",\n  "supabase/migrations/20261225000100_gamewave_standalone_core.sql",\n  "supabase/migrations/20261225000200_gamewave_room_operations.sql",
  "docs/DELIVERY_CHECKLIST.md",
  ".env.example"
];
for (const path of required) assert.ok(existsSync(path), `Missing required GameWave file: ${path}`);

const app = readFileSync("src/App.tsx", "utf8");
const game = readFileSync("src/games/NeonDrift.tsx", "utf8");
const capture = readFileSync("src/lib/capture.ts", "utf8");\nconst controller = readFileSync("src/lib/controller-profile.ts", "utf8");\nconst multiplayer = readFileSync("src/lib/multiplayer.ts", "utf8");\nconst schema = readFileSync("supabase/migrations/20261225000100_gamewave_standalone_core.sql", "utf8");\nconst roomOps = readFileSync("supabase/migrations/20261225000200_gamewave_room_operations.sql", "utf8");
const env = readFileSync(".env.example", "utf8");

assert.match(app, /INDEPENDENT GAMING PLATFORM/);
assert.match(app, /<NeonDrift/);
assert.match(game, /getGamepads/);
assert.match(game, /profile\.leftKey/);
assert.match(game, /touchDirection/);\nassert.match(controller, /axisDeadzone/);\nassert.match(controller, /localStorage/);\nassert.match(multiplayer, /gamewave_create_room/);\nassert.match(multiplayer, /gamewave_redeem_invite/);\nassert.match(schema, /enable row level security/);\nassert.match(roomOps, /security definer/);\nassert.match(roomOps, /gamewave_join_public_room/);
assert.match(capture, /getDisplayMedia/);
assert.match(capture, /getUserMedia/);
assert.match(capture, /stream\.getTracks\(\)\.forEach/);
assert.doesNotMatch(env, /(service_role|secret|private_key|password)\s*=/i);

console.log(`GameWave integrity checks passed (${required.length} required files).`);
