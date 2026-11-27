import { describe, expect, it } from "vitest";
import {
  EXAMPLES,
  bestStreak,
  currentStreak,
  dayState,
  mark,
  monthCount,
  monthGrid,
  newHabit,
  nudge,
  sentence,
  statusLine,
  type Habit,
} from "../habits";

const today = new Date(2026, 10, 20); // Fri 20 Nov 2026
const d = (day: number, m = 10) => new Date(2026, m, day);
const k = (day: number, m = 11) =>
  `2026-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

/** The mockup's habit: started 1 Nov, done every day to the 19th except the 9th and 14th. */
function mockupHabit(): Habit {
  let h = newHabit(EXAMPLES[0]!, d(1), "h");
  for (let i = 1; i < 20; i++) if (i !== 9 && i !== 14) h = mark(h, k(i), "full", today);
  return h;
}

describe("habit tracker", () => {
  it("builds the habit stack sentence, tidying what the student typed", () => {
    const h = newHabit(
      {
        after: "After I finish dinner.",
        will: "I will solve one coding problem.",
        mini: "Read one.",
      },
      today,
    );
    expect(sentence(h)).toEqual({
      lead: "After I finish dinner, I will ",
      habit: "solve one coding problem",
    });
    expect(h.start).toBe("2026-11-20");
  });

  it("ignores marks before the start or in the future", () => {
    const h = newHabit(EXAMPLES[0]!, today, "h");
    expect(mark(h, "2026-11-19", "full", today)).toBe(h);
    expect(mark(h, "2026-11-21", "full", today)).toBe(h);
    expect(mark(h, "2026-11-20", "mini", today).log).toEqual({ "2026-11-20": "mini" });
  });

  it("matches the mockup: 5-day streak, 17 of 19 days this month", () => {
    const h = mockupHabit();
    expect(currentStreak(h, today)).toBe(5);
    expect(bestStreak(h)).toBe(8); // 1-8 Nov
    expect(monthCount(h, today, today)).toEqual({ done: 17, possible: 19 });
    // Once today is done it counts too.
    expect(monthCount(mark(h, k(20), "full", today), today, today)).toEqual({
      done: 18,
      possible: 20,
    });
  });

  it("shows 0 / 0 on the first day before ticking", () => {
    expect(monthCount(newHabit(EXAMPLES[0]!, today, "h"), today, today)).toEqual({
      done: 0,
      possible: 0,
    });
  });

  it("counts the 2-minute version towards the streak", () => {
    const h = mark(mockupHabit(), k(20), "mini", today);
    expect(currentStreak(h, today)).toBe(6);
  });

  it("knows each day's state", () => {
    const h = mockupHabit();
    expect(dayState(h, d(9), today)).toBe("missed");
    expect(dayState(h, d(10), today)).toBe("done");
    expect(dayState(h, d(20), today)).toBe("today");
    expect(dayState(h, d(21), today)).toBe("future");
    expect(dayState(h, d(31, 9), today)).toBe("before");
  });

  it("finds the best run", () => {
    let h = newHabit(EXAMPLES[0]!, d(1), "h");
    for (const i of [1, 2, 3, 5, 6]) h = mark(h, k(i), "full", today);
    expect(bestStreak(h)).toBe(3);
  });

  it("lays out November 2026 starting on Sunday, Monday first", () => {
    const g = monthGrid(today);
    expect(g.blanks).toBe(6);
    expect(g.days).toHaveLength(30);
  });

  it("nudges: never miss twice, then a fresh start", () => {
    let h = newHabit(EXAMPLES[0]!, d(10), "h");
    h = mark(h, k(18), "full", today);
    expect(nudge(h, today)).toMatchObject({ level: "warn", title: "Never miss twice." }); // missed the 19th
    h = mark(h, k(18), null, today);
    expect(nudge(h, today)).toMatchObject({ level: "warn", title: "Fresh start today." });
    h = mark(h, k(20), "mini", today);
    expect(nudge(h, today)).toMatchObject({ level: "ok", title: "Done for today." });
  });

  it("doesn't nag on day one", () => {
    expect(nudge(newHabit(EXAMPLES[0]!, today, "h"), today).level).toBe("ok");
  });

  it("summarises the habit for the Tools tile", () => {
    const h = mockupHabit();
    expect(statusLine(null, today)).toBe("No habits yet");
    expect(statusLine(h, today)).toBe("5-day streak · do it today");
    expect(statusLine(mark(h, k(20), "full", today), today)).toBe("6-day streak · done today");
  });
});

describe("streak milestone", () => {
  it("fires on each full week, only once today is ticked", async () => {
    const { isStreakMilestone } = await import("../habits");
    let h = newHabit(EXAMPLES[0]!, d(1), "h");
    for (let i = 14; i <= 19; i++) h = mark(h, k(i), "full", today);
    expect(isStreakMilestone(h, today)).toBe(false); // 6 days, today not done
    h = mark(h, k(20), "mini", today);
    expect(isStreakMilestone(h, today)).toBe(true); // 7
  });
});
