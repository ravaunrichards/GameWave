# GameWave individual game modules

This folder contains the original first-party game engines migrated from TIKORA Academy. They are loaded through the single GameWave Game Library. Each game is represented by its own GameWave library card and has a direct playable launch route at `/legacy/play.html?game={gameId}`.

## Migrated game engines

- `game-center.js` — original solo puzzle, arcade and brain-game engines.
- `game-center-plus.js` — Lane Runner and Star Catch.
- `game-center-expansion.js` — expanded racing, strategy, fighting, sports, platform, shooter, chess and card-game engines.
- `chcn-game-upgrade.js` — shared game systems, guides and gameplay upgrades.

The GameWave React library owns all game discovery, card presentation and selection. The old grouped legacy lobby is retired; these files remain as game engines only. The Academy keeps course quizzes and formal learning assessments.

## Progress reset

On first load of the unified GameWave library, the client clears the previous migrated-game best-score keys, saved sessions and old recent/favourite game records once. New games start with a clean score of zero. Per-player settings are preserved.
