import { Link } from "@tanstack/react-router";
import { ChevronRight, Timer } from "lucide-react";
import { RingCheck } from "@/components/feedback";
import { cn } from "@/lib/utils";
import { PHASE_LABEL, formatClock, phaseMs, remaining, todayStats } from "./engine";
import { useMiniBar, useNow, usePrefs, useRecentFinish, useTimer } from "./live";
import { useFocusLabel, useSessions } from "./store";

const pill =
  "relative flex h-12 items-center gap-3 overflow-hidden rounded-full border border-border bg-background pr-3 pl-4 active:bg-muted";

/**
 * Docked above the bottom menu: the running timer on every screen but the Focus Timer,
 * or "Start focus" on Today when no timer is running. Tap to open the Focus Timer.
 */
export function FocusMiniBar() {
  const mode = useMiniBar();
  const visible = mode === "live";
  const [timer] = useTimer();
  const [prefs] = usePrefs();
  const [label] = useFocusLabel();
  const running = timer.status === "running";
  const now = useNow(visible && running);
  const finish = useRecentFinish();
  const [sessions] = useSessions();
  if (mode === "start") {
    const today = todayStats(sessions);
    return (
      <div className="mx-auto max-w-md px-4 pb-2">
        <Link to="/tools/$toolId" params={{ toolId: "focus-timer" }} className={pill}>
          <Timer size={18} strokeWidth={2} aria-hidden className="shrink-0 text-primary-ink" />
          <span className="text-[15px] font-semibold text-primary-ink">Start focus</span>
          <span className="min-w-0 flex-1 truncate text-[13px] text-foreground/70">
            {today.count
              ? `${today.count} session${today.count === 1 ? "" : "s"} · ${today.minutes} min today`
              : `${prefs.focusMin} min, one task`}
          </span>
          <ChevronRight
            size={18}
            strokeWidth={2}
            aria-hidden
            className="shrink-0 text-foreground/50"
          />
        </Link>
      </div>
    );
  }
  if (!visible) return null;

  const left = remaining(timer, now);
  const total = phaseMs(timer.phase, prefs);
  const isBreak = timer.phase !== "focus";
  const ready = timer.status === "idle";
  const text =
    finish?.type === "focusDone"
      ? "Focus done · break started"
      : ready
        ? `Round ${timer.round} ready · tap to start`
        : timer.status === "paused"
          ? `Paused${label && !isBreak ? ` · ${label}` : ""}`
          : isBreak
            ? PHASE_LABEL[timer.phase]
            : label || "Focus";

  return (
    <div className="mx-auto max-w-md px-4 pb-2">
      <Link
        to="/tools/$toolId"
        params={{ toolId: "focus-timer" }}
        aria-label={`Focus Timer: ${text}, ${formatClock(left)} left. Open`}
        className={pill}
      >
        {finish?.type === "focusDone" ? (
          <RingCheck size={18} className="text-primary-ink" />
        ) : (
          <span
            aria-hidden
            className={cn(
              "size-2.5 shrink-0 rounded-full",
              isBreak ? "bg-secondary" : "bg-primary",
              running && "animate-pulse",
            )}
          />
        )}
        <span className="font-heading text-[17px] font-semibold tabular-nums">
          {formatClock(left)}
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px] text-foreground/70">{text}</span>
        <ChevronRight
          size={18}
          strokeWidth={2}
          aria-hidden
          className="shrink-0 text-foreground/50"
        />
        <span
          aria-hidden
          className={cn(
            "absolute bottom-0 left-0 h-[2px] transition-[width] duration-300 ease-linear",
            isBreak ? "bg-secondary" : "bg-primary",
          )}
          style={{ width: `${Math.round((1 - left / total) * 100)}%` }}
        />
      </Link>
    </div>
  );
}
