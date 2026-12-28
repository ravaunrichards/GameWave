import { useCallback, useEffect, useRef, useState } from "react";
import { gameWaveSupabase } from "../lib/supabase";

const MAX_PRIVATE_REPLAY_BYTES = 50 * 1024 * 1024;
const SIGNED_REPLAY_URL_SECONDS = 15 * 60;

type Props = {
  program?: MediaStream | null;
  screen: MediaStream | null;
  av: MediaStream | null;
  roomId?: string | null;
  userId?: string | null;
  isHost?: boolean;
};

type SavedReplay = {
  id: string;
  room_id: string;
  host_user_id: string;
  title: string;
  storage_path: string;
  mime_type: string;
  file_size_bytes: number;
  duration_seconds: number;
  status: "uploading" | "ready" | "failed" | "deleting";
  created_at: string;
};

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024
    ? Math.round(bytes / 1024) + " KB"
    : (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export default function BroadcastRecorder({ program, screen, av, roomId = null, userId = null, isHost = false }: Props) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordedBlobRef = useRef<Blob | null>(null);
  const downloadUrlRef = useRef<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [mimeType, setMimeType] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [recordedBytes, setRecordedBytes] = useState(0);
  const [cloudSaving, setCloudSaving] = useState(false);
  const [cloudMessage, setCloudMessage] = useState("");
  const [cloudError, setCloudError] = useState("");
  const [savedReplays, setSavedReplays] = useState<SavedReplay[]>([]);
  const [loadingReplays, setLoadingReplays] = useState(false);
  const [replayPlayback, setReplayPlayback] = useState<{ id: string; title: string; url: string } | null>(null);
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => {
      if (startedAtRef.current !== null) setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => () => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
  }, []);

  const loadSavedReplays = useCallback(async () => {
    if (!gameWaveSupabase || !roomId || !userId || !isHost) {
      setSavedReplays([]);
      return;
    }
    setLoadingReplays(true);
    const { data, error: listError } = await gameWaveSupabase
      .from("gamewave_recordings")
      .select("id,room_id,host_user_id,title,storage_path,mime_type,file_size_bytes,duration_seconds,status,created_at")
      .eq("room_id", roomId)
      .eq("host_user_id", userId)
      .in("status", ["ready", "failed", "uploading"])
      .order("created_at", { ascending: false })
      .limit(10);
    setLoadingReplays(false);
    if (listError) {
      setCloudError("Saved replays could not be loaded. Check your connection and room access.");
      return;
    }
    setSavedReplays((data ?? []) as SavedReplay[]);
  }, [roomId, userId, isHost]);

  useEffect(() => {
    setSavedReplays([]);
    setReplayPlayback(null);
    setCloudMessage("");
    setCloudError("");
    void loadSavedReplays();
  }, [loadSavedReplays]);

  function start() {
    setError("");
    setCloudError("");
    setCloudMessage("");
    recordedBlobRef.current = null;
    if (typeof MediaRecorder === "undefined") {
      setError("Local recording is not supported by this browser.");
      return;
    }
    const programVideoTracks = program?.getVideoTracks().filter(track => track.readyState === "live") ?? [];
    const videoTracks = screen?.getVideoTracks().filter(track => track.readyState === "live") ?? [];
    const cameraTracks = av?.getVideoTracks().filter(track => track.readyState === "live") ?? [];
    const audioTracks = program
      ? program.getAudioTracks().filter(track => track.readyState === "live")
      : av?.getAudioTracks().filter(track => track.readyState === "live") ?? [];
    const selectedVideo = programVideoTracks.length ? programVideoTracks : videoTracks.length ? videoTracks : cameraTracks;
    if (!selectedVideo.length) {
      setError("Start screen capture or camera capture before recording.");
      return;
    }
    const combined = new MediaStream([...selectedVideo, ...audioTracks]);
    const candidates = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    const selectedMime = candidates.find(type => MediaRecorder.isTypeSupported(type));
    let recorder: MediaRecorder;
    try {
      recorder = selectedMime ? new MediaRecorder(combined, { mimeType: selectedMime }) : new MediaRecorder(combined);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to initialize local recording.");
      return;
    }
    chunksRef.current = [];
    setElapsedSeconds(0);
    setRecordedBytes(0);
    startedAtRef.current = Date.now();
    if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
    downloadUrlRef.current = null;
    setDownloadUrl("");
    setMimeType(recorder.mimeType || selectedMime || "video/webm");
    recorder.ondataavailable = event => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
        setRecordedBytes(total => total + event.data.size);
      }
    };
    const stopOnEnded = () => {
      if (recorder.state !== "inactive") recorder.stop();
    };
    const detachTrackListeners = () => {
      selectedVideo.forEach(track => track.removeEventListener("ended", stopOnEnded));
    };
    recorder.onerror = () => {
      setError("The browser reported a recording error. Check available storage and source permissions.");
      detachTrackListeners();
      if (recorder.state !== "inactive") {
        try { recorder.stop(); } catch { /* The browser may already have stopped it. */ }
      }
      setRecording(false);
    };
    recorder.onstop = () => {
      detachTrackListeners();
      if (startedAtRef.current !== null) setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
      startedAtRef.current = null;
      if (chunksRef.current.length) {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
        recordedBlobRef.current = blob;
        const url = URL.createObjectURL(blob);
        downloadUrlRef.current = url;
        setDownloadUrl(url);
      }
      setRecording(false);
    };
    selectedVideo.forEach(track => track.addEventListener("ended", stopOnEnded, { once: true }));
    recorderRef.current = recorder;
    try {
      recorder.start(1000);
      setRecording(true);
    } catch (cause) {
      detachTrackListeners();
      startedAtRef.current = null;
      setError(cause instanceof Error ? cause.message : "Unable to start local recording.");
    }
  }

  function stop() {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }

  async function savePrivateReplay() {
    const blob = recordedBlobRef.current;
    if (!gameWaveSupabase || !roomId || !userId || !isHost) {
      setCloudError("Only the authenticated host of an active GameWave room can save a private cloud replay.");
      return;
    }
    if (!blob) {
      setCloudError("Stop a recording before saving it to the private replay library.");
      return;
    }
    if (blob.size < 1 || blob.size > MAX_PRIVATE_REPLAY_BYTES) {
      setCloudError("This recording is " + formatBytes(blob.size) + ". Private replays are limited to 50 MB; download it locally instead.");
      return;
    }
    const baseMimeType = (blob.type || mimeType || "video/webm").split(";")[0].toLowerCase();
    if (baseMimeType !== "video/webm" && baseMimeType !== "video/mp4") {
      setCloudError("This browser produced an unsupported recording format. Use WebM or MP4.");
      return;
    }
    const duration = Math.max(1, Math.min(86400, Math.floor(elapsedSeconds)));
    const id = crypto.randomUUID();
    const extension = baseMimeType === "video/mp4" ? "mp4" : "webm";
    const storagePath = userId + "/" + id + "." + extension;
    const title = "GameWave replay · " + new Date().toLocaleString();

    setCloudSaving(true);
    setCloudError("");
    setCloudMessage("");
    const { error: metadataError } = await gameWaveSupabase
      .from("gamewave_recordings")
      .insert({
        id,
        room_id: roomId,
        host_user_id: userId,
        title,
        storage_path: storagePath,
        mime_type: baseMimeType,
        file_size_bytes: blob.size,
        duration_seconds: duration,
        status: "uploading",
      });
    if (metadataError) {
      setCloudSaving(false);
      setCloudError("The private replay record could not be created. Confirm that you are the room host and try again.");
      return;
    }

    const { error: uploadError } = await gameWaveSupabase.storage
      .from("gamewave-replays")
      .upload(storagePath, blob, { contentType: baseMimeType, cacheControl: "3600", upsert: false });
    if (uploadError) {
      await gameWaveSupabase.from("gamewave_recordings")
        .update({ status: "failed", updated_at: new Date().toISOString() })
        .eq("id", id).eq("host_user_id", userId);
      setCloudSaving(false);
      setCloudError("Private replay upload failed. You can retry recording or remove the incomplete replay entry.");
      await loadSavedReplays();
      return;
    }

    const { error: readyError } = await gameWaveSupabase.from("gamewave_recordings")
      .update({ status: "ready", updated_at: new Date().toISOString() })
      .eq("id", id).eq("host_user_id", userId);
    if (readyError) {
      const { data: confirmation } = await gameWaveSupabase.from("gamewave_recordings")
        .select("status").eq("id", id).eq("host_user_id", userId).maybeSingle();
      if (confirmation?.status !== "ready") {
        await gameWaveSupabase.from("gamewave_recordings")
          .update({ status: "failed", updated_at: new Date().toISOString() })
          .eq("id", id).eq("host_user_id", userId);
        setCloudSaving(false);
        setCloudError("The video uploaded, but TIKORA could not confirm its ready status. Remove the incomplete entry or retry after checking the connection.");
        await loadSavedReplays();
        return;
      }
    }

    setCloudSaving(false);
    setCloudMessage("Private replay saved. Only you, the room host, can view or play it.");
    await loadSavedReplays();
  }

  async function playPrivateReplay(replay: SavedReplay) {
    if (!gameWaveSupabase || replay.status !== "ready" || replay.host_user_id !== userId) return;
    setCloudError("");
    const { data, error: signedError } = await gameWaveSupabase.storage
      .from("gamewave-replays")
      .createSignedUrl(replay.storage_path, SIGNED_REPLAY_URL_SECONDS);
    if (signedError || !data?.signedUrl) {
      setCloudError("A private playback link could not be created. Refresh the replay list and try again.");
      return;
    }
    setReplayPlayback({ id: replay.id, title: replay.title, url: data.signedUrl });
  }

  async function deletePrivateReplay(replay: SavedReplay) {
    if (!gameWaveSupabase || !userId || replay.host_user_id !== userId || cloudSaving) return;
    setCloudSaving(true);
    setCloudError("");
    const { error: storageError } = await gameWaveSupabase.storage.from("gamewave-replays").remove([replay.storage_path]);
    const missingObject = Boolean(storageError && (
      String((storageError as { statusCode?: string }).statusCode ?? "") === "404" ||
      /not found|does not exist/i.test(storageError.message)
    ));
    if (storageError && !missingObject) {
      setCloudSaving(false);
      setCloudError("The private video file could not be removed yet. The replay entry was preserved.");
      return;
    }
    const { error: rowError } = await gameWaveSupabase.from("gamewave_recordings")
      .delete().eq("id", replay.id).eq("host_user_id", userId);
    setCloudSaving(false);
    if (rowError) {
      setCloudError("The video was removed, but its metadata could not be deleted. Refresh and retry cleanup.");
    } else {
      if (replayPlayback?.id === replay.id) setReplayPlayback(null);
      setCloudMessage("Private replay deleted.");
    }
    await loadSavedReplays();
  }

  return <section aria-labelledby="local-recording-title" style={{ marginTop: 24, padding: 20, border: "1px solid var(--border, #334155)", borderRadius: 14 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
      <div>
        <h3 id="local-recording-title" style={{ margin: 0 }}>GameWave recording</h3>
        <p style={{ margin: "6px 0 0", opacity: 0.75 }}>This records a replay of the composed program stage; it is not a livestream and does not start or replace your live broadcast. Save a private replay to your TIKORA account when you host a GameWave room. Each cloud replay is limited to 50 MB and uses a private, expiring playback link.</p>
      </div>
      {recording
        ? <button type="button" onClick={stop} aria-label="Stop recording">Stop recording</button>
        : <button type="button" onClick={start} disabled={!program?.getVideoTracks().some(track => track.readyState === "live") && !screen?.getVideoTracks().some(track => track.readyState === "live") && !av?.getVideoTracks().some(track => track.readyState === "live")}>Start recording</button>}
    </div>
    <p role="status" aria-live="polite" style={{ marginBottom: 0 }}>{recording ? "Recording…" : downloadUrl ? "Recording ready to download or save privately." : "Not recording."} · {Math.floor(elapsedSeconds / 60).toString().padStart(2, "0")}:{(elapsedSeconds % 60).toString().padStart(2, "0")} · {formatBytes(recordedBytes)}</p>
    {error && <p role="alert">{error}</p>}
    {cloudError && <p role="alert">{cloudError}</p>}
    {cloudMessage && <p role="status">{cloudMessage}</p>}
    {downloadUrl && <p><a href={downloadUrl} download={"gamewave-recording-" + new Date().toISOString().replace(/[:.]/g, "-") + ((mimeType.split(";")[0] === "video/mp4") ? ".mp4" : ".webm")}>Download local recording ({mimeType})</a></p>}
    {downloadUrl && isHost && roomId && userId && <button type="button" onClick={() => void savePrivateReplay()} disabled={cloudSaving}>
      {cloudSaving ? "Saving private replay…" : "Save private replay to TIKORA"}
    </button>}
    {isHost && roomId && userId && <section aria-label="Private GameWave replays" style={{ marginTop: 16 }}>
      <h4>Private cloud replays</h4>
      {loadingReplays ? <p>Loading private replays…</p> : savedReplays.length === 0 ? <p>No saved replays for this room yet.</p> : savedReplays.map(replay => <div key={replay.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap", padding: "10px 0", borderTop: "1px solid var(--border, #334155)" }}>
        <div>
          <strong>{replay.title}</strong>
          <p style={{ margin: "4px 0 0", opacity: .72 }}>{formatBytes(replay.file_size_bytes)} · {Math.floor(replay.duration_seconds / 60)}:{String(replay.duration_seconds % 60).padStart(2, "0")} · {replay.status === "ready" ? "Private and ready" : "Incomplete upload"}</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {replay.status === "ready" && <button type="button" onClick={() => void playPrivateReplay(replay)}>Play</button>}
          <button type="button" onClick={() => void deletePrivateReplay(replay)} disabled={cloudSaving}>Delete</button>
        </div>
      </div>)}
      {replayPlayback && <div style={{ marginTop: 12 }}>
        <strong>{replayPlayback.title}</strong>
        <video controls playsInline preload="metadata" src={replayPlayback.url} style={{ display: "block", width: "100%", maxHeight: 320, marginTop: 8 }} />
        <button type="button" onClick={() => setReplayPlayback(null)}>Close playback</button>
        <p style={{ fontSize: 12, opacity: .7 }}>Private playback links expire after 15 minutes.</p>
      </div>}
    </section>}
  </section>;
}
