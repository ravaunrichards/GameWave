# GameWave Reference Research Tracker

**Complete title inventory:** [GameWave Complete Supplied Reference Catalogue](./REFERENCE_CATALOGUE_COMPLETE.md) — 20 categories, 438 category entries, 413 distinct title strings. Duplicate references are retained across the categories in which they appeared in the brief.

**Research status rule:** cataloguing a title is not research completion. 14 distinct titles currently have at least one applicable official-source check and are marked RESEARCHED - PARTIAL; 399 distinct title strings remain DISCOVERED. Partial research does not satisfy the full per-game 48-point research checklist.

**Research started:** 2026-12-25  
**Purpose:** document publicly verified design/control information for original GameWave development. Commercial titles are research benchmarks only. No commercial game code, models, maps, textures, music, or other protected files are copied.

## Current research focus: racing

All 25 racing reference titles supplied in the GameWave rebuild brief are registered below. Registration means the title is accounted for; it does not mean the full 48-point per-game research checklist is complete.

| Reference | Status | Current verified scope |
|---|---|---|
| Need for Speed | RESEARCHED - PARTIAL | Official Need for Speed Unbound accessibility/control settings |
| Forza Horizon | RESEARCHED - PARTIAL | Forza Horizon 5 input remapping and custom profiles |
| Forza Motorsport | DISCOVERED | Full per-game research pending |
| Gran Turismo | RESEARCHED - PARTIAL | Gran Turismo 7 controller, steering, pedal and sensitivity options |
| Asphalt 9: Legends | DISCOVERED | Full per-game research pending |
| Asphalt Legends | DISCOVERED | Full per-game research pending |
| Real Racing 3 | DISCOVERED | Full per-game research pending |
| CarX Street | DISCOVERED | Full per-game research pending |
| CarX Drift Racing 2 | DISCOVERED | Full per-game research pending |
| The Crew Motorfest | DISCOVERED | Full per-game research pending |
| The Crew 2 | DISCOVERED | Full per-game research pending |
| Burnout Paradise | DISCOVERED | Full per-game research pending |
| Midnight Club | DISCOVERED | Exact edition and platform research pending |
| GRID Legends | DISCOVERED | Full per-game research pending |
| Trackmania | DISCOVERED | Full per-game research pending |
| Mario Kart | DISCOVERED | Exact edition and platform research pending |
| Wreckfest | DISCOVERED | Full per-game research pending |
| BeamNG.drive | RESEARCHED - PARTIAL | Official soft-body physics and keyboard/controller control documentation |
| Assetto Corsa | DISCOVERED | Exact edition and platform research pending |
| Project CARS | DISCOVERED | Exact edition and platform research pending |
| F1 25 | RESEARCHED - PARTIAL | Official deadzone/sensitivity, force-feedback, vibration and driving-assist documentation |
| Dirt Rally | DISCOVERED | Exact edition and platform research pending |
| Hill Climb Racing | DISCOVERED | Exact edition research pending |
| Traffic Rider | DISCOVERED | Full per-game research pending |
| CSR Racing 2 | DISCOVERED | Full per-game research pending |

## Public sources checked

1. **Need for Speed Unbound — EA official accessibility resources**  
   https://www.ea.com/games/need-for-speed/need-for-speed-unbound/accessibility  
   Verified options include controller vibration, stick dead-zone, PC key bindings, controller mapping, automatic/manual gearbox and manual-gearbox auto-reverse behavior. The documentation applies to Need for Speed Unbound; do not assume every older Need for Speed edition has identical options.

2. **Forza Horizon 5 — official Forza Support accessibility page**  
   https://support.forza.net/hc/en-us/articles/4409280058259-Forza-Horizon-5-Accessibility-Support  
   Verified full controller remapping, custom profiles (up to five), and PC keyboard/mouse control customization. These are FH5-specific observations.

3. **Gran Turismo 7 — official online manual, basic controller functions**  
   https://www.gran-turismo.com/us/gt7/manual/controller/01  
   Verified multiple steering and pedal input methods: left stick, directional buttons or motion sensor for steering; trigger buttons, face buttons or right stick for accelerator/brake.

4. **Gran Turismo 7 — official online manual, controller settings**  
   https://www.gran-turismo.com/hk/gt7/manual/drivingoption/04  
   Verified button assignment and controller steering sensitivity options. Wheel force-feedback settings are separately documented.

