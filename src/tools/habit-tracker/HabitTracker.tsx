import { useId, useState } from "react";
import { addMonths, format, isSameMonth, parseISO, startOfMonth } from "date-fns";
import { Check, ChevronLeft, ChevronRight, CircleCheck, Flame, TriangleAlert } from "lucide-react";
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
import { RingCheck, RollingNumber, useRise } from "@/components/feedback";
import { useHaptic } from "@/lib/feedback";
import { noteMilestone } from "@/lib/reminders";
import { cn } from "@/lib/utils";
import {
  EXAMPLES,
  bestStreak,
  currentStreak,
  dayState,
  isStreakMilestone,
  key,
  mark,
  monthCount,
  monthGrid,
  newHabit,
  nudge,
  sentence,
  type Habit,
} from "./habits";
import { useHabit, usePastHabits } from "./store";

export function HabitTracker() {
  const [habit, setHabit, ready] = useHabit();
  const [, setPast] = usePastHabits();
  if (!ready) return null;

  if (!habit) {
    return (
      <HabitSetup
        onStart={(f) => {
          void setHabit(newHabit(f));
          toast.success("Habit set. Start with today.");
        }}
      />
    );
  }

  return (
    <HabitView
      habit={habit}
      setHabit={(fn) => void setHabit((h) => (h ? fn(h) : h))}
      onNewHabit={() => {
        void setPast((list) => [...list, habit]);
        void setHabit(null);
      }}
    />
  );
}

const fieldClass =
  "h-11 w-full rounded-full border border-input bg-transparent px-4 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function HabitSetup({ onStart }: { onStart: (f: Pick<Habit, "after" | "will" | "mini">) => void }) {
  const id = useId();
  const [f, setF] = useState({ after: "", will: "", mini: "" });
  const ready = f.after.trim() && f.will.trim() && f.mini.trim();
  const s = sentence({ after: f.after.trim() || "___", will: f.will.trim() || "___" });

  return (
    <div className="flex flex-col gap-3.5">
      <section className="flex flex-col gap-3 rounded-[20px] border border-border p-4">
        <h2 className="text-xl leading-[1.3] font-semibold">Stack a tiny habit</h2>
        <p className="text-sm leading-[1.55] text-foreground/75">
          Pick something you already do every day, then add the new habit right after it. Keep it
          small enough to do on your worst day.
        </p>
        <p className="text-[13px] font-semibold">Start from an example</p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <Chip key={ex.will} onClick={() => setF(ex)} className="h-auto min-h-11 py-2 text-left">
              {ex.will.charAt(0).toUpperCase() + ex.will.slice(1)}
            </Chip>
          ))}
        </div>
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

      <Button className="h-[52px] text-[15px]" disabled={!ready} onClick={() => onStart(f)}>
        <Check size={18} strokeWidth={2} aria-hidden /> Start this habit
      </Button>
    </div>
  );
}

