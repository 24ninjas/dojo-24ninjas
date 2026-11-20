/*
 * SMART goal logic (George T. Doran, 1981), free of React so it is easy to test.
 * The wizard walks a rough goal through five checks: Specific, Measurable,
 * Achievable, Relevant, Time-bound.
 */
import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";

export type Draft = {
  /** The rough goal the student started with, e.g. "Get good at DSA". */
  vague: string;
  /** S: the rewritten, specific goal. */
  statement: string;
  /** M: how many of what. */
  target: number | null;
  unit: string;
  /** A: time the student can give, and how long one unit takes. */
  hoursPerWeek: number | null;
  minutesPerUnit: number | null;
  /** R: why it matters. */
  reason: string;
  /** T: local date, yyyy-MM-dd. */
  deadline: string;
};

export type Goal = Omit<Draft, "target" | "hoursPerWeek" | "minutesPerUnit"> & {
  id: string;
  target: number;
  hoursPerWeek: number;
  minutesPerUnit: number;
  progress: number;
  createdAt: string;
  /** Set when progress first reaches the target. */
  doneAt?: string;
};

export const EMPTY_DRAFT: Draft = {
  vague: "",
  statement: "",
  target: null,
  unit: "",
  hoursPerWeek: null,
  minutesPerUnit: null,
  reason: "",
  deadline: "",
};

export const STEPS = [
  { letter: "S", name: "Specific", question: "Make it specific" },
  { letter: "M", name: "Measurable", question: "How will you measure it?" },
  { letter: "A", name: "Achievable", question: "Is it achievable?" },
  { letter: "R", name: "Relevant", question: "Why does it matter?" },
  { letter: "T", name: "Time-bound", question: "By when?" },
] as const;

export const REASONS = [
  "Placements",
  "Exams and CGPA",
  "Internship",
  "Projects",
  "Personal growth",
];
export const HOUR_CHOICES = [3, 6, 10];

/** Worked student examples: picking one fills every step, so students see what "good" looks like. */
export const EXAMPLES: (Omit<Draft, "deadline"> & { label: string })[] = [
  {
    label: "Get good at DSA",
    vague: "Get good at DSA",
    statement: "Solve 60 easy problems on arrays and strings on LeetCode",
    target: 60,
    unit: "problems",
    hoursPerWeek: 6,
    minutesPerUnit: 15,
    reason: "Placements",
  },
  {
    label: "Improve my CGPA",
    vague: "Improve my CGPA",
    statement: "Solve the last 5 years' question papers for my 4 core subjects",
    target: 20,
    unit: "papers",
    hoursPerWeek: 6,
    minutesPerUnit: 120,
    reason: "Exams and CGPA",
  },
  {
    label: "Build a project",
    vague: "Build a project",
    statement: "Build a to-do app in React with 5 features and deploy it",
    target: 5,
    unit: "features",
    hoursPerWeek: 6,
    minutesPerUnit: 180,
    reason: "Internship",
  },
  {
    label: "Learn Python",
    vague: "Learn Python",
    statement: "Finish 20 Python lessons and write one small program after each",
    target: 20,
    unit: "lessons",
    hoursPerWeek: 3,
    minutesPerUnit: 45,
    reason: "Personal growth",
  },
];

export type Check = { ok: boolean; level: "ok" | "warn" | "todo"; message: string };

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** How many weeks the plan takes at the stated pace, or null if not enough is known. */
export function weeksNeeded(d: Pick<Draft, "target" | "hoursPerWeek" | "minutesPerUnit">) {
  if (!d.target || !d.hoursPerWeek || !d.minutesPerUnit) return null;
  const perWeek = (d.hoursPerWeek * 60) / d.minutesPerUnit;
  return Math.max(1, Math.ceil(d.target / perWeek));
}

