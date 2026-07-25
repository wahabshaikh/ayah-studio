"use client";

const DB_NAME = "ayah-studio";
const DB_VERSION = 1;
const STORE = "cache";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB unavailable"));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) {
          request.result.createObjectStore(STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return dbPromise;
}

interface Entry<T> {
  value: T;
  storedAt: number;
}

/**
 * iOS Safari can evict IndexedDB after periods of inactivity, so every read
 * treats a miss as normal and every failure degrades to a network fetch.
 */
export async function idbGet<T>(key: string, maxAgeMs?: number): Promise<T | null> {
  try {
    const db = await openDb();
    const entry = await new Promise<Entry<T> | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).get(key);
      request.onsuccess = () => resolve(request.result as Entry<T> | undefined);
      request.onerror = () => reject(request.error);
    });
    if (!entry) return null;
    if (maxAgeMs && Date.now() - entry.storedAt > maxAgeMs) return null;
    return entry.value;
  } catch {
    return null;
  }
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put({ value, storedAt: Date.now() } satisfies Entry<T>, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // A full or evicted store must never break an edit.
  }
}

export async function idbDelete(key: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Nothing to clean up.
  }
}
