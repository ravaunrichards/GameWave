import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  gameWaveSupabase,
  getTikoraAuthBridge,
  subscribeTikoraAuthBridge,
} from "../lib/supabase";

export function useGameWaveAuth(enabled = true) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => subscribeTikoraAuthBridge(() => setRevision(value => value + 1)), []);

  useEffect(() => {
    const bridge = getTikoraAuthBridge();
    const client = gameWaveSupabase;
    setConfigured(Boolean(client));
    if (!enabled || !client || !bridge?.accessToken || !bridge.userId) {
      setSession(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    void client.auth.getUser(bridge.accessToken).then(({ data, error }) => {
      if (!active) return;
      if (!error && data.user?.id === bridge.userId) {
        const now = Math.floor(Date.now() / 1000);
        setSession({
          access_token: bridge.accessToken!,
          token_type: "bearer",
          expires_in: 3600,
          expires_at: now + 3600,
          refresh_token: "",
          user: data.user,
        } as Session);
      } else {
        setSession(null);
      }
      setLoading(false);
    }).catch(() => {
      if (!active) return;
      setSession(null);
      setLoading(false);
    });

    return () => { active = false; };
  }, [enabled, revision]);

  return { session, loading, configured };
}
