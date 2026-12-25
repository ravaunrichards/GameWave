export type GameWaveRoomRole = "host" | "player" | "spectator";
export type GameWaveRoomVisibility = "private" | "unlisted" | "public";

export interface CreateRoomInput {
  name: string;
  gameKey: string;
  visibility?: GameWaveRoomVisibility;
  maxPlayers?: number;
  spectatorLimit?: number;
}

export interface GameWaveRpcClient {
  rpc<T = unknown>(functionName: string, args: Record<string, unknown>): Promise<{
    data: T | null;
    error: { message: string; code?: string } | null;
  }>;
}

function requireData<T>(result: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null) throw new Error("GameWave backend returned an empty response.");
  return result.data;
}

export async function createRoom(client: GameWaveRpcClient, input: CreateRoomInput): Promise<string> {
  const roomId = requireData(await client.rpc<string>("gamewave_create_room", {
    p_name: input.name.trim(),
    p_game_key: input.gameKey,
    p_visibility: input.visibility ?? "private",
    p_max_players: input.maxPlayers ?? 4,
    p_spectator_limit: input.spectatorLimit ?? 20
  }));
  return roomId;
}

export async function joinPublicRoom(client: GameWaveRpcClient, roomId: string, role: Exclude<GameWaveRoomRole, "host"> = "player"): Promise<void> {
  const result = await client.rpc<null>("gamewave_join_public_room", { p_room_id: roomId, p_role: role });
  if (result.error) throw new Error(result.error.message);
}

export async function createRoomInvite(
  client: GameWaveRpcClient,
  roomId: string,
  role: Exclude<GameWaveRoomRole, "host"> = "player",
  expiresInSeconds = 3600,
  maxUses = 1
): Promise<string> {
  return requireData(await client.rpc<string>("gamewave_create_invite", {
    p_room_id: roomId,
    p_role: role,
    p_expires_in_seconds: expiresInSeconds,
    p_max_uses: maxUses
  }));
}

export async function redeemRoomInvite(client: GameWaveRpcClient, token: string): Promise<string> {
  return requireData(await client.rpc<string>("gamewave_redeem_invite", { p_token: token }));
}

export async function startRoomSession(client: GameWaveRpcClient, roomId: string): Promise<string> {
  return requireData(await client.rpc<string>("gamewave_start_session", { p_room_id: roomId }));
}
