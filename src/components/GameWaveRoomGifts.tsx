import { useEffect, useMemo, useRef, useState } from "react";
import { LoaderCircle, Send, Sparkles, X } from "lucide-react";
import { gameWaveSupabase } from "../lib/supabase";
import { createOrReusePendingRoomGiftOperation, isDefinitiveRoomGiftRpcRejection } from "../lib/gamewave-gift-idempotency.js";
import type { PendingRoomGiftOperation } from "../lib/gamewave-gift-idempotency.js";
import "./gamewave-gifts.css";

type Recipient = {
  user_id: string;
  role: "host" | "player" | "spectator";
  display_name: string;
  avatar_url: string | null;
};

type GiftAsset = {
  gift_id: string;
  asset_type: "2d" | "3d" | "cinematic" | "fullscreen";
  asset_url: string;
  preview_url: string | null;
};

type CatalogGift = {
  id: string;
  name: string;
  emoji: string;
  coin_cost: number;
  tier: string;
  category: string;
  display_order: number;
  animation_key: string;
  asset?: GiftAsset;
};

export type GameWaveGiftEvent = {
  id: string;
  room_id: string;
  sender_user_id: string;
  sender_display_name: string;
  recipient_user_id: string;
  recipient_display_name: string;
  gift_id: string;
  gift_name: string;
  gift_emoji: string;
  animation_key: string;
  gift_asset_type: GiftAsset["asset_type"] | null;
  gift_asset_url: string | null;
  quantity: number;
  coins_spent: number;
  combo_count: number;
  created_at: string;
};

type Props = {
  roomId: string;
  userId: string;
  visible: boolean;
  onClose: () => void;
  onBroadcastEvent?: (event: GameWaveGiftEvent) => void;
};

function safeAssetUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2000) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

function mediaKind(value: string | null): "video" | "image" | "unsupported" {
  if (!value) return "unsupported";
  const path = value.split("?")[0].split("#")[0].toLowerCase();
  if (/\.(mp4|webm)$/.test(path)) return "video";
  if (/\.(gif|webp|png|jpe?g|avif)$/.test(path)) return "image";
  return "unsupported";
}

async function loadAllGiftRows(table: "gifts" | "gift_assets"): Promise<Record<string, unknown>[]> {
  if (!gameWaveSupabase) throw new Error("TIKORA gift services are unavailable.");
  const pageSize = 500;
  const maximumRows = 10000;
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; from < maximumRows; from += pageSize) {
    const query = table === "gifts"
      ? gameWaveSupabase.from("gifts")
          .select("id,name,emoji,coin_cost,tier,category,display_order,animation_key")
          .eq("active", true)
          .order("display_order", { ascending: true })
      : gameWaveSupabase.from("gift_assets")
          .select("gift_id,asset_type,asset_url,preview_url")
          .eq("status", "published");
    const { data, error } = await query.range(from, from + pageSize - 1);
    if (error) throw error;
    const page = (Array.isArray(data) ? data : []) as Record<string, unknown>[];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
  throw new Error("The active TIKORA gift catalogue exceeded the safe pagination limit.");
}

function normalizeEvent(value: unknown): GameWaveGiftEvent | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== "string" || typeof item.room_id !== "string" ||
      typeof item.gift_name !== "string" || typeof item.sender_display_name !== "string" ||
      typeof item.recipient_display_name !== "string") return null;
  return {
    id: item.id,
    room_id: item.room_id,
    sender_user_id: String(item.sender_user_id ?? ""),
    sender_display_name: item.sender_display_name.slice(0, 80),
    recipient_user_id: String(item.recipient_user_id ?? ""),
    recipient_display_name: item.recipient_display_name.slice(0, 80),
    gift_id: String(item.gift_id ?? ""),
    gift_name: item.gift_name.slice(0, 80),
    gift_emoji: String(item.gift_emoji ?? "🎁").slice(0, 12),
    animation_key: String(item.animation_key ?? "gift-pop").slice(0, 80),
    gift_asset_type: ["2d","3d","cinematic","fullscreen"].includes(String(item.gift_asset_type))
      ? item.gift_asset_type as GiftAsset["asset_type"] : null,
    gift_asset_url: safeAssetUrl(item.gift_asset_url),
    quantity: Math.max(1, Math.min(100, Number(item.quantity) || 1)),
    coins_spent: Math.max(0, Number(item.coins_spent) || 0),
    combo_count: Math.max(1, Math.min(10000, Number(item.combo_count) || 1)),
    created_at: typeof item.created_at === "string" ? item.created_at : new Date().toISOString()
  };
}

