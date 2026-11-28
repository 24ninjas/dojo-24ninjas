import { describe, expect, it } from "vitest";
import {
  EMPTY_DRAFT,
  EXAMPLES,
  applyEdit,
  checkStep,
  deadlineText,
  firstOpenStep,
  setProgress,
  suggestedDeadline,
  toDraft,
  toGoal,
  weeksNeeded,
  type Draft,
} from "../smart";

const today = new Date(2026, 10, 20);
const dsa: Omit<Draft, "deadline"> = {
  vague: "Get good at DSA",
  statement: "Solve 60 easy problems on arrays and strings on LeetCode",
  target: 60,
  unit: "problems",
  hoursPerWeek: 6,
  minutesPerUnit: 15,
  reason: "Placements",
};
const full: Draft = { ...dsa, deadline: "2026-12-20" };

describe("SMART checks", () => {
  it("S needs a real rewrite of the rough goal", () => {
    const d = { ...EMPTY_DRAFT, vague: "Get good at DSA" };
    expect(checkStep(0, { ...d, statement: "DSA" }, today).ok).toBe(false);
    expect(checkStep(0, { ...d, statement: "get good at dsa" }, today).ok).toBe(false);
    expect(checkStep(0, { ...d, statement: dsa.statement }, today).ok).toBe(true);
  });

  it("M needs a positive number and a unit", () => {
    expect(checkStep(1, { ...full, target: 0 }, today).ok).toBe(false);
    expect(checkStep(1, { ...full, unit: " " }, today).ok).toBe(false);
    expect(checkStep(1, full, today).message).toBe("You'll know you're done at 60 problems.");
  });

  it("A estimates the weeks, matching the mockup's example", () => {
    expect(weeksNeeded(full)).toBe(3);
    const c = checkStep(2, full, today);
    expect(c).toMatchObject({ ok: true, level: "ok" });
    expect(c.message).toBe(
      "At about 15 minutes each, 6 hours a week is 24 problems. 60 takes about 3 weeks. Looks achievable.",
    );
  });

  it("A warns about plans over 12 weeks but does not block", () => {
    const c = checkStep(2, { ...full, target: 600 }, today);
    expect(c).toMatchObject({ ok: true, level: "warn" });
    expect(checkStep(2, { ...full, hoursPerWeek: null }, today).ok).toBe(false);
  });

  it("R needs a reason", () => {
    expect(checkStep(3, { ...full, reason: "" }, today).ok).toBe(false);
    expect(checkStep(3, full, today).ok).toBe(true);
  });

  it("T needs a future date and warns when it is shorter than the pace", () => {
    expect(checkStep(4, { ...full, deadline: "2026-11-20" }, today).ok).toBe(false);
    expect(checkStep(4, { ...full, deadline: "2026-11-27" }, today)).toMatchObject({
      ok: true,
      level: "warn",
    });
    expect(checkStep(4, full, today)).toMatchObject({ ok: true, level: "ok" });
    expect(suggestedDeadline(full, today)).toBe("2026-12-11");
  });

  it("reopens a draft at the first step that still needs work", () => {
    expect(firstOpenStep({ ...full, reason: "" }, today)).toBe(3);
    expect(firstOpenStep(full, today)).toBe(4);
  });

  it("every worked example passes S to R", () => {
    for (const { label: _l, ...ex } of EXAMPLES) {
      for (const s of [0, 1, 2, 3])
        expect(checkStep(s, { ...ex, deadline: "" }, today).ok).toBe(true);
    }
  });
});

describe("saved goals", () => {
  const g = toGoal(full, today, "g1");

  it("tracks progress within 0..target and marks done once", () => {
    expect(setProgress(g, -3).progress).toBe(0);
    const done = setProgress(g, 99, new Date(2026, 11, 1));
    expect(done.progress).toBe(60);
    expect(done.doneAt).toBe(new Date(2026, 11, 1).toISOString());
    expect(setProgress(done, 60, new Date(2026, 11, 5)).doneAt).toBe(done.doneAt);
    expect(setProgress(done, 59).doneAt).toBeUndefined();
  });

  it("describes the deadline", () => {
    expect(deadlineText(g, today)).toBe("By 20 Dec · 30 days left");
    expect(deadlineText(g, new Date(2026, 11, 20))).toBe("By 20 Dec · due today");
    expect(deadlineText(g, new Date(2026, 11, 22))).toBe("By 20 Dec · 2 days late");
  });

  it("edits keep progress and history, and follow the new target", () => {
    const half = setProgress(g, 30);
    expect(toDraft(half)).toEqual(full);
    const renamed = applyEdit(half, { ...full, statement: "Solve 60 array problems" });
    expect(renamed).toMatchObject({ id: "g1", progress: 30, statement: "Solve 60 array problems" });
    expect(renamed.createdAt).toBe(g.createdAt);
    const smaller = applyEdit(half, { ...full, target: 20 }, new Date(2026, 11, 1));
    expect(smaller).toMatchObject({ progress: 20, doneAt: new Date(2026, 11, 1).toISOString() });
    expect(applyEdit(smaller, { ...full, target: 40 }).doneAt).toBeUndefined();
  });

  it("offers two worked examples", () => {
    expect(EXAMPLES.map((e) => e.label)).toEqual(["Learn Python", "Build a project"]);
  });
});
