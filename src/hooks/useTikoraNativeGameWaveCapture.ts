import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Action = "start" | "stop";
type Pending = { resolve: (value: { active: boolean }) => void; reject: (error: Error) => void; timeout: number };
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const REQUEST_TYPE = "GAMEWAVE_NATIVE_CAPTURE_REQUEST_V1";
const RESULT_TYPE = "TIKORA_GAMEWAVE_NATIVE_CAPTURE_RESULT_V1";
const STOPPED_TYPE = "TIKORA_GAMEWAVE_NATIVE_CAPTURE_STOPPED_V1";

export function resolveTikoraParentOrigin(referrer: string, isEmbedded: boolean): string | null {
  if (!isEmbedded || !referrer) return null;
  try {
    const url = new URL(referrer);
    const isLocalHttp = url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1");
    if (url.protocol !== "https:" && !isLocalHttp) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function createNativeCaptureRequest(action: Action, roomId: string, requestId: string) {
  if (!UUID_PATTERN.test(roomId) || !UUID_PATTERN.test(requestId)) {
    throw new Error("A valid GameWave room and request ID are required.");
  }
  return { type: REQUEST_TYPE, version: 1, requestId, action, roomId };
}

export function useTikoraNativeGameWaveCapture(isEmbedded: boolean) {
  const parentOrigin = useMemo(
    () => typeof document === "undefined" ? null : resolveTikoraParentOrigin(document.referrer, isEmbedded),
    [isEmbedded],
  );
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(new Map<string, Pending>());

  useEffect(() => {
    if (!parentOrigin || typeof window === "undefined" || window.parent === window) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== parentOrigin || event.source !== window.parent) return;
      const message = event.data as Record<string, unknown> | null;
      if (!message || typeof message !== "object" || message.version !== 1) return;
      if (message.type === STOPPED_TYPE) {
        setActive(false);
        setBusy(false);
        setError(typeof message.reason === "string" ? message.reason : "Android stopped gameplay capture.");
        return;
      }
      if (message.type !== RESULT_TYPE || typeof message.requestId !== "string") return;
      const item = pending.current.get(message.requestId);
      if (!item) return;
      window.clearTimeout(item.timeout);
      pending.current.delete(message.requestId);
      setBusy(pending.current.size > 0);
      if (message.ok === true) {
        const nextActive = message.active === true;
        setActive(nextActive);
        setError("");
        item.resolve({ active: nextActive });
      } else {
        const reason = typeof message.error === "string" ? message.error : "TIKORA could not start native gameplay capture.";
        setError(reason);
        item.reject(new Error(reason));
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      for (const item of pending.current.values()) {
        window.clearTimeout(item.timeout);
        item.reject(new Error("The GameWave host connection was closed."));
      }
      pending.current.clear();
    };
  }, [parentOrigin]);

  const request = useCallback((action: Action, roomId: string) => {
    if (!parentOrigin || typeof window === "undefined" || window.parent === window) {
      const failure = new Error("Native screen capture is available through GameWave embedded in the TIKORA Android app.");
      setError(failure.message);
      return Promise.reject(failure);
    }
    const requestId = crypto.randomUUID();
    const payload = createNativeCaptureRequest(action, roomId, requestId);
    setBusy(true);
    setError("");
    return new Promise<{ active: boolean }>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        pending.current.delete(requestId);
        setBusy(pending.current.size > 0);
        const failure = new Error("TIKORA did not respond to the native capture request. Check the app connection and try again.");
        setError(failure.message);
        reject(failure);
      }, 35_000);
      pending.current.set(requestId, { resolve, reject, timeout });
      window.parent.postMessage(payload, parentOrigin);
    });
  }, [parentOrigin]);

  const start = useCallback((roomId: string) => request("start", roomId), [request]);
  const stop = useCallback((roomId: string) => request("stop", roomId), [request]);

  return { available: Boolean(parentOrigin), active, busy, error, start, stop };
}
