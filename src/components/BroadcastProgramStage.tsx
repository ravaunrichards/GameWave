import { useEffect, useRef, useState } from "react";
import { isLayoutProfile, layoutProfileEvent, readActiveLayoutProfile, type LayoutPlacement, type LayoutProfile, type LayoutTile } from "../lib/layout-profile";
import type { RemoteParticipantMedia } from "../lib/remote-media";
import type { GameWaveGiftEvent } from "./GameWaveRoomGifts";
import type { GameWaveProgramChatMessage } from "./GameWaveChatPanel";

type Props = {
  screen: MediaStream | null;
  av: MediaStream | null;
  remoteMedia: RemoteParticipantMedia[];
  giftEvent: GameWaveGiftEvent | null;
  chatMessages: GameWaveProgramChatMessage[];
  onProgramStream: (stream: MediaStream | null) => void;
};

const WIDTH = 1280;
const HEIGHT = 720;

function drawCover(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, x: number, y: number, width: number, height: number) {
  if (video.videoWidth <= 0 || video.videoHeight <= 0) return;
  const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (video.videoWidth - sourceWidth) / 2;
  const sourceY = (video.videoHeight - sourceHeight) / 2;
  ctx.drawImage(video, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
}

const defaultPlacements: Record<LayoutTile, LayoutPlacement> = {
  game: { x: 0, y: 0, width: 100, height: 100 },
  camera: { x: 74, y: 4, width: 23, height: 24 },
  chat: { x: 75, y: 32, width: 22, height: 45 },
  players: { x: 3, y: 68, width: 40, height: 27 },
};

function toCanvasRect(placement: LayoutPlacement) {
  return {
    x: WIDTH * placement.x / 100,
    y: HEIGHT * placement.y / 100,
    width: WIDTH * placement.width / 100,
    height: HEIGHT * placement.height / 100,
  };
}

function drawPositionedVideo(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, rect: ReturnType<typeof toCanvasRect>) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.48)";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#111827";
  ctx.fillRect(rect.x - 4, rect.y - 4, rect.width + 8, rect.height + 8);
  ctx.restore();
  drawCover(ctx, video, rect.x, rect.y, rect.width, rect.height);
  ctx.strokeStyle = "rgba(255,255,255,.92)";
  ctx.lineWidth = 3;
  ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
}

function drawPip(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, width: number, y: number) {
  const insetWidth = width;
  const insetHeight = width * 9 / 16;
  const x = WIDTH - insetWidth - 28;
  const insetY = y;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.45)";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#111827";
  ctx.fillRect(x - 4, insetY - 4, insetWidth + 8, insetHeight + 8);
  ctx.restore();
  drawCover(ctx, video, x, insetY, insetWidth, insetHeight);
  ctx.strokeStyle = "rgba(255,255,255,.9)";
  ctx.lineWidth = 3;
  ctx.strokeRect(x, insetY, insetWidth, insetHeight);
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, value: string, maxWidth: number, maxLines: number): string[] {
  const words = value.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? line + " " + word : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
      if (lines.length >= maxLines) break;
    } else line = candidate;
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && lines.length && words.length) {
    let last = lines[maxLines - 1];
    while (last.length > 1 && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
    if (last !== lines[maxLines - 1]) lines[maxLines - 1] = last.trimEnd() + "…";
  }
  return lines;
}

