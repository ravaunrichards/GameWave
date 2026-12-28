# GameWave 3D engine device benchmark runbook

**Purpose:** collect repeatable evidence before selecting a renderer for standalone or TIKORA-embedded GameWave.  
**Current state:** an isolated browser harness compares matched procedural rendering and a shared generated GLB lifecycle fixture. It is not the full production-representative release benchmark. No engine is selected or approved.

## Device inventory and capability report

Start at `/benchmarks/device-compatibility.html` on every physical device before engine benchmarking. Enter the exact model and OS version (the browser may deliberately hide these), run the local capability check, and save the JSON report with the test record. The report checks WebGL 1/2, WebGPU exposure, WebRTC, camera/microphone, screen capture, Gamepad, Web Audio, fullscreen, pointer lock, orientation, touch, battery and network APIs. It does not transmit telemetry. API detection is not device certification; permissions, actual device behavior and sustained performance must still be tested.

The target device families are iPhone/iPad, Android phones/tablets across Samsung, Google, OnePlus, Xiaomi/Redmi, Motorola, Oppo, Vivo and Sony, Windows PCs, Apple Silicon/Intel Macs, Steam Deck, ROG Ally, Legion Go, Chromebooks and Linux computers. Do not claim every model is supported based only on a family label: record the exact model, chipset where known, OS and browser combination, then test that combination. Use adaptive quality and capability fallbacks for models that differ within a family.

## Runtime graphics profiles

The in-game graphics selector is shared across supported native GameWave games and offers Auto, Low, Balanced and High. Auto starts from conservative browser-exposed capability hints (hardware concurrency, exposed device memory, data-saver preference, reduced-motion preference and viewport class), then samples visible-tab animation frame rate and adjusts one preset at a time with hysteresis. It does not infer or certify an exact phone model when the browser hides that information. Users can override Auto at any time; the selected mode is stored locally on that device.

Low reduces the Nightshift WebGL framebuffer scale, scenery instances, glow and decorative detail; it also reduces canvas-game glows, building-window detail and decorative trails. Balanced uses an intermediate framebuffer scale and scenery/detail budget. High uses the largest configured framebuffer scale and complete supported scenery/effects. Auto only changes rendering workload; it must not change physics delta, simulation speed, game rules, multiplayer state, controller mapping or saved progress. Legacy games hosted in isolated iframes retain their own graphics settings until they expose the GameWave quality bridge.

The profile is a best-effort runtime adaptation, not a promise of a fixed FPS or an all-device certification. Keep recording exact model/OS/browser combinations and physical thermal results as described below.

## Before each run

Record the exact device model, chipset where known, OS version, browser and version, viewport dimensions, display refresh rate, battery percentage, power mode, battery saver state, network state, date/time and ambient/thermal conditions. Use the same device and conditions for both engines. Close unrelated apps and avoid charging during comparative runs where practical.

Serve the GameWave Vite app over HTTPS or localhost, run `/benchmarks/device-compatibility.html`, then open `/benchmarks/3d-engine.html`. CDN access to the pinned engine versions is required. Confirm WebGL is available. Do not compare results from different devices or browsers as if they were a controlled A/B test.

## Procedure

For each device and each quality preset (Low, Balanced, High):

1. Reload the page and wait until the browser is idle.
2. Run Three.js once; allow the built-in warm-up and complete the 20-second sample.
3. Record average FPS, p95 sampled frame time, startup-to-first-frame and average GLB load/unload cycle time.
4. Stop and release the engine; reload the page before the next candidate to reduce cache and thermal-order effects.
5. Run Babylon.js under the same conditions and record the same values.
6. Repeat the A/B pair at least three times. Alternate which engine runs first across repetitions.
7. On the selected device, repeat sustained gameplay observation for 15 minutes at the intended quality preset. Record throttling, battery change, crashes, context loss, visual defects and input responsiveness.

## What the current harness measures

The harness generates one original, self-contained glTF 2.0 binary fixture in code and passes the same bytes to both engines. It contains 50,240 vehicle-like triangles and 20,000 character-like triangles with normals, UVs, two PBR material definitions, a two-joint skin and transform animation. It is a high-density geometry/load stress fixture, not finished game art or a production-quality rig.

