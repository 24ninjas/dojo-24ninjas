import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { tools } from "@/tools";
import type { Tool } from "@/tools/types";

export const Route = createFileRoute("/tools/")({
  head: () => ({
    meta: [
      { title: "Tools · Dojo" },
      {
        name: "description",
        content: "Focus, goals, tasks, habits and revision tools in Dojo. No login, no tracking.",
      },
      { property: "og:title", content: "Tools · Dojo" },
      { property: "og:description", content: "Explore powerful ninja tools." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ToolsPage,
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

function ToolsPage() {
  const [first, ...rest] = tools;
  return (
    <div className="mx-auto max-w-md pb-32">
      <main className="flex flex-col gap-4 px-6 pt-3">
        <div>
          <p className="text-xs leading-4 tracking-[0.3em] text-foreground/60 uppercase">Tools</p>
          <h1 className="mt-2 text-[30px] leading-[1.05] font-bold">
            Explore powerful <span className="text-primary-ink">ninja</span> tools.
          </h1>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {first && <ToolCard tool={first} wide />}
          {rest.map((t) => (
            <ToolCard key={t.id} tool={t} />
          ))}
        </div>
      </main>
    </div>
  );
}
