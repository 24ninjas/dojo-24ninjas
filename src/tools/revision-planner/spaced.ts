/*
 * Spaced repetition (Hermann Ebbinghaus, forgetting curve): study a topic once,
 * then revise it on day 1, 3, 7, 14 and 30 after studying. Topics can also be listed
 * ahead of time (a syllabus); they join the schedule once logged as learned.
 */
import { addDays, differenceInCalendarDays, format, max, parseISO } from "date-fns";

export const OFFSETS = [1, 3, 7, 14, 30] as const;

export type Topic = {
  id: string;
  subject: string;
  title: string;
  /** Local date (yyyy-MM-dd) the topic was first studied; absent while not studied yet. */
  studied?: string;
  /** Local dates of each completed revision, in order. */
  revised: string[];
};

export const key = (d: Date) => format(d, "yyyy-MM-dd");

const makeId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const cleanSubject = (s: string) => s.trim().replace(/\s+/g, " ").slice(0, 16);
export const cleanTitle = (s: string) => s.trim().replace(/\s+/g, " ").slice(0, 100);

/** A topic; leave out `studied` to list it as not studied yet. */
export function newTopic(
  f: { subject: string; title: string; studied?: string },
  id = makeId(),
): Topic {
  const t: Topic = {
    id,
    subject: cleanSubject(f.subject),
    title: cleanTitle(f.title),
    revised: [],
  };
  if (f.studied) t.studied = f.studied;
  return t;
}

export const isStudied = (t: Topic): t is Topic & { studied: string } => !!t.studied;
export const isComplete = (t: Topic) => isStudied(t) && t.revised.length >= OFFSETS.length;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The topic with this subject and title (any letter case), if any. */
export function findTopic(topics: Topic[], subject: string, title: string) {
  return topics.find((t) => same(t.subject, subject) && same(t.title, title));
}

export type LogResult = "added" | "studied" | "revised" | "unchanged";

/** What logging this subject and title as learned or revised today would do. */
export function logOutcome(topics: Topic[], subject: string, title: string, today = new Date()) {
  const t = findTopic(topics, subject, title);
  if (!t) return "added";
  if (!isStudied(t)) return "studied";
  if (isComplete(t) || t.studied === key(today) || t.revised.at(-1) === key(today))
    return "unchanged";
  return "revised";
}

/**
 * "What did you learn today": a new topic or one listed ahead of time starts its
 * schedule today; a topic already in revision counts as revised today, even if early.
 */
export function logToday(
  topics: Topic[],
  subject: string,
  title: string,
  today = new Date(),
  id = makeId(),
): { topics: Topic[]; result: LogResult } {
  const result = logOutcome(topics, subject, title, today);
  const t = findTopic(topics, subject, title);
  const day = key(today);
  if (result === "added")
    return { topics: [...topics, newTopic({ subject, title, studied: day }, id)], result };
  if (!t || result === "unchanged") return { topics, result };
  const next: Topic =
    result === "studied" ? { ...t, studied: day } : { ...t, revised: [...t.revised, day] };
  return { topics: topics.map((x) => (x.id === t.id ? next : x)), result };
}

/**
 * Add topics to a subject as not studied yet: one per line, skipping blanks and any
 * the subject already has. Returns the new list and how many were added.
 */
export function addPlanned(topics: Topic[], subject: string, text: string) {
  const out = [...topics];
  let added = 0;
  for (const line of text.split(/\r?\n/)) {
    const title = cleanTitle(line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ""));
    if (!title || !cleanSubject(subject) || findTopic(out, subject, title)) continue;
    out.push(newTopic({ subject: findSubject(out, subject) ?? subject, title }));
    added++;
  }
  return { topics: out, added };
}

/** The subject as already spelled in the list (so "dbms" joins "DBMS"), if any. */
function findSubject(topics: Topic[], subject: string) {
  return topics.find((t) => same(t.subject, subject))?.subject;
}

export type SubjectGroup = { subject: string; topics: Topic[]; due: number };

/** Every topic grouped by subject (A to Z), topics A to Z within each. */
export function bySubject(topics: Topic[], today = new Date()): SubjectGroup[] {
  const groups = new Map<string, SubjectGroup>();
  for (const t of topics) {
    const k = t.subject.toLowerCase();
    let g = groups.get(k);
    if (!g) groups.set(k, (g = { subject: t.subject, topics: [], due: 0 }));
    g.topics.push(t);
    if (isDue(t, today)) g.due++;
  }
  const cmp = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" });
  return [...groups.values()]
    .map((g) => ({ ...g, topics: g.topics.sort((a, b) => cmp(a.title, b.title)) }))
    .sort((a, b) => cmp(a.subject, b.subject));
}

