# GameWave delivery and phase tracker

GameWave is a standalone development repository for TIKORA's integrated gaming and live-broadcasting feature. The integrated release uses TIKORA's existing Supabase project, authenticated session, global migration manifest and shared LiveKit project/credentials. A green build alone does not close browser, multi-client, or physical-device verification gates.

## Phase status

| Phase | Scope | Status | Evidence and remaining work |
|---|---|---|---|
| 0 | Repository foundation, configuration, migration architecture and release hygiene | IMPLEMENTED — release controls partly open | Deterministic lockfile, npm ci, high-severity npm audit, safe environment placeholders, manifest validation and isolated migration materializer are committed. GameWave has 17 numbered module migrations; standalone source files map to the 17 applied versions in its migration manifest. TIKORA imports these as global migrations 187–203. Remaining: formal third-party license/provenance review, hosting choice, deployment and rollback verification. |
| 1 | Product shell, workspace navigation and responsive UI | IMPLEMENTED — device/accessibility QA pending | Responsive workspace, library, controller, multiplayer, broadcast, layout and preferences views exist. Remaining: browser/viewport regression, keyboard-only and screen-reader checks, and physical mobile-browser testing. |
| 2 | Game library and playable runtimes | PARTIAL | Neon Drift and Orbit Breaker are playable prototypes with keyboard, touch and configured controller input plus multiplayer state rendering. Remaining: broaden the premium game catalogue or explicitly approve the two-game initial scope, game balancing and browser gameplay E2E. |
| 3 | Controller detection, selection, mapping and haptics | IMPLEMENTED — physical-device QA pending | Device selection, automatic first-connected mode, keyboard remapping, gamepad left/right button remapping, configurable horizontal axis/deadzone/inversion, saved profile migration, touch input and best-effort vibration are implemented. Remaining: controller model/OS/browser matrix, Bluetooth reconnect, calibration and real-device haptic tests. |
| 4 | Multiplayer rooms, roles, synchronization and recovery | BACKEND IMPLEMENTED — two-client sign-off pending | Authenticated host/player/spectator rooms, hashed one-use invites, presence and reconnect recovery, authoritative state snapshots, input rate limiting and spectator write denial are implemented. Remaining: simultaneous two-browser play, Realtime presence, host departure, reconnect, latency and fault-injection verification against a deployment. |
| 5 | Broadcast capture, compositor, LiveKit authorization and publishing | IMPLEMENTED IN SOURCE / BACKEND DEPLOYED — live provider verification pending | Local screen/camera/microphone capture, composed 16:9 canvas output, local WebM recording, browser LiveKit publish/subscribe client and JWT-verified server token function are implemented. The broadcast migration is applied and gamewave-broadcast is deployed. GameWave must use the same TIKORA LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET; placeholders are in source and real values stay server-side. Remaining: exact production CORS origin, secure shared-secret configuration, two-client publish/receive, reconnect, audio routing and actual participant removal test. |
| 6 | Layout editor and broadcast scene composition | INITIAL EDITOR + COMPOSITOR INTEGRATION IMPLEMENTED — advanced editing pending | Saved layout presets, panel visibility and active profile changes now control the actual canvas compositor. Remaining: freeform element positioning, resize handles, scene transitions and server-side/multi-device profile sync. Community chat/participant panels still need live data-feed integration. |
| 7 | Backend persistence, moderation, reports and abuse handling | MODERATION BACKEND DEPLOYED AND SQL-TESTED — operational controls pending | Migration 016_gamewave_room_moderation.sql is applied as version 20261225043329, and 017_gamewave_ban_management.sql is applied as version 20261225044242. Hosts can inspect active bans and revoke them. Host-only kick/ban/unban, one-hour default ban from UI, database ban enforcement on future membership insertion, member reports, host report review, audit events, restricted table grants and rollback SQL tests are implemented. Host moderation UI and LiveKit participant removal are implemented in source. Remaining: live two-client moderation tests, provider disconnect verification, user appeal flow, platform-level escalation, dashboards, alerting and operational monitoring. |
| 8 | Native Android/iOS adapters | NOT COMPLETE | TIKORA has a separate Android capture/integration workstream (PR #533); that does not yet prove the GameWave module's end-to-end native integration. iOS native capture/controller adapters remain unimplemented and both platforms need device QA. |
| 9 | Security, privacy, accessibility, performance and observability | PARTIAL | Database RLS/privilege boundaries, private RPC wrappers, rate limits, server-owned game state, server-only provider secrets and CI security/dependency checks exist. Supabase advisors reported no findings at the last check. Remaining: full independent threat review, accessibility audit, load/performance tests, telemetry/retention review and operational alert verification. |
| 10 | End-to-end QA, release, production deployment and rollback | NOT COMPLETE | Automated build/Edge Function tests and rollback SQL tests exist. Remaining: real browser matrix, two-client gameplay and streaming, mobile/controller matrix, production staging smoke tests, rollback rehearsal, final TIKORA merge/release and production sign-off. |

## Database modes

### Standalone development

GameWave's numbered SQL source files are maintained in supabase/migrations:

- 001_gamewave_standalone_core.sql
- 002_gamewave_room_operations.sql
- ...
- 016_gamewave_room_moderation.sql
- 017_gamewave_ban_management.sql

The manifest maps these clean filenames to the exact 17 native Supabase migration versions already applied to the standalone GameWave project. The current last migration is 20261225044242. Do not rewrite applied versions.

### TIKORA integration

TIKORA's migration history remains the only production history after integration. TIKORA has global migrations 001–186 already; GameWave schema is imported byte-for-byte as TIKORA migrations 187–203. Do not copy GameWave's 001–017 names into TIKORA root. No production TIKORA migration has been applied by these feature-branch commits.

- GameWave PR #1: https://github.com/ravaunrichards/GameWave/pull/1
- TIKORA migration PR #534: https://github.com/ravaunrichards/Tikora/pull/534
- TIKORA native Android workstream PR #533: https://github.com/ravaunrichards/Tikora/pull/533

## Verified standalone backend

- GameWave Supabase project: uqvdyzsyajcctdbnlrny.
- 17 migrations are recorded in the live migration ledger, including gamewave_room_moderation and gamewave_ban_management.
- gamewave-state and gamewave-broadcast Edge Functions are deployed with JWT verification enabled.
- Moderation SQL test passed in a rollback transaction after applying migration 016. It covers host kick, timed ban, blocked rejoin, unban, member reporting, host review, non-host rejection and table privilege boundaries.
- Supabase security/performance/health advisor checks last returned no findings.
- GameWave CI run #51725056812 passed for the preceding controller implementation (npm ci, audit, migration validation/materialization, integrity tests, typecheck/build and Deno tests). A fresh run is required after the new moderation migration, Edge Function action and UI updates.

## External and release gates

The code intentionally uses placeholders until the integrated TIKORA host environment supplies public Supabase config and server-side shared LiveKit credentials. Never expose the LiveKit API secret or Supabase service-role key in browser bundles or source control. The TIKORA host must bind GameWave to its existing Supabase client before rendering so the authenticated session is shared.

A live stream, real multi-device game session, native iOS support, production deployment, final rollback, or full phase completion must not be claimed until the corresponding external/device tests have passed.
