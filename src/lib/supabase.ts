import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type TikoraAuthBridge = {
  supabaseUrl: string;
  publishableKey: string;
  accessToken: string | null;
  userId: string | null;
};

let tikoraAuth: TikoraAuthBridge | null = null;
let bridgedClient: SupabaseClient | null = null;
let bridgedClientUrl = "";
let bridgedClientKey = "";
let standaloneClient: SupabaseClient | null = null;
let standaloneClientUrl = "";
let standaloneClientKey = "";
export let gameWaveSupabase: SupabaseClient | null = null;
const listeners = new Set<() => void>();

/**
 * Embedded mode receives the already-authenticated TIKORA session from its
 * verified parent. It creates no second persistent auth session.
 */
export function setTikoraAuthBridge(next: TikoraAuthBridge): void {
  tikoraAuth = {
    supabaseUrl: next.supabaseUrl.trim(),
    publishableKey: next.publishableKey.trim(),
    accessToken: next.accessToken,
    userId: next.userId,
  };

  if (tikoraAuth.supabaseUrl && tikoraAuth.publishableKey &&
      (!bridgedClient || bridgedClientUrl !== tikoraAuth.supabaseUrl || bridgedClientKey !== tikoraAuth.publishableKey)) {
    bridgedClientUrl = tikoraAuth.supabaseUrl;
    bridgedClientKey = tikoraAuth.publishableKey;
    bridgedClient = createClient(bridgedClientUrl, bridgedClientKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      accessToken: async () => tikoraAuth?.accessToken ?? null,
    });
  }

  gameWaveSupabase = bridgedClient;
  for (const listener of listeners) listener();
}

/**
 * Standalone GameWave authenticates directly against the same TIKORA Supabase
 * project using the same public project URL/key as the TIKORA frontend.
 * This is a separate browser client, not a separate Supabase project or Auth
 * tenant. No GameWave-specific Supabase environment variables are accepted.
 */
export function getStandaloneTikoraSupabase(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? "";
  const publishableKey = (
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    import.meta.env.VITE_SUPABASE_ANON_KEY ??
    ""
  ).trim();

  if (!supabaseUrl || !publishableKey) return null;

  if (!standaloneClient || standaloneClientUrl !== supabaseUrl || standaloneClientKey !== publishableKey) {
    standaloneClientUrl = supabaseUrl;
    standaloneClientKey = publishableKey;
    standaloneClient = createClient(standaloneClientUrl, standaloneClientKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  gameWaveSupabase = standaloneClient;
  return standaloneClient;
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
