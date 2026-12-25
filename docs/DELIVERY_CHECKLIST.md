# GameWave standalone delivery checklist

This is the authoritative phase tracker for GameWave, a standalone development repository for a feature intended to integrate into TIKORA. A phase is complete only when implementation, automated tests, and required platform verification are complete. A green CI run does not substitute for browser, multi-client, or physical-device verification.

## Phase status

| Phase | Scope | Status | Evidence / remaining work |
|---|---|---|---|
| 0 | Repository foundation, architecture, security boundaries | PARTIAL — migration architecture normalized | Standalone Vite/React/TypeScript repository, placeholder-only `.env.example`, CI workflow, and TIKORA-compatible manifest-based numbered GameWave migrations exist. Standalone native Supabase versions 20261225025537–20261225030200 are preserved in the GameWave manifest; integration maps the same SQL into TIKORA's global sequence 187–201. CI run #51717733391 passed on exact head bbf5ce42602158f6021ad4347504bae3f40ad73e; CI run #51718066887 passed on exact head 3038441e05a693b65b9fd641ec21d071bb026e83: npm test, TypeScript, Vite build, Deno function type-check and Deno simulation tests. CI run #51718461848 passed on exact head ce1bb73383dc4b64fbf92a906c3322821384b006: npm test, TypeScript, Vite build, Deno function type-check and Deno simulation tests. Remaining: formal license/provenance decision, expanded dependency/security review, production hosting and deployment/rollback verification. A committed lockfile, npm ci and high-severity npm audit gate are implemented. |
| 1 | Standalone shell, navigation, responsive workspace | IMPLEMENTED — browser QA pending | Command center, game library, multiplayer, broadcast and preferences workspaces are present. Responsive layout and accessibility still need real-browser/mobile checks, keyboard-only navigation, screen-reader review and viewport regression tests. |
| 2 | Game library and playable first-party game runtimes | PARTIAL | Neon Drift and Orbit Breaker are playable local prototypes with scoring/restart and local best-score persistence. The planned broader premium game library, gameplay balance, automated browser gameplay tests and end-to-end playthrough QA are not complete. |
| 3 | Controller adapter, mapping, calibration, virtual controls | PARTIAL | Browser Gamepad detection, keyboard remapping, axis selection/deadzone/inversion, persistent validated profiles, touch controls and best-effort rumble exist. Actual controller model/OS/browser matrix testing, gamepad button remapping/calibration and mobile-device verification remain. |
| 4 | Multiplayer rooms, authoritative roles, synchronization | BACKEND IMPLEMENTED — END-TO-END GAMEPLAY SIGN-OFF PENDING | Dedicated backend and migrations are live; authoritative simulation and server-side rate limiting are implemented; SQL and Deno tests pass. The active room game key is carried into the selected game runtime. Neon Drift and Orbit Breaker now render server-owned snapshots and submit controller/keyboard/touch directional input through the authenticated sync hook; spectators are blocked in both the UI and hook. This is implementation evidence, not end-to-end sign-off: authenticated browser-to-Edge-Function testing, two-client Realtime/reconnect verification, latency stress tests, and production-origin CORS/Auth redirect configuration remain. Do not close Phase 4 until these pass. |
| 5 | Broadcast capture, preview, composition, authorization, provider publishing | BACKEND MIGRATION + EDGE FUNCTION DEPLOYED; LIVEKIT CREDENTIALS / ORIGIN / TWO-CLIENT QA BLOCKED | Local screen and A/V capture preview, canvas-based 16:9 screen-first compositor, camera picture-in-picture, independently muteable microphone/shared-screen audio, local WebM recording, duration/size telemetry, and source cleanup are implemented. The JWT-verified gamewave-broadcast Edge Function now mints 15-minute LiveKit access tokens server-side. Connected room hosts receive publish+subscribe grants; connected players/spectators receive subscribe-only grants. The browser SDK publishes the composed program tracks and attaches subscribed remote tracks. Provider secrets are server-only (LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET) and must match the existing TIKORA LiveKit project credentials. The broadcast-session migration is applied to the dedicated GameWave Supabase project (migration history now records 15 migrations). `gamewave-broadcast` is deployed ACTIVE at version 1 with JWT verification enabled. The shared TIKORA LiveKit credentials are represented by safe placeholders in `.env.example`; no separate GameWave LiveKit project is required or intended. Real shared credentials must be entered only in the GameWave Supabase Edge Function secret store (never committed or pasted into chat). The exact production frontend origin remains to be configured. Two-client publish/receive, reconnect, and audio verification remain blocked until the shared TIKORA LiveKit values and production origin are configured in the server secret store. |
| 6 | Layout editor, profiles, preferences | INITIAL EDITOR IMPLEMENTED — ADVANCED EDITING PENDING | Added a dedicated Layout editor workspace with four stage panels, visibility controls, four composition presets, drag-to-reorder, and browser-local named profiles. Responsive stage preview is included. Remaining: exact freeform drag positioning, resize handles, scene transitions, server-synced profiles, multi-device sync, and integration of the saved profile into the actual broadcast compositor. |
| 7 | Backend, persistence, authentication, APIs, moderation | PARTIAL / CONTINUES BEYOND PHASE 4 | Core identity, room, session and state backend exists. Full moderation, abuse controls, operational dashboards and production monitoring remain. |
| 8 | Native platform adapters and device integrations | NOT IN SCOPE OF THIS CHECKPOINT | Native Android/iOS adapters remain. |
| 9 | Security, accessibility, performance, observability | PARTIAL / CONTINUES BEYOND PHASE 4 | Supabase advisors currently report no findings; this is not a substitute for application security, accessibility, performance and observability test suites. |
| 10 | Automated QA, real-device QA, release readiness | NOT IN SCOPE OF THIS CHECKPOINT | Full E2E/real-device QA, production deployment smoke tests and rollback remain. |

