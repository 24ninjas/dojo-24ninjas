import { createFileRoute, Link } from "@tanstack/react-router";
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
  return (
    <Link
      to="/tools/$toolId"
      params={{ toolId: tool.id }}
      className={`flex flex-col gap-3 rounded-[20px] border border-border bg-card p-4 active:bg-muted ${wide ? "col-span-2 p-5" : ""}`}
    >
      <span
        className={`flex size-10 items-center justify-center rounded-full ${wide ? "bg-primary text-primary-foreground" : "bg-muted text-secondary"}`}
      >
        <Icon size={20} strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <h2 className={`font-heading font-semibold ${wide ? "text-xl" : "text-base"}`}>
          {tool.name}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{status}</p>
      </div>
    </Link>
  );
}

function Index() {
  const [first, ...rest] = tools;
  return (
    <main className="mx-auto max-w-md px-5 pt-8 pb-28">
      <p className="font-heading text-sm font-semibold tracking-wide text-secondary">DOJO</p>
      <h1 className="mt-1 font-heading text-3xl font-bold leading-tight">
        Train daily. Unlock ninja mode.
      </h1>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {first && <ToolCard tool={first} wide />}
        {rest.map((t) => (
          <ToolCard key={t.id} tool={t} />
        ))}
      </div>
      <footer className="mt-10 text-center text-xs text-muted-foreground">
        Dojo by 24ninjas · No login. No tracking. Your data stays on this phone.
      </footer>
    </main>
  );
}
