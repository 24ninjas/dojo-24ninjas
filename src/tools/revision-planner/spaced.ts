/*
 * Spaced repetition (Hermann Ebbinghaus, forgetting curve): study a topic once,
 * then revise it on day 1, 3, 7, 14 and 30 after studying.
 */
import { addDays, differenceInCalendarDays, format, max, parseISO } from "date-fns";

export const OFFSETS = [1, 3, 7, 14, 30] as const;

export type Topic = {
  id: string;
  subject: string;
  title: string;
  /** Local date (yyyy-MM-dd) the topic was first studied. */
  studied: string;
  /** Local dates of each completed revision, in order. */
  revised: string[];
};

export const key = (d: Date) => format(d, "yyyy-MM-dd");

export function newTopic(
  f: { subject: string; title: string; studied: string },
  id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
): Topic {
  return {
    id,
    subject: f.subject.trim().slice(0, 16),
    title: f.title.trim().slice(0, 100),
    studied: f.studied,
    revised: [],
  };
}

export const isComplete = (t: Topic) => t.revised.length >= OFFSETS.length;

/**
 * When the next revision is due, or null once all five are done.
 * Normally day N after studying. If the last revision was done late, the next one
 * keeps the same gap from that revision, so one late day doesn't pile up the rest.
 */
export function nextDue(t: Topic): Date | null {
  const k = t.revised.length;
  if (k >= OFFSETS.length) return null;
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

export function upcoming(topics: Topic[], today = new Date()) {
  return topics
    .filter((t) => !isComplete(t) && !isDue(t, today))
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

/** Subjects the student has used, most recent first, for quick picking. */
export function recentSubjects(topics: Topic[]) {
  const seen = new Set<string>();
  for (const t of [...topics].reverse()) seen.add(t.subject);
  return [...seen].slice(0, 6);
}

export function statusLine(topics: Topic[], today = new Date()) {
  if (topics.length === 0) return "Nothing to revise";
  const n = dueToday(topics, today).length;
  if (n > 0) return `${n} revision${n === 1 ? "" : "s"} due`;
  const tomorrow = dueOn(topics, addDays(today, 1)).length;
  return tomorrow > 0 ? `Nothing due today · ${tomorrow} tomorrow` : "Nothing due today";
}
