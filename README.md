# GameWave

GameWave is a standalone development repository for TIKORA's integrated premium gaming and live-broadcasting feature. It is developed and tested independently first, then integrated into TIKORA; it is not a separate competing product. Its LiveKit media transport uses the **same LiveKit project and credentials as TIKORA**. Do not create or require a separate GameWave LiveKit project.

## Product goals

- Premium game lobby and playable first-party game runtime.
- Browser gamepad discovery, configurable mappings, touch and keyboard controls.
- Multiplayer rooms with host, player, and spectator roles.
- Broadcast workspace for screen capture, camera, microphone, chat, and stream controls.
- Saved player preferences and accessible layouts.
- A backend boundary for identity, rooms, sessions, game state, moderation, and persistence.
- Platform adapters that expose only capabilities supported by the current browser or device.

## Development

Install dependencies with `npm install`, copy `.env.example` to `.env`, replace the deliberately non-working public GameWave Supabase placeholders for authenticated features, and run `npm run dev`. GameWave uses its dedicated Supabase backend for development, while LiveKit is shared with TIKORA. The LiveKit server URL, API key, and API secret must be the same TIKORA values and must remain server-side in Supabase Edge Function secrets; never put them in Vite variables, browser code, or source control. The placeholders in `.env.example` are documentation only and are not working credentials.

A committed deterministic lockfile and `npm ci` workflow are still release-hygiene requirements. The app runs without a backend for local solo play and local capture preview. To enable multiplayer, configure the dedicated GameWave Supabase project, apply migrations in `supabase/migrations`, configure Auth redirects, and set `VITE_GAMEWAVE_SUPABASE_URL` plus `VITE_GAMEWAVE_SUPABASE_ANON_KEY`. Deploy `supabase/functions/gamewave-state` and `supabase/functions/gamewave-broadcast` with JWT verification enabled. Configure `GAMEWAVE_ALLOWED_ORIGIN` to the exact frontend origin (local development defaults to `http://localhost:5173`).

The broadcast function mints 15-minute room-scoped LiveKit JWTs using the shared TIKORA `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` values. Hosts can publish and subscribe; connected players/spectators are subscribe-only. The API secret never reaches the browser. The browser client publishes composed program tracks and attaches subscribed remote tracks. The broadcast-session table is RLS-enabled and inaccessible to browser roles. Run `supabase/tests/gamewave_broadcast_authorization.sql` after applying the migration to verify this boundary. Live publish/receive still requires the shared LiveKit secrets to be configured in the GameWave Edge Function secret store and two authenticated clients to complete publish/receive and reconnect tests.

The current simulation supports Neon Drift and Orbit Breaker. Both game canvases render server-authoritative snapshots and submit player input through the authenticated sync hook; spectator input is blocked. Phase 4 still requires two independent authenticated browser clients to verify shared gameplay, reconnect/resynchronization, Realtime presence, latency behavior, and production-origin configuration.

## Platform capabilities

Browser APIs such as Gamepad, `getDisplayMedia`, `getUserMedia`, `MediaRecorder`, and WebRTC require secure contexts, browser support, and explicit user permission. Device-level capture and native controller support are platform-specific. The broadcast studio provides local screen and A/V previews, a canvas-composed 16:9 program stage, optional camera picture-in-picture, local WebM recording, and LiveKit room publishing/subscriptions. Microphone and browser-supported shared-screen audio are independently muteable; some browsers and display targets do not expose system audio.

## Security

Never commit credentials. Keep service-role keys and LiveKit secrets server-side. Room membership, role checks, game state validation, and broadcast authorization must be enforced by a trusted backend.

## Delivery status

See [docs/DELIVERY_CHECKLIST.md](docs/DELIVERY_CHECKLIST.md) for phase-by-phase implementation and verification status.
