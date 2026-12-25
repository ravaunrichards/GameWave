import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const allowedOrigin = Deno.env.get("GAMEWAVE_ALLOWED_ORIGIN") ?? "http://localhost:5173";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Vary": "Origin"
};

function validateStateShape(value: unknown): string | null {
  let visited = 0;
  const forbiddenKeys = new Set(["__proto__", "prototype", "constructor"]);
  const walk = (node: unknown, depth: number): string | null => {
    visited += 1;
    if (visited > 2500) return "state_too_complex";
    if (depth > 12) return "state_too_deep";
    if (node === null || typeof node === "boolean") return null;
    if (typeof node === "number") return Number.isFinite(node) ? null : "invalid_state_number";
    if (typeof node === "string") return node.length <= 4096 ? null : "state_string_too_large";
    if (Array.isArray(node)) {
      if (node.length > 1000) return "state_array_too_large";
      for (const item of node) {
        const error = walk(item, depth + 1);
        if (error) return error;
      }
      return null;
    }
    if (typeof node === "object") {
      const entries = Object.entries(node as Record<string, unknown>);
      if (entries.length > 250) return "state_object_too_large";
      for (const [key, item] of entries) {
        if (forbiddenKeys.has(key)) return "invalid_state_key";
        if (key.length > 128) return "state_key_too_large";
        const error = walk(item, depth + 1);
        if (error) return error;
      }
      return null;
    }
    return "invalid_state_value";
  };
  return walk(value, 0);
}


