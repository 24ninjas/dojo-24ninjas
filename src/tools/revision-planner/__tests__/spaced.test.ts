import { describe, expect, it } from "vitest";
import {
  addPlanned,
  bySubject,
  dueLabel,
  dueOn,
  dueToday,
  isComplete,
  key,
  logToday,
  markRevised,
  newTopic,
  nextDue,
  revisionLabel,
  suggestSubjects,
  suggestTopics,
  topicStatus,
  undoRevised,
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

  it("lists what's due, and tomorrow's", () => {
    const due = topic("due", "OS", 19, 0);
    const soon = topic("soon", "CN", 20, 0);
    const later = topic("later", "CN", 18, 1);
    const done = topic("done", "OS", 1, 5);
    const planned = newTopic({ subject: "OS", title: "Paging" }, "p");
    const all = [due, soon, later, done, planned];
    expect(dueToday(all, today).map((t) => t.id)).toEqual(["due"]);
    expect(dueOn(all, day(21)).map((t) => t.id)).toEqual(["soon", "later"]);
  });

  it("adds a syllabus in bulk: one per line, no blanks, bullets or repeats", () => {
    const start = [newTopic({ subject: "DBMS", title: "Joins", studied: "2026-11-01" }, "j")];
    const { topics, added } = addPlanned(
      start,
      "dbms",
      "1. Normalisation\n\n- Joins\n• Indexing\n  indexing  \nTransactions",
    );
    expect(added).toBe(3);
    expect(topics.slice(1).map((t) => [t.subject, t.title, t.studied])).toEqual([
      ["DBMS", "Normalisation", undefined],
      ["DBMS", "Indexing", undefined],
      ["DBMS", "Transactions", undefined],
    ]);
  });

  it("topics not studied yet are never due and have no schedule", () => {
    const p = newTopic({ subject: "OS", title: "Paging" }, "p");
    expect(nextDue(p)).toBeNull();
    expect(isComplete(p)).toBe(false);
    expect(topicStatus(p, today)).toBe("Not studied");
  });

  it("logs what was learned or revised today", () => {
    const planned = newTopic({ subject: "OS", title: "Paging" }, "p");
    const inRevision = topic("Deadlocks", "OS", 18, 1); // next due 21 Nov
    let r = logToday([planned, inRevision], "os", "paging", today);
    expect(r.result).toBe("studied");
    expect(r.topics[0]!.studied).toBe("2026-11-20");
    expect(key(nextDue(r.topics[0]!)!)).toBe("2026-11-21");

    r = logToday(r.topics, "OS", "Deadlocks", today); // early: counts as revised today
    expect(r.result).toBe("revised");
    expect(r.topics[1]!.revised.at(-1)).toBe("2026-11-20");
    expect(logToday(r.topics, "OS", "Deadlocks", today).result).toBe("unchanged"); // once a day

    r = logToday(r.topics, "Maths", "Laplace", today, "new");
    expect(r.result).toBe("added");
    expect(r.topics.at(-1)).toMatchObject({ id: "new", subject: "Maths", studied: "2026-11-20" });
  });

  it("groups everything by subject, A to Z, with due counts", () => {
    const all = [
      topic("Zeta", "OS", 19, 0),
      topic("Alpha", "OS", 20, 0),
      newTopic({ subject: "CN", title: "TCP" }, "t"),
    ];
    const groups = bySubject(all, today);
    expect(groups.map((g) => [g.subject, g.topics.map((t) => t.title), g.due])).toEqual([
      ["CN", ["TCP"], 0],
      ["OS", ["Alpha", "Zeta"], 1],
    ]);
  });

  it("suggests subjects and topics as you type", () => {
    const all = [
      topic("Deadlocks", "OS", 18, 1),
      newTopic({ subject: "OS", title: "Paging" }, "p"),
      newTopic({ subject: "OS", title: "Page tables" }, "pt"),
      topic("Mastered", "OS", 1, 5),
      topic("Joins", "DBMS", 18, 0),
    ];
    expect(suggestSubjects(all, "")).toEqual(["DBMS", "OS"]);
    expect(suggestSubjects(all, "o")).toEqual(["OS"]);
    // Not studied first, then in revision; mastered left out.
    expect(suggestTopics(all, "os", "").map((t) => t.title)).toEqual([
      "Page tables",
      "Paging",
      "Deadlocks",
    ]);
    expect(suggestTopics(all, "OS", "pagi").map((t) => t.title)).toEqual(["Paging"]);
  });

  it("describes each topic's state for the subject list", () => {
    expect(topicStatus(topic("x", "OS", 19, 0), today)).toBe("Due today");
    expect(topicStatus(topic("x", "OS", 20, 0), today)).toBe("Next tomorrow");
    expect(topicStatus(topic("x", "OS", 20, 1), today)).toBe("Next Mon"); // 23 Nov
    expect(topicStatus(topic("x", "OS", 1, 5), today)).toBe("Mastered");
  });
});
