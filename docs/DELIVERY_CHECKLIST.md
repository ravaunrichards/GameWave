# GameWave standalone delivery checklist

This checklist is the source of truth for the independent GameWave repository. A phase is not complete merely because its UI exists; each phase requires implementation, automated tests, and platform verification.

| Phase | Scope | Status |
|---|---|---|
| 0 | Repository foundation, architecture, security boundaries | PARTIAL — standalone repository and CI workflow committed; latest full CI run #126 passed on commit `caae22cca81b9737a4bf83b530262b3c44c91692`; subsequent code or test changes require a fresh latest-head run |
| 1 | Standalone shell, navigation, responsive workspace | PARTIAL — responsive shell and five workspaces committed; accessibility and browser QA pending |
| 2 | Game library and playable first-party game runtimes | PARTIAL — Neon Drift and Orbit Breaker playable prototypes committed; broader game QA pending |
| 3 | Controller adapter, mapping, calibration, virtual controls | PARTIAL — browser detection, persistent keyboard remapping, axis/deadzone/inversion, validated profile loading, touch controls and best-effort haptics; broad device QA pending |
| 4 | Multiplayer rooms, authoritative roles, synchronization | IN PROGRESS — repository implementation now includes authenticated rooms, public join, hashed invites, host/player/spectator roles, Realtime presence and heartbeat, session lifecycle/recovery, room-scoped stale-presence cleanup, atomic state commits, recursive payload validation, incremental snapshot polling, a reconnecting client sync hook, player input submission, and server-side Neon Drift/Orbit Breaker simulation with role checks, optimistic sequence retries, per-player 30-input/second rate limiting, and Deno behavior tests for movement, obstacles, collisions, scoring, and invalid states. CI run #98 passed. Dedicated project provisioned; all 12 migrations applied; Edge Function deployed; live RLS/RPC/Realtime tests, reconnect/latency stress tests, and server-authoritative input simulation is implemented; the live SQL integration suite is checked in at `supabase/tests/gamewave_phase4_integration.sql` and passed against the dedicated project inside a rollback transaction. Authenticated Edge Function HTTP tests, realtime multi-client tests, and reconnect/latency stress tests remain hard completion gates. The latest full CI run must pass the Deno simulation tests and the new SQL suite integrity checks. |
| 5 | Broadcast capture, preview, audio/video lifecycle, publishing | PARTIAL — local screen and A/V capture only; no provider publishing or token issuance |
| 6 | Layout editor, profiles, preferences, session recovery | NOT STARTED — session recovery is covered in Phase 4; visual layout editor and persistent layout profiles remain |
| 7 | Backend, persistence, authentication, APIs, moderation | PARTIAL — schema/RLS migrations, RPC lifecycle, atomic snapshot writes and Edge Function relay committed; dedicated project provisioning, migration execution, rate limits, moderation and live integration tests pending |
| 8 | Native platform adapters and device integrations | NOT STARTED |
| 9 | Security, accessibility, performance, observability | NOT STARTED |
| 10 | Automated QA, real-device QA, release readiness | NOT STARTED |

## Latest implementation checkpoint

