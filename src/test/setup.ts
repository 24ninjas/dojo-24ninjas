import "@testing-library/jest-dom/vitest";

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

// In-memory IndexedDB for storage tests; each test gets a fresh, empty database.
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { beforeEach } from "vitest";
import { __resetForTests } from "@/lib/storage/db";
import { __resetPersistForTests } from "@/lib/storage/persist";
import { __clearStoredCacheForTests } from "@/lib/storage/useStored";

beforeEach(() => {
  __resetForTests();
  __resetPersistForTests();
  __clearStoredCacheForTests();
  globalThis.indexedDB = new IDBFactory();
});
