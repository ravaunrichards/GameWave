# GameWave standalone delivery checklist

This checklist is the source of truth for the independent GameWave repository. A phase is not complete merely because its UI exists; each phase requires implementation, automated tests, and platform verification.

| Phase | Scope | Status |
|---|---|---|
| 0 | Repository foundation, architecture, security boundaries | PARTIAL — standalone repository bootstrapped; CI run #63 passed on the current PR head; atomic snapshot-write hardening added afterward and requires a fresh latest-head CI run |
| 1 | Standalone shell, navigation, responsive workspace | PARTIAL — initial responsive shell and five workspaces committed; accessibility and browser QA pending |
| 2 | Game library and playable first-party game runtimes | PARTIAL — Neon Drift and Orbit Breaker playable prototypes committed; Pixel Arena and broader game QA pending |
| 3 | Controller adapter, mapping, calibration, virtual controls | PARTIAL — browser detection, persistent keyboard remapping, axis selection/deadzone/inversion, validated profile loading, and best-effort dual-rumble feedback where supported; broad device QA pending |
| 4 | Multiplayer rooms, authoritative roles, synchronization | PARTIAL — authenticated email-link UI, room discovery/creation, public join, hashed invite redemption, host/player/spectator roles, realtime room presence, host-controlled start/pause/resume/finish lifecycle, member/host room-leave controls, and host-authorized state snapshot relay with serialized atomic sequence enforcement; state payloads now have recursive depth/node/array/object/string/key limits and reject prototype-sensitive keys; backend deployment, integration tests, reconnect recovery, and server-simulated game authority pending |
| 5 | Broadcast capture, preview, audio/video lifecycle, publishing | PARTIAL — local screen and A/V capture only |
| 6 | Layout editor, profiles, preferences, session recovery | NOT STARTED |
| 7 | Backend, persistence, authentication, APIs, moderation | PARTIAL — dedicated Supabase client/auth integration, RPC client, Edge Function state relay and schema migrations and atomic snapshot-write RPC committed; recursive state-shape validation added; project provisioning, migration execution, rate limits, moderation and authoritative simulation service pending |
| 8 | Native platform adapters and device integrations | NOT STARTED |
| 9 | Security, accessibility, performance, observability | NOT STARTED |
| 10 | Automated QA, real-device QA, release readiness | NOT STARTED |

## Implemented in the initial foundation

- Standalone React + TypeScript + Vite application entry point.
- Responsive command-center shell and navigation.
- Capability reporting for browser gamepad, media capture, and secure context.
- Browser Gamepad API connection detection and live polling.
- Saved keyboard bindings and gamepad axis/deadzone/inversion settings, used by both games; stored profiles are normalized and invalid/corrupt values fall back safely.
- Two playable GameWave originals: Neon Drift and Orbit Breaker, both supporting configured keyboard, touch, and gamepad-axis steering with saved best scores.
- Dedicated Supabase email-link sign-in, authenticated public-room discovery, room creation, player/spectator joining, one-use hashed invites, and host session controls.
- User-initiated local screen capture and camera/microphone capture with explicit browser permission.
- Local stage preview and stop controls.
- Five stage layout selection presets (visual selection only; full editor not yet implemented).
- Explicit UI messaging that local capture is not a published livestream.
- Typed standalone multiplayer RPC client, Supabase email-link auth UI, public room discovery, room creation/joining, hashed invite creation/redemption, and dedicated schema/RLS migrations for rooms, memberships, sessions, snapshots, profiles, and audit events.
- No TIKORA dependency and no hard-coded service credentials.

## Latest implementation checkpoint\n\n- PR #1 head `047cd836f170968b4973efe03f4cc07a0767d0b2` added recursive state payload validation to the multiplayer Edge Function.\n- The integrity script now asserts the payload complexity, depth, collection-size, and unsafe-key guards.\n- GitHub Actions run #66 passed on the prior head `d1e6bc4d4804d116aa7f38e5a743479112098890`; a new run on the current head is required before this checkpoint can be marked CI-verified.\n- Live backend setup is blocked until a dedicated Supabase project is provisioned and its URL/public key and server-side secrets are configured through secure project settings. No credentials belong in this repository or chat.\n\n## Required before calling the product complete

- Additional first-party game runtimes (Pixel Arena is intentionally not advertised until playable), automated gameplay/input tests, and game QA.
- Controller profiles, remapping, calibration, virtual touch controls, disconnect handling, haptics integration, and device compatibility matrix.
- Provision a dedicated GameWave Supabase project, apply all migrations, configure email redirect allow-lists, and run policy/RPC integration tests before enabling multiplayer for users.
- Authenticated multiplayer backend with server-authoritative membership, role enforcement, game state, invites, presence, and reconnect.
- Real streaming provider integration with token issuance, publication, subscriptions, moderation, and reconnect.
- Camera/mic/screen source composition, device selection, audio routing/mixing, mute controls, and lifecycle cleanup.
- Persistent user settings, room/session recovery, and layout editor.
- Native Android/iOS adapters where platform capabilities and permissions allow.
- Database migrations, API contracts, rate limits, audit events, abuse controls, and operational dashboards.
- Unit, integration, end-to-end, security, accessibility, performance, and physical-device tests.
- Run the repository integrity check, TypeScript typecheck, production build, and Deno Edge Function check in GitHub Actions on the exact latest commit after atomic-write changes.
- CI green on the exact release commit; production deployment smoke tests and rollback plan.

## Platform truth

Browser Gamepad API support and media capture depend on browser, OS, device, secure context, and explicit user permissions. Browser screen capture does not guarantee system/game audio capture. A local MediaStream preview is not a livestream. Native device capture, external console capture, and arbitrary device-controller control require separately implemented and tested platform adapters.