- Earlier CI run #69 passed integrity tests, TypeScript, Vite production build and Deno Edge Function typecheck on commit `f6e7a3161281c0ff4a626c6945b37d84974d415d`.
- Added `gamewave_get_my_active_room()`, an authenticated recovery RPC that restores the signed-in user's most recent non-closed room, role and active session, and marks their membership connected. A later forward-only migration scopes stale-presence expiry to the caller's most recent active room, preventing each recovery request from writing across unrelated rooms.
- Added frontend recovery on auth-session restoration so reloads can restore the room, host controls and active session context.
- Added integrity assertions for recovery and invite role restoration. A new CI run on the latest PR head is required before these changes are marked CI-verified.\n- Audited the room-leave SECURITY DEFINER RPC and found that any signed-in user could invoke it against an arbitrary room ID and create audit noise. Added a forward-only migration requiring actual membership before a member leaves or the host closes the room, plus integrity regression checks.
- Added a 30-second persisted presence heartbeat, reconnecting/disconnected state transitions, cleanup handling, and a forward-only stale-presence expiry migration (90-second inactivity). Membership is retained when presence expires.
- CI run #98 passed on commit `caae22cca81b9737a4bf83b530262b3c44c91692`: integrity checks (including state-sync polling, sequence cursor/serialization, room-scoped presence cleanup and RPC input guards), TypeScript, Vite production build, Deno setup and Edge Function typecheck all succeeded.
- Added authenticated incremental snapshot reads (`afterSequence`) and a React sync hook with retry/backoff, abortable polling, separate read/write sequence cursors, serialized input submission, and sync status in the multiplayer hub.
- Added server-authoritative Neon Drift and Orbit Breaker simulation. Clients submit only directional input; the Edge Function validates membership/role, computes state, and commits through an atomic sequence-checked service-role RPC. Input is limited to 30 events per player per second.
- Added Deno behavior tests for movement, obstacle generation, player collisions, paddle movement, brick collisions, scoring, and invalid game/state payloads.
- Added and executed `supabase/tests/gamewave_phase4_integration.sql` against the live dedicated database in a rollback transaction. Synthetic auth claims exercised room capacity, one-use invites, host-only session start, pause/resume, active-room recovery, heartbeat/stale-presence expiry, authoritative writes, stale sequence rejection, spectator write rejection, input rate limiting, member leave authorization, and host close/session abort.
- Dedicated GameWave Supabase project `uqvdyzsyajcctdbnlrny` is provisioned in `us-east-1`; all 14 migrations are applied; `gamewave-state` Edge Function is deployed (version 6) with JWT verification enabled. Database advisors report zero security, performance, or health findings. A rollback-safe live SQL integration suite passed room creation, capacity enforcement, single-use invites, host authorization, active-room recovery, authoritative commits, stale-sequence rejection, spectator write rejection, input rate limiting, member leave authorization, and host close/session abort. Local frontend config is in `.env.example`; production frontend origin and Auth redirect allowlist still need to be set when the deployed frontend domain is known. Never put service-role credentials in the repository or chat.

## Remaining Phase 4 completion gates

- Provision a dedicated GameWave Supabase project (do not reuse the TIKORA project), apply all migrations including `20261225025549_gamewave_room_scoped_presence_cleanup.sql`, deploy the Edge Function, and verify recovery RPC, RLS policies, room lifecycle and atomic state-write RPC against a real authenticated database.
- Verify room-scoped stale-presence expiry, incremental snapshot reads/writes, duplicate/out-of-order sequence rejection, and reconnect/latency/resynchronization stress tests with authenticated users against the live database and Edge Function.
- Add server-authoritative game rules/state simulation and anti-cheat boundaries; current snapshot relay is host-authorized transport, not authoritative simulation.
- Verify host departure, member departure, invite redemption, room capacity, concurrent joins, duplicate sequence writes, expired sessions and session recovery.
- Do not mark Phase 4 complete until automated and live backend integration tests pass.

## Remaining product completion gates

- More playable first-party games and automated gameplay/input tests.
- Real streaming provider integration with token issuance, publication, subscriptions, moderation and reconnect.
- Camera/mic/screen source composition, device selection, audio routing/mixing, mute controls and lifecycle cleanup.
- Full visual layout editor and persistent user layout preferences.
- Native Android/iOS adapters where platform capabilities and permissions allow.
- Database/API rate limits, audit review, abuse controls and operational dashboards.
- Unit, integration, end-to-end, security, accessibility, performance and physical-device tests.
- Latest-head CI green, production deployment smoke tests and rollback plan.

## Platform truth

Browser Gamepad API support and media capture depend on browser, OS, device, secure context and explicit user permissions. Browser screen capture does not guarantee system/game audio capture. A local MediaStream preview is not a livestream. Native device capture, external console capture and arbitrary device-controller control require separately implemented and tested platform adapters.
