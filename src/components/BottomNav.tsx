import { Link } from "@tanstack/react-router";
import { CalendarDays, House, Settings } from "lucide-react";

const tabs = [
  { to: "/", label: "Home", icon: House },
  { to: "/today", label: "Today", icon: CalendarDays },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3">
        {tabs.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact: to === "/" }}
              className="group flex min-h-14 flex-col items-center justify-center gap-1 py-1.5 text-xs font-medium text-foreground/70"
              activeProps={{ className: "text-primary-ink! font-semibold", "aria-current": "page" }}
            >
              <span className="flex h-[30px] w-14 items-center justify-center rounded-full group-aria-[current=page]:bg-primary/10 dark:group-aria-[current=page]:bg-primary/40">
                <Icon size={20} strokeWidth={2} aria-hidden />
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
