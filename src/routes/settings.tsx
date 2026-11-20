import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/Page";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings · Dojo" },
      { name: "description", content: "Settings in Dojo." },
      { property: "og:title", content: "Settings · Dojo" },
      { property: "og:description", content: "Settings in Dojo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Page title="Settings" />,
});
