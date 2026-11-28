import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocation } from "@tanstack/react-router";
import { useStored } from "@/lib/storage";
import { initialState, todayStats, type TimerEvent, type TimerState } from "./engine";
import { useTasks } from "@/tools/task-list/store";
import { DEFAULT_PREFS, NS, useSessions, type FocusPrefs } from "./store";

/*
 * Live Focus Timer state shared across screens: the timer itself, a ticking clock for
 * countdowns, and a signal when a phase just ended while Dojo was open (so the Focus
 * Timer, the mini bar and Today can all show the "done" moment).
 */

export function useTimer() {
  return useStored<TimerState>(NS, "timer", initialState());
}

export function usePrefs() {
  return useStored<FocusPrefs>(NS, "prefs", DEFAULT_PREFS);
}

/** Date.now(), refreshed every `ms` while `active`, for countdowns. */
export function useNow(active: boolean, ms = 250) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [active, ms]);
  return now;
}

/** A timer can be "in progress" without running: paused, or waiting to start round 2+. */
export function inProgress(t: TimerState) {
  return t.status !== "idle" || (t.phase === "focus" && t.round > 1);
}

type Finish = { type: TimerEvent["type"]; at: number };
let lastFinish: Finish | null = null;
const listeners = new Set<() => void>();

/** Called by FocusRunner when a phase ends while Dojo is open. */
export function announceFinish(type: TimerEvent["type"]) {
  lastFinish = { type, at: Date.now() };
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** The phase end that happened in the last `ms`, if any; clears itself after that. */
export function useRecentFinish(ms = 2600) {
  const finish = useSyncExternalStore(
    subscribe,
    () => lastFinish,
    () => null,
  );
  const [, rerender] = useState(0);
  const left = finish ? finish.at + ms - Date.now() : 0;
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => rerender((n) => n + 1), left);
    return () => clearTimeout(id);
  }, [finish, left]);
  return left > 0 ? finish : null;
}

/**
 * What the bar above the bottom menu shows: the timer while one is in progress (every
 * screen but the Focus Timer itself), or on Today a "Start focus" bar once there is
 * something to focus on (open tasks) or focus already done today. Null hides it.
 */
export function useMiniBar(): "live" | "start" | null {
  const [timer, , timerReady] = useTimer();
  const [tasks, , tasksReady] = useTasks();
  const [sessions, , sessionsReady] = useSessions();
  const { pathname } = useLocation();
  if (!timerReady || pathname === "/tools/focus-timer") return null;
  if (inProgress(timer)) return "live";
  if (pathname !== "/" || !tasksReady || !sessionsReady) return null;
  const work = tasks.some((t) => !t.done) || todayStats(sessions).count > 0;
  return work ? "start" : null;
}
