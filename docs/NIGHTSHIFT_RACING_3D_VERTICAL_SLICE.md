# Nightshift Racing — 3D Gameplay Upgrade

## Scope and preservation

Upgrade the existing `migrated-nightshift` GameWave library entry in place. The original 2D edition remains available from the same game card. The 3D edition continues to use GameWave's selected-game launch stage and shared graphics-quality profile. No separate identity, database, payment, or streaming infrastructure is introduced.

## Existing 3D foundation retained

- Browser WebGL 1 rendering with a GameWave-owned scene/shader layer.
- Procedural night circuit, road surface, curbs, barriers, stands, trees, lights, track markings and original blockout cars.
- Third-person chase camera and directional diffuse lighting with distance fog.
- Deterministic arcade vehicle simulation, three AI rivals, contact slowdown, lap timing, ranking, best-lap persistence and off-track penalty.
- Keyboard, touch and browser Gamepad API controls; pause, resume and restart.
- Adaptive Low / Balanced / High graphics profiles and the original 2D fallback.
- Persistent garage paint, wheel finish and rear-spoiler selections.

## New gameplay systems

### Race events

| Event | Laps | Rival pace |
|---|---:|---:|
| Night Sprint | 1 | 96% |
| Club Circuit | 3 | 100% |
| Midnight Endurance | 5 | 106% |

The selected event controls the finish condition and the lap HUD. Event preferences are versioned and saved locally.

### Track conditions

- Dry asphalt uses the standard grip and braking profile.
- Wet asphalt reduces lateral grip and braking response and increases the off-track speed penalty.
- Conditions are selected before a race and are applied to the deterministic simulation, not merely displayed as decoration.

### Vehicle tuning

The existing appearance garage remains intact and now also saves three performance settings:

- Engine tune: stock through Stage 3, increasing acceleration and top speed.
- Tyre grip: stock through Stage 3, increasing lateral grip.
- Nitro capacity: stock through Stage 3, increasing the finite boost reserve.

These are local setup choices; they do not spend coins, trigger purchases, or claim a server-backed economy. Performance selections are applied to the simulation when the player applies upgrades and restarts the race.

### Driving and HUD

- Nitro is finite, consumes reserve while accelerating, and recharges when not in use. Keyboard Space, touch Nitro and gamepad A remain supported.
- Controlled on-track slides accumulate a drift score.
- The HUD displays selected lap target, position, speed, lap/best time, drift score and the live nitro reserve.
- Wet conditions and tuning affect simulation behavior; the existing AI opponents, collision handling and finish logic remain active.

## Controls

- Keyboard: WASD / Arrow keys to steer, accelerate and brake; Space for nitro; P or Escape to pause; R to restart.
- Touch: on-screen steering, Brake, Accelerate and Nitro controls.
- Gamepad: left stick, RT accelerate, LT brake and A nitro.

## Verification

Automated coverage is added in both `scripts/check-gamewave.mjs` and `scripts/check-nightshift-browser.mjs`:

- Deterministic throttle, brake, steering, off-track, AI, lap and finish behavior.
- Sprint, Circuit and Endurance lap targets.
- Wet-condition state and performance tune propagation.
- Finite nitro consumption and controlled drift scoring.
- Browser garage persistence and application of engine, grip and nitro upgrades.
- Race-event and wet/dry selection.
- WebGL desktop and mobile touch launch, keyboard acceleration, pause/resume and classic 2D switching.
- Existing repository-wide launch and regression suites remain in CI.

### Exact implementation-head evidence

Implementation and automated regression were verified at commit `6a024e5a4ca01fce9448ea00c4c4a762711fd3ca`:

| Workflow | Run | Result |
|---|---:|---|
| GameWave CI | [#673](https://github.com/ravaunrichards/GameWave/actions/runs/52930284428) | PASS |
| TIKORA Integration Contract | [#216-equivalent run](https://github.com/ravaunrichards/GameWave/actions/runs/52930284373) | PASS |

Both exact-head pull-request workflows completed successfully. GameWave CI's validation job completed with `success`; the integration contract workflow also completed with `success`. The run includes repository integrity/unit checks, dependency audit, migration checks, typecheck, production build, Deno checks/tests, Nightshift desktop/mobile browser gameplay and the full game-library launch regression.

The CI run also exposed a keyboard-focus assumption in the existing Void Frontier browser regression. The test now explicitly brings the page forward, waits for the gameplay canvas state, focuses the canvas and asserts focus before keyboard input. The corrected full regression passed.

These results establish automated browser/build validation only. Browser emulation is not physical-device certification.

## Explicit remaining limitations

- The 3D build still contains one procedural oval circuit. Dry/wet conditions and event distances are selectable, but separate physical circuit layouts are not yet implemented.
- Cars and scenery remain original procedural blockout geometry rather than high-fidelity PBR models.
- No licensed engine/tire audio, weather particle effects, damage deformation, race cinematics, online racing multiplayer, cross-device cloud-save, steering-wheel force feedback or physical-controller certification is claimed.
- Android/iOS device acceptance, Bluetooth/USB controller hardware testing, real-device audio/performance review, extended-session memory/thermal testing and owner release approval require physical devices and release authorization.
- The original 2D game and its existing saved records remain preserved.

## Release boundary

This is a substantial gameplay upgrade to the existing Nightshift Racing entry. Do not call the game fully production-certified or merge/deploy it to production solely because browser CI passes. Record the actual exact-head CI and outstanding physical acceptance evidence in the pull request before release.
