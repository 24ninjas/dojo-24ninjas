import { createFileRoute } from "@tanstack/react-router";
import { TodayView } from "@/components/TodayView";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Dojo · Train daily. Unlock ninja mode." },
      {
        name: "description",
        content:
          "Dojo by 24ninjas: your plan for today across focus, goals, tasks, habits and revision. No login, no tracking.",
      },
      { property: "og:title", content: "Dojo by 24ninjas" },
      { property: "og:description", content: "Train daily. Unlock ninja mode." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TodayView,
});
