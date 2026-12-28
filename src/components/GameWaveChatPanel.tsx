import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, Send, ShieldCheck, Trash2, Wifi, WifiOff } from "lucide-react";
import { gameWaveSupabase } from "../lib/supabase";

type RoomChatMessage = {
  id: string;
  room_id: string;
  sender_user_id: string;
  sender_display_name: string;
  body: string;
  created_at: string;
};

export type GameWaveProgramChatMessage = Pick<RoomChatMessage, "id" | "sender_display_name" | "body" | "created_at">;

type Props = {
  roomId: string;
  userId: string;
  isHost: boolean;
  compact?: boolean;
  onMessagesChange?: (messages: GameWaveProgramChatMessage[]) => void;
};

function normalizeMessage(value: unknown): RoomChatMessage | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || typeof row.room_id !== "string" ||
      typeof row.sender_user_id !== "string" || typeof row.body !== "string" ||
      typeof row.created_at !== "string") return null;
  return {
    id: row.id,
    room_id: row.room_id,
    sender_user_id: row.sender_user_id,
    sender_display_name: typeof row.sender_display_name === "string" && row.sender_display_name.trim()
      ? row.sender_display_name.trim().slice(0, 80) : "Player",
    body: row.body.slice(0, 500),
    created_at: row.created_at
  };
}

function errorText(error: unknown): string {
  const value = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const message = typeof value.message === "string" ? value.message : "";
  if (/chat_rate_limited/i.test(message)) return "You’re sending messages too quickly. Wait a few seconds.";
  if (/room_chat_permission_denied/i.test(message)) return "The host has disabled your chat access.";
  if (/active_gamewave_room_membership_required/i.test(message)) return "Join the active room before using chat.";
  return message || "Chat is temporarily unavailable.";
}

