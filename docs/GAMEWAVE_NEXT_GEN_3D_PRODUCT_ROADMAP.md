# GameWave next-generation 3D product roadmap

## Product goal

Evolve GameWave from its current mixed catalogue of two first-party canvas prototypes and 21 migrated legacy games into a premium, multi-genre gaming platform. GameWave must remain a first-party TIKORA feature while preserving a separately hosted standalone launcher. A catalogue card, demo scene, or rendered menu is never evidence that a full game is complete.

## Inspiration and original IP boundary

Use the broad design qualities of major genres as references: open-world action and city simulation; street racing and vehicle tuning; cinematic third-person action; social sandbox and creator worlds; science-fiction campaign and arena combat; tactical battle-royale survival; family platforming and mascot adventures; competitive sports; strategy and puzzle games. Reference titles supplied by the product owner include Grand Theft Auto, Need for Speed, Max Payne, Roblox, Halo, PUBG, Free Fire, Mario and Sonic.

Create original GameWave franchises, characters, vehicles, stories, maps, dialogue, UI, music and artwork. Do not copy proprietary characters, logos, maps, missions, source code, soundtracks, vehicle liveries or recognisable copyrighted assets from those references. Every game needs its own title, design bible, art direction, gameplay loop, controls, accessibility profile, progression system and acceptance tests.

### Live-streaming feature separation
Match Power-Ups (including Lightning, Cloud, Stun Hammer, timed boosts and similar stream-match effects) belong exclusively to TIKORA Live Streaming. They are not GameWave features and must be excluded from GameWave navigation, game screens, gameplay systems and asset libraries. Game-native power-ups may exist only as mechanics designed for an individual GameWave title and must remain distinct from Live Streaming Match Power-Ups.

## Product foundations

### 1. One identity model

- TIKORA's profiles record is canonical for account ID, display name, username, avatar, cover image and public profile metadata.
- Embedded GameWave receives only a versioned, origin-verified display snapshot from TIKORA. Authentication tokens and service credentials must never be passed through postMessage.
- The standalone launcher can reuse the last TIKORA public display snapshot on the same browser after it has been linked. That cache is display-only and is not a sign-in session.
- Cross-device standalone identity parity requires a proper shared TIKORA Supabase Auth/SSO configuration and server-authorized profile/media access. Do not claim this from local browser caching.
- Game records, achievements, purchases, friends, inventories and multiplayer permissions must resolve to the same canonical user ID after shared authentication is in place.

### 2. 3D runtime and asset pipeline

- Establish one shared runtime contract for scene loading, lifecycle, input, pause/resume, save state, audio, accessibility, performance budgets and error recovery.
- Choose and benchmark the 3D engine on supported low-end Android, modern Android, desktop and iOS hardware before committing all games to a rendering stack.
- Use licensed original GLB/glTF characters, rigs, animation clips, vehicles, buildings, terrain, props, materials and VFX with asset provenance and versioned manifests.
- Add physics, collision, vehicle handling, camera rigs, animation state machines, navigation, streaming/world partitioning, level-of-detail, occlusion, texture compression, and device-adaptive quality settings.
- Keep gameplay controls, heads-up display and accessibility UI distinct from decorative 3D scene rendering. Reduced-motion and low-performance modes must remain usable.
- Every game card requires its own original cinematic cover image, correct game-name mapping, image dimensions, alt text, loading fallback and asset/licence metadata. Never use a shared or unrelated image and label it as unique game artwork.

### 3. First-party game portfolio

| Original GameWave franchise | Genre and reference quality | Required full-game systems |
|---|---|---|
| Neon District Stories | Open-world action and city-life simulation | Story chapters, missions, original city districts, NPC schedules, interiors, fictional vehicles, shops, property, character creator, response systems, save slots, map/waypoints and accessibility |
| Nightshift Racing | Street racing and vehicle tuning | Quick race, championships, time trials, pursuit events, garages, vehicle classes, tuning, paint/customisation, rival AI, track selection, damage/handling options, replay and training school |
| Velocity Moto | Motorcycle racing | Multiple bike classes, rider creator, riding physics, tracks, career, time trials, training, weather and controller remapping |
| Frontier Protocol | Tactical sci-fi campaign and arena combat | Original factions, campaign, training range, bot matches, team modes, spectator tools, progression and server-authoritative competitive state |
| Last Horizon | Survival and battle-royale-inspired original game | Original island/biomes, safe-zone simulation, loot, squads, training, matchmaking, spectator flow, anti-cheat and performance budgets |
| WorldForge | Social sandbox and user-created worlds | Avatar creator, gender/body presentation options, clothing/accessories, world editor, permissions, creator safety, discovery, economy and moderation |
| Skybound Adventure | 3D platforming and mascot adventure | Original heroes, traversal, collectibles, worlds, boss encounters, co-op and training/tutorial levels |
| World Strikers | Competitive football/sports | Team/roster management, stadiums, match rules, offline training, online matchmaking, replay and fair-play controls |
| Void Frontier | Space exploration and combat | Ships, planets, missions, exploration, upgrades, co-op, orbital travel and save/recovery |
| Garden Guardians | Strategy and tower defence | Campaign stages, build/upgrade loop, enemy waves, co-op, challenge mode and replayability |
| Grandmaster Canvas / Card Arena | Premium board and card strategy | Complete rulesets, ranked/unranked play, tutorials, AI difficulty and accessibility |

