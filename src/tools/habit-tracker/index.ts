import { Flame } from "lucide-react";
import type { Tool } from "../types";

export const tool: Tool = {
  id: "habit-tracker",
  name: "Habit Tracker",
  icon: Flame,
  status: "No habits yet",
  tip: {
    title: "Atomic Habits",
    origin: "James Clear · 2018",
    body: "Stack a tiny habit on something you already do every day. Start with a 2-minute version. Missing once is fine. Never miss twice.",
  },
};
