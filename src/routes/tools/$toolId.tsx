import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getTool } from "@/tools";
import { ToolHeader } from "@/components/ToolHeader";

export const Route = createFileRoute("/tools/$toolId")({
  // Optional view inside a tool, e.g. /tools/task-list?view=top opens the Top 3 list.
  validateSearch: (s: Record<string, unknown>): { view?: string } =>
    typeof s["view"] === "string" ? { view: s["view"] } : {},
  loader: ({ params }) => {
    const tool = getTool(params.toolId);
    if (!tool) throw notFound();
    return { name: tool.name };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? "Tool"} · Dojo` },
      { name: "description", content: `${loaderData?.name ?? "Tool"} in Dojo.` },
      { property: "og:title", content: `${loaderData?.name ?? "Tool"} · Dojo` },
      { property: "og:description", content: "A Dojo training tool." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ToolPage,
  errorComponent: () => <p className="p-8">Something went wrong.</p>,
  notFoundComponent: () => (
    <main className="mx-auto max-w-md px-5 pt-8">
      <p>Tool not found.</p>
      <Link to="/tools" className="text-primary underline">
        See all tools
      </Link>
    </main>
  ),
});

function ToolPage() {
  const { toolId } = Route.useParams();
  const tool = getTool(toolId)!; // the loader already threw notFound for unknown ids
  return (
    <div className="mx-auto max-w-md pb-32">
      <ToolHeader tool={tool} />
      <main className="px-6 pt-3.5">
        {tool.Page ? <tool.Page /> : <p className="text-muted-foreground">Coming soon.</p>}
      </main>
    </div>
  );
}
