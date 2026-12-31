import { readFileSync, existsSync } from "node:fs";
import { createBenchmarkGlb } from "../public/benchmarks/glb-fixture.js";
import { createProductionBenchmarkGlb, VEHICLE_TRIANGLE_COUNT, CHARACTER_TRIANGLE_COUNT } from "../public/benchmarks/production-glb-fixture.js";
import assert from "node:assert/strict";
import { createOrReusePendingRoomGiftOperation, isDefinitiveRoomGiftRpcRejection } from "../src/lib/gamewave-gift-idempotency.js";
import { createNightshiftRaceState, stepNightshiftRace, NIGHTSHIFT_LAP_COUNT } from "../src/games/nightshift-racing-core.js";
import { createOrbitBreakerState, stepOrbitBreaker, advanceOrbitBreakerLevel } from "../src/games/orbit-breaker-core.js";
import { createNeonDriftState, stepNeonDriftState } from "../src/games/neon-drift-core.js";

const required = [
  "src/App.tsx",
  "src/components/GameLaunchStage.tsx",
  "src/components/GraphicsQualityControl.tsx",
  "src/lib/graphics-quality.tsx",
  "scripts/check-graphics-quality-browser.mjs",
  "public/legacy/README.md",
  "docs/GAME_LIBRARY_AUDIT.md",
  "docs/GAME_COVER_ART_AND_NAVIGATION.md",
  "src/components/GameCoverArtwork.tsx",
  "docs/3D_ASSET_AND_ENGINE_POLICY.md",
  "docs/3D_ENGINE_BENCHMARK_PLAN.md",
  "docs/3D_DEVICE_BENCHMARK_RUNBOOK.md",
  "public/assets/3d/README.md",
  "public/assets/3d/asset-manifest.json",
  "scripts/check-3d-asset-manifest.mjs",
  "public/benchmarks/3d-engine.html",
  "public/benchmarks/device-compatibility.html",
  "scripts/check-device-compatibility-browser.mjs",
  "docs/REFERENCE_CATALOGUE_COMPLETE.md",
  "docs/REFERENCE_RESEARCH_TRACKER.md",
  "docs/NIGHTSHIFT_RACING_3D_VERTICAL_SLICE.md",
  "docs/ORBIT_BREAKER_GAMEPLAY_UPGRADE.md",
  "docs/NEON_DRIFT_GAMEPLAY_UPGRADE.md",
  "docs/WORLD_STRIKERS_GAMEPLAY_UPGRADE.md",
  "docs/SKYBOUND_ADVENTURE_GAMEPLAY_UPGRADE.md",
  "docs/VOID_FRONTIER_GAMEPLAY_UPGRADE.md",
  "docs/GRANDMASTER_CANVAS_GAMEPLAY_UPGRADE.md",
  "docs/GRANDMASTER_CANVAS_GAMEPLAY_UPGRADE.md",
  "docs/WORLD_STRIKERS_GAMEPLAY_UPGRADE.md",
  "src/games/NeonDrift.tsx",
  "src/games/neon-drift-core.js",
  "src/games/neon-drift-core.d.ts",
  "src/games/OrbitBreaker.tsx",
  "src/games/orbit-breaker-core.js",
  "src/games/orbit-breaker-core.d.ts",
  "src/games/NightshiftRacing3D.tsx",
  "src/games/nightshift-racing-core.js",
  "src/games/nightshift-racing-core.d.ts",
  "src/hooks/useGamepads.ts",
  "src/hooks/useControllerProfile.ts",
  "src/hooks/useGameWaveAuth.ts",
  "src/hooks/useTikoraProfileBridge.ts",
  "src/lib/supabase.ts",
  "src/lib/game-state.ts",
  "src/lib/capabilities.ts",
  "src/lib/capture.ts",
  "src/lib/controller-profile.ts",
  "src/lib/gamepad-haptics.ts",
  "src/lib/multiplayer.ts",
  "src/lib/game-state.ts",
  "src/hooks/useGameWaveSessionSync.ts",
  "supabase/functions/gamewave-state/index.ts",
  "supabase/functions/gamewave-state/simulation.ts",
  "supabase/functions/gamewave-state/simulation.test.ts",
  "supabase/tests/gamewave_phase4_integration.sql",
  "supabase/tests/gamewave_broadcast_authorization.sql",
  "supabase/config.toml",
  "supabase/migration-manifest.json",
  "scripts/migration-manifest.mjs",
  "scripts/materialize-supabase-migrations.mjs",
  "scripts/check-migration-versions.mjs",
  "scripts/check-nightshift-browser.mjs",
  "scripts/check-game-library-browser.mjs",
  "src/components/ControllerSettings.tsx",
  "src/components/MultiplayerHub.tsx",
  "src/components/BroadcastRecorder.tsx",
  "src/components/BroadcastProgramStage.tsx",
  "src/components/LayoutStudio.tsx",
  "src/lib/layout-profile.ts",
  "src/components/BroadcastSessionControl.tsx",
  "src/components/LiveKitBroadcastRoom.tsx",
  "src/components/GuestMediaPermissions.tsx",
  "src/components/FloatingGameControls.tsx",
  "supabase/migrations/019_gamewave_room_media_permissions.sql",
  "supabase/migrations/021_gamewave_guest_permissions_fail_closed.sql",
  "supabase/functions/gamewave-broadcast/index.ts",
  "supabase/functions/gamewave-broadcast/deno.json",
  "deno.json",
  "supabase/functions/gamewave-broadcast/validation.ts",
  "supabase/functions/gamewave-broadcast/validation.test.ts",
  "supabase/migrations/015_gamewave_broadcast_sessions.sql",
  "supabase/migrations/016_gamewave_room_moderation.sql",
  "supabase/migrations/017_gamewave_ban_management.sql",
  "supabase/migrations/018_gamewave_realtime_room_events.sql",
  "supabase/tests/gamewave_phase7_moderation.sql",
  "supabase/migrations/001_gamewave_standalone_core.sql",
  "supabase/migrations/002_gamewave_room_operations.sql",
  "supabase/migrations/003_gamewave_session_lifecycle.sql",
  "supabase/migrations/004_gamewave_atomic_state_writes.sql",
  "supabase/migrations/005_gamewave_room_recovery.sql",
  "supabase/migrations/006_gamewave_leave_membership_guard.sql",
  "supabase/migrations/007_gamewave_stale_presence_expiry.sql",
  "supabase/migrations/008_gamewave_room_scoped_presence_cleanup.sql",
  "supabase/migrations/009_gamewave_authenticated_read_grants.sql",
  "supabase/migrations/010_gamewave_rpc_permissions_and_rls_hardening.sql",
  "supabase/migrations/011_gamewave_table_grants_hardening.sql",
  "supabase/migrations/012_gamewave_private_rpc_implementations.sql",
  "supabase/migrations/013_gamewave_authoritative_simulation.sql",
  "supabase/migrations/014_gamewave_input_rate_limits.sql",
  "docs/DELIVERY_CHECKLIST.md",
  ".env.example"
];
for (const path of required) {
  assert.ok(existsSync(path), `Missing required GameWave file: ${path}`);
}

const app = readFileSync("src/App.tsx", "utf8");
const legacyReadme = readFileSync("public/legacy/README.md", "utf8");
assert.doesNotMatch(app, /migrated-game-records-reset|obsoletePrefixes|chcn_gc_save_|chcn_gcp_best_|chcn_gcx_best_/, "GameWave startup must not delete legacy player saves, best scores, or progression");
assert.match(legacyReadme, /Progress preservation/);
assert.doesNotMatch(legacyReadme, /clears the previous migrated-game best-score keys/i);

const identityBridge = readFileSync("src/hooks/useTikoraProfileBridge.ts", "utf8");
const styles = readFileSync("src/styles.css", "utf8");
const game = readFileSync("src/games/NeonDrift.tsx", "utf8");
const secondGame = readFileSync("src/games/OrbitBreaker.tsx", "utf8");
const capture = readFileSync("src/lib/capture.ts", "utf8");
const recorder = readFileSync("src/components/BroadcastRecorder.tsx", "utf8");
const programStage = readFileSync("src/components/BroadcastProgramStage.tsx", "utf8");
const stage = programStage;
const broadcastUi = readFileSync("src/components/BroadcastSessionControl.tsx", "utf8");
const liveKitUi = readFileSync("src/components/LiveKitBroadcastRoom.tsx", "utf8");
const broadcastFunction = readFileSync("supabase/functions/gamewave-broadcast/index.ts", "utf8");
const broadcastValidation = readFileSync("supabase/functions/gamewave-broadcast/validation.ts", "utf8");
const broadcastMigration = readFileSync("supabase/migrations/015_gamewave_broadcast_sessions.sql", "utf8");
const moderationMigration = readFileSync("supabase/migrations/016_gamewave_room_moderation.sql", "utf8");
const moderationTest = readFileSync("supabase/tests/gamewave_phase7_moderation.sql", "utf8");
const banManagementMigration = readFileSync("supabase/migrations/017_gamewave_ban_management.sql", "utf8");
const realtimeMigration = readFileSync("supabase/migrations/018_gamewave_realtime_room_events.sql", "utf8");
const supabaseConfig = readFileSync("supabase/config.toml", "utf8");
const controller = readFileSync("src/lib/controller-profile.ts", "utf8");
const controllerSettings = readFileSync("src/components/ControllerSettings.tsx", "utf8");
const haptics = readFileSync("src/lib/gamepad-haptics.ts", "utf8");
const multiplayer = readFileSync("src/lib/multiplayer.ts", "utf8");
const sessionSync = readFileSync("src/hooks/useGameWaveSessionSync.ts", "utf8");
const gameState = readFileSync("src/lib/game-state.ts", "utf8");
const multiplayerUi = readFileSync("src/components/MultiplayerHub.tsx", "utf8");
const auth = readFileSync("src/hooks/useGameWaveAuth.ts", "utf8");
const lifecycle = readFileSync("supabase/migrations/003_gamewave_session_lifecycle.sql", "utf8");
const atomicWrites = readFileSync("supabase/migrations/004_gamewave_atomic_state_writes.sql", "utf8");
const roomRecovery = readFileSync("supabase/migrations/005_gamewave_room_recovery.sql", "utf8");
const leaveGuard = readFileSync("supabase/migrations/006_gamewave_leave_membership_guard.sql", "utf8");
const stalePresence = readFileSync("supabase/migrations/007_gamewave_stale_presence_expiry.sql", "utf8");
const scopedPresence = readFileSync("supabase/migrations/008_gamewave_room_scoped_presence_cleanup.sql", "utf8");
const rpcHardening = readFileSync("supabase/migrations/010_gamewave_rpc_permissions_and_rls_hardening.sql", "utf8");
const tableHardening = readFileSync("supabase/migrations/011_gamewave_table_grants_hardening.sql", "utf8");
const privateRpcs = readFileSync("supabase/migrations/012_gamewave_private_rpc_implementations.sql", "utf8");
const authoritativeSimulation = readFileSync("supabase/migrations/013_gamewave_authoritative_simulation.sql", "utf8");
const inputRateLimits = readFileSync("supabase/migrations/014_gamewave_input_rate_limits.sql", "utf8");
const stateRelay = readFileSync("supabase/functions/gamewave-state/index.ts", "utf8");
const stateSimulation = readFileSync("supabase/functions/gamewave-state/simulation.ts", "utf8");
const simulation = readFileSync("supabase/functions/gamewave-state/simulation.ts", "utf8");
const simulationTests = readFileSync("supabase/functions/gamewave-state/simulation.test.ts", "utf8");
const databaseIntegration = readFileSync("supabase/tests/gamewave_phase4_integration.sql", "utf8");
const broadcastDatabaseTest = readFileSync("supabase/tests/gamewave_broadcast_authorization.sql", "utf8");
const schema = readFileSync("supabase/migrations/001_gamewave_standalone_core.sql", "utf8");
const roomOps = readFileSync("supabase/migrations/002_gamewave_room_operations.sql", "utf8");
const env = readFileSync(".env.example", "utf8");
const gitignore = readFileSync(".gitignore", "utf8");

