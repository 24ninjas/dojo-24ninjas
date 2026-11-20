import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Check, ChevronRight, CircleCheck, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BackupNudge } from "@/components/Nudges";
import { TodayDate } from "@/components/TodayDate";
import { todayStats } from "@/tools/focus-timer/engine";
import { useSessions } from "@/tools/focus-timer/store";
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
import { toggleDone, topToday } from "@/tools/task-list/matrix";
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
  children,
}: {
  title: string;
  toolId: string;
  toolName: string;
  view?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title}>
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] leading-6 font-semibold">{title}</h2>
        <Link
          to="/tools/$toolId"
          params={{ toolId }}
          search={view ? { view } : {}}
          className="-mr-2 inline-flex min-h-11 items-center gap-1 px-2 text-[13px] font-semibold text-primary-ink"
        >
          {toolName}
          <ChevronRight size={15} strokeWidth={2} aria-hidden />
        </Link>
      </div>
      {children}
    </section>
  );
}

const box = "overflow-hidden rounded-[18px] border border-border";
const emptyText = "px-3.5 py-3 text-sm text-foreground/60";

export function TodayView() {
  const now = new Date();
  const [tasks, setTasks, tasksReady] = useTasks();
  const [habit, setHabit, habitReady] = useHabit();
  const [topics, , topicsReady] = useTopics();
  const [sessions] = useSessions();
  const ready = tasksReady && habitReady && topicsReady;

  const top = topToday(tasks);
  const due = dueToday(topics, now);
  const focus = todayStats(sessions, now);
  const todayKey = habitKey(now);
  const habitDone = habit ? !!habit.log[todayKey] : false;

  return (
    <div className="mx-auto max-w-md pb-28">
      <header className="px-6 pt-4">
        <TodayDate className="text-xs leading-4 tracking-[0.3em] text-foreground/60 uppercase" />
        <h1 className="mt-1.5 text-[30px] leading-[1.05] font-bold">
          Your plan for <span className="text-primary-ink">today</span>.
        </h1>
      </header>

      <main className="flex flex-col gap-2.5 px-6 pt-2.5">
        <BackupNudge />
        {ready && (
          <>
            <Section title="Top 3 tasks" toolId="task-list" toolName="Task List" view="top">
              {top.length === 0 ? (
                <p className={`${box} ${emptyText}`}>
                  No top 3 picked yet. Pick them in the Task List.
                </p>
              ) : (
                <ul className={`${box} grid gap-px bg-border`}>
                  {top.map((t) => (
                    <li key={t.id} className="bg-background">
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3.5 py-2.5 text-sm leading-[1.35]">
                        <input
                          type="checkbox"
                          checked={t.done}
                          onChange={() =>
                            void setTasks((l) => l.map((x) => (x.id === t.id ? toggleDone(x) : x)))
                          }
                          className="size-5 shrink-0 cursor-pointer accent-primary"
                        />
                        <span className={t.done ? "text-foreground/60 line-through" : ""}>
                          {t.text}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Habit" toolId="habit-tracker" toolName="Habit Tracker">
              {!habit ? (
                <p className={`${box} ${emptyText}`}>
                  No habit yet. Stack a tiny one in the Habit Tracker.
                </p>
              ) : (
                <div className={`${box} flex items-center gap-3 py-3 pr-3 pl-3.5`}>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-[1.35] font-medium">
                      {habit.will.charAt(0).toUpperCase() + habit.will.slice(1)}
                    </p>
                    <p className="mt-0.5 text-xs text-foreground/60">
                      After I {habit.after} · {currentStreak(habit, now)}-day streak
                    </p>
                  </div>
                  {habitDone ? (
                    <span className="inline-flex h-11 shrink-0 items-center gap-1.5 px-2 text-[13px] font-semibold text-primary-ink">
                      <CircleCheck size={16} strokeWidth={2} aria-hidden /> Done
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      className="h-11 shrink-0 px-4"
                      onClick={() => {
                        const next = mark(habit, todayKey, "full", now);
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
            >
              {due.length === 0 ? (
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

            <div className="flex items-center gap-3 rounded-[18px] border border-border py-2.5 pr-2.5 pl-3.5">
              <Timer size={20} strokeWidth={2} aria-hidden className="shrink-0 text-primary-ink" />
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
          </>
        )}
      </main>
    </div>
  );
}
