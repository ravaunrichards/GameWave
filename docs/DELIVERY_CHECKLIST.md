# GameWave standalone delivery checklist

This is the authoritative phase tracker for the independent GameWave repository. A phase is complete only when implementation, automated tests, and required platform verification are complete. A green CI run does not substitute for browser, multi-client, or physical-device verification.

## Phase status

| Phase | Scope | Status | Evidence / remaining work |
|---|---|---|---|
| 0 | Repository foundation, architecture, security boundaries | IMPLEMENTED — release hygiene pending | Standalone Vite/React/TypeScript repository, Supabase project separation, placeholder-only `.env.example`, CI workflow, and documented architecture exist. CI run #51717733391 passed on exact head bbf5ce42602158f6021ad4347504bae3f40ad73e; CI run #51718066887 passed on exact head 3038441e05a693b65b9fd641ec21d071bb026e83: npm test, TypeScript, Vite build, Deno function type-check and Deno simulation tests. CI run #51718461848 passed on exact head ce1bb73383dc4b64fbf92a906c3322821384b006: npm test, TypeScript, Vite build, Deno function type-check and Deno simulation tests. Remaining: deterministic lockfile/npm ci, formal license/provenance decision, dependency/security audit workflow, production hosting and deployment/rollback verification. |
| 1 | Standalone shell, navigation, responsive workspace | IMPLEMENTED — browser QA pending | Command center, game library, multiplayer, broadcast and preferences workspaces are present. Responsive layout and accessibility still need real-browser/mobile checks, keyboard-only navigation, screen-reader review and viewport regression tests. |
| 2 | Game library and playable first-party game runtimes | PARTIAL | Neon Drift and Orbit Breaker are playable local prototypes with scoring/restart and local best-score persistence. The planned broader premium game library, gameplay balance, automated browser gameplay tests and end-to-end playthrough QA are not complete. |
| 3 | Controller adapter, mapping, calibration, virtual controls | PARTIAL | Browser Gamepad detection, keyboard remapping, axis selection/deadzone/inversion, persistent validated profiles, touch controls and best-effort rumble exist. Actual controller model/OS/browser matrix testing, gamepad button remapping/calibration and mobile-device verification remain. |
| 4 | Multiplayer rooms, authoritative roles, synchronization | BACKEND IMPLEMENTED — END-TO-END GAMEPLAY SIGN-OFF PENDING | Dedicated backend and migrations are live; authoritative simulation and server-side rate limiting are implemented; SQL and Deno tests pass. The active room game key is carried into the selected game runtime. Neon Drift and Orbit Breaker now render server-owned snapshots and submit controller/keyboard/touch directional input through the authenticated sync hook; spectators are blocked in both the UI and hook. This is implementation evidence, not end-to-end sign-off: authenticated browser-to-Edge-Function testing, two-client Realtime/reconnect verification, latency stress tests, and production-origin CORS/Auth redirect configuration remain. Do not close Phase 4 until these pass. |
| 5 | Broadcast capture, preview, composition, audio/video lifecycle, publishing | IN PROGRESS — LOCAL PROGRAM STAGE IMPLEMENTED | Local screen and A/V capture preview, canvas-based 16:9 screen-first program compositor with optional camera picture-in-picture, independently muteable microphone and browser-supported shared-screen audio tracks, and MediaRecorder recording of composed program output are implemented. Screen capture requests optional shared audio; availability depends on browser and selected display target. Ending one audio track does not intentionally terminate video recording. Local WebM download remains. No provider publishing, server-issued broadcast authorization, or real publish/receive verification. Browser/device QA, long-recording/storage behavior, download verification and source-loss tests remain. |
| 6 | Layout editor, profiles, preferences | NOT IN SCOPE OF THIS CHECKPOINT | Visual layout editor and persistent layout profiles remain. |
| 7 | Backend, persistence, authentication, APIs, moderation | PARTIAL / CONTINUES BEYOND PHASE 4 | Core identity, room, session and state backend exists. Full moderation, abuse controls, operational dashboards and production monitoring remain. |
| 8 | Native platform adapters and device integrations | NOT IN SCOPE OF THIS CHECKPOINT | Native Android/iOS adapters remain. |
| 9 | Security, accessibility, performance, observability | PARTIAL / CONTINUES BEYOND PHASE 4 | Supabase advisors currently report no findings; this is not a substitute for application security, accessibility, performance and observability test suites. |
| 10 | Automated QA, real-device QA, release readiness | NOT IN SCOPE OF THIS CHECKPOINT | Full E2E/real-device QA, production deployment smoke tests and rollback remain. |

## Verified current backend state

- Dedicated GameWave Supabase project: uqvdyzsyajcctdbnlrny in us-east-1; separate from TIKORA.
- 14 migrations are recorded as applied in the remote migration history.
- Eight gamewave_* public tables were verified with RLS enabled.
- gamewave-state Edge Function is ACTIVE at version 6 with JWT verification enabled.
- Supabase security, performance and health advisor checks report complete with no findings.
- supabase/tests/gamewave_phase4_integration.sql passed against the dedicated database in a rollback transaction. Coverage includes room capacity, one-use invites, host authorization, active-room recovery, presence heartbeat/stale expiry, pause/resume, authoritative commits, stale-sequence rejection, spectator write rejection, input rate limiting, member leave authorization and host close/session abort.
- Deno behavior tests cover server-side Neon Drift movement/obstacles/player collision and Orbit Breaker paddle/brick/scoring behavior plus invalid-state handling.
- CI run #51718066887 passed on exact head 3038441e05a693b65b9fd641ec21d071bb026e83: npm test, TypeScript, Vite build, Deno Edge Function typecheck and Deno simulation tests. The run includes recorder source-listener cleanup and the preceding compositor controls. Shared-screen audio routing, recording telemetry and capture UI changes are newer and require their own CI confirmation.
- PR #1 remains open, draft, unmerged and mergeable. No frontend merge or deployment has been performed.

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


## Next phase — Phase 5 broadcast studio

Phase 5 is the active implementation phase, but it is not release-complete. The studio now has local screen and camera/microphone preview, a canvas-composed 16:9 program output with a toggleable camera picture-in-picture, a separate muteable microphone audio track, and MediaRecorder local recording with downloadable WebM output. It still does not provide provider connection, server-issued publishing authorization, or a verified live broadcast.

Implementation order:
1. NEXT: build a single program-stage compositor that combines gameplay/screen and optional camera/microphone sources without taking ownership of the game audio path.
2. Implemented partially: local MediaRecorder start/stop/error/source-ended handling and downloadable WebM output; still needs browser-format/device tests, camera overlay composition and long-recording/storage tests.
3. Add provider-neutral broadcast session lifecycle and server-side authorization; never place provider secrets in browser environment variables.
4. Integrate a selected streaming provider only after provider choice, credentials/secrets, allowed origins, and deployment target are configured.
5. Verify a real publish/receive session, reconnect behavior, audio routing, source removal, and cleanup on browser/device changes.

Phase 5 acceptance is blocked on the provider and production deployment configuration. Local preview or local recording must never be described as a live broadcast.
