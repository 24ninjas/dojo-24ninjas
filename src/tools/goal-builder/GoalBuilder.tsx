import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { noteMilestone } from "@/lib/reminders";
import { EMPTY_DRAFT, applyEdit, setProgress, toDraft, toGoal, type Goal } from "./smart";
import { GoalCard } from "./GoalCard";
import { useDraft, useGoals } from "./store";
import { Wizard } from "./Wizard";

/** Unfinished goals first, soonest deadline first; finished goals last. */
function sortGoals(goals: Goal[]) {
  return [...goals].sort((a, b) => {
    if (!!a.doneAt !== !!b.doneAt) return a.doneAt ? 1 : -1;
    return a.deadline.localeCompare(b.deadline);
  });
}

export function GoalBuilder() {
  const [goals, setGoals, goalsReady] = useGoals();
  const [draft, setDraft, draftReady] = useDraft();

  if (!goalsReady || !draftReady) return null;

  // No goals yet: go straight into the wizard.
  const wizard = draft ?? (goals.length === 0 ? { draft: EMPTY_DRAFT, step: -1 } : null);
  // An edit whose goal was deleted meanwhile (e.g. in another tab) becomes a new goal.
  const editing = wizard?.editId ? goals.find((g) => g.id === wizard.editId) : undefined;

  if (wizard) {
    return (
      <Wizard
        state={wizard}
        hasGoals={goals.length > 0}
        editing={!!editing}
        onChange={(s) => void setDraft(s)}
        onDiscard={() => void setDraft(null)}
        onSave={(d) => {
          void setDraft(null);
          if (editing) {
            void setGoals((list) => list.map((g) => (g.id === editing.id ? applyEdit(g, d) : g)));
            toast.success("Goal updated.");
            return;
          }
          void setGoals((list) => [...list, toGoal(d)]);
          noteMilestone("goal");
          toast.success("Goal saved. Tap + each time you make progress.");
        }}
      />
    );
  }

  const update = (id: string, fn: (g: Goal) => Goal) =>
    void setGoals((list) => list.map((g) => (g.id === id ? fn(g) : g)));

  return (
    <div className="flex flex-col gap-3">
      {sortGoals(goals).map((g) => (
        <GoalCard
          key={g.id}
          goal={g}
          onProgress={(v) => {
            const next = setProgress(g, v);
            update(g.id, () => next);
            if (next.doneAt && !g.doneAt) toast.success("Goal complete. Well done, ninja.");
          }}
          onEdit={() => void setDraft({ draft: toDraft(g), step: 0, editId: g.id })}
          onDelete={() => void setGoals((list) => list.filter((x) => x.id !== g.id))}
        />
      ))}
      <Button
        variant="outline"
        className="h-12"
        onClick={() => void setDraft({ draft: EMPTY_DRAFT, step: -1 })}
      >
        <Plus size={18} strokeWidth={2} aria-hidden /> New goal
      </Button>
    </div>
  );
}
