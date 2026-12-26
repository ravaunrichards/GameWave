# GameWave 3D asset intake

This folder is the controlled runtime intake location for original or properly licensed 3D assets.

## Before adding a file

1. Confirm the asset is original GameWave work or its license explicitly permits intended commercial game use.
2. Capture source page, creator, provider asset ID, exact license/version and archived license evidence.
3. Record commercial use, modification, redistribution and attribution requirements.
4. Keep editable source (for example, a Blender .blend project) in approved source-art storage; runtime GLB files belong in `models/`.
5. Optimize and validate the GLB; record SHA-256, dimensions, triangle count, texture sizes, importer/exporter versions and reviewer.
6. Add a complete record to `asset-manifest.json` and run `npm test` before installing the asset into a game.
7. Do not mark an asset installed or published until checked in its target scene on supported devices.

## Runtime path rules

- Runtime assets must live below `/assets/3d/`.
- Prefer self-contained GLB for delivery; keep source files and raw downloads out of public runtime directories.
- Do not commit secrets, account tokens, private source archives or files without redistribution rights.
- No proprietary models, textures, vehicles, characters, maps, roads, music, sounds or animations may be extracted from GTA, Need for Speed, Plants vs. Zombies, Halo or other commercial game files without explicit rights-holder permission.

## Status values

`discovered` → `license-pending` → `license-approved` → `acquired` → `validated` → `catalogued` → `installed` → `in-game-tested` → `published`.

A manifest entry is evidence tracking, not a substitute for the actual license or legal review. An empty manifest means no external asset has been approved or imported yet.
