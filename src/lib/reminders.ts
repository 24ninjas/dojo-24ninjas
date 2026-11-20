/*
 * Backup reminder (FR-11): nudge the student to back up when the last backup is
 * older than their chosen interval, and right after milestones (a new goal, a
 * 7-day habit streak), when there is something worth not losing.
 */
import { addDays, differenceInCalendarDays } from "date-fns";
import { useCallback, useEffect, useState } from "react";
import { META_NS, getItem, setItem, subscribe } from "./storage/db";
import { useStored } from "./storage/useStored";

export type Milestone = "goal" | "streak";
export type ReminderInterval = 7 | 14 | 0; // 0 = off
export const DEFAULT_INTERVAL: ReminderInterval = 14;
const SNOOZE_DAYS = 3;

export type ReminderInput = {
  now: Date;
  intervalDays: ReminderInterval;
  lastBackupAt: Date | null;
  /** When the student first saved anything. Null means no data yet: nothing to back up. */
  firstUseAt: Date | null;
  milestone: { reason: Milestone; at: string } | null;
  snoozedUntil: Date | null;
};

export type Reminder = { title: string; body: string };

export function backupReminder(r: ReminderInput): Reminder | null {
  if (!r.firstUseAt) return null;

  // A milestone after the last backup always counts, even when snoozed or the timer is off.
  if (r.milestone && (!r.lastBackupAt || new Date(r.milestone.at) > r.lastBackupAt)) {
    return r.milestone.reason === "goal"
      ? { title: "New goal saved.", body: "Take a quick backup so you never lose it." }
      : { title: "7-day streak!", body: "That's worth keeping. Take a quick backup." };
  }

  if (r.intervalDays === 0) return null;
  if (r.snoozedUntil && r.now < r.snoozedUntil) return null;
  const since = r.lastBackupAt ?? r.firstUseAt;
  const days = differenceInCalendarDays(r.now, since);
  if (days < r.intervalDays) return null;
  return r.lastBackupAt
    ? {
        title: `Last backup ${days} days ago.`,
        body: "Save a fresh copy to Drive, WhatsApp or Files.",
      }
    : {
        title: "You haven't backed up yet.",
        body: "Save a copy to Drive, WhatsApp or Files, in case this phone's data is cleared.",
      };
}

/** Record a milestone so the reminder card offers a backup. */
export function noteMilestone(reason: Milestone, now = new Date()) {
  void setItem(META_NS, "backupMilestone", { reason, at: now.toISOString() });
}

/** Reads every input the reminder needs and keeps it live. */
export function useBackupReminder(now = new Date()) {
  const [interval] = useStored<ReminderInterval>("app", "backupInterval", DEFAULT_INTERVAL);
  const [state, setState] = useState<Omit<ReminderInput, "now" | "intervalDays"> | null>(null);

  const load = useCallback(async () => {
    const [last, first, milestone, snooze] = await Promise.all([
      getItem<string>(META_NS, "lastBackupAt"),
      getItem<string>(META_NS, "firstUseAt"),
      getItem<ReminderInput["milestone"]>(META_NS, "backupMilestone"),
      getItem<string>(META_NS, "backupSnoozedUntil"),
    ]);
    setState({
      lastBackupAt: last ? new Date(last) : null,
      firstUseAt: first ? new Date(first) : null,
      milestone: milestone ?? null,
      snoozedUntil: snooze ? new Date(snooze) : null,
    });
  }, []);

  useEffect(() => {
    void load().catch(() => {});
    const keys = ["lastBackupAt", "firstUseAt", "backupMilestone", "backupSnoozedUntil"];
    const unsubs = keys.map((k) => subscribe(META_NS, k, () => void load().catch(() => {})));
    return () => unsubs.forEach((u) => u());
  }, [load]);

  const reminder = state ? backupReminder({ ...state, now, intervalDays: interval }) : null;
  const snooze = () =>
    Promise.all([
      setItem(META_NS, "backupSnoozedUntil", addDays(now, SNOOZE_DAYS).toISOString()),
      setItem(META_NS, "backupMilestone", null),
    ]);
  return { reminder, snooze };
}
