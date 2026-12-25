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

export function loadControllerProfile(): ControllerProfile {
  if (typeof window === "undefined") return DEFAULT_CONTROLLER_PROFILE;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_CONTROLLER_PROFILE;
    const parsed = JSON.parse(stored) as Partial<ControllerProfile>;
    return {
      ...DEFAULT_CONTROLLER_PROFILE,
      ...parsed,
      axisIndex: Number.isInteger(parsed.axisIndex) && (parsed.axisIndex ?? -1) >= 0 && (parsed.axisIndex ?? 9) <= 7 ? parsed.axisIndex! : 0,
      axisDeadzone: typeof parsed.axisDeadzone === "number" ? Math.min(0.8, Math.max(0.05, parsed.axisDeadzone)) : 0.2
    };
  } catch {
    return DEFAULT_CONTROLLER_PROFILE;
  }
}

export function saveControllerProfile(profile: ControllerProfile): void {
  if (typeof window !== "undefined") {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch { /* local storage may be unavailable */ }
  }
}
