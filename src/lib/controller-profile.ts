export interface ControllerProfile {
  leftKey: string;
  rightKey: string;
  axisIndex: number;
  axisDeadzone: number;
  invertHorizontal: boolean;
  vibrationEnabled: boolean;
}

export const DEFAULT_CONTROLLER_PROFILE: ControllerProfile = {
  leftKey: "ArrowLeft",
  rightKey: "ArrowRight",
  axisIndex: 0,
  axisDeadzone: 0.2,
  invertHorizontal: false,
  vibrationEnabled: true
};

const STORAGE_KEY = "gamewave.controller-profile.v1";

export function normalizeControllerProfile(value: unknown): ControllerProfile {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ...DEFAULT_CONTROLLER_PROFILE };
  const parsed = value as Partial<ControllerProfile>;
  const validKey = (key: unknown): key is string =>
    typeof key === "string" && key.length > 0 && key.length <= 32 && !/[\u0000-\u001f]/.test(key);
  const leftKey = validKey(parsed.leftKey) ? parsed.leftKey : DEFAULT_CONTROLLER_PROFILE.leftKey;
  let rightKey = validKey(parsed.rightKey) ? parsed.rightKey : DEFAULT_CONTROLLER_PROFILE.rightKey;
  if (leftKey.toLowerCase() === rightKey.toLowerCase()) {
    rightKey = leftKey.toLowerCase() === DEFAULT_CONTROLLER_PROFILE.rightKey.toLowerCase()
      ? DEFAULT_CONTROLLER_PROFILE.leftKey
      : DEFAULT_CONTROLLER_PROFILE.rightKey;
  }
  const axisIndex = Number.isInteger(parsed.axisIndex) && (parsed.axisIndex ?? -1) >= 0 && (parsed.axisIndex ?? 99) <= 7
    ? parsed.axisIndex!
    : DEFAULT_CONTROLLER_PROFILE.axisIndex;
  const axisDeadzone = typeof parsed.axisDeadzone === "number" && Number.isFinite(parsed.axisDeadzone)
    ? Math.min(0.8, Math.max(0.05, parsed.axisDeadzone))
    : DEFAULT_CONTROLLER_PROFILE.axisDeadzone;
  return {
    leftKey,
    rightKey,
    axisIndex,
    axisDeadzone,
    invertHorizontal: typeof parsed.invertHorizontal === "boolean" ? parsed.invertHorizontal : DEFAULT_CONTROLLER_PROFILE.invertHorizontal,
    vibrationEnabled: typeof parsed.vibrationEnabled === "boolean" ? parsed.vibrationEnabled : DEFAULT_CONTROLLER_PROFILE.vibrationEnabled
  };
}

export function loadControllerProfile(): ControllerProfile {
  if (typeof window === "undefined") return { ...DEFAULT_CONTROLLER_PROFILE };
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return { ...DEFAULT_CONTROLLER_PROFILE };
    return normalizeControllerProfile(JSON.parse(stored));
  } catch {
    return { ...DEFAULT_CONTROLLER_PROFILE };
  }
}

export function saveControllerProfile(profile: ControllerProfile): void {
  if (typeof window !== "undefined") {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeControllerProfile(profile))); } catch { /* local storage may be unavailable */ }
  }
}