5. **F1 25 — EA official accessibility resources**  
   https://www.ea.com/games/f1/f1-25/accessibility  
   Verified separate deadzone and sensitivity calibration for steering, throttle and brake; vibration/force-feedback settings; keyboard support on PC; steering assist, ABS and traction-control assistance.

6. **BeamNG.drive — official soft-body physics explanation**  
   https://www.beamng.com/game/about/physics/  
   Verified node-and-beam vehicle structure, spring/damping concepts, deformation/strength and component-level vehicle simulation. This is a substantially more detailed simulation target than the simplified arcade physics in this browser slice.

7. **BeamNG.drive — official beginner controls guide**  
   https://www.docs.beamng.com/getting_started/beginner-guide/  
   Verified documented driving actions including throttle, brake, steering, parking brake, clutch, gear changes, vehicle recovery and reset. Keyboard bindings are user-configurable and can vary by vehicle/setup.

## Practical standards being applied to the Nightshift Racing upgrade

| Area | Reference-derived direction | Current GameWave implementation |
|---|---|---|
| Steering | Analog axis plus configurable sensitivity/dead zone | Keyboard, touch buttons and analog Gamepad API axis; sensitivity slider; dead-zone currently fixed at 0.14 |
| Throttle / brake | Separate proportional controls where the device supports them | Keyboard/touch booleans and standard gamepad trigger values |
| Nitro | Optional title-specific action, not a universal racing control | Space / gamepad A / touch Nitro |
| Vehicle dynamics | Speed-dependent steering, braking, traction and off-track behavior | Deterministic arcade vehicle simulation with lateral movement, grip loss and collision slowdown |
| Physics depth | Use the reference appropriate to the target (arcade vs simulation) | Arcade-style model; not a BeamNG-equivalent soft-body simulation |
| Graphics options | Expose real supported quality options only | Low/high changes rendering pixel ratio and enhanced scenery draw calls |
| Remapping | Reference titles offer different degrees of input remapping | Keyboard remapping is not implemented in this increment; no remap controls are exposed |
| Wheel support | Verify exact browser/device wheel input compatibility before claiming support | Not implemented or claimed |
| Multiplayer | Research title-specific racing modes separately | This Nightshift 3D build is single-player with local AI rivals; it is not online multiplayer |

## Research checklist to complete for each reference

The remaining per-game research still includes official publisher/version/platform, game modes, launch/loading flow, menu/navigation, platform-specific input, camera, HUD, settings, accessibility, difficulty, game systems, physics, animation, graphics, environments, sound, save/progression, multiplayer/matchmaking, device requirements, networking, authorized SDK/resource options, licensing constraints, strengths and limitations.

## Status rules

- **DISCOVERED** — registered, not yet researched.
- **RESEARCHING** — source investigation in progress.
- **RESEARCHED - PARTIAL** — one or more public official sources verified, but the per-game checklist remains incomplete.
- **RESEARCHED** — the applicable per-game checklist is complete with platform distinctions and evidence.
- **BLOCKED** — source or platform information is unavailable or restricted; document why.
- **REFERENCE ONLY** — the game is a benchmark, not an authorized GameWave integration.

## Additional verified reference research (initial controls / accessibility pass)

The following sources add official evidence for selected titles outside racing. Each title is still **RESEARCHED - PARTIAL**: this verifies a subset of controls, settings or accessibility behavior, not the full 48-point checklist.

8. **Fortnite Battle Royale — Epic Games official support: changing controls on PC or console**  
   https://www.epicgames.com/help/c-1/a10326284  
   Official support documents separate settings tabs for keyboard/mouse and gamepad, and notes that available settings can vary by game mode.  
   **Additional official Epic pages:**  
   - Keyboard keybind changes: https://www.epicgames.com/help/c-34254770/c-33726977/a12569045  
   - Controller presets/custom mapping (Old School, Quick Builder, Combat Pro, Builder Pro, Custom): https://www.epicgames.com/help/c-34254770/a23146860  
   - Invert mouse/controller view: https://www.epicgames.com/help/c-34254770/c-33726977/a14183280

9. **Resident Evil 4 (Remake) — Capcom official web manual**  
   - PS4 controller control types A/B/C: https://game.capcom.com/manual/re4/en/ps4/page/2/1  
   - PS5 VR-specific controls: https://game.capcom.com/manual/re4/en/ps5/page/15/4  
   The manual documents different controller layouts, movement, camera, aiming, shooting, knife/parry, inventory, pause, reload, crouch and quick-turn controls. Do not merge the VR input map with standard console controls.

