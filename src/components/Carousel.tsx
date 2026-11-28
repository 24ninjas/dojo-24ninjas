import { useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const arrowBtn =
  "flex size-11 shrink-0 items-center justify-center rounded-full border border-border text-foreground/70 active:bg-muted disabled:opacity-30";

/**
 * Cards to swipe through on Today (goals, habits). One item fills the width; several sit
 * side by side with the next one peeking in, plus prev/next arrows and dots as a hint.
 * `render` gets the class each card needs to size and snap.
 */
export function Carousel<T>({
  items,
  itemKey,
  label,
  noun,
  render,
}: {
  items: T[];
  itemKey: (item: T) => string;
  /** Names the region for screen readers, e.g. "Active goals". */
  label: string;
  /** One item's name for the arrows and counter, e.g. "goal". */
  noun: string;
  render: (item: T, className: string) => ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  if (items.length === 1) return <>{render(items[0]!, "")}</>;

  const cards = () => Array.from(track.current?.children ?? []) as HTMLElement[];
  const goTo = (i: number) => {
    const card = cards()[i];
    if (!card || !track.current) return;
    track.current.scrollTo({
      left: card.offsetLeft - track.current.offsetLeft,
      behavior: "smooth",
    });
  };
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const offsets = cards().map((c) => Math.abs(c.offsetLeft - el.offsetLeft - el.scrollLeft));
    setIndex(offsets.indexOf(Math.min(...offsets)));
  };
  const at = Math.min(index, items.length - 1);

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <div
        ref={track}
        onScroll={onScroll}
        className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-2.5 overflow-x-auto px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => (
          <div key={itemKey(item)} className="flex w-[88%] shrink-0 snap-start">
            {render(item, "w-full")}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex items-center justify-between">
        <button
          type="button"
          aria-label={`Previous ${noun}`}
          disabled={at === 0}
          onClick={() => goTo(at - 1)}
          className={arrowBtn}
        >
          <ChevronLeft size={18} strokeWidth={2} aria-hidden />
        </button>
        <div className="flex items-center gap-1.5" aria-live="polite">
          <span className="sr-only">
            {noun.charAt(0).toUpperCase() + noun.slice(1)} {at + 1} of {items.length}
          </span>
          {items.map((item, i) => (
            <span
              key={itemKey(item)}
              aria-hidden
              className={cn(
                "h-1.5 rounded-full transition-[width]",
                i === at ? "w-4 bg-primary" : "w-1.5 bg-foreground/20",
              )}
            />
          ))}
        </div>
        <button
          type="button"
          aria-label={`Next ${noun}`}
          disabled={at === items.length - 1}
          onClick={() => goTo(at + 1)}
          className={arrowBtn}
        >
          <ChevronRight size={18} strokeWidth={2} aria-hidden />
        </button>
      </div>
    </div>
  );
}
