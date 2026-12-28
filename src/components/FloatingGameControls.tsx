import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Camera, CameraOff, ChevronDown, ChevronUp, Gamepad2, Grip, Mic, MicOff, MonitorUp, Radio, RotateCcw, Volume2, VolumeX, X, Users, MessageCircle, Gift } from "lucide-react";

type Position = { left: number; top: number };
const positionKey = "gamewave.floating-control-position.v1";
function defaultPosition(): Position {
  return { left: Math.max(12, window.innerWidth - 324), top: Math.max(12, window.innerHeight - 270) };
}
function readPosition(): Position {
  const fallback = defaultPosition();
  try {
    const parsed = JSON.parse(localStorage.getItem(positionKey) ?? "null") as Partial<Position> | null;
    if (parsed && Number.isFinite(parsed.left) && Number.isFinite(parsed.top)) {
      return {
        left: Math.min(Math.max(8, parsed.left!), Math.max(8, window.innerWidth - 280)),
        top: Math.min(Math.max(8, parsed.top!), Math.max(8, window.innerHeight - 90))
      };
    }
  } catch { /* storage may be blocked */ }
  return fallback;
}

type Props = {
  visible: boolean;
  screen: MediaStream | null;
  av: MediaStream | null;
  broadcastConnected: boolean;
  canGoLive: boolean;
  controllerCount: number;
  nativeCaptureAvailable: boolean;
  nativeCaptureActive: boolean;
  nativeCaptureBusy: boolean;
  nativeCaptureRoomId: string | null;
  nativeCaptureError: string;
  onStartNativeCapture: () => void;
  onStopNativeCapture: () => void;
  showGuestCameras: boolean;
  onToggleGuestCameras: () => void;
  showChat: boolean;
  onToggleChat: () => void;
  showGifts: boolean;
  onToggleGifts: () => void;
  onStartScreen: () => void;
  onStopScreen: () => void;
  onStartMic: () => void;
  onStartCamera: () => void;
  onStopAV: () => void;
  onToggleBroadcast: () => void;
};

