import { useId, useState } from "react";
import { addMonths, format, isSameMonth, parseISO, startOfMonth } from "date-fns";
import { Check, ChevronLeft, ChevronRight, Flame, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Chip } from "@/components/Chip";
import { Button } from "@/components/ui/button";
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
import { RollingNumber, useRise } from "@/components/feedback";
import { useHaptic } from "@/lib/feedback";
import { noteMilestone } from "@/lib/reminders";
import { cn } from "@/lib/utils";
import {
  EXAMPLES,
  bestStreak,
  currentStreak,
  dayState,
  editHabit,
  isStreakMilestone,
  key,
  mark,
  monthCount,
  monthGrid,
  newHabit,
  sentence,
  type Habit,
} from "./habits";
import { useHabits } from "./store";

export function HabitTracker() {
  const [habits, setHabits, ready] = useHabits();
  // "new" while adding a habit, a habit's id while editing it.
  const [form, setForm] = useState<string | null>(null);
  if (!ready) return null;

  const editing = form && form !== "new" ? habits.find((h) => h.id === form) : undefined;
  if (form || habits.length === 0) {
    return (
      <HabitSetup
        key={form ?? "first"}
        initial={editing}
        editing={!!editing}
        onCancel={habits.length > 0 ? () => setForm(null) : undefined}
        onSave={(f) => {
          if (editing) {
            void setHabits((list) => list.map((h) => (h.id === editing.id ? editHabit(h, f) : h)));
            toast.success("Habit updated.");
          } else {
            void setHabits((list) => [...list, newHabit(f)]);
            toast.success("Habit set. Tap today on its calendar when you've done it.");
          }
          setForm(null);
        }}
      />
    );
  }

  const update = (id: string, fn: (h: Habit) => Habit) =>
    void setHabits((list) => list.map((h) => (h.id === id ? fn(h) : h)));

  return (
    <div className="flex flex-col gap-3">
      {habits.map((h) => (
        <HabitCard
          key={h.id}
          habit={h}
          onChange={(fn) => update(h.id, fn)}
          onEdit={() => setForm(h.id)}
          onDelete={() => void setHabits((list) => list.filter((x) => x.id !== h.id))}
        />
      ))}
      <Button variant="outline" className="h-12" onClick={() => setForm("new")}>
        <Plus size={18} strokeWidth={2} aria-hidden /> New habit
      </Button>
    </div>
  );
}

const fieldClass =
  "h-11 w-full rounded-full border border-input bg-transparent px-4 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

type Fields = Pick<Habit, "after" | "will" | "mini">;