const deviceLab = readFileSync("public/benchmarks/device-compatibility.html", "utf8");
assert.match(deviceLab, /Apple iPhone/);
assert.match(deviceLab, /Android phones/);
assert.match(deviceLab, /Windows PCs/);
assert.match(deviceLab, /Apple Mac/);
assert.match(deviceLab, /Handheld gaming PCs/);
assert.match(deviceLab, /navigator\.getGamepads/);
assert.match(deviceLab, /getDisplayMedia/);
assert.match(deviceLab, /not transmitted by this page/);
assert.match(app, /INDEPENDENT GAMING PLATFORM/);
assert.match(app, /<NeonDrift/);
assert.doesNotMatch(app, /pixel-arena|Pixel Arena/);
assert.match(game, /readGamepadDirection\(profile\)/);
assert.match(game, /profile\.leftKey/);
assert.match(game, /touchDirection/);
assert.match(secondGame, /bricks/);
assert.match(secondGame, /readGamepadDirection\(profile\)/);
assert.match(secondGame, /touchDirection/);
assert.match(controller, /axisDeadzone/);
assert.match(controller, /normalizeControllerProfile/);
assert.match(controller, /DEFAULT_CONTROLLER_PROFILE\.leftKey/);
assert.match(haptics, /playEffect\("dual-rumble"/);
assert.match(haptics, /if \(!enabled/);
assert.match(game, /playGamepadRumble\(profile\.vibrationEnabled/);
assert.match(secondGame, /playGamepadRumble\(profile\.vibrationEnabled/);
assert.match(controller, /Number\.isFinite\(parsed\.axisDeadzone\)/);
assert.match(controller, /leftKey\.toLowerCase\(\) === rightKey\.toLowerCase\(\)/);
assert.match(controller, /localStorage/);
assert.match(multiplayer, /gamewave_create_room/);
assert.match(multiplayer, /gamewave_redeem_invite/);
assert.match(multiplayer, /gamewave_leave_room/);
assert.match(multiplayerUi, /leaveCurrentRoom/);
assert.match(multiplayerUi, /You left the GameWave room/);
assert.match(multiplayerUi, /TIKORA sign-in required/);
assert.match(multiplayerUi, /gamewave_rooms/);
assert.match(multiplayerUi, /startRoomSession/);
assert.match(multiplayerUi, /changeSessionStatus/);
assert.match(multiplayerUi, /presenceState/);
assert.match(multiplayerUi, /gamewave_get_my_active_room/);
assert.match(multiplayerUi, /updateRoomPresence/);
assert.match(multiplayerUi, /30_000/);
assert.match(multiplayerUi, /"reconnecting"/);
assert.match(multiplayerUi, /"disconnected"/);
assert.match(multiplayerUi, /Invite was accepted, but room membership could not be confirmed/);
assert.match(multiplayerUi, /setRoomRole\(role\)/);
assert.match(multiplayerUi, /Restore the user\x27s active room/);
assert.match(roomRecovery, /gamewave_get_my_active_room/);
assert.match(roomRecovery, /last_seen_at desc/);
assert.match(leaveGuard, /room_membership_required/);
assert.match(leaveGuard, /if not exists \([\s\S]*gamewave_room_members/);
assert.match(leaveGuard, /revoke all on function public\.gamewave_leave_room/);
assert.match(stalePresence, /last_seen_at < now\(\) - interval '90 seconds'/);
assert.match(stalePresence, /set state = 'disconnected'/);
assert.match(scopedPresence, /where room_id = v_room_id/);
assert.match(scopedPresence, /v_room_id is null/);
assert.match(scopedPresence, /revoke all on function public\.gamewave_get_my_active_room/);
assert.match(multiplayerUi, /channel\.track/);
assert.match(auth, /auth\/v1\/user/);
assert.match(auth, /subscribeTikoraAuthBridge/);
assert.ok(auth.includes("client.auth.signOut({ scope: 'local' })"), "GameWave sign-out must not revoke other TIKORA service sessions");
assert.doesNotMatch(auth, /client\.auth\.signOut\(\s*\)/, "GameWave must not use Supabase's default global sign-out");
const supabaseClient = readFileSync("src/lib/supabase.ts", "utf8");
const appEntry = readFileSync("src/main.tsx", "utf8");
assert.match(supabaseClient, /getStandaloneTikoraSupabase/);
assert.match(supabaseClient, /VITE_SUPABASE_URL/);
assert.match(supabaseClient, /VITE_SUPABASE_PUBLISHABLE_KEY/);
assert.doesNotMatch(supabaseClient, /VITE_GAMEWAVE_SUPABASE_URL|VITE_GAMEWAVE_SUPABASE_ANON_KEY/, "GameWave must not accept a separate Supabase project configuration");
assert.match(auth, /client\.auth\.signInWithPassword/, "Standalone sign-in must use the existing TIKORA Auth tenant");
assert.match(auth, /client\.auth\.onAuthStateChange/, "Standalone session updates must follow TIKORA Auth state");
assert.match(appEntry, /if \(!embedded\) getStandaloneTikoraSupabase\(\)/, "Standalone GameWave must initialize the shared TIKORA client before rendering");
assert.match(env, /VITE_SUPABASE_URL=/);
assert.match(env, /VITE_SUPABASE_PUBLISHABLE_KEY=/);
assert.doesNotMatch(env, /^\s*VITE_GAMEWAVE_SUPABASE_URL=/m, "The example environment must not configure a second project");
assert.match(identityBridge, /TIKORA_PROFILE_SYNC_V1/);
assert.match(app, /const activeProfile = embedded \? tikoraProfile : standaloneProfile/, "Both standalone and embedded GameWave must use the canonical TIKORA identity");
assert.match(app, /Sign in with your TIKORA account/, "Standalone GameWave must authenticate with the existing TIKORA account");
assert.match(identityBridge, /event\.source !== window\.parent/);
assert.match(identityBridge, /TRUSTED_TIKORA_ORIGINS/);
assert.match(identityBridge, /avatarUrl: safeImageUrl/);
assert.match(identityBridge, /profileRevision: safeText\(message\.profileRevision, 512\)/);
assert.match(identityBridge, /profileRevision: message\.profile\?\.profileRevision \?\? null/);
assert.match(identityBridge, /profileRevision: message\.profile\?\.profileRevision \?\? null/);
assert.ok(identityBridge.includes("gamewave.tikora-profile.v1"));
assert.match(identityBridge, /cacheProfile/);
assert.match(identityBridge, /PROFILE_CACHE_MAX_AGE_MS/);
assert.match(app, /useTikoraProfileBridge\(embedded\)/);
assert.match(app, /TIKORA profile · synced/);
assert.match(app, /premium-game-card/);
assert.match(app, /GAMEWAVE PREMIUM/);
assert.match(styles, /premium-card-badge/);
assert.match(styles, /perspective\(900px\)/);
assert.match(lifecycle, /gamewave_set_session_status/);
assert.match(lifecycle, /gamewave_leave_room/);
assert.match(stateRelay, /player_role_required/);
assert.match(stateRelay, /stale_sequence/);
assert.match(stateRelay, /gamewave_commit_simulation_snapshot/);
assert.doesNotMatch(stateRelay, /\.from\("gamewave_state_snapshots"\)\s*\.insert/);
assert.match(atomicWrites, /pg_advisory_xact_lock/);
assert.match(atomicWrites, /gamewave_write_snapshot/);
assert.match(atomicWrites, /to service_role/);
assert.match(stateRelay, /invalid_body/);
assert.match(stateRelay, /invalid_input/);
assert.match(stateRelay, /advanceAuthoritativeState/);
assert.match(stateRelay, /player_role_required/);
assert.doesNotMatch(stateRelay, /body\.state/);
assert.match(simulation, /function validateStateShape/);
assert.match(stateRelay, /afterSequence/);
assert.match(stateRelay, /unchanged: true/);
assert.match(gameState, /afterSequence/);
assert.match(gameState, /submitGameInput/);
assert.match(gameState, /signal\?: AbortSignal/);
assert.match(sessionSync, /useGameWaveSessionSync/);
assert.match(sessionSync, /setTimeout\(poll, delay\)/);
assert.match(sessionSync, /submitGameInput/);
assert.match(sessionSync, /lastReadSequence\.current/);
assert.match(sessionSync, /lastReadSequence/);
assert.match(sessionSync, /publishQueue\.current\.then/);
assert.match(multiplayer, /Room names must contain 1/);
assert.match(multiplayer, /Invite expiry must be between/);
assert.match(multiplayer, /requireRoomId\(sessionId\)/);
assert.match(sessionSync, /AbortController/);
assert.match(multiplayerUi, /Game state sync/);
assert.match(multiplayerUi, /sendSessionInput/);
assert.match(multiplayerUi, /Move left/);
assert.match(authoritativeSimulation, /gamewave_commit_simulation_snapshot/);
assert.match(authoritativeSimulation, /role in/);
assert.match(inputRateLimits, /gamewave_input_rate_limits/);
assert.match(inputRateLimits, /v_event_count > 30/);
assert.match(stateRelay, /input_rate_limited/);
assert.match(simulation, /state_too_complex/);
assert.match(simulation, /state_too_deep/);
assert.match(simulation, /forbiddenKeys/);
assert.match(simulation, /state_array_too_large/);
assert.match(stateRelay, /const shapeError = validateStateShape\(nextState\)/);
assert.match(stateRelay, /SUPABASE_SERVICE_ROLE_KEY/);
assert.match(stateRelay, /simulation\.ts/);
assert.match(simulation, /export function advanceAuthoritativeState/);
assert.match(simulationTests, /Neon Drift applies time-based player input/);
assert.match(simulationTests, /Neon Drift spawns repeatable obstacles from elapsed server time/);
assert.match(simulationTests, /Neon Drift rejects input from an eliminated player/);
assert.match(simulationTests, /Orbit Breaker resolves brick collisions/);
assert.match(databaseIntegration, /gamewave_create_room/);
assert.match(databaseIntegration, /gamewave_commit_simulation_snapshot/);
assert.match(databaseIntegration, /input_rate_limit_test_failed/);
assert.match(databaseIntegration, /gamewave_update_member_presence/);
assert.match(databaseIntegration, /gamewave_set_session_status/);
assert.match(databaseIntegration, /stale_presence_expiry_test_failed/);
assert.match(databaseIntegration, /rollback;/i);
assert.match(schema, /enable row level security/);
assert.match(roomOps, /security definer/);
assert.match(roomOps, /gamewave_join_public_room/);
assert.match(capture, /getDisplayMedia/);
assert.match(capture, /audio: true/);
assert.match(capture, /getUserMedia/);
assert.match(app, /<BroadcastProgramStage screen=\{screen\?\.stream/);
assert.match(app, /<BroadcastRecorder program=/);
assert.match(recorder, /new MediaRecorder/);
assert.match(recorder, /aria-live="polite"/);
assert.match(recorder, /URL\.createObjectURL/);
assert.match(recorder, /URL\.revokeObjectURL/);
assert.match(recorder, /selectedVideo/);
assert.match(recorder, /audioTracks/);
assert.match(recorder, /not a livestream/);
assert.match(recorder, /programVideoTracks/);
assert.match(recorder, /detachTrackListeners/);
assert.doesNotMatch(recorder, /audioTracks\.forEach\(track => track\.addEventListener\("ended"/);
assert.match(recorder, /recorder\.onerror/);
assert.match(recorder, /recorder\.onstop/);
assert.match(recorder, /elapsedSeconds/);
assert.match(recorder, /recordedBytes/);
assert.match(recorder, /setInterval/);
assert.match(gitignore, /^\.env\n/m);
assert.match(gitignore, /^!\.env\.example$/m);
assert.match(programStage, /canvas\.captureStream\(30\)/);
assert.match(programStage, /drawCover\(context, cameraVideo/);
assert.match(programStage, /track\.clone\(\)/);
assert.match(programStage, /cancelAnimationFrame/);
assert.match(programStage, /sourceVideoTracks/);
assert.match(programStage, /onSourceVideoEnded/);
assert.match(programStage, /output\?\.getTracks\(\)\.forEach\(track => track\.stop\(\)\)/);
assert.match(programStage, /Hide camera overlay/);
assert.match(programStage, /Mute program microphone/);
assert.match(programStage, /Mute shared audio/);
assert.match(app, /BroadcastSessionControl/);
assert.match(app, /LiveKitBroadcastRoom/);
assert.match(liveKitUi, /room\.connect\(credentials\.serverUrl, credentials\.token\)/);
assert.match(liveKitUi, /publishTrack\(clone/);
assert.match(liveKitUi, /candidate\.track\.clone\(\)/);
assert.match(liveKitUi, /publishedTracksRef\.current\.forEach\(track => track\.stop\(\)\)/);
assert.match(liveKitUi, /RoomEvent\.TrackSubscribed/);
assert.match(liveKitUi, /Join live broadcast/);
assert.match(liveKitUi, /Disconnect/);
assert.match(app, /onBroadcastRoomChange/);
assert.match(multiplayerUi, /onBroadcastRoomChange/);
assert.match(broadcastUi, /Prepare broadcast authorization/);
assert.match(broadcastUi, /Provider · LiveKit/);
assert.match(broadcastUi, /Connect to LiveKit to publish/);
assert.ok(broadcastFunction.includes("authClient.auth.getUser"));
assert.match(broadcastFunction, /isConnectedHost\(\{[\s\S]*roomHostUserId: room\.host_user_id/);
assert.ok(broadcastValidation.includes("memberState === \"connected\""));
assert.ok(broadcastValidation.includes("memberRole === \"host\""));
assert.ok(broadcastFunction.includes('.select("role,state")'));
assert.ok(broadcastFunction.includes("gamewave_broadcast_sessions"));
assert.ok(broadcastFunction.includes("new AccessToken(apiKey, apiSecret"));
assert.ok(broadcastFunction.includes("await accessToken.toJwt()"));
assert.match(broadcastFunction, /canPublish: input\.publishSources\.length > 0/);
assert.match(broadcastFunction, /canPublishSources: input\.publishSources/);
assert.match(broadcastFunction, /GAMEWAVE_ALLOWED_ORIGIN.*https:\/\/gamewave-web\.onrender\.com/, "Broadcast CORS must default to the production GameWave origin");
assert.match(stateRelay, /GAMEWAVE_ALLOWED_ORIGIN.*https:\/\/gamewave-web\.onrender\.com/, "Game session CORS must default to the production GameWave origin");
assert.match(broadcastFunction, /canPublishData: false/);
assert.ok(broadcastFunction.includes("canJoinBroadcast"));
assert.ok(broadcastFunction.includes("new LiveKitAPI"));
assert.ok(broadcastFunction.includes("livekit.room.deleteRoom"));
assert.ok(broadcastFunction.includes("LIVEKIT_API_SECRET"));
assert.ok(broadcastFunction.includes("action === \"join\""));
assert.ok(broadcastValidation.includes("isBroadcastAction"));
assert.ok(broadcastValidation.includes("isConnectedHost"));
assert.ok(broadcastValidation.includes("canJoinBroadcast"));
assert.ok(readFileSync("supabase/functions/gamewave-broadcast/deno.json", "utf8").includes("auto"));
assert.ok(readFileSync("supabase/functions/gamewave-broadcast/deno.json", "utf8").includes("livekit-server-sdk"));
assert.ok(readFileSync("deno.json", "utf8").includes("livekit-server-sdk"));
assert.ok(readFileSync("supabase/functions/gamewave-broadcast/validation.test.ts", "utf8").includes("reconnecting host must be denied"));
assert.ok(broadcastMigration.includes("enable row level security"));
assert.ok(broadcastMigration.includes("revoke all on table public.gamewave_broadcast_sessions from public, anon, authenticated"));
assert.ok(broadcastMigration.includes("to service_role"));
assert.ok(broadcastMigration.includes("where status = 'prepared'"));
assert.ok(broadcastDatabaseTest.includes("broadcast_sessions_rls_not_enabled"));
assert.ok(broadcastDatabaseTest.includes("broadcast_sessions_client_privileges_exposed"));
assert.ok(broadcastDatabaseTest.includes("broadcast_sessions_service_role_privileges_missing"));
assert.ok(supabaseConfig.includes("[functions.gamewave-broadcast]\nverify_jwt = true"));
assert.ok(supabaseConfig.includes("[db.migrations]\nenabled = false"));

assert.match(programStage, /screen\?\.getAudioTracks\(\)/);
assert.match(programStage, /sharedAudioTracksRef/);
assert.match(programStage, /track.enabled = includeMicrophone/);
assert.match(programStage, /onProgramStream\(null\)/);
assert.match(env, /VITE_SUPABASE_URL/);
assert.match(env, /VITE_SUPABASE_PUBLISHABLE_KEY/);
assert.match(capture, /stream\.getTracks\(\)\.forEach/);
const activeEnv = env.split(/\r?\n/).filter(line => !line.trim().startsWith("#")).join("\n");
assert.doesNotMatch(activeEnv, /(service_role|secret|private_key|password)\s*=/i);


const layoutStudio = readFileSync("src/components/LayoutStudio.tsx", "utf8");
const gameWaveGiftPanel = readFileSync("src/components/GameWaveRoomGifts.tsx", "utf8");
const gameWaveGiftMigration = readFileSync("supabase/migrations/022_gamewave_room_gifts.sql", "utf8");
const layoutProfile = readFileSync("src/lib/layout-profile.ts", "utf8");
assert.match(layoutStudio, /publishLayoutProfile/);
assert.match(layoutProfile, /active-layout-profile/);
assert.match(layoutProfile, /gamewave:layout-profile-change/);
assert.match(programStage, /readActiveLayoutProfile/);
assert.match(programStage, /profile\.preset === "split"/);
assert.match(programStage, /profile\.preset === "community"/);

console.log(`GameWave integrity checks passed (${required.length} required files).`);

const supabaseAdapter = readFileSync("src/lib/supabase.ts", "utf8");
assert.match(supabaseAdapter, /setTikoraAuthBridge/);
assert.match(supabaseAdapter, /createClient/);
assert.match(supabaseAdapter, /accessToken: async/);
assert.match(supabaseAdapter, /persistSession: false/);
assert.match(supabaseAdapter, /getTikoraAuthBridge/);
assert.match(supabaseAdapter, /subscribeTikoraAuthBridge/);
assert.doesNotMatch(supabaseAdapter, /VITE_GAMEWAVE_SUPABASE/);
assert.match(readFileSync("src/lib/game-state.ts", "utf8"), /getTikoraAuthBridge/);

assert.match(controller, /leftButtonIndex/);
assert.match(controller, /rightButtonIndex/);
assert.match(controller, /selectedGamepadIndex/);
assert.match(controllerSettings, /Press a button/);
assert.match(controllerSettings, /Selected controller/);

assert.match(moderationMigration, /gamewave_moderate_room_member/);
assert.match(moderationMigration, /gamewave_enforce_room_ban/);
assert.match(moderationMigration, /room_member_banned/);
assert.match(moderationMigration, /gamewave_report_room_member/);
assert.match(moderationMigration, /gamewave_list_room_reports/);
assert.match(moderationTest, /moderation_kick_did_not_remove_member/);
assert.match(moderationTest, /active_ban_join_guard_failed/);
assert.match(moderationTest, /moderation_non_host_guard_failed/);
assert.match(moderationTest, /moderation_reports_table_exposed_to_authenticated/);
assert.match(multiplayerUi, /moderateRoomMember/);
assert.match(multiplayerUi, /gamewave_report_room_member/);
assert.match(multiplayerUi, /gamewave_list_room_reports/);
assert.match(multiplayerUi, /Review room reports/);
assert.match(broadcastFunction, /room\.removeParticipant/);
assert.match(broadcastFunction, /moderation_event_required/);

assert.match(banManagementMigration, /gamewave_list_room_bans/);
assert.match(realtimeMigration, /supabase_realtime/);
assert.match(realtimeMigration, /gamewave_rooms/);
assert.match(realtimeMigration, /gamewave_room_members/);
assert.match(banManagementMigration, /host_permission_required/);
assert.match(moderationTest, /moderation_active_ban_list_failed/);
assert.match(moderationTest, /moderation_active_ban_user_mismatch/);
assert.match(multiplayerUi, /gamewave_list_room_bans/);
assert.match(multiplayerUi, /Manage active bans/);
assert.match(multiplayerUi, /Unban member/);
assert.match(multiplayerUi, /isRoomMembershipRevoked/);
assert.match(multiplayerUi, /You were removed from this room/);

for (const file of ["game-center.js", "game-center-plus.js", "game-center-expansion.js", "chcn-game-upgrade.js"]) {
  assert.ok(existsSync("public/legacy/" + file), "Missing migrated game runtime: " + file);
}
const gamewaveApp = readFileSync("src/App.tsx", "utf8");
const migratedIds = ["memory","mines","merge","snake","simon","math","scramble","capitals","typing","runner","catch","pursuit","nightshift","moto","garden","forge","strikers","skybound","void","chess","cards"];
for (const id of migratedIds) {
  assert.ok(gamewaveApp.includes('sourceGameId: "' + id + '"'), "Missing individual library card for " + id);
}
assert.ok(gamewaveApp.includes('[...games, ...migratedGames].map'));
assert.ok(gamewaveApp.includes('play.html?game='));
assert.ok(!gamewaveApp.includes('Classic games'));
assert.ok(!gamewaveApp.includes('Classic Arcade'));
assert.ok(!gamewaveApp.includes('tab === "classic"'));
assert.doesNotMatch(gamewaveApp, /chcn_gc_save_|chcn_gcp_best_|chcn_gcx_best_|gamewave:migrated-game-records-reset:v1/);
assert.match(gamewaveApp, /NightshiftRacing3D/);
assert.match(gamewaveApp, /selectedGame === "migrated-nightshift" && !nightshiftClassic/);
assert.match(gamewaveApp, /Switch to 3D edition/);
const legacyMain = readFileSync("public/legacy/game-center.js", "utf8");
const legacyPlus = readFileSync("public/legacy/game-center-plus.js", "utf8");
const legacyExpansionHarness = readFileSync("public/legacy/game-center-expansion.js", "utf8");
const bindKeysStart = legacyExpansionHarness.indexOf("function bindKeys()");
const bindKeysEnd = legacyExpansionHarness.indexOf("function bindPointer()", bindKeysStart);
assert.ok(bindKeysStart >= 0 && bindKeysEnd > bindKeysStart, "Expanded legacy input harness must exist");
const legacyKeyHarness = legacyExpansionHarness.slice(bindKeysStart, bindKeysEnd);
assert.match(legacyKeyHarness, /if \(e\.key === 'p' \|\| e\.key === 'P'\)/);
assert.doesNotMatch(legacyKeyHarness, /e\.key === ' '/, "Space must remain available for gameplay actions such as jump/shoot");
const legacyExpansion = readFileSync("public/legacy/game-center-expansion.js", "utf8");
const gardenUpgrade = readFileSync("public/legacy/chcn-game-upgrade.js", "utf8");
const gardenRestoreStart = gardenUpgrade.indexOf("var saved=loadSave();");
const gardenRestoreEnd = gardenUpgrade.indexOf("function cellOf", gardenRestoreStart);
assert.ok(gardenRestoreStart >= 0 && gardenRestoreEnd > gardenRestoreStart, "Garden Guardians saved checkpoint restore path must exist");
const gardenRestoreBlock = gardenUpgrade.slice(gardenRestoreStart, gardenRestoreEnd);
assert.match(gardenRestoreBlock, /if\(saved&&saved\.wave>1\)/);
assert.doesNotMatch(gardenRestoreBlock, /clearSave\(\)/, "Garden Guardians must not delete its only saved checkpoint immediately after restoring it");
assert.match(gardenUpgrade, /if\(S\.waveLeft<=0&&S\.foes\.length===0\)writeSave\(\)/, "Garden Guardians must keep its normal checkpoint write path");

assert.match(legacyMain, /chcn_gc_save_/);
assert.match(legacyPlus, /chcn_gcp_best_/);
assert.match(legacyExpansion, /chcn_gcx_best_/);
assert.ok(existsSync("public/legacy/play.html"), "Individual game launch page is missing");
const mainEntry = readFileSync("src/main.tsx", "utf8");
assert.match(mainEntry, /get\("embedded"\) === "1"/);

const nightshiftComponent = readFileSync("src/games/NightshiftRacing3D.tsx", "utf8");
assert.match(nightshiftComponent, /getContext\("webgl"/);
assert.match(nightshiftComponent, /requestAnimationFrame/);
assert.match(nightshiftComponent, /stepNightshiftRace/);
assert.match(nightshiftComponent, /navigator\.getGamepads/);
assert.match(nightshiftComponent, /Nightshift Racing 3D gameplay/);
assert.match(nightshiftComponent, /onUseClassic/);
assert.match(nightshiftComponent, /Pause/);
assert.match(nightshiftComponent, /Accelerate/);
assert.match(nightshiftComponent, /Steering sensitivity/);
assert.match(nightshiftComponent, /Nightshift Racing 3D/);
assert.match(nightshiftComponent, /useGraphicsQuality/);
assert.match(nightshiftComponent, /activeProfile.renderScale/);
assert.match(nightshiftComponent, /activeProfile.maxDpr/);
assert.match(nightshiftComponent, /data-graphics-quality/);
assert.match(nightshiftComponent, /graphicsQuality.profile.label/);
const graphicsProvider = readFileSync("src/lib/graphics-quality.tsx", "utf8");
const graphicsControl = readFileSync("src/components/GraphicsQualityControl.tsx", "utf8");
const gameLaunchStage = readFileSync("src/components/GameLaunchStage.tsx", "utf8");
const neonDrift = readFileSync("src/games/NeonDrift.tsx", "utf8");
const orbitBreaker = readFileSync("src/games/OrbitBreaker.tsx", "utf8");
assert.match(graphicsProvider, /getRecommendedGraphicsPreset/);
assert.match(graphicsProvider, /hardwareConcurrency/);
assert.match(graphicsProvider, /deviceMemory/);
assert.match(graphicsProvider, /requestAnimationFrame/);
assert.match(graphicsProvider, /gamewave:graphics-quality-change/);
assert.match(graphicsControl, /Auto/);
assert.match(graphicsControl, /Balanced/);
assert.match(graphicsControl, /High/);
assert.match(graphicsControl, /Reset to automatic/);
assert.match(gameLaunchStage, /GraphicsQualityProvider/);
assert.match(gameLaunchStage, /GraphicsQualityControl/);
assert.match(gameLaunchStage, /showGraphicsQuality/);
assert.match(gameLaunchStage, /showGraphicsQuality &&/);
assert.match(app, /showGraphicsQuality=\{!game\.sourceGameId/);
assert.match(neonDrift, /graphicsPresetRef.current/);
assert.match(neonDrift, /quality === "balanced"/);
assert.match(neonDrift, /data-graphics-quality/);
assert.match(orbitBreaker, /graphicsPresetRef.current/);
assert.match(orbitBreaker, /quality === "balanced"/);
assert.match(orbitBreaker, /data-graphics-quality/);
assert.match(styles, /\.nightshift3d-stage canvas/);
assert.match(styles, /\.nightshift-classic-shell iframe/);

const acceleration = createNightshiftRaceState();
for (let index = 0; index < 90; index += 1) stepNightshiftRace(acceleration, { throttle: 1 }, 1 / 60);
assert.ok(acceleration.speed > 20, "Throttle input must accelerate the player car");
assert.ok(acceleration.progress > 0, "A moving player must advance around the circuit");
assert.ok(acceleration.opponents[0].progress > 0.075, "AI rivals must progress independently");

const braking = createNightshiftRaceState();
braking.speed = 48;
stepNightshiftRace(braking, { brake: 1 }, 0.05);
assert.ok(braking.speed < 48, "Brake input must reduce vehicle speed");

const steering = createNightshiftRaceState();
steering.speed = 65;
stepNightshiftRace(steering, { steer: 1 }, 0.05);
assert.notEqual(steering.lateral, 0, "Steering input must change the vehicle lane offset");

const offTrack = createNightshiftRaceState();
offTrack.speed = 65;
offTrack.lateral = 15;
stepNightshiftRace(offTrack, {}, 0.05);
assert.equal(offTrack.offTrack, true, "Leaving the track limits must be detected");
assert.ok(offTrack.speed < 65, "Off-track driving must incur a speed penalty");

const lapTest = createNightshiftRaceState();
lapTest.progress = 0.999;
lapTest.completedLaps = 0;
lapTest.lapElapsed = 18;
lapTest.speed = 80;
stepNightshiftRace(lapTest, { throttle: 1 }, 0.05);
assert.equal(lapTest.completedLaps, 1, "Crossing the start line must complete a lap");
assert.ok(lapTest.lastLap >= 18, "Lap timing must be recorded");
assert.ok(lapTest.bestLap > 0, "Best lap must be recorded");

const finishTest = createNightshiftRaceState();
finishTest.progress = NIGHTSHIFT_LAP_COUNT - 0.002;
finishTest.completedLaps = NIGHTSHIFT_LAP_COUNT - 1;
finishTest.lapElapsed = 12;
finishTest.speed = 80;
stepNightshiftRace(finishTest, { throttle: 1 }, 0.05);
assert.equal(finishTest.finished, true, "The final lap must end the race");
assert.equal(finishTest.speed, 0, "The car must stop when the race is complete");


const sprintWet = createNightshiftRaceState(0, { mode: "sprint", weather: "wet" }, { engineLevel: 2, gripLevel: 1, nitroLevel: 3 });
assert.equal(sprintWet.lapTarget, 1, "Night Sprint must configure a one-lap event");
assert.equal(sprintWet.weather, "wet", "Wet track conditions must be stored in the race state");
assert.equal(sprintWet.engineLevel, 2, "Engine tuning must reach the simulation");
assert.equal(sprintWet.gripLevel, 1, "Tyre grip tuning must reach the simulation");
assert.equal(sprintWet.nitroCapacity, 145, "Nitro upgrade must increase the boost reserve");
const nitroTest = createNightshiftRaceState(0, { mode: "circuit", weather: "dry" }, { engineLevel: 0, gripLevel: 0, nitroLevel: 0 });
for (let index = 0; index < 30; index += 1) stepNightshiftRace(nitroTest, { throttle: 1, nitro: true }, 1 / 60);
assert.ok(nitroTest.nitroCharge < 100, "Nitro must consume its reserve while accelerating");
assert.equal(nitroTest.nitroActive, true, "Nitro activation must be represented in the simulation state");
const driftTest = createNightshiftRaceState();
driftTest.speed = 52;
driftTest.lateralVelocity = 2.5;
stepNightshiftRace(driftTest, {}, 0.05);
assert.ok(driftTest.driftScore > 0, "Controlled on-track slides must accumulate drift score");
const sprintFinish = createNightshiftRaceState(0, { mode: "sprint" });
sprintFinish.progress = 0.999;
sprintFinish.completedLaps = 0;
sprintFinish.speed = 80;
stepNightshiftRace(sprintFinish, { throttle: 1 }, 0.05);
assert.equal(sprintFinish.finished, true, "A one-lap sprint must finish after its configured lap");
assert.equal(sprintFinish.lapTarget, 1, "Race HUD state must retain the selected event distance");

const neonComponent = readFileSync("src/games/NeonDrift.tsx", "utf8");
assert.match(neonComponent, /stepNeonDriftState/);
assert.match(neonComponent, /Pause game/);
assert.match(neonComponent, /Resume run/);
assert.match(neonComponent, /Neon Drift difficulty/);
assert.match(neonComponent, /readGamepadDirection/);
assert.match(neonComponent, /data-player-x/);
assert.match(styles, /\.neon-stage/);
assert.match(styles, /\.neon-stage-hud/);
assert.match(readFileSync("supabase/functions/gamewave-state/simulation.ts", "utf8"), /neon-drift-core\.js/);
const neonInitial = createNeonDriftState();
const neonMove = stepNeonDriftState(neonInitial, "local-player", 1, 0.125);
assert.ok(neonMove.players["local-player"].x > 400, "Neon Drift right input must move the player using elapsed time");
assert.ok(Math.abs(neonMove.players["local-player"].score - 1.35) < 0.01, "Neon Drift survival score must be time-based");
const neonHard = createNeonDriftState("expert");
let neonStandardRun = createNeonDriftState("standard");
let neonExpertRun = neonHard;
for (let tick = 0; tick < 8; tick += 1) {
  neonStandardRun = stepNeonDriftState(neonStandardRun, "local-player", 0, 0.125);
  neonExpertRun = stepNeonDriftState(neonExpertRun, "local-player", 0, 0.125);
}
assert.ok(neonExpertRun.obstacles[0].speed > neonStandardRun.obstacles[0].speed, "Expert difficulty must increase obstacle speed");
const neonCollision = createNeonDriftState();
neonCollision.obstacles = [{ id: 1, x: 380, y: 360, width: 40, height: 30, speed: 0 }];
const neonHit = stepNeonDriftState(neonCollision, "local-player", 0, 0.125);
assert.equal(neonHit.players["local-player"].alive, false, "Neon Drift must detect player-obstacle collisions");
assert.equal(neonHit.status, "finished", "A solo collision must end the run");
const grandmasterDoc = readFileSync("docs/GRANDMASTER_CANVAS_GAMEPLAY_UPGRADE.md", "utf8");
assert.match(grandmasterDoc, /threefold-repetition/);
assert.match(grandmasterDoc, /fifty-move-rule/);
assert.match(grandmasterDoc, /AI timer/);
const expansionForChess = readFileSync("public/legacy/game-center-expansion.js", "utf8");
const chessStart = expansionForChess.indexOf("MODULES.chess =");
const chessEnd = expansionForChess.indexOf("MODULES.cards =", chessStart);
assert.ok(chessStart >= 0 && chessEnd > chessStart, "Grandmaster Canvas must remain registered");
const chessModule = expansionForChess.slice(chessStart, chessEnd);
assert.match(chessModule, /ST\.halfmove >= 100/);
assert.match(chessModule, /currentPositionCount\(\) >= 3/);
assert.match(chessModule, /insufficientMaterial\(\)/);
assert.match(chessModule, /function cancelAI\(\)/);
assert.match(chessModule, /token !== aiToken/);
assert.match(chessModule, /data-position-count/);
assert.match(chessModule, /if \(committed && ST\.positions\.length > 1\)/);
const grandmasterBrowser = readFileSync("scripts/check-game-library-browser.mjs", "utf8");
assert.match(grandmasterBrowser, /e2-e4 must move the white pawn/);
assert.match(grandmasterBrowser, /threefold repetition/);
assert.match(grandmasterBrowser, /stale AI response must not change side-to-move/);
const voidFrontierDoc = readFileSync("docs/VOID_FRONTIER_GAMEPLAY_UPGRADE.md", "utf8");
assert.match(voidFrontierDoc, /Brute:\*\* larger and slower/);
assert.match(voidFrontierDoc, /invulnerability/);
const legacyExpansionForVoid = readFileSync("public/legacy/game-center-expansion.js", "utf8");
const voidStart = legacyExpansionForVoid.indexOf("MODULES.void =");
const voidEnd = legacyExpansionForVoid.indexOf("MODULES.chess =", voidStart);
assert.ok(voidStart >= 0 && voidEnd > voidStart, "Void Frontier implementation must remain registered");
const voidModule = legacyExpansionForVoid.slice(voidStart, voidEnd);
assert.match(voidModule, /type === 'runner'/);
assert.match(voidModule, /type === 'brute'/);
assert.match(voidModule, /P\.invuln = Math\.max\(0, P\.invuln - dt\)/);
assert.match(voidModule, /S\.damageEvents\+\+/);
assert.match(voidModule, /data-shots-fired/);
const skyboundDoc = readFileSync("docs/SKYBOUND_ADVENTURE_GAMEPLAY_UPGRADE.md", "utf8");
const libraryBrowserTest = readFileSync("scripts/check-game-library-browser.mjs", "utf8");
assert.match(libraryBrowserTest, /Skybound Adventure right input must move the player/);
assert.match(libraryBrowserTest, /Skybound Adventure jump input must trigger a jump/);
assert.match(libraryBrowserTest, /Skybound Adventure jump input must move the player upward/);
assert.match(skyboundDoc, /coyote-time/);
assert.match(skyboundDoc, /jump buffer/);
const legacyExpansionForSkybound = readFileSync("public/legacy/game-center-expansion.js", "utf8");
const skyboundStart = legacyExpansionForSkybound.indexOf("MODULES.skybound =");
const skyboundEnd = legacyExpansionForSkybound.indexOf("MODULES.void =", skyboundStart);
assert.ok(skyboundStart >= 0 && skyboundEnd > skyboundStart, "Skybound Adventure implementation must remain registered");
const skybound = legacyExpansionForSkybound.slice(skyboundStart, skyboundEnd);
assert.match(skybound, /jumpBuffer/);
assert.match(skybound, /coyote/);
assert.match(skybound, /S\.invuln/);
assert.match(skybound, /P\.y \+ P\.h > L\.goal\[1\] - 50/, "Skybound goal completion must verify the flag's vertical area");
assert.match(skybound, /data-jump-count/);
const worldStrikersDoc = readFileSync("docs/WORLD_STRIKERS_GAMEPLAY_UPGRADE.md", "utf8");
assert.match(worldStrikersDoc, /Shoot action/);
assert.match(worldStrikersDoc, /Pass action/);
const worldStrikersSource = readFileSync("public/legacy/game-center-expansion.js", "utf8");
const worldStrikersStart = worldStrikersSource.indexOf("MODULES.strikers =");
const worldStrikersEnd = worldStrikersSource.indexOf("MODULES.skybound =", worldStrikersStart);
assert.ok(worldStrikersStart >= 0 && worldStrikersEnd > worldStrikersStart, "World Strikers implementation must remain registered");
const worldStrikers = worldStrikersSource.slice(worldStrikersStart, worldStrikersEnd);
assert.match(worldStrikers, /function shoot\(\)/);
assert.match(worldStrikers, /function passBall\(\)/);
assert.match(worldStrikers, /onKey: function \(k, dn\)[\s\S]*?shoot\(\)[\s\S]*?passBall\(\)/);
assert.match(worldStrikers, /onAction: function \(a, dn\)[\s\S]*?shoot\(\)[\s\S]*?passBall\(\)/);
assert.match(worldStrikers, /Math\.pow\(0\.985, dt \* 60\)/, "World Strikers ball drag must be frame-rate independent");
assert.match(worldStrikers, /S\.cpuCool = \[1\.25, 0\.9, 0\.68\]\[d\]/, "CPU shooting must use an elapsed-time cooldown");
const orbitComponent = readFileSync("src/games/OrbitBreaker.tsx", "utf8");
assert.match(orbitComponent, /stepOrbitBreaker/);
assert.match(orbitComponent, /advanceOrbitBreakerLevel/);
assert.match(orbitComponent, /setPointerCapture\(event\.pointerId\)/, "Orbit Breaker must capture the pointer for continuous touch steering");
assert.match(orbitComponent, /data-touch-direction=\{touchDirectionValue\}/, "Orbit Breaker must expose live touch direction for browser QA");

assert.match(orbitComponent, /Pause game/);
assert.match(orbitComponent, /Next level/);
assert.match(orbitComponent, /readGamepadDirection/);
assert.match(orbitComponent, /multiplayerRole === "spectator"/);
assert.match(styles, /\.orbit-stage/);
assert.match(styles, /\.orbit-hud/);
assert.match(readFileSync("supabase/functions/gamewave-state/simulation.ts", "utf8"), /orbit-breaker-core\.js/);
const orbitInitial = createOrbitBreakerState();
assert.equal(orbitInitial.bricks.length, 50, "Orbit Breaker must initialize a complete 50-brick field");
assert.equal(orbitInitial.lives, 3, "Orbit Breaker must start with three lives");
const orbitMove = stepOrbitBreaker(orbitInitial, 1);
assert.equal(orbitMove.paddleX, 359, "Right input must move the Orbit Breaker paddle");
assert.ok(orbitMove.ball.x > orbitInitial.ball.x && orbitMove.ball.y < orbitInitial.ball.y, "The Orbit Breaker ball must advance each simulation frame");
const orbitWall = createOrbitBreakerState();
orbitWall.ball = { x: 4, y: 200, vx: -5, vy: 1, radius: 8 };
const orbitWallNext = stepOrbitBreaker(orbitWall, 0);
assert.equal(orbitWallNext.ball.x, 8, "Side-wall collision must clamp the ball to the arena");
assert.ok(orbitWallNext.ball.vx > 0, "Side-wall collision must reverse horizontal velocity");
const orbitPaddle = createOrbitBreakerState();
orbitPaddle.ball = { x: 430, y: 400, vx: 0.2, vy: 5, radius: 8 };
const orbitPaddleNext = stepOrbitBreaker(orbitPaddle, 0);
assert.ok(orbitPaddleNext.ball.vy < 0 && orbitPaddleNext.ball.vx > 0, "Paddle contact must rebound upward with a hit-position angle");
const orbitBrick = createOrbitBreakerState();
orbitBrick.ball = { x: 60, y: 80, vx: 0, vy: -10, radius: 8 };
const orbitBrickNext = stepOrbitBreaker(orbitBrick, 0);
assert.equal(orbitBrickNext.bricks[0].alive, false, "A ball hit must destroy a one-hit brick");
assert.equal(orbitBrickNext.score, 10, "A destroyed brick must award its points");
const orbitLoss = createOrbitBreakerState();
orbitLoss.ball = { x: 400, y: 455, vx: 1, vy: 5, radius: 8 };
const orbitLossNext = stepOrbitBreaker(orbitLoss, 0);
assert.equal(orbitLossNext.lives, 2, "Missing the paddle must consume exactly one life");
assert.equal(orbitLossNext.ball.y, 390, "The ball must respawn after a missed paddle");
const orbitLevel = createOrbitBreakerState(1, 2, 250);
orbitLevel.status = "won";
const orbitLevelNext = advanceOrbitBreakerLevel(orbitLevel);
assert.equal(orbitLevelNext.level, 2, "A cleared board must advance to the next level");
const durable = createOrbitBreakerState(2);
durable.ball = { x: 60, y: 80, vx: 0.2, vy: -10, radius: 8 };
const durableHit = stepOrbitBreaker(durable, 0);
assert.equal(durableHit.bricks[0].alive, true, "A durable later-level brick must survive its first impact");
assert.equal(durableHit.bricks[0].hp, 1, "A durable brick must lose one hit point on contact");
assert.equal(durableHit.score, 0, "Damaging a durable brick must not award destruction points early");

assert.equal(orbitLevelNext.lives, 2, "Level advancement must preserve remaining lives");
assert.equal(orbitLevelNext.score, 250, "Level advancement must preserve the run score");
assert.ok(orbitLevelNext.bricks.some(brick => brick.hp === 2), "Later levels must introduce durable bricks");

const pbrAssets = readFileSync("public/benchmarks/procedural-pbr-assets.js", "utf8");
assert.match(pbrAssets, /PBR_TEXTURE_SIZE = 2048/);
assert.match(pbrAssets, /ENVIRONMENT_WIDTH = 2048/);
assert.match(pbrAssets, /createProceduralPbrSets/);
assert.match(pbrAssets, /createProceduralEnvironmentMap/);
assert.match(pbrAssets, /baseColor, normal, orm/);
const engineLab = readFileSync("public/benchmarks/3d-engine.html", "utf8");
assert.doesNotMatch(engineLab, /\\n/, "Benchmark HTML must not contain literal escaped newline sequences that break markup or module syntax");
const glbFixture = readFileSync("public/benchmarks/glb-fixture.js", "utf8");
assert.ok(glbFixture.includes("createBenchmarkGlb") && glbFixture.includes("version: \"2.0\""), "Original glTF 2.0 fixture generator must be present");
const productionBytes=createProductionBenchmarkGlb(),productionView=new DataView(productionBytes),productionLength=productionView.getUint32(12,true),productionJson=JSON.parse(new TextDecoder().decode(new Uint8Array(productionBytes,20,productionLength)).trim());
const productionTriangles=productionJson.meshes.map(m=>productionJson.accessors[m.primitives[0].indices].count/3);
assert.deepEqual(productionTriangles,[VEHICLE_TRIANGLE_COUNT,CHARACTER_TRIANGLE_COUNT],"Production GLB triangle targets must be exact");
assert.equal(productionView.getUint32(0,true),0x46546c67);
assert.ok(productionJson.meshes[1].primitives[0].attributes.JOINTS_0!==undefined);
assert.ok(productionJson.meshes[1].primitives[0].attributes.NORMAL!==undefined&&productionJson.meshes[1].primitives[0].attributes.TEXCOORD_0!==undefined);
assert.equal(productionJson.materials.length,2);
assert.equal(productionJson.skins[0].joints.length,2);
assert.ok(productionJson.animations.length===1);
assert.ok(engineLab.includes("production-glb-fixture.js"),"Both engines must load the high-density fixture");
assert.ok(engineLab.includes("procedural-pbr-assets.js"), "Benchmark must load deterministic procedural PBR and environment assets");
assert.ok(engineLab.includes("CanvasTexture") && engineLab.includes("EquirectangularReflectionMapping"), "Three.js must use generated PBR maps and equirectangular environment lighting");
assert.ok(engineLab.includes("DynamicTexture") && engineLab.includes("EQUIRECTANGULAR_MODE"), "Babylon.js must use generated PBR maps and equirectangular environment lighting");
assert.ok(engineLab.includes("shadow.mapSize.set(1024,1024)"), "Three.js benchmark must enable controlled 1024 shadow maps");
const fixtureBytes = createBenchmarkGlb();
const fixtureView = new DataView(fixtureBytes);
assert.equal(fixtureView.getUint32(0, true), 0x46546c67, "Fixture must have the GLB magic header");
assert.equal(fixtureView.getUint32(4, true), 2, "Fixture must use GLB version 2");
assert.equal(fixtureView.getUint32(8, true), fixtureBytes.byteLength, "GLB header length must match the byte buffer");
const fixtureJsonLength = fixtureView.getUint32(12, true);
assert.equal(fixtureView.getUint32(16, true), 0x4e4f534a, "GLB must begin with a JSON chunk");
const fixtureJson = JSON.parse(new TextDecoder().decode(new Uint8Array(fixtureBytes, 20, fixtureJsonLength)).trim());
assert.ok(fixtureJson.nodes.some(node => node.name === "OriginalVehicleProxy"));
assert.ok(fixtureJson.nodes.some(node => node.name === "SkinnedCharacterRoot"));
assert.ok(fixtureJson.skins.length === 1 && fixtureJson.skins[0].joints.length === 2, "Fixture must contain a two-joint skin");
assert.ok(fixtureJson.meshes[1].primitives[0].attributes.JOINTS_0 !== undefined && fixtureJson.meshes[1].primitives[0].attributes.WEIGHTS_0 !== undefined, "Skinned mesh must include joint indices and weights");
assert.ok(fixtureJson.animations.some(animation => animation.name === "CharacterProxyTurn"));
assert.equal(fixtureView.getUint32(20 + fixtureJsonLength + 4, true), 0x004e4942, "GLB must include its binary chunk");
assert.equal(fixtureView.getUint32(20 + fixtureJsonLength, true), fixtureBytes.byteLength - (28 + fixtureJsonLength), "GLB binary chunk length must match the remaining bytes");
assert.ok(!fixtureJson.buffers[0].uri, "Fixture must be self-contained with no external asset URLs");
assert.ok(glbFixture.includes("OriginalVehicleProxy") && glbFixture.includes("SkinnedCharacterRoot"), "GLB fixture must contain vehicle and skinned character proxies");
assert.ok(glbFixture.includes("animations:") && glbFixture.includes("CharacterProxyTurn"), "GLB fixture must include a transform animation");
assert.ok(engineLab.includes("three@0.180.0"), "Three.js benchmark version must be pinned");
assert.ok(engineLab.includes("@babylonjs/core@7.54.3"), "Babylon.js benchmark version must be pinned");
assert.ok(engineLab.includes("Run Three.js") && engineLab.includes("Run Babylon.js"));
assert.ok(engineLab.includes("20-second sample complete"));
assert.ok(engineLab.includes("dispose()"), "Benchmark must explicitly release engine resources");
assert.ok(engineLab.includes("GLTFLoader") && engineLab.includes("LoadAssetContainerAsync"), "Both engines must load the shared GLB fixture");
assert.ok(engineLab.includes("type=\"importmap\"") && engineLab.includes("\"three\":\"https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js\""), "GLTFLoader must resolve the same pinned Three.js module instance");
assert.ok(engineLab.includes("@babylonjs/loaders@7.54.3/glTF/index.js/+esm"), "Babylon glTF loader must use the pinned ESM package");
assert.ok(engineLab.includes("for(let i=0;i<20;i++)"), "Both engines must perform 20 GLB load/unload cycles");
assert.ok(engineLab.includes("glbCycles"), "Benchmark must report average GLB cycle time");
assert.ok(engineLab.includes("thinInstanceSetBuffer"), "Babylon benchmark must use thin instances for a fair comparison");
assert.ok(engineLab.includes("new B.FreeCamera"), "Both engines must use fixed benchmark camera framing");
assert.ok(engineLab.includes("InstancedMesh"), "Three.js benchmark must use instanced rendering");
assert.ok(engineLab.includes("ResizeObserver"), "Benchmark must handle viewport resizing and release observers");
assert.ok(readFileSync("docs/3D_DEVICE_BENCHMARK_RUNBOOK.md", "utf8").includes("at least three times"), "Device benchmark runbook must require repeated measurements");
assert.ok(existsSync("public/benchmarks/glb-fixture.js"), "Shared original GLB benchmark fixture must exist");


const guestPermissionUi = readFileSync("src/components/GuestMediaPermissions.tsx", "utf8");
const floatingControls = readFileSync("src/components/FloatingGameControls.tsx", "utf8");
const mediaPermissionMigration = readFileSync("supabase/migrations/019_gamewave_room_media_permissions.sql", "utf8");
const failClosedPermissionMigration = readFileSync("supabase/migrations/021_gamewave_guest_permissions_fail_closed.sql", "utf8");
assert.match(app, /broadcast-runtime-parked/, "Broadcast runtime must remain mounted while gameplay is selected");
assert.match(app, /<FloatingGameControls/, "Gameplay must expose the floating control centre");
assert.match(app, /cameraAndMicStream=/, "LiveKit must receive the local guest camera and microphone tracks");
assert.match(liveKitUi, /Track\.Source\.Camera/);
assert.match(liveKitUi, /Track\.Source\.ScreenShareAudio/);
assert.match(liveKitUi, /publishSources/, "Guest publication must be restricted by the token's source list");
assert.match(broadcastFunction, /canPublishSources/, "Server-issued tokens must scope publishable media sources");
assert.match(broadcastFunction, /sync_member_permissions/, "Host permission changes must be synchronized to connected LiveKit participants");
assert.match(broadcastFunction, /room\.listParticipants\(/, "Host revocation and removal must enumerate every participant session");
assert.match(broadcastFunction, /participantIdentityMatchesUser\(/, "Companion native publisher identities must be bound to their user ID");
assert.match(broadcastValidation, /participantIdentityMatchesUser/, "Identity matching must be separately unit tested");
assert.match(broadcastFunction, /canPublishData:\s*false/, "Room data publishing must remain disabled for guest media-only grants");
assert.match(stateRelay, /allow_game_input/, "Authoritative simulation must enforce the host's player input permission");
assert.match(stateRelay, /permissions\?\.allow_game_input !== true/, "Missing guest input permission must be denied by the server");
assert.match(broadcastValidation, /allowGameInput === true/, "The shared input policy helper must require an explicit grant");

const stateGameCoreMirrorOrbit = readFileSync("supabase/functions/gamewave-state/src/games/orbit-breaker-core.js", "utf8");
const stateGameCoreMirrorNeon = readFileSync("supabase/functions/gamewave-state/src/games/neon-drift-core.js", "utf8");
const gameCoreOrbit = readFileSync("src/games/orbit-breaker-core.js", "utf8");
const gameCoreNeon = readFileSync("src/games/neon-drift-core.js", "utf8");
assert.equal(stateGameCoreMirrorOrbit, gameCoreOrbit, "GameWave Edge Function Orbit Breaker core must exactly match the client game core");
assert.equal(stateGameCoreMirrorNeon, gameCoreNeon, "GameWave Edge Function Neon Drift core must exactly match the client game core");
assert.match(stateSimulation, /\.\/src\/games\/orbit-breaker-core\.js/);
assert.match(stateSimulation, /\.\/src\/games\/neon-drift-core\.js/);

assert.match(multiplayerUi, /GuestMediaPermissions/, "Host UI must offer per-member permission controls");
assert.match(guestPermissionUi, /gamewave_set_room_media_permissions/, "Permission UI must persist changes through the protected RPC");
assert.match(guestPermissionUi, /sync_member_permissions/, "Permission UI must request immediate LiveKit permission synchronization");
assert.match(floatingControls, /event\.ctrlKey && event\.shiftKey && event\.key\.toLowerCase\(\) === "g"/, "Floating control center must provide a keyboard shortcut");
assert.match(floatingControls, /onToggleBroadcast/, "Floating control center must connect and disconnect live broadcast");
assert.match(floatingControls, /onToggleGuestCameras/, "The in-game control centre must show and hide remote guest feeds");

const gameWaveChatPanel = readFileSync("src/components/GameWaveChatPanel.tsx", "utf8");
assert.match(app, /<GameWaveChatPanel/, "GameWave must render real room chat for an active room");
assert.match(app, /showLiveChat/, "In-game chat is opt-in and must not cover gameplay by default");
assert.match(floatingControls, /onToggleChat/, "The floating control center must open and close room chat");
assert.match(guestPermissionUi, /gamewave_set_room_chat_permission/, "The host must control participant chat access independently");
assert.match(guestPermissionUi, /p_allow_chat: next\.allow_chat/);
assert.match(gameWaveChatPanel, /gamewave_send_room_chat_message/);
assert.match(gameWaveChatPanel, /postgres_changes/);
assert.match(gameWaveChatPanel, /gamewave_moderate_room_chat_message/);
assert.match(gameWaveChatPanel, /moderated_at/);
assert.match(gameWaveChatPanel, /\.is\("moderated_at", null\)/);
assert.match(gameWaveChatPanel, /event: "UPDATE"/);
assert.match(gameWaveChatPanel, /from\("gamewave_room_chat_messages"\)/);

assert.match(floatingControls, /gamewave-host-camera-pip/, "Host camera must remain visible in a gameplay picture-in-picture preview");

const captureHelpers = readFileSync("src/lib/capture.ts", "utf8");
const cloudPreferenceHook = readFileSync("src/hooks/useCloudGameWavePreferences.ts", "utf8");
assert.match(captureHelpers, /startCameraCapture[\s\S]{0,360}video: true, audio: false/, "Camera-only permission must not request the microphone");
assert.match(captureHelpers, /startMicrophoneCapture[\s\S]{0,360}video: false, audio: true/, "Microphone-only permission must not request the camera");
assert.match(app, /startCameraCapture/);
assert.match(app, /startMicrophoneCapture/);
assert.doesNotMatch(app, /startCameraAndMicrophone/, "Gameplay floating actions must not request both devices together");
assert.match(floatingControls, /onStartMic\(\)/);
assert.match(floatingControls, /onStartCamera\(\)/);

assert.match(cloudPreferenceHook, /from\("gamewave_profiles"\)/, "Cloud settings must reuse the existing TIKORA GameWave profile row");
assert.match(cloudPreferenceHook, /preferences: \{ \.\.\.existing, gamewave: nextGamewave \}/, "Cloud settings must preserve unrelated profile preferences");
assert.match(cloudPreferenceHook, /\.eq\("user_id", userId\)/, "Cloud settings must be scoped to the authenticated user");
assert.match(cloudPreferenceHook, /onConflict: "user_id"/, "Cloud settings must upsert only the current profile row");
assert.match(app, /useCloudGameWavePreferences\(activeProfile\?\.userId/);
assert.match(app, /const userId = activeProfile\?\.userId/, "Embedded and standalone preferences must use the active profile identity");
assert.doesNotMatch(app, /useCloudGameWavePreferences\(standaloneSession/, "Embedded preference sync must not depend on standalone auth");
assert.match(app, /cloudPreferences\.save\(\{ controller: controller\.profile \}\)/);
assert.match(app, /cloudPreferences\.save\(\{ layout: profile \}\)/);
assert.match(app, /const userId = activeProfile\?\.userId;[\s\S]{0,220}cloudPreferencesRestoredUser !== userId[\s\S]{0,320}cloudPreferences\.save\(\{ layout: profile \}\)/, "Embedded and standalone users must persist layout changes by active profile ID");
assert.doesNotMatch(app.slice(app.indexOf("const onLayoutChange") - 120, app.indexOf("const onLayoutChange")), /standaloneSession/, "Layout cloud sync must not depend on the standalone auth client");
assert.match(app, /cloudPreferencesRestoredUser/);

assert.match(recorder, /from\(["']gamewave_recordings["']\)/, "Cloud replay metadata must use the canonical TIKORA GameWave recordings table");
assert.match(recorder, /from\(["']gamewave-replays["']\)/, "Cloud replay objects must use the private GameWave Storage bucket");
assert.match(recorder, /MAX_PRIVATE_REPLAY_BYTES = 50 \* 1024 \* 1024/, "Cloud replay uploads must respect the 50 MB bucket limit");
assert.match(recorder, /status: "uploading"/, "A replay metadata row must be created before its file upload");
assert.match(recorder, /status: "ready"/, "A replay must be marked ready only after a confirmed upload");
assert.match(recorder, /createSignedUrl\(replay\.storage_path, SIGNED_REPLAY_URL_SECONDS\)/, "Replay playback must use private expiring signed URLs");
assert.doesNotMatch(recorder, /getPublicUrl\(/, "GameWave replay files must never use public Storage URLs");
assert.match(recorder, /\.eq\("host_user_id", userId\)/, "Saved replay operations must be scoped to the authenticated room host");
assert.match(app, /roomId=\{broadcastRoomId\} userId=\{activeProfile\?\.userId \?\? null\} isHost=\{broadcastRoomIsHost\}/, "The recorder must receive the active authenticated GameWave host identity");

assert.match(app, /<GameWaveRoomGifts/, "An active GameWave room must render its room gift tray");
assert.match(app, /showGifts=\{showGifts\}/, "Floating gameplay controls must expose room gift tray visibility");
assert.match(floatingControls, /onToggleGifts/, "Players must open the room gift panel without leaving gameplay");
assert.match(gameWaveGiftPanel, /gamewave_list_room_gift_recipients/, "Gift recipients must be restricted to connected room members");
assert.match(gameWaveGiftPanel, /gamewave_send_room_gift/, "Gift sends must use the protected TIKORA wallet RPC");
assert.match(gameWaveGiftPanel, /crypto\.randomUUID\(\)/, "Gift sends must include idempotency keys");
assert.match(gameWaveGiftPanel, /balance === null \|\| total > balance/, "Gift sending must be disabled until the real wallet balance can cover the total");
assert.match(gameWaveGiftPanel, /postgres_changes/, "Room gift effects must be subscribed through Supabase Realtime");
assert.match(gameWaveGiftPanel, /gift_assets/, "Only published TIKORA gift assets may be displayed");
assert.match(gameWaveGiftPanel, /loadAllGiftRows\("gifts"\)/, "Gift search must load the complete active TIKORA catalogue");
assert.match(gameWaveGiftPanel, /query\.range\(from, from \+ pageSize - 1\)/, "Large gift and asset catalogues must be retrieved with bounded pagination");
assert.doesNotMatch(gameWaveGiftPanel, /\.limit\(120\)/, "The gift tray must not silently hide most of the active TIKORA catalogue");
assert.match(gameWaveGiftMigration, /wallet_transactions/, "Gift spends must be recorded in the existing TIKORA wallet transaction ledger");
assert.match(gameWaveGiftMigration, /gamewave_room_creator_gift_earnings/, "Gift sends must record creator gross earnings without creating cash payouts");
assert.match(gameWaveGiftMigration, /gamewave_room_gift_events/, "GameWave gift events must be isolated from LIVE room gift events");
assert.match(gameWaveGiftMigration, /supabase_realtime/, "GameWave gift events must be Realtime published");
assert.match(app, /onBroadcastEvent=\{handleProgramGiftEvent\}/, "Realtime gift events must be forwarded to the composed broadcast");
assert.match(app, /giftEvent=\{programGiftEvent\}/, "The composed broadcast must receive the current gift event");
assert.match(programStage, /COMBO ×/, "Gift sender, recipient, quantity and combo must appear in the outgoing program canvas");
assert.match(programStage, /giftMediaRef/, "Published gift image/video assets must be included in the outgoing canvas composition");



assert.match(app, /broadcast-runtime-guests-hidden/, "Guest picture-in-picture must be independently hideable");
assert.match(liveKitUi, /data-remote-count=\{remoteCount\}/, "Remote participant media must be discoverable for the gameplay overlay");
assert.doesNotMatch(programStage, /drawPanel|LIVE CHAT|Room roster panel|Chat feed panel/, "The outgoing program must not emit static fake chat or guest panels");
assert.match(gameWaveChatPanel, /onMessagesChange/, "The authenticated Realtime chat panel must publish messages to the program stage");
assert.match(app, /onMessagesChange=\{handleProgramChatMessages\}/, "The live room chat panel must pass its current message feed into the program state");
assert.match(app, /chatMessages=\{programChatMessages\}/, "The program stage must receive current room chat messages");
assert.ok(app.includes("const selectBroadcastLayout = useCallback("), "Broadcast Studio layout cards must update the saved compositor profile");
assert.ok(app.includes("publishLayoutProfile(next)"), "Selecting a broadcast layout must publish it to the outgoing stage");
assert.ok(app.includes("onClick={() => selectBroadcastLayout(mode)}"), "All five Broadcast Studio layout cards must be wired to the compositor");
assert.match(programStage, /chatMessagesRef\.current/, "Chat updates must reach the canvas without recreating the publishing MediaStream");
assert.match(programStage, /drawChatOverlay\(context, chatMessagesRef\.current/, "Only the selected visible layout may render the real room chat overlay");
assert.match(programStage, /const cameraVisible = !profile\.hidden\.includes\("camera"\)/, "Immersive mode must respect the host's explicit camera visibility toggle");
assert.ok(app.includes("showGuestCameras={showGuestCameras}"), "The floating guest-feed control must pass its state into the outgoing program");
assert.ok(programStage.includes('const playersVisible = showGuestCameras && !profile.hidden.includes("players");'), "Disabling guest feeds must remove guest video from the composed broadcast");
assert.match(programStage, /const chatVisible = profile\.tiles\.includes\("chat"\) && !profile\.hidden\.includes\("chat"\)/, "Immersive mode must respect the host's explicit chat visibility toggle");
assert.match(layoutStudio, /Live moderated room messages/, "The layout editor must label chat as a live program feed");
assert.match(layoutStudio, /beginPlacementEdit/, "Custom layouts must support pointer-driven panel movement and resizing");
assert.match(layoutStudio, /layout-resize-handle/, "Custom layouts must expose a resize handle for each visible panel");
assert.match(layoutStudio, /placements: \{ \.\.\.profile\.placements/, "Custom panel positions and sizes must be saved with each profile");
assert.match(programStage, /profile\.placements\?\.camera/, "The outgoing video compositor must use the saved camera placement");
assert.match(programStage, /profile\.placements\?\.players/, "The outgoing video compositor must use the saved guest-panel placement");
assert.match(layoutProfile, /function isPlacement/, "Saved placements must be validated before publication");
assert.match(layoutStudio, /\["immersive","Immersive"\].*\["pip","Picture-in-picture"\].*\["broadcast","Broadcast"\].*\["multiplayer","Multiplayer"\].*\["custom","Custom"\]/s, "Layout Studio must offer all five requested display modes");
assert.match(programStage, /!profile\.hidden\.includes\("players"\)/, "Hidden guest panels must hide composed guest video");
assert.match(layoutProfile, /hidden: \["camera", "chat", "players"\]/, "The default Immersive profile must hide camera, chat and guest panels until the host enables them");
assert.match(programStage, /const cameraVisible = !profile\.hidden\.includes\("camera"\)/, "Host camera visibility must be controlled by the saved tile preference");
assert.ok(programStage.includes('const playersVisible = showGuestCameras && !profile.hidden.includes("players");'), "Guest video visibility must honor both the floating guest-feed control and saved tile preference");
assert.match(programStage, /remoteVideoElementsRef/, "Real subscribed guest video must be available to the program compositor");
assert.match(programStage, /drawGuestTile\(context/, "Authorized guest video must be included in the outgoing composed stream");
assert.match(programStage, /remoteAudioClonesRef\.current/, "Authorized guest audio must be mixed into the outgoing program stream");
assert.match(programStage, /output\.addTrack\(clone\)/, "Guest audio tracks must be attached to the composed output");
assert.match(liveKitUi, /collectRemoteParticipantMedia\(room\)/, "LiveKit must publish actual subscribed remote tracks to the compositor");
assert.match(liveKitUi, /publication\.isSubscribed/, "Unsubscribed remote tracks must be excluded from the media snapshot");

assert.match(liveKitUi, /async function reconcilePublishedTracks/, "LiveKit must reconcile additions and removals after connect");
assert.match(liveKitUi, /stream\.addEventListener\("addtrack"/, "Newly enabled guest or host media tracks must publish during a live session");
assert.match(liveKitUi, /stream\.addEventListener\("removetrack"/, "Removed media tracks must be unpublished during a live session");
assert.match(liveKitUi, /unpublishTrack\(published\)/, "Ended media tracks must be unpublished from LiveKit");
assert.match(liveKitUi, /publishedGuestTracksRef/, "Guest media track publication must be independently tracked");
assert.match(liveKitUi, /publishedProgramTracksRef/, "Composed host program tracks must be independently tracked");


assert.match(mediaPermissionMigration, /enable row level security/i);
assert.match(failClosedPermissionMigration, /alter column allow_game_input set default false/i);
assert.match(failClosedPermissionMigration, /alter column allow_chat set default false/i);
assert.match(failClosedPermissionMigration, /coalesce\(p\.allow_chat, false\)/);
assert.match(failClosedPermissionMigration, /m\.role = .host./);
assert.match(guestPermissionUi, /allow_game_input: false/);
assert.match(guestPermissionUi, /allow_chat: false/);
assert.match(guestPermissionUi, /data\.allow_chat === true/);
assert.match(mediaPermissionMigration, /gamewave_private\.gamewave_set_room_media_permissions/);
assert.match(mediaPermissionMigration, /spectator_game_input_forbidden/);
assert.match(mediaPermissionMigration, /gamewave\.member_media_permissions_updated|room\.member_media_permissions_updated/);

const sampleGiftRequest = { roomId: "room-1", userId: "user-1", recipientId: "user-2", giftId: "gift-1", quantity: 2 };
const sampleGiftMetadata = { giftName: "Prism", unitCoinCost: 10, recipientDisplayName: "Player Two" };
const sampleGiftOperation = createOrReusePendingRoomGiftOperation(null, sampleGiftRequest, sampleGiftMetadata, () => "12345678-1234-4123-8123-123456789abc");
const retriedGiftOperation = createOrReusePendingRoomGiftOperation(sampleGiftOperation, sampleGiftRequest, sampleGiftMetadata, () => { throw new Error("A retry must not create a new idempotency key"); });
assert.equal(retriedGiftOperation.idempotencyKey, sampleGiftOperation.idempotencyKey, "Gift retries must preserve the original key");
assert.throws(() => createOrReusePendingRoomGiftOperation(sampleGiftOperation, { ...sampleGiftRequest, quantity: 3 }, sampleGiftMetadata, () => "another-key"), /awaiting confirmation/);
assert.equal(isDefinitiveRoomGiftRpcRejection({ code: "23514" }), true);
assert.equal(isDefinitiveRoomGiftRpcRejection({ status: 503 }), false);
assert.equal(isDefinitiveRoomGiftRpcRejection(new TypeError("Failed to fetch")), false);

console.log("PASS: media permissions, source-scoped publishing, uninterrupted gameplay broadcasts, and floating controls.");
console.log("PASS: GameWave gift retries preserve idempotency keys across unconfirmed requests and same-tab reloads.");
console.log("PASS: 21 individual games, public TIKORA profile sync/cache contract, premium 3D card styling, and isolated 3D engine benchmark harness checks.");


const gameCoverArtwork = readFileSync("src/components/GameCoverArtwork.tsx", "utf8");
const gameCoverIds = ["neon-drift","orbit-breaker","migrated-memory","migrated-mines","migrated-merge","migrated-snake","migrated-simon","migrated-math","migrated-scramble","migrated-capitals","migrated-typing","migrated-runner","migrated-catch","migrated-pursuit","migrated-nightshift","migrated-moto","migrated-garden","migrated-forge","migrated-strikers","migrated-skybound","migrated-void","migrated-chess","migrated-cards"];
for (const id of gameCoverIds) {
  assert.ok(gameCoverArtwork.includes('"' + id + '":'), "Each catalogue ID must have its own original cover scene: " + id);
}
assert.match(app, /navGroups/, "GameWave navigation must be organized into dropdown categories");
assert.ok(app.includes('aria-label={launchLabel}') && app.includes('aria-label={launchLabel + " using arrow"}'), "Each game cover must expose accessible direct Play and arrow launch actions");
assert.match(app, /GameCoverArtwork/, "Each GameWave card must render title-matched original cover art");
const gameLaunchSource = readFileSync("src/components/GameLaunchStage.tsx", "utf8");
assert.match(gameLaunchSource, /isWindowed/, "The game player must support a comfortable windowed size");
assert.match(gameLaunchSource, /Minimize to windowed size/, "The player must expose a windowed restore control");
assert.ok(readFileSync("src/styles.css", "utf8").includes(".app-shell.game-active"), "The active game must be isolated from catalogue navigation");
const legacyPlayerSource = readFileSync("public/legacy/play.html", "utf8");
assert.match(legacyPlayerSource, /GAMEWAVE_LEGACY_EXIT_V1/, "Legacy game exit actions must message the outer GameWave player");
assert.match(legacyPlayerSource, /window\.GCquit\s*=\s*exitDedicatedPlayer/, "Original legacy game Quit must exit to the outer library");
assert.match(legacyPlayerSource, /window\.GCPlusQuitGame\s*=\s*exitDedicatedPlayer/, "Plus game Back to games must exit to the outer library");
assert.match(legacyPlayerSource, /window\.GCXQuit\s*=\s*exitDedicatedPlayer/, "Expanded game Back to games must exit to the outer library");
assert.match(app, /GAMEWAVE_LEGACY_EXIT_V1/, "GameWave must handle the validated legacy player exit message");
assert.ok(app.includes('className="library-scroll-region"'), "The full game catalogue must be wrapped in a dedicated scroll region");
const libraryStyles = readFileSync("src/styles.css", "utf8");
assert.match(libraryStyles, /\.library-scroll-region\s*\{[^}]*overflow-y:auto/s, "The Game Library must have an independently scrollable vertical viewport");
assert.match(libraryStyles, /\.library-scroll-region::-webkit-scrollbar/, "Chromium browsers must render a styled right-side scrollbar");
assert.match(libraryStyles, /scrollbar-color:/, "Firefox must receive a visible scrollbar color");
assert.equal(gameCoverIds.length, 23, "All 23 current GameWave games must have matched cover scenes");
console.log("PASS: 23 original per-game covers, direct launch semantics, isolated gameplay and grouped page navigation.");


const profileBridgeSource = readFileSync("src/hooks/useTikoraProfileBridge.ts", "utf8");
assert.match(profileBridgeSource, /GAMEWAVE_READY_V1/, "Embedded GameWave must announce when its iframe document is ready for TIKORA session sync");
assert.match(profileBridgeSource, /new URL\(document\.referrer\)\.origin/, "The readiness handshake must target the verified TIKORA parent origin");
assert.match(libraryStyles, /\.app-shell\.embedded-app \.main-content[\s\S]*?overflow:visible !important/, "Embedded GameWave pages must use document scrolling instead of a clipped inner content pane");
console.log("PASS: embedded iframe readiness handshake and full-page document scrolling contract.");
