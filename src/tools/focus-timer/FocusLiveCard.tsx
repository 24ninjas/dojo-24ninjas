import { Link } from "@tanstack/react-router";
import { Pause, Play } from "lucide-react";
import { RingCheck } from "@/components/feedback";
import { cn } from "@/lib/utils";
import { unlockAudio } from "./alerts";
import { PHASE_LABEL, ROUNDS, formatClock, pause, phaseMs, remaining, start } from "./engine";
import { inProgress, useNow, usePrefs, useRecentFinish, useTimer } from "./live";
import { useFocusLabel } from "./store";

/**
 * Today's live focus card: shown at the top while a timer is in progress, with the
 * countdown, what it's for, and Pause / Resume / Start. Renders nothing otherwise.
 */
export function FocusLiveCard() {
  const [timer, setTimer, ready] = useTimer();
  const [prefs] = usePrefs();
  const [label] = useFocusLabel();
  const running = timer.status === "running";
  const now = useNow(running);
  const finish = useRecentFinish();
  if (!ready || !inProgress(timer)) return null;

  const left = remaining(timer, now);
  const total = phaseMs(timer.phase, prefs);
  const isBreak = timer.phase !== "focus";
  const waiting = timer.status === "idle";
  const heading = waiting
    ? `Round ${timer.round} of ${ROUNDS} ready`
    : `${PHASE_LABEL[timer.phase]}${timer.status === "paused" ? " · paused" : ""}`;
  const toggle = () => {
    const t = Date.now();
    if (running) void setTimer((s) => pause(s, t));
    else {
      unlockAudio();
      void setTimer((s) => start(s, t));
    }
  };

  return (
    <section
      aria-label="Focus timer"
      className={cn(
        "flex flex-col gap-3 rounded-[20px] border-[1.5px] p-4",
        isBreak ? "border-secondary" : "border-primary",
      )}
    >
      <div className="flex items-start gap-3">
        <Link
          to="/tools/$toolId"
          params={{ toolId: "focus-timer" }}
          className="min-w-0 flex-1"
          aria-label={`${heading}. ${formatClock(left)} left. Open Focus Timer`}
        >
          <p
            className={cn(
              "text-xs leading-4 tracking-[0.1em] uppercase",
              isBreak ? "text-secondary-ink" : "text-primary-ink",
            )}
          >
            {heading}
          </p>
          <p className="mt-1 font-heading text-[40px] leading-none font-bold tracking-[-0.03em] tabular-nums">
            {formatClock(left)}
          </p>
          <p className="mt-1.5 truncate text-[13px] text-foreground/70">
            {finish?.type === "focusDone" ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-primary-ink">
                <RingCheck size={16} /> Focus done. Take a break.
              </span>
            ) : waiting ? (
              "Break over. Start when you're ready."
            ) : isBreak ? (
              "Stand up, stretch, drink some water."
            ) : (
              label || "Focusing"
            )}
          </p>
        </Link>
        <button
          type="button"
          onClick={toggle}
          aria-label={running ? "Pause" : waiting ? "Start" : "Resume"}
          className={cn(
            "flex size-14 shrink-0 items-center justify-center rounded-full text-white active:opacity-90",
            isBreak ? "bg-secondary" : "bg-primary",
          )}
        >
          {running ? (
            <Pause size={20} fill="currentColor" strokeWidth={0} aria-hidden />
          ) : (
            <Play size={20} fill="currentColor" strokeWidth={0} aria-hidden />
          )}
        </button>
      </div>
      <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300 ease-linear",
            isBreak ? "bg-secondary" : "bg-primary",
          )}
          style={{ width: `${Math.round((1 - left / total) * 100)}%` }}
        />
      </div>
    </section>
  );
}
