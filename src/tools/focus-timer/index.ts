import { Timer } from "lucide-react";
import type { Tool } from "../types";

export const tool: Tool = {
  id: "focus-timer",
  name: "Focus Timer",
  icon: Timer,
  status: "Ready for a focus session",
  tip: {
    title: "Pomodoro Technique",
    origin: "Francesco Cirillo · 1980s",
    body: "Focus for 25 minutes, then rest for 5. After 4 rounds, take a longer break. Short sprints keep your mind fresh and make big tasks feel smaller.",
  },
};
