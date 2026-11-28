import { describe, expect, it } from "vitest";
import {
  finishesTop3,
  moveTo,
  newTask,
  quadrantFor,
  statusLine,
  toggleDone,
  toggleTop,
  topCandidates,
  topToday,
  type Task,
} from "../matrix";

const now = new Date(2026, 10, 20, 9);
const today = "2026-11-20";
const t = (id: string, q: Task["q"], extra: Partial<Task> = {}): Task => ({
  ...newTask(id, q, now, id),
  ...extra,
});

describe("Eisenhower matrix", () => {
  it("maps the two questions to the four quadrants", () => {
    expect(quadrantFor(true, true)).toBe("do");
    expect(quadrantFor(false, true)).toBe("schedule");
    expect(quadrantFor(true, false)).toBe("delegate");
    expect(quadrantFor(false, false)).toBe("drop");
  });

  it("trims and caps task text", () => {
    expect(newTask("  Pay exam fee  ", "do", now, "x").text).toBe("Pay exam fee");
    expect(newTask("a".repeat(200), "do", now, "x").text).toHaveLength(120);
  });

  it("marks done and undone, keeping when it was done", () => {
    const done = toggleDone(t("a", "do"), now);
    expect(done).toMatchObject({ done: true, doneAt: now.toISOString() });
    expect(toggleDone(done)).not.toHaveProperty("doneAt");
    expect(moveTo(done, "drop").q).toBe("drop");
  });

  it("picks at most 3 for today, Do now first", () => {
    let list = [t("s1", "schedule"), t("d1", "do"), t("s2", "schedule"), t("d2", "do")];
    for (const id of ["s1", "d1", "s2"]) list = toggleTop(list, id, today);
    expect(topToday(list, today).map((x) => x.id)).toEqual(["d1", "s1", "s2"]);
    expect(toggleTop(list, "d2", today)).toBe(list); // a fourth is refused
    list = toggleTop(list, "s1", today);
    expect(topToday(list, today)).toHaveLength(2);
  });

  it("spots the tick that finishes today's top 3", () => {
    const list = [
      t("a", "do", { top: today, done: true }),
      t("b", "do", { top: today }),
      t("c", "schedule", { top: today }),
      t("x", "do"),
    ];
    expect(finishesTop3(list, "b", today)).toBe(false); // c is still open
    expect(finishesTop3(list, "x", today)).toBe(false); // not a top 3 task
    const almost = list.map((x) => (x.id === "c" ? { ...x, done: true } : x));
    expect(finishesTop3(almost, "b", today)).toBe(true);
  });

  it("yesterday's picks don't count today", () => {
    const list = [t("a", "do", { top: "2026-11-19" })];
    expect(topToday(list, today)).toEqual([]);
    expect(topCandidates(list, today).map((x) => x.id)).toEqual(["a"]);
  });

  it("only suggests open Do now and Schedule tasks", () => {
    const list = [
      t("s", "schedule"),
      t("d", "do"),
      t("g", "delegate"),
      t("x", "drop"),
      t("done", "do", { done: true }),
    ];
    expect(topCandidates(list, today).map((x) => x.id)).toEqual(["d", "s"]);
  });

  it("summarises tasks for the Tools tile", () => {
    expect(statusLine([])).toBe("No tasks yet");
    expect(statusLine([t("a", "do"), t("b", "schedule")])).toBe("1 to do now · 2 open");
    expect(statusLine([t("b", "schedule")])).toBe("1 open task");
    expect(statusLine([t("a", "do", { done: true })])).toBe("All done");
  });
});
