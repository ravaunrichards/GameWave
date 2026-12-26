import { useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import {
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
    setConfigured(Boolean(bridge?.supabaseUrl && bridge.publishableKey));
    if (!enabled || !bridge?.accessToken || !bridge.userId || !bridge.supabaseUrl || !bridge.publishableKey) {
      setSession(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    void fetch(bridge.supabaseUrl + "/auth/v1/user", {
      headers: {
        apikey: bridge.publishableKey,
        Authorization: "Bearer " + bridge.accessToken,
      },
      cache: "no-store",
    }).then(async response => {
      if (!response.ok) throw new Error("TIKORA session could not be verified.");
      return await response.json() as User;
    }).then(user => {
      if (!active) return;
      if (user.id === bridge.userId) {
        const now = Math.floor(Date.now() / 1000);
        setSession({
          access_token: bridge.accessToken!,
          token_type: "bearer",
          expires_in: 3600,
          expires_at: now + 3600,
          refresh_token: "",
          user,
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
