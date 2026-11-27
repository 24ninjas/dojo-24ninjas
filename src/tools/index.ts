import { tool as focusTimer } from "./focus-timer";
import { tool as goalBuilder } from "./goal-builder";
import { tool as taskList } from "./task-list";
import { tool as habitTracker } from "./habit-tracker";
import { tool as revisionPlanner } from "./revision-planner";
import type { Tool } from "./types";

// Register new tools here. The first one is shown full-width on Tools.
export const tools: Tool[] = [focusTimer, goalBuilder, taskList, habitTracker, revisionPlanner];

export const getTool = (id: string) => tools.find((t) => t.id === id);