function HabitView({
  habit: h,
  setHabit,
  onNewHabit,
}: {
  habit: Habit;
  setHabit: (fn: (h: Habit) => Habit) => void;
  onNewHabit: () => void;
}) {
  const today = new Date();
  const todayKey = key(today);
  const [month, setMonth] = useState(() => startOfMonth(today));
  const [confirmNew, setConfirmNew] = useState(false);
  const s = sentence(h);
  const streak = currentStreak(h, today);
  const best = bestStreak(h);
  const count = monthCount(h, month, today);
  const n = nudge(h, today);
  const todayMark = h.log[todayKey];
  const { blanks, days } = monthGrid(month);
  const canGoBack = month > startOfMonth(parseISO(h.start));
  const canGoForward = !isSameMonth(month, today);

  const haptic = useHaptic();
  // Set when today is ticked on this screen, so the check and the calendar cell animate
  // for a fresh tick but not on every visit.
  const [justMarked, setJustMarked] = useState(false);
  const flameKey = useRise(streak);

  const setToday = (m: "full" | "mini" | null) => {
    if (m) haptic(m === "full" ? "success" : "tick");
    setJustMarked(!!m);
    const next = mark(h, todayKey, m, today);
    setHabit(() => next);
    // Every full week of streak is a milestone worth backing up.
    if (m && isStreakMilestone(next, today)) noteMilestone("streak");
  };

  return (
    <div className="flex flex-col gap-3.5">
      <section className="flex flex-col gap-2.5 rounded-[20px] border border-border px-4 py-3.5">
        <div className="flex items-center justify-between">
          <p className="text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase">
            Habit stack
          </p>
          <button
            type="button"
            onClick={() => setConfirmNew(true)}
            className="-my-3 -mr-3 h-11 px-3 text-xs text-foreground/60 underline-offset-4 active:underline"
          >
            New habit
          </button>
        </div>
        <p className="font-heading text-[19px] leading-[1.3] font-semibold tracking-[-0.015em]">
          {s.lead}
          <span className="text-primary-ink">{s.habit}</span>.
        </p>
        <div className="flex items-center gap-2.5 border-t border-border pt-2.5">
          <span className="shrink-0 rounded-full border border-secondary px-2.5 py-[3px] text-xs font-semibold text-secondary-ink">
            2-min version
          </span>
          <span className="text-[13px] leading-[1.4] text-foreground/75">{h.mini}</span>
        </div>
      </section>

      <div className="flex items-center gap-3.5">
        <Flame
          key={flameKey}
          size={34}
          strokeWidth={2}
          aria-hidden
          className={cn(
            streak > 0 ? "text-primary-ink" : "text-foreground/30",
            flameKey > 0 && "fb-pop",
          )}
        />
        <div className="flex-1">
          <p className="font-heading text-[30px] leading-none font-bold tracking-[-0.025em]">
            <RollingNumber value={streak} /> {streak === 1 ? "day" : "days"}
          </p>
          <p className="mt-1 text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase">
            Current streak · best {best}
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

      <section aria-label="Calendar">
        <div className="mb-1.5 flex items-center justify-between">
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
            <h2 className="text-base font-semibold" aria-live="polite">
              {format(month, "MMMM yyyy")}
            </h2>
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
                  aria-label={editable ? `${label}. Tap to change` : label}
                  onClick={() => setHabit((x) => mark(x, k, x.log[k] ? null : "full", today))}
                  className={cn(
                    "flex size-[30px] items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                    // Expand the tap area to the full 44px cell.
                    "relative after:absolute after:-inset-[7px] after:content-['']",
                    st === "done" && "bg-primary text-primary-foreground",
                    st === "done" && justMarked && k === todayKey && "fb-pop",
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
          Forgot to tick a day? Tap it.
        </p>
      </section>

      <div
        className={cn(
          "flex items-start gap-2.5 rounded-[14px] p-3",
          n.level === "ok"
            ? "bg-primary/10 dark:bg-primary/25"
            : "bg-secondary/10 dark:bg-secondary/25",
        )}
        aria-live="polite"
      >
        {n.level === "ok" ? (
          <CircleCheck
            size={18}
            strokeWidth={2}
            aria-hidden
            className="mt-px shrink-0 text-primary-ink"
          />
        ) : (
          <TriangleAlert
            size={18}
            strokeWidth={2}
            aria-hidden
            className="mt-px shrink-0 text-secondary-ink"
          />
        )}
        <p className="text-[13px] leading-normal">
          <strong className="font-semibold">{n.title}</strong> {n.body}
        </p>
      </div>

      {todayMark ? (
        <div className="flex gap-2.5">
          <Button variant="outline" className="h-[52px] flex-1" onClick={() => setToday(null)}>
            Undo
          </Button>
          {todayMark === "mini" ? (
            <Button className="h-[52px] flex-[2] text-[15px]" onClick={() => setToday("full")}>
              <Check size={18} strokeWidth={2} aria-hidden /> Did the full habit
            </Button>
          ) : (
            <div className="flex h-[52px] flex-[2] items-center justify-center gap-2 rounded-full bg-primary/10 text-[15px] font-semibold text-primary-ink dark:bg-primary/25">
              <RingCheck size={20} animate={justMarked} /> Done today
            </div>
          )}
        </div>
      ) : (
        <div className="flex gap-2.5">
          <Button variant="outline" className="h-[52px] flex-1" onClick={() => setToday("mini")}>
            Did 2-min
          </Button>
          <Button className="h-[52px] flex-[2] text-[15px]" onClick={() => setToday("full")}>
            <Check size={18} strokeWidth={2} aria-hidden /> Mark today done
          </Button>
        </div>
      )}

      <AlertDialog open={confirmNew} onOpenChange={setConfirmNew}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-[20px]">
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle>Start a new habit?</AlertDialogTitle>
            <AlertDialogDescription>
              Dojo builds one habit at a time. This one's streak ends here; its history stays in
              your backups.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="mt-0">Keep this one</AlertDialogCancel>
            <AlertDialogAction onClick={onNewHabit}>New habit</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
