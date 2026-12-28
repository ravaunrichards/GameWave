# GameWave cover artwork and page navigation

## Matched cover artwork

Every GameWave library entry now has a dedicated original vector cover scene keyed to its stable game ID. The artwork is a 16:9 composition with the correct genre subject: racing cars and circuits, motorcycle racing, puzzle/card/chess boards, arcade objects, plants and garden defence, fighting silhouettes, football, floating platforms, and science-fiction craft. Each card includes an accessible title-matched label.

The cover scenes are authored in `src/components/GameCoverArtwork.tsx` as inline SVG. There is no shared generic controller image and no remote image dependency, so covers remain deterministic, load immediately and cannot accidentally point to another game's URL.

## Supplied reference repositories and rights

The `Games_References` rights register identifies proprietary GTA and Plants vs. Zombies media as external-reference-only and records no verified commercial redistribution permission. The Need for Speed and GTA reference repositories are therefore used as subject/design research, not as sources for copying proprietary logos, screenshots, characters, textures or models into a public build. The safe supported alternative is original GameWave artwork that matches each game's name and genre.

## Launch experience

- Featured and library cards launch immediately when the user taps the cover.
- The selected game takes over the play surface; the other cards, side navigation and workspace toolbar are removed from the active screen.
- Existing first-party React game components and each migrated game's ID-specific legacy runtime are preserved.
- The game toolbar provides Exit, Controls, Restart, Windowed/Expand and native Full Screen controls.
- Exit returns to the Game Library; the user can start a different game from its own cover.

## Navigation and page layout

The sidebar is organized into collapsible Discover & Play, Community, Creator Studio and System categories. Each item continues to open its own page. Embedded GameWave uses document-level page flow rather than a nested fixed-height scroll container. Layout Studio gets a dedicated full-height responsive workspace and switches to a single-column arrangement on smaller screens.

## Verification added

- Static checks assert all 23 stable game IDs have a distinct original cover scene.
- Browser checks audit all 23 covers, click-to-launch behavior for all 23 game entries, the absence of other cards during gameplay, windowed-size restore/expand and navigation into/out of Layout Studio.
