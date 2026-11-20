import { useEffect, useSyncExternalStore } from "react";

/*
 * Light / dark mode (FR-14). A device preference, not student data, so it lives in
 * localStorage (readable synchronously before first paint) and is not in backups.
 * No saved choice means "follow the phone's setting".
 */

const KEY = "dojo:theme";
export type ThemeChoice = "light" | "dark" | "system";

const listeners = new Set<() => void>();

/** Inline script for <head>: sets the class before paint so there is no flash. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${KEY}");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

function readChoice(): ThemeChoice {
  try {
    const t = localStorage.getItem(KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

function systemDark() {
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches;
}

export function resolveDark(choice: ThemeChoice) {
  return choice === "dark" || (choice === "system" && systemDark());
}

function apply() {
  const dark = resolveDark(readChoice());
  document.documentElement.classList.toggle("dark", dark);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", dark ? "#0a0a0a" : "#fcfcfc");
}

export function setTheme(choice: ThemeChoice) {
  try {
    if (choice === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    // Private mode or storage blocked: still switch for this visit.
  }
  apply();
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const mq = typeof matchMedia !== "undefined" ? matchMedia("(prefers-color-scheme: dark)") : null;
  const onSystem = () => {
    apply();
    l();
  };
  mq?.addEventListener?.("change", onSystem);
  const onStorage = (e: StorageEvent) => e.key === KEY && onSystem();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    mq?.removeEventListener?.("change", onSystem);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Keep the page in step with the phone's light/dark setting (when the student hasn't
 * picked one) and with changes made in another tab. Mount once, at the app root.
 */
export function useThemeSync() {
  useEffect(() => subscribe(() => {}), []);
}

/** Current dark-mode state and a setter. Renders as light on the server. */
export function useTheme() {
  const dark = useSyncExternalStore(
    subscribe,
    () => resolveDark(readChoice()),
    () => false,
  );
  return { dark, setDark: (on: boolean) => setTheme(on ? "dark" : "light") };
}