## Verified current backend state

- Dedicated GameWave Supabase project used only for standalone development: uqvdyzsyajcctdbnlrny in us-east-1. Integrated production uses TIKORA's Supabase project and global migration manifest.
- 15 original 14-digit versions are recorded as applied in the standalone remote migration history, including `gamewave_broadcast_sessions`; clean numbered source filenames now map to those exact existing versions. Integrated TIKORA migrations are appended as global sequences 187–201, never as duplicate 001–015 files in TIKORA.
- Eight gamewave_* public tables were verified with RLS enabled.
- `gamewave-state` Edge Function is ACTIVE at version 6 with JWT verification enabled. `gamewave-broadcast` is ACTIVE at version 1 with JWT verification enabled; its current default allowed origin remains `http://localhost:5173` until the production GameWave frontend origin is supplied as a server-side setting.
- Supabase security, performance and health advisor checks report complete with no findings.
- supabase/tests/gamewave_phase4_integration.sql passed against the dedicated database in a rollback transaction. Coverage includes room capacity, one-use invites, host authorization, active-room recovery, presence heartbeat/stale expiry, pause/resume, authoritative commits, stale-sequence rejection, spectator write rejection, input rate limiting, member leave authorization and host close/session abort.
- Deno behavior tests cover server-side Neon Drift movement/obstacles/player collision and Orbit Breaker paddle/brick/scoring behavior plus invalid-state handling.
- CI run #51718461848 passed on exact head ce1bb73383dc4b64fbf92a906c3322821384b006: npm test, TypeScript, Vite build, Deno function type-check and Deno simulation tests. This verifies local audio routing and recorder changes. CI run #51719381365 passed on exact implementation head a67d6a65171a447174c0884e4aa6a7a362827e0f: npm integrity tests, TypeScript, Vite build, both Edge Function type-checks, game simulation tests and broadcast action/UUID/connected-host authorization tests all passed. The SQL RLS/privilege contract test is committed but awaits applying the new migration to the remote database.
- PR #1 remains open, draft, unmerged and mergeable. No frontend merge or deployment has been performed.
- Latest exact-head CI verification: run #51721657385 passed on `93e673368cb292af3b85305d66cfe2e5b33dfa01`, including the Layout editor implementation. It passed npm integrity tests, TypeScript, Vite production build, Deno checks for both Edge Functions, simulation tests and broadcast authorization tests. Earlier run #51721178498 also passed on `c53d01da13c1ada2233a3dd7d699acec4b633825`. The immediately preceding run #230 failed on an outdated UI assertion; the corrected implementation run #231 passed.

## Phase 4 remaining completion gates

