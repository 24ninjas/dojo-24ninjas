import { useEffect, useId, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { ChevronRight, CircleCheck, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Chip } from "@/components/Chip";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import { RevisionCard } from "./RevisionCard";
import {
  OFFSETS,
  addPlanned,
  bySubject,
  cleanSubject,
  cleanTitle,
  dueToday,
  isDue,
  isStudied,
  logOutcome,
  logToday,
  nextDue,
  revisionLabel,
  suggestSubjects,
  suggestTopics,
  topicStatus,
  type LogResult,
  type Topic,
} from "./spaced";
import { useTopics } from "./store";

type Tab = "due" | "subjects";

export function RevisionPlanner() {
  const [topics, setTopics, ready] = useTopics();
  const [tab, setTab] = useState<Tab>("due");
  const [logging, setLogging] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [revisingId, setRevisingId] = useState<string | null>(null);
  if (!ready) return null;

  const today = new Date();
  const due = dueToday(topics, today);
  const open = topics.find((t) => t.id === openId) ?? null;

  const log = (subject: string, title: string) => {
    const r = logToday(topics, subject, title);
    void setTopics(r.topics);
    toast.success(LOGGED[r.result]);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl border border-border px-3.5 py-2.5">
        <p className="text-xs leading-4 text-foreground/70">Learn once, then revise on</p>
        <div
          className="mt-2 flex items-center"
          aria-label="Revise on day 1, 3, 7, 14 and 30"
          role="img"
        >
          {OFFSETS.map((o, i) => (
            <span key={o} className="contents">
              {i > 0 && <span className="mx-2 h-px flex-1 bg-border" />}
              <span className="font-heading text-sm font-semibold text-primary-ink">
                {i === 0 ? `Day ${o}` : o}
              </span>
            </span>
          ))}
        </div>
      </div>

      <Button className="h-12 text-[15px]" onClick={() => setLogging(true)}>
        <Plus size={18} strokeWidth={2} aria-hidden /> Log what you learned today
      </Button>

      <div role="tablist" aria-label="Topics" className="flex gap-2">
        {(
          [
            ["due", `Due today · ${due.length}`],
            ["subjects", "Subjects"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              "h-11 rounded-full px-4 text-sm whitespace-nowrap",
              tab === id
                ? "bg-foreground font-semibold text-background"
                : "border border-border font-medium text-foreground/80",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === "due" ? (
          <DueList topics={topics} due={due} onRevise={setRevisingId} />
        ) : (
          <SubjectList
            topics={topics}
            onOpen={setOpenId}
            onAdd={(subject, text) => {
              const r = addPlanned(topics, subject, text);
              if (r.added > 0) void setTopics(r.topics);
              return r.added;
            }}
          />
        )}
      </div>

      <LogSheet
        open={logging}
        topics={topics}
        onClose={() => setLogging(false)}
        onSave={(subject, title) => {
          log(subject, title);
          setLogging(false);
        }}
      />

      <TopicSheet
        topic={open}
        onClose={() => setOpenId(null)}
        onRevise={() => {
          if (!open) return;
          setOpenId(null);
          setRevisingId(open.id);
        }}
        onLog={() => {
          if (!open) return;
          log(open.subject, open.title);
          setOpenId(null);
        }}
        onRename={(title) =>
          open && void setTopics((l) => l.map((t) => (t.id === open.id ? { ...t, title } : t)))
        }
        onDelete={() => {
          if (!open) return;
          const removed = open;
          setOpenId(null);
          void setTopics((l) => l.filter((t) => t.id !== removed.id));
          toast("Topic deleted", {
            action: { label: "Undo", onClick: () => void setTopics((l) => [...l, removed]) },
          });
        }}
      />

      {revisingId && <RevisionCard topicId={revisingId} onClose={() => setRevisingId(null)} />}
    </div>
  );
}

const LOGGED: Record<LogResult, string> = {
  added: "Logged. First revision is tomorrow.",
  studied: "Logged. First revision is tomorrow.",
  revised: "Logged as revised today.",
  unchanged: "Already logged today.",
};

const box = "overflow-hidden rounded-[18px] border border-border";

function DueList({
  topics,
  due,
  onRevise,
}: {
  topics: Topic[];
  due: Topic[];
  onRevise: (id: string) => void;
}) {
  if (due.length === 0) {
    const next = topics
      .map((t) => nextDue(t))
      .filter((d): d is Date => d !== null)
      .sort((a, b) => a.getTime() - b.getTime())[0];
    return (
      <p className="rounded-[20px] border border-dashed border-input px-4 py-6 text-center text-sm text-foreground/60">
        {topics.some(isStudied)
          ? `Nothing to revise today.${next ? ` Next on ${format(next, "EEE d MMM")}.` : ""}`
          : "Log a topic after you learn it. Dojo brings it back on the right days."}
      </p>
    );
  }
  return (
    <ul className={cn(box, "grid grid-cols-1 gap-px bg-border")}>
      {due.map((t) => (
        <li key={t.id} className="bg-background">
          <button
            type="button"
            onClick={() => onRevise(t.id)}
            className="flex min-h-14 w-full items-center gap-2.5 px-3.5 py-2.5 text-left active:bg-muted"
          >
            <span className="shrink-0 rounded-full border border-primary px-[9px] py-0.5 text-[11px] font-semibold text-primary-ink">
              {t.subject}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] leading-[1.35]">{t.title}</span>
              <span
                className={cn(
                  "block text-xs",
                  revisionLabel(t).includes("late")
                    ? "font-semibold text-secondary-ink"
                    : "text-foreground/60",
                )}
              >
                {revisionLabel(t)}
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-primary px-3.5 py-2 text-[13px] font-semibold text-primary-foreground">
              Revise
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const fieldClass =
  "h-11 w-full rounded-full border border-input bg-transparent px-4 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * Every subject and its topics. Subjects fold open; the last row of an open subject
 * adds topics (Enter adds one, pasting several lines adds one per line), and the last
 * row of the list adds a subject. No separate bulk screen.
 */
function SubjectList({
  topics,
  onOpen,
  onAdd,
}: {
  topics: Topic[];
  onOpen: (id: string) => void;
  onAdd: (subject: string, text: string) => number;
}) {
  const today = new Date();
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  // Subjects added here that have no topics yet (they're saved with their first topic).
  const [fresh, setFresh] = useState<string[]>([]);
  const [focusSubject, setFocusSubject] = useState<string | null>(null);
  const groups = bySubject(topics, today);
  const known = new Set(groups.map((g) => g.subject.toLowerCase()));
  const all = [
    ...groups,
    ...fresh
      .filter((s) => !known.has(s.toLowerCase()))
      .map((subject) => ({ subject, topics: [] as Topic[], due: 0 })),
  ];

  const toggle = (k: string) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  return (
    <div className="flex flex-col gap-2">
      {all.length === 0 && (
        <p className="px-1 text-[13px] leading-normal text-foreground/60">
          List a subject's topics here ahead of time, like a syllabus. Then log each one when you
          learn it.
        </p>
      )}
      {all.map((g) => {
        const k = g.subject.toLowerCase();
        const isOpen = expanded.has(k);
        const panel = `subject-${k.replace(/\W+/g, "-")}`;
        return (
          <section key={k} className={box}>
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panel}
              onClick={() => toggle(k)}
              className="flex min-h-[52px] w-full items-center gap-2.5 px-3.5 text-left active:bg-muted"
            >
              <ChevronRight
                size={18}
                strokeWidth={2}
                aria-hidden
                className={cn(
                  "shrink-0 text-foreground/50 transition-transform",
                  isOpen && "rotate-90",
                )}
              />
              <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{g.subject}</span>
              <span className="shrink-0 text-xs text-foreground/60">
                {g.topics.length} topic{g.topics.length === 1 ? "" : "s"}
                {g.due > 0 && (
                  <span className="font-semibold text-primary-ink"> · {g.due} due</span>
                )}
              </span>
            </button>
            {isOpen && (
              <ul id={panel} className="grid grid-cols-1 gap-px border-t border-border bg-border">
                {g.topics.map((t) => {
                  const status = topicStatus(t, today);
                  return (
                    <li key={t.id} className="bg-background">
                      <button
                        type="button"
                        onClick={() => onOpen(t.id)}
                        className="flex min-h-11 w-full items-center gap-3 py-2 pr-3.5 pl-10 text-left active:bg-muted"
                      >
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-sm",
                            !isStudied(t) && "text-foreground/70",
                          )}
                        >
                          {t.title}
                        </span>
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1 text-xs",
                            status === "Due today"
                              ? "font-semibold text-primary-ink"
                              : status === "Mastered"
                                ? "text-primary-ink"
                                : "text-foreground/60",
                          )}
                        >
                          {status === "Mastered" && (
                            <CircleCheck size={13} strokeWidth={2} aria-hidden />
                          )}
                          {status}
                        </span>
                      </button>
                    </li>
                  );
                })}
                <li className="bg-background">
                  <AddRow
                    placeholder="Add topics…"
                    label={`Add topics to ${g.subject}`}
                    autoFocus={focusSubject === k}
                    onAdd={(text) => {
                      const n = onAdd(g.subject, text);
                      if (n > 1) toast.success(`Added ${n} topics to ${g.subject}`);
                      return n > 0;
                    }}
                  />
                </li>
              </ul>
            )}
          </section>
        );
      })}
      <div className={box}>
        <AddRow
          placeholder="Add a subject…"
          label="Add a subject"
          maxLength={16}
          single
          onAdd={(text) => {
            const subject = cleanSubject(text);
            if (!subject) return false;
            const k = subject.toLowerCase();
            const existing = all.find((g) => g.subject.toLowerCase() === k);
            if (!existing) setFresh((f) => [...f, subject]);
            setExpanded((s) => new Set(s).add(k));
            setFocusSubject(k);
            return true;
          }}
        />
      </div>
    </div>
  );
}

/**
 * A list row that adds what's typed: Enter adds it and keeps the cursor for the next.
 * Unless `single`, pasting several lines adds them all at once.
 */
function AddRow({
  placeholder,
  label,
  onAdd,
  maxLength = 100,
  single,
  autoFocus,
}: {
  placeholder: string;
  label: string;
  onAdd: (text: string) => boolean;
  maxLength?: number;
  single?: boolean;
  autoFocus?: boolean;
}) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);
  return (
    <form
      className="flex min-h-11 items-center gap-3 pr-2 pl-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim() && onAdd(value)) setValue("");
      }}
    >
      <Plus size={18} strokeWidth={2} aria-hidden className="shrink-0 text-primary-ink" />
      <input
        ref={ref}
        value={value}
        aria-label={label}
        placeholder={placeholder}
        maxLength={maxLength}
        enterKeyHint="enter"
        onChange={(e) => setValue(e.target.value)}
        onPaste={(e) => {
          const text = e.clipboardData.getData("text");
          if (single || !/\r?\n/.test(text.trim())) return;
          e.preventDefault();
          onAdd(text);
        }}
        className="h-11 min-w-0 flex-1 bg-transparent text-sm placeholder:text-foreground/50 focus-visible:outline-none"
      />
      {value.trim() && (
        <Button type="submit" size="sm" className="shrink-0 px-3.5">
          Add
        </Button>
      )}
    </form>
  );
}

