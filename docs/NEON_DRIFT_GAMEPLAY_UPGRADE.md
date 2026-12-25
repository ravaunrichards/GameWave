# Neon Drift — Gameplay Upgrade

## Delivered implementation

- Preserves the existing `neon-drift` GameWave ID and Canvas 2D launch route.
- Adds a shared deterministic simulation core used by solo play and the GameWave server-authoritative state function.
- Uses elapsed-time movement, obstacle speed, spawn intervals and survival scoring rather than render-frame-dependent values.
- Spawns obstacles from a deterministic sequence so equivalent input/time sequences produce identical game states.
- Adds three difficulty presets: Rookie, Standard and Expert.
- Uses server timestamps and a bounded elapsed-time step in multiplayer. This prevents input frequency from multiplying the world clock when multiple players submit inputs.
- Keeps per-player x position, score and alive state. Eliminated players are rejected by the state function while surviving players can continue the session.
- Refreshes the actual game renderer into a neon city circuit with a perspective track grid, skyline, glowing road hazards, ship exhaust and a survival HUD.
- Supports configured keyboard inputs, touch controls, browser Gamepad API input and collision haptics.
- Adds pause/resume, automatic pause when the window loses focus, restart and a saved difficulty preference.
- Preserves the original local best-score storage key `gamewave.neondrift.best`.

## Controls and settings

| Control / setting | Behavior |
|---|---|
| Configured left key / right key | Moves the ship horizontally with a time-based speed |
| Touch Move left / Move right | Holds the ship in that direction while pressed |
| Configured gamepad axis / D-pad | Moves the ship using the current GameWave controller profile |
| P | Toggles pause/resume in solo mode |
| Pause / Resume buttons | Freezes or resumes the current solo run |
| Difficulty | Rookie, Standard or Expert; saves locally and starts a fresh run when changed |
| Restart / Run again | Starts a new run at the selected difficulty |
| Best score | Retained in the existing local storage namespace |

The multiplayer session continues to use its existing authenticated GameWave session and submit-input contract. Difficulty remains server-selected at Standard for shared sessions; the solo difficulty preference is not represented as a multiplayer setting.

## Multiplayer clock

The existing Edge Function previously advanced the entire world by a fixed amount per input request. When multiple players submitted input independently, this could make the simulation run faster as more players joined. The upgraded state function now derives a bounded elapsed-time step from the server timestamp stored in the previous snapshot. It advances the shared obstacles and scores once for the actual elapsed server time, while applying the current player's directional input. Duplicate timestamps produce a zero-time step and cannot accelerate the world.

This uses the existing authenticated state endpoint and snapshot commit procedure. It is still input-driven, not a dedicated continuously ticking game server; if all players stop sending inputs, the snapshot does not advance until another authorized input arrives.

## Verification

- Deterministic tests cover time-based movement and scoring, elapsed-time obstacle spawns, repeatability, Expert-vs-Standard obstacle speed, collision elimination, all-player game completion and rejection of input from eliminated players.
- Chromium gameplay checks exercise the normal GameWave launcher and verify keyboard movement, pause/resume, touch movement and difficulty selection.
- CI also runs the broader GameWave production typecheck/build, dependency audit, migration checks, Deno function checks, Nightshift gameplay tests and all-existing-game launch smoke test.

## Remaining limitations

This is a 2D arcade survival game and remains 2D by design. It does not yet include projectile combat, pickups, shield powerups, audio mixing, multi-stage levels, cloud-saved progression or continuous server tick scheduling. Physical Android touch/hardware gamepad testing and long-session performance review remain outstanding.
