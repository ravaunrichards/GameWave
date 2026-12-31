# GameWave Existing Game Library Audit

**Audit date:** 2026-12-25  
**Source:** `ravaunrichards/GameWave`, branch `main` at `7fca6a5192b13acd3e034fa691564d77553d7cc9` before this upgrade branch.  
**Scope:** source-level inventory and launch-path inspection. A source-level implementation check is not a completed hands-on gameplay test.

## Repository and runtime findings

- The current repository contains 96 files across the frontend, legacy game runtimes, Supabase functions/migrations, tests, CI, and documentation.
- The current library defines 23 game entries: two first-party games and 21 migrated games.
- The two first-party games are React components that render 2D Canvas gameplay.
- The 21 migrated games launch individually through `public/legacy/play.html?game={id}`.
- The migrated games are dispatched to shared JavaScript runtimes: `game-center.js`, `game-center-plus.js`, and `game-center-expansion.js`. `chcn-game-upgrade.js` patches/enhances several shared game modules.
- Source inspection found Canvas 2D render loops and localStorage save/best-score logic in these legacy runtimes. The checked repository dependency list does not include a dedicated 3D engine, and the existing game components do not use WebGL.
- The new Nightshift Racing 3D branch adds a native WebGL runtime without adding an external rendering dependency. It retains the existing 2D Nightshift implementation as a selectable fallback.
- The platform already has independent gaming authentication/configuration, controller support, multiplayer-room infrastructure, LiveKit broadcast integration, Supabase state functions, migrations and authorization tests. Those systems are preserved by this game-specific increment.

## Existing game inventory

Status meanings:
- **SOURCE PRESENT** — the implementation and launch route exist in source.
- **3D UPGRADE IN BRANCH** — a new 3D version has been added on this branch; automated and hands-on verification remain separate gates.
- **NOT VERIFIED END-TO-END** — this audit did not complete a full user gameplay session on every game.

| # | Game | Game ID | Existing engine / entry | Current audit status |
|---:|---|---|---|---|
| 1 | Neon Drift | `neon-drift` | React + Canvas 2D | SOURCE PRESENT; gameplay verification not completed in this audit |
| 2 | Orbit Breaker | `orbit-breaker` | React + Canvas 2D | SOURCE PRESENT; gameplay verification not completed in this audit |
| 3 | Memory Match | `migrated-memory` | `game-center.js` / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 4 | Mines | `migrated-mines` | `game-center.js` / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 5 | Number Merge | `migrated-merge` | `game-center.js` / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 6 | Snake | `migrated-snake` | `game-center.js` / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 7 | Simon Says | `migrated-simon` | `game-center.js` / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 8 | Math Challenge | `migrated-math` | `game-center.js` / DOM + Canvas shared runtime | SOURCE PRESENT; not verified end-to-end |
| 9 | Word Scramble | `migrated-scramble` | `game-center.js` / DOM + Canvas shared runtime | SOURCE PRESENT; not verified end-to-end |
| 10 | Capital Cities | `migrated-capitals` | `game-center.js` / DOM + Canvas shared runtime | SOURCE PRESENT; not verified end-to-end |
| 11 | Typing Test | `migrated-typing` | `game-center.js` / DOM + Canvas shared runtime | SOURCE PRESENT; not verified end-to-end |
| 12 | Lane Runner | `migrated-runner` | `game-center-plus.js` / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 13 | Star Catch | `migrated-catch` | `game-center-plus.js` / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 14 | Street Pursuit | `migrated-pursuit` | `game-center-expansion.js` + upgrade patches / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 15 | Nightshift Racing | `migrated-nightshift` | `game-center-expansion.js` + upgrade patches / Canvas 2D | SOURCE PRESENT; 3D UPGRADE IN BRANCH; original remains selectable |
| 16 | Velocity Moto | `migrated-moto` | `game-center-expansion.js` + upgrade patches / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 17 | Garden Guardians | `migrated-garden` | `game-center-expansion.js` + upgrade patches / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 18 | Battle Forge | `migrated-forge` | `game-center-expansion.js` / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 19 | World Strikers | `migrated-strikers` | `game-center-expansion.js` / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 20 | Skybound Adventure | `migrated-skybound` | `game-center-expansion.js` / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 21 | Void Frontier | `migrated-void` | `game-center-expansion.js` / Canvas 2D | SOURCE PRESENT; not verified end-to-end |
| 22 | Grandmaster Canvas | `migrated-chess` | `game-center-expansion.js` / DOM + Canvas shared runtime | SOURCE PRESENT; not verified end-to-end |
| 23 | Card Arena | `migrated-cards` | `game-center-expansion.js` / DOM + Canvas shared runtime | SOURCE PRESENT; not verified end-to-end |

