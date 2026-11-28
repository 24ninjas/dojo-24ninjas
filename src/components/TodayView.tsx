import { useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  ListChecks,
  Target,
  Timer,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrushCheck, RingCheck, RollingNumber } from "@/components/feedback";
import { useHaptic } from "@/lib/feedback";
import { cn } from "@/lib/utils";
import { BackupNudge, InstallNudge } from "@/components/Nudges";
import { TodayDate } from "@/components/TodayDate";
import { todayStats } from "@/tools/focus-timer/engine";
import { FocusOnButton } from "@/tools/focus-timer/FocusOnButton";
import { useSessions } from "@/tools/focus-timer/store";
import { deadlineText, type Goal } from "@/tools/goal-builder/smart";
import { useGoals } from "@/tools/goal-builder/store";
import { noteMilestone } from "@/lib/reminders";
import {
  currentStreak,
  key as habitKey,
  isStreakMilestone,
  mark,
} from "@/tools/habit-tracker/habits";
import { useHabit } from "@/tools/habit-tracker/store";
import { dueToday } from "@/tools/revision-planner/spaced";
import { useTopics } from "@/tools/revision-planner/store";
import { finishesTop3, toggleDone, topToday } from "@/tools/task-list/matrix";
import { useTasks } from "@/tools/task-list/store";

/*
 * Today (FR-12): one glance across tools. It reads each tool's own data through the
 * tool's store hooks and changes nothing the tool itself wouldn't.
 */

