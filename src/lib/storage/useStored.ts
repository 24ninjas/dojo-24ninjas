import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { META_NS, getItem, setItem, subscribe } from "./db";
import { requestPersist } from "./persist";

type Updater<T> = T | ((prev: T) => T);

// Last known value per ns/key, so a second component (or a remount) sees data at once.
const cache = new Map<string, unknown>();
const ck = (ns: string, key: string) => `${ns}/${key}`;
// Bumped on every local write. A read that started before a write must not overwrite
// the newer value when it lands; the write's own change notice triggers a fresh read.
const writeSeq = new Map<string, number>();

export function __clearStoredCacheForTests() {
  cache.clear();
  writeSeq.clear();
  firstUseMarked = false;
}

/**
 * Write a value and keep the cache in step. Saving real data from a tool also
 * triggers the one-time "protect my storage" request.
 */
export async function saveStored<T>(ns: string, key: string, value: T) {
  const k = ck(ns, key);
  cache.set(k, value);
  writeSeq.set(k, (writeSeq.get(k) ?? 0) + 1);
  await setItem(ns, key, value);
  if (ns !== META_NS && ns !== "app") {
    void requestPersist();
    void markFirstUse();
  }
}

let firstUseMarked = false;
/** Remember when the student first saved real data (drives the backup and install prompts). */
async function markFirstUse() {
  if (firstUseMarked) return;
  firstUseMarked = true;
  try {
    if (!(await getItem(META_NS, "firstUseAt"))) {
      await setItem(META_NS, "firstUseAt", new Date().toISOString());
    }
  } catch {
    firstUseMarked = false;
  }
}

/**
 * React state backed by IndexedDB, namespaced by tool id.
 * Returns [value, setValue, ready]; `ready` turns true once the stored value has loaded.
 * During server rendering and before load it returns `initial`.
 */
export function useStored<T>(ns: string, key: string, initial: T) {
  const k = ck(ns, key);
  const has = cache.has(k);
  const [value, setValue] = useState<T>(has ? (cache.get(k) as T) : initial);
  const [ready, setReady] = useState(has);
  const initialRef = useRef(initial);

  useEffect(() => {
    let alive = true;
    const load = () => {
      const seq = writeSeq.get(k);
      return getItem<T>(ns, key)
        .then((v) => {
          if (!alive || writeSeq.get(k) !== seq) return;
          const next = v === undefined ? initialRef.current : v;
          if (v !== undefined) cache.set(k, v);
          else cache.delete(k);
          setValue(next);
          setReady(true);
        })
        .catch(() => alive && setReady(true));
    };
    void load();
    const unsub = subscribe(ns, key, () => void load());
    return () => {
      alive = false;
      unsub();
    };
  }, [ns, key, k]);

  const update = useCallback(
    (u: Updater<T>) => {
      const prev = (cache.has(k) ? cache.get(k) : initialRef.current) as T;
      const next = typeof u === "function" ? (u as (p: T) => T)(prev) : u;
      setValue(next);
      return saveStored(ns, key, next);
    },
    [ns, key, k],
  );

  // While React hydrates server HTML, show `initial` like the server did, even if this
  // tab already has the value cached (e.g. the app-level Focus Timer loaded it first).
  // React re-renders with the real value straight after.
  const hydrating = useSyncExternalStore(noSubscribe, notHydrating, isHydrating);
  if (hydrating) return [initial, update, false] as const;
  return [value, update, ready] as const;
}

const noSubscribe = () => () => {};
const notHydrating = () => false;
const isHydrating = () => true;
