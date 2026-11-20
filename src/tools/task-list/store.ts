import { useStored } from "@/lib/storage";
import type { Task } from "./matrix";

export const NS = "task-list";

export function useTasks() {
  return useStored<Task[]>(NS, "tasks", []);
}
