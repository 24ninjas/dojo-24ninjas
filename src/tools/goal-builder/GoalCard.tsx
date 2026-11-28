import { useState } from "react";
import { Minus, Pencil, Plus, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RingCheck, RollingNumber } from "@/components/feedback";
import { useHaptic } from "@/lib/feedback";
import { cn } from "@/lib/utils";
import { deadlineText, type Goal } from "./smart";

type Props = {
  goal: Goal;
  onProgress: (value: number) => void;
  onEdit: () => void;
  onDelete: () => void;
};

const roundBtn =
  "flex size-11 shrink-0 items-center justify-center rounded-full border border-input text-foreground/80 active:bg-muted disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** A saved goal: statement, reason, deadline and a progress bar with −/+ (FR-05). */
export function GoalCard({ goal: g, onProgress, onEdit, onDelete }: Props) {
  const [confirm, setConfirm] = useState(false);
  const pct = Math.round((g.progress / g.target) * 100);
  const when = deadlineText(g);
  const late = !g.doneAt && when.endsWith("late");
  const haptic = useHaptic();
  // True once the goal is finished on this screen, so the check draws in only then.
  const [justDone, setJustDone] = useState(false);

  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-border p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-lg leading-[1.35] font-semibold tracking-[-0.015em]">
            {g.statement}
          </h2>
          <p className="mt-1 text-[13px] text-foreground/70">
            {g.reason} ·{" "}
            <span
              className={cn(
                late && "font-semibold text-secondary-ink",
                g.doneAt && "text-primary-ink",
              )}
            >
              {when}
            </span>
          </p>
        </div>
        <button
          type="button"
          aria-label="Edit goal"
          onClick={onEdit}
          className="-mt-1.5 -mr-1 flex size-11 shrink-0 items-center justify-center rounded-full text-foreground/60 active:bg-muted"
        >
          <Pencil size={17} strokeWidth={2} aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Delete goal"
          onClick={() => setConfirm(true)}
          className="-mt-1.5 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-foreground/60 active:bg-muted"
        >
          <Trash2 size={18} strokeWidth={2} aria-hidden />
        </button>
      </div>

      <div
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={0}
        aria-valuemax={g.target}
        aria-valuenow={g.progress}
        aria-valuetext={`${g.progress} of ${g.target} ${g.unit}`}
        className="h-2 overflow-hidden rounded-full bg-foreground/10"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex items-center gap-2">
        <p className="flex-1 text-sm">
          {g.doneAt && (
            <RingCheck
              size={18}
              animate={justDone}
              className="mr-1.5 inline align-[-3px] text-primary-ink"
            />
          )}
          <span className="font-semibold tabular-nums">
            <RollingNumber value={g.progress} /> / {g.target}
          </span>{" "}
          <span className="text-foreground/70">
            {g.unit} · <RollingNumber value={pct} />%
          </span>
        </p>
        <button
          type="button"
          aria-label={`One less ${g.unit}`}
          disabled={g.progress <= 0}
          onClick={() => onProgress(g.progress - 1)}
          className={roundBtn}
        >
          <Minus size={18} strokeWidth={2} aria-hidden />
        </button>
        <button
          type="button"
          aria-label={`One more ${g.unit}`}
          disabled={g.progress >= g.target}
          onClick={() => {
            const finishing = g.progress + 1 >= g.target;
            haptic(finishing ? "success" : "tick");
            if (finishing) setJustDone(true);
            onProgress(g.progress + 1);
          }}
          className={cn(
            roundBtn,
            "border-0 bg-primary text-primary-foreground active:bg-primary/90",
          )}
        >
          <Plus size={18} strokeWidth={2} aria-hidden />
        </button>
      </div>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-[20px]">
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle>Delete this goal?</AlertDialogTitle>
            <AlertDialogDescription>
              “{g.statement}” and its progress will be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="mt-0">Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={onDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}
