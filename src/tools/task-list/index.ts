import { ListChecks } from "lucide-react";
import type { Tool } from "../types";
import { statusLine } from "./matrix";
import { useTasks } from "./store";
import { TaskList } from "./TaskList";

export const tool: Tool = {
  id: "task-list",
  name: "Task List",
  icon: ListChecks,
  status: "No tasks yet",
  Page: TaskList,
  useStatus: () => statusLine(useTasks()[0]),
  tip: {
    title: "Eisenhower Matrix",
    origin: "Urgent vs important",
    body: "Ask two questions of every task: is it urgent, and is it important? Do the urgent and important now. Schedule the important. Delegate the urgent. Drop the rest.",
  },
};
