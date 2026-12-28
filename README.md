# GameWave

GameWave is a feature inside TIKORA, not a separate platform or backend. The
TIKORA application is the single source of truth for identity, authentication,
database, storage, realtime, and provider configuration.

## Shared platform requirements

- Use the one existing TIKORA Supabase project for every GameWave operation.
- Bind the already-created TIKORA Supabase client with
  `the verified in-memory TIKORA auth bridge` before mounting GameWave.
- Do not create a GameWave Supabase client, project, auth session, URL, key,
  migration ledger, or separate user identity.
- Use TIKORA's existing LiveKit project and protected server-side credentials.
- Keep GameWave feature tables and access policies namespaced inside TIKORA's
  shared project, with RLS and server-side authorization.
- TIKORA's global migration manifest is authoritative. GameWave SQL is
  integrated into that sequence only after review; do not push this repository's
  migration folder to a separate Supabase project.

## Repository role

This repository is the independently developed source package for the
integrated TIKORA GameWave feature. Standalone development means developing
and testing this feature in isolation; it does not mean provisioning a second
Supabase project or separate authentication system.

## Product goals

- Premium game lobby and playable first-party game runtime.
- Browser Gamepad discovery, configurable mappings, touch and keyboard controls.
- Multiplayer rooms with host, player, and spectator roles.
- Broadcast workspace with screen capture, camera/microphone capture, host program composition, source-scoped LiveKit publishing, and local recording.
- Saved player preferences and accessible layouts.
- Backend boundary for identity, rooms, sessions, game state, moderation, and persistence.

## Device compatibility and 3D validation

- Device capability report: `/benchmarks/device-compatibility.html`.
- Matched Three.js/Babylon.js benchmark: `/benchmarks/3d-engine.html`.
- Game launch exposes unified **Auto / Low / Balanced / High** graphics profiles. Auto uses device capability hints at startup and measured frame rate during play; native GameWave canvas and WebGL games adapt render resolution or visual workload without changing game physics or controller input.
- Follow `docs/3D_DEVICE_BENCHMARK_RUNBOOK.md`; exact model, OS, browser and physical testing are required before certification.

## Development

Install dependencies with `npm install`, then run `npm run dev`. Standalone GameWave authenticates directly against the existing TIKORA Supabase
project and Auth tenant using `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY` (with the legacy anon-key fallback only where
needed). Embedded GameWave receives the active TIKORA access token, project URL
and publishable key through the source- and origin-verified parent bridge; it
does not persist a second auth session or receive a refresh token. These are two
runtime modes against the same TIKORA project—not separate GameWave backends,
projects or identities. No GameWave-specific Supabase URL/key variables are used.

The LiveKit server URL, API key, and API secret must be the same TIKORA values
and remain server-side. Never put them in Vite variables, browser code, or
source control.

## Security

Never commit credentials. Keep service-role keys and LiveKit secrets server-side.
Room membership, role checks, game state validation, and broadcast authorization
must be enforced by a trusted TIKORA backend.

## Delivery status

See [docs/DELIVERY_CHECKLIST.md](docs/DELIVERY_CHECKLIST.md) for phase-by-phase
implementation and verification status.

## Host-controlled guest media and gameplay continuity

- Host can grant or revoke camera, microphone, screen-share, and game-input access independently for each player or spectator in a room.
- The shared TIKORA database stores these grants in `gamewave_room_media_permissions`; browser clients can read permitted rows but cannot write permission records directly.
- LiveKit join tokens are source-scoped. Spectators receive subscribe-only access unless the host explicitly grants camera/microphone/screen media; game input is never granted to spectators.
- Host permission changes are synchronized to connected LiveKit participants, while authoritative GameWave simulation rejects input from players whose game-input permission has been revoked.
- The composed program stage, LiveKit connection, and local recorder remain mounted while the user changes from the Broadcast tab to gameplay. A draggable floating control centre exposes microphone, camera, screen share, game-audio and broadcast controls without navigating away from the game.
- The floating control position is saved locally and can be restored. Shortcuts: Ctrl+Shift+G opens or collapses the panel; Ctrl+Shift+M toggles microphone.
- Source module `019_gamewave_room_media_permissions.sql` maps to canonical TIKORA migration `231_GameWave_Room_Media_Permissions.sql`. The TIKORA manifest remains authoritative; never apply the GameWave source folder to another Supabase project.

