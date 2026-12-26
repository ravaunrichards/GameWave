import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * GameWave is a TIKORA feature, not a separately authenticated product.
 * The parent TIKORA application must pass its existing Supabase singleton
 * before mounting GameWave. No GameWave client, project URL, key, or auth
 * session is created here.
 */
export type GameWaveMode = "tikora";
export const gameWaveMode: GameWaveMode = "tikora";

let gameWaveSupabase: SupabaseClient | null = null;

/** Bind GameWave to TIKORA's already-authenticated Supabase singleton. */
export function bindTikoraSupabaseClient(client: SupabaseClient): void {
  gameWaveSupabase = client;
}

export function getGameWaveSupabase(): SupabaseClient | null {
  return gameWaveSupabase;
}

export function isGameWaveBackendConfigured(): boolean {
  return gameWaveSupabase !== null;
}
