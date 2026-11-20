import { afterEach, describe, expect, it, vi } from "vitest";
import { META_NS, getItem, readAll, setItem } from "../db";
import {
  BACKUP_FORMAT,
  RestoreError,
  backupFileName,
  createBackup,
  getLastBackupAt,
  parseBackup,
  readText,
  restoreFromFile,
  shareBackup,
} from "../backup";

const blob = (text: string) => new Blob([text], { type: "application/json" });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("backup and restore", () => {
  it("names files by local date", () => {
    expect(backupFileName(new Date(2026, 10, 5))).toBe("dojo-backup-2026-11-05.json");
  });

  it("creates a versioned backup without meta", async () => {
    await setItem("task-list", "tasks", [{ t: "Lab record" }]);
    await setItem(META_NS, "lastBackupAt", "2026-01-01T00:00:00.000Z");
    const b = await createBackup(new Date("2026-11-20T10:00:00Z"));
    expect(b).toEqual({
      app: "dojo",
      format: BACKUP_FORMAT,
      exportedAt: "2026-11-20T10:00:00.000Z",
      data: { "task-list": { tasks: [{ t: "Lab record" }] } },
    });
  });

  it("restores a backup onto an empty phone, all data and backup date", async () => {
    await setItem("habit-tracker", "habits", ["read"]);
    await setItem("app", "tipSeen:focus-timer", true);
    const json = JSON.stringify(await createBackup(new Date("2026-11-01T08:00:00Z")));

    // New phone: wipe and restore.
    globalThis.indexedDB = new (await import("fake-indexeddb")).IDBFactory();
    (await import("../db")).__resetForTests();
    await setItem("task-list", "leftover", 1);

    await restoreFromFile(blob(json));
    expect(await readAll()).toEqual({
      "habit-tracker": { habits: ["read"] },
      app: { "tipSeen:focus-timer": true },
    });
    expect((await getLastBackupAt())?.toISOString()).toBe("2026-11-01T08:00:00.000Z");
  });

  it.each([
    ["not JSON", "hello"],
    ["another app's JSON", JSON.stringify({ app: "notes", data: {} })],
    [
      "missing data",
      JSON.stringify({ app: "dojo", format: 1, exportedAt: new Date().toISOString() }),
    ],
    [
      "a namespace with a slash",
      JSON.stringify({
        app: "dojo",
        format: 1,
        exportedAt: new Date().toISOString(),
        data: { "a/b": {} },
      }),
    ],
  ])("rejects %s and leaves data alone", async (_, text) => {
    await setItem("task-list", "tasks", ["keep me"]);
    await expect(restoreFromFile(blob(text))).rejects.toBeInstanceOf(RestoreError);
    expect(await getItem("task-list", "tasks")).toEqual(["keep me"]);
  });

  it("explains backups from a newer Dojo", () => {
    const text = JSON.stringify({
      app: "dojo",
      format: 99,
      exportedAt: new Date().toISOString(),
      data: {},
    });
    expect(() => parseBackup(text)).toThrow(/newer version/);
  });

  it("shares through the share sheet, falling back to .txt when JSON can't be shared", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const canShare = vi.fn((d: { files: File[] }) => d.files[0]?.type === "text/plain");
    vi.stubGlobal("navigator", { ...navigator, share, canShare });
    const now = new Date(2026, 10, 20, 9);

    expect(await shareBackup(now)).toBe("shared");
    const file: File = share.mock.calls[0]![0].files[0];
    expect(file.name).toBe("dojo-backup-2026-11-20.txt");
    expect(parseBackup(await readText(file)).app).toBe("dojo");
    expect((await getLastBackupAt())?.getTime()).toBe(now.getTime());
  });

  it("does not count a cancelled share as a backup", async () => {
    const share = vi.fn().mockRejectedValue(new DOMException("cancel", "AbortError"));
    vi.stubGlobal("navigator", { ...navigator, share, canShare: () => true });
    expect(await shareBackup()).toBe("cancelled");
    expect(await getLastBackupAt()).toBeNull();
  });

  it("downloads where file sharing is not supported", async () => {
    vi.stubGlobal("navigator", { ...navigator, share: undefined, canShare: undefined });
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    expect(await shareBackup()).toBe("downloaded");
    expect(click).toHaveBeenCalled();
    expect(await getLastBackupAt()).not.toBeNull();
  });
});
