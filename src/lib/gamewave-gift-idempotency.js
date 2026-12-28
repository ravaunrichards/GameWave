export type RoomGiftOperationRequest = {
  roomId: string;
  userId: string;
  recipientId: string;
  giftId: string;
  quantity: number;
};

export type PendingRoomGiftOperation = RoomGiftOperationRequest & {
  idempotencyKey: string;
  giftName: string;
  unitCoinCost: number;
  recipientDisplayName: string;
};

export function createOrReusePendingRoomGiftOperation(
  current: PendingRoomGiftOperation | null,
  request: RoomGiftOperationRequest,
  metadata: Pick<PendingRoomGiftOperation, "giftName" | "unitCoinCost" | "recipientDisplayName">,
  createKey: () => string,
): PendingRoomGiftOperation {
  if (current) {
    const sameRequest = current.roomId === request.roomId
      && current.userId === request.userId
      && current.recipientId === request.recipientId
      && current.giftId === request.giftId
      && current.quantity === request.quantity;
    if (!sameRequest) {
      throw new Error("A previous room gift is awaiting confirmation. Retry that exact gift before starting another.");
    }
    return current;
  }
  const idempotencyKey = createKey();
  if (typeof idempotencyKey !== "string" || idempotencyKey.length < 16 || idempotencyKey.length > 100) {
    throw new Error("A secure gift idempotency key could not be created.");
  }
  return { ...request, ...metadata, idempotencyKey };
}

export function isDefinitiveRoomGiftRpcRejection(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const item = error as { code?: unknown; status?: unknown };
  const code = typeof item.code === "string" ? item.code : "";
  if (/^\d{5}$/.test(code) || /^PGRST\d{3,}$/i.test(code)) return true;
  const status = typeof item.status === "number" ? item.status : Number.NaN;
  return Number.isInteger(status) && status >= 400 && status < 500 && status !== 408 && status !== 429;
}
