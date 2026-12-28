import type { PendingRoomGiftOperation, RoomGiftOperationRequest } from "./gamewave-gift-idempotency.js";
export type { PendingRoomGiftOperation, RoomGiftOperationRequest };
export declare function createOrReusePendingRoomGiftOperation(
  current: PendingRoomGiftOperation | null,
  request: RoomGiftOperationRequest,
  metadata: Pick<PendingRoomGiftOperation, "giftName" | "unitCoinCost" | "recipientDisplayName">,
  createKey: () => string,
): PendingRoomGiftOperation;
export declare function isDefinitiveRoomGiftRpcRejection(error: unknown): boolean;
