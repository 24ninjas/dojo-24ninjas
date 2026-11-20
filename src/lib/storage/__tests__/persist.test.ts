import { afterEach, describe, expect, it, vi } from "vitest";
import { getStorageStatus, requestPersist } from "../persist";
import { saveStored } from "../useStored";

afterEach(() => vi.unstubAllGlobals());

function stubStorage(persisted: boolean, grant: boolean) {
  const persist = vi.fn().mockResolvedValue(grant);
  vi.stubGlobal("navigator", {
    ...navigator,
    storage: { persisted: vi.fn().mockResolvedValue(persisted), persist },
  });
  return persist;
}

describe("protected storage", () => {
  it("reports unsupported browsers", async () => {
    vi.stubGlobal("navigator", { ...navigator, storage: undefined });
    expect(await getStorageStatus()).toBe("unsupported");
    expect(await requestPersist()).toBe("unsupported");
  });

  it("asks only once per page load unless asked again", async () => {
    const persist = stubStorage(false, true);
    expect(await requestPersist()).toBe("protected");
    await requestPersist();
    expect(persist).toHaveBeenCalledTimes(1);
    await requestPersist({ again: true });
    expect(persist).toHaveBeenCalledTimes(2);
  });

  it("asks after a tool saves data, but not for app settings", async () => {
    const persist = stubStorage(false, false);
    await saveStored("app", "tipSeen:x", true);
    await Promise.resolve();
    expect(persist).not.toHaveBeenCalled();
    await saveStored("task-list", "tasks", []);
    await vi.waitFor(() => expect(persist).toHaveBeenCalledTimes(1));
  });
});
