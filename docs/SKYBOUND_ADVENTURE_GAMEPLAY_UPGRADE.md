# Skybound Adventure — Platformer Gameplay Upgrade

## Existing game preserved

- Keeps the existing `skybound` game ID, two-level Canvas 2D platformer, legacy player route and current level layouts.
- Retains the player character, moving enemies, collectible gems, score accumulation, lives and flag-based level progression.
- Does not replace the existing platformer with a different game or promotional display.

## Player-control improvements

- Adds a 160 ms jump buffer: a jump press shortly before landing can be accepted on the first grounded frame.
- Adds 140 ms of coyote time: the player can still jump for a short window after leaving a platform edge.
- Handles keyboard and touch jump press/release through the same input state, preventing repeated jumps from a held button.
- Keeps the existing gravity, horizontal speed and platform collision handling.
- Adds a short invulnerability period after spawn/respawn so the player cannot immediately lose another life from an overlapping enemy.
- Makes exit completion require both crossing the flag's horizontal position and entering its vertical goal region; walking off the side of the level at an unrelated height no longer completes it.
- Exposes player position, level, lives and successful-jump count on the game canvas for actual browser gameplay verification.

## Controls

| Control | Action |
|---|---|
| Arrow Left / A | Move left |
| Arrow Right / D | Move right |
| Space / Arrow Up / W | Jump |
| Touch left / right pad | Move on touchscreen |
| Touch jump button | Jump on touchscreen |
| Existing Pause / Restart controls | Pause, resume or restart through the legacy GameWave player shell |

## Verification

- Repository integrity tests assert the jump-buffer/coyote-time logic, respawn invulnerability, vertical exit collision and canvas telemetry are present in the original Skybound game module.
- Chromium browser tests launch the existing `skybound` player page and verify right movement changes the real player X coordinate, a jump increments the jump counter and moves the player upward, and the existing pause/resume controls work.
- Full GameWave CI also runs the dependency audit, migration checks, npm tests, TypeScript check, production build, both Supabase function suites, Nightshift gameplay tests and the complete game-library browser sweep.

## Remaining limitations

This remains a 2D platformer, appropriate to its game design. It is not a photorealistic 3D game. Level design/content remains the existing two handcrafted levels. It does not yet add a level editor, boss fights, checkpoints between levels, cloud-saved run progression, controller remapping specific to this game, or full physical-device testing.


## Latest verified browser run

GitHub Actions [run 51802293106](https://github.com/ravaunrichards/GameWave/actions/runs/51802293106) passed on 2026-12-25. The real legacy player page confirmed keyboard movement, Space jumping (one successful jump; the player moved upward 44 px) and pause/resume. This also verified that the shared legacy player now reserves Space for game actions and uses P for global pause.
