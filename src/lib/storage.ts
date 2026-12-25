/** Favorites, recent tools and file hand-off between pages. All data stays in this browser. */

const FAV_KEY = 'tn:favorites';
const RECENT_KEY = 'tn:recent';
const MAX_RECENT = 24;

function readList(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function writeList(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent('tn:storage', { detail: { key } }));
  } catch {
    /* storage full or disabled */
  }
}

export const getFavorites = () => readList(FAV_KEY);
export const isFavorite = (slug: string) => getFavorites().includes(slug);
export function toggleFavorite(slug: string): boolean {
  const list = getFavorites();
  const on = !list.includes(slug);
  writeList(FAV_KEY, on ? [slug, ...list] : list.filter((s) => s !== slug));
  return on;
}
export const clearFavorites = () => writeList(FAV_KEY, []);

export const getRecent = () => readList(RECENT_KEY);
export function pushRecent(slug: string) {
  writeList(RECENT_KEY, [slug, ...getRecent().filter((s) => s !== slug)].slice(0, MAX_RECENT));
}
export const clearRecent = () => writeList(RECENT_KEY, []);

// --- File hand-off (home page drop box -> tool page) via IndexedDB ----------
const DB = 'tn-handoff';
const STORE = 'files';

function openDb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

interface Packed {
  name: string;
  type: string;
  lastModified: number;
  data: ArrayBuffer;
}

export async function saveHandoff(list: File[], key = 'pending'): Promise<void> {
  // Plain bytes, not File objects: Safari cannot store those in a private window.
  const files: Packed[] = await Promise.all(list.map(async (f) => ({ name: f.name, type: f.type, lastModified: f.lastModified, data: await f.arrayBuffer() })));
  const db = await openDb();
  await new Promise<void>((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put({ files, at: Date.now() }, key);
    tx.oncomplete = () => res();
    tx.onerror = tx.onabort = () => rej(tx.error ?? new Error('The files could not be passed on.'));
  });
  db.close();
}

export async function takeHandoff(key = 'pending'): Promise<File[]> {
  try {
    const db = await openDb();
    const value = await new Promise<any>((res, rej) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      const get = store.get(key);
      get.onsuccess = () => {
        store.delete(key);
        res(get.result);
      };
      get.onerror = () => rej(get.error);
    });
    db.close();
    if (!value || Date.now() - value.at > 5 * 60_000) return [];
    // The service worker of an earlier version stored the shared files as they are.
    return (value.files as (Packed | File)[]).map((f) => (f instanceof File ? f : new File([f.data], f.name, { type: f.type, lastModified: f.lastModified })));
  } catch {
    return [];
  }
}
