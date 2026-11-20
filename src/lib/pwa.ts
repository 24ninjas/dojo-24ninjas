/*
 * Registers the service worker (public/sw.js) that makes Dojo work offline, then
 * tells it every route so it can cache all screens after the first visit.
 *
 * Only in production builds and only in a top-level window: never in `vite dev`
 * (it would cache dev files) or inside the Lovable editor's preview frame.
 */
import { tools } from "@/tools";

export const appRoutes = () => ["/", "/today", "/settings", ...tools.map((t) => `/tools/${t.id}`)];

export async function registerServiceWorker() {
  if (!import.meta.env.PROD || typeof navigator === "undefined" || !("serviceWorker" in navigator))
    return;
  if (window.self !== window.top) return;
  try {
    await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    const reg = await navigator.serviceWorker.ready;
    reg.active?.postMessage({ type: "warm", routes: appRoutes() });
  } catch {
    // No offline support in this browser (or blocked): Dojo still works online.
  }
}
