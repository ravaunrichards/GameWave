# Cross-Repository Game and 3D Asset Audit

**Status:** Preliminary inventory; not an asset import, licence approval, or production acceptance record.  
**Audit date:** 2026-12-29  
**Target:** GameWave standalone and the GameWave feature integrated into TIKORA.

## Architecture requirements

- GameWave remains independently accessible and deployable.
- TIKORA embeds the same GameWave product and catalogue using the existing TIKORA identity/profile/admin and shared streaming infrastructure.
- Maintain one canonical asset identity and content hash for each identical file. Projects should reference canonical assets rather than copy duplicates.
- Keep original source/reference files separate from optimized runtime assets and original GameWave replacements.
- Do not add Render services, separate identity systems, or separate LiveKit projects merely to support this catalogue.

## Repositories discovered

The GitHub account inventory returned 71 repositories. Relevant candidates include:

| Repository | Potential GameWave use | Audit notes |
|---|---|---|
| GameWave | Runtime, game catalogue, existing gameplay and engine policy | Existing platform source |
| Games_References | Cross-game reference library | 4,436 tracked files; tree inspected |
| GTA-Vice-City | City/world, vehicle and mission design references | 239 tracked files; no licence file found in tree |
| GTA-San-Andreas-With-cheat-crack | Open-world systems and controls research | 303 tracked files; contains cracked/proprietary game material; do not redistribute |
| Halo | Sci-fi combat, multiplayer and equipment design references | 79 tracked files |
| Need-for-Speed-Most-Wanted | Racing, vehicles, tuning and pursuit references | 1,423 tracked files |
| Tikora_Cars | Vehicle collection and car source material | 313 tracked files |
| Tikora_Original_Assets | TIKORA-owned original asset candidates | 148 tracked files; includes GLB and Blender source |
| Plants-vs.-Zombies | Strategy mechanics and presentation references | 445 tracked files |
| Premium-3D-icon-library | Interface and HUD assets | 92 tracked files |
| Tikora_Themes | Theme and 3D emblem resources | 177 tracked files; includes GLTF |
| PixelWave_Materials | Potential reusable visual/media material | 1,303 tracked files; includes DAE, JPG and PNG |
| Tikora_Studio_Materials | Tooling/reference material | 694 tracked files; includes locale PAK files; not assumed to be game assets |
| Tikora-UI-UX-References | UI and interaction references | 1,460 tracked files, predominantly image references |
| Tikora_Media_Player | Media/player interface reference material | 599 tracked files |
| Tikora-Phone-Broadcast | Capture and broadcast integration reference | Candidate for GameWave broadcast UX |
| MeetWave | Existing TIKORA meeting/guest integration patterns | Reuse only where technically compatible |

Additional repositories discovered for possible review include TIKORA characters, themes, wallpapers, sounds, controls, studio materials, LenseWave materials, PixelWave, TIKORA social/media references, and the authentication, database, API, security, streaming, co-host, and multi-guest reference repositories.

Some repositories are empty or have no Git tree on their default branch. A missing tree is not evidence that no files exist elsewhere (for example, in releases, LFS, branches, or external storage).

## Duplicate findings

A SHA-based comparison across the nine game/asset repositories inspected in the initial comparison found **316 groups of identical Git blob contents** across repositories. The largest repeated set was **237 identical-content groups shared by Need-for-Speed-Most-Wanted and Tikora_Cars**.

These are exact Git blob matches, not semantic or visually similar assets. The findings must be revalidated against file paths, licensing and actual runtime requirements before deduplication. Never delete source files from their original repositories as part of GameWave deduplication.

## Confirmed original 3D asset candidates

The TIKORA Original Assets repository contains original GLB and Blender source pairs, including:

- `assets/gamewave/gamewave-holographic-controller/prototype/model.glb`
- `assets/gamewave/gamewave-holographic-controller/prototype/source.blend`
- `assets/creator-studio/generated/studio-room/tikora-studio-room.glb`
- `assets/creator-studio/generated/studio-room/tikora-studio-room.blend`

The repository also contains GLB/Blend pairs for other TIKORA product areas. Only assets specifically approved for GameWave should be added to the GameWave runtime.

Tikora_Themes contains `assets/3d/models/tikora-prism-emblem-v1.gltf`.

## Runtime asset pipeline requirements

For each candidate asset, record:
- Stable asset ID, source repository, source path, source commit and SHA-256.
- File type, size, dimensions, polygon/vertex count, material and texture dependencies.
- Animation/skeleton/rig metadata and scale/orientation.
- Licence, attribution, permitted modification and redistribution scope.
- Canonical storage path and every project reference.
- Conversion/export settings, LODs, collision meshes and optimized runtime variants.
- Device/performance validation status.

Prefer GLB/glTF for supported runtime models; preserve Blender and original source formats separately. Validate model integrity, textures, materials, animations, collision, performance and mobile GPU compatibility before marking assets production-ready.

## Rights and safety rules

- Repository presence or user access does not establish ownership or a redistribution licence.
- Do not package Rockstar, Microsoft/Halo, EA/Need for Speed, or PopCap proprietary game data, executables, music, textures, maps, characters or models in public GameWave builds without explicit rights.
- Cracked executables, DRM bypasses, keygens and unauthorized modifications must not be used or redistributed.
- Use permitted source materials as private research/reference where lawful; implement original GameWave code, worlds, characters, vehicles, audio and effects or use assets with suitable licences.
- Retain attribution and licence records. Quarantine files with unclear rights from public/runtime bundles.

## Audit limitations and outstanding verification

This preliminary pass enumerated all 71 repositories visible to the linked account and inspected the default-branch recursive trees for the candidate set. It did not download binary assets, inspect every branch, release, Git LFS object, submodule or external storage location, parse every proprietary game archive, validate every licence, or run a local asset conversion/build pipeline.

The previous local development-machine workflow was unavailable because its monthly quota was exhausted, and the execution container could not resolve GitHub. Therefore no binary import, conversion, runtime integration, device benchmark, production deployment, or game-specific acceptance test is claimed by this document.

This inventory is a starting register for a rights-aware, duplicate-conscious asset pipeline. It is not a claim that the full GameWave asset library or any listed game has been implemented.
