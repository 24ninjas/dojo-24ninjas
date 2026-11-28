/*
 * Eisenhower Matrix logic: sort tasks by urgent and important into
 * Do now, Schedule, Delegate and Drop, plus a "top 3 for today" pick.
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
  /** Local date (yyyy-MM-dd) this task was picked as a top 3 for. */
  top?: string;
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

/** Today's top 3: picked tasks in the order of the matrix (Do now first). */
export function topToday(tasks: Task[], today = dayKey()) {
  const order = QUADRANTS.map((q) => q.id);
  return tasks
    .filter((t) => t.top === today)
    .sort((a, b) => order.indexOf(a.q) - order.indexOf(b.q))
    .slice(0, TOP_N);
}

/** Open tasks worth picking for today: Do now first, then Schedule. */
/** True when ticking `id` done would complete every one of today's top 3 (a clean sweep). */
export function finishesTop3(tasks: Task[], id: string, today = dayKey()) {
  const top = topToday(tasks, today);
  return top.some((t) => t.id === id) && top.every((t) => t.done || t.id === id);
}

export function topCandidates(tasks: Task[], today = dayKey()) {
  return tasks
    .filter((t) => !t.done && t.top !== today && (t.q === "do" || t.q === "schedule"))
    .sort((a, b) => (a.q === b.q ? 0 : a.q === "do" ? -1 : 1));
}

/** Pick or un-pick a task for today. Refuses a fourth pick. */
export function toggleTop(tasks: Task[], id: string, today = dayKey()): Task[] {
  const t = tasks.find((x) => x.id === id);
  if (!t) return tasks;
  if (t.top === today) {
    return tasks.map((x) => {
      if (x.id !== id) return x;
      const { top: _t, ...rest } = x;
      return rest;
    });
  }
  if (topToday(tasks, today).length >= TOP_N) return tasks;
  return tasks.map((x) => (x.id === id ? { ...x, top: today } : x));
}

export function statusLine(tasks: Task[]) {
  if (tasks.length === 0) return "No tasks yet";
  const open = tasks.filter((t) => !t.done);
  if (open.length === 0) return "All done";
  const now = open.filter((t) => t.q === "do").length;
  if (now > 0) return `${now} to do now · ${open.length} open`;
  return `${open.length} open task${open.length === 1 ? "" : "s"}`;
}
