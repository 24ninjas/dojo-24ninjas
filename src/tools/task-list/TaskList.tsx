import { useEffect, useId, useState } from "react";
import { format } from "date-fns";
import { ArrowLeft, ArrowRight, Check, Plus, Star, Trash2 } from "lucide-react";
import { useSearch } from "@tanstack/react-router";
import { toast } from "sonner";
import { Chip } from "@/components/Chip";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { BrushCheck } from "@/components/feedback";
import { useHaptic } from "@/lib/feedback";
import { cn } from "@/lib/utils";
import {
  QUADRANTS,
  TOP_N,
  dayKey,
  moveTo,
  newTask,
  quadrantFor,
  finishesTop3,
  toggleDone,
  toggleTop,
  topCandidates,
  topToday,
  type Quadrant,
  type Task,
} from "./matrix";
import { FocusOnButton } from "@/tools/focus-timer/FocusOnButton";
import { useTasks } from "./store";

const QUADRANT_STYLE: Record<Quadrant, { box: string; title: string; text: string }> = {
  do: { box: "border-[1.5px] border-primary", title: "text-primary-ink", text: "" },
  schedule: { box: "border border-border", title: "text-secondary-ink", text: "" },
  delegate: { box: "border border-border", title: "text-foreground", text: "" },
  drop: {
    box: "border border-dashed border-input",
    title: "text-foreground/70",
    text: "text-foreground/70",
  },
};

