import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { getTool } from "@/tools";

export const Route = createFileRoute("/tools/$toolId")({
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
      <Link to="/" className="text-primary underline">Back home</Link>
    </main>
  ),
});

function ToolPage() {
  const { name } = Route.useLoaderData();
  return (
    <main className="mx-auto max-w-md px-5 pt-6 pb-28">
      <Link to="/" aria-label="Back" className="-ml-2 inline-flex size-10 items-center justify-center rounded-full">
        <ArrowLeft size={24} strokeWidth={2} />
      </Link>
      <h1 className="mt-2 font-heading text-3xl font-bold">{name}</h1>
      <p className="mt-3 text-muted-foreground">Coming soon.</p>
    </main>
  );
}
