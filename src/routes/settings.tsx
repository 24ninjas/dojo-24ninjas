import { createFileRoute } from "@tanstack/react-router";
import { DataSettings } from "@/components/settings/DataSettings";
import { SettingsGroup, SwitchRow } from "@/components/settings/SettingsGroup";
import { useTheme } from "@/lib/theme";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings · Dojo" },
      { name: "description", content: "Dark mode, backup and restore for Dojo." },
      { property: "og:title", content: "Settings · Dojo" },
      { property: "og:description", content: "Dark mode, backup and restore for Dojo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { dark, setDark } = useTheme();
  return (
    <div className="mx-auto max-w-md pb-28">
      <header className="px-6 pt-4">
        <p className="text-xs leading-4 tracking-[0.3em] text-foreground/60 uppercase">Settings</p>
        <h1 className="mt-1.5 text-[30px] leading-[1.05] font-bold">
          Your dojo, <span className="text-primary-ink">your</span> way.
        </h1>
      </header>
      <main className="flex flex-col gap-3 px-6 pt-3.5">
        <SettingsGroup title="App">
          <SwitchRow id="dark" label="Dark mode" checked={dark} onChange={setDark} />
        </SettingsGroup>
        {/* Install, Focus Timer settings and the backup reminder arrive in milestone 7. */}
        <DataSettings />
        <p className="px-1 text-xs leading-normal text-foreground/60">
          Dojo by 24ninjas · v0.1 · No login. No tracking. Your data never leaves this phone.
        </p>
      </main>
    </div>
  );
}
