/*
 * Pomodoro state machine, kept free of React and timers so it is easy to test.
 *
 * Time is tracked as an end timestamp, not a countdown, so the timer stays correct
 * when Android throttles a background tab or the student reloads the page.
 *
 * Flow: focus -> break -> focus -> ... ; after the last round, a long break, then round 1.
 * When focus ends, the break starts by itself (PRD journey step 4). When a break ends,
 * the next focus waits for the student to tap Start.
 */

export type Phase = "focus" | "break" | "long";
export type Status = "idle" | "running" | "paused";

export type Durations = { focusMin: number; breakMin: number; longMin: number };
export const DEFAULT_DURATIONS: Durations = { focusMin: 25, breakMin: 5, longMin: 15 };
export const ROUNDS = 4;

export const DURATION_LIMITS: Record<keyof Durations, [number, number]> = {
  focusMin: [5, 90],
  breakMin: [1, 30],
  longMin: [5, 60],
};

export type TimerState = {
  phase: Phase;
  /** 1-based focus round within the cycle of ROUNDS. */
  round: number;
  status: Status;
  /** When running: the epoch ms at which this phase ends. */
  endsAt: number | null;
  /** When idle or paused: ms left in this phase. */
  remainingMs: number;
};

export type Session = {
  /** The focus phase's end time; doubles as a de-duplication id across tabs. */
  id: number;
  /** ISO time the session finished. */
  at: string;
  minutes: number;
  label: string;
};

/** Something the UI should react to (alert, log a session). */
export type TimerEvent =
  | { type: "focusDone"; at: number; minutes: number }
  | { type: "breakDone"; at: number; phase: "break" | "long" };

const MIN = 60_000;

export function phaseMs(phase: Phase, d: Durations) {
  return (phase === "focus" ? d.focusMin : phase === "break" ? d.breakMin : d.longMin) * MIN;
}

export function initialState(d: Durations = DEFAULT_DURATIONS): TimerState {
  return {
    phase: "focus",
    round: 1,
    status: "idle",
    endsAt: null,
    remainingMs: phaseMs("focus", d),
  };
}

export function remaining(s: TimerState, now: number) {
  return s.status === "running" && s.endsAt !== null ? Math.max(0, s.endsAt - now) : s.remainingMs;
}

export function start(s: TimerState, now: number): TimerState {
  if (s.status === "running") return s;
  return { ...s, status: "running", endsAt: now + s.remainingMs };
}

export function pause(s: TimerState, now: number): TimerState {
  if (s.status !== "running") return s;
  return { ...s, status: "paused", endsAt: null, remainingMs: remaining(s, now) };
}

/**
 * Reset this phase to its full length and stop. Resetting a phase that is already
 * fresh goes back to round 1 focus, so two taps start the whole cycle over.
 */
export function reset(s: TimerState, d: Durations): TimerState {
  const full = phaseMs(s.phase, d);
  if (s.status === "idle" && s.remainingMs === full) return initialState(d);
  return { ...s, status: "idle", endsAt: null, remainingMs: full };
}

/** The phase that follows `s` (and its round). */
function next(s: TimerState): { phase: Phase; round: number } {
  if (s.phase === "focus") return { phase: s.round >= ROUNDS ? "long" : "break", round: s.round };
  if (s.phase === "break") return { phase: "focus", round: s.round + 1 };
  return { phase: "focus", round: 1 };
}

/**
 * "Focus on this task" from a top 3 list: start (or resume) focus now. During a break it
 * ends the break and starts the next focus round. A focus already running carries on.
 */
export function focusNow(s: TimerState, d: Durations, now: number): TimerState {
  const focus = s.phase === "focus" ? s : skip(s, d, now);
  return start(focus, now);
}

/** Move to the next phase without counting the current one (the Skip button). */
export function skip(s: TimerState, d: Durations, now: number): TimerState {
  const n = next(s);
  // Skipping focus goes straight into the break, running; skipping a break waits for Start.
  if (n.phase !== "focus") {
    return {
      ...n,
      status: "running",
      endsAt: now + phaseMs(n.phase, d),
      remainingMs: phaseMs(n.phase, d),
    };
  }
  return { ...n, status: "idle", endsAt: null, remainingMs: phaseMs(n.phase, d) };
}

/**
 * Advance through every phase that has ended by `now`. Usually that is zero or one;
 * after the phone slept for a while it can be a focus and then its break.
 */
export function tick(
  s: TimerState,
  d: Durations,
  now: number,
): { state: TimerState; events: TimerEvent[] } {
  const events: TimerEvent[] = [];
  let cur = s;
  while (cur.status === "running" && cur.endsAt !== null && now >= cur.endsAt) {
    const endedAt = cur.endsAt;
    const n = next(cur);
    if (cur.phase === "focus") {
      events.push({ type: "focusDone", at: endedAt, minutes: d.focusMin });
      // The break starts from when focus ended, not from when we noticed.
      cur = {
        ...n,
        status: "running",
        endsAt: endedAt + phaseMs(n.phase, d),
        remainingMs: phaseMs(n.phase, d),
      };
    } else {
      events.push({ type: "breakDone", at: endedAt, phase: cur.phase });
      cur = { ...n, status: "idle", endsAt: null, remainingMs: phaseMs(n.phase, d) };
    }
  }
  return { state: cur, events };
}

/** Apply new durations. A phase that has not started yet picks up the new length. */
export function withDurations(s: TimerState, d: Durations): TimerState {
  if (s.status !== "idle") return s;
  return { ...s, remainingMs: phaseMs(s.phase, d) };
}

export function clampDuration(key: keyof Durations, v: number) {
  const [lo, hi] = DURATION_LIMITS[key];
  return Math.min(hi, Math.max(lo, Math.round(v)));
}

/** Append a finished focus session, ignoring one another tab already logged. */
export function addSession(
  list: Session[],
  e: Extract<TimerEvent, { type: "focusDone" }>,
  label: string,
) {
  if (list.some((x) => x.id === e.at)) return list;
  return [...list, { id: e.at, at: new Date(e.at).toISOString(), minutes: e.minutes, label }];
}

function sameLocalDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function todayStats(list: Session[], now = new Date()) {
  const today = list.filter((x) => sameLocalDay(new Date(x.at), now));
  return { count: today.length, minutes: today.reduce((n, x) => n + x.minutes, 0) };
}

export function formatClock(ms: number) {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function statusLine({ count, minutes }: { count: number; minutes: number }) {
  if (count === 0) return "Ready for a focus session";
  return `${count} session${count === 1 ? "" : "s"} today · ${minutes} min`;
}
