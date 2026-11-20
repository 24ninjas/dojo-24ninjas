import { useEffect, useId, useRef, type RefObject } from "react";
import { Lightbulb, X } from "lucide-react";
import type { ToolTip } from "@/tools/types";
import { cn } from "@/lib/utils";

type ButtonProps = {
  open: boolean;
  onToggle: () => void;
  controls: string;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  className?: string;
};

/** The brown 44px bulb button that opens a tool's tip card. */
export function BulbButton({ open, onToggle, controls, buttonRef, className }: ButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onToggle}
      aria-label="About this technique"
      aria-expanded={open}
      aria-controls={controls}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full border border-secondary text-secondary-ink transition-colors",
        "active:bg-secondary/10 dark:bg-secondary dark:text-secondary-foreground dark:active:bg-secondary/90",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Lightbulb size={18} strokeWidth={2} aria-hidden />
    </button>
  );
}

type CardProps = {
  id: string;
  tip: ToolTip;
  /** Why it closed: close button and Escape should return focus to the bulb; a tap outside should not. */
  onClose: (reason: "button" | "escape" | "outside") => void;
  /** Move focus into the card when it opens (true when the student opened it). */
  autoFocus?: boolean;
  /** Clicks on this element do not count as "outside" (the bulb button itself). */
  ignoreRef?: RefObject<HTMLElement | null>;
  className?: string;
};

/** The tip card: technique name, origin line and a three-line explanation (FR-03). */
export function TipCard({ id, tip, onClose, autoFocus, ignoreRef, className }: CardProps) {
  const titleId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (autoFocus) closeRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose("escape");
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (cardRef.current?.contains(t) || ignoreRef?.current?.contains(t)) return;
      onClose("outside");
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [onClose, ignoreRef]);

  return (
    <div
      ref={cardRef}
      id={id}
      role="dialog"
      aria-labelledby={titleId}
      className={cn(
        "flex flex-col gap-1 rounded-[20px] border border-secondary bg-background pt-3 pr-2 pb-4 pl-4",
        "animate-in fade-in-0 slide-in-from-top-1 duration-150",
        className,
      )}
    >
      <div className="flex items-center gap-2.5 text-secondary-ink">
        <Lightbulb size={18} strokeWidth={2} aria-hidden className="shrink-0" />
        <h2 id={titleId} className="flex-1 text-lg leading-6 font-semibold text-foreground">
          {tip.title}
        </h2>
        <button
          ref={closeRef}
          type="button"
          onClick={() => onClose("button")}
          aria-label="Close tip"
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X size={18} strokeWidth={2} aria-hidden />
        </button>
      </div>
      <p className="text-xs leading-4 tracking-[0.1em] text-secondary-ink uppercase">
        {tip.origin}
      </p>
      <p className="mt-1 pr-2 text-sm leading-[1.55] text-foreground/75">{tip.body}</p>
    </div>
  );
}
