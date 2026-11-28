import { ListChecks } from "lucide-react";
import type { Tool } from "../types";
import { TaskList } from "./TaskList";

export const tool: Tool = {
  id: "task-list",
  name: "Task List",
  icon: ListChecks,
  Page: TaskList,
  tip: {
    title: "Eisenhower Matrix",
    origin: "Urgent vs important",
    body: "Ask two questions of every task: is it urgent, and is it important? Do the urgent and important now. Schedule the important. Delegate the urgent. Drop the rest.",
  },
};
