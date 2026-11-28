import { useStored } from "@/lib/storage";
import { DEFAULT_DURATIONS, type Durations, type Session } from "./engine";

export const NS = "focus-timer";

export type FocusPrefs = Durations & {
  /** Keep the screen on during a session. */
  keepAwake: boolean;
  /** Sound and vibration when a session or break ends. */
  alerts: boolean;
};
export const DEFAULT_PREFS: FocusPrefs = { ...DEFAULT_DURATIONS, keepAwake: true, alerts: true };

export function useSessions() {
  return useStored<Session[]>(NS, "sessions", []);
}

/** What the student is focusing on, shown above the timer and saved with each session. */
export function useFocusLabel() {
  return useStored<string>(NS, "label", "");
}
