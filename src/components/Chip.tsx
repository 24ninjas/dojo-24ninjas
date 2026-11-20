import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean };

/** A 44px pill choice. Selected chips fill with moss, as in the mockups. */
export function Chip({ selected, className, children, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "inline-flex h-11 items-center justify-center rounded-full px-4 text-sm transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected
          ? "bg-primary font-semibold text-primary-foreground"
          : "border border-input text-foreground/80 active:bg-muted",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
