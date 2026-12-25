import { gameWaveAnonKey, gameWaveSupabase, gameWaveSupabaseUrl } from "./supabase";

export interface GameWaveStateSnapshot<T = Record<string, unknown>> {
  sequence: number;
  state: T;
  created_at: string;
}

async function authorizedRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!gameWaveSupabase || !gameWaveSupabaseUrl || !gameWaveAnonKey) {
    throw new Error("GameWave backend is not configured.");
  }
  const { data, error } = await gameWaveSupabase.auth.getSession();
  if (error || !data.session) throw new Error("Sign in to GameWave before syncing session state.");
  const response = await fetch(`${gameWaveSupabaseUrl}/functions/v1/gamewave-state${path}`, {
    ...init,
    headers: {
      apikey: gameWaveAnonKey,
      Authorization: `Bearer ${data.session.access_token}`,
      "Content-Type": "application/json",
      ...init.headers
    },
    cache: "no-store"
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "GameWave state request failed.");
  return result as T;
}

export async function publishGameState<T extends Record<string, unknown>>(
  sessionId: string,
  sequence: number,
  state: T
): Promise<void> {
  if (JSON.stringify(state).length > 16000) throw new Error("Game state exceeds the 16 KB limit.");
  await authorizedRequest<{ ok: true }>("", {
    method: "POST",
    body: JSON.stringify({ sessionId, sequence, state })
  });
}

export async function readLatestGameState<T = Record<string, unknown>>(
  sessionId: string,
  afterSequence = 0,
  signal?: AbortSignal
): Promise<{ status: string; snapshot: GameWaveStateSnapshot<T> | null; unchanged?: boolean }> {
  const query = new URLSearchParams({ sessionId, afterSequence: String(afterSequence) });
  return authorizedRequest(`?${query.toString()}`, { signal });
}
