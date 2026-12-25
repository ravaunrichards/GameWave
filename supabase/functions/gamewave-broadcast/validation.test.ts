import { assertEquals } from "jsr:@std/assert@1";
import { isBroadcastAction, isUuid } from "./validation.ts";

Deno.test("accepts canonical UUIDs and rejects malformed identifiers", () => {
  assertEquals(isUuid("8d9a2c8e-2a75-4b40-9f2b-0c6c8c9d1e20"), true);
  assertEquals(isUuid("8d9a2c8e-2a75-4b40-9f2b"), false);
  assertEquals(isUuid("../other-room"), false);
  assertEquals(isUuid(null), false);
});

Deno.test("allows only the supported broadcast lifecycle actions", () => {
  assertEquals(isBroadcastAction("prepare"), true);
  assertEquals(isBroadcastAction("status"), true);
  assertEquals(isBroadcastAction("end"), true);
  assertEquals(isBroadcastAction("publish"), false);
  assertEquals(isBroadcastAction("delete"), false);
});
