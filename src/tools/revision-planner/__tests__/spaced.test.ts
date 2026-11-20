import { describe, expect, it } from "vitest";
import {
  dueLabel,
  dueOn,
  dueToday,
  isComplete,
  key,
  markRevised,
  newTopic,
  nextDue,
  recentSubjects,
  revisionLabel,
  statusLine,
  undoRevised,
  upcoming,
  type Topic,
} from "../spaced";

const today = new Date(2026, 10, 20);
const day = (n: number) => new Date(2026, 10, n);

/** A topic studied on `studied` and revised on schedule `k` times. */
function topic(id: string, subject: string, studied: number, k: number): Topic {
  let t = newTopic({ subject, title: id, studied: key(day(studied)) }, id);
  for (let i = 0; i < k; i++) t = markRevised(t, nextDue(t)!);
  return t;
}

describe("revision planner", () => {
  it("schedules revisions on day 1, 3, 7, 14 and 30 after studying", () => {
    let t = topic("x", "OS", 1, 0);
    const dues: string[] = [];
    while (nextDue(t)) {
      dues.push(key(nextDue(t)!));
      t = markRevised(t, nextDue(t)!);
    }
    expect(dues).toEqual(["2026-11-02", "2026-11-04", "2026-11-08", "2026-11-15", "2026-12-01"]);
    expect(isComplete(t)).toBe(true);
    expect(revisionLabel(t)).toBe("All 5 revisions done");
  });

  it("matches the mockup: all three sample topics are due on 20 Nov", () => {
    const topics = [
      topic("Deadlocks", "OS", 13, 2),
      topic("Normal forms", "DBMS", 17, 1),
      topic("Laplace", "Maths", 6, 3),
    ];
    expect(dueToday(topics, today)).toHaveLength(3);
    expect(revisionLabel(topics[0]!, today)).toBe("Revision 3 · day 7");
    expect(revisionLabel(topics[1]!, today)).toBe("Revision 2 · day 3");
    expect(revisionLabel(topics[2]!, today)).toBe("Revision 4 · day 14");
    expect(statusLine(topics, today)).toBe("3 revisions due");
  });

  it("can't mark a revision before it's due", () => {
    const t = topic("x", "OS", 20, 0);
    expect(markRevised(t, today)).toBe(t);
    expect(dueLabel(t, today)).toBe("Due tomorrow");
  });

  it("keeps overdue topics due, and says how late", () => {
    const t = topic("x", "OS", 15, 0); // day 1 was the 16th
    expect(dueToday([t], today)).toHaveLength(1);
    expect(revisionLabel(t, today)).toBe("Revision 1 · day 1 · 4 days late");
  });

  it("after a late revision, keeps the next gap instead of piling up", () => {
    // Studied 1 Nov; day-1 revision done late on 10 Nov. Day 3 (4 Nov) has passed,
    // so the next one is due 2 days after the late revision.
    let t = topic("x", "OS", 1, 0);
    t = markRevised(t, day(10));
    expect(key(nextDue(t)!)).toBe("2026-11-12");
    expect(key(nextDue(undoRevised(t))!)).toBe("2026-11-02");
  });

  it("splits topics into due and upcoming, and lists tomorrow's", () => {
    const due = topic("due", "OS", 19, 0);
    const soon = topic("soon", "CN", 20, 0);
    const later = topic("later", "CN", 18, 1);
    const done = topic("done", "OS", 1, 5);
    const all = [due, soon, later, done];
    expect(dueToday(all, today).map((t) => t.id)).toEqual(["due"]);
    expect(upcoming(all, today).map((t) => t.id)).toEqual(["soon", "later"]);
    expect(dueOn(all, day(21)).map((t) => t.id)).toEqual(["soon", "later"]);
    expect(statusLine([soon], today)).toBe("Nothing due today · 1 tomorrow");
    expect(statusLine([], today)).toBe("Nothing to revise");
  });

  it("offers recent subjects, newest first, without repeats", () => {
    const all = [topic("a", "OS", 1, 0), topic("b", "DBMS", 2, 0), topic("c", "OS", 3, 0)];
    expect(recentSubjects(all)).toEqual(["OS", "DBMS"]);
  });
});
