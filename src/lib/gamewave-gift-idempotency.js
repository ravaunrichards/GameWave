export function createOrReusePendingRoomGiftOperation(current, request, metadata, createKey) {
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

export function isDefinitiveRoomGiftRpcRejection(error) {
  if (!error || typeof error !== "object") return false;
  const item = error;
  const code = typeof item.code === "string" ? item.code : "";
  if (/^\d{5}$/.test(code) || /^PGRST\d{3,}$/i.test(code)) return true;
  const status = typeof item.status === "number" ? item.status : Number.NaN;
  return Number.isInteger(status) && status >= 400 && status < 500 && status !== 408 && status !== 429;
}
