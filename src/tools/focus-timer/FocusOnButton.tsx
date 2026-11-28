import { Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFocusOn } from "./useFocusOn";

/** Round timer button on a top 3 task: start a focus session on it straight away. */
export function FocusOnButton({ text, className }: { text: string; className?: string }) {
  const focusOn = useFocusOn();
  return (
    <button
      type="button"
      aria-label={`Focus on ${text}`}
      onClick={() => focusOn(text)}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full text-primary-ink active:bg-muted",
        className,
      )}
    >
      <Timer size={19} strokeWidth={2} aria-hidden />
    </button>
  );
}
