import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { gameWaveSupabase } from "../lib/supabase";

type PermissionKey = "allow_camera" | "allow_microphone" | "allow_screen_share" | "allow_game_input" | "allow_chat";
type Permissions = Record<PermissionKey, boolean>;
const keys: { key: PermissionKey; label: string; description: string }[] = [
  { key: "allow_camera", label: "Camera", description: "Publish guest camera video" },
  { key: "allow_microphone", label: "Microphone", description: "Publish guest microphone audio" },
  { key: "allow_screen_share", label: "Screen share", description: "Publish a selected screen or window" },
  { key: "allow_game_input", label: "Game input", description: "Send permitted multiplayer controls" },
  { key: "allow_chat", label: "Room chat", description: "Send messages to this GameWave room" }
];

export default function GuestMediaPermissions({ roomId, targetUserId, role }: {
  roomId: string; targetUserId: string; role: string;
}) {
  const [permissions, setPermissions] = useState<Permissions>({
    allow_camera: false,
    allow_microphone: false,
    allow_screen_share: false,
    allow_game_input: role === "player",
    allow_chat: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setMessage("");
    if (!gameWaveSupabase) {
      setLoading(false);
      setMessage("TIKORA connection unavailable.");
      return;
    }
    void gameWaveSupabase.from("gamewave_room_media_permissions")
      .select("allow_camera,allow_microphone,allow_screen_share,allow_game_input,allow_chat")
      .eq("room_id", roomId)
      .eq("user_id", targetUserId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setMessage("Could not load permissions: " + error.message);
        else if (data) setPermissions({
          allow_camera: data.allow_camera === true,
          allow_microphone: data.allow_microphone === true,
          allow_screen_share: data.allow_screen_share === true,
          allow_game_input: role === "player" && data.allow_game_input === true,
          allow_chat: data.allow_chat !== false
        });
        else setPermissions({
          allow_camera: false,
          allow_microphone: false,
          allow_screen_share: false,
          allow_game_input: role === "player",
          allow_chat: true
        });
        setLoading(false);
      });
    return () => { active = false; };
  }, [roomId, role, targetUserId, gameWaveSupabase]);

  async function change(key: PermissionKey, checked: boolean) {
    if (!gameWaveSupabase || saving || loading) return;
    const next = { ...permissions, [key]: key === "allow_game_input" && role !== "player" ? false : checked };
    setSaving(true);
    setMessage("");
    try {
      if (key === "allow_chat") {
        const { error } = await gameWaveSupabase.rpc("gamewave_set_room_chat_permission", {
          p_room_id: roomId,
          p_target_user_id: targetUserId,
          p_allow_chat: next.allow_chat
        });
        if (error) throw error;
        setPermissions(next);
        setMessage(next.allow_chat ? "Room chat access restored." : "This participant can no longer send room chat messages.");
        return;
      }

      const { error } = await gameWaveSupabase.rpc("gamewave_set_room_media_permissions", {
        p_room_id: roomId,
        p_target_user_id: targetUserId,
        p_allow_camera: next.allow_camera,
        p_allow_microphone: next.allow_microphone,
        p_allow_screen_share: next.allow_screen_share,
        p_allow_game_input: next.allow_game_input
      });
      if (error) throw error;
      setPermissions(next);
      const { data, error: syncError } = await gameWaveSupabase.functions.invoke("gamewave-broadcast", {
        body: { action: "sync_member_permissions", roomId, targetUserId }
      });
      if (syncError) {
        setMessage("Permission saved. LiveKit will enforce it on the participant's next connection; immediate sync could not be confirmed.");
      } else if (data?.updated === true) {
        setMessage("Permission saved and applied on the LiveKit server. Revoked sources are blocked immediately; newly granted sources require the participant to reconnect so their client receives the updated source list.");
      } else {
        setMessage("Permission saved. It will apply when the participant next connects.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update this participant's permissions.");
    } finally {
      setSaving(false);
    }
  }

  return <fieldset className="guest-permission-controls" disabled={loading || saving}>
    <legend><ShieldCheck size={13}/> Host permissions · {role}</legend>
    {keys.map(({ key, label, description }) => <label key={key} className="guest-permission-toggle">
      <span><b>{label}</b><small>{description}</small></span>
      <input type="checkbox" checked={permissions[key]} disabled={key === "allow_game_input" && role !== "player"} onChange={event => void change(key, event.target.checked)}/>
    </label>)}
    <small className="guest-permission-status" role="status" aria-live="polite">{loading ? "Loading participant permissions…" : saving ? "Applying permission change…" : message || "Unselected media permissions are denied."}</small>
  </fieldset>;
}
