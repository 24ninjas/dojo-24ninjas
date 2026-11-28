import { useCallback, useEffect, useRef } from "react";
import { playAlert } from "./alerts";
import { PHASE_LABEL, addSession, formatClock, remaining, tick } from "./engine";
import { announceFinish, useNow, usePrefs, useTimer } from "./live";
import { useFocusLabel, useSessions } from "./store";
import { useWakeLock } from "./useWakeLock";

// An end we notice more than this long after it happened (phone asleep, page reopened)
// is caught up silently rather than chiming late.
const LATE_ALERT_MS = 10_000;

/**
 * Runs the Focus Timer on every screen (mounted once, at the app root): moves to the next
 * phase when time is up, logs finished sessions, chimes, keeps the screen on and shows
 * the countdown in the tab title. Renders nothing.
 */
export function FocusRunner() {
  const [timer, setTimer, timerReady] = useTimer();
  const [prefs, , prefsReady] = usePrefs();
  const [, setSessions] = useSessions();
  const [label] = useFocusLabel();
  const ready = timerReady && prefsReady;
  const running = timer.status === "running";
  useWakeLock(running && prefs.keepAwake);

  // The end time already handled, so a re-check before the saved state comes back
  // doesn't log, chime or announce the same phase twice.
  const handled = useRef<number | null>(null);

  const advance = useCallback(() => {
    const t = Date.now();
    const { state, events } = tick(timer, prefs, t);
    // Save only when a phase actually ended: writing every check would fight other tabs.
    if (events.length === 0 || handled.current === events[0]!.at) return;
    handled.current = events[0]!.at;
    void setTimer(state);
    for (const e of events) {
      if (e.type === "focusDone") void setSessions((list) => addSession(list, e, label));
    }
    const last = events[events.length - 1]!;
    if (t - last.at < LATE_ALERT_MS) {
      announceFinish(last.type);
      if (prefs.alerts) playAlert(last.type);
    }
  }, [timer, setTimer, setSessions, prefs, label]);

  // Check every 250 ms while running, and once after load to catch up on time that
  // passed while Dojo was closed.
  useEffect(() => {
    if (!ready) return;
    advance();
    if (!running) return;
    const id = setInterval(advance, 250);
    return () => clearInterval(id);
  }, [ready, running, advance]);

  // The countdown in the tab title while running.
  const now = useNow(running, 1000);
  const clock = formatClock(remaining(timer, now));
  useEffect(() => {
    if (!running) return;
    const before = document.title;
    document.title = `${clock} · ${PHASE_LABEL[timer.phase]}`;
    return () => {
      document.title = before;
    };
  }, [running, clock, timer.phase]);

  return null;
}
