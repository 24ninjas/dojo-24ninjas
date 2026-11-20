import { BookOpen } from "lucide-react";
import type { Tool } from "../types";
import { RevisionPlanner } from "./RevisionPlanner";
import { statusLine } from "./spaced";
import { useTopics } from "./store";

export const tool: Tool = {
  id: "revision-planner",
  name: "Revision Planner",
  icon: BookOpen,
  status: "Nothing to revise",
  Page: RevisionPlanner,
  useStatus: () => statusLine(useTopics()[0]),
  tip: {
    title: "Spaced repetition",
    origin: "Hermann Ebbinghaus · 1885",
    body: "Memory fades quickly after you learn something. Revising at growing gaps, on day 1, 3, 7, 14 and 30, helps it stay for the long term.",
  },
};
