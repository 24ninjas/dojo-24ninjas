import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useCanGoBack, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { Tool } from "@/tools/types";
import { useStored } from "@/lib/storage";
import { BulbButton, TipCard } from "./BulbTip";

/**
 * Header for every tool page: back (to where the student came from, else Tools), the tool name and its bulb tip.
 * The tip opens by itself the first time a student opens the tool (UC-02),
 * then only when they tap the bulb.
 */
export function ToolHeader({ tool }: { tool: Tool }) {
  const tipId = useId();
  const bulbRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [openedByTap, setOpenedByTap] = useState(false);
  const [seen, setSeen, ready] = useStored("app", `tipSeen:${tool.id}`, false);
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const back = () => {
    if (canGoBack) router.history.back();
    else void router.navigate({ to: "/tools" });
  };

  useEffect(() => {
    if (ready && !seen) {
      setOpen(true);
      void setSeen(true);
    }
  }, [ready, seen, setSeen]);

  const toggle = () => {
    setOpenedByTap(!open);
    setOpen((o) => !o);
  };

  const close = useCallback((reason: "button" | "escape" | "outside") => {
    setOpen(false);
    if (reason !== "outside") bulbRef.current?.focus();
  }, []);

  return (
    <header className="relative">
      <div className="flex items-center gap-1.5 pt-1 pr-4 pl-2.5">
        <button
          type="button"
          onClick={back}
          aria-label="Back"
          className="flex size-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft size={20} strokeWidth={2} aria-hidden />
        </button>
        <h1 className="flex-1 truncate text-[22px] leading-7 font-bold">{tool.name}</h1>
        <BulbButton open={open} onToggle={toggle} controls={tipId} buttonRef={bulbRef} />
      </div>
      {open && (
        <TipCard
          id={tipId}
          tip={tool.tip}
          onClose={close}
          autoFocus={openedByTap}
          ignoreRef={bulbRef}
          className="absolute inset-x-4 top-full z-20 mt-2"
        />
      )}
    </header>
  );
}
