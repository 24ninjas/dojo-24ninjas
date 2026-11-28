import { useId, type ReactNode } from "react";
import { addDays, addMonths, format, parseISO } from "date-fns";
import { ArrowRight, Check as CheckIcon, Circle, CircleCheck, TriangleAlert } from "lucide-react";
import { Chip } from "@/components/Chip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  EXAMPLES,
  HOUR_CHOICES,
  REASONS,
  STEPS,
  checkStep,
  firstOpenStep,
  suggestedDeadline,
  weeksNeeded,
  type Check,
  type Draft,
} from "./smart";
import type { DraftState } from "./store";

type Props = {
  state: DraftState;
  onChange: (s: DraftState) => void;
  onSave: (d: Draft) => void;
  onDiscard: () => void;
  /** With no saved goals there is nothing to go back to, so "Discard" becomes "Start over". */
  hasGoals: boolean;
  /** Editing a saved goal: "Cancel" and "Save changes" instead of "Discard" and "Save goal". */
  editing?: boolean;
};

const fieldClass =
  "h-11 w-full rounded-full border border-input bg-transparent px-4 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const toNumber = (v: string) => {
  const n = Number(v.replace(/[^\d.]/g, ""));
  return v.trim() === "" || !Number.isFinite(n) ? null : n;
};

