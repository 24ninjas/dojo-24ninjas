import { Link } from "@tanstack/react-router";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { Logo } from "./Logo";

/** The same brand bar on every page: logo and "dojo" (to Today), and the theme switch. */
export function AppHeader() {
  const { dark, setDark } = useTheme();
  return (
    <header className="mx-auto flex max-w-md items-center justify-between pt-3 pr-4 pl-6">
      <Link to="/" aria-label="Dojo, go to Today" className="flex min-h-11 items-center gap-2.5">
        <Logo />
        <span className="font-heading text-[21px] leading-none font-bold tracking-[-0.02em]">
          dojo
        </span>
      </Link>
      <button
        type="button"
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
        onClick={() => setDark(!dark)}
        className="flex size-11 items-center justify-center rounded-full border border-border text-foreground/70 active:bg-muted"
      >
        {dark ? (
          <Sun size={17} strokeWidth={2} aria-hidden />
        ) : (
          <Moon size={17} strokeWidth={2} aria-hidden />
        )}
      </button>
    </header>
  );
}
