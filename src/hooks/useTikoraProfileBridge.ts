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

/** Receives public profile display data from the authenticated TIKORA parent.
 *  No access token, refresh token, or privileged credential crosses the iframe boundary.
 */
export function useTikoraProfileBridge(enabled: boolean): TikoraGameWaveProfile | null {
  const [profile, setProfile] = useState<TikoraGameWaveProfile | null>(null);

  useEffect(() => {
    if (!enabled || window.parent === window) {
      setProfile(null);
      return;
    }
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent || !TRUSTED_TIKORA_ORIGINS.has(event.origin)) return;
      const message = parseSyncMessage(event.data);
      if (!message) return;
      setProfile(message.profile);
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
