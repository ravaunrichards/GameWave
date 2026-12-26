# Neon Drift — Gameplay Upgrade

## Delivered implementation

- Preserves the existing `neon-drift` GameWave ID and Canvas 2D launch route.
- Adds a shared deterministic simulation core used by solo play and the GameWave server-authoritative state function.
- Uses elapsed-time movement, obstacle speed, spawn intervals and survival scoring rather than render-frame-dependent values.
- Generates obstacles from a deterministic sequence so equivalent input/time sequences produce identical game states.
- Adds Rookie, Standard and Expert difficulty presets.
- Uses server timestamps and a bounded elapsed-time step in multiplayer, preventing input frequency from multiplying the world clock when multiple players join.
- Keeps per-player position, score and alive state. Eliminated players are rejected by the state function while remaining players can continue.
- Refreshes the game renderer into a neon city circuit with perspective track lines, skyline, glowing traffic hazards, ship outline and survival HUD.
- Supports configured keyboard input, touch controls, browser Gamepad API input and collision haptics.
- Adds pause/resume, automatic pause when the window loses focus, restart and a saved difficulty preference.
- Preserves the original local best-score key `gamewave.neondrift.best`.

## Controls and settings

| Control / setting | Behavior |
|---|---|
| Configured left / right key | Moves the ship horizontally using elapsed-time movement |
| Touch Move left / Move right | Moves while the button is pressed |
| Configured gamepad axis / D-pad | Moves using the active GameWave controller profile |
| P | Toggles pause/resume in solo mode |
| Pause / Resume | Freezes or resumes the solo run |
| Difficulty | Rookie, Standard or Expert; saved locally and starts a new run when changed |
| Restart / Run again | Starts a fresh run at the selected difficulty |
| Best score | Retained in the existing local storage namespace |

The multiplayer session continues to use the existing authenticated GameWave session and submit-input contract. Difficulty remains server-selected at Standard for shared sessions; the solo difficulty preference is not represented as a multiplayer setting.

## Multiplayer clock

The previous Edge Function advanced the world by a fixed amount per input request. With multiple players submitting inputs independently, the simulation could progress faster as players joined. The upgraded state function derives a bounded elapsed-time step from the server timestamp stored in the previous snapshot. It advances the shared obstacles and players' survival scores according to elapsed server time, while applying the current player's directional input. Duplicate timestamps produce a zero-time step and cannot accelerate the world.

This uses the existing authenticated state endpoint and snapshot commit procedure. It is still input-driven, not a dedicated continuously ticking game server; if all players stop sending inputs, the snapshot does not advance until another authorized input arrives.

## Verification

- Deterministic tests cover time-based movement and scoring, elapsed-time obstacle spawns, repeatability, Expert-vs-Standard speed, collision elimination, all-player game completion and rejection of input from eliminated players.
- Chromium gameplay checks exercise the normal GameWave launcher and verify keyboard movement, pause/resume, touch movement and difficulty selection.
- CI also runs GameWave typecheck/build, dependency audit, migration checks, Deno function checks, Nightshift gameplay tests and the all-existing-game launch sweep.

## Remaining limitations

This is a 2D arcade survival game and remains 2D by design. It does not yet include projectile combat, pickups, shield powerups, audio mix controls, multi-stage levels, cloud-saved progression or continuous server tick scheduling. Physical Android touch/hardware gamepad testing and long-session performance review remain outstanding.


## Latest verified browser run

The exact branch head passed GitHub Actions [run 51800885593](https://github.com/ravaunrichards/GameWave/actions/runs/51800885593) on 2026-12-25. In addition to the deterministic Deno simulation tests, the actual GameWave Chromium browser test passed keyboard movement, pause/resume, touch movement and Expert difficulty selection. Physical mobile devices and hardware controllers remain untested.