function Section({
  title,
  toolId,
  toolName,
  view,
  showLink = true,
  children,
}: {
  title: string;
  toolId: string;
  toolName: string;
  view?: string;
  /** Hidden while the section is empty: the empty card itself is the way in. */
  showLink?: boolean;
  children: ReactNode;
}) {
  return (
    <section aria-label={title}>
      <div className="flex min-h-11 items-center justify-between">
        <h2 className="text-[17px] leading-6 font-semibold">{title}</h2>
        {showLink && (
          <Link
            to="/tools/$toolId"
            params={{ toolId }}
            search={view ? { view } : {}}
            className="-mr-2 inline-flex min-h-11 items-center gap-1 px-2 text-[13px] font-semibold text-primary-ink"
          >
            {toolName}
            <ChevronRight size={15} strokeWidth={2} aria-hidden />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

const box = "overflow-hidden rounded-[18px] border border-border";
const emptyText = "px-3.5 py-3 text-sm text-foreground/60";

/** An empty section's call to action: the whole card opens the tool. */
function StartCard({
  toolId,
  view,
  icon: Icon,
  children,
}: {
  toolId: string;
  view?: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <Link
      to="/tools/$toolId"
      params={{ toolId }}
      search={view ? { view } : {}}
      className={`${box} flex min-h-[52px] items-center gap-3 py-3 pr-3 pl-3.5 text-[15px] font-semibold text-primary-ink active:bg-muted`}
    >
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 dark:bg-primary/30"
      >
        <Icon size={17} strokeWidth={2} />
      </span>
      <span className="flex-1">{children}</span>
      <ChevronRight size={18} strokeWidth={2} aria-hidden className="shrink-0" />
    </Link>
  );
}

/** One SMART goal: statement, progress bar and deadline. Tapping opens Goal Builder. */
function GoalSummary({ goal: g, now, className }: { goal: Goal; now: Date; className?: string }) {
  const pct = Math.round((g.progress / g.target) * 100);
  const when = deadlineText(g, now);
  return (
    <Link
      to="/tools/$toolId"
      params={{ toolId: "goal-builder" }}
      aria-label={`Goal: ${g.statement}. ${g.progress} of ${g.target} ${g.unit}. ${when}. Open Goal Builder`}
      className={cn(
        "flex flex-col gap-2.5 rounded-[20px] border border-border p-4 active:bg-muted",
        className,
      )}
    >
      <p className="font-heading text-[17px] leading-[1.35] font-semibold tracking-[-0.015em]">
        {g.statement}
      </p>
      <div aria-hidden className="mt-auto h-2 overflow-hidden rounded-full bg-foreground/10">
        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-[13px] text-foreground/70">
        <span className="font-semibold text-foreground tabular-nums">
          {g.progress} / {g.target}
        </span>{" "}
        {g.unit} · {when}
      </p>
    </Link>
  );
}

const arrowBtn =
  "flex size-11 shrink-0 items-center justify-center rounded-full border border-border text-foreground/70 active:bg-muted disabled:opacity-30";

/**
 * Active goals at the top of Today. One goal fills the width; several sit side by side
 * to swipe through (the next one peeks in), with arrow buttons and dots as a hint.
 */
function GoalCarousel({ goals, now }: { goals: Goal[]; now: Date }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  if (goals.length === 1) return <GoalSummary goal={goals[0]!} now={now} />;

  const cards = () => Array.from(track.current?.children ?? []) as HTMLElement[];
  const goTo = (i: number) => {
    const card = cards()[i];
    if (!card || !track.current) return;
    track.current.scrollTo({
      left: card.offsetLeft - track.current.offsetLeft,
      behavior: "smooth",
    });
  };
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const x = el.scrollLeft;
    const offsets = cards().map((c) => Math.abs(c.offsetLeft - el.offsetLeft - x));
    setIndex(offsets.indexOf(Math.min(...offsets)));
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label="Active goals">
      <div
        ref={track}
        onScroll={onScroll}
        className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-2.5 overflow-x-auto px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {goals.map((g) => (
          <GoalSummary key={g.id} goal={g} now={now} className="w-[88%] shrink-0 snap-start" />
        ))}
      </div>
      <div className="mt-1.5 flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous goal"
          disabled={index === 0}
          onClick={() => goTo(index - 1)}
          className={arrowBtn}
        >
          <ChevronLeft size={18} strokeWidth={2} aria-hidden />
        </button>
        <div className="flex items-center gap-1.5" aria-live="polite">
          <span className="sr-only">
            Goal {index + 1} of {goals.length}
          </span>
          {goals.map((g, i) => (
            <span
              key={g.id}
              aria-hidden
              className={cn(
                "h-1.5 rounded-full transition-[width]",
                i === index ? "w-4 bg-primary" : "w-1.5 bg-foreground/20",
              )}
            />
          ))}
        </div>
        <button
          type="button"
          aria-label="Next goal"
          disabled={index === goals.length - 1}
          onClick={() => goTo(index + 1)}
          className={arrowBtn}
        >
          <ChevronRight size={18} strokeWidth={2} aria-hidden />
        </button>
      </div>
    </div>
  );
}

export function TodayView() {
  const now = new Date();
  const [tasks, setTasks, tasksReady] = useTasks();
  const [habit, setHabit, habitReady] = useHabit();
  const [topics, , topicsReady] = useTopics();
  const [goals, , goalsReady] = useGoals();
  const [sessions] = useSessions();
  const haptic = useHaptic();
  // Animate the habit's check only when it was just ticked here, not on every visit.
  const [justMarked, setJustMarked] = useState(false);
  const ready = tasksReady && habitReady && topicsReady && goalsReady;

  const top = topToday(tasks);
  const due = dueToday(topics, now);
  const focus = todayStats(sessions, now);
  const todayKey = habitKey(now);
  const habitDone = habit ? !!habit.log[todayKey] : false;
  // Goals still in progress, soonest deadline first (as in Goal Builder).
  const activeGoals = goals
    .filter((g) => !g.doneAt)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  // "Start focus" earns its place once there is work to focus on (or focus already done).
  const showFocus = tasks.some((t) => !t.done) || focus.count > 0;

  return (
    <div className="mx-auto max-w-md pb-32">
      <header className="px-6 pt-3">
        <TodayDate className="text-xs leading-4 tracking-[0.3em] text-foreground/60 uppercase" />
        <h1 className="mt-2 text-[30px] leading-[1.05] font-bold">
          Train daily. Unlock <span className="text-primary-ink">ninja</span> mode.
        </h1>
      </header>

      <main className="flex flex-col gap-2.5 px-6 pt-4">
        <BackupNudge />
        <InstallNudge />
        {ready && (
          <>
            <Section
              title="Goal"
              toolId="goal-builder"
              toolName="Goal Builder"
              showLink={activeGoals.length > 0}
            >
              {activeGoals.length ? (
                <GoalCarousel goals={activeGoals} now={now} />
              ) : (
                <StartCard toolId="goal-builder" icon={Target}>
                  {goals.length ? "Set your next SMART goal" : "Set a SMART goal"}
                </StartCard>
              )}
            </Section>

            <Section
              title="Top 3 tasks"
              toolId="task-list"
              toolName="Task List"
              view="top"
              showLink={top.length > 0}
            >
              {tasks.length === 0 ? (
                <StartCard toolId="task-list" icon={ListChecks}>
                  Start adding your tasks
                </StartCard>
              ) : top.length === 0 ? (
                <StartCard toolId="task-list" view="top" icon={ListChecks}>
                  Pick your top 3 for today
                </StartCard>
              ) : (
                <ul className={`${box} grid gap-px bg-border`}>
                  {top.map((t) => (
                    <li key={t.id} className="flex items-center bg-background pr-1.5">
                      <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 py-2.5 pl-3.5 text-sm leading-[1.35]">
                        <BrushCheck
                          checked={t.done}
                          onChange={() => {
                            if (!t.done) haptic(finishesTop3(tasks, t.id) ? "success" : "tick");
                            void setTasks((l) => l.map((x) => (x.id === t.id ? toggleDone(x) : x)));
                          }}
                        />
                        <span
                          className={`fb-strike transition-colors ${t.done ? "text-foreground/60" : ""}`}
                          data-done={t.done}
                        >
                          {t.text}
                        </span>
                      </label>
                      {!t.done && <FocusOnButton text={t.text} />}
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section
              title="Habit"
              toolId="habit-tracker"
              toolName="Habit Tracker"
              showLink={!!habit}
            >
              {!habit ? (
                <StartCard toolId="habit-tracker" icon={Flame}>
                  Start a tiny habit
                </StartCard>
              ) : (
                <div className={`${box} flex items-center gap-3 py-3 pr-3 pl-3.5`}>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-[1.35] font-medium">
                      {habit.will.charAt(0).toUpperCase() + habit.will.slice(1)}
                    </p>
                    <p className="mt-0.5 text-xs text-foreground/60">
                      After I {habit.after} · <RollingNumber value={currentStreak(habit, now)} />
                      -day streak
                    </p>
                  </div>
                  {habitDone ? (
                    <span className="inline-flex h-11 shrink-0 items-center gap-1.5 px-2 text-[13px] font-semibold text-primary-ink">
                      <RingCheck size={18} animate={justMarked} /> Done
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      className="h-11 shrink-0 px-4"
                      onClick={() => {
                        const next = mark(habit, todayKey, "full", now);
                        haptic("success");
                        setJustMarked(true);
                        void setHabit(next);
                        if (isStreakMilestone(next, now)) noteMilestone("streak");
                      }}
                    >
                      <Check size={16} strokeWidth={2} aria-hidden /> Mark done
                    </Button>
                  )}
                </div>
              )}
            </Section>

            <Section
              title={due.length ? `Revisions due · ${due.length}` : "Revisions due"}
              toolId="revision-planner"
              toolName="Revision Planner"
              showLink={topics.length > 0}
            >
              {topics.length === 0 ? (
                <StartCard toolId="revision-planner" icon={BookOpen}>
                  Add a topic you studied
                </StartCard>
              ) : due.length === 0 ? (
                <p className={`${box} ${emptyText}`}>Nothing to revise today.</p>
              ) : (
                <ul className={`${box} grid gap-px bg-border`}>
                  {due.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center gap-2.5 bg-background px-3.5 py-2.5"
                    >
                      <span className="shrink-0 rounded-full border border-primary px-[9px] py-0.5 text-[11px] font-semibold text-primary-ink">
                        {t.subject}
                      </span>
                      <span className="min-w-0 flex-1 text-sm leading-[1.35]">{t.title}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            {showFocus && (
              <div className="mt-2.5 flex items-center gap-3 rounded-[18px] border border-border py-2.5 pr-2.5 pl-3.5">
                <Timer
                  size={20}
                  strokeWidth={2}
                  aria-hidden
                  className="shrink-0 text-primary-ink"
                />
                <p className="flex-1 text-[13px] leading-[18px] text-foreground/75">
                  <strong className="font-semibold text-foreground">
                    {focus.count} focus session{focus.count === 1 ? "" : "s"}
                  </strong>{" "}
                  · {focus.minutes} min today
                </p>
                <Link
                  to="/tools/$toolId"
                  params={{ toolId: "focus-timer" }}
                  className="inline-flex h-11 shrink-0 items-center rounded-full bg-secondary px-4 text-[13px] font-semibold text-secondary-foreground"
                >
                  Start focus
                </Link>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
