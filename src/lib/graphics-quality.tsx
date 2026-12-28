import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type GraphicsQualityMode = "auto" | "low" | "balanced" | "high";
export type GraphicsPreset = Exclude<GraphicsQualityMode, "auto">;

export interface GraphicsQualityProfile {
  mode: GraphicsQualityMode;
  preset: GraphicsPreset;
  label: string;
  renderScale: number;
  maxDpr: number;
  targetFps: number;
  detailStep: number;
  glowScale: number;
  powerPreference: WebGLPowerPreference;
  reason: string;
}

interface GraphicsQualityContextValue {
  mode: GraphicsQualityMode;
  profile: GraphicsQualityProfile;
  fps: number | null;
  setMode: (mode: GraphicsQualityMode) => void;
  reset: () => void;
}

const STORAGE_KEY = "gamewave.graphics-quality-mode.v1";
const GraphicsQualityContext = createContext<GraphicsQualityContextValue | null>(null);

const PRESETS: Record<GraphicsPreset, Omit<GraphicsQualityProfile, "mode" | "preset" | "reason">> = {
  low: {
    label: "Low",
    renderScale: 0.68,
    maxDpr: 1,
    targetFps: 30,
    detailStep: 4,
    glowScale: 0,
    powerPreference: "low-power"
  },
  balanced: {
    label: "Balanced",
    renderScale: 0.84,
    maxDpr: 1.2,
    targetFps: 45,
    detailStep: 2,
    glowScale: 0.45,
    powerPreference: "default"
  },
  high: {
    label: "High",
    renderScale: 1,
    maxDpr: 1.5,
    targetFps: 60,
    detailStep: 1,
    glowScale: 1,
    powerPreference: "high-performance"
  }
};

const ORDER: GraphicsPreset[] = ["low", "balanced", "high"];

export function getRecommendedGraphicsPreset(): GraphicsPreset {
  const extendedNavigator = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const cores = navigator.hardwareConcurrency || 4;
  const memory = extendedNavigator.deviceMemory;
  const smallScreen = Math.min(window.innerWidth, window.innerHeight) < 540;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  if (extendedNavigator.connection?.saveData || reducedMotion || cores <= 4 || (memory !== undefined && memory <= 4)) {
    return "low";
  }
  if (cores >= 8 && memory !== undefined && memory >= 8 && !smallScreen && Math.max(window.innerWidth, window.innerHeight) >= 1280) {
    return "high";
  }
  return "balanced";
}

function readMode(): GraphicsQualityMode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "low" || saved === "balanced" || saved === "high" || saved === "auto" ? saved : "auto";
  } catch {
    return "auto";
  }
}

function nextPreset(preset: GraphicsPreset, direction: -1 | 1): GraphicsPreset {
  const index = ORDER.indexOf(preset);
  return ORDER[Math.max(0, Math.min(ORDER.length - 1, index + direction))];
}

export function GraphicsQualityProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<GraphicsQualityMode>(readMode);
  const [autoPreset, setAutoPreset] = useState<GraphicsPreset>(getRecommendedGraphicsPreset);
  const [fps, setFps] = useState<number | null>(null);
  const slowWindows = useRef(0);
  const goodWindows = useRef(0);

  const setMode = useCallback((nextMode: GraphicsQualityMode) => {
    setModeState(nextMode);
    slowWindows.current = 0;
    goodWindows.current = 0;
    if (nextMode === "auto") setAutoPreset(getRecommendedGraphicsPreset());
    try {
      window.localStorage.setItem(STORAGE_KEY, nextMode);
    } catch {
      // Private browsing or restricted storage must not block graphics controls.
    }
  }, []);

  const reset = useCallback(() => {
    setMode("auto");
  }, [setMode]);

  useEffect(() => {
    let raf = 0;
    let windowStart = 0;
    let frameCount = 0;
    let active = true;

    const sample = (now: number) => {
      if (!active) return;
      if (!windowStart) windowStart = now;
      frameCount += 1;

      const elapsed = now - windowStart;
      if (elapsed >= 2000) {
        const measured = Math.round((frameCount * 1000) / elapsed);
        setFps(measured);
        frameCount = 0;
        windowStart = now;

        if (mode === "auto" && document.visibilityState === "visible") {
          const threshold = PRESETS[autoPreset].targetFps * 0.76;
          if (measured < threshold) {
            slowWindows.current += 1;
            goodWindows.current = 0;
            if (slowWindows.current >= 2) {
              setAutoPreset(current => nextPreset(current, -1));
              slowWindows.current = 0;
            }
          } else if (measured >= PRESETS[autoPreset].targetFps * 0.92) {
            goodWindows.current += 1;
            slowWindows.current = 0;
            if (goodWindows.current >= 8 && autoPreset !== "high") {
              setAutoPreset(current => nextPreset(current, 1));
              goodWindows.current = 0;
            }
          } else {
            slowWindows.current = 0;
            goodWindows.current = 0;
          }
        }
      }

      raf = window.requestAnimationFrame(sample);
    };

    raf = window.requestAnimationFrame(sample);
    return () => {
      active = false;
      window.cancelAnimationFrame(raf);
    };
  }, [mode, autoPreset]);

  const profile = useMemo<GraphicsQualityProfile>(() => {
    const preset = mode === "auto" ? autoPreset : mode;
    const base = PRESETS[preset];
    const reason = mode === "auto"
      ? fps === null
        ? "Starting with a device-aware profile; tuning after frame samples."
        : "Adjusts gradually from measured frame rate while the game is visible."
      : "Manually selected; automatic changes are paused.";
    return { ...base, mode, preset, reason };
  }, [mode, autoPreset, fps]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("gamewave:graphics-quality-change", { detail: profile }));
  }, [profile]);

  const value = useMemo(() => ({ mode, profile, fps, setMode, reset }), [mode, profile, fps, setMode, reset]);
  return <GraphicsQualityContext.Provider value={value}>{children}</GraphicsQualityContext.Provider>;
}

export function useGraphicsQuality(): GraphicsQualityContextValue {
  const context = useContext(GraphicsQualityContext);
  if (!context) throw new Error("GameWave graphics quality must be used inside GraphicsQualityProvider.");
  return context;
}