1. Implemented in the frontend: Neon Drift and Orbit Breaker consume authoritative snapshots and send controller/keyboard/touch directional input; room game selection is retained across invite and reconnect restoration; spectator input is disabled. Still required: two independent authenticated browsers must verify that both clients display identical snapshots and that input/reconnect behavior remains correct under concurrent play.
2. Configure the exact deployed GameWave frontend origin in the Edge Function's GAMEWAVE_ALLOWED_ORIGIN setting and the Supabase Auth redirect allowlist. The deployed function currently defaults to http://localhost:5173.
3. Run real authenticated browser tests against the deployed Edge Function: sign-in, room creation/join, player/spectator permissions, invite redemption, session start/pause/resume/finish, input submission and snapshot reads.
4. Run at least two independent browser clients to verify Realtime roster updates, simultaneous inputs, shared authoritative snapshots, reconnect/resynchronization, host departure and session recovery.
5. Run reconnect/latency and input-rate stress tests against the live deployment and record the results.
6. Re-run CI on the final updated PR head after any implementation or test changes.

## Phase 0–3 remaining completion gates

- Phase 0: add and verify a deterministic dependency lockfile/install path; complete dependency/security and licensing/provenance review; establish the frontend deployment target and rollback procedure.
- Phase 1: perform responsive browser/mobile viewport, keyboard navigation, screen-reader and accessibility checks.
- Phase 2: expand beyond the two current game prototypes or explicitly approve the two-game initial release scope; add automated gameplay and browser E2E tests.
- Phase 3: test supported physical controllers across the agreed browser/OS/device matrix; finish gamepad button mapping/calibration where required; verify touch/controller coexistence on mobile.

## Platform truth

Browser Gamepad API support and media capture depend on browser, OS, device, secure context and explicit user permissions. Browser screen capture does not guarantee system/game audio capture. A local MediaStream preview is not a livestream. Native device capture, external console capture and arbitrary device-controller control require separately implemented and tested platform adapters.


## Phase 6 — Layout editor

An initial Layout editor workspace is now implemented in `src/components/LayoutStudio.tsx` and integrated into the app navigation. It provides panel visibility controls, drag-to-reorder, four composition presets, and named profiles persisted in browser localStorage. It is explicitly a local profile editor; it does not yet drive the actual broadcast compositor or sync profiles across devices. Advanced editing and compositor integration remain open.

## Next phase — Phase 5 broadcast studio

Phase 5 now includes the local compositor/recording implementation and LiveKit server-token and browser publish/subscribe adapters in source. The lease is 15 minutes, tied to the active room host; the signed token is separately scoped to the same room and participant. Host tokens can publish and subscribe, while connected player/spectator tokens are subscribe-only. The migration is applied and `gamewave-broadcast` is deployed ACTIVE v1. Shared TIKORA LiveKit credentials are still placeholders in source and must be configured server-side; the exact frontend origin also remains unconfigured, so live publishing has not been verified.

Implementation order:
1. CI must pass on the latest PR head, including the LiveKit browser dependency, Edge Function type-check and authorization tests.
2. Reuse TIKORA's existing LiveKit project and the exact same LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET values. Configure those values as server-side GameWave Supabase Function secrets, alongside GAMEWAVE_ALLOWED_ORIGIN. Do not create a separate LiveKit project or commit/paste real credentials.
3. Migration `gamewave_broadcast_sessions` is applied and `gamewave-broadcast` is deployed ACTIVE v1. The SQL RLS/privilege contract was verified directly: RLS enabled; anon/authenticated have no table SELECT; service_role has select/insert/update. Run authenticated host/non-host/member Edge Function tests after credentials and origin are configured.
4. Verify host publishing and viewer receiving across two independent authenticated browsers, reconnect, source removal, audio routing and cleanup.

Phase 5 is not release-complete until a real publish/receive test succeeds. Local preview, an authorization lease, and local recording must never be described as a live broadcast.


## Migration architecture — standalone and TIKORA integration

- [x] Normalize the standalone GameWave SQL source to `001_gamewave_standalone_core.sql` through `015_gamewave_broadcast_sessions.sql`.
- [x] Preserve every original applied 14-digit standalone Supabase version in `supabase/migration-manifest.json`.
- [x] Adopt TIKORA's manifest + isolated Supabase CLI materialization pattern; source config disables direct migration execution.
- [ ] Append the same 15 SQL bodies to TIKORA's global migration sequence 187–201 and verify the TIKORA migration bridge/CI before deployment.
- [ ] Verify migrations against a disposable TIKORA-compatible database before any production application.

Never run GameWave 001–015 as top-level migration numbers inside TIKORA. TIKORA's global sequence is the only production migration history after integration.
