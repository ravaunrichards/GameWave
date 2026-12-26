# World Strikers — Football Gameplay Upgrade

## Existing implementation preserved

- Preserves the legacy `strikers` game ID, Canvas 2D runtime, 3 blue players vs 3 red CPU players, 90-second match clock, goals, scoring and existing difficulty setting.
- Keeps the original top-down football concept and player selection rule: the blue player nearest to the ball is under direct control.
- Retains the game launch route and existing legacy player engine; no duplicate version or new dependency is introduced.

## Fixes and improvements

- Moves the Shoot handler into the module scope so both keyboard and touch handlers can invoke the same function. Previously, the handler was declared inside the update callback while the outer `onKey` callback attempted to call it, making that control path unreliable.
- Adds a functional Pass action with a teammate target: the selected player passes toward a support teammate positioned further upfield.
- Adds visible touch-pad Shoot and Pass buttons, plus keyboard bindings (Space/J to shoot, K to pass).
- Adds short cooldowns for shot, pass, player contact and CPU attempts to prevent repeated kicks on every animation frame.
- Replaces fixed per-frame ball drag with exponential time-based damping (`0.985 ^ (dt × 60)`), making ball deceleration substantially less dependent on display refresh rate.
- Improves CPU attack cadence using difficulty-scaled shot cooldowns instead of a per-frame random probability, while retaining the difficulty-scaled CPU movement speed.
- Improves collision rebounds at the side lines and goal-line misses, and adds clearer pitch striping, penalty areas, goal markings and a visible scoreboard / match clock.
- Exposes canvas data attributes for ball position/speed, score and successful shoot/pass actions so browser checks can verify actual game-state changes rather than just button clicks.

## Controls

| Control | Action |
|---|---|
| Arrow keys / WASD | Move the blue player nearest the ball |
| Touch D-pad | Move the active blue player |
| Space or J | Shoot toward the CPU goal |
| K | Pass toward a teammate |
| Touch Shoot button | Shoot toward the CPU goal |
| Touch Pass button | Pass toward a teammate |

The game remains 2D by design. It does not claim full simulation-grade player animation, official football rules, real club/league licensing, online multiplayer, or career/tournament modes.

## Verification gates

- Repository integrity test confirms Shoot and Pass are defined in module scope and routed from keyboard and touch handlers.
- Integrity tests verify time-based ball damping and difficulty-scaled CPU shot cooldown.
- Chromium browser test for the legacy `strikers` launch route verifies:
  - pause/resume through the existing game controls,
  - a touch Shoot action increments the game's actual shot counter,
  - a touch Pass action increments the game's actual pass counter.
- Full GameWave CI continues to run npm tests, typecheck, production build, migration checks, both Supabase function suites, Nightshift gameplay tests and the 23-entry library launch sweep.

## Remaining limitations

This increment corrects and expands core shooting/passing gameplay. It is not a full licensed football simulation: no real player rosters, official club/competition branding, referee/foul/offside rules, substitutions, formations editor, set pieces, career mode, tournament progression, commentary or dedicated authoritative online multiplayer have been implemented or verified.


## Latest verified browser run

GitHub Actions [run 51801547187](https://github.com/ravaunrichards/GameWave/actions/runs/51801547187) passed on 2026-12-25. The Chromium legacy player test verified pause/resume, a touch Shoot action that incremented the game's actual shot counter to 1, and a touch Pass action that incremented the actual pass counter to 1. This is browser-emulated touch validation, not physical mobile device testing.