Each engine performs 20 sequential GLB parse/load and unload/dispose cycles and reports average cycle time. Three.js uses `GLTFLoader`; Babylon.js uses its glTF loader and asset containers. The matched procedural workload uses Three.js `InstancedMesh` and Babylon.js thin instances with fixed camera framing. The frame sample is 20 seconds.

The cycle timing is not a GPU-memory profiler and does not independently prove GPU upload cost, memory stability or absence of leaks. The page also displays a deterministic RGBA8 canvas-backing estimate for the current synthetic PBR maps: 192 MiB for twelve 2048² material maps plus 8 MiB for the 2048×1024 environment map (200 MiB total). This is a planning estimate, not measured GPU allocation; it excludes mipmaps, depth/shadow buffers, geometry, driver overhead and duplicate CPU/GPU copies. WebGL context loss is detected and reported; the harness asks the operator to stop and reload/recreate the candidate rather than claiming automatic renderer recovery. The current fixture now includes a 50,240-triangle vehicle-like mesh, a 20,000-triangle skinned-character-like mesh, four deterministic procedural 2K PBR material sets, a generated 2K environment canvas and a directional shadow map in the Three.js candidate. These are stress-test fixtures, not finished production art, a production-quality character rig or a measured photographic HDRI. The harness does not replace the physical-device thermal test.

## Results sheet

Copy one row per run. Do not fill in values that were not measured.

| Device / OS / browser | Engine + version | Preset | Run # | Avg FPS | p95 frame ms | Startup ms | Avg GLB cycle ms | 15-min thermal notes | Context loss / crash / input notes |
|---|---|---|---:|---:|---:|---:|---:|---|---|
|  | Three.js 0.180.0 | Low |  |  |  |  |  |  |  |
|  | Babylon.js 7.54.3 | Low |  |  |  |  |  |  |  |
|  | Three.js 0.180.0 | Balanced |  |  |  |  |  |  |  |
|  | Babylon.js 7.54.3 | Balanced |  |  |  |  |  |  |  |
|  | Three.js 0.180.0 | High |  |  |  |  |  |  |  |
|  | Babylon.js 7.54.3 | High |  |  |  |  |  |  |  |

## Decision thresholds

- Low-end Android: sustained 30 FPS at Low.
- Mid-range Android: sustained 45 FPS at Balanced.
- Flagship Android: sustained 60 FPS at Balanced/High.
- Desktop Chrome/Edge: sustained 60 FPS at 1080p.
- iOS Safari: stable 30 FPS on supported devices, with graceful fallback where WebGL is limited.

Reject a candidate if it causes unrecoverable WebGL context loss, unbounded GPU/resource growth, a crash, or a regression in existing GameWave keyboard, touch or controller input. Compare repeated-run medians and p95 frame time, not the best run. A candidate must pass all critical target devices; a desktop win does not override a low-end Android failure.

## Remaining benchmark work before engine approval

- Build the production-representative common GLB scene with a 50k-triangle vehicle-like mesh, a 20k-triangle animated character rig, verified PBR materials, environment lighting, instanced props and controlled shadows.
- Capture browser/GPU memory observations where the platform exposes them, and profile upload and resource growth over repeated cycles. The current UI reports only an RGBA8 canvas footprint estimate and detects context loss; it does not yet measure GPU allocations or automatically recover a renderer.
- Measure production bundle contribution.
- Run the physical-device matrix and publish raw results with device/browser metadata, including 15-minute thermal observations.
- Keep the current custom WebGL Nightshift renderer as fallback until the decision gate is met.

## Scope and asset rights

Use only original GameWave assets or assets with verified commercial-use rights. Do not extract proprietary game assets from GTA, Need for Speed, Halo or other commercial game archives. This benchmark does not change game routes, saves, Supabase/Auth, LiveKit, controller integrations or TIKORA migration history. Match Power-Ups remain exclusively a TIKORA Live Streaming feature and are not part of GameWave.
