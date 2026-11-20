import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/Page";

export const Route = createFileRoute("/today")({
  head: () => ({
    meta: [
      { title: "Today · Dojo" },
      { name: "description", content: "Today in Dojo." },
      { property: "og:title", content: "Today · Dojo" },
      { property: "og:description", content: "Today in Dojo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Page title="Today" />,
});
