import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_GAMEWAVE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_GAMEWAVE_SUPABASE_ANON_KEY?.trim();

export const gameWaveSupabase = url && anonKey
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

export const isGameWaveBackendConfigured = Boolean(gameWaveSupabase);