/** "Log what you learned today": subject and topic, with suggestions as you type. */
function LogSheet({
  open,
  topics,
  onClose,
  onSave,
}: {
  open: boolean;
  topics: Topic[];
  onClose: () => void;
  onSave: (subject: string, title: string) => void;
}) {
  const id = useId();
  const [subject, setSubject] = useState("");
  const [title, setTitle] = useState("");
  useEffect(() => {
    if (open) {
      setSubject("");
      setTitle("");
    }
  }, [open]);

  const subjects = suggestSubjects(topics, subject);
  const matches = cleanSubject(subject) ? suggestTopics(topics, subject, title) : [];
  const ok = !!cleanSubject(subject) && !!cleanTitle(title);
  const outcome = ok ? logOutcome(topics, subject, title) : null;
  const action =
    outcome === "revised"
      ? "Log as revised today"
      : outcome === "unchanged"
        ? "Already logged today"
        : "Log as learned today";

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent className="mx-auto max-w-md rounded-t-[20px] px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <form
          className="flex flex-col gap-4 pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (ok && outcome !== "unchanged") onSave(subject, title);
          }}
        >
          <div>
            <DrawerTitle className="text-left font-heading text-lg">
              What did you learn today?
            </DrawerTitle>
            <DrawerDescription className="mt-1 text-left text-[13px] text-foreground/60">
              New topics start their revisions tomorrow. Revised one early? Log it too.
            </DrawerDescription>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-s`} className="text-[13px] font-semibold">
              Subject
            </label>
            <input
              id={`${id}-s`}
              value={subject}
              maxLength={16}
              autoComplete="off"
              placeholder="e.g. OS, DBMS, Maths"
              onChange={(e) => setSubject(e.target.value)}
              className={fieldClass}
            />
            {subjects.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {subjects.map((s) => (
                  <Chip key={s} onClick={() => setSubject(s)}>
                    {s}
                  </Chip>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-t`} className="text-[13px] font-semibold">
              Topic
            </label>
            <input
              id={`${id}-t`}
              value={title}
              maxLength={100}
              autoComplete="off"
              placeholder="e.g. Deadlocks and Banker's algorithm"
              onChange={(e) => setTitle(e.target.value)}
              className={fieldClass}
            />
            {matches.length > 0 && (
              <ul className={cn(box, "grid grid-cols-1 gap-px bg-border")}>
                {matches.map((t) => (
                  <li key={t.id} className="bg-background">
                    <button
                      type="button"
                      onClick={() => setTitle(t.title)}
                      className="flex min-h-11 w-full items-center gap-3 px-3.5 py-2 text-left active:bg-muted"
                    >
                      <span className="min-w-0 flex-1 truncate text-sm">{t.title}</span>
                      <span className="shrink-0 text-xs text-foreground/60">{topicStatus(t)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Button
            type="submit"
            className="h-12 text-[15px]"
            disabled={!ok || outcome === "unchanged"}
          >
            {action}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}

/** A topic from the subject list: its state, the next step, rename and delete. */
function TopicSheet({
  topic: t,
  onClose,
  onRevise,
  onLog,
  onRename,
  onDelete,
}: {
  topic: Topic | null;
  onClose: () => void;
  onRevise: () => void;
  onLog: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => setDraft(t?.title ?? ""), [t?.id, t?.title]);
  const today = new Date();

  const saveText = () => {
    const v = cleanTitle(draft);
    if (t && v && v !== t.title) onRename(v);
  };
  const outcome = t ? logOutcome([t], t.subject, t.title, today) : null;

  return (
    <Drawer open={t !== null} onOpenChange={(o) => !o && (saveText(), onClose())}>
      <DrawerContent className="mx-auto max-w-md rounded-t-[20px] px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {t && (
          <div className="flex flex-col gap-4 pt-4">
            <div>
              <DrawerTitle className="text-left font-heading text-lg leading-snug">
                {t.title}
              </DrawerTitle>
              <DrawerDescription className="mt-1 text-left text-[13px] text-foreground/60">
                {t.subject} · {topicStatus(t, today)}
                {isStudied(t) && ` · learned ${format(parseISO(t.studied), "d MMM")}`}
              </DrawerDescription>
            </div>

            {isDue(t, today) ? (
              <Button className="h-12 text-[15px]" onClick={onRevise}>
                Revise now
              </Button>
            ) : outcome === "studied" ? (
              <Button className="h-12 text-[15px]" onClick={onLog}>
                Learned it today
              </Button>
            ) : outcome === "revised" ? (
              <Button variant="outline" className="h-12" onClick={onLog}>
                Revised it today
              </Button>
            ) : null}

            <div className="flex flex-col gap-2">
              <label htmlFor={id} className="text-xs tracking-[0.1em] text-foreground/60 uppercase">
                Rename
              </label>
              <input
                id={id}
                value={draft}
                maxLength={100}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={saveText}
                onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
                className={fieldClass}
              />
            </div>

            <Button
              variant="outline"
              className="h-12 text-destructive"
              onClick={() => setConfirm(true)}
            >
              <Trash2 size={18} strokeWidth={2} aria-hidden /> Delete topic
            </Button>

            <AlertDialog open={confirm} onOpenChange={setConfirm}>
              <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-[20px]">
                <AlertDialogHeader className="text-left">
                  <AlertDialogTitle>Delete this topic?</AlertDialogTitle>
                  <AlertDialogDescription>
                    “{t.title}” and its revision history will be removed.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2">
                  <AlertDialogCancel className="mt-0">Keep it</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={onDelete}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
