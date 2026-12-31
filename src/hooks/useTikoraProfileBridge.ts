import { useEffect, useState } from "react";
import { setTikoraAuthBridge } from "../lib/supabase";

export type TikoraGameWaveProfile = {
  userId: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  profileRevision: string;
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

function safeImageUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 420_000) return null;
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) return value;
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
      avatarUrl: safeImageUrl(candidate.avatarUrl),
      coverUrl: safeImageUrl(candidate.coverUrl),
      profileRevision: safeText(message.profileRevision, 512) || [userId, safeText(candidate.displayName, 80), safeText(candidate.username, 40), safeImageUrl(candidate.avatarUrl) || '', safeImageUrl(candidate.coverUrl) || ''].join('|'),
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

let profileCacheRevision = 0;

async function cacheImage(url: string | null): Promise<string | null> {
  if (!url || url.startsWith("data:image/")) return url;
  try {
    const response = await fetch(url, { mode: "cors", credentials: "omit" });
    if (!response.ok || !response.headers.get("content-type")?.toLowerCase().startsWith("image/")) return url;
    const blob = await response.blob();
    if (blob.size > 300_000) return url;
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : url);
      reader.onerror = () => resolve(url);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

async function cacheProfile(profile: TikoraGameWaveProfile | null): Promise<void> {
  const revision = ++profileCacheRevision;
  if (!profile) {
    try { localStorage.removeItem(PROFILE_CACHE_KEY); } catch { /* Storage may be unavailable. */ }
    return;
  }
  const [avatarUrl, coverUrl] = await Promise.all([
    cacheImage(profile.avatarUrl),
    cacheImage(profile.coverUrl),
  ]);
  if (revision !== profileCacheRevision) return;
  try {
    localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify({
      profile: { ...profile, avatarUrl, coverUrl },
      syncedAt: Date.now(),
    }));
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
      const raw = event.data as Record<string, unknown> | null;
      if (!raw || raw.type !== "TIKORA_PROFILE_SYNC_V1" || raw.version !== 1) return;
      const auth = raw.auth && typeof raw.auth === "object" ? raw.auth as Record<string, unknown> : null;
      if (auth) {
        const supabaseUrl = safeText(auth.supabaseUrl, 300);
        const publishableKey = safeText(auth.publishableKey, 300);
        const accessToken = safeText(auth.accessToken, 5000) || null;
        const candidate = raw.profile && typeof raw.profile === "object" ? raw.profile as Record<string, unknown> : null;
        const userId = candidate ? safeText(candidate.userId, 128) || null : null;
        if (supabaseUrl.startsWith("https://") && publishableKey) {
          setTikoraAuthBridge({ supabaseUrl, publishableKey, accessToken, userId });
        }
      }
      const message = parseSyncMessage(raw);
      if (!message) return;
      setProfile(message.profile);
      void cacheProfile(message.profile);
      window.parent.postMessage({
        type: "GAMEWAVE_PROFILE_SYNC_ACK_V1",
        version: 1,
        userId: message.profile?.userId ?? null,
        profileRevision: message.profile?.profileRevision ?? null,
      }, event.origin);
    };
    window.addEventListener("message", onMessage);

    // Tell the authenticated TIKORA host that this document is ready to receive
    // its profile/session snapshot. This handshake also repairs iframe reloads:
    // the parent can resend the latest access token even when its onLoad state
    // was already true before the child document navigated or refreshed.
    try {
      const parentOrigin = new URL(document.referrer).origin;
      if (TRUSTED_TIKORA_ORIGINS.has(parentOrigin)) {
        window.parent.postMessage({
          type: "GAMEWAVE_READY_V1",
          version: 1,
        }, parentOrigin);
      }
    } catch {
      // A standalone page has no trusted parent origin and needs no bridge.
    }

    return () => window.removeEventListener("message", onMessage);
  }, [enabled]);

  return profile;
}