10. **eFootball — Konami official controller manual and mode guide**  
    - Controller mapping and supported mobile Bluetooth controllers: https://www.konami.com/efootball/en/page/mobile_controller  
    - Mode/controller support and Smart Assist settings: https://www.konami.com/efootball/en/page/overview  
    Konami lists DualSense, DUALSHOCK 4 and Xbox wireless controllers as tested Bluetooth controllers for supported mobile play, with OS caveats. Controller input is supported in matches but not all menu navigation; the documented inputs differ between mobile and console/PC.

11. **The Crew Motorfest — Ubisoft official support**  
    - Input remapping: https://www.ubisoft.com/en-gb/help/the-crew-motorfest/gameplay/article/customising-controls-in-the-crew-motorfest/000105226  
    - Camera views: https://www.ubisoft.com/en-us/help/the-crew-motorfest/gameplay/article/changing-the-camera-type-in-the-crew-motorfest/000105247  
    Ubisoft documents keyboard and controller remapping plus steering/throttle/brake presets. Camera options include Static, Exploration, Hood, Bumper, Interior and Dynamic, with a keyboard shortcut and controller shortcut. These claims are specific to The Crew Motorfest.

12. **EA SPORTS FC 25 — EA official gameplay notes**  
    https://www.ea.com/games/ea-sports-fc/fc-25/news/pitch-notes-fc-25-gameplay-deep-dive  
    EA documents specific skill-move input sequences and revisions to gameplay animations. The source is an FC 25 gameplay note, not a universal control manual for all EA FC/FIFA editions.

13. **The Sims 4 — EA player guide (PC controls)**  
    https://cdn-assets-ts4.pulse.ea.com/Guide/TheSims4_PlayersGuide_ENGLISH.pdf  
    The guide documents PC camera navigation with arrows/WASD, Shift-fast movement, zoom controls, map toggle, pause/simulation speeds and build-mode undo/redo. It is a PC guide; do not infer that the same bindings apply to console.

14. **Astro Bot — PlayStation official support / accessibility**  
    - Support and accessibility overview: https://www.playstation.com/en-us/support/games/astro-bot-support/  
    - Official game and accessibility feature details: https://www.playstation.com/en-us/games/astro-bot  
    PlayStation lists 3D audio, controller remapping (basic), adjustable stick inversion, vibration/trigger effect options, tutorial/control reminders and pausing. These are PS5 title features, not general Nintendo or Xbox control standards.

## Research coverage update

The catalogue now has additional official-source partial coverage for Fortnite, Resident Evil, eFootball, The Crew Motorfest, EA SPORTS FC, The Sims 4 and Astro Bot. This still represents an initial controls/accessibility slice. Official technical documentation, platform/version distinctions and the full game-specific 48-point research checklist remain outstanding for most listed references.

15. **Rainbow Six Siege — Ubisoft official support and accessibility resources**  
    - Custom keyboard/mouse and controller input: https://www.ubisoft.com/en-us/help/article/000062518  
    - ADS sensitivity: https://www.ubisoft.com/en-us/help/rainbow-six-siege/gameplay/article/adjusting-aim-down-sights-sensitivity-in-rainbow-six-siege/000101246  
    - Year 11 Season 3 accessibility spotlight (published September 16, 2026): https://news.ubisoft.com/en-us/article/r2MFilRathMnz0nZ3zosN/rainbow-six-siege-accessibility-spotlight  
    Ubisoft documents current remapping for controller and mouse/keyboard, multiple bindings, Press/Hold/Toggle interaction behavior, seven controller presets, separate sensitivity/dead-zone options and visual/audio accessibility controls. This is a recent, version-specific reference and must be rechecked when future game updates change the options.

16. **Genshin Impact — HoYoverse official Help Center controller compatibility**  
    https://support.hoyoverse.com/hc/en-us/articles/50333944370969-What-controllers-are-officially-supported  
    The article is listed in the Genshin Impact Help Center collection and documents controller support by platform: Xbox and PlayStation controllers on PC, Xbox / DUALSHOCK 4 on iOS, and specified DualSense / DUALSHOCK 4 / Xbox Bluetooth controllers with minimum Android versions. Verify the target platform and game client before applying any controller assumption.
