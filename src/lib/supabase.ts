import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type TikoraAuthBridge = {
  supabaseUrl: string;
  publishableKey: string;
  accessToken: string | null;
  userId: string | null;
};

let tikoraAuth: TikoraAuthBridge | null = null;
let clientUrl = "";
let clientKey = "";
export let gameWaveSupabase: SupabaseClient | null = null;
const listeners = new Set<() => void>();

/**
 * GameWave receives a short-lived TIKORA access token from its verified parent
 * iframe. The token is held in memory only; no refresh token or second auth
 * session is stored in GameWave.
 */
export function setTikoraAuthBridge(next: TikoraAuthBridge): void {
  tikoraAuth = {
    supabaseUrl: next.supabaseUrl.trim(),
    publishableKey: next.publishableKey.trim(),
    accessToken: next.accessToken,
    userId: next.userId,
  };

  if (tikoraAuth.supabaseUrl && tikoraAuth.publishableKey &&
      (clientUrl !== tikoraAuth.supabaseUrl || clientKey !== tikoraAuth.publishableKey)) {
    clientUrl = tikoraAuth.supabaseUrl;
    clientKey = tikoraAuth.publishableKey;
    gameWaveSupabase = createClient(clientUrl, clientKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      accessToken: async () => tikoraAuth?.accessToken ?? null,
    });
  }

  for (const listener of listeners) listener();
}

export function getTikoraAuthBridge(): TikoraAuthBridge | null {
  return tikoraAuth;
}

export function subscribeTikoraAuthBridge(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getGameWaveSupabase(): SupabaseClient | null {
  return gameWaveSupabase;
}

export function isGameWaveBackendConfigured(): boolean {
  return gameWaveSupabase !== null;
}