function drawChatOverlay(ctx: CanvasRenderingContext2D, messages: GameWaveProgramChatMessage[], rect: ReturnType<typeof toCanvasRect>) {
  if (rect.width < 40 || rect.height < 28) return;
  const padding = Math.max(6, Math.min(18, rect.width * .045));
  const fontSize = Math.max(8, Math.min(15, rect.width * .043));
  const headerHeight = Math.max(20, fontSize * 1.8);
  const estimatedRowHeight = Math.max(30, fontSize * 3.1);
  const maxRows = Math.max(1, Math.floor((rect.height - headerHeight - padding) / estimatedRowHeight));
  const visible = messages.slice(-maxRows);
  ctx.save();
  ctx.fillStyle = "rgba(6,10,22,.84)";
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
  ctx.strokeStyle = "rgba(197,168,255,.72)";
  ctx.lineWidth = Math.max(1, rect.width * .004);
  ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
  ctx.fillStyle = "rgba(164,120,255,.18)";
  ctx.fillRect(rect.x, rect.y, rect.width, headerHeight);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "800 " + Math.max(9, fontSize * 1.03) + "px system-ui, sans-serif";
  ctx.fillStyle = "#f6f1ff";
  ctx.fillText("ROOM CHAT", rect.x + padding, rect.y + headerHeight / 2, rect.width - padding * 2);
  if (!visible.length) {
    ctx.font = "500 " + fontSize + "px system-ui, sans-serif";
    ctx.fillStyle = "rgba(235,230,255,.78)";
    ctx.fillText("Waiting for messages", rect.x + padding, rect.y + headerHeight + estimatedRowHeight / 2, rect.width - padding * 2);
  } else {
    const actualRowHeight = (rect.height - headerHeight - padding) / visible.length;
    visible.forEach((message, index) => {
      const rowTop = rect.y + headerHeight + index * actualRowHeight;
      if (index > 0) {
        ctx.strokeStyle = "rgba(255,255,255,.10)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rect.x + padding, rowTop);
        ctx.lineTo(rect.x + rect.width - padding, rowTop);
        ctx.stroke();
      }
      const availableWidth = rect.width - padding * 2;
      const topInset = Math.max(3, actualRowHeight * .10);
      ctx.textBaseline = "top";
      ctx.font = "700 " + fontSize + "px system-ui, sans-serif";
      ctx.fillStyle = "#d9c6ff";
      ctx.fillText(message.sender_display_name.slice(0, 32), rect.x + padding, rowTop + topInset, availableWidth);
      ctx.font = "500 " + fontSize + "px system-ui, sans-serif";
      ctx.fillStyle = "#ffffff";
      wrapCanvasText(ctx, message.body, availableWidth, 2).forEach((line, lineIndex) => {
        ctx.fillText(line, rect.x + padding, rowTop + topInset + fontSize * 1.15 + lineIndex * fontSize * 1.12, availableWidth);
      });
    });
  }
  ctx.restore();
}

function drawGuestTile(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, label: string, x: number, y: number, width: number, height: number) {
  drawCover(ctx, video, x, y, width, height);
  ctx.fillStyle = "rgba(4,8,18,.82)";
  ctx.fillRect(x, y + height - 25, width, 25);
  ctx.fillStyle = "#f4f1ff";
  ctx.font = "700 12px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(label.slice(0, 28), x + 8, y + height - 8);
  ctx.strokeStyle = "rgba(196,166,255,.9)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, height);
}

