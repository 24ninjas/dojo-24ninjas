import { useCallback } from "react";
import { useStored } from "@/lib/storage";

/*
 * Feedback helpers shared by every tool: haptics and reduced motion. Motion itself lives
 * in CSS (the fb-* classes in styles.css) and in src/components/feedback.
 */

export type HapticKind = "tick" | "success";

/** Vibration patterns, in ms: a light tap for a tick, a double pulse for a finish. */
export const HAPTICS: Record<HapticKind, number | number[]> = {
  tick: 12,
  success: [18, 60, 28],
};

/** Vibrate once. Silently does nothing where vibration isn't supported (e.g. iPhone). */
export function vibrate(kind: HapticKind) {
  try {
    navigator.vibrate?.(HAPTICS[kind]);
  } catch {
    // Blocked without a user gesture, or unsupported: feedback stays visual.
  }
}

/** The "Vibrate on actions" setting (Settings → App), on by default. */
export function useHapticsSetting() {
  return useStored<boolean>("app", "haptics", true);
}

/** Returns haptic(kind), which vibrates only when the student has it switched on. */
export function useHaptic() {
  const [on] = useHapticsSetting();
  return useCallback((kind: HapticKind) => on && vibrate(kind), [on]);
}

/** True when the phone asks for less motion. Read at the moment of the action. */
export function prefersReducedMotion() {
  return (
    typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** How long to let a "done" animation play before the item moves or disappears. */
export function settleDelay(ms: number) {
  return prefersReducedMotion() ? 0 : ms;
}
