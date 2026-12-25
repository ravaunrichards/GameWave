import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("GAMEWAVE_ALLOWED_ORIGIN") ?? "null",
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
  const allowedOrigin = Deno.env.get("GAMEWAVE_ALLOWED_ORIGIN");
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !allowedOrigin) return response({ error: "server_not_configured" }, 503);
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
  let sequence: number | null = null;
  let state: unknown = null;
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
    let body: { sessionId?: string; sequence?: number; state?: unknown };
    try {
      const rawBody = await request.text();
      if (rawBody.length > 20000) return response({ error: "payload_too_large" }, 413);
      const parsed: unknown = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return response({ error: "invalid_body" }, 400);
      }
      body = parsed as { sessionId?: string; sequence?: number; state?: unknown };
    } catch { return response({ error: "invalid_json" }, 400); }
    sessionId = body.sessionId ?? "";
    sequence = body.sequence ?? null;
    state = body.state;
  }

  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) return response({ error: "invalid_session_id" }, 400);

  const { data: session, error: sessionError } = await service
    .from("gamewave_sessions")
    .select("id,room_id,status,host_user_id")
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

  if (authData.user.id !== session.host_user_id || membership.role !== "host") {
    return response({ error: "host_authority_required" }, 403);
  }
  if (session.status !== "running") return response({ error: "session_not_running" }, 409);
  if (typeof sequence !== "number" || !Number.isSafeInteger(sequence) || sequence < 1) return response({ error: "invalid_sequence" }, 400);
  if (state === null || typeof state !== "object" || Array.isArray(state)) return response({ error: "invalid_state" }, 400);
  const shapeError = validateStateShape(state);
  if (shapeError) return response({ error: shapeError }, 400);

  let serialized: string | undefined;
  try { serialized = JSON.stringify(state); } catch { return response({ error: "invalid_state" }, 400); }
  if (!serialized || serialized.length > 16000) return response({ error: "state_too_large" }, 413);

  const { data: writtenSequence, error: writeError } = await service.rpc("gamewave_write_snapshot", {
    p_session_id: sessionId,
    p_actor_user_id: authData.user.id,
    p_sequence: sequence,
    p_state: state
  });
  if (writeError) {
    const message = writeError.message ?? "";
    if (message.includes("stale_sequence")) return response({ error: "stale_sequence" }, 409);
    if (message.includes("session_not_running")) return response({ error: "session_not_running" }, 409);
    if (message.includes("host_authority_required") || message.includes("room_membership_required")) {
      return response({ error: "host_authority_required" }, 403);
    }
    if (message.includes("session_not_found")) return response({ error: "session_not_found" }, 404);
    return response({ error: "snapshot_write_failed" }, 500);
  }

  return response({ ok: true, sessionId, sequence: writtenSequence }, 201);
});