type JsonRecord = Record<string, unknown>;
function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function numberOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
function initialGameState(gameKey: string): JsonRecord | null {
  if (gameKey === "neon-drift") return { gameKey, tick: 0, players: {}, obstacles: [], status: "running" };
  if (gameKey === "orbit-breaker") {
    const bricks = [];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 10; col++) bricks.push({ id: row * 10 + col, x: 45 + col * 72, y: 55 + row * 28, alive: true });
    }
    return { gameKey, tick: 0, paddleX: 345, ball: { x: 400, y: 390, vx: 3.3, vy: -4 }, bricks, score: 0, lives: 3, status: "running" };
  }
  return null;
}
function advanceAuthoritativeState(gameKey: string, previous: unknown, userId: string, direction: number): JsonRecord | null {
  const base = isRecord(previous) ? previous : initialGameState(gameKey);
  if (!base || base.gameKey !== gameKey || base.status !== "running") return null;
  const tick = numberOr(base.tick, 0) + 1;
  if (gameKey === "neon-drift") {
    const players = isRecord(base.players) ? { ...base.players } : {};
    const oldPlayer = isRecord(players[userId]) ? players[userId] as JsonRecord : {};
    if (oldPlayer.alive === false) return null;
    const x = clamp(numberOr(oldPlayer.x, 400) + direction * 8, 28, 772);
    const score = numberOr(oldPlayer.score, 0) + 1;
    const obstacles: JsonRecord[] = Array.isArray(base.obstacles)
      ? base.obstacles.filter(isRecord).map(item => ({ ...item, y: numberOr(item.y, 0) + numberOr(item.speed, 3) }))
      : [];
    if (tick % 24 === 0) {
      const seed = (tick * 9301 + 49297) % 233280;
      const obstacleWidth = 34 + (seed % 36);
      obstacles.push({ x: 20 + ((seed * 17) % Math.max(1, 760 - obstacleWidth)), y: -30, width: obstacleWidth, height: 26, speed: 3 + Math.min(5, score / 120) });
    }
    const hit = obstacles.some(item => {
      const ox = numberOr(item.x, 0), oy = numberOr(item.y, -100);
      const ow = numberOr(item.width, 30), oh = numberOr(item.height, 24);
      return x + 22 > ox && x - 22 < ox + ow && 376 + 22 > oy && 376 - 22 < oy + oh;
    });
    players[userId] = { x, score, alive: !hit };
    const hasActivePlayer = Object.values(players).some(player => isRecord(player) && player.alive !== false);
    const next = { gameKey, tick, players, obstacles: obstacles.filter(item => numberOr(item.y, 0) < 500), status: hasActivePlayer ? "running" : "finished" };
    return next;
  }
  if (gameKey === "orbit-breaker") {
    const oldBall = isRecord(base.ball) ? base.ball : { x: 400, y: 390, vx: 3.3, vy: -4 };
    let x = numberOr(oldBall.x, 400), y = numberOr(oldBall.y, 390);
    let vx = numberOr(oldBall.vx, 3.3), vy = numberOr(oldBall.vy, -4);
    const paddleX = clamp(numberOr(base.paddleX, 345) + direction * 14, 0, 690);
    const bricks = Array.isArray(base.bricks) ? base.bricks.filter(isRecord).map(item => ({ ...item })) : [];
    let score = numberOr(base.score, 0), lives = numberOr(base.lives, 3);
    x += vx; y += vy;
    if (x < 9 || x > 791) vx *= -1;
    if (y < 9) vy *= -1;
    if (y + 8 >= 412 && x >= paddleX && x <= paddleX + 110 && vy > 0) {
      vy = -Math.abs(vy);
      vx = ((x - (paddleX + 55)) / 55) * 5;
    }
    const hitIndex = bricks.findIndex(brick => brick.alive !== false &&
      x > numberOr(brick.x, -100) && x < numberOr(brick.x, -100) + 62 &&
      y > numberOr(brick.y, -100) && y < numberOr(brick.y, -100) + 16);
    if (hitIndex >= 0) {
      bricks[hitIndex] = { ...bricks[hitIndex], alive: false };
      vy *= -1;
      score += 10;
    }
    if (y > 462) {
      lives -= 1;
      x = 400; y = 390; vx = 3.3; vy = -4;
    }
    const status = lives <= 0 ? "lost" : bricks.every(brick => brick.alive === false) ? "won" : "running";
    return { gameKey, tick, paddleX, ball: { x, y, vx, vy }, bricks, score, lives, status };
  }
  return null;
}

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "GET" && request.method !== "POST") return response({ error: "method_not_allowed" }, 405);

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return response({ error: "authentication_required" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return response({ error: "server_not_configured" }, 503);
  const requestOrigin = request.headers.get("Origin");
  if (requestOrigin && requestOrigin !== allowedOrigin) return response({ error: "origin_not_allowed" }, 403);

  const token = authorization.slice("Bearer ".length);
  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return response({ error: "invalid_session" }, 401);

  const service = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  let sessionId = "";
  let input: { direction?: number } | null = null;
  let afterSequence = 0;
  if (request.method === "GET") {
    const url = new URL(request.url);
    sessionId = url.searchParams.get("sessionId") ?? "";
    const rawAfterSequence = url.searchParams.get("afterSequence") ?? "0";
    afterSequence = Number(rawAfterSequence);
    if (!Number.isSafeInteger(afterSequence) || afterSequence < 0) return response({ error: "invalid_after_sequence" }, 400);
  } else {
    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (contentLength > 20000) return response({ error: "payload_too_large" }, 413);
    let body: { sessionId?: string; input?: { direction?: number } };
    try {
      const rawBody = await request.text();
      if (rawBody.length > 20000) return response({ error: "payload_too_large" }, 413);
      const parsed: unknown = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return response({ error: "invalid_body" }, 400);
      }
      body = parsed as { sessionId?: string; input?: { direction?: number } };
    } catch { return response({ error: "invalid_json" }, 400); }
    sessionId = body.sessionId ?? "";
    input = body.input ?? null;
  }

  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) return response({ error: "invalid_session_id" }, 400);

  const { data: session, error: sessionError } = await service
    .from("gamewave_sessions")
    .select("id,room_id,status,host_user_id,game_key")
    .eq("id", sessionId)
    .maybeSingle();
  if (sessionError || !session) return response({ error: "session_not_found" }, 404);

  const { data: membership, error: memberError } = await service
    .from("gamewave_room_members")
    .select("role")
    .eq("room_id", session.room_id)
    .eq("user_id", authData.user.id)
    .maybeSingle();
  if (memberError || !membership) return response({ error: "room_membership_required" }, 403);

  if (request.method === "GET") {
    const { data: snapshot, error } = await service
      .from("gamewave_state_snapshots")
      .select("sequence,state,created_at")
      .eq("session_id", sessionId)
      .order("sequence", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return response({ error: "snapshot_read_failed" }, 500);
    if (snapshot && snapshot.sequence <= afterSequence) {
      return response({ sessionId, status: session.status, snapshot: null, unchanged: true });
    }
    return response({ sessionId, status: session.status, snapshot: snapshot ?? null, unchanged: false });
  }

  if (!input || typeof input.direction !== "number" || !Number.isInteger(input.direction) || ![-1, 0, 1].includes(input.direction)) {
    return response({ error: "invalid_input" }, 400);
  }
  if (membership.role === "spectator") return response({ error: "player_role_required" }, 403);
  if (session.status !== "running") return response({ error: "session_not_running" }, 409);

  // The server owns simulation state. Clients can submit only a direction input.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: latest, error: latestError } = await service
      .from("gamewave_state_snapshots")
      .select("sequence,state")
      .eq("session_id", sessionId)
      .order("sequence", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (latestError) return response({ error: "snapshot_read_failed" }, 500);

    const expectedSequence = latest?.sequence ?? 0;
    const nextState = advanceAuthoritativeState(session.game_key, latest?.state ?? null, authData.user.id, input.direction);
    if (!nextState) return response({ error: "game_state_not_running_or_player_eliminated" }, 409);
    const shapeError = validateStateShape(nextState);
    if (shapeError) return response({ error: shapeError }, 400);
    const serialized = JSON.stringify(nextState);
    if (serialized.length > 16000) return response({ error: "state_too_large" }, 413);

    const { data: writtenSequence, error: writeError } = await service.rpc("gamewave_commit_simulation_snapshot", {
      p_session_id: sessionId,
      p_actor_user_id: authData.user.id,
      p_expected_sequence: expectedSequence,
      p_state: nextState
    });
    if (!writeError) return response({ ok: true, sessionId, sequence: writtenSequence, state: nextState }, 201);
    const message = writeError.message ?? "";
    if (message.includes("stale_sequence") || message.includes("40001")) continue;
    if (message.includes("session_not_running")) return response({ error: "session_not_running" }, 409);
    if (message.includes("player_membership_required")) return response({ error: "player_role_required" }, 403);
    if (message.includes("input_rate_limited")) return response({ error: "input_rate_limited" }, 429);
    if (message.includes("session_not_found")) return response({ error: "session_not_found" }, 404);
    return response({ error: "simulation_commit_failed" }, 500);
  }
  return response({ error: "concurrent_input_conflict_retry" }, 409);
});
