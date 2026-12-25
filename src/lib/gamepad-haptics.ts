type HapticGamepad = Gamepad & {
  vibrationActuator?: {
    playEffect: (type: "dual-rumble", parameters: {
      duration: number;
      strongMagnitude: number;
      weakMagnitude: number;
    }) => Promise<string>;
  };
};

/** Best-effort rumble. Unsupported devices and rejected browser promises are intentionally non-fatal. */
export function playGamepadRumble(
  enabled: boolean,
  duration = 110,
  magnitude = 0.45
): void {
  if (!enabled || typeof navigator === "undefined" || !navigator.getGamepads) return;
  const pads = Array.from(navigator.getGamepads()).filter((pad): pad is Gamepad => !!pad);
  const parameters = {
    duration: Math.max(0, Math.min(500, duration)),
    strongMagnitude: Math.max(0, Math.min(1, magnitude)),
    weakMagnitude: Math.max(0, Math.min(1, magnitude * 0.65))
  };
  for (const pad of pads) {
    const actuator = (pad as HapticGamepad).vibrationActuator;
    if (actuator?.playEffect) void actuator.playEffect("dual-rumble", parameters).catch(() => undefined);
  }
}
