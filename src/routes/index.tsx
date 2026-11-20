import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Moon, Sun } from "lucide-react";
import { BackupNudge, InstallNudge } from "@/components/Nudges";
import { TodayDate } from "@/components/TodayDate";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { tools } from "@/tools";
import type { Tool } from "@/tools/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dojo · Train daily. Unlock ninja mode." },
      {
        name: "description",
        content:
          "Dojo by 24ninjas: focus, goals, tasks, habits and revision. No login, no tracking.",
      },
      { property: "og:title", content: "Dojo by 24ninjas" },
      { property: "og:description", content: "Train daily. Unlock ninja mode." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const noLiveStatus = () => undefined;

function ToolCard({ tool, wide }: { tool: Tool; wide?: boolean }) {
  const Icon = tool.icon;
  // Each tool's hook is fixed for the life of the card, so this obeys the rules of hooks.
  const useStatus = tool.useStatus ?? noLiveStatus;
  const status = useStatus() ?? tool.status;
  const icon = (
    <span
      aria-hidden
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary-ink dark:bg-primary/30"
    >
      <Icon size={20} strokeWidth={2} />
    </span>
  );
  const text = (
    <div className="min-w-0 flex-1">
      <h2 className="text-lg leading-[23px] font-semibold tracking-[-0.02em]">{tool.name}</h2>
      <p className="mt-0.5 text-[13px] leading-[18px] text-foreground/70">{status}</p>
    </div>
  );
  return (
    <Link
      to="/tools/$toolId"
      params={{ toolId: tool.id }}
      className={cn(
        "rounded-[20px] border border-border bg-card p-3.5 active:bg-muted",
        wide
          ? "col-span-2 flex items-center gap-3.5"
          : "flex min-h-[140px] flex-col justify-between gap-3",
      )}
    >
      {icon}
      {text}
      {wide && (
        <ChevronRight
          size={18}
          strokeWidth={2}
          aria-hidden
          className="shrink-0 text-foreground/50"
        />
      )}
    </Link>
  );
}

function Logo() {
  return (
    <svg aria-hidden width="30" height="30" viewBox="0 0 30 30">
      <circle cx="15" cy="15" r="13" fill="none" className="stroke-primary" strokeWidth="2.5" />
      <circle cx="15" cy="15" r="8.5" fill="none" className="stroke-secondary" strokeWidth="2.5" />
      <circle cx="15" cy="15" r="3.5" className="fill-secondary" />
    </svg>
  );
}

function Index() {
  const [first, ...rest] = tools;
  const { dark, setDark } = useTheme();
  return (
    <div className="mx-auto max-w-md pb-28">
      <header className="flex items-center justify-between pt-3 pr-4 pl-6">
        <div className="flex items-center gap-2.5">
          <Logo />
          <div>
            <p className="font-heading text-[21px] leading-none font-bold tracking-[-0.02em]">
              dojo
            </p>
            <p className="mt-[3px] text-[11px] leading-[14px] tracking-[0.1em] text-foreground/60 uppercase">
              by 24ninjas
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          onClick={() => setDark(!dark)}
          className="flex size-11 items-center justify-center rounded-full border border-border text-foreground/70 active:bg-muted"
        >
          {dark ? (
            <Sun size={17} strokeWidth={2} aria-hidden />
          ) : (
            <Moon size={17} strokeWidth={2} aria-hidden />
          )}
        </button>
      </header>
      <main className="flex flex-col gap-4 px-6 pt-[18px]">
        <div>
          <TodayDate className="text-xs leading-4 tracking-[0.3em] text-foreground/60 uppercase" />
          <h1 className="mt-2 text-[30px] leading-[1.05] font-bold">
            Train daily. Unlock <span className="text-primary-ink">ninja</span> mode.
          </h1>
        </div>
        <BackupNudge />
        <InstallNudge />
        <div className="grid grid-cols-2 gap-2.5">
          {first && <ToolCard tool={first} wide />}
          {rest.map((t) => (
            <ToolCard key={t.id} tool={t} />
          ))}
        </div>
        <p className="mt-1 text-center text-xs leading-[1.6] text-foreground/60">
          Dojo by 24ninjas
          <br />
          No login. No tracking. Your data stays on this phone.
        </p>
      </main>
    </div>
  );
}
