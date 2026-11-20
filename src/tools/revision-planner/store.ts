import { useStored } from "@/lib/storage";
import type { Topic } from "./spaced";

export const NS = "revision-planner";

export function useTopics() {
  return useStored<Topic[]>(NS, "topics", []);
}
