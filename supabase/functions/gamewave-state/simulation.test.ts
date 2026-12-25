import { advanceAuthoritativeState, initialGameState, validateStateShape } from "./simulation.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("Neon Drift applies player input on the server", () => {
  const next = advanceAuthoritativeState("neon-drift", null, "player-a", 1);
  assert(next !== null, "expected a simulated state");
  const players = next.players as Record<string, { x: number; score: number; alive: boolean }>;
  assert(next.tick === 1, "tick should advance");
  assert(players["player-a"].x === 408, "right input should move the player by eight units");
  assert(players["player-a"].score === 1, "score should be advanced by the server");
});

Deno.test("Neon Drift spawns deterministic obstacles", () => {
  let state = initialGameState("neon-drift");
  assert(state !== null, "Neon Drift should have an initial state");
  for (let tick = 0; tick < 24; tick++) {
    state = advanceAuthoritativeState("neon-drift", state, "player-a", 0);
    assert(state !== null, "simulation should remain active before obstacle spawn");
  }
  const obstacles = state.obstacles as unknown[];
  assert(state.tick === 24, "tick should reach 24");
  assert(obstacles.length === 1, "one obstacle should spawn on tick 24");
});

Deno.test("Neon Drift eliminates only the player who collides", () => {
  const previous = {
    gameKey: "neon-drift",
    tick: 0,
    players: {
      "player-a": { x: 400, score: 10, alive: true },
      "player-b": { x: 200, score: 10, alive: true }
    },
    obstacles: [{ x: 380, y: 370, width: 50, height: 30, speed: 3 }],
    status: "running"
  };
  const next = advanceAuthoritativeState("neon-drift", previous, "player-a", 0);
  assert(next !== null, "shared session should remain active");
  const players = next.players as Record<string, { alive: boolean }>;
  assert(players["player-a"].alive === false, "colliding player should be eliminated");
  assert(players["player-b"].alive === true, "other player should remain alive");
  assert(next.status === "running", "session should continue while another player is alive");
});

Deno.test("Orbit Breaker applies paddle input and advances the ball", () => {
  const initial = initialGameState("orbit-breaker");
  assert(initial !== null, "Orbit Breaker should have an initial state");
  const next = advanceAuthoritativeState("orbit-breaker", initial, "player-a", 1);
  assert(next !== null, "expected a simulated state");
  const ball = next.ball as { x: number; y: number };
  assert(next.tick === 1, "tick should advance");
  assert(next.paddleX === 359, "right input should move the paddle");
  assert(ball.x > 400 && ball.y < 390, "server should advance the ball");
});

Deno.test("Orbit Breaker resolves brick collisions and scoring", () => {
  const initial = initialGameState("orbit-breaker");
  assert(initial !== null, "Orbit Breaker should have an initial state");
  initial.ball = { x: 60, y: 80, vx: 0, vy: -10 };
  const next = advanceAuthoritativeState("orbit-breaker", initial, "player-a", 0);
  assert(next !== null, "expected a simulated state");
  const bricks = next.bricks as Array<{ alive: boolean }>;
  assert(bricks[0].alive === false, "first brick should be destroyed");
  assert(next.score === 10, "server should award ten points");
});

Deno.test("unsupported game keys and malformed state are rejected", () => {
  assert(initialGameState("unknown-game") === null, "unsupported game should not initialize");
  assert(advanceAuthoritativeState("unknown-game", null, "player-a", 0) === null, "unsupported game should not advance");
  const unsafe = JSON.parse('{"__proto__":{"polluted":true}}');
  assert(validateStateShape(unsafe) === "invalid_state_key", "prototype keys must be rejected");
});


Deno.test("Orbit Breaker keeps the ball inside the side wall and bounces it back", () => {
  const initial = initialGameState("orbit-breaker");
  assert(initial !== null, "Orbit Breaker should initialize");
  initial.ball = { x: 4, y: 200, vx: -5, vy: 1, radius: 8 };
  const next = advanceAuthoritativeState("orbit-breaker", initial, "player-a", 0);
  assert(next !== null, "wall collision should remain playable");
  const ball = next.ball as { x: number; vx: number };
  assert(ball.x === 8, "ball should be clamped to the left wall");
  assert(ball.vx > 0, "ball should rebound to the right");
});

Deno.test("Orbit Breaker returns the ball after a missed paddle and consumes one life", () => {
  const initial = initialGameState("orbit-breaker");
  assert(initial !== null, "Orbit Breaker should initialize");
  initial.ball = { x: 400, y: 455, vx: 1, vy: 5, radius: 8 };
  const next = advanceAuthoritativeState("orbit-breaker", initial, "player-a", 0);
  assert(next !== null, "a missed ball should not crash the session");
  assert(next.lives === 2, "a missed paddle should consume one life");
  const ball = next.ball as { x: number; y: number; vy: number };
  assert(ball.x === 400 && ball.y === 390, "ball should reset to the launch position");
  assert(ball.vy < 0, "a replacement ball should travel upward");
});

Deno.test("Orbit Breaker durable bricks require a second hit on later levels", () => {
  const initial = initialGameState("orbit-breaker");
  assert(initial !== null, "Orbit Breaker should initialize");
  initial.level = 2;
  const bricks = initial.bricks as Array<Record<string, unknown>>;
  initial.bricks = bricks.map((brick, index) => index === 0
    ? { ...brick, hp: 2, maxHp: 2 }
    : brick);
  initial.ball = { x: 60, y: 80, vx: 0.2, vy: -10, radius: 8 };
  const firstHit = advanceAuthoritativeState("orbit-breaker", initial, "player-a", 0);
  assert(firstHit !== null, "first durable-brick impact should continue");
  const firstBrick = (firstHit.bricks as Array<{ alive: boolean; hp?: number }>)[0];
  assert(firstBrick.alive === true && firstBrick.hp === 1, "first impact should damage, not destroy, a durable brick");
  assert(firstHit.score === 0, "first impact should not award full brick points");
});
Deno.test("Orbit Breaker paddle contact changes the return angle", () => {
  const initial = initialGameState("orbit-breaker");
  assert(initial !== null, "Orbit Breaker should initialize");
  initial.ball = { x: 430, y: 400, vx: 0.2, vy: 5, radius: 8 };
  const next = advanceAuthoritativeState("orbit-breaker", initial, "player-a", 0);
  assert(next !== null, "paddle collision should remain playable");
  const ball = next.ball as { vx: number; vy: number };
  assert(ball.vy < 0, "paddle hit should send the ball upward");
  assert(ball.vx > 0, "right-of-centre paddle contact should angle the ball right");
});
