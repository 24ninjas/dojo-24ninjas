import { Target } from "lucide-react";
import type { Tool } from "../types";
import { GoalBuilder } from "./GoalBuilder";

export const tool: Tool = {
  id: "goal-builder",
  name: "Goal Builder",
  icon: Target,
  Page: GoalBuilder,
  tip: {
    title: "SMART goals",
    origin: "George T. Doran · 1981",
    body: "A vague goal is hard to act on. Make it Specific, Measurable, Achievable, Relevant and Time-bound, and you know exactly what to do and by when.",
  },
};
