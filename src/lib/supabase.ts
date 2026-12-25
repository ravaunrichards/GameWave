import { createClient } from "@supabase/supabase-js";

export const gameWaveSupabaseUrl = import.meta.env.VITE_GAMEWAVE_SUPABASE_URL?.trim();
export const gameWaveAnonKey = import.meta.env.VITE_GAMEWAVE_SUPABASE_ANON_KEY?.trim();

export const gameWaveSupabase = gameWaveSupabaseUrl && gameWaveAnonKey
  ? createClient(gameWaveSupabaseUrl, gameWaveAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

export const isGameWaveBackendConfigured = Boolean(gameWaveSupabase);