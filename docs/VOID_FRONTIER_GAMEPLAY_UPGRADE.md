# Void Frontier — Arena Shooter Gameplay Upgrade

## Existing game preserved

- Keeps the legacy `void` game ID, Canvas 2D arena shooter, player ship, wave loop, nearest-hostile auto-targeting cannon and chargeable screen pulse.
- Retains the existing difficulty selector, wave progression, kill score, health recovery between cleared waves, touch D-pad and pulse control.
- Does not add a duplicate game entry or change the legacy launch route.

## Combat and enemy improvements

- Adds three mechanically distinct enemy classes:
  - **Skimmer:** baseline speed, health and pursuit.
  - **Runner:** smaller and faster, with lower health.
  - **Brute:** larger and slower, with increased health.
- Adds a per-player collision invulnerability window and knockback/separation so overlapping enemies cannot drain hull health repeatedly every frame.
- Scales contact damage by enemy type.
- Keeps auto-targeting and projectile damage, with a visible per-enemy health bar.
- Retains the area pulse ability, with brute-specific damage and charge gain based on the enemy type defeated.
- Keeps wave growth and between-wave hull recovery while adding a short protective window on wave transition.
- Uses frame-time-based damping for particle effects.
- Refreshes the space backdrop with nebula layers, improved stars, enemy silhouettes, hull/pulse gauges and hit feedback.
- Exposes player position, hull, pulse, wave, kills, fired shots and damage events as canvas data attributes for real browser gameplay checks.

## Controls

| Control | Action |
|---|---|
| Arrow keys / WASD | Move the ship |
| Touch D-pad | Move the ship |
| Space or J | Fire the area pulse when fully charged |
| Touch star / pulse button | Fire the area pulse when fully charged |
| Cannon | Automatically aims at the nearest hostile |

## Verification

- Repository integrity checks assert the enemy archetypes, invulnerability window, pulse and shot telemetry exist in the retained `void` module.
- Chromium checks launch the existing `void` route, verify movement changes the actual player X coordinate, and wait for the auto-targeting cannon to create a real shot.
- Full CI also runs npm tests, TypeScript, production build, npm audit, migration checks and both Supabase Edge Function test suites.

## Remaining limitations

This remains a 2D top-down arcade arena shooter. It does not claim first-person shooter camera/combat, weapon inventory, manual aiming, projectile patterns fired by enemies, multiplayer, cloud progression, campaign story or cinematic sequences. Physical controller hardware and extended mobile performance remain untested.


## Latest verified browser run

GitHub Actions [run 51803026995](https://github.com/ravaunrichards/GameWave/actions/runs/51803026995) passed on 2026-12-25. The normal legacy game page confirmed keyboard movement (70 px X-coordinate change) and that the auto-targeting cannon fired at least one actual shot. The entire 21-legacy + 2-first-party launch sweep passed. This is browser emulation, not physical device or controller hardware QA.
