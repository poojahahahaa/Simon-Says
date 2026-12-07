/**
 * Gentle, truthful browser and gamepad haptic feedback utility.
 * Never simulates or pretends vibration when unsupported or disabled.
 */

export interface HapticCapabilities {
  navigatorVibrate: boolean;
  gamepadRumble: boolean;
  anySupported: boolean;
}

export function detectHapticCapabilities(): HapticCapabilities {
  if (typeof navigator === 'undefined') {
    return { navigatorVibrate: false, gamepadRumble: false, anySupported: false };
  }

  const navigatorVibrate = typeof navigator.vibrate === 'function';

  let gamepadRumble = false;
  if (typeof navigator.getGamepads === 'function') {
    try {
      const pads = navigator.getGamepads();
      for (const pad of pads) {
        if (pad && 'vibrationActuator' in pad && pad.vibrationActuator) {
          gamepadRumble = true;
          break;
        }
      }
    } catch {
      gamepadRumble = false;
    }
  }

  return {
    navigatorVibrate,
    gamepadRumble,
    anySupported: navigatorVibrate || gamepadRumble,
  };
}

export type HapticPatternKind = 'tap' | 'success' | 'gentle' | 'chapter';

const PATTERNS: Record<HapticPatternKind, { pulses: number[]; weak: number; strong: number; durationMs: number }> = {
  tap: { pulses: [14], weak: 0.2, strong: 0.08, durationMs: 35 },
  success: { pulses: [18, 45, 28], weak: 0.35, strong: 0.22, durationMs: 95 },
  gentle: { pulses: [22], weak: 0.14, strong: 0.05, durationMs: 45 },
  chapter: { pulses: [25, 50, 35, 50, 45], weak: 0.4, strong: 0.3, durationMs: 140 },
};

export function triggerHaptic(kind: HapticPatternKind, enabled: boolean): boolean {
  if (!enabled || typeof navigator === 'undefined') return false;

  const pattern = PATTERNS[kind];
  let triggered = false;

  if (typeof navigator.vibrate === 'function') {
    try {
      triggered = navigator.vibrate(pattern.pulses) || triggered;
    } catch {
      // Ignore blocked vibration calls
    }
  }

  if (typeof navigator.getGamepads === 'function') {
    try {
      const pads = navigator.getGamepads();
      for (const pad of pads) {
        const actuator = (
          pad as unknown as {
            vibrationActuator?: {
              playEffect?: (
                type: string,
                params: {
                  startDelay: number;
                  duration: number;
                  weakMagnitude: number;
                  strongMagnitude: number;
                }
              ) => Promise<string>;
            };
          } | null
        )?.vibrationActuator;

        if (actuator && typeof actuator.playEffect === 'function') {
          actuator
            .playEffect('dual-rumble', {
              startDelay: 0,
              duration: pattern.durationMs,
              weakMagnitude: pattern.weak,
              strongMagnitude: pattern.strong,
            })
            .catch(() => {});
          triggered = true;
        }
      }
    } catch {
      // Ignore gamepad access restrictions
    }
  }

  return triggered;
}
