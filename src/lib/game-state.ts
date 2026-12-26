import { getTikoraAuthBridge } from "./supabase";

export interface GameWaveStateSnapshot<T = Record<string, unknown>> {
  sequence: number;
  state: T;
  created_at: string;
}

async function authorizedRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const bridge = getTikoraAuthBridge();
  if (!bridge?.supabaseUrl || !bridge.publishableKey || !bridge.accessToken) {
    throw new Error("Open GameWave from TIKORA and sign in to sync session state.");
  }
  const response = await fetch(`${bridge.supabaseUrl}/functions/v1/gamewave-state${path}`, {
    ...init,
    headers: {
      apikey: bridge.publishableKey,
      Authorization: `Bearer ${bridge.accessToken}`,
      "Content-Type": "application/json",
      ...init.headers
    },
    cache: "no-store"
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "GameWave state request failed.");
  return result as T;
}

export async function submitGameInput(
  sessionId: string,
  direction: -1 | 0 | 1
): Promise<{ ok: true; sequence: number; state: Record<string, unknown> }> {
  return authorizedRequest("", {
    method: "POST",
    body: JSON.stringify({ sessionId, input: { direction } })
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