## Progression preservation issue found and corrected on this branch

Before this branch, `src/App.tsx` performed a one-time localStorage cleanup that deleted old game-save keys, best-score keys, recent-game history and favourites. The cleanup is removed on this branch. The original legacy engine files and their save-key readers/writers remain intact. The legacy README now requires non-destructive, versioned migration and rollback-safe retention of original records. The Garden Guardians resume path also previously deleted its saved checkpoint immediately after loading it; that startup deletion is removed, while the intentional clear on a completed 20-wave victory remains.

No user-specific records were copied to the repository or development tooling. No live database data was modified by this code change.

## Nightshift Racing work in this branch

- Adds a native WebGL scene with a 3D circuit, track boundaries, curbs, scenery geometry, lighting, a chase camera, player vehicle geometry and AI rival cars.
- Adds a deterministic gameplay simulation for throttle, braking, steering/lateral movement, off-track loss of grip, collisions, rival movement, lap completion, position and best-lap timing.
- Adds keyboard, touchscreen and browser Gamepad API controls.
- Adds pause, resume, restart, race completion, graphics quality (low/high), steering sensitivity, and local best-lap persistence.
- Adds a fallback control back to the pre-existing 2D Nightshift game. The existing game ID remains unchanged.
- Adds automated simulation checks for acceleration, braking, steering, off-track penalty, AI movement, lap timing and race completion.

## Verification still required before publication

- CI typecheck and production build on this branch.
- CI GameWave contract and deterministic simulation checks.
- Browser end-to-end playthrough in desktop and mobile viewports.
- Actual physical gamepad testing across supported browser/device combinations.
- WebGL context-loss, low-memory and long-session stability tests.
- Visual review of the 3D scene on real mobile and desktop hardware.
- Per-game hands-on regression of all 23 entries before marking them production-ready.
- Full review of the remaining racing and non-racing reference catalogue.


## Source-level gameplay mechanisms observed

These are findings from reading the implementations, not a substitute for interactive QA. Where the shared source uses Canvas 2D, this table records the mechanism that exists in code; it does not imply modern 3D visuals or commercial-grade completeness.

