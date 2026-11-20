/*
 * Atomic Habits logic (James Clear): habit stacking, the 2-minute rule, and
 * "never miss twice". One habit at a time, logged per local day.
 */
import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  endOfMonth,
  format,
  getISODay,
  isAfter,
  isBefore,
  max,
  parseISO,
  startOfMonth,
} from "date-fns";

/** "full" = did the habit, "mini" = did the 2-minute version. Both keep the streak. */
export type Mark = "full" | "mini";

export type Habit = {
  id: string;
  /** The existing routine: "After I finish dinner". Stored without "After I". */
  after: string;
  /** The new habit: "solve one coding problem". Stored without "I will". */
  will: string;
  /** The 2-minute version for bad days. */
  mini: string;
  /** Local date (yyyy-MM-dd) the habit started. Days before it are never "missed". */
  start: string;
  log: Record<string, Mark>;
};

export const EXAMPLES: Pick<Habit, "after" | "will" | "mini">[] = [
  {
    after: "finish dinner",
    will: "solve one coding problem",
    mini: "Open LeetCode and read one problem.",
  },
  {
    after: "get back from college",
    will: "revise today's class notes",
    mini: "Open my notebook and read one page.",
  },
  {
    after: "brush my teeth at night",
    will: "plan tomorrow's top 3 tasks",
    mini: "Write down one task for tomorrow.",
  },
  { after: "wake up", will: "do 20 push-ups", mini: "Do 2 push-ups." },
];

export const key = (d: Date) => format(d, "yyyy-MM-dd");

export function newHabit(
  fields: Pick<Habit, "after" | "will" | "mini">,
  today = new Date(),
  id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
): Habit {
  const clean = (s: string) => s.trim().replace(/[.\s]+$/, "");
  return {
    id,
    after: clean(fields.after).replace(/^after i\s+/i, ""),
    will: clean(fields.will).replace(/^i will\s+/i, ""),
    mini: fields.mini.trim(),
    start: key(today),
    log: {},
  };
}

export function sentence(h: Pick<Habit, "after" | "will">) {
  return { lead: `After I ${h.after}, I will `, habit: h.will };
}

/** Set or clear a day's mark. Days before the start or in the future are ignored. */
export function mark(h: Habit, day: string, m: Mark | null, today = new Date()): Habit {
  if (day < h.start || day > key(today)) return h;
  const log = { ...h.log };
  if (m) log[day] = m;
  else delete log[day];
  return { ...h, log };
}

export type DayState = "done" | "missed" | "today" | "future" | "before";

export function dayState(h: Habit, day: Date, today = new Date()): DayState {
  const k = key(day);
  if (h.log[k]) return "done";
  if (k < h.start) return "before";
  if (k === key(today)) return "today";
  if (isAfter(day, today)) return "future";
  return "missed";
}

/** Consecutive done days ending today, or ending yesterday if today isn't done yet. */
export function currentStreak(h: Habit, today = new Date()) {
  let d = h.log[key(today)] ? today : addDays(today, -1);
  let n = 0;
  while (h.log[key(d)]) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function bestStreak(h: Habit) {
  const days = Object.keys(h.log).sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const k of days) {
    const d = parseISO(k);
    run = prev && differenceInCalendarDays(d, prev) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/**
 * Done days in the month so far, out of the days the habit could have been done.
 * Today only counts once it's done, so the morning doesn't read as a miss.
 */
export function monthCount(h: Habit, month: Date, today = new Date()) {
  const from = max([startOfMonth(month), parseISO(h.start)]);
  const last = h.log[key(today)] ? today : addDays(today, -1);
  const to = isBefore(endOfMonth(month), last) ? endOfMonth(month) : last;
  if (isAfter(from, to)) return { done: 0, possible: 0 };
  const days = eachDayOfInterval({ start: from, end: to });
  return { done: days.filter((d) => h.log[key(d)]).length, possible: days.length };
}

/** Monday-first grid for a month: leading blanks, then each day. */
export function monthGrid(month: Date) {
  const first = startOfMonth(month);
  const blanks = getISODay(first) - 1;
  return {
    blanks,
    days: eachDayOfInterval({ start: first, end: endOfMonth(month) }),
  };
}

export type Nudge = { level: "ok" | "warn"; title: string; body: string };

/** The "never miss twice" note under the calendar. */
export function nudge(h: Habit, today = new Date()): Nudge {
  const todayDone = !!h.log[key(today)];
  const yesterday = addDays(today, -1);
  const missedYesterday = key(yesterday) >= h.start && !h.log[key(yesterday)];
  const missedTwo =
    missedYesterday && key(addDays(today, -2)) >= h.start && !h.log[key(addDays(today, -2))];

  if (!todayDone && missedTwo)
    return {
      level: "warn",
      title: "Fresh start today.",
      body: "Don't try to catch up. Just do the 2-minute version and the habit is back.",
    };
  if (!todayDone && missedYesterday)
    return {
      level: "warn",
      title: "Never miss twice.",
      body: "You missed yesterday, and that's fine. Today counts double: do at least the 2-minute version.",
    };
  if (todayDone)
    return {
      level: "ok",
      title: "Done for today.",
      body: "Small wins add up. See you tomorrow, same time, same trigger.",
    };
  return {
    level: "ok",
    title: "Never miss twice.",
    body: "Missing one day is fine. On a bad day, just do the 2-minute version.",
  };
}

/** True when marking a day just completed another full week of streak (backup milestone). */
export function isStreakMilestone(h: Habit, today = new Date()) {
  const s = currentStreak(h, today);
  return !!h.log[key(today)] && s > 0 && s % 7 === 0;
}

export function statusLine(h: Habit | null, today = new Date()) {
  if (!h) return "No habits yet";
  const s = currentStreak(h, today);
  if (h.log[key(today)]) return `${s}-day streak · done today`;
  return s > 0 ? `${s}-day streak · do it today` : "Do it today";
}