/** The SMART wizard: a rough goal first, then one card per letter (FR-05). */
export function Wizard({ state, onChange, onSave, onDiscard, hasGoals, editing }: Props) {
  const { draft: d, step } = state;
  // Keep editId (and anything else on the state) as the student moves through the steps.
  const set = (patch: Partial<Draft>) => onChange({ ...state, draft: { ...d, ...patch } });
  const go = (s: number) => onChange({ ...state, step: s });

  if (step < 0)
    return (
      <RoughGoal
        draft={d}
        onChange={(s) => onChange({ ...state, ...s })}
        onDiscard={hasGoals ? onDiscard : undefined}
      />
    );

  const check = checkStep(step, d);
  const reachable = firstOpenStep(d);
  const last = step === STEPS.length - 1;
  const info = STEPS[step]!;

  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <div className="flex items-center justify-between">
          <p className="text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase">
            Step {step + 1} of {STEPS.length}
          </p>
          <button
            type="button"
            onClick={onDiscard}
            className="-mr-3 h-11 px-3 text-sm text-foreground/60 underline-offset-4 active:underline"
          >
            {editing ? "Cancel" : hasGoals ? "Discard" : "Start over"}
          </button>
        </div>
        <ol aria-label="SMART steps" className="mt-1 grid grid-cols-5 gap-1.5">
          {STEPS.map((s, i) => {
            const done = i < step && checkStep(i, d).ok;
            const current = i === step;
            return (
              <li key={s.letter} aria-current={current ? "step" : undefined}>
                <button
                  type="button"
                  disabled={i > reachable}
                  onClick={() => go(i)}
                  aria-label={`${s.name}${done ? ", done" : ""}`}
                  className="flex w-full flex-col items-center gap-1.5 disabled:cursor-default"
                >
                  <span
                    className={cn(
                      "flex size-11 items-center justify-center rounded-full font-heading text-lg",
                      done && "bg-primary font-bold text-primary-foreground",
                      current && "border-2 border-primary font-bold text-primary-ink",
                      !done && !current && "border border-input font-semibold text-foreground/60",
                    )}
                  >
                    {s.letter}
                  </span>
                  <span
                    className={cn(
                      "text-[11px]",
                      current ? "font-semibold text-primary-ink" : "text-foreground/70",
                    )}
                  >
                    {s.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <GoalSoFar draft={d} />

      <section className="flex flex-col gap-3 rounded-[20px] border border-border p-4">
        <h2 className="text-xl leading-[1.3] font-semibold">
          {info.letter} · {info.question}
        </h2>
        <StepBody step={step} draft={d} set={set} />
        <CheckNote check={check} />
      </section>

      <div className="flex gap-2.5">
        <Button variant="outline" className="h-12 flex-1" onClick={() => go(step - 1)}>
          Back
        </Button>
        <Button
          className="h-12 flex-[2]"
          disabled={!check.ok}
          onClick={() => (last ? onSave(d) : go(step + 1))}
        >
          {last ? (
            <>
              <CheckIcon size={18} strokeWidth={2} aria-hidden />{" "}
              {editing ? "Save changes" : "Save goal"}
            </>
          ) : (
            <>
              Next: {STEPS[step + 1]!.name} <ArrowRight size={18} strokeWidth={2} aria-hidden />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

function RoughGoal({
  draft,
  onChange,
  onDiscard,
}: {
  draft: Draft;
  onChange: (s: DraftState) => void;
  onDiscard?: (() => void) | undefined;
}) {
  const id = useId();
  const deadlineFor = (d: Draft) => suggestedDeadline(d) ?? "";
  return (
    <div className="flex flex-col gap-3.5">
      <section className="flex flex-col gap-3 rounded-[20px] border border-border p-4">
        <h2 className="text-xl leading-[1.3] font-semibold">Start with a rough goal</h2>
        <p className="text-sm leading-[1.55] text-foreground/75">
          Write it the way you'd say it to a friend. We'll sharpen it together, one letter at a
          time.
        </p>
        <label htmlFor={id} className="text-[13px] font-semibold">
          What do you want to get better at?
        </label>
        <input
          id={id}
          value={draft.vague}
          maxLength={80}
          placeholder="e.g. Get good at DSA"
          onChange={(e) => onChange({ step: -1, draft: { ...draft, vague: e.target.value } })}
          className={fieldClass}
        />
        <p className="text-[13px] font-semibold">Or see a worked example</p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map(({ label, ...ex }) => (
            <Chip
              key={label}
              onClick={() => {
                const d = { ...ex, deadline: "" };
                onChange({ step: 0, draft: { ...d, deadline: deadlineFor(d) } });
              }}
            >
              {label}
            </Chip>
          ))}
        </div>
      </section>
      <div className="flex gap-2.5">
        {onDiscard && (
          <Button variant="outline" className="h-12 flex-1" onClick={onDiscard}>
            Cancel
          </Button>
        )}
        <Button
          className="h-12 flex-[2]"
          disabled={!draft.vague.trim()}
          onClick={() => onChange({ step: 0, draft })}
        >
          Next: Specific <ArrowRight size={18} strokeWidth={2} aria-hidden />
        </Button>
      </div>
    </div>
  );
}

function GoalSoFar({ draft: d }: { draft: Draft }) {
  const statement = d.statement.trim();
  const extra = [
    d.target && d.unit.trim() ? `${d.target} ${d.unit.trim()}` : null,
    d.deadline ? `by ${format(parseISO(d.deadline), "d MMM yyyy")}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="rounded-[20px] border border-border px-4 py-3.5">
      <p className="text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase">
        Your goal so far
      </p>
      {d.vague.trim() && (
        <p
          className={cn(
            "mt-1.5 text-[13px] leading-[18px] text-foreground/60",
            statement && "line-through",
          )}
        >
          {d.vague.trim()}
        </p>
      )}
      {statement && (
        <p className="mt-1 font-heading text-lg leading-[1.35] font-semibold tracking-[-0.015em]">
          {statement}
        </p>
      )}
      {extra && <p className="mt-1 text-[13px] text-foreground/70">{extra}</p>}
    </div>
  );
}

function CheckNote({ check }: { check: Check }) {
  const Icon = check.level === "ok" ? CircleCheck : check.level === "warn" ? TriangleAlert : Circle;
  return (
    <div
      aria-live="polite"
      className={cn(
        "flex items-start gap-2.5 rounded-[14px] p-3",
        check.level === "ok" && "bg-primary/10 dark:bg-primary/25",
        check.level === "warn" && "bg-secondary/10 dark:bg-secondary/25",
        check.level === "todo" && "bg-muted",
      )}
    >
      <Icon
        size={18}
        strokeWidth={2}
        aria-hidden
        className={cn(
          "mt-px shrink-0",
          check.level === "ok" && "text-primary-ink",
          check.level === "warn" && "text-secondary-ink",
          check.level === "todo" && "text-foreground/60",
        )}
      />
      <p className="text-[13px] leading-normal">{check.message}</p>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold">
        {label}
      </label>
      {children}
    </div>
  );
}

const EXPLAIN = [
  "A vague goal is hard to act on. Name the topic, the tool or the place, and how much.",
  "If you can count it, you can see your progress and know when you're done.",
  "Can you really do this with the time you have? Be honest. A small goal you finish beats a big one you drop.",
  "A goal that matters to you is one you'll keep going with when it gets hard.",
  "A deadline turns “someday” into a plan. Pick a date that fits your pace.",
];

function StepBody({
  step,
  draft: d,
  set,
}: {
  step: number;
  draft: Draft;
  set: (p: Partial<Draft>) => void;
}) {
  const id = useId();
  const example = EXAMPLES[0]!;
  const intro = <p className="text-sm leading-[1.55] text-foreground/75">{EXPLAIN[step]}</p>;

  if (step === 0) {
    return (
      <>
        {intro}
        <Field label="Your specific goal" htmlFor={id}>
          <textarea
            id={id}
            rows={3}
            maxLength={140}
            value={d.statement}
            placeholder={`e.g. ${example.statement}`}
            onChange={(e) => set({ statement: e.target.value })}
            className="w-full resize-none rounded-[16px] border border-input bg-transparent px-4 py-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </Field>
      </>
    );
  }

  if (step === 1) {
    return (
      <>
        {intro}
        <div className="flex gap-2">
          <div className="w-28">
            <Field label="How many" htmlFor={`${id}-n`}>
              <input
                id={`${id}-n`}
                inputMode="numeric"
                value={d.target ?? ""}
                placeholder="60"
                onChange={(e) => set({ target: toNumber(e.target.value) })}
                className={fieldClass}
              />
            </Field>
          </div>
          <div className="flex-1">
            <Field label="Of what" htmlFor={`${id}-u`}>
              <input
                id={`${id}-u`}
                value={d.unit}
                maxLength={24}
                placeholder="problems"
                onChange={(e) => set({ unit: e.target.value })}
                className={fieldClass}
              />
            </Field>
          </div>
        </div>
      </>
    );
  }

  if (step === 2) {
    const custom = d.hoursPerWeek !== null && !HOUR_CHOICES.includes(d.hoursPerWeek);
    const unit = d.unit.trim().replace(/s$/, "") || "one";
    return (
      <>
        {intro}
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-h`} className="text-[13px] font-semibold">
            Hours you can give each week
          </label>
          <div className="flex gap-2">
            {HOUR_CHOICES.map((h) => (
              <Chip
                key={h}
                selected={d.hoursPerWeek === h}
                className="flex-1 px-0"
                onClick={() => set({ hoursPerWeek: h })}
              >
                {h} hrs
              </Chip>
            ))}
            <input
              id={`${id}-h`}
              inputMode="decimal"
              placeholder="Other"
              aria-label="Other hours each week"
              value={custom ? String(d.hoursPerWeek) : ""}
              onChange={(e) => set({ hoursPerWeek: toNumber(e.target.value) })}
              className={cn(fieldClass, "w-[72px] px-3.5 text-sm", custom && "border-primary")}
            />
          </div>
        </div>
        <Field label={`Minutes for one ${unit}`} htmlFor={`${id}-m`}>
          <input
            id={`${id}-m`}
            inputMode="numeric"
            value={d.minutesPerUnit ?? ""}
            placeholder="15"
            onChange={(e) => set({ minutesPerUnit: toNumber(e.target.value) })}
            className={cn(fieldClass, "w-28")}
          />
        </Field>
      </>
    );
  }

  if (step === 3) {
    const own = d.reason && !REASONS.includes(d.reason) ? d.reason : "";
    return (
      <>
        {intro}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Reasons">
          {REASONS.map((r) => (
            <Chip key={r} selected={d.reason === r} onClick={() => set({ reason: r })}>
              {r}
            </Chip>
          ))}
        </div>
        <Field label="Or in your own words" htmlFor={id}>
          <input
            id={id}
            value={own}
            maxLength={60}
            placeholder="e.g. My summer internship applications"
            onChange={(e) => set({ reason: e.target.value })}
            className={fieldClass}
          />
        </Field>
      </>
    );
  }

  // step 4: Time-bound
  const today = new Date();
  const suggested = suggestedDeadline(d, today);
  const w = weeksNeeded(d);
  const options = [
    suggested && w ? { label: `Your pace · ${w} wk`, value: suggested } : null,
    { label: "2 weeks", value: format(addDays(today, 14), "yyyy-MM-dd") },
    { label: "1 month", value: format(addMonths(today, 1), "yyyy-MM-dd") },
  ].filter((o): o is { label: string; value: string } => o !== null);
  return (
    <>
      {intro}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Chip
            key={o.label}
            selected={d.deadline === o.value}
            onClick={() => set({ deadline: o.value })}
          >
            {o.label}
          </Chip>
        ))}
      </div>
      <Field label="Finish by" htmlFor={id}>
        <input
          id={id}
          type="date"
          value={d.deadline}
          min={format(addDays(today, 1), "yyyy-MM-dd")}
          onChange={(e) => set({ deadline: e.target.value })}
          className={cn(fieldClass, "w-auto")}
        />
      </Field>
    </>
  );
}
