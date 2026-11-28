/*
 * Dojo's only data store: one IndexedDB database in the student's browser.
 * Nothing here talks to a server.
 *
 * Every record lives under a namespace (a tool id, or "app" for app-wide settings),
 * so each tool keeps its data separate and a new tool cannot touch another's data.
 * The "meta" namespace holds bookkeeping (last backup time and so on); it is not
 * included in backups.
 */

const DB_NAME = "dojo";
const DB_VERSION = 1;
const STORE = "kv";
const SEP = "/";

export const META_NS = "meta";

export type Snapshot = Record<string, Record<string, unknown>>;

type Listener = () => void;

let dbPromise: Promise<IDBDatabase> | null = null;
const listeners = new Map<string, Set<Listener>>();
const globalListeners = new Set<Listener>();
let channel: BroadcastChannel | null = null;

export function isStorageAvailable() {
  return typeof indexedDB !== "undefined";
}

function fullKey(ns: string, key: string) {
  if (!ns || ns.includes(SEP)) throw new Error(`Invalid namespace: ${ns}`);
  return `${ns}${SEP}${key}`;
}

function splitKey(k: string): [string, string] {
  const i = k.indexOf(SEP);
  return [k.slice(0, i), k.slice(i + 1)];
}

function openDb(): Promise<IDBDatabase> {
  if (!isStorageAvailable()) return Promise.reject(new Error("IndexedDB is not available"));
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => {
        const db = req.result;
        // Another tab upgraded the schema: close so it can proceed, reopen next time.
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        dbPromise = null;
        reject(req.error);
      };
    });
  }
  return dbPromise;
}

function promisify<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("Transaction aborted"));
  });
}

function getChannel() {
  if (!channel && typeof BroadcastChannel !== "undefined") {
    channel = new BroadcastChannel("dojo-storage");
    channel.onmessage = (e: MessageEvent<{ keys: string[] | "*" }>) => fire(e.data.keys, false);
  }
  return channel;
}

function fire(keys: string[] | "*", broadcast = true) {
  if (keys === "*") {
    listeners.forEach((set) => set.forEach((l) => l()));
  } else {
    keys.forEach((k) => listeners.get(k)?.forEach((l) => l()));
  }
  globalListeners.forEach((l) => l());
  if (broadcast) getChannel()?.postMessage({ keys });
}

/** Run `listener` whenever ns/key changes, in this tab or another. Returns an unsubscribe. */
export function subscribe(ns: string, key: string, listener: Listener) {
  getChannel();
  const k = fullKey(ns, key);
  let set = listeners.get(k);
  if (!set) listeners.set(k, (set = new Set()));
  set.add(listener);
  return () => {
    set.delete(listener);
    if (set.size === 0) listeners.delete(k);
  };
}

/** Run `listener` on any change at all. */
export function subscribeAll(listener: Listener) {
  getChannel();
  globalListeners.add(listener);
  return () => void globalListeners.delete(listener);
}

export async function getItem<T>(ns: string, key: string): Promise<T | undefined> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readonly");
  return (await promisify(tx.objectStore(STORE).get(fullKey(ns, key)))) as T | undefined;
}

export async function setItem<T>(ns: string, key: string, value: T): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).put(value, fullKey(ns, key));
  await done(tx);
  fire([fullKey(ns, key)]);
}

export async function removeItem(ns: string, key: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).delete(fullKey(ns, key));
  await done(tx);
  fire([fullKey(ns, key)]);
}

/** Everything stored, grouped by namespace. Pass `includeMeta` to also read the meta namespace. */
export async function readAll({ includeMeta = false } = {}): Promise<Snapshot> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readonly");
  const store = tx.objectStore(STORE);
  const [keys, values] = await Promise.all([
    promisify(store.getAllKeys()),
    promisify(store.getAll()),
  ]);
  const out: Snapshot = {};
  keys.forEach((k, i) => {
    const [ns, key] = splitKey(String(k));
    if (ns === META_NS && !includeMeta) return;
    (out[ns] ??= {})[key] = values[i];
  });
  return out;
}

/**
 * Replace all data (except the meta namespace) with `snapshot`, in one transaction:
 * either the whole restore lands or nothing changes.
 */
export async function replaceAll(snapshot: Snapshot): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  const store = tx.objectStore(STORE);
  const keys = await promisify(store.getAllKeys());
  for (const k of keys) {
    if (splitKey(String(k))[0] !== META_NS) store.delete(k);
  }
  for (const [ns, records] of Object.entries(snapshot)) {
    if (ns === META_NS) continue;
    for (const [key, value] of Object.entries(records)) store.put(value, fullKey(ns, key));
  }
  await done(tx);
  fire("*");
}

/**
 * Delete everything Dojo stores on this device, meta included, in one transaction.
 * Used by Settings → Clear all data; callers reload the app afterwards.
 */
export async function clearAll(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).clear();
  await done(tx);
  fire("*");
}

/** Test helper: drop the cached connection so a fresh fake database can be used. */
export function __resetForTests() {
  dbPromise?.then((db) => db.close()).catch(() => {});
  dbPromise = null;
  listeners.clear();
  globalListeners.clear();
  channel?.close();
  channel = null;
}
