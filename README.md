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

Install dependencies with `npm install`, copy `.env.example` to `.env`, and run `npm run dev`. The app runs without a backend for local solo play and the local capture preview. To enable multiplayer, provision a dedicated GameWave Supabase project, apply every SQL migration in `supabase/migrations` in order, configure email authentication redirects, and set `VITE_GAMEWAVE_SUPABASE_URL` plus `VITE_GAMEWAVE_SUPABASE_ANON_KEY`. Rebuild after changing Vite environment values. Never put a service-role key in a `VITE_` variable. Deploy `supabase/functions/gamewave-state` with JWT verification enabled and configure `GAMEWAVE_ALLOWED_ORIGIN` to the exact GameWave web origin (local development defaults to `http://localhost:5173`). The Edge Function uses the project service-role key only server-side; authenticated players submit directional inputs, and the server validates roles, advances supported game state, applies rate limits and commits atomic snapshots. The current simulation supports Neon Drift and Orbit Breaker; the client game canvases still require end-to-end shared-state integration before Phase 4 can be signed off.

The repository is being built in verifiable increments. Browser APIs such as Gamepad, getDisplayMedia, getUserMedia, and WebRTC require secure contexts and explicit user permission. Device-level capture and native controller support are platform-specific and must not be represented as universally available.

## Security

Never commit credentials. Use environment variables and keep privileged service keys server-side. Room membership, role checks, game state validation, and broadcast authorization must be enforced by a trusted backend before production use.

## Delivery status

See [docs/DELIVERY_CHECKLIST.md](docs/DELIVERY_CHECKLIST.md) for phase-by-phase implementation and verification status.


## Controller feedback

Both playable games use the saved controller vibration preference for best-effort dual-rumble feedback when the connected browser gamepad exposes a supported vibration actuator. Unsupported devices, browsers, and rejected haptic requests are non-fatal; keyboard and touch play remain unaffected.

Controller profiles are normalized when loaded and saved. Invalid key values, duplicate left/right bindings, invalid axis indexes, non-finite deadzones, and malformed stored JSON fall back to safe defaults.
