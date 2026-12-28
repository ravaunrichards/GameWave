import { useEffect, useRef, useState } from "react";
import { Room, RoomEvent, Track } from "livekit-client";
import { Radio, Wifi, WifiOff } from "lucide-react";
import { useGameWaveAuth } from "../hooks/useGameWaveAuth";
import { gameWaveSupabase } from "../lib/supabase";
import type { RemoteParticipantMedia } from "../lib/remote-media";

type Props = {
  roomId: string | null;
  isHost: boolean;
  programStream: MediaStream | null;
  cameraAndMicStream: MediaStream | null;
  screenStream: MediaStream | null;
  command?: "connect" | "disconnect" | null;
  commandId?: number;
  onConnectedChange?: (connected: boolean) => void;
  onRemoteMediaChange?: (participants: RemoteParticipantMedia[]) => void;
};

type JoinResponse = {
  error?: string;
  provider?: string;
  serverUrl?: string;
  roomName?: string;
  token?: string;
  canPublish?: boolean;
  publishSources?: string[];
};

function collectRemoteParticipantMedia(room: Room): RemoteParticipantMedia[] {
  return Array.from(room.remoteParticipants.values()).map(participant => {
    const videoTracks: MediaStreamTrack[] = [];
    const audioTracks: MediaStreamTrack[] = [];
    for (const publication of participant.trackPublications.values()) {
      if (!publication.isSubscribed || !publication.track) continue;
      const nativeTrack = publication.track.mediaStreamTrack;
      if (!nativeTrack || nativeTrack.readyState !== "live") continue;
      if (nativeTrack.kind === "video") videoTracks.push(nativeTrack);
      else if (nativeTrack.kind === "audio") audioTracks.push(nativeTrack);
    }
    return { identity: participant.identity, videoTracks, audioTracks };
  }).filter(participant => participant.videoTracks.length > 0 || participant.audioTracks.length > 0);
}

type LocalPublishCandidate = {
  key: string;
  track: MediaStreamTrack;
  name: string;
  source: typeof Track.Source.Camera | typeof Track.Source.Microphone | typeof Track.Source.ScreenShare | typeof Track.Source.ScreenShareAudio;
};

async function reconcilePublishedTracks(
  room: Room,
  candidates: LocalPublishCandidate[],
  current: Map<string, MediaStreamTrack>,
  publishedTracks: MediaStreamTrack[],
) {
  const liveCandidates = candidates.filter(item => item.track.readyState === "live");
  const desiredKeys = new Set(liveCandidates.map(item => item.key));

  for (const [key, published] of current) {
    if (desiredKeys.has(key)) continue;
    try {
      await room.localParticipant.unpublishTrack(published);
    } finally {
      published.stop();
      current.delete(key);
      const index = publishedTracks.indexOf(published);
      if (index >= 0) publishedTracks.splice(index, 1);
    }
  }

  for (const candidate of liveCandidates) {
    if (current.has(candidate.key)) continue;
    const clone = candidate.track.clone();
    try {
      await room.localParticipant.publishTrack(clone, {
        name: candidate.name,
        source: candidate.source,
      });
      current.set(candidate.key, clone);
      publishedTracks.push(clone);
    } catch (error) {
      clone.stop();
      throw error;
    }
  }
}

function programPublishCandidates(stream: MediaStream): LocalPublishCandidate[] {
  return stream.getTracks().map(track => ({
    key: "program:" + track.id,
    track,
    name: track.kind === "video" ? "gamewave-program-video" : "gamewave-program-audio-" + track.id,
    source: track.kind === "video" ? Track.Source.ScreenShare : Track.Source.Microphone,
  }));
}

function guestPublishCandidates(
  cameraAndMic: MediaStream | null,
  screen: MediaStream | null,
  allowed: Set<string>,
): LocalPublishCandidate[] {
  const candidates: LocalPublishCandidate[] = [];
  if (allowed.has("camera")) {
    for (const track of cameraAndMic?.getVideoTracks() ?? []) {
      candidates.push({ key: "guest-camera:" + track.id, track, name: "guest-camera", source: Track.Source.Camera });
    }
  }
  if (allowed.has("microphone")) {
    for (const track of cameraAndMic?.getAudioTracks() ?? []) {
      candidates.push({ key: "guest-microphone:" + track.id, track, name: "guest-microphone", source: Track.Source.Microphone });
    }
  }
  if (allowed.has("screen_share")) {
    for (const track of screen?.getVideoTracks() ?? []) {
      candidates.push({ key: "guest-screen:" + track.id, track, name: "guest-screen", source: Track.Source.ScreenShare });
    }
  }
  if (allowed.has("screen_share_audio")) {
    for (const track of screen?.getAudioTracks() ?? []) {
      candidates.push({ key: "guest-screen-audio:" + track.id, track, name: "guest-screen-audio", source: Track.Source.ScreenShareAudio });
    }
  }
  return candidates;
}