Legacy puzzle/arcade games should remain playable while being audited, retuned and given individual training, difficulty, score, save and input settings. They are not to be presented as 3D open-world productions.

### 4. Shared world systems

- Character creation: selectable gender/presentation options, body proportions within the art style, skin/hair presets, outfits, accessories, emotes and saveable loadouts. Avoid locking gameplay advantages behind appearance purchases.
- Vehicles and travel: cars, motorcycles, bicycles, trains, aircraft and boats where a game's design supports them. Each vehicle needs controls, physics, sound, camera options, garage/maintenance and safe exit/entry behavior.
- World navigation: fictional worlds first; a real-world globe/map layer may be added with country/continent/city discovery, geospatial permissions, attribution and source licensing. Do not imply that real-world map imagery or road geometry is automatically free to redistribute.
- Housing and economy: property purchase/rent/sale, garages, inventories, item listings, pricing, escrow/anti-fraud, audit logs, transaction reversals and age-appropriate safeguards. Player trading must be server-authoritative.
- Environment simulation: day/night, weather, traffic density, pedestrian/NPC AI, wildlife, collision boundaries, interiors and performance-aware streaming.
- Progression: missions, contracts, training, achievements, ranks, rewards, cosmetics, inventories, safe persistence and clear free/premium entitlements.
- Online play: friends, parties, squads, matchmaking, private rooms, spectators, host controls, moderation, reports, mute/block, reconnect, server-authoritative outcomes and anti-cheat.
- Every game includes tutorial/training mode, practice sandbox, difficulty settings, pause/resume, remapping, touch layouts, gamepad support where exposed by the platform, keyboard/mouse where relevant, subtitles, colour/contrast options and reduced-motion settings.

### 5. Controls and device access

- Provide a universal input abstraction for touch, keyboard, mouse, browser Gamepad API and native controller plugins where explicitly supported.
- Expose game-specific default layouts, per-action remapping, deadzone, sensitivity, inversion, vibration/haptics and accessibility presets.
- Bluetooth/USB support is subject to the operating system and browser exposing the device. Do not promise arbitrary controller access or input injection into unrelated third-party games.
- Camera, microphone, screen capture, storage, Bluetooth/device discovery, notifications and location each require a clear purpose, least-privilege permission, user choice, revocation handling and resource cleanup.
- Do not request every device permission at startup. Do not record, transmit or inspect device resources without explicit user action.

## Delivery gates

1. **Audit and prototype benchmark:** inventory every existing runtime, exact controls, source, known defect and playable status; establish minimum Android hardware and frame-rate budgets.
2. **Shared 3D vertical slice:** deliver one small original third-person/vehicle scene with character movement, camera, collisions, input remapping, save/reconnect, tutorial and automated tests before expanding content.
3. **Racing vertical slice:** one track, one vehicle, tuning, AI opponents, quick race and training mode with physical controller checks.
4. **Open-world vertical slice:** one bounded city district with streamed roads, NPCs, a mission chain, vehicle enter/exit and map navigation; measure memory, frame time and battery usage.
5. **Online systems:** account-linked profiles, server-authoritative gameplay, matchmaking, parties, anti-cheat, moderation, reconnect and multi-account QA.
6. **Portfolio rollout:** build each title using the shared engine/services but with its own game loop and QA suite. No placeholder runtime or card-only implementation may be called a finished game.
7. **Release and operations:** accessibility, security, content/licence provenance, privacy permissions, physical Android/iOS/desktop test matrix, crash/telemetry controls, staged release, rollback and support procedures.

## Current implementation boundary

The current repository contains two first-party canvas prototypes (Neon Drift and Orbit Breaker) plus 21 migrated legacy game entries. The new profile bridge shares canonical TIKORA display information in embedded mode and caches a display snapshot for same-browser standalone use; it does not pass auth credentials and does not provide cross-device SSO. The current premium card treatment is CSS depth/interaction, not a full 3D game engine. Unique high-resolution photo-realistic artwork for every game, complete 3D game runtimes, open-world systems, physical-device validation and production release remain separate delivery work.
