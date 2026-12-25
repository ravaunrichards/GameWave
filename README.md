# GameWave

GameWave is an independent gaming and live-broadcasting workspace. It is designed to run as its own product first, with optional integrations into TIKORA added only after the standalone product is complete.

## Product goals

- A standalone game lobby and playable first-party game runtime.
- Browser gamepad discovery and configurable input mappings.
- Multiplayer rooms with host, player, and spectator roles.
- Broadcast workspace for screen capture, camera, microphone, chat, and stream controls.
- Saved player preferences and accessible layouts.
- A backend boundary for identity, rooms, sessions, game state, moderation, and persistence.
- Platform adapters that expose only capabilities actually supported by the current browser or device.

## Development

Install dependencies with `npm install`, copy `.env.example` to `.env`, replace its deliberately non-working public Supabase placeholders for authenticated features, and run `npm run dev`. The template contains no real credentials; privileged service-role and streaming-provider secrets belong only in server-side secret storage. A committed deterministic lockfile and `npm ci` workflow are still release-hygiene requirements; do not treat the current install path as reproducible. The app runs without a backend for local solo play and the local capture preview. To enable multiplayer, provision a dedicated GameWave Supabase project, apply every SQL migration in `supabase/migrations` in order, configure email authentication redirects, and set `VITE_GAMEWAVE_SUPABASE_URL` plus `VITE_GAMEWAVE_SUPABASE_ANON_KEY`. Rebuild after changing Vite environment values. Never put a service-role key in a `VITE_` variable. Deploy `supabase/functions/gamewave-state` and `supabase/functions/gamewave-broadcast` with JWT verification enabled and configure `GAMEWAVE_ALLOWED_ORIGIN` to the exact GameWave web origin (local development defaults to `http://localhost:5173`). The Edge Functions use the project service-role key only server-side; authenticated players submit directional inputs, and the server validates roles, advances supported game state, applies rate limits and commits atomic snapshots. The broadcast function checks the signed-in user and connected room membership, then creates a 15-minute private host authorization lease. LiveKit is the initial media transport: the Edge Function mints 15-minute room-scoped JWTs from `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`; host tokens can publish and subscribe, while player/spectator tokens are subscribe-only. The API secret never reaches the browser. The browser client publishes the composed program tracks and attaches subscribed remote tracks for viewers. The broadcast-session table is RLS-enabled and inaccessible to browser roles; only the server service role can access it. Run `supabase/tests/gamewave_broadcast_authorization.sql` after applying the migration to verify this database boundary. Live publish/receive still requires configured LiveKit secrets, deployed function, two authenticated browsers and a successful media test. The current simulation supports Neon Drift and Orbit Breaker. Both game canvases now render server-authoritative snapshots and submit player input through the authenticated sync hook; spectator input is blocked. Phase 4 still requires two independent authenticated browser clients to verify shared gameplay, reconnect/resynchronization, Realtime presence, latency behavior, and production-origin configuration.

The repository is being built in verifiable increments. Browser APIs such as Gamepad, getDisplayMedia, getUserMedia, MediaRecorder, and WebRTC require secure contexts, browser support, and explicit user permission. Device-level capture and native controller support are platform-specific and must not be represented as universally available. The broadcast studio provides local screen and camera/microphone previews, a canvas-composed 16:9 program stage with optional camera picture-in-picture, a MediaRecorder local recording with downloadable WebM output, and a LiveKit room client for host publishing and viewer subscriptions. Microphone and browser-supported shared-screen audio are carried as separate, independently muteable program tracks. When sharing a tab or window, select the browser's audio-sharing option if available; some browsers and display targets do not expose system audio. Ending one audio source does not stop an otherwise active video recording. LiveKit publishing is implemented in source but is not production-verified until the new Edge Function is deployed with valid server-side secrets and two independent clients complete publish/receive and reconnect tests.

## Security

Never commit credentials. Use environment variables and keep privileged service keys server-side. Room membership, role checks, game state validation, and broadcast authorization must be enforced by a trusted backend before production use.

## Delivery status

See [docs/DELIVERY_CHECKLIST.md](docs/DELIVERY_CHECKLIST.md) for phase-by-phase implementation and verification status.


## Controller feedback

Both playable games use the saved controller vibration preference for best-effort dual-rumble feedback when the connected browser gamepad exposes a supported vibration actuator. Unsupported devices, browsers, and rejected haptic requests are non-fatal; keyboard and touch play remain unaffected.

Controller profiles are normalized when loaded and saved. Invalid key values, duplicate left/right bindings, invalid axis indexes, non-finite deadzones, and malformed stored JSON fall back to safe defaults.
