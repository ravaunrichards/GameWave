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
- Safety/preservation: no network authority, online leaderboard write, purchase, currency, or account progression is claimed. The original 2D route remains one click away.

## Explicit limitations

This is a functional 3D gameplay vertical slice, not a finished commercial/AAA racer. It currently uses original procedural geometry/blockout models rather than photorealistic scanned car/track assets. It does not yet include PBR texture sets, physically based vehicle suspension/tyres, damage deformation, weather simulation, licensed engine audio, race cinematics, online multiplayer, cross-device cloud-save, steering-wheel force feedback, or user-configurable key remapping. These are tracked as future development work and must not be counted as delivered features.

## Validation gates

- TypeScript and production Vite build.
- GameWave CI integrity checks.
- Deterministic simulation checks for acceleration, braking, steering, off-track slowdown, AI progress, lap timing and race completion.
- Browser manual gameplay on desktop and mobile.
- Physical controller verification.
- Real-device visual/performance review, WebGL context-loss recovery and extended stability testing.
