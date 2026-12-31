# TIKORA GameWave — delivery and phase tracker

> **Current release snapshot — 2026-12-28 07:33 UTC**
>
> This snapshot reflects a live production inspection on December 28, 2026. Older deployment, migration and phase entries below are retained as historical evidence; they do not override this snapshot.
>
> | Area | Verified current state |
> |---|---|
> | GameWave source | `main` at `f18e130df4238173c2790bd57be450ddc6a92116` |
> | GameWave CI | PASS — run [52244306850](https://github.com/ravaunrichards/GameWave/actions/runs/52244306850), exact main SHA above |
> | TIKORA integration contract | PASS — run [52244306914](https://github.com/ravaunrichards/GameWave/actions/runs/52244306914), exact GameWave SHA above |
> | TIKORA source | `main` at `564cebcc4b91dcd058ad7f020cc8b945ad4018f2` |
> | TIKORA CI | PASS — run [52243173258](https://github.com/ravaunrichards/Tikora/actions/runs/52243173258), exact main SHA above |
> | Android + website packaging | PASS — run [52243173259](https://github.com/ravaunrichards/Tikora/actions/runs/52243173259), exact TIKORA SHA above |
> | GameWave static frontend | LIVE — Render deploy `dep-dcp0jblckfvc73a82neg`, commit `f18e130df4238173c2790bd57be450ddc6a92116`, [gamewave-web.onrender.com](https://gamewave-web.onrender.com) |
> | TIKORA backend | LIVE — Render deploy `dep-dcp0tpd6e07s73ccngv0`, commit `564cebcc4b91dcd058ad7f020cc8b945ad4018f2`; [health endpoint](https://tikora-backend-v2-tgs5.onrender.com/health) returned HTTP 200 / `status: ok` |
> | TIKORA frontend | LIVE — [tikora-frontend-v2-tgs5.onrender.com](https://tikora-frontend-v2-tgs5.onrender.com) returned HTTP 200; latest observed frontend deploy `dep-dcorioss728c73a49o80` at commit `33dd1b5e36a09c00008eedc897190a43f37e6b1c` |
> | Canonical database | One TIKORA Supabase project, `wqakxkumflxptmhwktoz`, status `ACTIVE_HEALTHY`; production migration history contains GameWave migrations 231–235. Migration 235 version `20261228070000` is applied. No separate GameWave Supabase/Auth project exists. |
> | GameWave Edge Functions | `gamewave-state` and `gamewave-broadcast` ACTIVE, version 16, `verify_jwt=true`; TIKORA `livekit-token` ACTIVE, version 191. |
> | GameWave database security | GameWave tables have RLS enabled. Guest camera, microphone, screen-share, game-input and chat grants default false. The exposed GameWave room RPCs are authenticated-only SECURITY INVOKER functions; the two snapshot SECURITY DEFINER writers are not executable by anon/authenticated. |
> | Private replay storage | `gamewave-replays` bucket exists and is private; 50 MiB limit, WebM/MP4 only. Object policies restrict pending uploads, ready playback and deletion to the owner/host. |
>
> **Current implementation evidence:** both integrated and standalone GameWave code are deployed; the TIKORA iframe bridge reuses the existing authenticated TIKORA session and existing Supabase/LiveKit infrastructure. Browser capture, camera/microphone capture, LiveKit publish/subscribe code, chat, five broadcast layout presets, a draggable floating dock, host-managed guest media permissions, gamepad discovery/profile mapping, local recordings and private cloud replay code exist. Cross-device cloud preferences currently cover the controller profile and the active layout profile only; the full layout collection and other device/audio/dock preferences are not all synchronized.
>
> **Acceptance remains PARTIAL — GameWave is not yet fully production-accepted.** The latest CI and deployments are verified, but they do not substitute for physical device or two-account runtime acceptance. Still open: real host/guest multi-account LiveKit publish/receive, reconnect and gifting runs; physical Android MediaProjection start/stop/revocation and game-audio verification; Bluetooth/USB gamepad matrix and per-guest controller assignment/locking; independent audio routing and synchronization; iOS and external console/capture hardware support; physical-device accessibility, responsive obstruction and performance checks; full persistence coverage for dock/audio/notifications/custom profile collections; and verified licensed production gift animation assets. The integrated game catalogue is still limited to its current built-in game implementations. Browser applications cannot inject input into arbitrary third-party games or bypass OS permissions.
>
> **Security follow-up:** Supabase's project-wide advisor reports leaked-password protection (HaveIBeenPwned check) disabled, plus broader legacy TIKORA function/performance warnings. No GameWave-specific exposed RPC privilege escalation was found in the inspected catalogue. Static Render environment inspection exposed only variable names, not values; server-only variable names are listed for the GameWave static service, so their values/emptiness must be checked in Render before security sign-off. No environment values were read or changed in this audit.
>
> **Runtime test blockers for this audit:** no paired Android device was available to the connected Windows computer, and its Chrome/Edge browser executable was unavailable. Therefore no physical Android capture test or interactive local browser/media session was run here. Real two-account testing still requires separate signed-in host and guest clients.
>
> All later historical run/deployment statements should be read as provenance only. Do not promote this release to PASS until the outstanding acceptance tests above have recorded evidence.

**Do not restart this project.** Continue from the existing GameWave source repository and TIKORA integration workstream. TIKORA is the single Supabase project for integrated GameWave; there must be no separate GameWave Supabase project, Auth tenant or LiveKit project. This document distinguishes implemented code from independently verified behavior. A green build is not proof of multi-client gameplay, physical-device capture or production readiness.

## Product scope to preserve

GameWave is one unified gaming and broadcasting environment supporting both:
- **Integrated games:** playable games running inside TIKORA/GameWave.
- **External games:** games running on phones, computers or consoles, broadcast through platform-supported screen/game capture or supported capture hardware.

It must support full-screen gameplay, host/guest video and microphones, supported screen/window/device capture, live chat and voice, independent game/voice/broadcast audio, reactions/gifts/notifications, multiplayer, spectators, invitations, permitted recording/replay, and host moderation.

**Feature boundary:** Match Power-Ups such as Lightning, Cloud, Stun Hammer and timed boosts are exclusively part of TIKORA Live Streaming. They must not appear in GameWave navigation, menus, gameplay UI or GameWave asset libraries. A GameWave title may have its own native gameplay power-ups only when they belong to that game's independent design; these are not the Live Streaming Match Power-Ups feature.

The controller system must support supported Bluetooth/USB gamepads, console/mobile controllers exposed by the platform, keyboard/mouse, touch controls, remapping, individual player profiles, haptics where supported and host-controlled player assignment/access. Browser applications cannot inject controls into arbitrary third-party games or bypass OS device permissions.

The floating control centre must expose stream, microphone, camera, share, game/voice audio, chat, guests, controllers, alerts, gifts and recording controls without unnecessarily covering, hiding, resizing or restarting gameplay. It should support compact/collapsible, draggable/dockable, auto-hide, keyboard/controller access and layout restoration.

Required display modes: **Immersive, Picture-in-picture, Broadcast, Multiplayer and Custom**. Opening chat, settings, guest management or controller setup must not interrupt gameplay. Host/guest permissions must remain independently enforced. Layouts, audio/device settings, controller assignments, overlays, shortcuts and profiles should persist across restarts and supported devices.

Both standalone and TIKORA-embedded GameWave must use the one existing TIKORA Supabase project and the same TIKORA Auth tenant. The standalone web app authenticates against that project using the shared `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`; it must not use GameWave-specific Supabase variables, create a separate database, or provision a second Auth tenant. Embedded mode receives the active TIKORA session from the authenticated parent and does not create a second persistent auth session. Both modes use the existing TIKORA LiveKit project and server-only credentials. Never place LiveKit API secrets or Supabase service-role keys in browser/Vite variables.

## Phase status

| Phase | Scope | Current status | Evidence / remaining completion gates |
|---|---|---|---|
| 0 | Repository foundation, safe configuration and database architecture | **SHARED-PROJECT SOURCE IMPLEMENTED; deployment configuration verification ongoing** | GameWave repo, lockfile, CI, 18-module SQL source set, migration manifest/materializer and server-only credential design exist. Standalone runtime now initializes a browser client using TIKORA's shared `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`; embedded runtime uses the parent session bridge. Both connect to the same TIKORA project and Auth tenant. `.env.example` intentionally contains no GameWave-specific Supabase URL/key. Treat GameWave SQL as source modules only: reconcile each migration against TIKORA's current global manifest and live migration history before any production apply. Never provision, connect to, or deploy into a separate GameWave Supabase project. |
| 1 | Workspace, navigation and responsive UI | **IMPLEMENTED; accessibility/device QA pending** | Standalone GameWave workspace and embedded TIKORA route exist. TIKORA navigation uses the premium 3D GameWave icon. Latest TIKORA browser smoke passed on the preceding head after duplicate icon keys were removed; rerun on the newest exact PR head remains required. |
| 2 | Integrated game library and playable runtimes | **PARTIAL** | Neon Drift and Orbit Breaker are playable prototypes. Broader library/catalogue, game lifecycle QA, balancing and external game capture across device types remain incomplete. |
| 3 | Universal controller system | **IMPLEMENTED IN WEB SOURCE; physical-device QA pending** | Gamepad discovery, controller profiles, keyboard/button remapping, axis/deadzone/inversion, touch controls and best-effort vibration exist. Per-guest controller assignment/locking and a real Bluetooth/USB/console/mobile device matrix are not yet verified. |
| 4 | Multiplayer rooms, roles and synchronization | **BACKEND IMPLEMENTED; runtime sign-off pending** | Host/player/spectator roles, one-use hashed invitations, presence/recovery, server-authoritative state, rate limiting and spectator write denial exist. Real two-browser/multi-account gameplay, host departure, reconnect, latency and failure-injection tests remain. |
| 5 | Broadcast, capture, audio/video and LiveKit | **PARTIAL; provider/device verification pending** | Browser camera/microphone/screen capture, 16:9 composed program output, local WebM recording and LiveKit publish/subscribe/token code exist. TIKORA embedded mode reuses the host's active LiveKit Room. Real two-client publish/receive, multi-guest audio/video, audio sync, reconnect, CORS/origin and shared server-secret verification remain. |
| 6 | Layout Studio and gameplay-preserving controls | **PARTIAL** | Saved presets and visibility feed the broadcast compositor. Layout profiles currently rely on local browser storage and limited tiles/presets. Free positioning/resizing, all five modes fully implemented, dock/gesture/hotkey behavior, profile sync and regression proof that opening controls never interrupts gameplay remain. |
| 7 | Host moderation, permissions and reports | **BACKEND IMPLEMENTED / SQL-TESTED; operational QA pending** | Standalone moderation migrations are applied. Host kick/ban/unban, database rejoin denial, active-ban listing, reports, review, audit logging and restricted DB privileges exist. Real multi-user provider removal/rejoin, fine-grained independent guest permissions and operational alert/appeal handling remain. |
| 8 | Native Android, iOS and desktop integrations | **PARTIAL / NOT COMPLETE** | TIKORA PR #533 adds Android MediaProjection video capture and a compact LIVE control dock. The Android capture is video-only; system/game audio capture is not implemented. iOS native capture, external console capture, deep third-party game control and full cross-platform adapters remain. Physical device permission/stop/reconnect tests are required. |
| 9 | Security, privacy, accessibility, performance and observability | **PARTIAL** | RLS/grants, private RPC wrappers, server-authoritative state, rate limiting, JWT checks and server-only LiveKit secrets exist. Complete threat review, per-permission tests, screen-reader/keyboard audit, load/performance tests, retention policy, telemetry and alert verification remain. |
| 10 | End-to-end QA, staging, production and rollback | **NOT COMPLETE** | Automated unit/SQL/CI/build checks exist. Real browser/device/multi-client test matrices, staging smoke, production configuration verification, rollback rehearsal and authorized release are still outstanding. |

## Current repository and backend evidence

### GameWave source repository
- Repository: https://github.com/ravaunrichards/GameWave
- Previously validated code baseline: `4750c415bbd9b92da5fd996b5299f459e8546051` (GameWave CI run `51974982877` and TIKORA Integration Contract run `51974982865` both passed). The current `main` head also includes documentation-only corrections to the delivery tracker and 3D benchmark runbook; its exact-head CI is the release gate.
- The 18 SQL files and migration manifest remain versioned source material in this repository; they are not a separate production database or migration ledger. The standalone service must receive the exact existing TIKORA public Supabase URL and publishable key in its build environment. Remove/blank obsolete `VITE_GAMEWAVE_SUPABASE_URL` and `VITE_GAMEWAVE_SUPABASE_ANON_KEY` values after the shared-auth build is deployed; they must never be used.

### TIKORA shared-project integration
- The only connected Supabase project returned by the current project audit is **Tikora** (`wqakxkumflxptmhwktoz`, ACTIVE_HEALTHY).
- `gamewave-state` and `gamewave-broadcast` are ACTIVE in that TIKORA project (both currently reported as version 1); `livekit-token` is ACTIVE at version 113 after the merged TIKORA PR #591 capability-policy update was deployed.
- TIKORA PR #591: https://github.com/ravaunrichards/Tikora/pull/591 is merged. It centralizes server-side GameWave role capabilities and aligns LIVE token publishing with the shared policy.
- The exact TIKORA global migration sequence and live migration history still require reconciliation before applying any further GameWave schema. Do not reuse stale migration numbers from earlier drafts and do not deploy the GameWave source migration folder as a standalone project.
- TIKORA's existing LiveKit project and protected server-side credentials remain canonical. Never create a second LiveKit project or expose credentials in Vite/browser variables.
- Standalone repository CI proves automated source checks only; it does not prove physical-device capture, multi-account gameplay or production readiness.

## Release and rollback runbook

TIKORA's controlled production deployment order, mandatory release gates and rollback procedure are documented in [GAMEWAVE_RELEASE_AND_ROLLBACK.md](https://github.com/ravaunrichards/Tikora/blob/feat/gamewave-database-migrations/docs/GAMEWAVE_RELEASE_AND_ROLLBACK.md). The runbook explicitly keeps production blocked until native, device, security, accessibility, performance and migration verification are complete.

## Release rules

- Keep all three PRs open/draft until their relevant code and current-head CI are verified.
- Do not claim that a browser build proves game capture, guest audio/video, hardware controllers or native permissions.
- Do not deploy TIKORA production migrations or Edge Functions until disposable migration/SQL tests, function tests and release approval pass.
- Never expose LiveKit API secrets or Supabase service-role keys to the client.
- Do not use a new LiveKit project or duplicate integrated production configuration.
- Do not call a phase complete while its listed validation gates are outstanding.


## Private cloud replay delivery (in review — not yet production)

- Canonical TIKORA migration 235 (`20261228070000`) creates `gamewave_recordings` and the private `gamewave-replays` Storage bucket, with host-owned RLS, 50 MB uploads, WebM/MP4 constraints, upload/ready state transitions, and owner-only private playback.
- GameWave source module 023 mirrors TIKORA migration 235 and is registered with the numbered source migration manifest. The TIKORA production release gate now requires migration 235.
- The browser recorder retains local downloads and offers private cloud saving/playback only to the active authenticated GameWave room host. It uses the existing TIKORA publishable client and expiring signed URLs; no public replay URLs or LiveKit Egress credentials are introduced.
- The coordinated TIKORA and GameWave changes must pass exact-head CI, and the TIKORA migration must be applied through the normal controlled production release before cloud replay UI is deployed.


## Neon Drift selected-game upgrade — 2026-12-31

A scoped implementation branch `feat/neon-drift-3d-upgrade` adds an original WebGL 3D solo racing edition while preserving the existing 2D deterministic multiplayer mode and classic fallback. The new mode includes a neon circuit, chase camera, stylized 3D car/city geometry, steering/throttle/brake/handbrake simulation, drift scoring, three-lap time attack, local best-score persistence, paint selection, responsive HUD, touch controls and standard gamepad steering/triggers. This is a game-specific client-side increment and does not alter TIKORA's shared database, Auth, LiveKit, migrations or other games.

**Acceptance status: IMPLEMENTED IN BRANCH; NOT YET PRODUCTION-ACCEPTED.** Exact-head typecheck/build, standard test suite, browser playthrough, WebGL fallback/context-loss, real Android/mobile layout, physical Bluetooth/USB controller matrix and a production deployment verification are still required. The existing multiplayer implementation remains the existing 2D server-authoritative survival mode; the new 3D time-attack mode is solo.

- The Neon Drift 3D garage now supports Street Coupe, GT Sport and Drift Spec vehicle geometry profiles; Sprint/Circuit/Endurance race lengths; persistent paint and garage preferences; and stock/Stage 1/Stage 2 engine, handling and drift tuning that changes the simulation parameters.


## Neon Drift 3D verification snapshot — 2026-12-31

- Branch: `feat/neon-drift-3d-upgrade`; verified code head before this documentation-only snapshot: `335356cc2ae9beb14997a47d4c3357225f511ec0`.
- GameWave CI run 663: PASS — exact code head above. TIKORA Integration Contract run 210: PASS — exact code head above.
- Verified in CI: npm audit, 23 migration checks/materialization, GameWave integrity/unit checks, Neon Drift simulation checks at browser frame cadence, TypeScript, production build, Deno checks/tests for existing GameWave Edge Functions, embedded TIKORA route/profile sync, desktop/mobile Chromium WebGL gameplay, drift scoring, pause/restart, touch input, WebGL fallback, garage selection/tuning/race modes, all-game launch regression, 3D benchmark, device compatibility lab, and adaptive graphics quality.
- Neon Drift 3D solo mode includes Street Coupe / GT Sport / Drift Spec vehicle profiles, paint selection, engine/handling/drift upgrades, Sprint (1 lap), Circuit (3 laps), Endurance (5 laps), speed/RPM/lap/drift/time HUD, minimap, keyboard/touch/gamepad controls, local best-score persistence, and classic 2D fallback. Existing 2D server-authoritative multiplayer mode is preserved and remains separate from the new 3D solo mode.
- No TIKORA database schema, migration, Supabase project, Auth tenant, LiveKit project, production secret, payment provider, or unrelated GameWave title was modified.
- **Production acceptance remains blocked:** CI uses Chromium/SwiftShader and simulated touch; it does not certify a physical Android/iOS device, real Bluetooth/USB controller, thermal/performance behavior, real device audio, or production deployment. Keep PR #51 in draft and do not merge/release until physical device/controller QA and owner release approval are recorded.

- Procedural sound effects are generated locally through Web Audio after a user gesture: engine pitch/filter follow speed, tire-slip sound follows drift state, and a player-facing mute/enable control is available. No licensed music or external audio assets are bundled. Latest CI after this audio implementation: GameWave run 663 and TIKORA Integration Contract run 210 both pass on code head `335356cc2ae9beb14997a47d4c3357225f511ec0`.
