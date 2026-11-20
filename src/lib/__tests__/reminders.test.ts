import { describe, expect, it } from "vitest";
import { backupReminder, type ReminderInput } from "../reminders";

const now = new Date(2026, 10, 20, 10);
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000);
const base: ReminderInput = {
  now,
  intervalDays: 14,
  lastBackupAt: null,
  firstUseAt: daysAgo(3),
  milestone: null,
  snoozedUntil: null,
};

describe("backup reminder", () => {
  it("stays quiet with no data", () => {
    expect(backupReminder({ ...base, firstUseAt: null })).toBeNull();
  });

  it("asks once the interval has passed since first use or the last backup", () => {
    expect(backupReminder(base)).toBeNull();
    expect(backupReminder({ ...base, firstUseAt: daysAgo(14) })?.title).toBe(
      "You haven't backed up yet.",
    );
    expect(backupReminder({ ...base, lastBackupAt: daysAgo(16) })?.title).toBe(
      "Last backup 16 days ago.",
    );
    expect(backupReminder({ ...base, lastBackupAt: daysAgo(8), intervalDays: 7 })).not.toBeNull();
    expect(backupReminder({ ...base, lastBackupAt: daysAgo(30), intervalDays: 0 })).toBeNull();
  });

  it("respects Later for the time-based reminder", () => {
    const due = { ...base, lastBackupAt: daysAgo(20) };
    expect(backupReminder({ ...due, snoozedUntil: daysAgo(-1) })).toBeNull();
    expect(backupReminder({ ...due, snoozedUntil: daysAgo(1) })).not.toBeNull();
  });

  it("asks after a milestone that came after the last backup, even if snoozed or off", () => {
    const goal = { reason: "goal" as const, at: daysAgo(0).toISOString() };
    const r = {
      ...base,
      milestone: goal,
      lastBackupAt: daysAgo(1),
      intervalDays: 0 as const,
      snoozedUntil: daysAgo(-2),
    };
    expect(backupReminder(r)?.title).toBe("New goal saved.");
    expect(backupReminder({ ...r, lastBackupAt: now })).toBeNull();
    expect(
      backupReminder({ ...base, milestone: { reason: "streak", at: now.toISOString() } })?.title,
    ).toBe("7-day streak!");
  });
});