export default function GameWaveChatPanel({ roomId, userId, isHost, compact = false, onMessagesChange }: Props) {
  const [messages, setMessages] = useState<RoomChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [notice, setNotice] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    setMessages([]);
    setLoading(true);
    setNotice("");
    if (!gameWaveSupabase) {
      setLoading(false);
      setNotice("TIKORA connection unavailable. Sign in to use room chat.");
      return () => { mountedRef.current = false; };
    }

    let active = true;
    const client = gameWaveSupabase;
    const addMessage = (raw: unknown) => {
      const message = normalizeMessage(raw);
      if (!message || message.room_id !== roomId || !active) return;
      setMessages(previous => {
        const next = previous.filter(item => item.id !== message.id);
        next.push(message);
        next.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
        return next.slice(-80);
      });
    };
    const channel = client.channel("gamewave-room-chat:" + roomId)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "gamewave_room_chat_messages",
        filter: "room_id=eq." + roomId
      }, payload => addMessage(payload.new))
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "gamewave_room_chat_messages",
        filter: "room_id=eq." + roomId
      }, payload => {
        const updated = payload.new as { id?: string; moderated_at?: string | null } | null;
        if (updated?.id && updated.moderated_at) {
          setMessages(previous => previous.filter(item => item.id !== updated.id));
        } else if (payload.new) {
          addMessage(payload.new);
        }
      })
      .subscribe(status => {
        if (!active) return;
        setConnected(status === "SUBSCRIBED");
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setNotice("Live updates disconnected. Reconnecting…");
        } else if (status === "SUBSCRIBED") {
          setNotice("");
        }
      });

    void (async () => {
      try {
        const { data, error } = await client
          .from("gamewave_room_chat_messages")
          .select("id,room_id,sender_user_id,sender_display_name,body,created_at")
          .eq("room_id", roomId)
          .is("moderated_at", null)
          .order("created_at", { ascending: false })
          .limit(60);
        if (error) throw error;
        if (!active) return;
        const rows = (Array.isArray(data) ? data : [])
          .map(normalizeMessage)
          .filter((item): item is RoomChatMessage => Boolean(item))
          .reverse();
        setMessages(previous => {
          const byId = new Map<string, RoomChatMessage>();
          for (const item of [...previous, ...rows]) byId.set(item.id, item);
          return [...byId.values()]
            .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
            .slice(-80);
        });
        setLoading(false);
      } catch (error) {
        if (!active) return;
        setNotice(errorText(error));
        setLoading(false);
      }
    })();

    return () => {
      active = false;
      mountedRef.current = false;
      setConnected(false);
      void client.removeChannel(channel);
    };
  }, [roomId, userId]);

  useEffect(() => {
    onMessagesChange?.(messages.slice(-40).map(({ id, sender_display_name, body, created_at }) => ({
      id, sender_display_name, body, created_at,
    })));
  }, [messages, onMessagesChange]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || body.length > 500 || sending || !gameWaveSupabase) return;
    setSending(true);
    setNotice("");
    try {
      const { data, error } = await gameWaveSupabase.rpc("gamewave_send_room_chat_message", {
        p_room_id: roomId,
        p_body: body
      });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      if (row) {
        const message = normalizeMessage(row);
        if (message) setMessages(previous => previous.some(item => item.id === message.id)
          ? previous : [...previous, message].slice(-80));
      }
      setDraft("");
    } catch (error) {
      setNotice(errorText(error));
    } finally {
      if (mountedRef.current) setSending(false);
    }
  }

  async function moderate(messageId: string) {
    if (!isHost || !gameWaveSupabase) return;
    try {
      const { error } = await gameWaveSupabase.rpc("gamewave_moderate_room_chat_message", {
        p_room_id: roomId,
        p_message_id: messageId
      });
      if (error) throw error;
      setMessages(previous => previous.filter(item => item.id !== messageId));
    } catch (error) {
      setNotice(errorText(error));
    }
  }

  return <section className={compact ? "gamewave-chat-panel gamewave-chat-compact" : "gamewave-chat-panel"} aria-label="GameWave room chat">
    <header className="gamewave-chat-header">
      <div className="gamewave-chat-heading">
        <span className="gamewave-chat-icon"><MessageCircle size={16}/></span>
        <div><b>ROOM CHAT</b><small>Members in this GameWave room</small></div>
      </div>
      <span className={connected ? "gamewave-chat-live" : "gamewave-chat-offline"} title={connected ? "Realtime connected" : "Connecting to realtime"}>
        {connected ? <Wifi size={13}/> : <WifiOff size={13}/>}
        {connected ? "LIVE" : "CONNECTING"}
      </span>
    </header>

    <div className="gamewave-chat-messages" ref={listRef} role="log" aria-live="polite" aria-relevant="additions text">
      {loading && <div className="gamewave-chat-empty">Loading room messages…</div>}
      {!loading && messages.length === 0 && <div className="gamewave-chat-empty"><MessageCircle size={23}/><b>Start the conversation</b><span>Chat with the players and spectators in this room.</span></div>}
      {messages.map(message => <article className={message.sender_user_id === userId ? "gamewave-chat-message own" : "gamewave-chat-message"} key={message.id}>
        <div className="gamewave-chat-message-meta">
          <b>{message.sender_display_name}</b>
          <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
          {isHost && <button type="button" onClick={() => void moderate(message.id)} aria-label="Remove chat message" title="Remove message"><Trash2 size={12}/></button>}
        </div>
        <p>{message.body}</p>
      </article>)}
      <div ref={bottomRef}/>
    </div>

    {notice && <div className="gamewave-chat-notice" role="status" aria-live="polite">{notice}</div>}
    <form className="gamewave-chat-compose" onSubmit={send}>
      <label className="sr-only" htmlFor={"gamewave-chat-input-" + roomId}>Message to room</label>
      <input
        id={"gamewave-chat-input-" + roomId}
        value={draft}
        onChange={event => setDraft(event.target.value.slice(0, 500))}
        maxLength={500}
        placeholder="Message your room…"
        disabled={loading || sending || !userId}
        autoComplete="off"
      />
      <button type="submit" disabled={loading || sending || !draft.trim()} aria-label="Send room message">
        <Send size={15}/>
      </button>
    </form>
    <footer className="gamewave-chat-footer">
      <span>500 characters max · rate limited</span>
      {isHost && <span><ShieldCheck size={11}/> Host moderation enabled</span>}
    </footer>
  </section>;
}
