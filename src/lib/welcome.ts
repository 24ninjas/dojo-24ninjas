import { useStored } from "@/lib/storage";

/**
 * Whether the welcome tour was seen (`app/welcomeSeen`). null = never decided; the
 * tour then shows only to students with no data yet. Settings sets false to replay it.
 */
export function useWelcomeSeen() {
  return useStored<boolean | null>("app", "welcomeSeen", null);
}
