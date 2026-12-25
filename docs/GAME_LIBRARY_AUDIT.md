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
