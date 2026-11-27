import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { META_NS, useStored } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { useWelcomeSeen } from "@/lib/welcome";
import { tools } from "@/tools";
import { Logo } from "./Logo";

/*
 * Welcome tour for new students: what Dojo is, one card per tool (from the registry,
 * so new tools join by themselves), then on to Today.
 *
 * See `useWelcomeSeen`: a student who already used a tool before
 * the tour existed (meta/firstUseAt set) counts as having seen it. Settings sets it to
 * false to show the tour again.
 */

type Card = { key: string; icon: ReactNode; kicker: string; title: string; body: ReactNode };

const iconWrap =
  "flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary-ink dark:bg-primary/30";

const cards: Card[] = [
  {
    key: "intro",
    icon: <Logo size={64} />,
    kicker: "Welcome to",
    title: "dojo",
    body: (
      <>
        <p>
          A dojo is a place to train. This one holds simple learning and productivity tools, each
          built on a proven technique.
        </p>
        <p className="mt-3">Practise a little every day and master the skills that matter.</p>
      </>
    ),
  },
  ...tools.map((t): Card => ({
    key: t.id,
    icon: (
      <span className={iconWrap}>
        <t.icon size={30} strokeWidth={2} aria-hidden />
      </span>
    ),
    kicker: `${t.tip.title} · ${t.tip.origin}`,
    title: t.name,
    body: <p>{t.tip.body}</p>,
  })),
  {
    key: "today",
    icon: (
      <span className={iconWrap}>
        <CalendarDays size={30} strokeWidth={2} aria-hidden />
      </span>
    ),
    kicker: "Every day",
    title: "Start with Today",
    body: (
      <>
        <p>
          Today brings your goal, top 3 tasks, habit and revisions into one view. Tap any empty card
          to set it up.
        </p>
        <p className="mt-3">No login. Everything stays on your device.</p>
      </>
    ),
  },
];

export function Welcome() {
  const [seen, setSeen, ready] = useWelcomeSeen();
  const [firstUse, , firstUseReady] = useStored<string | null>(META_NS, "firstUseAt", null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Only on Today: a deep link into a tool goes straight to that tool.
  const show =
    ready && firstUseReady && pathname === "/" && (seen === false || (seen === null && !firstUse));

  useEffect(() => {
    if (show) titleRef.current?.focus();
  }, [show, i]);

  if (!show) return null;

  const card = cards[i]!;
  const last = i === cards.length - 1;
  const finish = () => {
    void setSeen(true);
    setI(0);
    void navigate({ to: "/" });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      className="fixed inset-0 z-40 flex flex-col bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pt-3 pb-6">
        <div className="flex min-h-11 items-center justify-between">
          <p className="text-xs tracking-[0.3em] text-foreground/60 uppercase tabular-nums">
            {i + 1} / {cards.length}
          </p>
          {!last && (
            <button
              type="button"
              onClick={finish}
              className="-mr-3 min-h-11 px-3 text-[13px] font-semibold text-foreground/70"
            >
              Skip
            </button>
          )}
        </div>

        <article
          key={card.key}
          className="mt-4 flex flex-1 flex-col items-start justify-center gap-5 rounded-[20px] border border-border p-6"
        >
          {card.icon}
          <div>
            <p className="text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase">
              {card.kicker}
            </p>
            <h2
              id="welcome-title"
              ref={titleRef}
              tabIndex={-1}
              className="mt-2 text-[30px] leading-[1.1] font-bold outline-none"
            >
              {card.title}
            </h2>
          </div>
          <div className="text-[15px] leading-[1.55] text-foreground/80">{card.body}</div>
        </article>

        <div aria-hidden className="mt-5 flex justify-center gap-1.5">
          {cards.map((c, n) => (
            <span
              key={c.key}
              className={cn(
                "h-1.5 rounded-full transition-[width]",
                n === i ? "w-5 bg-primary" : "w-1.5 bg-foreground/20",
              )}
            />
          ))}
        </div>

        <div className="mt-5 flex gap-2.5">
          {i > 0 && (
            <Button
              variant="outline"
              className="h-12 px-5"
              aria-label="Previous"
              onClick={() => setI(i - 1)}
            >
              <ArrowLeft size={18} strokeWidth={2} aria-hidden />
            </Button>
          )}
          <Button className="h-12 flex-1" onClick={last ? finish : () => setI(i + 1)}>
            {last ? "Go to Today" : "Next"}
            <ArrowRight size={18} strokeWidth={2} aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  );
}
