import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { RingCheck } from "@/components/feedback";
import { Button } from "@/components/ui/button";
import { settleDelay, useHaptic } from "@/lib/feedback";
import { cn } from "@/lib/utils";
import { OFFSETS, isComplete, isDue, markRevised, revisionLabel, undoRevised } from "./spaced";
import { useTopics } from "./store";

/**
 * The revision card for one subject and topic: a recall prompt, then "Done revising".
 * Full screen, opened from Today or the Revision Planner. Renders nothing unless the
 * topic is due.
 */
export function RevisionCard({ topicId, onClose }: { topicId: string; onClose: () => void }) {
  const [topics, setTopics] = useTopics();
  const t = topics.find((x) => x.id === topicId);
  const haptic = useHaptic();
  const [done, setDone] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const today = new Date();

  useEffect(() => titleRef.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!t || (!done && !isDue(t, today))) return null;
  const k = t.revised.length;
  const filled = done ? k + 1 : k;

  const finish = () => {
    if (done) return;
    haptic("success");
    setDone(true);
    setTimeout(() => {
      const next = markRevised(t, new Date());
      void setTopics((list) => list.map((x) => (x.id === t.id ? next : x)));
      const left = OFFSETS.length - next.revised.length;
      toast.success(
        isComplete(next) ? "All 5 revisions done. Mastered." : `Revised. ${left} to go.`,
        {
          action: {
            label: "Undo",
            onClick: () =>
              void setTopics((list) => list.map((x) => (x.id === t.id ? undoRevised(x) : x))),
          },
        },
      );
      onClose();
    }, settleDelay(900));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="revision-title"
      className="fixed inset-0 z-40 flex flex-col bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pt-3 pb-6">
        <div className="flex min-h-11 items-center justify-between">
          <p className="text-xs tracking-[0.3em] text-foreground/60 uppercase">Revision</p>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="-mr-3 flex size-11 items-center justify-center rounded-full text-foreground/60 active:bg-muted"
          >
            <X size={20} strokeWidth={2} aria-hidden />
          </button>
        </div>

        <article className="mt-4 flex flex-1 flex-col gap-5 rounded-[20px] border border-border p-6">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-primary px-2.5 py-0.5 text-xs font-semibold text-primary-ink">
              {t.subject}
            </span>
            <span className="text-xs text-foreground/60">
              {done ? `Revision ${k + 1} of 5 done` : revisionLabel(t, today)}
            </span>
          </div>
          <h2
            id="revision-title"
            ref={titleRef}
            tabIndex={-1}
            className="text-[28px] leading-[1.15] font-bold outline-none"
          >
            {t.title}
          </h2>

          <div className="flex flex-col gap-3 rounded-[16px] bg-primary/10 p-4 dark:bg-primary/25">
            {done ? (
              <p className="inline-flex items-center gap-2 text-[15px] font-semibold text-primary-ink">
                <RingCheck size={24} /> Revised. It's sticking.
              </p>
            ) : (
              <>
                <p className="text-[15px] leading-[1.5] font-semibold">
                  Without looking, recall it.
                </p>
                <p className="text-sm leading-[1.55] text-foreground/75">
                  Say the key points out loud or jot them down. Then check your notes and fill in
                  what you missed.
                </p>
              </>
            )}
          </div>

          <div
            role="img"
            aria-label={`Revision ${Math.min(filled + 1, 5)} of 5`}
            className="mt-auto flex items-center gap-1.5"
          >
            {OFFSETS.map((o, i) => (
              <span key={o} className="flex flex-1 flex-col items-center gap-1">
                <span
                  className={cn(
                    "h-1.5 w-full rounded-full",
                    i < filled ? "bg-primary" : "bg-foreground/15",
                    done && i === k && "fb-pop",
                  )}
                />
                <span className="text-[11px] text-foreground/60">Day {o}</span>
              </span>
            ))}
          </div>
        </article>

        <div className="mt-5 flex flex-col gap-1">
          <Button className="h-12 text-[15px]" disabled={done} onClick={finish}>
            Done revising
          </Button>
          <Button variant="ghost" className="h-11 text-foreground/70" onClick={onClose}>
            Not now
          </Button>
        </div>
      </div>
    </div>
  );
}
