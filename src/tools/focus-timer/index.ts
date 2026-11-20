import { Timer } from "lucide-react";
import type { Tool } from "../types";
import { FocusTimer } from "./FocusTimer";
import { useSessions } from "./store";
import { statusLine, todayStats } from "./engine";

export const tool: Tool = {
  id: "focus-timer",
  name: "Focus Timer",
  icon: Timer,
  status: "Ready for a focus session",
  Page: FocusTimer,
  useStatus: () => {
    const [sessions] = useSessions();
    return statusLine(todayStats(sessions));
  },
  tip: {
    title: "Pomodoro Technique",
    origin: "Francesco Cirillo · 1980s",
    body: "Focus for 25 minutes, then rest for 5. After 4 rounds, take a longer break. Short sprints keep your mind fresh and make big tasks feel smaller.",
  },
};
