import { describe, expect, it } from "vitest";
import {
  DEFAULT_DURATIONS as D,
  ROUNDS,
  addSession,
  focusNow,
  formatClock,
  initialState,
  pause,
  remaining,
  reset,
  skip,
  start,
  statusLine,
  tick,
  todayStats,
  withDurations,
} from "../engine";

const MIN = 60_000;
const T0 = new Date(2026, 10, 20, 9, 0).getTime();

describe("focus timer engine", () => {
  it("starts at 25:00 focus, round 1", () => {
    const s = initialState();
    expect(s).toMatchObject({ phase: "focus", round: 1, status: "idle" });
    expect(formatClock(remaining(s, T0))).toBe("25:00");
  });

  it("counts down from a timestamp, and pause keeps the time left", () => {
    let s = start(initialState(), T0);
    expect(formatClock(remaining(s, T0 + 6 * MIN + 18_000))).toBe("18:42");
    s = pause(s, T0 + 6 * MIN + 18_000);
    expect(formatClock(remaining(s, T0 + 60 * MIN))).toBe("18:42");
    s = start(s, T0 + 60 * MIN);
    expect(s.endsAt).toBe(T0 + 60 * MIN + 18 * MIN + 42_000);
  });

  it("ends focus with an event and starts the break by itself, timed from the end", () => {
    const s = start(initialState(), T0);
    const r = tick(s, D, T0 + 25 * MIN + 3000);
    expect(r.events).toEqual([{ type: "focusDone", at: T0 + 25 * MIN, minutes: 25 }]);
    expect(r.state).toMatchObject({
      phase: "break",
      round: 1,
      status: "running",
      endsAt: T0 + 30 * MIN,
    });
  });

  it("waits for Start after a break, and moves to the next round", () => {
    const s = tick(start(initialState(), T0), D, T0 + 25 * MIN).state;
    const r = tick(s, D, T0 + 30 * MIN);
    expect(r.events).toEqual([{ type: "breakDone", at: T0 + 30 * MIN, phase: "break" }]);
    expect(r.state).toMatchObject({
      phase: "focus",
      round: 2,
      status: "idle",
      remainingMs: 25 * MIN,
    });
  });

  it("catches up on a focus and its break after the phone slept", () => {
    const r = tick(start(initialState(), T0), D, T0 + 3 * 60 * MIN);
    expect(r.events.map((e) => e.type)).toEqual(["focusDone", "breakDone"]);
    expect(r.state).toMatchObject({ phase: "focus", round: 2, status: "idle" });
  });

  it("takes a long break after round 4, then goes back to round 1", () => {
    let s = { ...initialState(), round: ROUNDS };
    s = tick(start(s, T0), D, T0 + 25 * MIN).state;
    expect(s).toMatchObject({ phase: "long", endsAt: T0 + 40 * MIN });
    s = tick(s, D, T0 + 40 * MIN).state;
    expect(s).toMatchObject({ phase: "focus", round: 1 });
  });

  it("skip moves on without logging a session", () => {
    const s = skip(start(initialState(), T0), D, T0 + MIN);
    expect(s).toMatchObject({ phase: "break", status: "running", endsAt: T0 + 6 * MIN });
    expect(skip(s, D, T0 + 2 * MIN)).toMatchObject({ phase: "focus", round: 2, status: "idle" });
  });

  it("focus on a task: starts or resumes focus, ends a break, leaves running focus alone", () => {
    expect(focusNow(initialState(), D, T0)).toMatchObject({
      phase: "focus",
      status: "running",
      endsAt: T0 + 25 * MIN,
    });
    const paused = pause(start(initialState(), T0), T0 + 5 * MIN);
    expect(focusNow(paused, D, T0 + 9 * MIN).endsAt).toBe(T0 + 29 * MIN);
    const onBreak = skip(start(initialState(), T0), D, T0 + MIN);
    expect(focusNow(onBreak, D, T0 + 2 * MIN)).toMatchObject({
      phase: "focus",
      round: 2,
      status: "running",
    });
    const running = start(initialState(), T0);
    expect(focusNow(running, D, T0 + MIN)).toBe(running);
  });

  it("reset restarts the phase; resetting again goes back to round 1", () => {
    const s = { ...initialState(), round: 3, status: "paused" as const, remainingMs: 4 * MIN };
    const once = reset(s, D);
    expect(once).toMatchObject({ round: 3, status: "idle", remainingMs: 25 * MIN });
    expect(reset(once, D)).toMatchObject({ round: 1 });
  });

  it("new durations apply to a phase that hasn't started", () => {
    const d = { ...D, focusMin: 50 };
    expect(withDurations(initialState(), d).remainingMs).toBe(50 * MIN);
    const running = start(initialState(), T0);
    expect(withDurations(running, d)).toBe(running);
  });

  it("logs each session once even if two tabs report it", () => {
    const e = { type: "focusDone" as const, at: T0, minutes: 25 };
    const once = addSession([], e, "DSA");
    expect(addSession(once, e, "DSA")).toBe(once);
    expect(once[0]).toMatchObject({ label: "DSA", minutes: 25 });
  });

  it("counts only today's sessions for the status line", () => {
    const now = new Date(T0);
    const list = [
      { id: 1, at: new Date(2026, 10, 19, 22).toISOString(), minutes: 25, label: "" },
      { id: 2, at: new Date(2026, 10, 20, 8).toISOString(), minutes: 25, label: "" },
      { id: 3, at: new Date(2026, 10, 20, 8, 40).toISOString(), minutes: 25, label: "" },
    ];
    expect(statusLine(todayStats(list, now))).toBe("2 sessions today · 50 min");
    expect(statusLine(todayStats([], now))).toBe("Ready for a focus session");
  });
});
