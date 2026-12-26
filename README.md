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
- Broadcast workspace for screen capture, camera, microphone, chat, and stream controls.
- Saved player preferences and accessible layouts.
- Backend boundary for identity, rooms, sessions, game state, moderation, and persistence.

## Development

Install dependencies with `npm install`, then run `npm run dev`. The host
TIKORA application must supply its existing authenticated Supabase singleton.
There are no GameWave-specific Supabase environment variables. The TIKORA parent passes its short-lived access token, project URL, and publishable key to the iframe over a source- and origin-verified postMessage channel. The access token stays in memory and no refresh token is passed or stored.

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
