import { useEffect, useState } from "react";

/**
 * Keep the screen on while `active` (FR-04). The browser drops the lock whenever the
 * page is hidden, so it is requested again when the student comes back.
 * Returns whether a lock is currently held.
 */
export function useWakeLock(active: boolean) {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      if (document.visibilityState !== "visible" || (sentinel && !sentinel.released)) return;
      try {
        const s = await navigator.wakeLock.request("screen");
        if (cancelled) {
          void s.release();
          return;
        }
        sentinel = s;
        setHeld(true);
        s.addEventListener("release", () => setHeld(false));
      } catch {
        // Refused (battery saver, or the page isn't visible): the timer still works.
        setHeld(false);
      }
    };

    void acquire();
    const onVisible = () => void acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void sentinel?.release();
      setHeld(false);
    };
  }, [active]);

  return held;
}
