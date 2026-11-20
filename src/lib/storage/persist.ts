/*
 * Protected storage (PRD, data protection layer 1).
 * Asking the browser to mark storage "persistent" stops it clearing Dojo's data
 * when the phone runs low on space. Per the PRD we ask after the student saves
 * their first item (or installs the app), never on the first visit.
 */

export type StorageStatus = "protected" | "unprotected" | "unsupported";

function storageManager(): StorageManager | undefined {
  return typeof navigator !== "undefined" ? navigator.storage : undefined;
}

export async function getStorageStatus(): Promise<StorageStatus> {
  const sm = storageManager();
  if (!sm?.persisted) return "unsupported";
  try {
    return (await sm.persisted()) ? "protected" : "unprotected";
  } catch {
    return "unsupported";
  }
}

let asked: Promise<StorageStatus> | null = null;

/**
 * Ask once per page load; later calls reuse the answer unless `again` is set
 * (an explicit tap in Settings). Never throws.
 */
export function requestPersist({ again = false } = {}): Promise<StorageStatus> {
  if (!asked || again) {
    asked = (async () => {
      const sm = storageManager();
      if (!sm?.persist) return "unsupported";
      try {
        if (await sm.persisted()) return "protected";
        return (await sm.persist()) ? "protected" : "unprotected";
      } catch {
        return "unsupported";
      }
    })();
  }
  return asked;
}

export function __resetPersistForTests() {
  asked = null;
}
