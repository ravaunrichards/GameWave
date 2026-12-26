# Nightshift Racing — 3D Vertical Slice

## Purpose

Add a genuinely 3D, browser-playable racing implementation to the existing `migrated-nightshift` GameWave entry, without deleting or overwriting the original 2D game.

## Rendering and gameplay

- Rendering: browser WebGL 1 with a GameWave-owned scene/shader layer; no external graphics engine or third-party game assets are bundled.
- Geometry: generated 3D circuit surface, inner/outer curbs, barriers, pit/stand structures, scenery, track markers and original blockout vehicle models.
- Camera: third-person chase camera with a perspective projection and dynamic follow target.
- Lighting: directional diffuse lighting, material colors, distance fog and depth buffering.
- Simulation: deterministic JavaScript core for throttle, brake, steering, speed limits, drift/lateral offset, track-edge grip penalty, AI rival movement, contact collision cooldown, lap count, ranking, finish and best-lap record.
- Vehicles: one player vehicle and three moving AI rivals.
- Race: three laps with lap timer, best time, position, contact count and off-track indication.
- Input: WASD/arrow keys, on-screen touch steering/pedals/nitro, Gamepad API left stick and triggers plus nitro action.
- Settings: graphics Low/High and steering sensitivity. Best lap and preferences are versioned local-device records.
- Garage: original GameWave player-car customisation with six paint finishes, three wheel finishes and three rear-spoiler choices. Selected parts are rendered on the player's procedural 3D vehicle and saved with a versioned local-device preference key; AI rival vehicles remain unchanged.
- Safety/preservation: no network authority, online leaderboard write, purchase, currency, or account progression is claimed. The original 2D route remains one click away.

## Explicit limitations

This is a functional 3D gameplay vertical slice, not a finished commercial/AAA racer. It currently uses original procedural geometry/blockout models rather than photorealistic scanned car/track assets. It does not yet include PBR texture sets, physically based vehicle suspension/tyres, damage deformation, weather simulation, licensed engine audio, race cinematics, online multiplayer, cross-device cloud-save, steering-wheel force feedback, or user-configurable key remapping. These are tracked as future development work and must not be counted as delivered features.

## Validation results (2026-12-25)

| Gate | Status | Evidence |
|---|---|---|
| TypeScript and production Vite build | PASS | [GameWave CI 51788570537](https://github.com/ravaunrichards/GameWave/actions/runs/51788570537) |
| GameWave integrity / progression preservation tests | PASS | Same exact-head CI run |
| Deterministic simulation (acceleration, braking, steering, off-track, rivals, laps, finish) | PASS | Same exact-head CI run |
| WebGL desktop gameplay browser test | PASS | Chromium WebGL context, throttle, pause/resume, 2D fallback and return-to-3D |
| Mobile touch gameplay browser test | PASS | Emulated mobile viewport and touch throttle |
| 21 legacy + 2 first-party game launch smoke | PASS | All 23 routes rendered a real player surface in Chromium |
| Physical gamepad hardware | NOT TESTED | Requires physical controller and target devices |
| Real-device visual/performance review | NOT TESTED | Requires representative physical Android/desktop devices |
| WebGL context-loss recovery | NOT TESTED | Current UI reports loss and offers the classic 2D fallback; full context recreation is not implemented |
| Extended stability / memory / thermal behavior | NOT TESTED | Requires prolonged hardware sessions |


