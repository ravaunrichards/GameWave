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

export declare function createOrReusePendingRoomGiftOperation(
  current: PendingRoomGiftOperation | null,
  request: RoomGiftOperationRequest,
  metadata: Pick<PendingRoomGiftOperation, "giftName" | "unitCoinCost" | "recipientDisplayName">,
  createKey: () => string,
): PendingRoomGiftOperation;
export declare function isDefinitiveRoomGiftRpcRejection(error: unknown): boolean;
