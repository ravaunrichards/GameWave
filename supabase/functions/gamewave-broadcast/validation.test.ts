import { isBroadcastAction, isUuid } from "./validation.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("accepts canonical UUIDs and rejects malformed identifiers", () => {
  assert(isUuid("8d9a2c8e-2a75-4b40-9f2b-0c6c8c9d1e20"), "canonical UUID should pass");
  assert(!isUuid("8d9a2c8e-2a75-4b40-9f2b"), "truncated UUID should fail");
  assert(!isUuid("../other-room"), "path traversal text should fail");
  assert(!isUuid(null), "null should fail");
});

Deno.test("allows only the supported broadcast lifecycle actions", () => {
  assert(isBroadcastAction("prepare"), "prepare should pass");
  assert(isBroadcastAction("status"), "status should pass");
  assert(isBroadcastAction("end"), "end should pass");
  assert(!isBroadcastAction("publish"), "unimplemented publish must fail closed");
  assert(!isBroadcastAction("delete"), "unknown actions must fail closed");
});
