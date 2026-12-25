import { useEffect, useState } from "react";

export type TikoraGameWaveProfile = {
  userId: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  coverUrl: string | null;
};

type SyncMessage = {
  type: "TIKORA_PROFILE_SYNC_V1";
  version: 1;
  profile: TikoraGameWaveProfile | null;
};

const PROFILE_CACHE_KEY = "gamewave.tikora-profile.v1";
const PROFILE_CACHE_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
const TRUSTED_TIKORA_ORIGINS = new Set([
  "https://tikora-main.onrender.com",
  "https://tikora-frontend-v2-tgs5.onrender.com",
  "https://tikora-web-v2-preview.onrender.com",
]);

function safeText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function safeHttpsUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

function parseSyncMessage(value: unknown): SyncMessage | null {
  if (!value || typeof value !== "object") return null;
  const message = value as Record<string, unknown>;
  if (message.type !== "TIKORA_PROFILE_SYNC_V1" || message.version !== 1) return null;
  if (message.profile === null) return { type: "TIKORA_PROFILE_SYNC_V1", version: 1, profile: null };
  if (!message.profile || typeof message.profile !== "object") return null;
  const candidate = message.profile as Record<string, unknown>;
  const userId = safeText(candidate.userId, 128);
  if (!userId) return null;
  return {
    type: "TIKORA_PROFILE_SYNC_V1",
    version: 1,
    profile: {
      userId,
      displayName: safeText(candidate.displayName, 80) || "Tikora player",
      username: safeText(candidate.username, 40).replace(/^@/, ""),
      avatarUrl: safeHttpsUrl(candidate.avatarUrl),
      coverUrl: safeHttpsUrl(candidate.coverUrl),
    },
  };
}

function readCachedProfile(): TikoraGameWaveProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    const cache = JSON.parse(raw) as { profile?: unknown; syncedAt?: number };
    if (typeof cache.syncedAt !== "number" || Date.now() - cache.syncedAt > PROFILE_CACHE_MAX_AGE_MS) {
      localStorage.removeItem(PROFILE_CACHE_KEY);
      return null;
    }
    return parseSyncMessage({ type: "TIKORA_PROFILE_SYNC_V1", version: 1, profile: cache.profile })?.profile ?? null;
  } catch {
    return null;
  }
}

function cacheProfile(profile: TikoraGameWaveProfile | null): void {
  try {
    if (!profile) {
      localStorage.removeItem(PROFILE_CACHE_KEY);
      return;
    }
    localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify({ profile, syncedAt: Date.now() }));
  } catch {
    // Storage can be unavailable or full; the live profile still works in the iframe.
  }
}

/** Receives public profile display data from the authenticated TIKORA parent.
 *  No access token, refresh token, or privileged credential crosses the iframe boundary.
 *  The public display snapshot is cached locally so the standalone page can reuse
 *  it on this browser; it is not an authentication credential or cross-device sync.
 */
export function useTikoraProfileBridge(enabled: boolean): TikoraGameWaveProfile | null {
  const [profile, setProfile] = useState<TikoraGameWaveProfile | null>(null);

  useEffect(() => {
    if (!enabled || window.parent === window) {
      setProfile(enabled ? null : readCachedProfile());
      return;
    }
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent || !TRUSTED_TIKORA_ORIGINS.has(event.origin)) return;
      const message = parseSyncMessage(event.data);
      if (!message) return;
      setProfile(message.profile);
      cacheProfile(message.profile);
      window.parent.postMessage({
        type: "GAMEWAVE_PROFILE_SYNC_ACK_V1",
        version: 1,
        userId: message.profile?.userId ?? null,
      }, event.origin);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [enabled]);

  return profile;
}
