# GameWave Classic Game Library

This folder contains the migrated first-party legacy game collection, now served by the GameWave application at `/legacy/`.

## Migrated source files

- `game-center.js` — original offline game engine and foundational games.
- `game-center-plus.js` — additional arcade/action games and category filters.
- `game-center-expansion.js` — expanded original game catalogue and runtimes.
- `chcn-game-upgrade.js` — shared game systems, guides, achievements and gameplay upgrades.

The collection originated in `ravaunrichards/Tikora-Academy` on branch `feat/move-academy-games-to-gamewave`, and was staged in `ravaunrichards/Tikora/public/gamewave/legacy/`. The files are copied without rewriting their game engines. The Academy keeps course quizzes, knowledge checks and assessments; these are educational assessment features, not standalone entertainment games.

The collection is first-party browser code and is launched from the GameWave Game Library. The static legacy lobby is intentionally isolated from the React GameWave shell so its original DOM-based runtimes remain compatible.
