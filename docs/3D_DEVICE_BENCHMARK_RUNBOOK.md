# GameWave 3D engine device benchmark runbook

**Purpose:** collect repeatable evidence before selecting a renderer for standalone or TIKORA-embedded GameWave.
**Current state:** the browser harness is a matched procedural rendering comparison, not the full release benchmark. No engine is selected or approved by this runbook.

## Before each run

Record the exact device model, chipset where known, OS version, browser and version, viewport dimensions, display refresh rate, battery percentage, power mode, battery saver state, network state, date/time and ambient/thermal conditions. Use the same device and conditions for both engines. Close unrelated apps and avoid charging during comparative runs where practical.

Serve the GameWave Vite app over HTTPS or localhost and open `/benchmarks/3d-engine.html`. CDN access to the pinned engine versions is required. Confirm WebGL is available. Do not compare results from different devices or browsers as if they were a controlled A/B test.

## Procedure

For each device and each quality preset (Low, Balanced, High):

1. Reload the page and wait until the browser is idle.
2. Run Three.js once; allow the built-in warm-up and complete the 20-second sample.
3. Record average FPS, p95 sampled frame time and startup-to-first-frame.
4. Stop and release the engine; reload the page before the next candidate to reduce cache and thermal-order effects.
5. Run Babylon.js under the same conditions and record the same values.
6. Repeat the A/B pair at least three times. Alternate which engine runs first across repetitions.
7. On the selected device, repeat sustained gameplay observation for 15 minutes at the intended quality preset. Record throttling, battery change, crashes, context loss, visual defects and input responsiveness.

The harness generates one original GLB fixture in code and passes the same bytes to both engines. It contains a vehicle proxy and a two-joint skinned character proxy with a transform animation; it is not a production game asset or a representative production character rig. Each engine performs 20 sequential GLB parse/load and unload/dispose cycles and reports average cycle time. Three.js uses `GLTFLoader`; Babylon.js uses its glTF loader and asset containers. The matched procedural workload uses Three.js `InstancedMesh` and Babylon.js thin instances with fixed camera framing. The test still lacks the target 50k-triangle vehicle, 20k-triangle production character rig, PBR texture sets, environment map, shadow-quality sweep and authoritative GPU memory profiler readings.

## Results sheet

Copy one row per run. Do not fill in values that were not measured.

| Device / OS / browser | Engine + version | Preset | Run # | Avg FPS | p95 frame ms | Startup ms | 15-min thermal notes | Context loss / crash / input notes |
|---|---|---|---:|---:|---:|---:|---|---|
|  | Three.js 0.180.0 | Low |  |  |  |  |  |  |
|  | Babylon.js 7.54.3 | Low |  |  |  |  |  |  |
|  | Three.js 0.180.0 | Balanced |  |  |  |  |  |  |
|  | Babylon.js 7.54.3 | Balanced |  |  |  |  |  |  |
|  | Three.js 0.180.0 | High |  |  |  |  |  |  |
|  | Babylon.js 7.54.3 | High |  |  |  |  |  |  |

## Decision thresholds

- Low-end Android: sustained 30 FPS at Low.
- Mid-range Android: sustained 45 FPS at Balanced.
- Flagship Android: sustained 60 FPS at Balanced/High.
- Desktop Chrome/Edge: sustained 60 FPS at 1080p.
- iOS Safari: stable 30 FPS on supported devices, with graceful fallback where WebGL is limited.

Reject a candidate if it causes unrecoverable WebGL context loss, unbounded GPU/resource growth, a crash, or a regression in existing GameWave keyboard, touch or controller input. Compare repeated-run medians and p95 frame time, not the best run. A candidate must pass all critical target devices; a desktop win does not override a low-end Android failure.

## Remaining benchmark work before engine approval

- Add a common original GLB scene with a vehicle-like mesh, animated character-like rig and verified PBR materials.
- Add GLB load/parse/upload timings and at least 20 load/unload cycles with resource-growth checks.
- Measure bundle contribution, memory observations and context-loss recovery.
- Run the physical device matrix and publish raw results with device/browser metadata.
- Keep the current custom WebGL Nightshift renderer as fallback until the decision gate is met.

## Scope and asset rights

Use only original GameWave assets or assets with verified commercial-use rights. Do not extract proprietary game assets from GTA, Need for Speed, Halo or other commercial game archives. This benchmark does not change game routes, saves, Supabase/Auth, LiveKit, controller integrations or TIKORA migration history. Match Power-Ups remain exclusively a TIKORA Live Streaming feature and are not part of GameWave.
