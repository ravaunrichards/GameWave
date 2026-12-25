# GameWave standalone delivery checklist

This checklist is the source of truth for the independent GameWave repository. A phase is not complete merely because its UI exists; each phase requires implementation, automated tests, and platform verification.

| Phase | Scope | Status |
|---|---|---|
| 0 | Repository foundation, architecture, security boundaries | PARTIAL — standalone repository and CI workflow committed; latest full CI run #82 passed on commit `360659c392cbd053c09dc53e9a50bc5e777d5dfe`; subsequent code or test changes require a fresh latest-head run |
| 1 | Standalone shell, navigation, responsive workspace | PARTIAL — responsive shell and five workspaces committed; accessibility and browser QA pending |
| 2 | Game library and playable first-party game runtimes | PARTIAL — Neon Drift and Orbit Breaker playable prototypes committed; broader game QA pending |
| 3 | Controller adapter, mapping, calibration, virtual controls | PARTIAL — browser detection, persistent keyboard remapping, axis/deadzone/inversion, validated profile loading, touch controls and best-effort haptics; broad device QA pending |
| 4 | Multiplayer rooms, authoritative roles, synchronization | IN PROGRESS — authenticated rooms, public join, hashed invites, host/player/spectator roles, Realtime presence, host session lifecycle, atomic snapshot sequence writes, recursive payload validation, and authenticated active-room/session recovery after reload, and room-membership authorization before leave/close, persisted presence heartbeat, stale-presence expiry, and room-scoped cleanup to avoid cross-room writes; latest scoped-cleanup change requires CI and live backend verification; reconnect/latency stress tests and authoritative game simulation remain |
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
- CI run #82 passed on commit `360659c392cbd053c09dc53e9a50bc5e777d5dfe`: integrity checks, TypeScript, Vite production build, Deno setup and Edge Function typecheck all succeeded. This run predates the room-scoped presence cleanup migration and its regression assertions.
- Live backend setup remains blocked until a dedicated GameWave Supabase project is provisioned and its URL/public key and server-side secrets are configured through secure project settings. Never put credentials in the repository or chat.

## Remaining Phase 4 completion gates

- Deploy all migrations, including `20261225000800_gamewave_room_scoped_presence_cleanup.sql`, to a dedicated GameWave Supabase project and verify the recovery RPC, RLS policies, room lifecycle and atomic state-write RPC against a real authenticated database.
- Verify room-scoped stale-presence expiry with migration-level integration tests and reconnect/latency/resynchronization stress tests.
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
