import { describe, expect, it } from "vitest";
import {
  finishesTop3,
  moveTo,
  newTask,
  quadrantFor,
  toggleDone,
  topToday,
  type Task,
} from "../matrix";

const now = new Date(2026, 10, 20, 9);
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

  it("picks today's top 3 by itself: Do now, then Schedule, Delegate, Drop", () => {
    const list = [
      t("x", "drop"),
      t("g", "delegate"),
      t("s1", "schedule"),
      t("d1", "do"),
      t("s2", "schedule"),
      t("old", "do", { done: true, doneAt: new Date(2026, 10, 19).toISOString() }),
    ];
    expect(topToday(list, now).map((x) => x.id)).toEqual(["d1", "s1", "s2"]);
    expect(topToday([t("x", "drop"), t("g", "delegate")], now).map((x) => x.id)).toEqual([
      "g",
      "x",
    ]);
  });

  it("keeps tasks ticked off today in place, so the top 3 can be finished", () => {
    let list = [t("d1", "do"), t("d2", "do"), t("s1", "schedule"), t("s2", "schedule")];
    list = list.map((x) => (x.id === "d1" ? toggleDone(x, now) : x));
    expect(topToday(list, now).map((x) => x.id)).toEqual(["d1", "d2", "s1"]);
    // Tomorrow the done task drops out and the next one moves up.
    expect(topToday(list, new Date(2026, 10, 21, 9)).map((x) => x.id)).toEqual(["d2", "s1", "s2"]);
  });

  it("spots the tick that finishes today's top 3", () => {
    const list = [toggleDone(t("a", "do"), now), t("b", "do"), t("c", "schedule"), t("x", "drop")];
    expect(finishesTop3(list, "b", now)).toBe(false); // c is still open
    expect(finishesTop3(list, "x", now)).toBe(false); // not in the top 3
    const almost = list.map((x) => (x.id === "c" ? toggleDone(x, now) : x));
    expect(finishesTop3(almost, "b", now)).toBe(true);
  });
});