export default function BroadcastProgramStage({ screen, av, remoteMedia, giftEvent, chatMessages, onProgramStream }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const remoteVideoContainerRef = useRef<HTMLDivElement>(null);
  const remoteVideoElementsRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const remoteAudioClonesRef = useRef<Map<string, MediaStreamTrack>>(new Map());
  const giftMediaRef = useRef<HTMLImageElement | HTMLVideoElement | null>(null);
  const giftEventRef = useRef(giftEvent);
  const chatMessagesRef = useRef(chatMessages);
  giftEventRef.current = giftEvent;
  chatMessagesRef.current = chatMessages;
  const programOutputRef = useRef<MediaStream | null>(null);
  const [programReady, setProgramReady] = useState(false);
  const [status, setStatus] = useState("Waiting for a screen or camera source.");
  const [showCameraOverlay, setShowCameraOverlay] = useState(true);
  const [includeMicrophone, setIncludeMicrophone] = useState(true);
  const [includeSharedAudio, setIncludeSharedAudio] = useState(true);
  const [layoutProfile, setLayoutProfile] = useState<LayoutProfile>(readActiveLayoutProfile);
  const showCameraOverlayRef = useRef(showCameraOverlay);
  const layoutProfileRef = useRef(layoutProfile);
  const programAudioTracksRef = useRef<MediaStreamTrack[]>([]);
  const microphoneTracksRef = useRef<MediaStreamTrack[]>([]);
  const sharedAudioTracksRef = useRef<MediaStreamTrack[]>([]);
  showCameraOverlayRef.current = showCameraOverlay;
  layoutProfileRef.current = layoutProfile;

  useEffect(() => {
    const onLayoutChange = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      if (isLayoutProfile(detail)) setLayoutProfile(detail);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === "gamewave.active-layout-profile.v1") setLayoutProfile(readActiveLayoutProfile());
    };
    window.addEventListener(layoutProfileEvent, onLayoutChange);
    window.addEventListener("storage", onStorage);
    setLayoutProfile(readActiveLayoutProfile());
    return () => {
      window.removeEventListener(layoutProfileEvent, onLayoutChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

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
        for (const clone of remoteAudioClonesRef.current.values()) clone.stop();
        remoteAudioClonesRef.current.clear();
        programAudioTracksRef.current = [];
        microphoneTracksRef.current = [];
        sharedAudioTracksRef.current = [];
        programOutputRef.current = null;
        setProgramReady(false);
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
      programOutputRef.current = output;
      setProgramReady(true);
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
      setStatus("Program output ready. Your selected saved layout controls the composed stage.");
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
      const profile = layoutProfileRef.current;
      const immersive = profile.preset === "immersive";
      const cameraVisible = !immersive && !profile.hidden.includes("camera") && showCameraOverlayRef.current;

      if (profile.preset === "custom") {
        const gameRect = toCanvasRect(profile.placements?.game ?? defaultPlacements.game);
        if (screenReady) drawCover(context, screenVideo, gameRect.x, gameRect.y, gameRect.width, gameRect.height);
        else if (cameraReady) drawCover(context, cameraVideo, gameRect.x, gameRect.y, gameRect.width, gameRect.height);
        if (cameraVisible && cameraReady && screenReady) {
          const cameraRect = toCanvasRect(profile.placements?.camera ?? defaultPlacements.camera);
          drawPositionedVideo(context, cameraVideo, cameraRect);
        }
      } else if (profile.preset === "split" && screenReady && cameraReady && cameraVisible) {
        const gutter = 12;
        const panelWidth = (WIDTH - gutter) / 2;
        drawCover(context, screenVideo, 0, 0, panelWidth, HEIGHT);
        drawCover(context, cameraVideo, panelWidth + gutter, 0, panelWidth, HEIGHT);
        context.fillStyle = "#080d18";
        context.fillRect(panelWidth, 0, gutter, HEIGHT);
      } else if ((profile.preset === "community" || profile.preset === "broadcast") && screenReady) {
        // Until the real TIKORA chat and roster feeds are connected, never paint
        // placeholder panels into the outgoing broadcast. Keep real gameplay and
        // the actual host camera as the only composed video sources.
        drawCover(context, screenVideo, 0, 0, WIDTH, HEIGHT);
        if (cameraVisible && cameraReady) drawPip(context, cameraVideo, 320, 28);
      } else {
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

        if (cameraVisible && screenReady && cameraReady) {
          const pipWidth = profile.preset === "pip" ? 420 : 320;
          drawPip(context, cameraVideo, pipWidth, profile.preset === "pip" ? 28 : HEIGHT - pipWidth * 9 / 16 - 28);
        }
      }

      const activeGiftEvent = giftEventRef.current;
      if (activeGiftEvent) {
        const giftMedia = giftMediaRef.current;
        const mediaReady = giftMedia instanceof HTMLVideoElement
          ? giftMedia.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && giftMedia.videoWidth > 0
          : giftMedia instanceof HTMLImageElement && giftMedia.complete && giftMedia.naturalWidth > 0;
        const panelWidth = 360;
        const panelHeight = 106;
        const x = (WIDTH - panelWidth) / 2;
        const y = 30;
        context.save();
        context.fillStyle = "rgba(9,12,29,.90)";
        context.fillRect(x, y, panelWidth, panelHeight);
        context.strokeStyle = "rgba(194,165,255,.9)";
        context.lineWidth = 2;
        context.strokeRect(x, y, panelWidth, panelHeight);
        context.fillStyle = "#f4efff";
        context.font = "700 15px system-ui, sans-serif";
        context.textAlign = "left";
        context.fillText((activeGiftEvent.sender_display_name + " sent a gift to " + activeGiftEvent.recipient_display_name).slice(0,48), x + 96, y + 31);
        context.font = "800 19px system-ui, sans-serif";
        context.fillText((activeGiftEvent.gift_name + (activeGiftEvent.quantity > 1 ? " × " + activeGiftEvent.quantity : "")).slice(0,32), x + 96, y + 61);
        context.font = "12px system-ui, sans-serif";
        context.fillStyle = "#d3bbff";
        if (activeGiftEvent.combo_count > 1) context.fillText("COMBO × " + activeGiftEvent.combo_count, x + 96, y + 84);
        if (mediaReady && giftMedia) {
          try { context.drawImage(giftMedia, x + 12, y + 12, 72, 72); } catch { /* cross-origin media falls back to the gift emoji */ }
        } else {
          context.font = "48px system-ui, sans-serif";
          context.fillText(activeGiftEvent.gift_emoji || "🎁", x + 20, y + 70);
        }
        context.restore();
      }

      // Real host-authorized guest camera and screen tracks are composed only
      // when their subscribed media is live; no simulated roster/chat panels.
      const playersVisible = !immersive && !profile.hidden.includes("players");
      const guestVideos = playersVisible
        ? Array.from(remoteVideoElementsRef.current.entries())
          .filter(([, video]) => video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth > 0)
        : [];
      const maxTiles = Math.min(guestVideos.length, 4);
      if (profile.preset === "custom" && maxTiles > 0) {
        const playersRect = toCanvasRect(profile.placements?.players ?? defaultPlacements.players);
        const columns = Math.min(2, maxTiles);
        const rows = Math.ceil(maxTiles / columns);
        const gap = 10;
        const tileWidth = (playersRect.width - gap * (columns - 1)) / columns;
        const tileHeight = (playersRect.height - gap * (rows - 1)) / rows;
        for (let index = 0; index < maxTiles; index++) {
          const [identity, video] = guestVideos[index];
          const col = index % columns;
          const row = Math.floor(index / columns);
          drawGuestTile(context, video, "GUEST · " + identity.slice(0, 8),
            playersRect.x + col * (tileWidth + gap), playersRect.y + row * (tileHeight + gap), tileWidth, tileHeight);
        }
      } else {
        const tileWidth = 210;
        const tileHeight = 118;
        const gap = 10;
        const columns = 2;
        for (let index = 0; index < maxTiles; index++) {
          const [identity, video] = guestVideos[index];
          const col = index % columns;
          const row = Math.floor(index / columns);
          const x = 24 + col * (tileWidth + gap);
          const y = HEIGHT - 24 - tileHeight - row * (tileHeight + gap);
          drawGuestTile(context, video, "GUEST · " + identity.slice(0, 8), x, y, tileWidth, tileHeight);
        }
      }

      // Only actual moderated Realtime messages appear, and only when the
      // active saved layout exposes its Chat tile.
      const chatVisible = !immersive && profile.tiles.includes("chat") && !profile.hidden.includes("chat");
      if (chatVisible) {
        const chatPlacement = profile.preset === "custom"
          ? profile.placements?.chat ?? defaultPlacements.chat
          : defaultPlacements.chat;
        drawChatOverlay(context, chatMessagesRef.current, toCanvasRect(chatPlacement));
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
      for (const clone of remoteAudioClonesRef.current.values()) clone.stop();
      remoteAudioClonesRef.current.clear();
      output?.getVideoTracks().forEach(track => track.stop());
      programOutputRef.current = null;
      setProgramReady(false);
      onProgramStream(null);
    };
  }, [screen, av, onProgramStream]);

  useEffect(() => {
    let media: HTMLImageElement | HTMLVideoElement | null = null;
    const url = giftEvent?.gift_asset_url;
    if (!url || !url.startsWith("https://")) {
      giftMediaRef.current = null;
      return;
    }
    const path = url.split("?")[0].toLowerCase();
    if (/\\.(mp4|webm)$/.test(path)) {
      const video = document.createElement("video");
      video.crossOrigin = "anonymous";
      video.src = url;
      video.muted = true;
      video.autoplay = true;
      video.playsInline = true;
      video.preload = "auto";
      video.oncanplay = () => { void video.play().catch(() => undefined); };
      media = video;
    } else if (/\\.(gif|webp|png|jpe?g|avif)$/.test(path)) {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.src = url;
      media = image;
    }
    giftMediaRef.current = media;
    return () => {
      if (media instanceof HTMLVideoElement) {
        media.pause();
        media.removeAttribute("src");
        media.load();
      }
      if (giftMediaRef.current === media) giftMediaRef.current = null;
    };
  }, [giftEvent]);

  useEffect(() => {
    const container = remoteVideoContainerRef.current;
    if (!container) return;
    const activeIdentities = new Set<string>();
    for (const participant of remoteMedia) {
      const liveVideos = participant.videoTracks.filter(track => track.readyState === "live");
      if (!liveVideos.length) continue;
      activeIdentities.add(participant.identity);
      const signature = liveVideos.map(track => track.id).join("|");
      let video = remoteVideoElementsRef.current.get(participant.identity);
      if (!video) {
        video = document.createElement("video");
        video.autoplay = true;
        video.muted = true;
        video.playsInline = true;
        video.dataset.participant = participant.identity;
        container.appendChild(video);
        remoteVideoElementsRef.current.set(participant.identity, video);
      }
      if (video.dataset.trackSignature !== signature) {
        video.dataset.trackSignature = signature;
        video.srcObject = new MediaStream(liveVideos);
        void video.play().catch(() => undefined);
      }
    }
    for (const [identity, video] of remoteVideoElementsRef.current) {
      if (activeIdentities.has(identity)) continue;
      video.pause();
      video.srcObject = null;
      video.remove();
      remoteVideoElementsRef.current.delete(identity);
    }
  }, [remoteMedia]);

  useEffect(() => {
    const output = programOutputRef.current;
    if (!output || !programReady) return;
    const desired = new Map<string, MediaStreamTrack>();
    for (const participant of remoteMedia) {
      for (const track of participant.audioTracks) {
        if (track.readyState === "live") desired.set(participant.identity + ":" + track.id, track);
      }
    }
    for (const [key, clone] of remoteAudioClonesRef.current) {
      if (desired.has(key)) continue;
      output.removeTrack(clone);
      clone.stop();
      remoteAudioClonesRef.current.delete(key);
    }
    for (const [key, source] of desired) {
      if (remoteAudioClonesRef.current.has(key)) continue;
      const clone = source.clone();
      clone.enabled = true;
      output.addTrack(clone);
      remoteAudioClonesRef.current.set(key, clone);
    }
  }, [remoteMedia, programReady]);

  return <section aria-labelledby="program-stage-title" style={{ marginTop: 24, padding: 20, border: "1px solid var(--border, #334155)", borderRadius: 14 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
      <div>
        <h3 id="program-stage-title" style={{ margin: 0 }}>Composed program stage</h3>
        <p style={{ margin: "6px 0 0", opacity: 0.75 }}>Your composed stream includes gameplay, host camera, host-authorized guest media and live room chat when the selected layout enables the Chat panel.</p>
      </div>
      <span role="status" aria-live="polite">{status}</span>
    </div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
      <button type="button" aria-pressed={showCameraOverlay} onClick={() => setShowCameraOverlay(value => !value)} disabled={!screen || !av?.getVideoTracks().some(track => track.readyState === "live")}>{showCameraOverlay ? "Hide camera overlay" : "Show camera overlay"}</button>
      <button type="button" aria-pressed={includeMicrophone} onClick={() => setIncludeMicrophone(value => !value)} disabled={!av?.getAudioTracks().some(track => track.readyState === "live")}>{includeMicrophone ? "Mute program microphone" : "Unmute program microphone"}</button>
      <button type="button" aria-pressed={includeSharedAudio} onClick={() => setIncludeSharedAudio(value => !value)} disabled={!screen?.getAudioTracks().some(track => track.readyState === "live")}>{includeSharedAudio ? "Mute shared audio" : "Unmute shared audio"}</button>
    </div>
    <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-label="Composed broadcast program preview" style={{ display: "block", width: "100%", aspectRatio: "16 / 9", background: "#080d18", borderRadius: 10 }} />
    <div ref={remoteVideoContainerRef} aria-hidden="true" style={{ position: "fixed", left: -10000, top: 0, width: 2, height: 2, overflow: "hidden", pointerEvents: "none" }} />
  </section>;
}
