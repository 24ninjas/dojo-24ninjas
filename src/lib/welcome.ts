import { useStored } from "@/lib/storage";

/**
 * Whether the welcome tour was seen (`app/welcomeSeen`). Anything but true shows it
 * once on Today, to new and existing students alike. Settings sets false to replay it.
 */
export function useWelcomeSeen() {
  return useStored<boolean | null>("app", "welcomeSeen", null);
}
