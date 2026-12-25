# GameWave

GameWave is a standalone development repository for TIKORA's integrated premium gaming and live-broadcasting feature. It is developed and tested independently first, then integrated into TIKORA; it is not a separate competing product. Its LiveKit media transport uses the **same LiveKit project and credentials as TIKORA**. Do not create or require a separate GameWave LiveKit project.

## Product goals

- Premium game lobby and playable first-party game runtime.
- Browser Gamepad discovery, configurable mappings, touch and keyboard controls.
- Multiplayer rooms with host, player, and spectator roles.
- Broadcast workspace for screen capture, camera, microphone, chat, and stream controls.
- Saved player preferences and accessible layouts.
- A backend boundary for identity, rooms, sessions, game state, moderation, and persistence.
- Platform adapters that expose only capabilities supported by the current browser or device.

## Database and migration architecture

GameWave maintains one ordered SQL source set with clean module filenames in `supabase/migrations/`:

- `001_gamewave_standalone_core.sql`
- `002_gamewave_room_operations.sql`
- ...
- `016_gamewave_room_moderation.sql`
- `017_gamewave_ban_management.sql`

The matching `supabase/migration-manifest.json` maps each clean filename to its original 14-digit Supabase migration version and Git blob SHA-1. This preserves the 17 migration versions already applied to the standalone GameWave Supabase project. **Do not rename, rewrite, or reapply the remote migration version IDs.**

The committed `supabase/config.toml` disables direct CLI migration processing, matching TIKORA's migration workflow. Before using Supabase CLI migration commands, run:

```sh
npm run check:migrations
npm run migration:materialize -- --out /tmp/gamewave-supabase-stage
```

The materializer creates an isolated Supabase CLI work directory with timestamp-prefixed filenames. Use that generated directory for `supabase db push` or migration status checks; do not run CLI migration commands directly against the clean numbered source folder.

**When GameWave is integrated into TIKORA, TIKORA's migration manifest is authoritative.** TIKORA already has a single global sequence (currently 001–186). GameWave's 17 SQL bodies are appended there as TIKORA migrations 187–203 with globally unique versions. The GameWave 001–017 filenames are never copied into TIKORA's root migration directory, so there are no numbering, filename, or migration-history collisions. The same SQL is used in standalone and integrated deployments; only the repository-level sequence/manifest entry changes.

The standalone project and integrated TIKORA project are separate deployment targets. Do not apply the standalone migration history to the TIKORA database, and do not create a second GameWave migration ledger inside TIKORA.

## Development

Install dependencies with `npm install`, copy `.env.example` to `.env`, replace the deliberately non-working public GameWave Supabase placeholders for standalone authenticated testing, and run `npm run dev`. When integrated, GameWave uses TIKORA's existing Supabase project, Auth identity, user data and existing LiveKit project/credentials. The LiveKit server URL, API key, and API secret must be the same TIKORA values and must remain server-side; never put them in Vite variables, browser code, or source control.

The broadcast function mints 15-minute room-scoped LiveKit JWTs using server-only `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` values. Hosts can publish and subscribe; connected players/spectators receive subscribe-only grants. The API secret never reaches the browser. The browser client publishes composed program tracks and attaches subscribed remote tracks. The broadcast-session table is RLS-enabled and inaccessible to browser roles.

The current simulation supports Neon Drift and Orbit Breaker. Both game canvases render server-owned snapshots and submit player input through the authenticated sync hook; spectator input is blocked. Real two-client gameplay, reconnect, latency and LiveKit publish/receive verification remain release gates.

## Platform capabilities

Browser APIs such as Gamepad, `getDisplayMedia`, `getUserMedia`, `MediaRecorder`, and WebRTC require secure contexts, browser support, and explicit user permission. Device-level capture and native controller support are platform-specific. The broadcast studio provides local screen and A/V previews, a canvas-composed 16:9 program stage, optional camera picture-in-picture, local WebM recording, and LiveKit room publishing/subscriptions. Microphone and browser-supported shared-screen audio are independently muteable; some browsers and display targets do not expose system audio.

## Security

Never commit credentials. Keep service-role keys and LiveKit secrets server-side. Room membership, role checks, game state validation, and broadcast authorization must be enforced by a trusted backend.

## Delivery status

See [docs/DELIVERY_CHECKLIST.md](docs/DELIVERY_CHECKLIST.md) for phase-by-phase implementation and verification status.


### Integrated client binding

When the GameWave module is hosted by TIKORA, import `bindTikoraSupabaseClient` from the GameWave Supabase adapter and pass the application's already-created `supabase` singleton before rendering the feature. This shares the existing TIKORA auth session and prevents GameWave from creating an independent integrated auth identity. The adapter throws if this binding is attempted while `VITE_GAMEWAVE_MODE` is not `tikora`.


## Classic Game Library migration

The first-party browser game collection previously associated with Tikora Academy is now included in `public/legacy/` and served by GameWave at `/legacy/`. The React GameWave Game Library links directly to this collection. Course quizzes and formal learning assessments remain in Academy.