| Game | Source-level mechanics observed |
|---|---|
| Neon Drift | Canvas 2D survival dodger with deterministic time-based movement and obstacle spawning, difficulty-scaled traffic speeds, three presets, survival scoring, collision elimination, persistent best score, keyboard/touch/controller input, pause/resume/restart, and shared server-authoritative multiplayer state. |
| Orbit Breaker | Canvas 2D brick-breaker with 50-brick levels, durable bricks on later levels, circle/rectangle collision handling, side/top wall rebounds, hit-position paddle angle, lives/respawn, combo scoring, best-score persistence and level progression; keyboard/touch/controller inputs; the same simulation core is used by server-authoritative multiplayer state. |
| Memory Match | Randomized emoji-pair deck; selectable 6/8/12 pair sizes by difficulty; open/matched card state, turn count, matching lock and win detection. |
| Mines | 8×8/10 mines (beginner), 9×9/12 mines (intermediate) and 12×12/30 mines (advanced); neighbour-count grid, safe-first-click placement, recursive empty-cell reveal, flag mode and win/loss state. |
| Number Merge | 4×4/5×5 tile grid by difficulty; 2/4 tile seeding, directional line compaction and merges, score accumulation, 2048 win state and full-board completion logic. |
| Snake | Grid-based snake, interval movement, food generation, growth, self-collision, selectable edge wrap/wall behavior, pause and directional touch buttons. |
| Simon Says | Four-colour sequence, timed light/sound playback, player sequence validation, increasing rounds, difficulty-dependent playback gap and best-round state. |
| Math Challenge | Generated arithmetic questions, multiple-choice answers, score and a 60-second countdown with final result state. |
| Word Scramble | Selected word and shuffled letters, typed answer validation, skip action, progressive initial-letter reveal and solved counter. |
| Capital Cities | Randomized country/capital questions, multiple-choice options, answer feedback and score counter. |
| Typing Test | Difficulty-selected text passages, input capture, elapsed time, words-per-minute and character accuracy calculation. |
| Lane Runner | Canvas 2D continuous loop, left/right player movement, falling obstacle spawn, pass scoring and collision/game-over logic; keyboard and pointer controls with pause/restart. |
| Star Catch | Canvas 2D continuous loop, horizontal basket movement, falling collectibles and bombs, catch/miss logic, score and game-over state. |
| Street Pursuit | Shared road-racer engine configured with traffic, rivals, time/life state, nitro and an active police pursuit system; the enhancement layer adds vehicle/track/mission selection and progression options. |
| Nightshift Racing | Shared road-racer circuit/traffic/rival/nitro loop; the branch adds a separate WebGL 3D three-lap edition with AI rivals and leaves the original Canvas 2D game reachable. |
| Velocity Moto | Shared road-racer engine with motorcycle-specific dimensions/vehicle configuration, traffic, rivals and nitro; original implementation is Canvas 2D. |
| Garden Guardians | Lane-based tower defence with plant placement/upgrades, energy, multiple enemy types, wave progression, periodic boss waves, 20-wave victory and a local checkpoint. Its resume-time checkpoint deletion was removed on this branch; the intentional victory cleanup remains. |
| Battle Forge | 2D player-versus-CPU fighter; health, facing, movement, jump/air state, punch/kick attacks, cooldowns, hit detection, blocking, combo and multi-round win state. |
| World Strikers | Top-down football/arcade sports with three-player teams, nearest-player control, support movement, CPU pressure/shooting, goal detection, match clock, frame-rate-independent ball drag, working keyboard/touch shooting and passing, shot/pass cooldowns, and scoreboard/pitch HUD; 90-second CPU match remains offline. |
| Skybound Adventure | Two-level Canvas 2D platformer with horizontal movement, gravity, platform collision, gem collection, patrolling foes, enemy stomps, lives and flag exits; now includes 160 ms jump buffering, 140 ms coyote time, respawn invulnerability and vertical exit-region validation. |
| Void Frontier | 2D top-down arena shooter with nearest-hostile auto-targeting, projectile collisions, escalating waves, area pulse, three enemy archetypes (fast runner, skimmer, armored brute), hull damage with invulnerability/knockback, wave recovery, kill scoring and visible health/pulse HUD. |
| Grandmaster Canvas | 8×8 chess with legal-move/king-safety checks, check/checkmate/stalemate, castling, en-passant, Q/R/B/N promotion and depth-scaled search AI; source now tracks threefold repetition, 50-move draw, basic insufficient material, halfmove/move state and cancels stale delayed AI moves on New/Mode/Undo. Browser verification of the mount/move/draw/AI lifecycle remains pending. |
| Card Arena | Turn-based card duel against an adaptive CPU; card/effect comparison, element matchup, opponent-pick adaptation based on player history, health and win/loss resolution. |

## What remains unverified for every entry

## Automated launch smoke test (completed 2026-12-25)

