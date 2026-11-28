import { useNavigate } from "@tanstack/react-router";
import { useStored } from "@/lib/storage";
import { unlockAudio } from "./alerts";
import { focusNow, initialState, type TimerState } from "./engine";
import { DEFAULT_PREFS, NS, useFocusLabel, type FocusPrefs } from "./store";

/**
 * Returns focusOn(text): label the session with a task, start focus and open the
 * Focus Timer. Used by the focus buttons on the top 3 lists (Today and Task List).
 */
export function useFocusOn() {
  const [, setTimer] = useStored<TimerState>(NS, "timer", initialState());
  const [prefs] = useStored<FocusPrefs>(NS, "prefs", DEFAULT_PREFS);
  const [, setLabel] = useFocusLabel();
  const navigate = useNavigate();
  return (text: string) => {
    unlockAudio(); // this tap is the gesture that lets the end-of-session chime play
    void setLabel(text.slice(0, 60));
    void setTimer((s) => focusNow(s, prefs, Date.now()));
    void navigate({ to: "/tools/$toolId", params: { toolId: "focus-timer" } });
  };
}
