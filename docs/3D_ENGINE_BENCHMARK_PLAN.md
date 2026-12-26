# GameWave shared 3D engine benchmark and adoption gate

**Status:** benchmark harness implemented; production engine selection remains pending measured device results.  
**Scope:** standalone and TIKORA-embedded GameWave games.  
**Non-goal:** replacing the working Nightshift WebGL slice before a measured migration decision.

## Current baseline

- React 18 + Vite 6 application.
- Nightshift Racing has a custom WebGL 1 renderer and procedural blockout geometry.
- Remaining migrated catalogue is primarily Canvas 2D.
- No dedicated 3D scene engine or 3D physics dependency is installed in the production application.
- Existing game IDs, saves, controllers, multiplayer, Supabase and LiveKit paths must remain intact.

## Candidates

| Candidate | Strengths to measure | Risks / questions |
|---|---|---|
| Three.js | Scene graph, cameras, lights, materials, glTF/GLB loading, animation mixers and React/Vite integration | Renderer lifecycle is application-owned; physics is separate; bundle and mobile GPU cost need measurement |
| Babylon.js | Integrated scene tooling, glTF support, animation, physics integration options and WebGPU/WebGL paths | Larger feature surface; bundle/runtime cost and low-end mobile performance need measurement |
| Existing custom WebGL | Small dependency footprint, direct control and already proven in Nightshift | Scene graph, GLB import, animation, material systems, asset lifecycle and tooling must be built and maintained by GameWave |

**Working hypothesis:** Three.js is the leading candidate because the immediate requirement is a portable glTF/GLB scene pipeline and maintainable React/Vite integration. This is not an adoption decision until benchmark gates pass.

## Required production-representative benchmark scene

The harness now generates an original high-density geometry fixture for the two principal mesh loads. It is a geometry/load stress fixture, not finished game art. Remaining release-scene gates are:

- one 100 m x 100 m environment tile with original geometry;
- one 50,240-triangle vehicle-like test mesh and one 20,000-triangle skinned character-like mesh;
- four verified 2K PBR texture sets and one 2K environment map, plus instanced props;
- one directional light, one environment light and controlled shadow quality;
- a third-person camera, moving object, skeletal animation and repeatable GLB load/unload cycles;
- identical render resolution, camera, quality settings and device/browser conditions.

## Device and acceptance matrix

Test actual hardware, not only desktop emulation:

- low-end Android: target sustained 30 FPS at low preset;
- mid-range Android: target sustained 45 FPS at balanced preset;
- flagship Android: target sustained 60 FPS at balanced/high preset;
- desktop Chrome/Edge: target sustained 60 FPS at 1080p;
- iOS Safari: target stable 30 FPS on supported devices and graceful fallback where WebGL is limited.

Record median and 95th-percentile frame time, startup-to-first-frame, GLB parse/load and GPU-upload observations where measurable, JS + GPU memory observations, compressed bundle contribution, context-loss behavior, thermal throttling after a 15-minute run, battery impact where measurable, and crash/error rate.

A candidate fails if it causes unrecoverable context loss, unbounded resource growth across 20 load/unload cycles, input regressions, or unacceptable low-end Android startup/performance. Synthetic browser CI FPS is not a substitute for device measurements.

## Runtime contract required before adoption

Every engine adapter must expose:

- `mount(canvas, options)`, `resize(width, height, pixelRatio)`, `pause()`, `resume()`, `setQuality(profile)`, `loadScene(assetId)`, `unloadScene()` and `dispose()`;
- one frame-loop owner and deterministic cleanup of GPU resources, listeners, observers and animation handles;
- input supplied through the existing GameWave input abstraction;
- lifecycle states: loading, ready, running, paused, recovering, failed and disposed;
- capability detection and readable fallback; WebGPU remains optional;
- game state and persistence outside the renderer so migration cannot reset saves or progression.

## Decision gate

