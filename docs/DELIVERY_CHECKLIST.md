# TIKORA GameWave — delivery and phase tracker

> **Current release snapshot — 2026-12-28 05:59 UTC**
>
> This snapshot supersedes the older baseline/deployment statements below. Historical phase notes are retained as provenance; they are not current deployment status.
>
> | Area | Verified current state |
> |---|---|
> | GameWave source | `main` at `e32e2e2c9b3365d3a67d1655ce3595a33bec82dd` |
> | GameWave CI | PASS — run `52235374942`, 30/30 steps, exact main SHA above |
> | TIKORA integration contract | PASS — run `52235374964`, exact main SHA above |
> | TIKORA source | `main` at `c577f504025eedbc1fba3932aa48098555825ca9` |
> | TIKORA CI / Android + website | PASS — `52234843824` / `52234843966` |
> | GameWave static frontend | LIVE — Render deploy `dep-dcovl07lk1mc738bdcd0`, commit `e32e2e2c9b3365d3a67d1655ce3595a33bec82dd`, `https://gamewave-web.onrender.com` |
> | TIKORA backend | LIVE — Render deploy `dep-dcovk8mc6qcc739l4ul0`, commit `c577f504025eedbc1fba3932aa48098555825ca9` |
> | Canonical database | TIKORA Supabase `wqakxkumflxptmhwktoz` only; production currently has migrations 231–234. Private replay migration 235 (`20261228070000`) is in coordinated review, not yet applied. |
> | Backend release output | Render log confirmed `migrationsVerified: 234` and `edgeFunctionsDeployed: 40` |
> | GameWave Edge Functions | `gamewave-state` and `gamewave-broadcast` ACTIVE, version 13, `verify_jwt=true` |
> | Security | No critical Supabase findings. GameWave chat/input defaults are false. GameWave gift RPCs are not callable by anon; private SECURITY DEFINER wrappers use fixed search paths. |
>
> **Merged work in this release:** guest permissions fail closed; five layout modes include free-position Custom layout editing and broadcast composition; room gifts reuse the TIKORA wallet/catalogue, with realtime event effects, safe idempotent retry after uncertain responses, and complete paginated catalogue retrieval. The static frontend build environment uses the shared TIKORA Supabase URL/publishable key; inherited server-only secrets and obsolete GameWave-specific Supabase variables were blanked on the static service while backend copies remain server-side.
>
> **Acceptance remains PARTIAL — do not mark GameWave fully production-ready yet.** Production gift-art table currently has zero published assets, so the tray uses emoji/CSS fallback; the original 3D gift repository packages are prototypes, not approved runtime assets. Physical Android MediaProjection/device revocation, iOS capture, external console/hardware matrices, real two-account media/gifting runs, full independent audio-mix/game-audio verification, guest controller assignment, actual recording/replay acceptance, and accessibility/performance tests on physical devices have not been completed. Browser CI and deployment do not substitute for those tests. Proprietary game reference repositories are research inputs only unless redistribution rights are verified.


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
