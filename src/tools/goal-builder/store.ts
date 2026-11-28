import { useStored } from "@/lib/storage";
import type { Draft, Goal } from "./smart";

export const NS = "goal-builder";

/** A goal being built or edited. step -1 is the "rough goal" screen, 0-4 are S, M, A, R, T. */
export type DraftState = {
  draft: Draft;
  step: number;
  /** Set when editing a saved goal: the wizard saves over that goal. */
  editId?: string;
};

export function useGoals() {
  return useStored<Goal[]>(NS, "goals", []);
}

export function useDraft() {
  return useStored<DraftState | null>(NS, "draft", null);
}
