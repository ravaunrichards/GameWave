export const NIGHTSHIFT_TRACK_RADIUS = 110;
export const NIGHTSHIFT_TRACK_HALF_WIDTH = 16;
export const NIGHTSHIFT_LAP_COUNT = 3;
export const NIGHTSHIFT_BEST_LAP_KEY = "gamewave:nightshift-racing:best-lap:v1";

const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const wrapAngle = (angle) => ((angle % TAU) + TAU) % TAU;

export function createNightshiftRaceState(bestLap = 0) {
  const opponents = [
    { id: "rival-1", progress: 0.075, speed: 65, lateral: -8.5, color: [0.84, 0.20, 0.18] },
    { id: "rival-2", progress: 0.145, speed: 62, lateral: 8.5, color: [0.16, 0.48, 0.88] },
    { id: "rival-3", progress: 0.215, speed: 69, lateral: 0, color: [0.93, 0.67, 0.14] }
  ];
  return {
    progress: 0, angle: -Math.PI / 2, speed: 0, lateral: 0, lateralVelocity: 0,
    elapsed: 0, lapElapsed: 0, lap: 1,
    bestLap: Number.isFinite(bestLap) && bestLap > 0 ? bestLap : 0,
    lastLap: 0, completedLaps: 0, position: 4, collisions: 0, collisionCooldown: 0,
    offTrack: false, finished: false, paused: false, opponents
  };
}

export function stepNightshiftRace(state, input, deltaSeconds, steeringSensitivity = 1) {
  if (!state || state.paused || state.finished) return state;
  const dt = clamp(Number(deltaSeconds) || 0, 0, 0.05);
  if (dt <= 0) return state;
  const throttle = clamp(Number(input?.throttle) || 0, 0, 1);
  const brake = clamp(Number(input?.brake) || 0, 0, 1);
  const steer = clamp(Number(input?.steer) || 0, -1, 1) * clamp(steeringSensitivity, 0.5, 1.8);

  state.elapsed += dt;
  state.lapElapsed += dt;
  state.collisionCooldown = Math.max(0, state.collisionCooldown - dt);
  const topSpeed = input?.nitro ? 92 : 80;
  const engineForce = input?.nitro ? 31 : 23;
  state.speed += throttle * engineForce * dt;
  state.speed -= brake * 48 * dt;
  state.speed -= (1.05 + state.speed * 0.022) * dt;
  state.speed = clamp(state.speed, 0, topSpeed);

  const speedFactor = 0.28 + Math.min(state.speed / 80, 1) * 0.92;
  const lateralGrip = state.offTrack ? 1.55 : 2.8;
  state.lateralVelocity += steer * (4.8 + state.speed * 0.078) * speedFactor * dt;
  state.lateralVelocity *= Math.exp(-lateralGrip * dt);
  state.lateral += state.lateralVelocity * dt;
  state.lateral = clamp(state.lateral, -NIGHTSHIFT_TRACK_HALF_WIDTH - 8, NIGHTSHIFT_TRACK_HALF_WIDTH + 8);
  state.offTrack = Math.abs(state.lateral) > NIGHTSHIFT_TRACK_HALF_WIDTH - 2;
  if (state.offTrack) state.speed = Math.max(0, state.speed - (8 + state.speed * 0.13) * dt);

  const radius = Math.max(70, NIGHTSHIFT_TRACK_RADIUS + state.lateral);
  const distance = state.speed * dt;
  state.progress += distance / (radius * TAU);
  state.angle = -Math.PI / 2 + wrapAngle(state.progress * TAU);

  const completed = Math.floor(state.progress);
  if (completed > state.completedLaps) {
    state.completedLaps = completed;
    state.lastLap = state.lapElapsed;
    if (!state.bestLap || state.lastLap < state.bestLap) state.bestLap = state.lastLap;
    state.lapElapsed = 0;
    state.lap = Math.min(NIGHTSHIFT_LAP_COUNT, completed + 1);
    if (completed >= NIGHTSHIFT_LAP_COUNT) {
      state.finished = true;
      state.speed = 0;
    }
  }

  for (const opponent of state.opponents) opponent.progress += (opponent.speed * dt) / (NIGHTSHIFT_TRACK_RADIUS * TAU);
  if (state.collisionCooldown <= 0 && state.speed > 8) {
    for (const opponent of state.opponents) {
      const progressGap = Math.abs(opponent.progress - state.progress);
      const wrappedGap = Math.min(progressGap, Math.abs(progressGap - 1), Math.abs(progressGap + 1));
      const gapMeters = wrappedGap * TAU * NIGHTSHIFT_TRACK_RADIUS;
      if (gapMeters < 6.2 && Math.abs(state.lateral - opponent.lateral) < 3.6) {
        state.speed *= 0.52;
        state.lateralVelocity += state.lateral <= opponent.lateral ? -3.6 : 3.6;
        state.collisionCooldown = 1.15;
        state.collisions += 1;
        break;
      }
    }
  }
  state.position = 1 + state.opponents.filter((opponent) => opponent.progress > state.progress).length;
  return state;
}

export function nightshiftProgressForDisplay(state) {
  return {
    speedKph: Math.round(state.speed * 3.6),
    lap: Math.min(NIGHTSHIFT_LAP_COUNT, state.lap),
    position: state.position,
    completed: state.finished,
    offTrack: state.offTrack
  };
}
