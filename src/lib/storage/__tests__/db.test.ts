import { describe, expect, it, vi } from "vitest";
import {
  META_NS,
  clearAll,
  getItem,
  readAll,
  removeItem,
  replaceAll,
  setItem,
  subscribe,
} from "../db";

describe("storage db", () => {
  it("round-trips values of any structured type", async () => {
    const value = { title: "DSA", done: false, tags: ["arrays"], at: 3 };
    await setItem("task-list", "tasks", value);
    expect(await getItem("task-list", "tasks")).toEqual(value);
    expect(await getItem("task-list", "missing")).toBeUndefined();
  });

  it("keeps each tool's data separate", async () => {
    await setItem("task-list", "items", [1]);
    await setItem("habit-tracker", "items", [2]);
    expect(await getItem("task-list", "items")).toEqual([1]);
    expect(await getItem("habit-tracker", "items")).toEqual([2]);
    await removeItem("task-list", "items");
    expect(await getItem("task-list", "items")).toBeUndefined();
    expect(await getItem("habit-tracker", "items")).toEqual([2]);
  });

  it("rejects namespaces that could collide", async () => {
    await expect(setItem("a/b", "k", 1)).rejects.toThrow(/namespace/);
  });

  it("reads everything grouped by namespace, leaving out meta by default", async () => {
    await setItem("focus-timer", "sessions", 2);
    await setItem("app", "x", true);
    await setItem(META_NS, "lastBackupAt", "2026-01-01T00:00:00.000Z");
    expect(await readAll()).toEqual({ "focus-timer": { sessions: 2 }, app: { x: true } });
    expect((await readAll({ includeMeta: true }))[META_NS]).toBeDefined();
  });

  it("clearAll deletes everything, meta included, and tells listeners", async () => {
    await setItem("task-list", "tasks", [1]);
    await setItem(META_NS, "firstUseAt", "2026-01-01T00:00:00.000Z");
    const heard = vi.fn();
    const unsub = subscribe("task-list", "tasks", heard);
    await clearAll();
    expect(await readAll({ includeMeta: true })).toEqual({});
    expect(heard).toHaveBeenCalled();
    unsub();
  });

  it("replaceAll swaps data but keeps meta", async () => {
    await setItem("task-list", "old", 1);
    await setItem(META_NS, "keep", "yes");
    await replaceAll({ "goal-builder": { goals: ["g"] }, [META_NS]: { evil: 1 } });
    expect(await readAll({ includeMeta: true })).toEqual({
      "goal-builder": { goals: ["g"] },
      [META_NS]: { keep: "yes" },
    });
  });

  it("notifies subscribers of the changed key only", async () => {
    const a = vi.fn();
    const b = vi.fn();
    subscribe("task-list", "a", a);
    subscribe("task-list", "b", b);
    await setItem("task-list", "a", 1);
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).not.toHaveBeenCalled();
    await replaceAll({});
    expect(b).toHaveBeenCalledTimes(1);
  });
});