export default function FloatingGameControls(props: Props) {
  const { visible, screen, av, broadcastConnected, canGoLive, controllerCount, nativeCaptureAvailable, nativeCaptureActive, nativeCaptureBusy, nativeCaptureRoomId, nativeCaptureError, onStartNativeCapture, onStopNativeCapture, showGuestCameras, onToggleGuestCameras, showChat, onToggleChat, showGifts, onToggleGifts, onStartScreen, onStopScreen, onStartMic, onStartCamera, onStopAV, onToggleBroadcast } = props;
  const [expanded, setExpanded] = useState(true);
  const [autoHide, setAutoHide] = useState(false);
  const [position, setPosition] = useState<Position>(readPosition);
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [gameAudioEnabled, setGameAudioEnabled] = useState(true);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const [activity, setActivity] = useState(0);
  const cameraPreviewRef = useRef<HTMLVideoElement>(null);
  const localCameraTrack = av?.getVideoTracks().find(track => track.readyState === "live") ?? null;
  const hasAV = Boolean(av?.getTracks().some(track => track.readyState === "live"));

  useEffect(() => {
    const video = cameraPreviewRef.current;
    if (!video) return;
    video.srcObject = localCameraTrack ? new MediaStream([localCameraTrack]) : null;
    if (localCameraTrack) void video.play().catch(() => undefined);
    return () => { video.srcObject = null; };
  }, [localCameraTrack]);

  useEffect(() => {
    try { localStorage.setItem(positionKey, JSON.stringify(position)); } catch { /* optional preference */ }
  }, [position]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "g") {
        event.preventDefault();
        setExpanded(value => !value);
        setActivity(Date.now());
      } else if (event.key === "Escape" && expanded) {
        setExpanded(false);
      } else if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "m") {
        event.preventDefault();
        toggleMic();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded, micEnabled, av]);

  useEffect(() => {
    if (!visible || !expanded || !autoHide) return;
    const timer = window.setTimeout(() => setExpanded(false), 8000);
    return () => window.clearTimeout(timer);
  }, [visible, expanded, autoHide, activity, position]);

  useEffect(() => {
    for (const track of av?.getAudioTracks() ?? []) track.enabled = micEnabled;
  }, [micEnabled, av]);

  useEffect(() => {
    for (const track of av?.getVideoTracks() ?? []) track.enabled = cameraEnabled;
  }, [cameraEnabled, av]);

  useEffect(() => {
    for (const track of screen?.getAudioTracks() ?? []) track.enabled = gameAudioEnabled;
  }, [gameAudioEnabled, screen]);

  function touch() { setActivity(Date.now()); }
  function toggleMic() {
    const tracks = av?.getAudioTracks() ?? [];
    if (!tracks.some(track => track.readyState === "live")) {
      setMicEnabled(true);
      onStartMic();
      return;
    }
    setMicEnabled(value => !value);
    touch();
  }
  function toggleCamera() {
    const tracks = av?.getVideoTracks() ?? [];
    if (!tracks.some(track => track.readyState === "live")) {
      setCameraEnabled(true);
      onStartCamera();
      return;
    }
    setCameraEnabled(value => !value);
    touch();
  }
  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    drag.current = { x: event.clientX, y: event.clientY, left: position.left, top: position.top };
    event.currentTarget.setPointerCapture(event.pointerId);
    touch();
  }
  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!drag.current) return;
    const next = {
      left: Math.min(Math.max(8, drag.current.left + event.clientX - drag.current.x), Math.max(8, window.innerWidth - 280)),
      top: Math.min(Math.max(8, drag.current.top + event.clientY - drag.current.y), Math.max(8, window.innerHeight - 70))
    };
    setPosition(next);
  }
  function endDrag() { drag.current = null; touch(); }

  if (!visible) return null;
  return <>
    {visible && localCameraTrack && <div className="gamewave-host-camera-pip" aria-label="Your camera preview while gaming">
      <video ref={cameraPreviewRef} muted autoPlay playsInline/>
      <span>YOU</span>
    </div>}
    <div className="gamewave-floating-controls" style={{ left: position.left, top: position.top }} onPointerDown={touch}>
    {expanded ? <section className="gamewave-control-panel" aria-label="Floating GameWave controls">
      <header className="gamewave-control-header">
        <button type="button" className="gamewave-drag-handle" aria-label="Drag control center" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}><Grip size={16}/></button>
        <div><b>GAMEWAVE CONTROL</b><small>Gameplay stays in focus</small></div>
        <button type="button" className="gamewave-control-icon" aria-label="Collapse controls" onClick={() => setExpanded(false)}><ChevronDown size={17}/></button>
        <button type="button" className="gamewave-control-icon" aria-label="Close controls" onClick={() => setExpanded(false)}><X size={15}/></button>
      </header>
      <div className="gamewave-control-grid">
        <button type="button" onClick={toggleMic} disabled={!navigator.mediaDevices?.getUserMedia} title="Ctrl+Shift+M">
          {micEnabled ? <Mic size={17}/> : <MicOff size={17}/>}<span>{av ? (micEnabled ? "Mic on" : "Mic muted") : "Start mic"}</span>
        </button>
        <button type="button" onClick={toggleCamera}>
          {cameraEnabled ? <Camera size={17}/> : <CameraOff size={17}/>}<span>{av ? (cameraEnabled ? "Camera on" : "Camera off") : "Start camera"}</span>
        </button>
        <button type="button" onClick={() => screen ? onStopScreen() : onStartScreen()}>
          <MonitorUp size={17}/><span>{screen ? "Stop share" : "Share screen"}</span>
        </button>
        <button type="button" onClick={() => setGameAudioEnabled(value => !value)} disabled={!screen?.getAudioTracks().length}>
          {gameAudioEnabled ? <Volume2 size={17}/> : <VolumeX size={17}/>}<span>{gameAudioEnabled ? "Game audio" : "Audio muted"}</span>
        </button>
        {nativeCaptureAvailable && <button type="button" onClick={nativeCaptureActive ? onStopNativeCapture : onStartNativeCapture} disabled={!nativeCaptureRoomId || nativeCaptureBusy}>
          <MonitorUp size={17}/><span>{nativeCaptureBusy ? "Android capture…" : nativeCaptureActive ? "Stop Android capture" : "Android game capture"}</span>
        </button>}
        <button type="button" onClick={onToggleBroadcast} disabled={!canGoLive && !broadcastConnected}>
          <Radio size={17}/><span>{broadcastConnected ? "End broadcast" : "Go live"}</span>
        </button>
        <button type="button" onClick={onToggleGuestCameras} disabled={!broadcastConnected}>
          <Users size={17}/><span>{showGuestCameras ? "Guest feeds on" : "Guest feeds off"}</span>
        </button>
        <button type="button" onClick={onToggleChat} disabled={!nativeCaptureRoomId}>
          <MessageCircle size={17}/><span>{showChat ? "Hide room chat" : "Open room chat"}</span>
        </button>
        <button type="button" onClick={onToggleGifts} disabled={!nativeCaptureRoomId}>
          <Gift size={17}/><span>{showGifts ? "Hide room gifts" : "Open room gifts"}</span>
        </button>
        <div className="gamewave-controller-status"><Gamepad2 size={17}/><span>{controllerCount} controller{controllerCount === 1 ? "" : "s"}</span></div>
      </div>
      <footer className="gamewave-control-footer">
        <label><input type="checkbox" checked={autoHide} onChange={event => setAutoHide(event.target.checked)}/> Auto-hide</label>
        <button type="button" onClick={() => { try { localStorage.removeItem(positionKey); } catch { /* optional preference */ } setPosition(defaultPosition()); touch(); }}><RotateCcw size={13}/> Restore position</button>
        <button type="button" onClick={() => { setPosition(current => ({ left: current.left < window.innerWidth / 2 ? Math.max(8, window.innerWidth - 292) : 8, top: current.top })); touch(); }}>{position.left < window.innerWidth / 2 ? "Dock right" : "Dock left"}</button>
        {hasAV && <button type="button" onClick={() => { onStopAV(); setMicEnabled(true); setCameraEnabled(true); }}><X size={13}/> Stop A/V</button>}
      </footer>
      {nativeCaptureError && <small className="gamewave-native-capture-error" role="status" aria-live="polite">{nativeCaptureError}</small>}
      <small className="gamewave-control-hint">Shortcuts: Ctrl + Shift + G opens controls · Ctrl + Shift + M toggles mic · Esc collapses</small>
    </section> : <button type="button" className="gamewave-control-launcher" onClick={() => { setExpanded(true); touch(); }} aria-label="Open GameWave control center"><Gamepad2 size={19}/><span>GameWave</span><ChevronUp size={15}/></button>}
    </div>
  </>;
}