export default function LiveKitBroadcastRoom({ roomId, isHost, programStream, cameraAndMicStream, screenStream, command = null, commandId = 0, onConnectedChange, onRemoteMediaChange }: Props) {
  const { session } = useGameWaveAuth();
  const roomRef = useRef<Room | null>(null);
  const connectedRoomIdRef = useRef<string | null>(null);
  const publishedTracksRef = useRef<MediaStreamTrack[]>([]);
  const publishedProgramTracksRef = useRef<Map<string, MediaStreamTrack>>(new Map());
  const publishedGuestTracksRef = useRef<Map<string, MediaStreamTrack>>(new Map());
  const allowedGuestSourcesRef = useRef<Set<string>>(new Set());
  const remoteRef = useRef<HTMLDivElement>(null);
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Not connected to a live broadcast.");
  const [remoteCount, setRemoteCount] = useState(0);

  useEffect(() => () => {
    const room = roomRef.current;
    roomRef.current = null;
    if (room) void room.disconnect();
    publishedTracksRef.current.forEach(track => track.stop());
    publishedTracksRef.current = [];
    publishedProgramTracksRef.current.clear();
    publishedGuestTracksRef.current.clear();
    allowedGuestSourcesRef.current.clear();
  }, []);

  async function connect() {
    if (!gameWaveSupabase || !session || !roomId) {
      setStatus("Sign in and join a GameWave room before connecting.");
      return;
    }
    if (isHost && !programStream?.getVideoTracks().some(track => track.readyState === "live")) {
      setStatus("Start screen capture or camera and wait for the composed program stage before going live.");
      return;
    }
    setBusy(true);
    setStatus("Requesting a short-lived, role-scoped LiveKit token…");
    try {
      const { data, error } = await gameWaveSupabase.functions.invoke("gamewave-broadcast", {
        body: { action: "join", roomId }
      });
      if (error) throw new Error(error.message || "Could not request LiveKit access.");
      const credentials = data as JoinResponse;
      if (!credentials?.token || !credentials.serverUrl || !credentials.roomName) {
        throw new Error(credentials?.error === "livekit_not_configured"
          ? "LiveKit is not configured on the GameWave server. Add LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET to server-side secrets."
          : credentials?.error ?? "The broadcast service did not return valid LiveKit credentials.");
      }

      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
        disconnectOnPageLeave: true
      });
      roomRef.current = room;

      const publishRemoteMediaSnapshot = () => {
        const participants = collectRemoteParticipantMedia(room);
        onRemoteMediaChange?.(participants);
        setRemoteCount(room.remoteParticipants.size);
      };
      room.on(RoomEvent.TrackSubscribed, (track, _publication, participant) => {
        const element = track.attach();
        element.dataset.participant = participant.identity;
        if (element instanceof HTMLVideoElement) {
          element.autoplay = true;
          element.playsInline = true;
          element.style.width = "100%";
          element.style.maxHeight = "420px";
          element.style.objectFit = "contain";
        }
        remoteRef.current?.appendChild(element);
        publishRemoteMediaSnapshot();
      });
      room.on(RoomEvent.TrackUnsubscribed, track => {
        track.detach().forEach(element => element.remove());
        queueMicrotask(publishRemoteMediaSnapshot);
      });
      room.on(RoomEvent.ParticipantConnected, publishRemoteMediaSnapshot);
      room.on(RoomEvent.ParticipantDisconnected, () => queueMicrotask(publishRemoteMediaSnapshot));
      room.on(RoomEvent.Disconnected, () => {
        setConnected(false);
        onConnectedChange?.(false);
        setRemoteCount(0);
        onRemoteMediaChange?.([]);
        remoteRef.current?.replaceChildren();
        publishedTracksRef.current.forEach(track => track.stop());
        publishedTracksRef.current = [];
        publishedProgramTracksRef.current.clear();
        publishedGuestTracksRef.current.clear();
        allowedGuestSourcesRef.current.clear();
        setStatus("Disconnected from the LiveKit room.");
        roomRef.current = null;
        connectedRoomIdRef.current = null;
      });

      await room.connect(credentials.serverUrl, credentials.token);
      connectedRoomIdRef.current = roomId;
      onRemoteMediaChange?.(collectRemoteParticipantMedia(room));
      if (isHost) {
        if (!credentials.canPublish || !programStream) throw new Error("The host broadcast token or composed program stream is unavailable.");
        const tracks = programStream.getTracks().filter(track => track.readyState === "live");
        if (!tracks.some(track => track.kind === "video")) throw new Error("A live video track is required to publish.");
        await reconcilePublishedTracks(
          room,
          programPublishCandidates(programStream),
          publishedProgramTracksRef.current,
          publishedTracksRef.current,
        );
        setStatus("LiveKit connected. The host's composed gameplay program is publishing.");
      } else {
        const allowed = new Set(Array.isArray(credentials.publishSources) ? credentials.publishSources : []);
        allowedGuestSourcesRef.current = allowed;
        const guestTracks = guestPublishCandidates(cameraAndMicStream, screenStream, allowed);
        if (credentials.canPublish) {
          await reconcilePublishedTracks(
            room,
            guestTracks,
            publishedGuestTracksRef.current,
            publishedTracksRef.current,
          );
        }
        setStatus(guestTracks.length
          ? "Connected. Only host-authorized guest media sources are being published; active sources update as devices connect and disconnect."
          : credentials.canPublish
            ? "Connected. Your host permissions are active; newly enabled device sources will publish automatically when present."
            : "Connected as a viewer. No guest publishing permissions have been granted.");
      }
      setConnected(true);
      onConnectedChange?.(true);
      setRemoteCount(room.remoteParticipants.size);
    } catch (error) {
      const room = roomRef.current;
      roomRef.current = null;
      connectedRoomIdRef.current = null;
      if (room) await room.disconnect();
      publishedTracksRef.current.forEach(track => track.stop());
      publishedTracksRef.current = [];
      publishedProgramTracksRef.current.clear();
      publishedGuestTracksRef.current.clear();
      allowedGuestSourcesRef.current.clear();
      setConnected(false);
      onConnectedChange?.(false);
      setStatus(error instanceof Error ? error.message : "LiveKit connection failed.");
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    try {
      await roomRef.current?.disconnect();
      roomRef.current = null;
      connectedRoomIdRef.current = null;
      publishedTracksRef.current.forEach(track => track.stop());
      publishedTracksRef.current = [];
      publishedProgramTracksRef.current.clear();
      publishedGuestTracksRef.current.clear();
      allowedGuestSourcesRef.current.clear();
      remoteRef.current?.replaceChildren();
      setConnected(false);
      onConnectedChange?.(false);
      setRemoteCount(0);
      onRemoteMediaChange?.([]);
      setStatus("Disconnected. Local capture remains under your control.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (roomRef.current && connectedRoomIdRef.current !== roomId) void disconnect();
  }, [roomId]);

  useEffect(() => {
    if (!connected || !roomRef.current) return;
    let disposed = false;
    let queue: Promise<void> = Promise.resolve();
    const scheduleSync = () => {
      queue = queue.catch(() => undefined).then(async () => {
        const room = roomRef.current;
        if (disposed || !room) return;
        if (isHost && programStream) {
          await reconcilePublishedTracks(
            room,
            programPublishCandidates(programStream),
            publishedProgramTracksRef.current,
            publishedTracksRef.current,
          );
        } else if (!isHost) {
          await reconcilePublishedTracks(
            room,
            guestPublishCandidates(cameraAndMicStream, screenStream, allowedGuestSourcesRef.current),
            publishedGuestTracksRef.current,
            publishedTracksRef.current,
          );
        }
      }).catch(error => {
        if (!disposed) setStatus(error instanceof Error ? error.message : "A media track could not be synchronized.");
      });
    };
    const streams = (isHost ? [programStream] : [cameraAndMicStream, screenStream]).filter(
      (stream): stream is MediaStream => Boolean(stream),
    );
    for (const stream of streams) {
      stream.addEventListener("addtrack", scheduleSync);
      stream.addEventListener("removetrack", scheduleSync);
    }
    scheduleSync();
    return () => {
      disposed = true;
      for (const stream of streams) {
        stream.removeEventListener("addtrack", scheduleSync);
        stream.removeEventListener("removetrack", scheduleSync);
      }
    };
  }, [connected, isHost, programStream, cameraAndMicStream, screenStream]);

  useEffect(() => {
    if (!commandId) return;
    if (command === "connect") void connect();
    if (command === "disconnect") void disconnect();
  }, [command, commandId]);

  return <section className="settings-panel" aria-labelledby="livekit-broadcast-title" data-remote-count={remoteCount} style={{ marginTop: 20 }}>
    <div className="section-heading">
      <div><span className="eyebrow">LIVE MEDIA TRANSPORT</span><h3 id="livekit-broadcast-title">LiveKit broadcast</h3></div>
      <span className="secure-pill">{connected ? <Wifi size={14}/> : <WifiOff size={14}/>} {connected ? "Connected" : "Offline"}</span>
    </div>
    <p className="muted">{isHost
      ? "After preparing broadcast authorization above, connect to publish the composed program. Your host token can publish and subscribe."
      : "Join the active host broadcast as a viewer. Player and spectator tokens are subscribe-only."}</p>
    <div ref={remoteRef} aria-label="Remote live broadcast media" style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", minHeight: 90, background: "rgba(0,0,0,.18)", borderRadius: 10, padding: 10 }}>
      {!connected && <span className="muted">Remote broadcast media appears here after connecting.</span>}
    </div>
    <div className="session-actions" style={{ marginTop: 12 }}>
      <span>{remoteCount} other participant{remoteCount === 1 ? "" : "s"}</span>
      {connected
        ? <button type="button" className="small-button" onClick={() => void disconnect()} disabled={busy}>Disconnect</button>
        : <button type="button" className="primary-button" onClick={() => void connect()} disabled={busy || !roomId || !session}>{busy ? "Connecting…" : isHost ? <><Radio size={15}/> Connect and publish</> : <><Wifi size={15}/> Join live broadcast</>}</button>}
    </div>
    <p role="status" aria-live="polite" className="muted">{status}</p>
  </section>;
}
