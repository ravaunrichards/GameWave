export type BroadcastAction = "prepare" | "status" | "end";

export function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function isBroadcastAction(value: unknown): value is BroadcastAction {
  return value === "prepare" || value === "status" || value === "end";
}
