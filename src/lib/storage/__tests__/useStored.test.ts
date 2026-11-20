import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

// Reads resolve only when the test says so, to recreate a read landing after a write.
const pending: ((v: unknown) => void)[] = [];
vi.mock("../db", async (orig) => ({
  ...(await orig<typeof import("../db")>()),
  getItem: vi.fn(() => new Promise((r) => pending.push(r))),
}));

// The test setup already loaded the real modules; load fresh ones that see the mock.
vi.resetModules();
const { useStored } = await import("../useStored");
const { setItem } = await import("../db");

describe("useStored", () => {
  it("never lets a stale read overwrite a newer local write", async () => {
    const { result } = renderHook(() => useStored("focus-timer", "n", 0));
    await act(async () => pending.shift()!(undefined)); // initial load: nothing stored
    expect(result.current[2]).toBe(true);

    // Another tab saves 1: the change notice starts a read, which stays in flight...
    await act(() => setItem("focus-timer", "n", 1));
    expect(pending).toHaveLength(1);
    const staleRead = pending.shift()!;

    // ...this tab saves 5 meanwhile...
    await act(() => result.current[1](5));
    // ...and only then does the old read land with 1.
    await act(async () => staleRead(1));

    expect(result.current[0]).toBe(5);
    await act(() => result.current[1]((n) => n + 1));
    expect(result.current[0]).toBe(6);
  });
});
