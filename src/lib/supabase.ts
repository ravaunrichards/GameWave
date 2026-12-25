import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type GameWaveMode = "standalone" | "tikora";

const requestedMode = import.meta.env.VITE_GAMEWAVE_MODE?.trim().toLowerCase();
export const gameWaveMode: GameWaveMode = requestedMode === "tikora" ? "tikora" : "standalone";

// Standalone development uses the GameWave Supabase project.
// Integrated TIKORA builds intentionally resolve the existing TIKORA project settings.
export const gameWaveSupabaseUrl = gameWaveMode === "tikora"
  ? import.meta.env.VITE_SUPABASE_URL?.trim()
  : import.meta.env.VITE_GAMEWAVE_SUPABASE_URL?.trim();

export const gameWaveAnonKey = gameWaveMode === "tikora"
  ? (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY)?.trim()
  : import.meta.env.VITE_GAMEWAVE_SUPABASE_ANON_KEY?.trim();

export let gameWaveSupabase: SupabaseClient | null = gameWaveSupabaseUrl && gameWaveAnonKey
  ? createClient(gameWaveSupabaseUrl, gameWaveAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

// TIKORA should call this before rendering the GameWave module and pass its existing
// singleton Supabase client. This prevents a second auth client/session in integrated mode.
export function bindTikoraSupabaseClient(client: SupabaseClient): void {
  if (gameWaveMode !== "tikora") {
    throw new Error("The TIKORA Supabase client can only be bound when VITE_GAMEWAVE_MODE=tikora.");
  }
  gameWaveSupabase = client;
}

export function getGameWaveSupabase(): SupabaseClient | null {
  return gameWaveSupabase;
}

export function isGameWaveBackendConfigured(): boolean {
  return Boolean(gameWaveSupabase);
}
