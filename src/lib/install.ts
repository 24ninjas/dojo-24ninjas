/*
 * "Add to home screen" (FR-13, PRD data protection layer 2).
 * Chrome on Android fires `beforeinstallprompt` once the app is installable (it needs
 * the PWA manifest and service worker). We keep that event so an Install button can
 * show the browser's prompt later. iPhone Safari has no prompt, so we explain the
 * Share > Add to Home Screen steps instead.
 */
import { useEffect, useSyncExternalStore } from "react";
import { requestPersist } from "./storage/persist";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type InstallState = "installed" | "available" | "ios" | "unavailable";

let deferred: BeforeInstallPromptEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    installedNow ||
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  if (typeof navigator === "undefined") return false;
  // iPadOS reports itself as a Mac, so also check for touch.
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

let listening = false;
/** Start listening as early as possible: the event can fire before any screen mounts. */
export function listenForInstall() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own button instead of Chrome's mini-infobar
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    installedNow = true;
    deferred = null;
    // Installing is one of the moments the PRD says to ask for protected storage.
    void requestPersist({ again: true });
    emit();
  });
}

export function installState(): InstallState {
  if (isStandalone()) return "installed";
  if (deferred) return "available";
  if (isIos()) return "ios";
  return "unavailable";
}

/** Show the browser's install prompt. Resolves true if the student accepted. */
export async function promptInstall() {
  if (!deferred) return false;
  const e = deferred;
  deferred = null;
  await e.prompt();
  const { outcome } = await e.userChoice;
  emit();
  return outcome === "accepted";
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

export function useInstall() {
  useEffect(listenForInstall, []);
  const state = useSyncExternalStore(subscribe, installState, () => "unavailable" as InstallState);
  return { state, prompt: promptInstall };
}

export const IOS_STEPS = "In Safari, tap Share, then Add to Home Screen.";
export const MENU_STEPS = "Open your browser menu and tap Add to Home screen or Install app.";

// Listen from the moment the app's code loads on the client.
if (typeof window !== "undefined") listenForInstall();