export function TaskList() {
  const [tasks, setTasks, ready] = useTasks();
  const search: { view?: string } = useSearch({ strict: false });
  const [view, setView] = useState<"matrix" | "top">(search.view === "top" ? "top" : "matrix");
  const [openId, setOpenId] = useState<string | null>(null);
  const open = tasks.find((t) => t.id === openId) ?? null;
  const haptic = useHaptic();

  if (!ready) return null;

  const update = (id: string, fn: (t: Task) => Task) =>
    void setTasks((list) => list.map((t) => (t.id === id ? fn(t) : t)));
  const toggle = (id: string) => {
    const t = tasks.find((x) => x.id === id);
    if (t && !t.done) haptic(finishesTop3(tasks, id) ? "success" : "tick");
    update(id, (x) => toggleDone(x));
  };

  const sheet = (
    <TaskSheet
      task={open}
      tasks={tasks}
      onClose={() => setOpenId(null)}
      onMove={(q) => open && update(open.id, (t) => moveTo(t, q))}
      onRename={(text) => open && update(open.id, (t) => ({ ...t, text }))}
      onTop={() => {
        if (!open) return;
        const next = toggleTop(tasks, open.id);
        if (next === tasks) toast(`You already have ${TOP_N} for today. Remove one first.`);
        else void setTasks(next);
      }}
      onDelete={() => {
        if (!open) return;
        const removed = open;
        setOpenId(null);
        void setTasks((list) => list.filter((t) => t.id !== removed.id));
        toast("Task deleted", {
          action: { label: "Undo", onClick: () => void setTasks((list) => [...list, removed]) },
        });
      }}
    />
  );

  if (view === "top") {
    return (
      <>
        <TopThree
          tasks={tasks}
          onBack={() => setView("matrix")}
          onToggle={toggle}
          onOpen={setOpenId}
          setTasks={setTasks}
        />
        {sheet}
      </>
    );
  }

  const doneCount = tasks.filter((t) => t.done).length;

  return (
    <div className="-mx-2 flex flex-col gap-3">
      <QuickAdd onAdd={(text, q) => void setTasks((list) => [...list, newTask(text, q)])} />

      <div className="grid grid-cols-2 gap-2 px-0.5" aria-hidden>
        {["Urgent", "Not urgent"].map((h) => (
          <div
            key={h}
            className="text-center text-[11px] leading-[14px] tracking-[0.2em] text-foreground/60 uppercase"
          >
            {h}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {/* Columns are urgent / not urgent, rows important / not important. */}
        {(["do", "schedule", "delegate", "drop"] as const).map((id) => {
          const q = QUADRANTS.find((x) => x.id === id)!;
          const list = tasks.filter((t) => t.q === id);
          const style = QUADRANT_STYLE[id];
          return (
            <section
              key={id}
              aria-label={q.name}
              className={cn(
                "flex flex-col rounded-[18px] p-3",
                id === "do" || id === "schedule" ? "min-h-[222px]" : "min-h-[196px]",
                style.box,
              )}
            >
              <div className="flex items-baseline justify-between">
                <h2 className={cn("text-[17px] font-semibold", style.title)}>{q.name}</h2>
                <span className={cn("text-xs font-semibold", style.title)}>
                  {list.filter((t) => !t.done).length}
                </span>
              </div>
              <p className="mb-1 text-[11px] leading-[14px] text-foreground/60">{q.hint}</p>
              {list.length === 0 && (
                <p className="mt-2 text-xs leading-snug text-foreground/50">Nothing here</p>
              )}
              <ul>
                {list.map((t) => (
                  <li key={t.id}>
                    <TaskRow
                      task={t}
                      onToggle={() => toggle(t.id)}
                      onOpen={() => setOpenId(t.id)}
                      dim={style.text}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 px-2">
        {doneCount > 0 ? (
          <button
            type="button"
            className="-ml-2 h-11 px-2 text-xs text-foreground/60 underline-offset-4 active:underline"
            onClick={() => {
              const removed = tasks.filter((t) => t.done);
              void setTasks((list) => list.filter((t) => !t.done));
              toast(`Cleared ${removed.length} done`, {
                action: {
                  label: "Undo",
                  onClick: () => void setTasks((list) => [...list, ...removed]),
                },
              });
            }}
          >
            Clear {doneCount} done
          </button>
        ) : (
          <span className="text-xs leading-4 text-foreground/60">Tap a task to move it</span>
        )}
        <Button variant="secondary" className="px-4" onClick={() => setView("top")}>
          Top 3 for today <ArrowRight size={16} strokeWidth={2} aria-hidden />
        </Button>
      </div>
      {sheet}
    </div>
  );
}

function TaskRow({
  task: t,
  onToggle,
  onOpen,
  dim,
  big,
  focus,
}: {
  task: Task;
  onToggle: () => void;
  onOpen: () => void;
  dim?: string;
  big?: boolean;
  /** Show the "focus on this" timer button (top 3 view). */
  focus?: boolean;
}) {
  return (
    <div className="flex items-center">
      <label className="-ml-3 flex size-11 shrink-0 cursor-pointer items-center justify-center">
        <BrushCheck
          checked={t.done}
          onChange={onToggle}
          aria-label={`${t.text}: done`}
          size={big ? 20 : 18}
        />
      </label>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "-ml-1 flex min-h-11 flex-1 items-center py-1.5 text-left leading-[1.35] break-words",
          big ? "text-[15px]" : "text-[13px]",
          dim,
          t.done && "text-foreground/60",
        )}
      >
        <span className="fb-strike min-w-0" data-done={t.done}>
          {t.top === dayKey() && !big && (
            <Star
              size={11}
              strokeWidth={2.5}
              aria-label="Top 3 today"
              className="-mt-0.5 mr-1 inline fill-secondary text-secondary"
            />
          )}
          {t.text}
        </span>
      </button>
      {focus && !t.done && <FocusOnButton text={t.text} className="-mr-2" />}
    </div>
  );
}

function QuickAdd({ onAdd }: { onAdd: (text: string, q: Quadrant) => void }) {
  const id = useId();
  const [text, setText] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [important, setImportant] = useState(true);
  const q = QUADRANTS.find((x) => x.id === quadrantFor(urgent, important))!;

  const add = () => {
    if (!text.trim()) return;
    onAdd(text, q.id);
    setText("");
  };

  return (
    <form
      className="flex flex-col gap-2 px-2"
      onSubmit={(e) => {
        e.preventDefault();
        add();
      }}
    >
      <div className="flex gap-2">
        <label htmlFor={id} className="sr-only">
          New task
        </label>
        <input
          id={id}
          value={text}
          maxLength={120}
          enterKeyHint="done"
          placeholder="Add a task…"
          onChange={(e) => setText(e.target.value)}
          className="h-12 min-w-0 flex-1 rounded-full border border-input bg-transparent px-[18px] text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button
          type="submit"
          aria-label={`Add task to ${q.name}`}
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground active:bg-primary/90"
        >
          <Plus size={20} strokeWidth={2} aria-hidden />
        </button>
      </div>
      {text.trim() && (
        <div className="flex items-center gap-2" role="group" aria-label="Sort this task">
          <Chip
            selected={urgent}
            onClick={() => setUrgent((u) => !u)}
            className="h-10 px-3.5 text-[13px]"
          >
            Urgent
          </Chip>
          <Chip
            selected={important}
            onClick={() => setImportant((i) => !i)}
            className="h-10 px-3.5 text-[13px]"
          >
            Important
          </Chip>
          <span className="ml-auto text-xs text-foreground/60" aria-live="polite">
            → {q.name}
          </span>
        </div>
      )}
    </form>
  );
}

function TaskSheet({
  task,
  tasks,
  onClose,
  onMove,
  onRename,
  onTop,
  onDelete,
}: {
  task: Task | null;
  tasks: Task[];
  onClose: () => void;
  onMove: (q: Quadrant) => void;
  onRename: (text: string) => void;
  onTop: () => void;
  onDelete: () => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  useEffect(() => setDraft(task?.text ?? ""), [task?.id, task?.text]);
  const picked = task?.top === dayKey();
  const full = topToday(tasks).length >= TOP_N;

  const saveText = () => {
    const v = draft.trim();
    if (task && v && v !== task.text) onRename(v.slice(0, 120));
  };

  return (
    <Drawer open={task !== null} onOpenChange={(o) => !o && (saveText(), onClose())}>
      <DrawerContent className="mx-auto max-w-md rounded-t-[20px] px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {task && (
          <div className="flex flex-col gap-4 pt-4">
            <div>
              <DrawerTitle className="text-left font-heading text-lg leading-snug">
                {task.text}
              </DrawerTitle>
              <DrawerDescription className="mt-1 text-left text-[13px] text-foreground/60">
                {QUADRANTS.find((q) => q.id === task.q)!.hint}
              </DrawerDescription>
            </div>

            <div>
              <p className="mb-2 text-xs tracking-[0.1em] text-foreground/60 uppercase">Move to</p>
              <div className="grid grid-cols-2 gap-2">
                {QUADRANTS.map((q) => (
                  <Chip key={q.id} selected={task.q === q.id} onClick={() => onMove(q.id)}>
                    {q.name}
                  </Chip>
                ))}
              </div>
            </div>

            <Button
              variant={picked ? "default" : "outline"}
              disabled={!picked && (full || task.done)}
              onClick={onTop}
              className="h-12"
            >
              <Star
                size={18}
                strokeWidth={2}
                aria-hidden
                className={cn(picked && "fill-current")}
              />
              {picked ? "In today's top 3" : full ? "Top 3 is full today" : "Add to today's top 3"}
            </Button>

            <div className="flex flex-col gap-2">
              <label htmlFor={id} className="text-xs tracking-[0.1em] text-foreground/60 uppercase">
                Edit
              </label>
              <input
                id={id}
                value={draft}
                maxLength={120}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={saveText}
                onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
                className="h-11 w-full rounded-full border border-input bg-transparent px-4 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className="h-12 flex-1 text-destructive" onClick={onDelete}>
                <Trash2 size={18} strokeWidth={2} aria-hidden /> Delete
              </Button>
              <Button className="h-12 flex-[2]" onClick={() => (saveText(), onClose())}>
                <Check size={18} strokeWidth={2} aria-hidden /> Done
              </Button>
            </div>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}

function TopThree({
  tasks,
  onBack,
  onToggle,
  onOpen,
  setTasks,
}: {
  tasks: Task[];
  onBack: () => void;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  setTasks: (fn: (list: Task[]) => Task[]) => unknown;
}) {
  const today = dayKey();
  const top = topToday(tasks, today);
  const candidates = topCandidates(tasks, today);
  const full = top.length >= TOP_N;
  const allDone = top.length > 0 && top.every((t) => t.done);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase">
            {format(new Date(), "EEEE · d MMM")}
          </p>
          <h2 className="mt-1 text-2xl font-bold">Top 3 for today</h2>
        </div>
        <Button variant="outline" onClick={onBack} className="px-4">
          <ArrowLeft size={16} strokeWidth={2} aria-hidden /> Matrix
        </Button>
      </div>

      <ol className="flex flex-col gap-2">
        {Array.from({ length: TOP_N }, (_, i) => {
          const t = top[i];
          return (
            <li
              key={t?.id ?? `empty-${i}`}
              className={cn(
                "flex min-h-[60px] items-center gap-3 rounded-[20px] px-4",
                t ? "border border-border" : "border border-dashed border-input",
              )}
            >
              <span className="w-4 font-heading text-lg font-bold text-secondary-ink">{i + 1}</span>
              {t ? (
                <div className="min-w-0 flex-1">
                  <TaskRow
                    task={t}
                    big
                    focus
                    onToggle={() => onToggle(t.id)}
                    onOpen={() => onOpen(t.id)}
                  />
                </div>
              ) : (
                <span className="text-sm text-foreground/50">Pick a task below</span>
              )}
            </li>
          );
        })}
      </ol>
      {top.length > 0 && (
        <p className="-mt-2 px-1 text-xs text-foreground/60" aria-live="polite">
          {allDone
            ? "All done. That's ninja mode."
            : "Tick each one when it's done. Tap a task to change it, or the timer to focus on it."}
        </p>
      )}

      <section>
        <h3 className="mb-1 font-sans text-xs tracking-[0.1em] text-foreground/60 uppercase">
          From Do now and Schedule
        </h3>
        {candidates.length === 0 ? (
          <p className="py-3 text-sm text-foreground/60">
            {tasks.length === 0
              ? "Add tasks in the matrix first."
              : "No more open tasks in Do now or Schedule."}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {candidates.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-1">
                <span
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    t.q === "do" ? "bg-primary" : "bg-secondary",
                  )}
                  aria-label={t.q === "do" ? "Do now" : "Schedule"}
                />
                <span className="min-w-0 flex-1 text-sm break-words">{t.text}</span>
                <button
                  type="button"
                  disabled={full}
                  aria-label={`Add ${t.text} to top 3`}
                  onClick={() => setTasks((l) => toggleTop(l, t.id, today))}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full border border-input active:bg-muted disabled:opacity-40"
                >
                  <Plus size={18} strokeWidth={2} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
