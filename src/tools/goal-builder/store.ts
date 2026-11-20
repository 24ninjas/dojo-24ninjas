import { useStored } from "@/lib/storage";
import type { Draft, Goal } from "./smart";

export const NS = "goal-builder";

/** A goal being built. step -1 is the "rough goal" screen, 0-4 are S, M, A, R, T. */
export type DraftState = { draft: Draft; step: number };

export function useGoals() {
  return useStored<Goal[]>(NS, "goals", []);
}

export function useDraft() {
  return useStored<DraftState | null>(NS, "draft", null);
}
