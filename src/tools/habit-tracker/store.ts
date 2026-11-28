import { useCallback } from "react";
import { useStored } from "@/lib/storage";
import { fromStored, type Habit } from "./habits";

export const NS = "habit-tracker";

/**
 * The habits being built, oldest first. Older versions of Dojo kept a single habit under
 * "habit" (and replaced ones under "past"); that habit becomes the list's first entry
 * until the list is saved. Both old keys stay in storage and backups, untouched.
 */
export function useHabits() {
  const [stored, setStored, listReady] = useStored<Habit[] | null>(NS, "habits", null);
  const [legacy, , legacyReady] = useStored<Habit | null>(NS, "habit", null);
  const habits = fromStored(stored, legacy);
  const setHabits = useCallback(
    (fn: (list: Habit[]) => Habit[]) => setStored((prev) => fn(fromStored(prev, legacy))),
    [setStored, legacy],
  );
  return [habits, setHabits, listReady && legacyReady] as const;
}
