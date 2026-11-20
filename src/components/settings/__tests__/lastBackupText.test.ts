import { describe, expect, it } from "vitest";
import { lastBackupText } from "../lastBackupText";

describe("lastBackupText", () => {
  const now = new Date(2026, 10, 20, 9);
  it.each([
    [null, "Not backed up yet"],
    [new Date(2026, 10, 20, 1), "Last backup today"],
    [new Date(2026, 10, 19, 23), "Last backup yesterday"],
    [new Date(2026, 10, 4, 12), "Last backup 16 days ago"],
  ])("%s -> %s", (at, text) => expect(lastBackupText(at, now)).toBe(text));
});
