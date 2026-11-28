/*
 * Eisenhower Matrix logic: sort tasks by urgent and important into
 * Do now, Schedule, Delegate and Drop. Today's top 3 follows from that order.
 */
import { format } from "date-fns";

export type Quadrant = "do" | "schedule" | "delegate" | "drop";

export type Task = {
  id: string;
  text: string;
  q: Quadrant;
  done: boolean;
  createdAt: string;
  doneAt?: string;
};

export const QUADRANTS: {
  id: Quadrant;
  name: string;
  urgent: boolean;
  important: boolean;
  hint: string;
}[] = [
  { id: "do", name: "Do now", urgent: true, important: true, hint: "Urgent · Important" },
  {
    id: "schedule",
    name: "Schedule",
    urgent: false,
    important: true,
    hint: "Not urgent · Important",
  },
  {
    id: "delegate",
    name: "Delegate",
    urgent: true,
    important: false,
    hint: "Urgent · Not important",
  },
  { id: "drop", name: "Drop", urgent: false, important: false, hint: "Not urgent · Not important" },
];

export const TOP_N = 3;

export function quadrantFor(urgent: boolean, important: boolean): Quadrant {
  return QUADRANTS.find((q) => q.urgent === urgent && q.important === important)!.id;
}

export const dayKey = (d = new Date()) => format(d, "yyyy-MM-dd");

export function newTask(text: string, q: Quadrant, now = new Date(), id = makeId()): Task {
  return { id, text: text.trim().slice(0, 120), q, done: false, createdAt: now.toISOString() };
}

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function toggleDone(t: Task, now = new Date()): Task {
  const { doneAt: _d, ...rest } = t;
  return t.done ? { ...rest, done: false } : { ...rest, done: true, doneAt: now.toISOString() };
}

export function moveTo(t: Task, q: Quadrant): Task {
  return { ...t, q };
}

const ORDER = QUADRANTS.map((q) => q.id);

/**
 * Today's top 3, picked automatically: Do now first, then Schedule, Delegate and Drop,
 * keeping the list's order within each. Tasks ticked off today keep their place (shown
 * done), so finishing all three clears the day instead of pulling in more.
 */
export function topToday(tasks: Task[], now = new Date()) {
  const today = dayKey(now);
  return tasks
    .filter((t) => !t.done || (t.doneAt !== undefined && dayKey(new Date(t.doneAt)) === today))
    .map((t, i) => ({ t, i }))
    .sort((a, b) => ORDER.indexOf(a.t.q) - ORDER.indexOf(b.t.q) || a.i - b.i)
    .slice(0, TOP_N)
    .map(({ t }) => t);
}

/** True when ticking `id` done would complete every one of today's top 3 (a clean sweep). */
export function finishesTop3(tasks: Task[], id: string, now = new Date()) {
  const top = topToday(tasks, now);
  return top.some((t) => t.id === id) && top.every((t) => t.done || t.id === id);
}
