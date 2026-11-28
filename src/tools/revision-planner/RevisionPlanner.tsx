import { useEffect, useId, useState } from "react";
import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { CircleCheck, Plus, Trash2 } from "lucide-react";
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
import { RingCheck } from "@/components/feedback";
import { settleDelay, useHaptic } from "@/lib/feedback";
import { cn } from "@/lib/utils";
import {
  OFFSETS,
  dueLabel,
  dueOn,
  dueToday,
  isComplete,
  isDue,
  key,
  markRevised,
  newTopic,
  nextDue,
  recentSubjects,
  revisionLabel,
  undoRevised,
  upcoming,
  type Topic,
} from "./spaced";
import { useTopics } from "./store";

type Tab = "due" | "upcoming" | "all";

export function RevisionPlanner() {
  const [topics, setTopics, ready] = useTopics();
  const [tab, setTab] = useState<Tab>("due");
  const [logging, setLogging] = useState(false);
  const [deleting, setDeleting] = useState<Topic | null>(null);
  if (!ready) return null;

  const today = new Date();
  const due = dueToday(topics, today);
  const next = upcoming(topics, today);
  const all = [...topics].sort((a, b) => b.studied.localeCompare(a.studied));
  const list = tab === "due" ? due : tab === "upcoming" ? next : all;
  const tomorrow = dueOn(topics, addDays(today, 1));

  const update = (id: string, fn: (t: Topic) => Topic) =>
    void setTopics((l) => l.map((t) => (t.id === id ? fn(t) : t)));

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl border border-border px-3.5 py-2.5">
        <p className="text-xs leading-4 text-foreground/70">Study once, then revise on</p>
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

      <div role="tablist" aria-label="Topics" className="flex gap-2">
        {(
          [
            ["due", "Due today", due.length],
            ["upcoming", "Upcoming", next.length],
            ["all", "All", topics.length],
          ] as const
        ).map(([id, label, n]) => (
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
            {label} · {n}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="flex flex-col gap-2.5">
        {list.length === 0 && <EmptyState tab={tab} hasTopics={topics.length > 0} />}
        {list.map((t) => (
          <TopicCard
            key={t.id}
            topic={t}
            today={today}
            onRevised={() => {
              update(t.id, (x) => markRevised(x, today));
              const left = OFFSETS.length - t.revised.length - 1;
              toast.success(
                left === 0 ? "All 5 revisions done. It's yours now." : `Revised. ${left} to go.`,
                {
                  action: { label: "Undo", onClick: () => update(t.id, undoRevised) },
                },
              );
            }}
            onDelete={() => setDeleting(t)}
          />
        ))}
      </div>

      {tomorrow.length > 0 && (
        <p className="text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase">
          Tomorrow · {tomorrow.map((t) => `${t.subject} · ${t.title}`).join(", ")}
        </p>
      )}

      <Button variant="secondary" className="h-[52px] text-[15px]" onClick={() => setLogging(true)}>
        <Plus size={18} strokeWidth={2} aria-hidden /> Log what you studied today
      </Button>

      <LogSheet
        open={logging}
        subjects={recentSubjects(topics)}
        onClose={() => setLogging(false)}
        onSave={(f) => {
          const t = newTopic(f);
          void setTopics((l) => [...l, t]);
          setLogging(false);
          const first = nextDue(t)!;
          const n = differenceInCalendarDays(first, new Date());
          const when =
            n <= 0 ? "is due today" : n === 1 ? "is tomorrow" : `is on ${format(first, "d MMM")}`;
          toast.success(`Logged. First revision ${when}.`);
        }}
      />

      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-[20px]">
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle>Delete this topic?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleting?.title}” and its revision history will be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="mt-0">Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() =>
                deleting && void setTopics((l) => l.filter((t) => t.id !== deleting.id))
              }
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EmptyState({ tab, hasTopics }: { tab: Tab; hasTopics: boolean }) {
  const text = !hasTopics
    ? "Log a topic after you study it. Dojo will remind you to revise it on the right days."
    : tab === "due"
      ? "Nothing to revise today. Nice."
      : tab === "upcoming"
        ? "No revisions coming up."
        : "No topics yet.";
  return (
    <p className="rounded-[20px] border border-dashed border-input px-4 py-6 text-center text-sm text-foreground/60">
      {text}
    </p>
  );
}

function TopicCard({
  topic: t,
  today,
  onRevised,
  onDelete,
}: {
  topic: Topic;
  today: Date;
  onRevised: () => void;
  onDelete: () => void;
}) {
  const k = t.revised.length;
  const due = isDue(t, today);
  const label = revisionLabel(t, today);
  const haptic = useHaptic();
  // Play the "revised" moment (dot fills, check draws, card slides away) before saving.
  const [revising, setRevising] = useState(false);
  useEffect(() => setRevising(false), [k]);
  const filled = revising ? k + 1 : k;
  const revise = () => {
    if (revising) return;
    haptic("success");
    setRevising(true);
    setTimeout(onRevised, settleDelay(920));
  };
  return (
    <article
      className={cn(
        "flex flex-col gap-2 rounded-[20px] border border-border py-3 pr-2 pl-3.5",
        revising && "fb-leave",
      )}
    >
      <div className="flex items-center gap-2">
        <span className="rounded-full border border-primary px-2.5 py-0.5 text-xs font-semibold text-primary-ink">
          {t.subject}
        </span>
        <span className="flex-1 text-xs text-foreground/60">
          Studied {format(parseISO(t.studied), "d MMM")}
        </span>
        <button
          type="button"
          aria-label={`Delete ${t.title}`}
          onClick={onDelete}
          className="-my-2.5 flex size-11 items-center justify-center rounded-full text-foreground/50 active:bg-muted"
        >
          <Trash2 size={16} strokeWidth={2} aria-hidden />
        </button>
      </div>
      <h2 className="pr-2 text-[17px] leading-[1.3] font-semibold">{t.title}</h2>
      <div className="flex min-h-11 items-center justify-between gap-2.5 pr-1.5">
        <div className="flex items-center gap-2">
          <div
            role="img"
            aria-label={
              isComplete(t) || filled >= OFFSETS.length
                ? "All revisions done"
                : `Revision ${filled + 1} of 5`
            }
            className="flex gap-1"
          >
            {OFFSETS.map((o, i) => (
              <span
                key={o}
                className={cn(
                  "size-2 rounded-full",
                  i < filled
                    ? "bg-primary"
                    : i === filled
                      ? "border-2 border-primary"
                      : "border-[1.5px] border-input",
                  revising && i === k && "fb-pop",
                )}
              />
            ))}
          </div>
          <span
            className={cn(
              "text-xs",
              label.includes("late") ? "font-semibold text-secondary-ink" : "text-foreground/70",
            )}
          >
            {label}
          </span>
        </div>
        {revising ? (
          <span
            role="status"
            className="inline-flex h-11 shrink-0 items-center gap-1.5 px-2 text-[13px] font-semibold text-primary-ink"
          >
            <RingCheck size={22} /> Revised
          </span>
        ) : due ? (
          <Button size="sm" className="h-11 shrink-0 px-4" onClick={revise}>
            Mark revised
          </Button>
        ) : isComplete(t) ? (
          <CircleCheck
            size={20}
            strokeWidth={2}
            aria-hidden
            className="shrink-0 text-primary-ink"
          />
        ) : (
          <span className="shrink-0 text-right text-xs text-foreground/70">
            {dueLabel(t, today)}
          </span>
        )}
      </div>
    </article>
  );
}

const fieldClass =
  "h-11 w-full rounded-full border border-input bg-transparent px-4 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function LogSheet({
  open,
  subjects,
  onClose,
  onSave,
}: {
  open: boolean;
  subjects: string[];
  onClose: () => void;
  onSave: (f: { subject: string; title: string; studied: string }) => void;
}) {
  const id = useId();
  const today = key(new Date());
  const yesterday = key(addDays(new Date(), -1));
  const [subject, setSubject] = useState("");
  const [title, setTitle] = useState("");
  const [studied, setStudied] = useState(today);
  const ok = subject.trim() && title.trim() && studied && studied <= today;

  const reset = () => {
    setTitle("");
    setStudied(today);
  };

  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent className="mx-auto max-w-md rounded-t-[20px] px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <form
          className="flex flex-col gap-4 pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!ok) return;
            onSave({ subject, title, studied });
            reset();
          }}
        >
          <div>
            <DrawerTitle className="text-left font-heading text-lg">
              Log what you studied
            </DrawerTitle>
            <DrawerDescription className="mt-1 text-left text-[13px] text-foreground/60">
              Dojo schedules 5 revisions from the day you studied it.
            </DrawerDescription>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-s`} className="text-[13px] font-semibold">
              Subject
            </label>
            {subjects.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {subjects.map((s) => (
                  <Chip key={s} selected={subject === s} onClick={() => setSubject(s)}>
                    {s}
                  </Chip>
                ))}
              </div>
            )}
            <input
              id={`${id}-s`}
              value={subject}
              maxLength={16}
              placeholder="e.g. OS, DBMS, Maths"
              onChange={(e) => setSubject(e.target.value)}
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-t`} className="text-[13px] font-semibold">
              Topic
            </label>
            <input
              id={`${id}-t`}
              value={title}
              maxLength={100}
              placeholder="e.g. Deadlocks and Banker's algorithm"
              onChange={(e) => setTitle(e.target.value)}
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-d`} className="text-[13px] font-semibold">
              Studied on
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Chip selected={studied === today} onClick={() => setStudied(today)}>
                Today
              </Chip>
              <Chip selected={studied === yesterday} onClick={() => setStudied(yesterday)}>
                Yesterday
              </Chip>
              <input
                id={`${id}-d`}
                type="date"
                value={studied}
                max={today}
                onChange={(e) => setStudied(e.target.value)}
                className={cn(fieldClass, "w-auto flex-1")}
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Button type="button" variant="outline" className="h-12 flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="h-12 flex-[2]" disabled={!ok}>
              Save topic
            </Button>
          </div>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