The latest GameWave CI run [51788570537](https://github.com/ravaunrichards/GameWave/actions/runs/51788570537) passed the Playwright Chromium launch sweep for all 23 existing entries:
- All 21 migrated legacy game IDs opened through the real `public/legacy/play.html?game=...` player route.
- Every legacy route rendered a game title, populated player interface and at least one canvas or interactive input surface, with no uncaught browser page errors.
- Neon Drift and Orbit Breaker both launched through the normal GameWave library/launcher and created non-zero Canvas 2D drawing surfaces.
- Nightshift Racing 3D passed a separate desktop/mobile Chromium gameplay test: WebGL context and drawing buffer initialized, keyboard throttle accelerated the car, pause/resume worked, classic 2D fallback and return to 3D worked, and emulated mobile touch throttle accelerated the car.

## What remains unverified for every entry

The browser checks prove launch and rendering smoke only. They do not prove every control combination works, every puzzle or match can be completed, every save restores correctly across a fresh session, long-session stability, actual hardware gamepad behavior, or every viewport/device combination. All 23 entries therefore remain **LAUNCH SMOKE PASSED / FULL GAMEPLAY QA NOT COMPLETE**; source inspection or launch success alone does not promote a game to APPROVED or PUBLISHED.

## Orbit Breaker upgrade (branch increment)

- Adds a shared deterministic simulation core used by the standalone Canvas game and the Supabase authoritative multiplayer simulation.
- Fixes edge and collision behavior with ball-radius side/top wall clamping, swept paddle-crossing detection, hit-position paddle angle and circle-to-rectangle brick collision response.
- Adds durable bricks in higher levels, point values by row, combo multiplier, score preservation and a Next Level progression loop.
- Keeps the existing `gamewave.orbitbreaker.best` local best-score key and improves persistence by recording a new best immediately when it is earned.
- Adds pause/resume, restart, touch input, configured keyboard and controller inputs, gamepad rumble, responsive score/level/combo HUD and hit feedback.
- Browser CI now checks paddle movement, pause/resume and touch controls, alongside deterministic simulation and server-side collision/life tests.
- Does not claim online matchmaking or cross-device cloud progression for Orbit Breaker; it reuses the existing host-managed multiplayer game-state path.


## Neon Drift upgrade (branch increment)

- Adds a shared deterministic simulation core used by local browser play and the Supabase server-authoritative game-state function.
- Normalizes movement and scoring to elapsed time rather than render-frame count.
- Uses server timestamps to calculate bounded simulation elapsed time, preventing multiple multiplayer players' input events from multiplying the world speed.
- Generates repeatable obstacles from a deterministic sequence and elapsed-time spawn schedule; supports Rookie, Standard and Expert obstacle-speed presets.
- Preserves per-player alive state and scores in multiplayer; eliminated players cannot continue submitting gameplay input while other players remain active.
- Refreshes the 2D scene into a neon city circuit with perspective track lines, city skyline, glowing traffic hazards, ship outline and survival HUD.
- Adds pause/resume, automatic pause on window blur, restart, saved difficulty preference, responsive touch controls, configured keyboard/gamepad input and rumble on collision.
- Retains the existing `gamewave.neondrift.best` local best-score key.
- Adds deterministic simulation tests and Chromium checks for keyboard movement, touch movement, pause/resume and difficulty selection.


## Latest exact-head verification (2026-12-25)

GitHub Actions run [51800885593](https://github.com/ravaunrichards/GameWave/actions/runs/51800885593) passed on commit `a308cde33cfd75f47036c335350108407aacf4cb`.

- Dependency audit, migration history/materialization, npm integrity tests, TypeScript typecheck and Vite production build passed.
- Supabase `gamewave-state` and `gamewave-broadcast` function typechecks and Deno test suites passed.
- Nightshift Racing 3D desktop WebGL and mobile touch browser tests passed.
- The 21 legacy game routes and both first-party Canvas games passed launch/render smoke tests.
- Neon Drift browser assertions passed: keyboard movement, pause/resume, touchscreen steering and Expert difficulty selection.
- Orbit Breaker browser assertions passed: keyboard paddle movement, pause/resume and touchscreen paddle movement.

This verifies the stated browser paths and tested inputs. It does not constitute full gameplay completion, physical-device validation or approval to publish every current library entry.


## World Strikers upgrade (branch increment)

- Fixes Shoot callback scope and routes both keyboard and touch actions to the same module-level shoot function.
- Adds a Pass action with target selection toward an upfield teammate.
- Adds touch Shoot/Pass buttons and keyboard J/Space and K bindings.
- Uses time-based exponential ball damping, collision cooldowns and a difficulty-scaled CPU attack cooldown to reduce frame-rate and random-call dependence.
- Improves CPU ball pressure/support movement and improves pitch marking/scoreboard rendering.
- Adds canvas telemetry for real ball speed, scores, shots and passes so browser checks verify game state changes.
- Adds Chromium coverage to confirm pause/resume and that actual touch Shoot and Pass actions increment their counters.


## Latest exact-head verification (2026-12-25)

GitHub Actions [run 51801547187](https://github.com/ravaunrichards/GameWave/actions/runs/51801547187) passed on commit `0fbc5ff224146d12e2a43983640e68cca49d6a83`.
- All 23 existing game routes passed Chromium launch/render smoke checks (21 legacy and two first-party games).
- World Strikers: pause/resume passed, touch Shoot incremented the actual `data-shots` counter to 1, and touch Pass incremented `data-passes` to 1.
- Neon Drift: keyboard movement, pause/resume, touch movement and Expert difficulty selection passed.
- Orbit Breaker: keyboard paddle movement, pause/resume and touch paddle movement passed.
- Nightshift Racing 3D: desktop WebGL and mobile touch browser tests passed.
- Dependency audit, migration checks, npm tests, TypeScript, production build, and both Supabase function suites passed.

Browser verification is not a replacement for physical device testing, full match/career completion QA, real gamepad hardware tests or extended stability testing.


## Skybound Adventure upgrade (branch increment)

- Adds buffered jumps and coyote time for more reliable platform controls using keyboard and touch.
- Prevents repeated input from a held jump key/button from retriggering jump state.
- Adds short invulnerability after load/respawn to prevent instant repeated damage.
- Requires the player to enter the visible flag's vertical region as well as pass its X coordinate to complete a level.
- Exposes player X/Y, level, lives and jump count on the running canvas for browser-level state checks.
- Chromium checks verify real horizontal movement, a successful upward jump and pause/resume from the normal legacy game launch page.


## Exact-head verification including World Strikers and Skybound (2026-12-25)

GitHub Actions [run 51802293106](https://github.com/ravaunrichards/GameWave/actions/runs/51802293106) passed on commit `edce8465feea869c67d1360c7553923660fb7a7a`.

- Security audit, 18 migration checks/materialization, npm integrity tests, TypeScript, Vite production build and both Supabase Edge Function typecheck/test suites passed.
- Nightshift Racing 3D passed desktop WebGL and mobile touch browser tests.
- All 21 legacy player routes and both first-party games passed the browser launch/render sweep.
- World Strikers: pause/resume passed, Shoot updated its state counter to 1, and Pass updated its state counter to 1.
- Skybound Adventure: keyboard movement changed player X by 21 px, Space produced a jump (jump counter 1 and player Y moved upward by 44 px), and pause/resume passed.
- Neon Drift: keyboard and touch steering, pause/resume and Expert difficulty selection passed.
- Orbit Breaker: keyboard paddle movement, pause/resume and touch paddle movement passed.

The legacy input harness now reserves Space for game-specific actions and uses P for the global pause shortcut, so platformer jumps and football shooting are no longer intercepted by the pause handler. This evidence is Chromium browser emulation, not physical mobile/gamepad testing or full-match completion for all titles.


## Void Frontier upgrade (branch increment)

- Adds runner, skimmer and brute enemy classes with distinct radius, health and movement speed.
- Adds a player collision-invulnerability period and enemy knockback/separation to prevent repeated per-frame contact damage.
- Scales contact damage by enemy archetype and keeps the area pulse's damage different for armored brutes.
- Adds a short protection window on wave transitions and preserves existing between-wave hull recovery.
- Adds hull/pulse gauges, nebula/starfield presentation, enemy health bars and actual canvas data telemetry for hull, kills, wave, projectile and damage counts.
- Browser CI verifies player movement and actual auto-cannon shot creation on the existing `void` game route.


## Exact-head verification including Void Frontier (2026-12-25)

GitHub Actions [run 51803026995](https://github.com/ravaunrichards/GameWave/actions/runs/51803026995) passed on commit `7bc1047312f040ec6619df18349d4c66cfae4d55`.

- npm security audit, 18-migration verification/materialization, integrity tests, TypeScript, Vite production build and both Supabase Edge Function test suites passed.
- Nightshift Racing 3D passed desktop WebGL and mobile touch browser checks.
- All 21 legacy player routes and both first-party Canvas games passed launch/render smoke checks.
- World Strikers passed pause/resume and actual touch Shoot/Pass state changes (1 shot, 1 pass).
- Skybound Adventure passed running, Space jump (jump count 1, player moved upward 47 px) and pause/resume.
- Void Frontier passed movement (ship X changed 70 px) and automatic cannon firing (1 actual shot).
- Neon Drift passed keyboard/touch movement, pause/resume and Expert difficulty selection.
- Orbit Breaker passed keyboard/touch paddle movement and pause/resume.

These checks verify only the tested browser interactions, not every game mode or every feature. Physical hardware/gamepad testing and full game completion QA remain outstanding.


## Grandmaster Canvas upgrade (branch increment)

- Adds halfmove-clock tracking and the 50-move-rule draw.
- Adds committed position history (board, side, castling rights, en-passant target) and threefold-repetition draws. Hypothetical legal/AI search positions are excluded from committed history.
- Adds basic insufficient-material detection: bare kings, one bishop/knight vs bare king, and same-colour bishop vs bishop with bare kings.
- Keeps checkmate/stalemate precedence before draw checks.
- Fixes asynchronous AI turn lifecycle: timer token + cancellation on New Game, mode switch and Undo; Undo distinguishes pending AI response from completed AI turn.
- Adds Chromium regression coverage for legal/illegal moves, undo/new reset, threefold repetition and stale AI callback cancellation.


## Neon Drift 3D upgrade — active implementation branch (2026-12-31)

- Branch: `feat/neon-drift-3d-upgrade` (Primary GitHub account).
- Preserves the existing Neon Drift 2D survival implementation and its deterministic multiplayer/server-authoritative integration.
- Adds a separate original solo 3D circuit-racing runtime using the browser WebGL API; it does not add a second rendering dependency or external game assets.
- The 3D runtime includes a neon ring circuit, stylized city skyline, chase camera, player vehicle geometry, speed/lap/drift/time HUD, three-lap time-attack progression, drifting score, edge grip penalty, local best-score persistence and selectable paint.
- Inputs include keyboard, touch controls, configured GameWave gamepad steering, standard gamepad trigger throttle/brake and a face-button handbrake mapping. Graphics quality adapts scene detail and render pixel ratio.
- WebGL-unavailable devices are offered the existing 2D game as a fallback. Existing multiplayer sessions continue using the existing server-authoritative 2D mode until a separately designed and verified 3D multiplayer simulation is implemented.
- Automated source-contract checks are registered in the normal `npm test` command. CI typecheck, production build, browser gameplay, mobile hardware, WebGL context-loss and actual controller testing are not yet certified until the branch checks and device matrix complete.
- No TIKORA database migration, Supabase project, LiveKit project, production secret or external provider configuration is changed by this game-only increment.

- Garage expansion: selectable Street Coupe, GT Sport and Drift Spec body profiles; persistent paint, vehicle, race-mode and tuning settings; Sprint (1 lap), Circuit (3 laps) and Endurance (5 laps) race lengths; staged engine, handling and drift upgrades feed directly into the deterministic physics tuning.

- Latest exact-head automated verification: GameWave CI run 667 and TIKORA Integration Contract run 214 passed on implementation head `170d137fc8090a5d2063e49d568884e309c1a29d`. The complete 23-title browser launch regression passed, including Void Frontier keyboard movement and auto-fire. Physical device/controller and production release acceptance remain outstanding; see the current Neon Drift section in `docs/DELIVERY_CHECKLIST.md`.

- Procedural audio: browser-native synthesized engine revs track vehicle speed and synthesized tire-slip sound rises during controlled drifts; the player can mute/enable audio. Audio begins only after a user gesture and uses no bundled copyrighted music or recordings.