/** New habit or edit: the habit stack form, with examples for a new one. */
function HabitSetup({
  initial,
  editing,
  onSave,
  onCancel,
}: {
  initial?: Fields | undefined;
  editing?: boolean;
  onSave: (f: Fields) => void;
  /** Absent when there are no habits yet, so there is nothing to go back to. */
  onCancel?: (() => void) | undefined;
}) {
  const id = useId();
  const [f, setF] = useState<Fields>(() =>
    initial
      ? { after: initial.after, will: initial.will, mini: initial.mini }
      : { after: "", will: "", mini: "" },
  );
  const ready = f.after.trim() && f.will.trim() && f.mini.trim();
  const s = sentence({ after: f.after.trim() || "___", will: f.will.trim() || "___" });

  return (
    <div className="flex flex-col gap-3.5">
      <section className="flex flex-col gap-3 rounded-[20px] border border-border p-4">
        <h2 className="text-xl leading-[1.3] font-semibold">
          {editing ? "Edit your habit" : "Stack a tiny habit"}
        </h2>
        <p className="text-sm leading-[1.55] text-foreground/75">
          Pick something you already do every day, then add the new habit right after it. Keep it
          small enough to do on your worst day.
        </p>
        {!editing && (
          <>
            <p className="text-[13px] font-semibold">Start from an example</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <Chip
                  key={ex.will}
                  onClick={() => setF(ex)}
                  className="h-auto min-h-11 py-2 text-left"
                >
                  {ex.will.charAt(0).toUpperCase() + ex.will.slice(1)}
                </Chip>
              ))}
            </div>
          </>
        )}
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-a`} className="text-[13px] font-semibold">
            After I…
          </label>
          <input
            id={`${id}-a`}
            value={f.after}
            maxLength={60}
            placeholder="finish dinner"
            onChange={(e) => setF({ ...f, after: e.target.value })}
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-w`} className="text-[13px] font-semibold">
            I will…
          </label>
          <input
            id={`${id}-w`}
            value={f.will}
            maxLength={60}
            placeholder="solve one coding problem"
            onChange={(e) => setF({ ...f, will: e.target.value })}
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-m`} className="text-[13px] font-semibold">
            2-minute version, for bad days
          </label>
          <input
            id={`${id}-m`}
            value={f.mini}
            maxLength={80}
            placeholder="Open LeetCode and read one problem."
            onChange={(e) => setF({ ...f, mini: e.target.value })}
            className={fieldClass}
          />
        </div>
      </section>

      <div className="rounded-[20px] border border-border px-4 py-3.5" aria-live="polite">
        <p className="text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase">
          Your habit stack
        </p>
        <p className="mt-1.5 font-heading text-lg leading-[1.3] font-semibold tracking-[-0.015em]">
          {s.lead}
          <span className="text-primary-ink">{s.habit}</span>.
        </p>
      </div>

      <div className="flex gap-2.5">
        {onCancel && (
          <Button variant="outline" className="h-[52px] flex-1" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button
          className="h-[52px] flex-[2] text-[15px]"
          disabled={!ready}
          onClick={() => onSave(f)}
        >
          <Check size={18} strokeWidth={2} aria-hidden />{" "}
          {editing ? "Save changes" : "Start this habit"}
        </Button>
      </div>
    </div>
  );
}

const iconBtn =
  "flex size-11 shrink-0 items-center justify-center rounded-full text-foreground/60 active:bg-muted";

/** One habit: its stack, streak and a month calendar. Tap a day to tick it off or undo. */
function HabitCard({
  habit: h,
  onChange,
  onEdit,
  onDelete,
}: {
  habit: Habit;
  onChange: (fn: (h: Habit) => Habit) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const today = new Date();
  const todayKey = key(today);
  const [month, setMonth] = useState(() => startOfMonth(today));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const s = sentence(h);
  const streak = currentStreak(h, today);
  const best = bestStreak(h);
  const count = monthCount(h, month, today);
  const { blanks, days } = monthGrid(month);
  const canGoBack = month > startOfMonth(parseISO(h.start));
  const canGoForward = !isSameMonth(month, today);
  const haptic = useHaptic();
  // The day just ticked on this screen pops; nothing animates on a plain visit.
  const [popped, setPopped] = useState<string | null>(null);
  const flameKey = useRise(streak);

  const toggleDay = (k: string) => {
    const ticking = !h.log[k];
    const next = mark(h, k, ticking ? "full" : null, today);
    if (next === h) return;
    if (ticking) {
      haptic(k === todayKey ? "success" : "tick");
      setPopped(k);
      if (k === todayKey && isStreakMilestone(next, today)) noteMilestone("streak");
    }
    onChange(() => next);
  };

  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-border p-4">
      <div className="flex items-start gap-1">
        <p className="min-w-0 flex-1 font-heading text-[18px] leading-[1.3] font-semibold tracking-[-0.015em]">
          {s.lead}
          <span className="text-primary-ink">{s.habit}</span>.
        </p>
        <button
          type="button"
          aria-label="Edit habit"
          onClick={onEdit}
          className={cn(iconBtn, "-mt-2")}
        >
          <Pencil size={17} strokeWidth={2} aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Delete habit"
          onClick={() => setConfirmDelete(true)}
          className={cn(iconBtn, "-mt-2 -mr-2.5")}
        >
          <Trash2 size={18} strokeWidth={2} aria-hidden />
        </button>
      </div>
      <div className="flex items-center gap-2.5 border-t border-border pt-2.5">
        <span className="shrink-0 rounded-full border border-secondary px-2.5 py-[3px] text-xs font-semibold text-secondary-ink">
          2-min version
        </span>
        <span className="text-[13px] leading-[1.4] text-foreground/75">{h.mini}</span>
      </div>

      <div className="flex items-center gap-3">
        <Flame
          key={flameKey}
          size={30}
          strokeWidth={2}
          aria-hidden
          className={cn(
            streak > 0 ? "text-primary-ink" : "text-foreground/30",
            flameKey > 0 && "fb-pop",
          )}
        />
        <div className="flex-1">
          <p className="font-heading text-[26px] leading-none font-bold tracking-[-0.025em]">
            <RollingNumber value={streak} /> {streak === 1 ? "day" : "days"}
          </p>
          <p className="mt-1 text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase">
            Streak · best {best}
          </p>
        </div>
        <div className="text-right">
          <p className="font-heading text-lg font-semibold tabular-nums">
            <RollingNumber value={count.done} /> / {count.possible}
          </p>
          <p className="text-xs text-foreground/60">
            days {isSameMonth(month, today) ? "this month" : format(month, "'in' MMM")}
          </p>
        </div>
      </div>

      <section aria-label={`Calendar for ${s.habit}`}>
        <div className="mb-1 flex items-center justify-between">
          <div className="flex items-center">
            <button
              type="button"
              aria-label="Previous month"
              disabled={!canGoBack}
              onClick={() => setMonth((m) => addMonths(m, -1))}
              className="-ml-3 flex size-11 items-center justify-center rounded-full disabled:opacity-30"
            >
              <ChevronLeft size={18} strokeWidth={2} aria-hidden />
            </button>
            <h3 className="font-sans text-base font-semibold" aria-live="polite">
              {format(month, "MMMM yyyy")}
            </h3>
            <button
              type="button"
              aria-label="Next month"
              disabled={!canGoForward}
              onClick={() => setMonth((m) => addMonths(m, 1))}
              className="flex size-11 items-center justify-center rounded-full disabled:opacity-30"
            >
              <ChevronRight size={18} strokeWidth={2} aria-hidden />
            </button>
          </div>
          <div className="flex gap-3 text-[11px] text-foreground/70">
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-full bg-primary" />
              Done
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-full border-[1.5px] border-secondary" />
              Missed
            </span>
          </div>
        </div>
        <div className="grid grid-cols-7">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <div
              key={i}
              className="text-center text-[11px] leading-5 text-foreground/60"
              aria-hidden
            >
              {d}
            </div>
          ))}
          {Array.from({ length: blanks }, (_, i) => (
            <div key={`b${i}`} />
          ))}
          {days.map((d) => {
            const st = dayState(h, d, today);
            const k = key(d);
            const label = `${format(d, "d MMMM")}: ${st === "done" ? (h.log[k] === "mini" ? "2-minute version done" : "done") : st === "missed" ? "missed" : st === "today" ? "today, not done yet" : "no habit yet"}`;
            const editable = st === "done" || st === "missed" || st === "today";
            return (
              <div key={k} className="flex h-11 items-center justify-center">
                <button
                  type="button"
                  disabled={!editable}
                  aria-pressed={editable ? st === "done" : undefined}
                  aria-label={label}
                  onClick={() => toggleDay(k)}
                  className={cn(
                    "flex size-[30px] items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                    // Expand the tap area to the full 44px cell.
                    "relative after:absolute after:-inset-[7px] after:content-['']",
                    st === "done" && "bg-primary text-primary-foreground",
                    st === "done" && popped === k && "fb-pop",
                    st === "missed" && "border-[1.5px] border-secondary text-secondary-ink",
                    st === "today" &&
                      "border-2 border-dashed border-primary font-bold text-primary-ink",
                    (st === "future" || st === "before") && "font-normal text-foreground/60",
                  )}
                >
                  {format(d, "d")}
                </button>
              </div>
            );
          })}
        </div>
        <p className="mt-1 text-center text-[11px] text-foreground/60">
          Tap a day to tick it off. Tap again to undo.
        </p>
      </section>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-[20px]">
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle>Delete this habit?</AlertDialogTitle>
            <AlertDialogDescription>
              “{s.habit}” and its streak and calendar will be removed.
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
