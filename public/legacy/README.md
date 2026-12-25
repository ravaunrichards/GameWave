# GameWave individual game modules

This folder contains the original first-party game engines migrated from TIKORA Academy. They are loaded through the single GameWave Game Library. Each game is represented by its own GameWave library card and has a direct playable launch route at `/legacy/play.html?game={gameId}`.

## Migrated game engines

- `game-center.js` — original solo puzzle, arcade and brain-game engines.
- `game-center-plus.js` — Lane Runner and Star Catch.
- `game-center-expansion.js` — expanded racing, strategy, fighting, sports, platform, shooter, chess and card-game engines.
- `chcn-game-upgrade.js` — shared game systems, guides and gameplay upgrades.

The GameWave React library owns all game discovery, card presentation and selection. The old grouped legacy lobby is retired; these files remain as game engines only. The Academy keeps course quizzes and formal learning assessments.

## Progress preservation

The unified GameWave library must preserve existing local player saves, best scores, recent-game history and favourites. Do not clear legacy keys during application startup or migration. Garden Guardians must also retain its checkpoint after resume; only its intentional completed-victory cleanup may remove that game save. If a future save-format migration is necessary, make a versioned, non-destructive copy, validate the migrated record, and retain the original key until rollback is no longer required. The new 3D Nightshift Racing vertical slice stores its best lap under a separate versioned GameWave key and does not overwrite the original legacy racing records.
