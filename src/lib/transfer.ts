/** Everything the site keeps in local storage, as one file to carry to another device. */
const PREFIX = 'tn:';
const KIND = 'tools-data';

const mine = () => Object.keys(localStorage).filter((k) => k.startsWith(PREFIX));

export function exportData(): { text: string; items: number } {
  const keys = mine();
  const data = Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)!]));
  return { text: JSON.stringify({ kind: KIND, version: 1, saved: new Date().toISOString(), data }, null, 1), items: keys.length };
}

/** Returns how many items were stored; 0 when the visitor chose to keep what is here. */
export function importData(text: string, replace: () => boolean): number {
  let file: { kind?: string; data?: Record<string, unknown> };
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('This is not a file saved from this page.');
  }
  if (file?.kind !== KIND || !file.data || typeof file.data !== 'object') throw new Error('This is not a file saved from this page.');
  const items = Object.entries(file.data).filter((x): x is [string, string] => x[0].startsWith(PREFIX) && typeof x[1] === 'string');
  if (!items.length) throw new Error('This file holds no saved data.');
  if (items.some(([k, v]) => ![null, v].includes(localStorage.getItem(k))) && !replace()) return 0;
  const before = items.map(([k]) => [k, localStorage.getItem(k)] as const);
  try {
    for (const [k, v] of items) localStorage.setItem(k, v);
  } catch {
    for (const [k, v] of before) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
    throw new Error('There is not enough space in this browser. Nothing was changed.');
  }
  return items.length;
}
