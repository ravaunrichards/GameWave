# Premium GameWave cover art and launch-control implementation

## Scope and current truth

The catalogue contains 23 game entries. This branch makes the cover/PLAY action and trailing arrow two separate, accessible buttons. Both call the same card-local launch callback, which selects the clicked game, enters the library gameplay view and increments the launch instance. Existing game IDs, launch dispatch, legacy save data and gameplay runtimes are preserved.

**Realistic cover-art status:** the current `GameCoverArtwork.tsx` still contains hand-authored SVG/vector scenes. The production 3D asset manifest at `public/assets/3d/asset-manifest.json` is currently empty. Therefore this branch does not claim that photorealistic 3D cover images have been generated or installed. The real-asset conversion is a separate asset-acquisition and integration gate; do not relabel SVG art as photorealistic 3D.

## Required individual cover subjects

Each image must be original, title-matched, cinematic 3D key art, 16:9, with no copied third-party logos, copyrighted character likenesses, screenshots, or proprietary textures. Overlay the game title and genre in the UI rather than asking the image generator to render lettering.

| Game ID | Game | Cover direction |
|---|---|---|
| neon-drift | Neon Drift | Photorealistic tuned street sports car drifting through a neon-lit wet city circuit at night; tire smoke, reflections and motion lighting. |
| orbit-breaker | Orbit Breaker | High-detail sci-fi orbital arena, fractured asteroid field, glowing planet and energy projectile action. |
| migrated-memory | Memory Match | Premium tabletop scene with paired embossed memory tiles/cards, tactile materials and dramatic studio lighting. |
| migrated-mines | Mines | Cinematic tactical puzzle board with metallic grid tiles, one revealed mine and safe numbered cells; no real explosives depiction. |
| migrated-merge | Number Merge | Sculpted luminous numbered cubes/tiles merging on a premium dark puzzle surface. |
| migrated-snake | Snake | Detailed stylized 3D serpent winding through a glowing arcade arena toward collectible fruit. |
| migrated-simon | Simon Says | Four glossy illuminated color pads in a premium circular memory-game console. |
| migrated-math | Math Challenge | Floating dimensional numerals and arithmetic symbols over a polished futuristic learning arena. |
| migrated-scramble | Word Scramble | Physical letter tiles scattered and arranged across a richly textured word-puzzle tabletop. |
| migrated-capitals | Capital Cities | Illuminated 3D globe with miniature landmark silhouettes and a premium atlas environment. |
| migrated-typing | Typing Test | High-end mechanical keyboard with a highlighted key sequence, crisp keycaps and desk lighting. |
| migrated-runner | Lane Runner | Dynamic runner sprinting through a multi-lane futuristic obstacle course. |
| migrated-catch | Star Catch | Bright dimensional stars and a catching basket in a vibrant arcade environment. |
| migrated-pursuit | Street Pursuit | Original performance car racing through a cinematic urban pursuit scene; no police insignia or real brand logos. |
| migrated-nightshift | Nightshift Racing | Premium racing coupe on a floodlit night circuit with pit lights, track reflections and realistic tire detail. |
| migrated-moto | Velocity Moto | Detailed sport motorcycle leaning into a high-speed mountain/city road corner. |
| migrated-garden | Garden Guardians | Original charming garden defenders protecting a lush fortified garden from fantastical creatures; do not copy Plants vs. Zombies characters or art. |
| migrated-forge | Battle Forge | Original armored fantasy combatants in a dramatic forge arena, sparks, steel and cinematic environment. |
| migrated-strikers | World Strikers | Professional football action in a packed stadium, ball, pitch and floodlights; no club crests or player likenesses. |
| migrated-skybound | Skybound Adventure | Adventurer leaping between floating islands above clouds, rich atmospheric depth and fantasy architecture. |
| migrated-void | Void Frontier | Original sci-fi pilot/spacecraft facing hostile alien machines in a detailed space arena. |
| migrated-chess | Grandmaster Canvas | Premium carved chess pieces on a dramatic tournament board, shallow depth of field and rich wood/stone materials. |
| migrated-cards | Card Arena | Cinematic strategic card duel with original fantasy card faces, layered cards and premium tabletop lighting. |

## Asset acceptance and provenance

- Store each final image at `public/assets/game-covers/{game-id}.webp`; use 16:9, WebP, responsive dimensions and optimized file sizes.
- Use only original generated art or assets whose exact license explicitly permits commercial use, modification and redistribution.
- Record provider/creator, exact source URL, license name/URL, rights status, acquisition date and SHA-256 in an asset provenance record before publishing.
- Keep proprietary GTA, Need for Speed, Halo and Plants vs. Zombies materials as reference-only unless separate redistribution rights are verified. Do not bundle copied game files or logos into the public library.
- Do not add an asset to the production 3D manifest as installed/published until the binary exists, its dimensions/format are validated, provenance is approved and the image has been visually reviewed against its named game.
- Keep title, genre and play affordance as accessible HTML overlays, not rasterized into the cover image.

## Verification

The `check-game-card-launch-controls.mjs` test checks all 23 catalogue entries and asserts that both independent launch controls remain wired to the selected card's launch callback. Browser testing must still confirm that each control opens the correct game on Android and desktop. The current branch does not claim production image assets or live deployment until those checks are run.
