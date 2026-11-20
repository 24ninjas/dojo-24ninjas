import { differenceInCalendarDays } from "date-fns";

/** "Last backup 16 days ago" style line for the Backup row. */
export function lastBackupText(at: Date | null | undefined, now = new Date()) {
  if (at === undefined) return " ";
  if (at === null) return "Not backed up yet";
  const days = differenceInCalendarDays(now, at);
  if (days <= 0) return "Last backup today";
  if (days === 1) return "Last backup yesterday";
  return `Last backup ${days} days ago`;
}
