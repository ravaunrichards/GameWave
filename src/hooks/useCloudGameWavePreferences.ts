import { useCallback, useEffect, useRef, useState } from "react";
import { getGameWaveSupabase } from "../lib/supabase";
import { loadControllerProfile, normalizeControllerProfile, type ControllerProfile } from "../lib/controller-profile";
import { isLayoutProfile, readActiveLayoutProfile, type LayoutProfile } from "../lib/layout-profile";

export type GameWavePreferenceSnapshot = {
  layout: LayoutProfile;
  controller: ControllerProfile;
};

type SavedPreferencePatch = Partial<GameWavePreferenceSnapshot>;
const DEFAULT_VERSION = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function readSnapshot(value: unknown): GameWavePreferenceSnapshot {
  const record = isRecord(value) ? value : {};
  return {
    layout: isLayoutProfile(record.layout) ? record.layout : readActiveLayoutProfile(),
    controller: normalizeControllerProfile(record.controller ?? loadControllerProfile())
  };
}

/**
 * Stores the signed-in user's GameWave settings inside the existing
 * gamewave_profiles.preferences JSONB field in the canonical TIKORA project.
 * RLS restricts reads and writes to that user's own profile row.
 */
export function useCloudGameWavePreferences(userId: string | null) {
  const [snapshot, setSnapshot] = useState<GameWavePreferenceSnapshot | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState("Waiting for TIKORA sign-in");
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    setLoaded(false);
    setSnapshot(null);
    if (!userId) {
      setStatus("Sign in to sync settings across devices");
      return () => { active = false; };
    }
    const client = getGameWaveSupabase();
    if (!client) {
      setStatus("TIKORA connection unavailable; settings remain local");
      setSnapshot(readSnapshot(null));
      setLoaded(true);
      return () => { active = false; };
    }

    setStatus("Loading saved TIKORA settings…");
    void (async () => {
      try {
        const { data, error } = await client.from("gamewave_profiles")
          .select("preferences")
          .eq("user_id", userId)
          .maybeSingle();
        if (!active) return;
        if (error) {
          setStatus("Cloud settings unavailable; using this device");
          setSnapshot(readSnapshot(null));
        } else {
          const preferences = isRecord(data?.preferences) ? data.preferences : {};
          const gamewave = isRecord(preferences.gamewave) ? preferences.gamewave : {};
          setSnapshot(readSnapshot(gamewave));
          setStatus("Settings loaded from TIKORA");
        }
        setLoaded(true);
      } catch {
        if (!active) return;
        setSnapshot(readSnapshot(null));
        setStatus("Cloud settings unavailable; using this device");
        setLoaded(true);
      }
    })();
    return () => { active = false; };
  }, [userId]);

  const save = useCallback((patch: SavedPreferencePatch) => {
    if (!userId || !Object.keys(patch).length) return Promise.resolve();
    const job = queueRef.current.catch(() => undefined).then(async () => {
      const client = getGameWaveSupabase();
      if (!client) {
        setStatus("TIKORA unavailable; settings remain local");
        return;
      }
      const { data, error: readError } = await client.from("gamewave_profiles")
        .select("preferences")
        .eq("user_id", userId)
        .maybeSingle();
      if (readError) throw readError;
      const existing = isRecord(data?.preferences) ? data.preferences : {};
      const existingGamewave = isRecord(existing.gamewave) ? existing.gamewave : {};
      const nextGamewave = {
        ...existingGamewave,
        ...patch,
        version: DEFAULT_VERSION,
        updatedAt: new Date().toISOString()
      };
      const { error } = await client.from("gamewave_profiles").upsert({
        user_id: userId,
        preferences: { ...existing, gamewave: nextGamewave }
      }, { onConflict: "user_id" });
      if (error) throw error;
      setSnapshot(readSnapshot(nextGamewave));
      setStatus("Saved to your TIKORA account");
    });
    queueRef.current = job.then(() => undefined, () => undefined);
    return job.catch(error => {
      setStatus(error instanceof Error ? "Cloud save failed: " + error.message : "Cloud save failed; local settings are preserved");
    });
  }, [userId]);

  return { snapshot, loaded, status, save };
}
