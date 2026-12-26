# GameWave 3D Engine, Asset and Licensing Policy

**Review date:** 2026-12-25  
**Applies to:** GameWave's 3D game portfolio, including the Nightshift Racing vertical slice.

## Existing architecture assessment

The existing GameWave app is a React/Vite application with first-party Canvas 2D games, migrated Canvas-based games, Supabase-backed gameplay services, controller input, multiplayer rooms and LiveKit broadcasting. The package does not currently include a dedicated scene engine or a 3D physics engine.

The current Nightshift Racing 3D vertical slice uses a small, original WebGL 1 renderer and procedural blockout geometry. It proves the existing game ID can host a 3D game loop without introducing an external dependency, but it is not the intended final technology for a photorealistic, asset-rich game.

## Recommended evolution path

| Capability | Candidate | Reason / gate |
|---|---|---|
| Web 3D scene runtime | Three.js | Scene graph, cameras, lights, materials, loaders and browser integration; test bundle size and mobile GPU performance before adoption. |
| Character/vehicle asset interchange | glTF 2.0 / GLB | Suitable transmission format for meshes, materials, textures, cameras, lights and animation. |
| DCC authoring | Blender | Author, rig, bake, optimize and export original or licensed game assets to glTF/GLB. |
| Vehicle physics | Evaluate Rapier 3D or an equivalent maintained physics engine | Must be benchmarked against actual vehicle requirements and browser/device performance; the current arcade model is not simulation-grade. |
| Character animation | glTF skeletal animation plus a suitable runtime animation mixer | Requires licensed/original rigs, clips, retargeting tests, blending and mobile performance verification. |
| Lighting and materials | Three.js physically-based materials with authored environment maps | Requires calibrated PBR assets, normal/roughness/metalness maps, tone mapping and real-device visual review. |
| Optional high-end rendering | WebGPU only as a progressive enhancement | Do not make WebGPU mandatory; retain a supported fallback on browsers/devices without it. |

No external engine dependency is added by this PR. The current branch's standalone WebGL renderer is deliberately scoped as a vertical slice and an interim fallback.

## Asset research sources and license findings

### Poly Haven

- Official asset library: https://polyhaven.com/
- Official license: https://polyhaven.com/license
- The publisher states all assets (HDRIs, textures and 3D models) are CC0, with commercial use, modification and redistribution permitted without attribution. Keep a copy of the relevant license and asset-specific source record at acquisition time; re-check the current terms and file details before each import.
- Appropriate uses: original track environments, road surfaces, concrete, asphalt, vegetation, sky lighting, buildings, rocks and other generic environment material.
- Do not use it as a source for copying a proprietary vehicle brand design, protected character or game map.

### ambientCG

- Official library: https://ambientcg.com/
- Official license: https://docs.ambientcg.com/license/
- The publisher states its downloadable assets are CC0 1.0 Universal, including commercial use and inclusion of raw files in a game project without attribution.
- Appropriate uses: PBR asphalt, concrete, metal, glass, ground, sand, rock, vegetation and weathered surface materials.
- Re-check the asset page and license at acquisition time and preserve the source identifier and file checksum.

### Blender glTF 2.0 exporter

- Official manual: https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html
- The manual documents export support for meshes, Principled BSDF materials, textures, cameras, punctual lights, extensions and animation.
- Use GLB for packed runtime delivery when suitable; keep source blend files and provenance separately from runtime builds.

### WebGL performance and reliability

- MDN WebGL best practices: https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices
- Follow the guidance on shader/resource cleanup, runtime/memory optimization, GPU texture formats and compatibility.
- Explicitly test WebGL context loss, out-of-memory behavior, mobile texture limits and browser performance. The current Nightshift slice has a context-loss notice, but it does not yet have a full context-recovery/rebuild implementation.

## Required per-asset provenance

No third-party asset is approved for installation solely because its website is free. Each imported asset must have an immutable record with:

- GameWave asset ID, associated game and intended scene/use.
- Asset title, creator, original file name and source page URL.
- Provider and provider asset identifier.
- Exact license name/version and the license text or archived URL at acquisition.
- Commercial use, modification, redistribution, attribution and any usage restrictions.
- Download date, file format, dimensions/texture resolution, size and SHA-256.
- Original source path, optimized runtime path and optimization settings.
- Importer/version, conversion history, reviewer and approval state.

Use the status flow: Discovered → License pending → License approved → Acquired → Validated → Catalogued → Installed → In-game tested → Published. A failed or unverified license remains blocked.

## No-copying boundary

Game references are used to study mechanics, controls, quality and accessibility. Do not import game binaries, game archives, extracted commercial models, maps, textures, audio, music, cinematics, characters, proprietary trade dress or other protected content without an explicit license from the rights holder. Create original GameWave designs and use openly licensed generic assets for environments.

## Current acquisition status

No external 3D models, texture sets, HDRIs, animation clips, sound recordings or commercial assets were downloaded or added in the Nightshift Racing vertical slice. Its current meshes are original procedural blockout geometry. Therefore, no asset in this increment is being represented as photorealistic or as an acquired/licensed asset. The next visual-quality milestone is to validate a Three.js + GLB pipeline and acquire individual CC0 assets with complete provenance before integration.