1. Keep the asset provenance manifest and validator in CI before importing third-party models.
2. Complete a production-representative benchmark scene for each candidate without changing existing game routes.
3. Run automated desktop/mobile browser smoke and the real-device matrix above.
4. Publish raw measurements, device/browser versions and bundle analysis.
5. Select an engine only when critical devices meet minimum thresholds. If no candidate passes, optimize or retain current WebGL fallback.
6. Only then add the chosen engine as a pinned production dependency and migrate Nightshift behind a reversible feature flag.

## Asset and IP rules

Use original GameWave designs or assets with verified commercial-use rights. Every imported model, texture, animation, HDRI, audio or VFX item needs immutable provenance and a checksum. Do not extract models, roads, maps, vehicles, sounds or files from commercial game archives or protected applications.

## Current decision

- Asset provenance manifest and validator: present; validator runs as part of the repository test suite. The manifest currently contains no approved imported assets.
- Three.js: preferred benchmark candidate, not adopted in production.
- Babylon.js: comparison candidate.
- Custom WebGL: retained as current Nightshift fallback.
- Physics: evaluate Rapier 3D only after rendering benchmark; no physics dependency approved.
- GLB: approved interchange target for original/licensed runtime assets.
- Blender: recommended authoring/export tool; preserve editable source and export settings separately from runtime files.

## Implemented isolated comparison harness

A non-production browser harness is available at `/benchmarks/3d-engine.html` when the Vite app is served. It loads pinned Three.js 0.180.0 or Babylon.js 7.54.3 modules from jsDelivr on demand; neither engine is added to the production application bundle.

The harness:

- generates one original, self-contained glTF 2.0 binary fixture in code, containing a vehicle proxy and a two-joint skinned character proxy with a transform animation;
- passes the same fixture bytes to both candidates;
- performs 20 sequential parse/load and unload/dispose cycles per candidate and reports average cycle time;
- compares a matched procedural instance workload with fixed camera framing and equivalent instance counts (Three.js `InstancedMesh` versus Babylon.js thin instances);
- reports startup-to-first-frame, average sampled FPS and p95 sampled frame time for a 20-second sample;
- explicitly disposes the selected engine and its benchmark resources.

The generated fixture now contains 50,240 vehicle-like triangles, 20,000 skinned-character-like triangles, normals, UVs, two PBR material definitions, a two-joint skin and transform animation. It is not finished game art or a production-quality character rig. The cycle metric measures the harness's parse/load/dispose cycle; it is not a GPU-memory profiler and does not establish GPU upload cost, leak freedom or long-session stability. The current scene now includes the target vehicle/character triangle counts and two PBR material definitions. Four 2K texture sets, a 2K environment map, GLB environment props, controlled shadow-quality sweeps and production art remain outstanding.

Use `docs/3D_DEVICE_BENCHMARK_RUNBOOK.md` for repeatable physical-device measurements. Run both candidates separately at each quality preset on the same device, browser, viewport and power mode. Save the results with device model, OS/browser version, quality, date, and any thermal or battery observations. Do not use the harness output alone to approve an engine. The physical-device matrix and production-representative scene remain mandatory.


## Procedural PBR and environment fixture

The isolated benchmark now generates four deterministic 2048×2048 material sets locally in the browser. Each set contains base-colour, tangent-space normal-style, and packed occlusion/roughness/metallic canvases. A procedural 2048×1024 equirectangular environment canvas is also generated without external downloads. Three.js uses CanvasTexture maps and an equirectangular scene environment; Babylon.js uses DynamicTexture maps and an equirectangular reflection texture. Four material props are added to both candidate scenes, and the loaded vehicle/character meshes receive matching material variants. The Three.js scene enables a 1024×1024 directional shadow map.

These are deterministic procedural benchmark textures, not scanned or artist-authored production materials. The normal and packed ORM canvases are synthetic test patterns, not validated physically based surface scans. The environment is a generated gradient/skyline canvas, not a photographic HDRI or measured lighting environment. Texture memory, GPU upload, shadow performance and visual parity still require actual device profiling. The current harness creates all four sets on each run; low-memory device testing must determine whether this needs lazy allocation or smaller presets.
