# TIKORA GameWave — delivery and phase tracker

**Do not restart this project.** Continue from the existing standalone implementation, standalone Supabase project, TIKORA integration PR and Android workstream. This document distinguishes implemented code from independently verified behavior. A green build is not proof of multi-client gameplay, physical-device capture or production readiness.

## Product scope to preserve

GameWave is one unified gaming and broadcasting environment supporting both:
- **Integrated games:** playable games running inside TIKORA/GameWave.
- **External games:** games running on phones, computers or consoles, broadcast through platform-supported screen/game capture or supported capture hardware.

It must support full-screen gameplay, host/guest video and microphones, supported screen/window/device capture, live chat and voice, independent game/voice/broadcast audio, reactions/gifts/notifications, multiplayer, spectators, invitations, permitted recording/replay, and host moderation.

**Feature boundary:** Match Power-Ups such as Lightning, Cloud, Stun Hammer and timed boosts are exclusively part of TIKORA Live Streaming. They must not appear in GameWave navigation, menus, gameplay UI or GameWave asset libraries. A GameWave title may have its own native gameplay power-ups only when they belong to that game's independent design; these are not the Live Streaming Match Power-Ups feature.

The controller system must support supported Bluetooth/USB gamepads, console/mobile controllers exposed by the platform, keyboard/mouse, touch controls, remapping, individual player profiles, haptics where supported and host-controlled player assignment/access. Browser applications cannot inject controls into arbitrary third-party games or bypass OS device permissions.

The floating control centre must expose stream, microphone, camera, share, game/voice audio, chat, guests, controllers, alerts, gifts and recording controls without unnecessarily covering, hiding, resizing or restarting gameplay. It should support compact/collapsible, draggable/dockable, auto-hide, keyboard/controller access and layout restoration.

Required display modes: **Immersive, Picture-in-picture, Broadcast, Multiplayer and Custom**. Opening chat, settings, guest management or controller setup must not interrupt gameplay. Host/guest permissions must remain independently enforced. Layouts, audio/device settings, controller assignments, overlays, shortcuts and profiles should persist across restarts and supported devices.

TIKORA integrated mode must reuse its existing Supabase project, shared Auth client/session, existing LiveKit project and server-only credentials. Standalone GameWave may retain its own development backend. Never place LiveKit API secrets or Supabase service-role keys in browser/Vite variables.

## Phase status

| Phase | Scope | Current status | Evidence / remaining completion gates |
|---|---|---|---|
| 0 | Repository foundation, safe configuration and database architecture | **IMPLEMENTED; integration verification pending** | Standalone repo, lockfile, CI, migration manifest/materializer and server-only credential design exist. The standalone Supabase database has 18 migrations, verified live in project `uqvdyzsyajcctdbnlrny`. All 18 source migration records are present. TIKORA has Academy global migrations 187–189; GameWave maps to global migrations 190–207 (18 modules), and TIKORA Admin controls map to 208. Do not recreate the repo, rewrite standalone applied versions or apply TIKORA migrations until current-head disposable CI passes. |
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

### Standalone GameWave
- Repository: https://github.com/ravaunrichards/GameWave
- Standalone PR #1: https://github.com/ravaunrichards/GameWave/pull/1 (merged 2026-12-25).
- Standalone Supabase project: `uqvdyzsyajcctdbnlrny`.
- The live standalone project records all 18 module migrations, including Realtime room events.
- `gamewave-state` is ACTIVE v6 with JWT verification enabled.
- `gamewave-broadcast` is ACTIVE v2 with JWT verification enabled.
- The merged standalone main head is `1e81cbe2d1a68e231165e8a55e0b4aba44c2564e`; GameWave CI run `51735822428` passed. This proves the automated code pipeline, not physical-device or production functionality.

### TIKORA integration
- TIKORA PR #534: https://github.com/ravaunrichards/Tikora/pull/534 (open, draft, unmerged).
- Integrated mode uses TIKORA's existing Supabase Auth singleton and existing LiveKit room/project; no second production LiveKit project is intended.
- TIKORA's live database currently records 189 migrations, with Academy at global sequences 187–189 (latest native version `20261225053356`). GameWave migrations 190–208 and its Edge Functions are not yet applied/deployed to TIKORA production.
- Correct integrated mapping: GameWave standalone module sources 001–018 → TIKORA global migrations **190–207**; TIKORA GameWave Admin Centre controls → migration **208**.
- TIKORA PR #534 remains open, draft and mergeable. The previous CI run exposed a manifest hash mismatch in the renamed Admin migration; the native version comment and manifest hash have been corrected. A fresh CI cycle is running on the current head. Do not mark integration migration validation complete until that current-head CI passes.
- The corrected Academy-first migration sequence is 001–208, with all 208 manifest entries sequential. The current-head disposable migration test must confirm the complete sequence before release. TIKORA production remains at Academy migration 189; no GameWave migrations or GameWave Edge Functions are deployed there.
- TIKORA PR #533: https://github.com/ravaunrichards/Tikora/pull/533 (separate open draft Android/native workstream). Its documented Android capture remains video-only.

## Release and rollback runbook

TIKORA's controlled production deployment order, mandatory release gates and rollback procedure are documented in [GAMEWAVE_RELEASE_AND_ROLLBACK.md](https://github.com/ravaunrichards/Tikora/blob/feat/gamewave-database-migrations/docs/GAMEWAVE_RELEASE_AND_ROLLBACK.md). The runbook explicitly keeps production blocked until native, device, security, accessibility, performance and migration verification are complete.

## Release rules

- Keep all three PRs open/draft until their relevant code and current-head CI are verified.
- Do not claim that a browser build proves game capture, guest audio/video, hardware controllers or native permissions.
- Do not deploy TIKORA production migrations or Edge Functions until disposable migration/SQL tests, function tests and release approval pass.
- Never expose LiveKit API secrets or Supabase service-role keys to the client.
- Do not use a new LiveKit project or duplicate integrated production configuration.
- Do not call a phase complete while its listed validation gates are outstanding.