/** Subjects matching what's typed, most recently used first. */
export function suggestSubjects(topics: Topic[], query: string, limit = 8) {
  const q = query.trim().toLowerCase();
  const seen = new Map<string, string>();
  for (const t of [...topics].reverse()) {
    const k = t.subject.toLowerCase();
    if (!seen.has(k) && k.includes(q)) seen.set(k, t.subject);
  }
  return [...seen.values()].filter((s) => !same(s, query)).slice(0, limit);
}

/**
 * Topics of a subject matching what's typed, for the "learned today" field: not studied
 * yet first, then ones in revision (A to Z). Mastered topics are left out.
 */
export function suggestTopics(topics: Topic[], subject: string, query: string, limit = 6) {
  const q = query.trim().toLowerCase();
  return topics
    .filter(
      (t) =>
        same(t.subject, subject) &&
        !isComplete(t) &&
        t.title.toLowerCase().includes(q) &&
        !same(t.title, query),
    )
    .sort(
      (a, b) =>
        Number(isStudied(a)) - Number(isStudied(b)) ||
        a.title.localeCompare(b.title, undefined, { sensitivity: "base" }),
    )
    .slice(0, limit);
}

/** A topic's state in the subject list: "Not studied", "Due today", "Next Thu", "Mastered". */
export function topicStatus(t: Topic, today = new Date()) {
  if (!isStudied(t)) return "Not studied";
  if (isComplete(t)) return "Mastered";
  const d = nextDue(t)!;
  const n = differenceInCalendarDays(d, today);
  if (n <= 0) return "Due today";
  if (n === 1) return "Next tomorrow";
  return n < 7 ? `Next ${format(d, "EEE")}` : `Next ${format(d, "d MMM")}`;
}

/**
 * When the next revision is due, or null once all five are done.
 * Normally day N after studying. If the last revision was done late, the next one
 * keeps the same gap from that revision, so one late day doesn't pile up the rest.
 */
export function nextDue(t: Topic): Date | null {
  const k = t.revised.length;
  if (!t.studied || k >= OFFSETS.length) return null;
  const onSchedule = addDays(parseISO(t.studied), OFFSETS[k]!);
  if (k === 0) return onSchedule;
  const last = parseISO(t.revised[k - 1]!);
  return max([onSchedule, addDays(last, OFFSETS[k]! - OFFSETS[k - 1]!)]);
}

export function markRevised(t: Topic, today = new Date()): Topic {
  const due = nextDue(t);
  if (!due || differenceInCalendarDays(due, today) > 0) return t;
  return { ...t, revised: [...t.revised, key(today)] };
}

export function undoRevised(t: Topic): Topic {
  return { ...t, revised: t.revised.slice(0, -1) };
}

export function isDue(t: Topic, today = new Date()) {
  const due = nextDue(t);
  return !!due && differenceInCalendarDays(due, today) <= 0;
}

/** Topics due today (or overdue), oldest due first. */
export function dueToday(topics: Topic[], today = new Date()) {
  return topics
    .filter((t) => isDue(t, today))
    .sort((a, b) => nextDue(a)!.getTime() - nextDue(b)!.getTime());
}

export function dueOn(topics: Topic[], day: Date) {
  return topics.filter((t) => {
    const d = nextDue(t);
    return d && differenceInCalendarDays(d, day) === 0;
  });
}

/** "Revision 3 · day 7", plus "2 days late" when overdue. */
export function revisionLabel(t: Topic, today = new Date()) {
  const k = t.revised.length;
  if (!isStudied(t)) return "Not studied yet";
  if (k >= OFFSETS.length) return "All 5 revisions done";
  const base = `Revision ${k + 1} · day ${OFFSETS[k]}`;
  const late = -differenceInCalendarDays(nextDue(t)!, today);
  return late > 0 ? `${base} · ${late} day${late === 1 ? "" : "s"} late` : base;
}

export function dueLabel(t: Topic, today = new Date()) {
  const d = nextDue(t);
  if (!d) return "Done";
  const n = differenceInCalendarDays(d, today);
  if (n <= 0) return "Due today";
  if (n === 1) return `Due tomorrow`;
  return `Due ${format(d, "d MMM")} · in ${n} days`;
}
