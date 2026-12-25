import { useEffect, useRef, useState } from "react";

type Props = {
  screen: MediaStream | null;
  av: MediaStream | null;
  onProgramStream: (stream: MediaStream | null) => void;
};

const WIDTH = 1280;
const HEIGHT = 720;

function drawCover(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (video.videoWidth - sourceWidth) / 2;
  const sourceY = (video.videoHeight - sourceHeight) / 2;
  ctx.drawImage(video, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
}

export default function BroadcastProgramStage({ screen, av, onProgramStream }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("Waiting for a screen or camera source.");
  const [showCameraOverlay, setShowCameraOverlay] = useState(true);
  const [includeMicrophone, setIncludeMicrophone] = useState(true);
  const [includeSharedAudio, setIncludeSharedAudio] = useState(true);
  const showCameraOverlayRef = useRef(showCameraOverlay);
  const programAudioTracksRef = useRef<MediaStreamTrack[]>([]);
  const microphoneTracksRef = useRef<MediaStreamTrack[]>([]);
  const sharedAudioTracksRef = useRef<MediaStreamTrack[]>([]);
  showCameraOverlayRef.current = showCameraOverlay;

  useEffect(() => {
    microphoneTracksRef.current.forEach(track => { track.enabled = includeMicrophone; });
  }, [includeMicrophone]);

  useEffect(() => {
    sharedAudioTracksRef.current.forEach(track => { track.enabled = includeSharedAudio; });
  }, [includeSharedAudio]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      setStatus("Canvas program output is unavailable in this browser.");
      onProgramStream(null);
      return;
    }

    const screenVideo = document.createElement("video");
    const cameraVideo = document.createElement("video");
    screenVideo.muted = true;
    cameraVideo.muted = true;
    screenVideo.playsInline = true;
    cameraVideo.playsInline = true;
    if (screen) screenVideo.srcObject = screen;
    if (av) cameraVideo.srcObject = av;

    let frame = 0;
    let active = true;
    let output: MediaStream | null = null;
    const clonedAudio: MediaStreamTrack[] = [];
    const sourceVideoTracks = [
      ...(screen?.getVideoTracks() ?? []),
      ...(av?.getVideoTracks() ?? [])
    ];
    const onSourceVideoEnded = () => {
      if (!sourceVideoTracks.some(track => track.readyState === "live")) {
        output?.getTracks().forEach(track => track.stop());
        clonedAudio.forEach(track => track.stop());
        programAudioTracksRef.current = [];
        microphoneTracksRef.current = [];
        sharedAudioTracksRef.current = [];
        onProgramStream(null);
        setStatus("All video sources ended. Start a new screen or camera source.");
      }
    };
    sourceVideoTracks.forEach(track => track.addEventListener("ended", onSourceVideoEnded));

    const hasVideoSource = !!screen?.getVideoTracks().some(track => track.readyState === "live")
      || !!av?.getVideoTracks().some(track => track.readyState === "live");

    try {
      if (!hasVideoSource) throw new Error("Start screen capture or camera video to create a program output.");
      if (typeof canvas.captureStream !== "function") throw new Error("Canvas capture is not supported by this browser.");
      output = canvas.captureStream(30);
      const microphoneClones: MediaStreamTrack[] = [];
      const sharedAudioClones: MediaStreamTrack[] = [];
      for (const track of av?.getAudioTracks() ?? []) {
        if (track.readyState === "live") {
          const clone = track.clone();
          clone.enabled = includeMicrophone;
          microphoneClones.push(clone);
          clonedAudio.push(clone);
          output.addTrack(clone);
        }
      }
      for (const track of screen?.getAudioTracks() ?? []) {
        if (track.readyState === "live") {
          const clone = track.clone();
          clone.enabled = includeSharedAudio;
          sharedAudioClones.push(clone);
          clonedAudio.push(clone);
          output.addTrack(clone);
        }
      }
      microphoneTracksRef.current = microphoneClones;
      sharedAudioTracksRef.current = sharedAudioClones;
      programAudioTracksRef.current = clonedAudio;
      onProgramStream(output);
      setStatus("Program output ready. Screen is the main source; camera appears as a picture-in-picture overlay.");
    } catch (cause) {
      output?.getTracks().forEach(track => track.stop());
      clonedAudio.forEach(track => track.stop());
      programAudioTracksRef.current = [];
      microphoneTracksRef.current = [];
      sharedAudioTracksRef.current = [];
      setStatus(cause instanceof Error ? cause.message : "Unable to create program output.");
      onProgramStream(null);
    }

    const draw = () => {
      if (!active) return;
      context.fillStyle = "#080d18";
      context.fillRect(0, 0, WIDTH, HEIGHT);
      const screenReady = !!screen && screenVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && screenVideo.videoWidth > 0;
      const cameraReady = !!av?.getVideoTracks().some(track => track.readyState === "live") && cameraVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && cameraVideo.videoWidth > 0;

      if (screenReady) drawCover(context, screenVideo, 0, 0, WIDTH, HEIGHT);
      else if (cameraReady) drawCover(context, cameraVideo, 0, 0, WIDTH, HEIGHT);
      else {
        context.fillStyle = "#a8b4cc";
        context.textAlign = "center";
        context.font = "600 30px system-ui, sans-serif";
        context.fillText("GAMEWAVE PROGRAM STAGE", WIDTH / 2, HEIGHT / 2 - 12);
        context.font = "20px system-ui, sans-serif";
        context.fillText("Start screen capture or camera to populate the stage", WIDTH / 2, HEIGHT / 2 + 28);
      }

      if (showCameraOverlayRef.current && screenReady && cameraReady) {
        const insetWidth = 320;
        const insetHeight = 180;
        const insetX = WIDTH - insetWidth - 28;
        const insetY = HEIGHT - insetHeight - 28;
        context.save();
        context.shadowColor = "rgba(0,0,0,.45)";
        context.shadowBlur = 24;
        context.fillStyle = "#111827";
        context.fillRect(insetX - 4, insetY - 4, insetWidth + 8, insetHeight + 8);
        context.restore();
        drawCover(context, cameraVideo, insetX, insetY, insetWidth, insetHeight);
        context.strokeStyle = "rgba(255,255,255,.9)";
        context.lineWidth = 3;
        context.strokeRect(insetX, insetY, insetWidth, insetHeight);
      }
      frame = requestAnimationFrame(draw);
    };

    void screenVideo.play().catch(() => undefined);
    void cameraVideo.play().catch(() => undefined);
    draw();

    return () => {
      active = false;
      cancelAnimationFrame(frame);
      sourceVideoTracks.forEach(track => track.removeEventListener("ended", onSourceVideoEnded));
      screenVideo.pause();
      cameraVideo.pause();
      screenVideo.srcObject = null;
      cameraVideo.srcObject = null;
      clonedAudio.forEach(track => track.stop());
      programAudioTracksRef.current = [];
      microphoneTracksRef.current = [];
      sharedAudioTracksRef.current = [];
      output?.getVideoTracks().forEach(track => track.stop());
      onProgramStream(null);
    };
  }, [screen, av, onProgramStream]);

  return <section aria-labelledby="program-stage-title" style={{ marginTop: 24, padding: 20, border: "1px solid var(--border, #334155)", borderRadius: 14 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
      <div>
        <h3 id="program-stage-title" style={{ margin: 0 }}>Composed program stage</h3>
        <p style={{ margin: "6px 0 0", opacity: 0.75 }}>Screen-first composition with an optional camera picture-in-picture overlay. Microphone and browser-supported shared-screen audio are carried as separate program tracks.</p>
      </div>
      <span role="status" aria-live="polite">{status}</span>
    </div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
      <button type="button" aria-pressed={showCameraOverlay} onClick={() => setShowCameraOverlay(value => !value)} disabled={!screen || !av?.getVideoTracks().some(track => track.readyState === "live")}>{showCameraOverlay ? "Hide camera overlay" : "Show camera overlay"}</button>
      <button type="button" aria-pressed={includeMicrophone} onClick={() => setIncludeMicrophone(value => !value)} disabled={!av?.getAudioTracks().some(track => track.readyState === "live")}>{includeMicrophone ? "Mute program microphone" : "Unmute program microphone"}</button>
      <button type="button" aria-pressed={includeSharedAudio} onClick={() => setIncludeSharedAudio(value => !value)} disabled={!screen?.getAudioTracks().some(track => track.readyState === "live")}>{includeSharedAudio ? "Mute shared audio" : "Unmute shared audio"}</button>
    </div>
    <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-label="Composed broadcast program preview" style={{ display: "block", width: "100%", aspectRatio: "16 / 9", background: "#080d18", borderRadius: 10 }} />
  </section>;
}