export default function GameWaveRoomGifts({ roomId, userId, visible, onClose, onBroadcastEvent }: Props) {
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [catalog, setCatalog] = useState<CatalogGift[]>([]);
  const [recipientId, setRecipientId] = useState("");
  const [giftId, setGiftId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [activeEvent, setActiveEvent] = useState<GameWaveGiftEvent | null>(null);
  const [recentEvents, setRecentEvents] = useState<GameWaveGiftEvent[]>([]);
  const [pendingGiftOperation, setPendingGiftOperation] = useState<PendingRoomGiftOperation | null>(null);
  const pendingGiftOperationRef = useRef<PendingRoomGiftOperation | null>(null);
  const mountedRef = useRef(false);
  const pendingStorageKey = `tikora.gamewave.pending-room-gift.v1:${userId}:${roomId}`;

  useEffect(() => {
    pendingGiftOperationRef.current = null;
    setPendingGiftOperation(null);
    if (!userId || !roomId || typeof window === "undefined") return;
    try {
      const raw = window.sessionStorage.getItem(pendingStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PendingRoomGiftOperation>;
      if (parsed.userId !== userId || parsed.roomId !== roomId ||
          typeof parsed.idempotencyKey !== "string" || parsed.idempotencyKey.length < 16 ||
          typeof parsed.recipientId !== "string" || typeof parsed.giftId !== "string" ||
          !Number.isInteger(parsed.quantity) || (parsed.quantity ?? 0) < 1 || (parsed.quantity ?? 0) > 100 ||
          typeof parsed.giftName !== "string" || !Number.isFinite(parsed.unitCoinCost) ||
          typeof parsed.recipientDisplayName !== "string") {
        window.sessionStorage.removeItem(pendingStorageKey);
        return;
      }
      const restored = parsed as PendingRoomGiftOperation;
      pendingGiftOperationRef.current = restored;
      setPendingGiftOperation(restored);
    } catch {
      // Storage may be unavailable or contain malformed data; never block the gift tray.
    }
  }, [pendingStorageKey, roomId, userId]);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotice("");
    setRecipients([]);
    setCatalog([]);
    setRecipientId("");
    setGiftId("");
    setBalance(null);

    if (!gameWaveSupabase || !roomId || !userId) {
      setLoading(false);
      setNotice("Sign in and join a GameWave room to use room gifts.");
      return () => { active = false; };
    }

    void (async () => {
      try {
        const [recipientResult, giftRows, assetRows, walletResult] = await Promise.all([
          gameWaveSupabase!.rpc("gamewave_list_room_gift_recipients", { p_room_id: roomId }),
          loadAllGiftRows("gifts"),
          loadAllGiftRows("gift_assets"),
          gameWaveSupabase!.from("wallets")
            .select("coins")
            .eq("user_id", userId)
            .maybeSingle()
        ]);
        if (recipientResult.error) throw recipientResult.error;
        if (!active) return;

        const assetByGift = new Map<string, GiftAsset>();
        for (const raw of assetRows) {
          const item = raw as Record<string, unknown>;
          const assetUrl = safeAssetUrl(item.asset_url);
          if (!assetUrl || typeof item.gift_id !== "string") continue;
          if (!["2d","3d","cinematic","fullscreen"].includes(String(item.asset_type))) continue;
          if (!assetByGift.has(item.gift_id)) {
            assetByGift.set(item.gift_id, {
              gift_id: item.gift_id,
              asset_type: item.asset_type as GiftAsset["asset_type"],
              asset_url: assetUrl,
              preview_url: safeAssetUrl(item.preview_url)
            });
          }
        }

        const members = (Array.isArray(recipientResult.data) ? recipientResult.data : []) as Recipient[];
        const gifts = giftRows.map(raw => {
          const item = raw as Record<string, unknown>;
          return {
            id: String(item.id),
            name: String(item.name),
            emoji: String(item.emoji ?? "🎁"),
            coin_cost: Math.max(1, Number(item.coin_cost) || 1),
            tier: String(item.tier ?? "Standard"),
            category: String(item.category ?? "Featured"),
            display_order: Number(item.display_order) || 0,
            animation_key: String(item.animation_key ?? "gift-pop"),
            asset: assetByGift.get(String(item.id))
          } satisfies CatalogGift;
        });

        const eligibleRecipients = members.filter(item => item.user_id !== userId);
        setRecipients(eligibleRecipients);
        setCatalog(gifts);
        const pending = pendingGiftOperationRef.current;
        if (pending && pending.userId === userId && pending.roomId === roomId &&
            eligibleRecipients.some(item => item.user_id === pending.recipientId) &&
            gifts.some(item => item.id === pending.giftId)) {
          setRecipientId(pending.recipientId);
          setGiftId(pending.giftId);
          setQuantity(pending.quantity);
        } else {
          setRecipientId(eligibleRecipients[0]?.user_id ?? "");
          setGiftId(gifts[0]?.id ?? "");
        }
        setBalance(walletResult.error ? null : Number(walletResult.data?.coins ?? 0));
        setLoading(false);
      } catch (error) {
        if (!active) return;
        setNotice(error instanceof Error ? error.message : "Could not load the GameWave gift catalogue.");
        setLoading(false);
      }
    })();

    const channel = gameWaveSupabase.channel("gamewave-room-gifts:" + roomId)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "gamewave_room_gift_events",
        filter: "room_id=eq." + roomId
      }, payload => {
        const event = normalizeEvent(payload.new);
        if (!event || event.room_id !== roomId) return;
        setActiveEvent(event);
        onBroadcastEvent?.(event);
        setRecentEvents(previous => [event, ...previous.filter(item => item.id !== event.id)].slice(0, 8));
      })
      .subscribe();

    void gameWaveSupabase.from("gamewave_room_gift_events")
      .select("id,room_id,sender_user_id,sender_display_name,recipient_user_id,recipient_display_name,gift_id,gift_name,gift_emoji,animation_key,gift_asset_type,gift_asset_url,quantity,coins_spent,combo_count,created_at")
      .eq("room_id", roomId)
      .order("created_at", { ascending: false })
      .limit(8)
      .then(({ data }) => {
        if (!active || !Array.isArray(data)) return;
        const items = data.map(normalizeEvent).filter((item): item is GameWaveGiftEvent => Boolean(item));
        setRecentEvents(previous => {
          const merged = new Map<string, GameWaveGiftEvent>();
          for (const item of [...previous, ...items]) merged.set(item.id, item);
          return [...merged.values()].sort((a,b) => Date.parse(b.created_at)-Date.parse(a.created_at)).slice(0,8);
        });
      });

    return () => {
      active = false;
      void gameWaveSupabase?.removeChannel(channel);
    };
  }, [roomId, userId, onBroadcastEvent]);

  useEffect(() => {
    if (!activeEvent) return;
    const timer = window.setTimeout(() => setActiveEvent(null), 6200);
    return () => window.clearTimeout(timer);
  }, [activeEvent]);

  const selectedGift = useMemo(() => catalog.find(item => item.id === giftId) ?? null, [catalog, giftId]);
  const filteredGifts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return catalog.filter(item => !term || (item.name + " " + item.category + " " + item.tier).toLowerCase().includes(term)).slice(0, 100);
  }, [catalog, search]);
  const total = (selectedGift?.coin_cost ?? 0) * quantity;

  async function sendGift() {
    if (!gameWaveSupabase || !roomId || !userId || sending || loading) return;
    const pending = pendingGiftOperationRef.current;
    const operationGift = pending
      ? catalog.find(item => item.id === pending.giftId) ?? {
          id: pending.giftId, name: pending.giftName, emoji: "🎁", coin_cost: pending.unitCoinCost,
          tier: "Pending", category: "Pending", display_order: 0, animation_key: "gift-pop",
        }
      : selectedGift;
    const operationRecipient = pending
      ? recipients.find(item => item.user_id === pending.recipientId) ?? {
          user_id: pending.recipientId, role: "spectator" as const,
          display_name: pending.recipientDisplayName, avatar_url: null,
        }
      : recipients.find(item => item.user_id === recipientId) ?? null;
    if (!operationGift || !operationRecipient) {
      setNotice("Choose a connected room member and a gift before sending.");
      return;
    }

    setSending(true);
    setNotice("");
    let operation: PendingRoomGiftOperation | null = pending;
    try {
      if (!operation) {
        operation = createOrReusePendingRoomGiftOperation(
          null,
          { roomId, userId, recipientId: operationRecipient.user_id, giftId: operationGift.id, quantity },
          { giftName: operationGift.name, unitCoinCost: operationGift.coin_cost, recipientDisplayName: operationRecipient.display_name },
          () => crypto.randomUUID(),
        );
        pendingGiftOperationRef.current = operation;
        setPendingGiftOperation(operation);
        try {
          window.sessionStorage.setItem(pendingStorageKey, JSON.stringify(operation));
        } catch {
          // In-memory retry safety still applies if browser storage is unavailable.
        }
      } else {
        setRecipientId(operation.recipientId);
        setGiftId(operation.giftId);
        setQuantity(operation.quantity);
      }

      const { data, error } = await gameWaveSupabase.rpc("gamewave_send_room_gift", {
        p_room_id: operation.roomId,
        p_recipient_user_id: operation.recipientId,
        p_gift_id: operation.giftId,
        p_quantity: operation.quantity,
        p_idempotency_key: operation.idempotencyKey
      });
      if (error) {
        if (isDefinitiveRoomGiftRpcRejection(error)) {
          pendingGiftOperationRef.current = null;
          setPendingGiftOperation(null);
          try { window.sessionStorage.removeItem(pendingStorageKey); } catch { /* non-fatal */ }
        }
        throw error;
      }

      const result = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
      if (!result || typeof result.event_id !== "string" || !Number.isFinite(Number(result.coins_remaining))) {
        throw new Error("TIKORA did not confirm the gift transaction. Retry confirmation to safely reuse the same transaction key.");
      }

      setBalance(Number(result.coins_remaining));
      setNotice(`Sent ${operation.giftName} × ${operation.quantity} · ${Number(result.coins_spent).toLocaleString()} coins`);
      pendingGiftOperationRef.current = null;
      setPendingGiftOperation(null);
      try { window.sessionStorage.removeItem(pendingStorageKey); } catch { /* non-fatal */ }
    } catch (error) {
      const message = error instanceof Error ? error.message : "The gift could not be confirmed.";
      setNotice(pendingGiftOperationRef.current
        ? message + " The transaction may already have completed. Retry confirmation to reuse the original key safely."
        : message + " No charge was committed by the server response.");
    } finally {
      if (mountedRef.current) setSending(false);
    }
  }

  const effectUrl = safeAssetUrl(activeEvent?.gift_asset_url);
  const effectKind = mediaKind(effectUrl);

  return <>
    {activeEvent && <aside className="gamewave-gift-effect" role="status" aria-live="polite">
      <div className="gamewave-gift-effect-spark"><Sparkles size={18}/></div>
      <div className="gamewave-gift-effect-art">
        {effectUrl && effectKind === "video"
          ? <video key={activeEvent.id} src={effectUrl} autoPlay muted playsInline preload="auto"/>
          : effectUrl && effectKind === "image"
            ? <img src={effectUrl} alt=""/>
            : <span>{activeEvent.gift_emoji}</span>}
      </div>
      <div className="gamewave-gift-effect-copy">
        <small>{activeEvent.sender_display_name} sent a gift to {activeEvent.recipient_display_name}</small>
        <b>{activeEvent.gift_name}{activeEvent.quantity > 1 ? " × " + activeEvent.quantity : ""}</b>
        {activeEvent.combo_count > 1 && <span>COMBO × {activeEvent.combo_count}</span>}
      </div>
    </aside>}

    {visible && <section className="gamewave-gift-panel" aria-label="GameWave room gifts">
      <header className="gamewave-gift-header">
        <div><span className="eyebrow">GAMEWAVE · ROOM GIFTS</span><h3>Send a gift</h3><small>{balance === null ? "Wallet balance unavailable" : balance.toLocaleString() + " TIKORA coins"}</small></div>
        <button type="button" className="gamewave-gift-close" onClick={onClose} aria-label="Close gifts"><X size={17}/></button>
      </header>
      {loading ? <div className="gamewave-gift-loading"><LoaderCircle size={18}/> Loading gifts and room members…</div> : <>
        <label className="gamewave-gift-field"><span>Send to</span><select value={recipientId} onChange={event => setRecipientId(event.target.value)} disabled={!recipients.length || sending || Boolean(pendingGiftOperation)}>
          {recipients.length ? recipients.map(item => <option key={item.user_id} value={item.user_id}>{item.display_name} · {item.role}</option>) : <option value="">No other connected participants</option>}
        </select></label>
        <label className="gamewave-gift-field"><span>Find a gift</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search gift catalogue…" maxLength={80} disabled={Boolean(pendingGiftOperation)}/></label>
        <div className="gamewave-gift-catalogue">
          {filteredGifts.map(item => {
            const preview = safeAssetUrl(item.asset?.preview_url || item.asset?.asset_url);
            return <button type="button" key={item.id} className={giftId === item.id ? "gamewave-gift-card selected" : "gamewave-gift-card"} onClick={() => setGiftId(item.id)} disabled={Boolean(pendingGiftOperation)}>
              <span className="gamewave-gift-card-art">{preview && mediaKind(preview) === "image" ? <img src={preview} alt="" loading="lazy"/> : item.emoji}</span>
              <b>{item.name}</b><small>{item.coin_cost.toLocaleString()} coins</small>
            </button>;
          })}
          {!filteredGifts.length && <div className="gamewave-gift-empty">No gifts match this search.</div>}
        </div>
        <div className="gamewave-gift-footer">
          <label className="gamewave-gift-field"><span>Quantity</span><select value={quantity} onChange={event => setQuantity(Math.max(1,Math.min(100,Number(event.target.value)||1)))} disabled={sending || Boolean(pendingGiftOperation)}>
            {[1,5,10,20,50,100].map(value => <option value={value} key={value}>{value}×</option>)}
          </select></label>
          <div className="gamewave-gift-total"><span>Total</span><b>{total.toLocaleString()} coins</b></div>
          <button type="button" className="gamewave-gift-send" disabled={sending || loading || (pendingGiftOperation ? pendingGiftOperation.userId !== userId || pendingGiftOperation.roomId !== roomId : !recipients.length || !selectedGift || !recipientId || balance === null || total > balance)} onClick={() => void sendGift()}>
            {sending ? <LoaderCircle size={15}/> : <Send size={15}/>} {sending ? "Processing securely…" : pendingGiftOperation ? "Retry gift confirmation" : "Send gift"}
          </button>
          {balance !== null && selectedGift && total > balance && <small className="gamewave-gift-notice" role="status">Insufficient TIKORA coins for this gift quantity.</small>}
          {pendingGiftOperation && <small className="gamewave-gift-notice" role="status">A previous gift is awaiting confirmation. Retry sends the same request using the same idempotency key, preventing a duplicate coin charge.</small>}
          {notice && <small className="gamewave-gift-notice" role="status" aria-live="polite">{notice}</small>}
          <small className="gamewave-gift-disclosure">Uses your existing TIKORA coin wallet. Gift coins are not cash or a guaranteed creator payout.</small>
        </div>
      </>}
      {!loading && recentEvents.length > 0 && <footer className="gamewave-gift-recent"><b>Recent room gifts</b>{recentEvents.slice(0,3).map(event => <span key={event.id}>{event.gift_emoji} {event.sender_display_name} → {event.recipient_display_name}</span>)}</footer>}
    </section>}
  </>;
}
