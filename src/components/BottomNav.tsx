import { Link } from "@tanstack/react-router";
import { CalendarDays, LayoutGrid, Settings } from "lucide-react";
import { FocusMiniBar } from "@/tools/focus-timer/FocusMiniBar";

const tabs = [
  { to: "/tools", label: "Tools", icon: LayoutGrid },
  { to: "/", label: "Today", icon: CalendarDays },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

/** Bottom tabs, with the one-line promise just above them, and the running timer above that. */
export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <FocusMiniBar />
      <p className="mx-auto max-w-md px-4 pb-1.5 text-center text-[11px] leading-4 text-foreground/60">
        By{" "}
        <a
          href="https://24ninjas.in/"
          target="_blank"
          rel="noopener"
          className="font-semibold text-primary-ink underline-offset-2 hover:underline"
        >
          24ninjas
        </a>
        . No login. Your data stays on your device.
      </p>
      <div className="border-t border-border">
        <ul className="mx-auto grid max-w-md grid-cols-3">
          {tabs.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                activeOptions={{ exact: to === "/" }}
                className="group flex min-h-14 flex-col items-center justify-center gap-1 py-1.5 text-xs font-medium text-foreground/70"
                activeProps={{
                  className: "text-primary-ink! font-semibold",
                  "aria-current": "page",
                }}
              >
                <span className="flex h-[30px] w-14 items-center justify-center rounded-full group-aria-[current=page]:bg-primary/10 dark:group-aria-[current=page]:bg-primary/40">
                  <Icon size={20} strokeWidth={2} aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
