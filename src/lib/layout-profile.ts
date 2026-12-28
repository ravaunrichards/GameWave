export type LayoutTile = "game" | "camera" | "chat" | "players";
export type LayoutPlacement = { x: number; y: number; width: number; height: number };
export type LayoutProfile = {
  name: string;
  preset: "gameplay" | "pip" | "split" | "community" | string;
  tiles: LayoutTile[];
  hidden: LayoutTile[];
  placements?: Partial<Record<LayoutTile, LayoutPlacement>>;
};

export const activeLayoutStorageKey = "gamewave.active-layout-profile.v1";
export const layoutProfileEvent = "gamewave:layout-profile-change";

const fallbackProfile: LayoutProfile = {
  name: "Immersive",
  preset: "immersive",
  tiles: ["game", "camera", "chat", "players"],
  hidden: ["camera", "chat", "players"]
};

const allowedTiles: LayoutTile[] = ["game", "camera", "chat", "players"];

function isPlacement(value: unknown, tile: LayoutTile): value is LayoutPlacement {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<LayoutPlacement>;
  const minWidth = tile === "game" ? 40 : 10;
  const minHeight = tile === "game" ? 40 : 10;
  return [item.x, item.y, item.width, item.height].every(number => typeof number === "number" && Number.isFinite(number))
    && (item.x as number) >= 0
    && (item.y as number) >= 0
    && (item.width as number) >= minWidth
    && (item.height as number) >= minHeight
    && (item.x as number) + (item.width as number) <= 100
    && (item.y as number) + (item.height as number) <= 100;
}

export function isLayoutProfile(value: unknown): value is LayoutProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Partial<LayoutProfile>;
  if (typeof profile.name !== "string" || typeof profile.preset !== "string"
    || !Array.isArray(profile.tiles) || !Array.isArray(profile.hidden)
    || !profile.tiles.every(tile => allowedTiles.includes(tile))
    || !profile.hidden.every(tile => allowedTiles.includes(tile))
    || !profile.tiles.includes("game")
    || new Set(profile.tiles).size !== profile.tiles.length) return false;
  if (profile.placements === undefined) return true;
  if (!profile.placements || typeof profile.placements !== "object" || Array.isArray(profile.placements)) return false;
  return Object.entries(profile.placements).every(([tile, placement]) =>
    allowedTiles.includes(tile as LayoutTile) && isPlacement(placement, tile as LayoutTile));
}

export function readActiveLayoutProfile(): LayoutProfile {
  try {
    const raw = localStorage.getItem(activeLayoutStorageKey);
    if (!raw) return fallbackProfile;
    const parsed: unknown = JSON.parse(raw);
    return isLayoutProfile(parsed) ? parsed : fallbackProfile;
  } catch {
    return fallbackProfile;
  }
}

export function publishLayoutProfile(profile: LayoutProfile): void {
  if (!isLayoutProfile(profile)) return;
  try {
    localStorage.setItem(activeLayoutStorageKey, JSON.stringify(profile));
  } catch {
    // The in-memory event still updates the running compositor if storage is blocked.
  }
  window.dispatchEvent(new CustomEvent<LayoutProfile>(layoutProfileEvent, { detail: profile }));
}