export function suggestedDeadline(d: Draft, today = new Date()) {
  const w = weeksNeeded(d);
  return w === null ? null : format(addDays(today, w * 7), "yyyy-MM-dd");
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The check shown for one step. `ok` decides whether the student may go on. */
export function checkStep(step: number, d: Draft, today = new Date()): Check {
  switch (step) {
    case 0: {
      if (words(d.statement) < 4)
        return {
          ok: false,
          level: "todo",
          message: "Say exactly what you will do: the topic, the tool or the place.",
        };
      if (d.statement.trim().toLowerCase() === d.vague.trim().toLowerCase())
        return {
          ok: false,
          level: "todo",
          message: "Rewrite it so a friend would know exactly what you'll do.",
        };
      return {
        ok: true,
        level: "ok",
        message: "Clear and specific. Anyone could tell what you'll do.",
      };
    }
    case 1: {
      if (!d.target || d.target <= 0 || !Number.isFinite(d.target))
        return {
          ok: false,
          level: "todo",
          message: "Pick a number you can count, like 60 problems or 5 features.",
        };
      if (!d.unit.trim())
        return {
          ok: false,
          level: "todo",
          message: "What are you counting? Problems, chapters, papers…",
        };
      return {
        ok: true,
        level: "ok",
        message: `You'll know you're done at ${d.target} ${d.unit.trim()}.`,
      };
    }
    case 2: {
      const w = weeksNeeded(d);
      if (w === null)
        return {
          ok: false,
          level: "todo",
          message: "Add your hours each week and how long one takes.",
        };
      const perWeek = Math.floor(((d.hoursPerWeek ?? 0) * 60) / (d.minutesPerUnit ?? 1));
      const pace = `At about ${d.minutesPerUnit} minutes each, ${d.hoursPerWeek} hours a week is ${perWeek} ${d.unit || "a week"}. ${d.target} takes about ${plural(w, "week")}.`;
      if (w > 12)
        return {
          ok: true,
          level: "warn",
          message: `${pace} That's long. Try a smaller target or more hours.`,
        };
      return { ok: true, level: "ok", message: `${pace} Looks achievable.` };
    }
    case 3: {
      if (!d.reason.trim())
        return { ok: false, level: "todo", message: "Pick why this matters to you right now." };
      return {
        ok: true,
        level: "ok",
        message: `It moves you towards ${d.reason.trim().toLowerCase()}.`,
      };
    }
    case 4: {
      if (!d.deadline) return { ok: false, level: "todo", message: "Pick a date to finish by." };
      const days = differenceInCalendarDays(parseISO(d.deadline), today);
      if (days < 1) return { ok: false, level: "todo", message: "Pick a date after today." };
      const w = weeksNeeded(d);
      if (w !== null && days < w * 7)
        return {
          ok: true,
          level: "warn",
          message: `That's ${plural(days, "day")}, but your pace needs about ${plural(w, "week")}. Push the date or give it more hours.`,
        };
      return {
        ok: true,
        level: "ok",
        message: `${plural(days, "day")} from today. You have a deadline.`,
      };
    }
    default:
      return { ok: false, level: "todo", message: "" };
  }
}

/** The first step that still needs work, so a reopened draft continues where it stopped. */
export function firstOpenStep(d: Draft, today = new Date()) {
  const i = STEPS.findIndex((_, s) => !checkStep(s, d, today).ok);
  return i === -1 ? STEPS.length - 1 : i;
}

export function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function toGoal(d: Draft, now = new Date(), id = newId()): Goal {
  return {
    ...d,
    id,
    statement: d.statement.trim(),
    unit: d.unit.trim(),
    target: d.target ?? 1,
    hoursPerWeek: d.hoursPerWeek ?? 1,
    minutesPerUnit: d.minutesPerUnit ?? 1,
    progress: 0,
    createdAt: now.toISOString(),
  };
}

export function setProgress(g: Goal, value: number, now = new Date()): Goal {
  const progress = Math.min(g.target, Math.max(0, Math.round(value)));
  const { doneAt: _old, ...rest } = g;
  if (progress < g.target) return { ...rest, progress };
  return { ...rest, progress, doneAt: g.doneAt ?? now.toISOString() };
}

export function deadlineText(g: Pick<Goal, "deadline" | "doneAt">, today = new Date()) {
  const date = format(parseISO(g.deadline), "d MMM");
  if (g.doneAt) return `Done · ${format(new Date(g.doneAt), "d MMM")}`;
  const days = differenceInCalendarDays(parseISO(g.deadline), today);
  if (days === 0) return `By ${date} · due today`;
  if (days < 0) return `By ${date} · ${plural(-days, "day")} late`;
  return `By ${date} · ${plural(days, "day")} left`;
}

export function statusLine(goals: Goal[]) {
  const active = goals.filter((g) => !g.doneAt);
  if (goals.length === 0) return "No goals yet";
  if (active.length === 0) return `${plural(goals.length, "goal")} done`;
  if (active.length === 1) {
    const g = active[0]!;
    return `1 goal · ${Math.round((g.progress / g.target) * 100)}% done`;
  }
  return `${active.length} goals in progress`;
}
