import { useCallback, useEffect, useState } from "react";
import { META_NS, subscribe } from "./db";
import { getLastBackupAt } from "./backup";
import { getStorageStatus, requestPersist, type StorageStatus } from "./persist";

/** When the student last backed up (or restored), kept live. `undefined` while loading. */
export function useLastBackupAt() {
  const [at, setAt] = useState<Date | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    const load = () =>
      getLastBackupAt()
        .then((d) => alive && setAt(d))
        .catch(() => alive && setAt(null));
    void load();
    const unsub = subscribe(META_NS, "lastBackupAt", () => void load());
    return () => {
      alive = false;
      unsub();
    };
  }, []);
  return at;
}

/** Whether the browser has marked Dojo's storage persistent, plus a way to ask. */
export function useStorageStatus() {
  const [status, setStatus] = useState<StorageStatus | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void getStorageStatus().then((s) => alive && setStatus(s));
    return () => {
      alive = false;
    };
  }, []);
  const request = useCallback(async () => {
    const s = await requestPersist({ again: true });
    setStatus(s);
    return s;
  }, []);
  return { status, request };
}
