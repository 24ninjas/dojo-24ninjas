import { useStored } from "@/lib/storage";
import type { Habit } from "./habits";

export const NS = "habit-tracker";

/** The one habit being built. Earlier habits move to "past" and stay in backups. */
export function useHabit() {
  return useStored<Habit | null>(NS, "habit", null);
}

export function usePastHabits() {
  return useStored<Habit[]>(NS, "past", []);
}
