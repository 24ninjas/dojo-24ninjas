import { createFileRoute } from "@tanstack/react-router";
import { TodayView } from "@/components/TodayView";

export const Route = createFileRoute("/today")({
  head: () => ({
    meta: [
      { title: "Today · Dojo" },
      {
        name: "description",
        content: "Your plan for today: top 3 tasks, habit, revisions and focus.",
      },
      { property: "og:title", content: "Today · Dojo" },
      { property: "og:description", content: "Your plan for today in Dojo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TodayView,
});
