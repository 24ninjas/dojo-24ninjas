import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Github } from "lucide-react";
import { AppSettings, FocusSettings } from "@/components/settings/AppSettings";
import { DataSettings } from "@/components/settings/DataSettings";

/** Dojo is open source (public domain, see LICENSE). */
const REPO_URL = "https://github.com/24ninjas/dojo-24ninjas";

export const Route = createFileRoute("/settings")({
  staticData: { sitemap: "exclude-subtree" },
  head: () => ({
    meta: [
      { title: "Settings · Dojo" },
      {
        name: "description",
        content: "Dark mode, install, focus timer, backup and restore for Dojo.",
      },
      { property: "og:title", content: "Settings · Dojo" },
      {
        property: "og:description",
        content: "Dark mode, install, focus timer, backup and restore for Dojo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, follow" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <div className="mx-auto max-w-md pb-32">
      <header className="px-6 pt-3">
        <p className="text-xs leading-4 tracking-[0.3em] text-foreground/60 uppercase">Settings</p>
        <h1 className="mt-2 text-[30px] leading-[1.05] font-bold">
          Your dojo, <span className="text-primary-ink">your</span> way.
        </h1>
      </header>
      <main className="flex flex-col gap-3 px-6 pt-3.5">
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener"
          className="flex min-h-[60px] items-center gap-3 rounded-[18px] border border-border py-2.5 pr-3 pl-3.5 active:bg-muted"
        >
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary-ink dark:bg-primary/30"
          >
            <Github size={19} strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1 text-sm leading-[1.35]">
            <span className="block font-semibold">Open source on GitHub</span>
            <span className="block text-xs text-foreground/60">See the code, use it freely</span>
          </span>
          <ExternalLink
            size={16}
            strokeWidth={2}
            aria-hidden
            className="shrink-0 text-foreground/50"
          />
        </a>
        <AppSettings />
        <FocusSettings />
        <DataSettings />
      </main>
    </div>
  );
}
