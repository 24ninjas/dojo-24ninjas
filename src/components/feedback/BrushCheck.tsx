import type { ChangeEvent } from "react";
import { cn } from "@/lib/utils";

/**
 * A checkbox whose tick draws itself like a brush stroke. It is a real checkbox
 * underneath (keyboard, screen readers, label clicks). Pair the text with `fb-strike`
 * and data-done for the matching strike-through.
 */
export function BrushCheck({
  checked,
  onChange,
  size = 20,
  className,
  ...aria
}: {
  checked: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  size?: number;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <span
      className={cn("relative inline-flex shrink-0", className)}
      style={{ width: size, height: size }}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        {...aria}
        className="peer absolute inset-0 m-0 cursor-pointer opacity-0"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[6px] border-[1.5px] border-input transition-colors duration-200 peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
      />
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        fill="none"
        className="pointer-events-none absolute inset-0 size-full stroke-primary-foreground [stroke-dasharray:1] [stroke-dashoffset:1] peer-checked:[stroke-dashoffset:0] peer-checked:transition-[stroke-dashoffset] peer-checked:duration-300 peer-checked:ease-out"
      >
        <path
          d="M5 10.6c1.1.9 2.1 2 3 3.2 1.9-3.1 4.1-5.6 7-7.6"
          pathLength={1}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