## Current capability boundaries

- Screen/window capture uses browser/OS consent. A browser cannot silently capture arbitrary third-party applications or inject controls into games that do not expose an integration.
- GameWave's local MediaRecorder recording is client-side; durable cloud recording/replay requires a separate storage/retention implementation and explicit recording consent.
- LiveKit participant cameras and screen shares are included as actual guest video tiles in the composed host program when the participant has a host-authorized source and a live subscribed track; subscribed guest microphone/audio tracks are included in the program audio. Up to four participant video feeds are tiled. GameWave room chat is sourced from TIKORA's authenticated Realtime feed and is composed into the outgoing program only when the selected layout enables its Chat tile; the host can leave it hidden while keeping in-game chat available. Guest-roster-only tiles remain previews; only real host-authorized subscribed guest video is rendered. Gifting uses the TIKORA wallet ledger. Durable cloud recording/replay still requires a GameWave-scoped recording/storage integration and verified storage credentials.
- Device-family detection is not certification. Embedded GameWave Android screen capture uses the TIKORA native MediaProjection bridge on Android 10+ after explicit OS consent; the parent validates room membership and host-granted screen-share permission, and the token can publish screen video only. Ordinary web, iOS and unsupported host environments continue to use browser/OS-supported capture only.

## Production Edge Function origin configuration

The GameWave room functions default CORS to `https://gamewave-web.onrender.com`, the production GameWave origin. Set the server-side `GAMEWAVE_ALLOWED_ORIGIN` function secret only when intentionally overriding this for another hosted environment or local development. The browser never chooses the trusted CORS origin.


## GameWave authoritative simulation bundle

The gamewave-state Edge Function includes exact mirrored copies of the Orbit Breaker and Neon Drift deterministic gameplay cores under its own deployable bundle. CI asserts byte-for-byte equality against the client game cores before deployment. This avoids runtime imports outside the Edge Function bundle while keeping authoritative simulation rules synchronized.


## Real-time GameWave room chat

GameWave room chat uses the canonical TIKORA `gamewave_room_chat_messages` table and Supabase Realtime. Messages are sent only through the authenticated, rate-limited RPC. Connected members can read active room history; the host can mute/unmute each participant and remove messages. Moderation replaces public message text with a fixed removal marker while retaining who moderated it and when; the row remains visible to room subscribers so Realtime can deliver the update, and normal chat history filters it out. Chat is available in the Broadcast Studio and from the optional in-game floating control; it is hidden during gameplay until the player opens it.


### Orbit Breaker touch control reliability

Orbit Breaker captures the active pointer while either virtual steering button is held so steering continues even when a finger drifts outside the button bounds. Pointer up, cancellation or lost capture clears the input. Browser QA checks the live direction and actual paddle movement using a bounded wait, then always releases the pointer.


### GameWave room gifting
- Room gifts reuse TIKORA's existing `gifts` catalogue, `wallets`, published `gift_assets`, `wallet_transactions`, and `gifter_progress`.
- Canonical TIKORA migration 234 (`20261228060000`) adds a dedicated GameWave room gift event and creator gross-earnings ledger; GameWave source module 022 is a provenance mirror only.
- The protected RPC validates connected sender/recipient membership, atomically debits the TIKORA coin balance, records an idempotent wallet transaction, and publishes a realtime room event.
- Creator earnings are gross coin gifts, not cash payouts or guaranteed settlements.


## Private GameWave cloud replays

- Local recording remains available as a browser download.
- When the authenticated room host has stopped a recording, it can be saved into the private `gamewave-replays` bucket in the existing TIKORA Supabase project.
- Replay metadata is stored in `gamewave_recordings` and bound to the GameWave room host. The browser uses only the existing TIKORA publishable client and authenticated session.
- Cloud replay uploads are limited to 50 MB per file and WebM/MP4. Playback uses 15-minute signed URLs; no public object URL is generated.
- Upload metadata begins in `uploading` and becomes `ready` only after the object upload and metadata confirmation. Incomplete uploads are visible to their owner for cleanup.
- This browser recording path is not LiveKit Egress and does not promise server-side continuous recording. Physical-device, multi-account, and interruption/recovery QA is still required.
