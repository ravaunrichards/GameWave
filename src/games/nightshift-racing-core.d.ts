export type NightshiftInput = { throttle?: number; brake?: number; steer?: number; nitro?: boolean };
export type NightshiftOpponent = { id: string; progress: number; speed: number; lateral: number; color: [number, number, number] };
export type NightshiftRaceState = {
  progress: number; angle: number; speed: number; lateral: number; lateralVelocity: number;
  elapsed: number; lapElapsed: number; lap: number; bestLap: number; lastLap: number;
  completedLaps: number; position: number; collisions: number; collisionCooldown: number;
  offTrack: boolean; finished: boolean; paused: boolean; opponents: NightshiftOpponent[];
};
export const NIGHTSHIFT_TRACK_RADIUS: number;
export const NIGHTSHIFT_TRACK_HALF_WIDTH: number;
export const NIGHTSHIFT_LAP_COUNT: number;
export const NIGHTSHIFT_BEST_LAP_KEY: string;
export function createNightshiftRaceState(bestLap?: number): NightshiftRaceState;
export function stepNightshiftRace(state: NightshiftRaceState, input: NightshiftInput, deltaSeconds: number, steeringSensitivity?: number): NightshiftRaceState;
export function nightshiftProgressForDisplay(state: NightshiftRaceState): { speedKph: number; lap: number; position: number; completed: boolean; offTrack: boolean };
