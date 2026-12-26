/**
 * One school profile and one list of students for all school tools (ID cards, report cards, fee receipts,
 * attendance). Kept in IndexedDB on this device, mirrored in memory. Nothing leaves the browser.
 */
import Papa from 'papaparse';
import { createCanvas, canvasToBlob, downloadBlob, extName, loadImage, readBytes, readText, persisted } from '../../lib/ui';

export interface Profile {
  name: string;
  address: string;
  phone: string;
  web: string;
  /** Affiliation number or school code. */
  code: string;
  session: string;
  head: string;
  /** Pictures as data URLs. */
  logo: string;
  sign: string;
}
/** 's' = student, 't' = staff. Staff use cls for the post and sec for the department. */
export type Kind = 's' | 't';
export interface Student {
  id: string;
  kind: Kind;
  roll: string;
  adm: string;
  name: string;
  father: string;
  mother: string;
  cls: string;
  sec: string;
  /** yyyy-mm-dd, or the text as typed when it is not a date. */
  dob: string;
  phone: string;
  address: string;
  blood: string;
  photo: boolean;
  /** Which part of the photo is shown: zoom 1 to 4, then left to right and top to bottom from 0 to 1. */
  crop?: [number, number, number];
}
export const PROFILE_KEYS = ['name', 'address', 'phone', 'web', 'code', 'session', 'head', 'logo', 'sign'] as const;
export const TEXT_KEYS = ['roll', 'adm', 'name', 'father', 'mother', 'cls', 'sec', 'dob', 'phone', 'address', 'blood'] as const;
export type TextKey = (typeof TEXT_KEYS)[number];
export const newId = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 2176782336).toString(36)}`;
export const noProfile = (): Profile => ({ name: '', address: '', phone: '', web: '', code: '', session: sessionNow(), head: '', logo: '', sign: '' });
export const nobody = (kind: Kind = 's'): Student => ({ id: newId(), kind, roll: '', adm: '', name: '', father: '', mother: '', cls: '', sec: '', dob: '', phone: '', address: '', blood: '', photo: false });

// ---------------------------------------------------------------------------
// Dates and sessions
// ---------------------------------------------------------------------------
export const two = (n: number) => String(n).padStart(2, '0');
export const isoOf = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const today = () => isoOf(new Date());
/** The school year runs from April to March: "2026-27". */
export function sessionNow(d = new Date()): string {
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-${two((y + 1) % 100)}`;
}
/** Months of a session, April to March. */
export const sessionMonths = (month: string): string[] => {
  const [y, m] = month.split('-').map(Number);
  const from = m >= 4 ? y : y - 1;
  return Array.from({ length: 12 }, (_, i) => `${from + (i > 8 ? 1 : 0)}-${two(((i + 3) % 12) + 1)}`);
};
export const okMonth = (s: unknown): s is string => typeof s === 'string' && /^(19|20|21)\d\d-(0[1-9]|1[0-2])$/.test(s);
export const okDate = (s: unknown): s is string => {
  const m = typeof s === 'string' ? /^((?:19|20|21)\d\d)-(\d{2})-(\d{2})$/.exec(s) : null;
  if (!m) return false;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3];
};
export const daysIn = (month: string) => new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate();
export const weekday = (month: string, day: number) => new Date(+month.slice(0, 4), +month.slice(5, 7) - 1, day).getDay();
export function shiftMonth(month: string, n: number): string {
  const d = new Date(+month.slice(0, 4), +month.slice(5, 7) - 1 + n, 1);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}`;
}
export const monthName = (m: string, hi: boolean, short = false) =>
  okMonth(m) ? new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, 1).toLocaleDateString(hi ? 'hi-IN-u-nu-latn' : 'en-GB', short ? { month: 'short' } : { month: 'long', year: 'numeric' }) : '';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** "14/05/2012", "14-5-12", "14 May 2012", "2012-05-14" or an Excel day number. Empty when it is not a date. */
export function readDate(t: string): string {
  const s = latin(t).trim().replace(/[T ]\d{1,2}:\d{2}.*$/, '');
  const make = (y: number, m: number, d: number) => {
    if (y < 100) y += y > (new Date().getFullYear() % 100) + 1 ? 1900 : 2000;
    const iso = `${y}-${two(m)}-${two(d)}`;
    return okDate(iso) ? iso : '';
  };
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m) return make(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2}|\d{4})$/.exec(s);
  if (m) return +m[2] > 12 ? make(+m[3], +m[1], +m[2]) : make(+m[3], +m[2], +m[1]);
  m = /^(\d{1,2})(?:st|nd|rd|th)?[-/. ,]*([a-z]{3,9})[-/. ,]*(\d{2}|\d{4})$/i.exec(s);
  if (m) return make(+m[3], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, +m[1]);
  if (/^[2-6]\d{4}$/.test(s)) return isoOf(new Date(1899, 11, 30 + Number(s)));
  return '';
}
export const showDate = (s: string) => (okDate(s) ? s.split('-').reverse().join('-') : s);
/** Hindi digits to 0-9. */
export const latin = (s: string) => s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966));
export function numberIn(s: unknown): number {
  const t = latin(String(s ?? '')).replace(/[₹,\s]|^rs\.?|\/-$/gi, '');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
}
export const inr = (n: number) => n.toLocaleString('en-IN', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---------------------------------------------------------------------------
// Classes
// ---------------------------------------------------------------------------
const natural = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const EARLY: Record<string, number> = { playgroup: -9, play: -9, 'pre nursery': -8, prenursery: -8, nursery: -7, nur: -7, 'नर्सरी': -7, 'pre kg': -7, kg: -5, lkg: -5, 'pp1': -5, kg1: -5, 'एलकेजी': -5, ukg: -4, kg2: -4, pp2: -4, 'यूकेजी': -4, prep: -3 };
const ROMAN = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];
function classRank(c: string): number {
  const k = c.toLowerCase().replace(/[-.]/g, ' ').trim();
  if (k in EARLY) return EARLY[k];
  const n = /^(\d+)/.exec(latin(k));
  if (n) return +n[1];
  const r = ROMAN.indexOf(k.split(/\s/)[0]);
  return r > 0 ? r : 99;
}
export const byClass = (a: string, b: string) => classRank(a) - classRank(b) || natural.compare(a, b);
export const byRoll = (a: Student, b: Student) =>
  byClass(a.cls, b.cls) || natural.compare(a.sec, b.sec) || (a.roll ? 0 : 1) - (b.roll ? 0 : 1) || natural.compare(latin(a.roll), latin(b.roll)) || natural.compare(a.name, b.name);
/** "8 A" */
export const className = (s: { cls: string; sec: string }) => [s.cls, s.sec].filter(Boolean).join(' ');
/** "Class 8 A" for the page. A name such as "NEET batch" stays as it is. */
export const classLabel = (name: string) => (/^(\d|[०-९]|[ivx]+\b|lkg|ukg|kg)/i.test(name) ? `Class ${name}` : name);
export interface Group {
  /** "" = everyone, "8|*" = the class with all sections, "8|A" = one section */
  key: string;
  name: string;
  n: number;
  /** A class nobody is in any more, with a register from before. */
  old?: boolean;
}
export function groupsOf(list: Student[]): Group[] {
  const cls = [...new Set(list.map((s) => s.cls))].sort(byClass);
  return cls.flatMap((c) => {
    const own = list.filter((s) => s.cls === c);
    const secs = [...new Set(own.map((s) => s.sec))].sort(natural.compare);
    const each = secs.map((x) => ({ key: `${c}|${x}`, name: className({ cls: c, sec: x }), n: own.filter((s) => s.sec === x).length }));
    return secs.length > 1 ? [...each, { key: `${c}|*`, name: c, n: own.length }] : each;
  });
}
export const inGroup = (s: Student, key: string) => {
  if (!key) return true;
  const i = key.lastIndexOf('|');
  return s.cls === key.slice(0, i) && (key.slice(i + 1) === '*' || s.sec === key.slice(i + 1));
};
export const groupName = (key: string) => {
  const i = key.lastIndexOf('|');
  return i < 0 ? '' : className({ cls: key.slice(0, i), sec: key.slice(i + 1).replace('*', '') });
};

// ---------------------------------------------------------------------------
// Checking stored data: a damaged or edited entry must not break the page
// ---------------------------------------------------------------------------
export const str = (v: unknown, max = 200): string => (typeof v === 'string' ? v.slice(0, max) : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
const pic = (v: unknown) => (typeof v === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(v) && v.length < 6e6 ? v : '');
export function cleanProfile(x: any): Profile {
  const p = noProfile();
  if (!x || typeof x !== 'object') return p;
  for (const k of PROFILE_KEYS) if (k in x) p[k] = k === 'logo' || k === 'sign' ? pic(x[k]) : str(x[k], 300);
  return p;
}
export function cleanStudents(x: any): Student[] {
  const seen = new Set<string>();
  return (Array.isArray(x) ? x : []).slice(0, 5000).flatMap((r: any): Student[] => {
    const id = str(r?.id, 40);
    if (!id || seen.has(id) || !str(r?.name).trim()) return [];
    seen.add(id);
    const s = { ...nobody(r.kind === 't' ? 't' : 's'), id, photo: r.photo === true };
    for (const k of TEXT_KEYS) s[k] = str(r[k], k === 'address' ? 300 : 100).replace(/\|/g, '/');
    if (Array.isArray(r.crop) && r.crop.length === 3 && r.crop.every((n: any) => Number.isFinite(n))) s.crop = [Math.min(4, Math.max(1, r.crop[0])), Math.min(1, Math.max(0, r.crop[1])), Math.min(1, Math.max(0, r.crop[2]))];
    return [s];
  });
}

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------
const DB = 'tn-school';
const wait = <T>(r: IDBRequest<T>) => new Promise<T>((res, rej) => ((r.onsuccess = () => res(r.result)), (r.onerror = () => rej(r.error))));
const done = (tx: IDBTransaction) => new Promise<void>((res, rej) => ((tx.oncomplete = () => res()), (tx.onerror = tx.onabort = () => rej(tx.error))));
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('kv');
      r.result.createObjectStore('photos');
      r.result.createObjectStore('receipts', { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('blocked'));
  });
}
export interface AnyReceipt {
  id: string;
  no: string;
}
const APP = 'tuloza-school';
const REST = 'tn-school-rest';
/** Entries of the other tools that a backup may bring back. */
const KNOWN = /^(marks|fees|idcard|report|att\|.*|attset)$/;

export class School {
  profile = noProfile();
  /** Students and staff. */
  people: Student[] = [];
  /** False when this browser keeps nothing (private window, storage off). */
  saves = true;
  private db: IDBDatabase | null = null;
  private kv = new Map<string, unknown>();
  private blobs = new Map<string, Blob>();
  private images = new Map<string, HTMLImageElement>();
  private mem: AnyReceipt[] = [];
  private bus: BroadcastChannel | null = null;
  private listeners = new Set<() => void>();
  /** Entries on their way to the database, and entries that wait a moment for more typing. */
  private going = new Map<string, unknown>();
  private waiting = new Map<string, { make: () => unknown; timer: ReturnType<typeof setTimeout> }>();
  private leaving = false;
  private journaled = false;
  /** Called when storing fails, for example because the disk is full. */
  onFail: () => void = () => undefined;
  logo?: HTMLImageElement;
  sign?: HTMLImageElement;

  static async load(signal: AbortSignal): Promise<School> {
    const s = new School();
    try {
      s.db = await open();
      s.db.onversionchange = () => s.db?.close();
    } catch {
      s.saves = false;
    }
    await s.reload();
    await s.unjournal();
    // The database does not finish what starts while a page is being closed.
    addEventListener('pagehide', () => {
      s.leaving = true;
      for (const [k, w] of [...s.waiting]) clearTimeout(w.timer), s.waiting.delete(k), void s.put(k, w.make());
      s.journal();
    });
    addEventListener('pageshow', () => {
      s.leaving = false;
      if (s.journaled) s.journal();
    });
    if (typeof BroadcastChannel !== 'undefined') {
      s.bus = new BroadcastChannel(DB);
      s.bus.onmessage = () => void s.reload().then(() => s.listeners.forEach((f) => f()));
      signal.addEventListener('abort', () => s.bus?.close());
    }
    return s;
  }
  /** Another tab changed something. */
  onOutside(fn: () => void) {
    this.listeners.add(fn);
  }
  /** Phones drop the connection of a page left in the background, so connect again when that happened. */
  private async tx(stores: string[], mode: IDBTransactionMode): Promise<IDBTransaction> {
    try {
      return this.db!.transaction(stores, mode);
    } catch {
      this.db = await open();
      return this.db.transaction(stores, mode);
    }
  }
  async reload() {
    if (this.db)
      try {
        const st = (await this.tx(['kv'], 'readonly')).objectStore('kv');
        const [keys, vals] = await Promise.all([wait(st.getAllKeys()), wait(st.getAll())]);
        this.kv = new Map([...keys.map((k, i): [string, unknown] => [String(k), vals[i]]), ...this.going]);
      } catch {
        this.saves = false;
      }
    this.profile = cleanProfile(this.kv.get('profile'));
    this.people = cleanStudents(this.kv.get('people'));
    this.images.clear();
    await this.pictures();
  }
  private async pictures() {
    const get = (u: string) => (u ? loadImage(u).catch(() => undefined) : undefined);
    [this.logo, this.sign] = await Promise.all([get(this.profile.logo), get(this.profile.sign)]);
  }
  private async write(stores: string[], fn: (tx: IDBTransaction) => void): Promise<boolean> {
    if (!this.db) return false;
    try {
      const tx = await this.tx(stores, 'readwrite');
      fn(tx);
      await done(tx);
      this.bus?.postMessage(1);
      void navigator.storage?.persist?.().catch(() => undefined);
      return true;
    } catch {
      this.saves = false;
      this.onFail();
      return false;
    }
  }
  get<T>(key: string): T | undefined {
    return this.kv.get(key) as T | undefined;
  }
  keys = (start: string) => [...this.kv.keys()].filter((k) => k.startsWith(start));
  put(key: string, value: unknown): Promise<boolean> {
    // A copy, so that later changes in memory are not taken for stored ones.
    const v = structuredClone(value);
    this.kv.set(key, v);
    this.going.set(key, v);
    if (this.leaving) this.journal();
    return this.write(['kv'], (tx) => void tx.objectStore('kv').put(v, key)).then((ok) => {
      if (this.going.get(key) === v) this.going.delete(key);
      if (this.journaled) this.journal();
      return ok;
    });
  }
  /** Store a little later, so that not every letter is a write. Nothing is lost when the page closes before. */
  soon(key: string, make: () => unknown, ms = 300) {
    clearTimeout(this.waiting.get(key)?.timer);
    this.waiting.set(key, { make, timer: setTimeout(() => (this.waiting.delete(key), void this.put(key, make())), ms) });
  }
  /** What was not stored when the page closed is kept here until the next visit. */
  private journal() {
    try {
      this.journaled = !!this.db && this.going.size > 0;
      if (this.journaled) localStorage.setItem(REST, JSON.stringify([...this.going]));
      else localStorage.removeItem(REST);
    } catch {
      /* too large or switched off */
    }
  }
  private async unjournal() {
    let rest: unknown;
    try {
      rest = JSON.parse(localStorage.getItem(REST) ?? '[]');
      localStorage.removeItem(REST);
    } catch {
      return;
    }
    const open = (Array.isArray(rest) ? rest : []).filter((e) => Array.isArray(e) && typeof e[0] === 'string' && (KNOWN.test(e[0]) || e[0] === 'profile' || e[0] === 'people'));
    if (!open.length) return;
    await Promise.all(open.map(([k, v]) => this.put(k, v)));
    await this.reload();
  }
  async saveProfile(p: Partial<Profile>) {
    const pics = 'logo' in p || 'sign' in p;
    this.profile = { ...this.profile, ...p };
    if (pics) await this.pictures();
    return this.put('profile', this.profile);
  }
  savePeople() {
    return this.put('people', this.people);
  }

  // ---- photos
  async setPhoto(s: Student, blob: Blob | null) {
    this.images.delete(s.id);
    if (blob) this.blobs.set(s.id, blob);
    else this.blobs.delete(s.id);
    s.photo = !!blob;
    delete s.crop;
    if (blob) {
      const type = blob.type;
      const data = await blob.arrayBuffer(); // Safari can not keep Blobs in every mode
      await this.write(['photos'], (tx) => void tx.objectStore('photos').put({ type, data }, s.id));
    } else await this.write(['photos'], (tx) => void tx.objectStore('photos').delete(s.id));
  }
  private async blob(id: string): Promise<Blob | undefined> {
    if (this.blobs.has(id)) return this.blobs.get(id);
    if (!this.db) return undefined;
    try {
      const r: any = await wait((await this.tx(['photos'], 'readonly')).objectStore('photos').get(id));
      return r?.data ? new Blob([r.data], { type: r.type }) : undefined;
    } catch {
      return undefined;
    }
  }
  image = (s: Student) => (s.photo ? this.images.get(s.id) : undefined);
  /** Get the photos of these people ready for drawing. */
  async loadPhotos(list: Student[], signal?: AbortSignal, progress?: (f: number) => void) {
    const open = list.filter((s) => s.photo && !this.images.has(s.id));
    for (let i = 0; i < open.length; i++) {
      if (signal?.aborted) return;
      const b = await this.blob(open[i].id);
      const im = b && (await loadImage(b).catch(() => undefined));
      if (im) this.images.set(open[i].id, im);
      if (open.length > 5) progress?.((i + 1) / open.length);
    }
  }
  async removePeople(ids: Set<string>) {
    this.people = this.people.filter((s) => !ids.has(s.id));
    for (const id of ids) this.images.delete(id), this.blobs.delete(id);
    await this.write(['photos'], (tx) => ids.forEach((id) => tx.objectStore('photos').delete(id)));
    return this.savePeople();
  }

  // ---- receipts
  async receipts<T extends AnyReceipt>(): Promise<T[]> {
    if (!this.db) return [...this.mem] as T[];
    try {
      const all = (await wait((await this.tx(['receipts'], 'readonly')).objectStore('receipts').getAll())) as T[];
      return [...all.filter((r) => !this.mem.some((x) => x.id === r.id)), ...(this.mem as T[])];
    } catch {
      return [...this.mem] as T[];
    }
  }
  async putReceipt(r: AnyReceipt): Promise<boolean> {
    const rest = this.mem.filter((x) => x.id !== r.id);
    this.mem = [...rest, r];
    const ok = await this.write(['receipts'], (tx) => void tx.objectStore('receipts').put(structuredClone(r)));
    // Only what could not be stored has to be remembered here.
    if (ok) this.mem = rest;
    return ok;
  }

  // ---- backup
  async backup(photos: boolean): Promise<Blob> {
    const pics: Record<string, string> = {};
    if (photos)
      for (const s of this.people) {
        const b = s.photo ? await this.blob(s.id) : undefined;
        if (b) pics[s.id] = await dataUrl(b);
      }
    const kv = Object.fromEntries([...this.kv].filter(([k]) => KNOWN.test(k)));
    return new Blob([JSON.stringify({ app: APP, version: 1, savedAt: new Date().toISOString(), profile: this.profile, people: this.people, photos: pics, kv, receipts: await this.receipts() })], { type: 'application/json' });
  }
  /** Replaces everything with what is in the file. */
  async restore(b: Backup) {
    const photos: [string, { type: string; data: ArrayBuffer }][] = [];
    for (const [id, u] of Object.entries(b.photos)) {
      const p = b.people.find((s) => s.id === id);
      if (!p) continue;
      const blob = await (await fetch(u)).blob();
      photos.push([id, { type: blob.type, data: await blob.arrayBuffer() }]);
    }
    const have = new Set(photos.map((p) => p[0]));
    b.people.forEach((s) => (s.photo = have.has(s.id)));
    for (const w of this.waiting.values()) clearTimeout(w.timer);
    this.waiting.clear();
    this.blobs.clear();
    this.mem = b.receipts;
    this.kv = new Map<string, unknown>([['profile', b.profile], ['people', b.people], ...Object.entries(b.kv)]);
    if (!this.db) for (const [id, p] of photos) this.blobs.set(id, new Blob([p.data], { type: p.type }));
    const ok = await this.write(['kv', 'photos', 'receipts'], (tx) => {
      const [kv, ph, rc] = ['kv', 'photos', 'receipts'].map((n) => tx.objectStore(n));
      for (const s of [kv, ph, rc]) s.clear();
      for (const [k, v] of this.kv) kv.put(v, k);
      for (const [id, p] of photos) ph.put(p, id);
      for (const r of b.receipts) rc.put(r);
    });
    if (ok) this.mem = [];
    await this.reload();
    return ok;
  }
}
export const dataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });
export interface Backup {
  savedAt: string;
  profile: Profile;
  people: Student[];
  photos: Record<string, string>;
  kv: Record<string, unknown>;
  receipts: AnyReceipt[];
}
export function readBackup(text: string): Backup {
  let j: any;
  try {
    j = JSON.parse(text);
  } catch {
    throw new Error('This is not a readable backup file.');
  }
  if (j?.app !== APP) throw new Error('This file is not a backup of the school tools.');
  if (j.version !== 1) throw new Error('This backup comes from a newer version of this tool. Reload the page and try again.');
  const obj = (x: any) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  return {
    savedAt: str(j.savedAt, 40),
    profile: cleanProfile(j.profile),
    people: cleanStudents(j.people),
    photos: Object.fromEntries(Object.entries(obj(j.photos)).filter(([, v]) => pic(v))) as Record<string, string>,
    kv: Object.fromEntries(Object.entries(obj(j.kv)).filter(([k]) => KNOWN.test(k))),
    receipts: (Array.isArray(j.receipts) ? j.receipts : []).filter((r: any) => r && typeof r === 'object' && str(r.id, 40) && str(r.no, 40)),
  };
}
/** When the last backup was saved. */
export const lastBackup = persisted<string>('school-backup', '');

/** A photo small enough to keep: at most 800 pixels on the long side. */
export async function smallPhoto(f: Blob): Promise<Blob> {
  const im = await loadImage(f);
  const k = Math.min(1, 800 / Math.max(im.naturalWidth, im.naturalHeight));
  const c = createCanvas(im.naturalWidth * k, im.naturalHeight * k);
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, 0, 0, c.width, c.height);
  if (im.src.startsWith('blob:')) URL.revokeObjectURL(im.src);
  const b = await canvasToBlob(c, 'image/jpeg', 0.86);
  c.width = c.height = 0;
  return b;
}

// ---------------------------------------------------------------------------
// Tables: pasted text, CSV and Excel
// ---------------------------------------------------------------------------
export function parseTable(t: string): string[][] {
  t = t.replace(/^\ufeff/, '').trim();
  if (!t) return [];
  // Rows copied from Excel or Sheets have tabs; commas in them belong to addresses, and quote marks may be part of a name.
  const tabs = t.split('\n', 10).some((l) => l.includes('\t'));
  const plain = tabs && t.includes('"') && !/(^|\t|\n)"[^\t]*"(?=\t|\r?\n|$)/.test(t);
  // One name in each line has no separator to find.
  if (!tabs && !/[,;|]/.test(t)) return t.split(/\r?\n/).map((l) => [l.trim()]).filter((r) => r[0]);
  const rows = Papa.parse<string[]>(t, { delimiter: tabs ? '\t' : '', ...(plain ? { quoteChar: '\u0001' } : {}) }).data;
  return rows.map((r) => r.map((c) => String(c ?? '').replace(/\s+/g, ' ').trim())).filter((r) => r.some(Boolean));
}
export async function fileTable(f: File): Promise<string[][]> {
  let rows: string[][];
  try {
    if (['xlsx', 'xls', 'ods'].includes(extName(f.name))) {
      const X = await import('xlsx');
      const book = X.read(await readBytes(f), { type: 'array', cellDates: true });
      const sheet = book.Sheets[book.SheetNames[0]];
      const raw = sheet ? (X.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: '' }) as unknown[][]) : [];
      // An hour later: dates from Excel can be a few seconds early.
      rows = raw.map((r) => r.map((c) => (c instanceof Date ? isoOf(new Date(+c + 36e5)) : String(c ?? '').replace(/\s+/g, ' ').trim()))).filter((r) => r.some(Boolean));
    } else rows = parseTable(await readText(f));
  } catch {
    throw new Error('This file could not be read. Save it as CSV and try again.');
  }
  if (!rows.length) throw new Error('This file has no rows.');
  return rows;
}
export const toTsv = (rows: (string | number | null | undefined)[][]) => rows.map((r) => r.map((c) => String(c ?? '').replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');
/** Column names of the files made on the Hindi page. The import knows them too. */
const HEAD_HI: Record<string, string> = {
  'Roll no': 'रोल नंबर', 'Admission no': 'प्रवेश संख्या', 'Employee no': 'कर्मचारी संख्या', Name: 'नाम', Father: 'पिता का नाम', Mother: 'माता का नाम', Class: 'कक्षा', Section: 'सेक्शन', 'Date of birth': 'जन्म तिथि', Phone: 'मोबाइल नंबर', Address: 'पता', 'Blood group': 'ब्लड ग्रुप', Post: 'पद', Department: 'विभाग',
  'Max marks': 'पूर्णांक', 'Days present': 'उपस्थित दिन', Remark: 'टिप्पणी', Marks: 'अंक', Students: 'छात्र', Staff: 'स्टाफ़',
  'Receipt no': 'रसीद नंबर', Date: 'तारीख', Months: 'महीने', Details: 'विवरण', Fees: 'फ़ीस', 'Late fee': 'विलंब शुल्क', Discount: 'छूट', 'Earlier due': 'पिछला बकाया', 'To pay': 'कुल देय', Paid: 'जमा', Balance: 'बकाया', 'Paid by': 'भुगतान', Reference: 'रेफ़रेंस', Note: 'नोट', Status: 'स्थिति', Cancelled: 'रद्द', Receipts: 'रसीदें', Days: 'दिन', 'Last receipt': 'आख़िरी रसीद',
  Cash: 'नकद', 'Bank transfer': 'बैंक ट्रांसफ़र', Cheque: 'चेक', Card: 'कार्ड', Present: 'उपस्थित', Absent: 'अनुपस्थित', Leave: 'छुट्टी', 'Half days': 'आधे दिन', 'Days counted': 'गिने गए दिन', Percent: 'प्रतिशत', Session: 'सत्र', Sun: 'रवि', Off: 'बंद',
};
export const local = <T>(rows: T[][]): T[][] => (typeof document !== 'undefined' && document.documentElement.lang.startsWith('hi') ? rows.map((r) => r.map((c) => (typeof c === 'string' && c in HEAD_HI ? (HEAD_HI[c] as T) : c))) : rows);
export interface Sheet {
  name: string;
  rows: (string | number | null | undefined)[][];
  widths?: number[];
}
export async function saveExcel(sheets: Sheet[], file: string) {
  const X = await import('xlsx');
  const book = X.utils.book_new();
  const used = new Set<string>();
  for (const s of sheets) {
    const ws = X.utils.aoa_to_sheet(local(s.rows).map((r) => r.map((c) => c ?? '')));
    if (s.widths) ws['!cols'] = s.widths.map((wch) => ({ wch }));
    let name = local([[s.name]])[0][0].replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 28) || 'Sheet';
    for (let i = 2; used.has(name.toLowerCase()); i++) name = `${name.slice(0, 25)} ${i}`;
    used.add(name.toLowerCase());
    X.utils.book_append_sheet(book, ws, name);
  }
  downloadBlob(new Blob([X.write(book, { type: 'array', bookType: 'xlsx' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), file + '.xlsx');
}
export const saveCsv = (rows: (string | number | null | undefined)[][], file: string) =>
  downloadBlob(new Blob(['\ufeff' + Papa.unparse(local(rows).map((r) => r.map((c) => c ?? '')))], { type: 'text/csv;charset=utf-8' }), file + '.csv');

// ---------------------------------------------------------------------------
// List of students from a table
// ---------------------------------------------------------------------------
const NAMES: Record<TextKey, string[]> = {
  roll: ['roll no', 'roll', 'roll number', 'rollno', 'r no', 'rno', 'रोल नंबर', 'रोल नं', 'रोल', 'अनुक्रमांक', 'क्रमांक'],
  adm: ['admission no', 'adm no', 'admission number', 'admission', 'adm', 'admn no', 'admno', 's r no', 'srn', 'scholar no', 'scholar number', 'gr no', 'reg no', 'registration no', 'enrolment no', 'enrollment no', 'student id', 'id', 'employee no', 'employee number', 'employee code', 'emp no', 'emp id', 'emp code', 'staff no', 'प्रवेश संख्या', 'प्रवेश क्रमांक', 'दाखिला नंबर', 'पंजीकरण संख्या', 'कर्मचारी संख्या', 'एडमिशन नंबर'],
  name: ['name', 'student name', 'name of student', 'student', 'students name', 'name of the student', 'full name', 'pupil name', 'candidate name', 'staff name', 'employee name', 'teacher name', 'नाम', 'छात्र का नाम', 'विद्यार्थी का नाम', 'छात्र छात्रा का नाम', 'कर्मचारी का नाम'],
  father: ['father', 'father name', 'fathers name', 'father s name', 'name of father', 'guardian', 'guardian name', 'parent name', 'parents name', 'पिता', 'पिता का नाम', 'अभिभावक', 'अभिभावक का नाम'],
  mother: ['mother', 'mother name', 'mothers name', 'mother s name', 'name of mother', 'माता', 'माता का नाम'],
  cls: ['class', 'std', 'standard', 'grade', 'course', 'batch', 'post', 'designation', 'role', 'कक्षा', 'क्लास', 'पद', 'बैच'],
  sec: ['section', 'sec', 'division', 'div', 'department', 'dept', 'सेक्शन', 'वर्ग', 'अनुभाग', 'विभाग'],
  dob: ['date of birth', 'dob', 'birth date', 'd o b', 'birthday', 'जन्म तिथि', 'जन्मतिथि', 'जन्म तारीख'],
  phone: ['phone', 'mobile', 'mobile no', 'mobile number', 'phone no', 'phone number', 'contact', 'contact no', 'contact number', 'whatsapp', 'whatsapp no', 'फ़ोन', 'फोन', 'मोबाइल', 'मोबाइल नंबर', 'फोन नंबर', 'फ़ोन नंबर'],
  address: ['address', 'residence', 'full address', 'residential address', 'village', 'पता', 'गांव', 'गाँव'],
  blood: ['blood group', 'blood', 'bg', 'ब्लड ग्रुप', 'रक्त समूह'],
};
export const plainHead = (s: string) => s.toLowerCase().replace(/\(.*?\)|[.:_*'’`/#-]/g, ' ').replace(/\s+/g, ' ').trim();
/** Which column holds what. The better known name wins when two columns fit. */
export function headOf(r: string[]): (TextKey | null)[] {
  const m = r.map((c) => (Object.keys(NAMES) as TextKey[]).find((k) => NAMES[k].includes(plainHead(c))) ?? null);
  return m.map((k, i) => {
    if (!k) return null;
    const same = m.flatMap((x, j) => (x === k ? [j] : []));
    const best = [...same].sort((a, b) => NAMES[k].indexOf(plainHead(r[a])) - NAMES[k].indexOf(plainHead(r[b])) || a - b)[0];
    return i === best ? k : null;
  });
}
export const STUDENT_HEAD = ['Roll no', 'Admission no', 'Name', 'Father', 'Mother', 'Class', 'Section', 'Date of birth', 'Phone', 'Address', 'Blood group'];
export const STAFF_HEAD = ['Employee no', 'Name', 'Post', 'Department', 'Date of birth', 'Phone', 'Address', 'Blood group'];
const isTotal = (t: string) => /^((grand |sub ?)?total|कुल|योग|कुल योग)$/i.test(t);
/** "8-A", "VIII A" and "8A" in the class column hold the section too. */
function split(c: string): [string, string] {
  c = c.replace(/^(class|std|कक्षा)\s*/i, '').trim();
  const m = /^(\d{1,2})(?:st|nd|rd|th)?[\s\-–/(]*([A-H])\)?$/i.exec(c) ?? /^([ivx]{1,4}|nursery|lkg|ukg|kg)[\s\-–/(]+([A-H])\)?$/i.exec(c);
  return m ? [m[1], m[2].toUpperCase()] : [c.replace(/^(\d{1,2})(st|nd|rd|th)$/i, '$1'), ''];
}
export function studentsFrom(rows: string[][], o: { kind: Kind; cls: string; sec: string; number: boolean }): { list: Student[]; unused: string[]; problems: string[] } {
  if (!rows.length) throw new Error('Paste a list or choose a file.');
  let at = rows.slice(0, 10).findIndex((r) => headOf(r).includes('name'));
  let map: (TextKey | null)[];
  let head: string[] = [];
  if (at < 0) {
    // Only names, one in each line, need no column names.
    if (rows.some((r) => r.filter(Boolean).length > 1)) throw new Error('The first line needs column names, at least "Name".');
    map = ['name'];
    rows = rows.map((r) => [r.find(Boolean) ?? '']);
  } else {
    head = rows[at];
    map = headOf(head);
  }
  const body = rows.slice(at + 1);
  if (body.length > 3000) throw new Error('Up to 3,000 rows can be read at a time.');
  const problems: string[] = [];
  const taken = new Map<string, string>();
  const list = body.flatMap((r, i): Student[] => {
    const s = nobody(o.kind);
    map.forEach((k, c) => k && (s[k] = str((r[c] ?? '').trim(), 300).replace(/\|/g, '/')));
    const line = `Line ${at + 2 + i}`;
    if (!s.name || isTotal(s.name)) {
      if (!s.name) problems.push(`${line} has no name and was left out.`);
      return [];
    }
    if (o.kind === 's') {
      if (!map.includes('sec') || !s.sec) {
        const [c, x] = split(s.cls);
        s.cls = c;
        s.sec = x || s.sec;
      } else s.cls = split(s.cls)[0] || s.cls;
    }
    s.cls ||= o.cls.trim().replace(/\|/g, '/');
    s.sec ||= o.sec.trim().replace(/\|/g, '/');
    if (s.dob) {
      const d = readDate(s.dob);
      if (d) s.dob = d;
      else problems.push(`${line}: "${s.dob}" is not a date.`);
    }
    // Excel cuts the zero or writes 9.8E+09.
    if (/^\d(\.\d+)?e\+\d+$/i.test(s.phone)) problems.push(`${line}: the phone number was shortened by Excel. Widen the column and copy again.`);
    if (/^\d+\.0$/.test(s.roll)) s.roll = s.roll.slice(0, -2);
    // Two people with one number would become one person in the list.
    const no = latin(s.adm).trim().toLowerCase();
    const other = no && taken.get(no);
    if (other && !same(other, s.name)) problems.push(`${line}: number ${s.adm} already belongs to ${other}, so ${s.name} is added without it.`), (s.adm = '');
    else if (no) taken.set(no, s.name);
    return [s];
  });
  if (!list.length) throw new Error('No names were found under the column names.');
  if (o.kind === 's' && o.number && !list.some((s) => s.roll)) {
    const n = new Map<string, number>();
    for (const s of list) {
      const k = className(s);
      n.set(k, (n.get(k) ?? 0) + 1);
      s.roll = String(n.get(k));
    }
  }
  return { list, unused: head.filter((c, i) => c && !map[i] && !/^(s|sl|sr|serial)( no)?$/.test(plainHead(c))), problems };
}
const same = (a: string, b: string) => latin(a).trim().toLowerCase().replace(/\s+/g, ' ') === latin(b).trim().toLowerCase().replace(/\s+/g, ' ');
/** The person in the list that is meant: same admission number, or same name and class. */
export function findPerson(list: Student[], s: Student): Student | undefined {
  const own = list.filter((x) => x.kind === s.kind);
  if (s.adm) {
    const hit = own.find((x) => x.adm && same(x.adm, s.adm));
    if (hit) return hit;
  }
  return own.find((x) => same(x.name, s.name) && same(x.cls, s.cls) && same(x.sec, s.sec) && (!s.adm || !x.adm) && (!s.roll || !x.roll || same(x.roll, s.roll)));
}
export function mergePeople(have: Student[], add: Student[]): { added: number; updated: number } {
  let added = 0;
  let updated = 0;
  for (const s of add) {
    const x = findPerson(have, s);
    if (x) {
      for (const k of TEXT_KEYS) if (s[k]) x[k] = s[k];
      updated++;
    } else {
      have.push(s);
      added++;
    }
  }
  return { added, updated };
}
export const peopleRows = (list: Student[], kind: Kind): string[][] =>
  kind === 't'
    ? [STAFF_HEAD, ...list.map((s) => [s.adm, s.name, s.cls, s.sec, showDate(s.dob), s.phone, s.address, s.blood])]
    : [STUDENT_HEAD, ...list.map((s) => [s.roll, s.adm, s.name, s.father, s.mother, s.cls, s.sec, showDate(s.dob), s.phone, s.address, s.blood])];

/** Photos by file name: admission number, roll number or name. */
export function matchPhotos(files: File[], list: Student[]): { hits: [File, Student][]; rest: File[] } {
  const bare = (t: string) => latin(t).toLowerCase().normalize('NFC').replace(/[\s_\-./\\()]+/g, '');
  const zero = (t: string) => bare(t).replace(/^0+(?=\d)/, '');
  const hits: [File, Student][] = [];
  const rest: File[] = [];
  for (const f of files) {
    const t = f.name.replace(/\.[^.]+$/, '');
    const one = (fn: (s: Student) => boolean) => {
      const m = list.filter(fn);
      return m.length === 1 ? m[0] : undefined;
    };
    const s = one((x) => !!x.adm && bare(x.adm) === bare(t)) ?? one((x) => !!x.adm && zero(x.adm) === zero(t)) ?? one((x) => !!x.roll && zero(x.roll) === zero(t)) ?? one((x) => bare(x.name) === bare(t));
    if (s && !hits.some((h) => h[1] === s)) hits.push([f, s]);
    else rest.push(f);
  }
  return { hits, rest };
}

// ---------------------------------------------------------------------------
// Sample shown until the user has a list
// ---------------------------------------------------------------------------
export const demoProfile = (hi: boolean): Profile => ({
  ...noProfile(),
  name: hi ? 'सनराइज़ पब्लिक स्कूल' : 'Sunrise Public School',
  address: hi ? 'स्टेशन रोड, कानपुर 208001' : 'Station Road, Kanpur 208001',
  phone: '98765 43210',
  code: '',
});
const DEMO: [string, string, string, string, string, string, string][] = [
  ['Aarav Sharma', 'Rakesh Sharma', 'Sunita Sharma', 'आरव शर्मा', 'राकेश शर्मा', 'सुनीता शर्मा', '2013-05-14'],
  ['Ananya Verma', 'Amit Verma', 'Pooja Verma', 'अनन्या वर्मा', 'अमित वर्मा', 'पूजा वर्मा', '2013-08-02'],
  ['Faizan Khan', 'Imran Khan', 'Shabana Khan', 'फ़ैज़ान ख़ान', 'इमरान ख़ान', 'शबाना ख़ान', '2013-01-27'],
  ['Gurpreet Singh', 'Harjeet Singh', 'Manjeet Kaur', 'गुरप्रीत सिंह', 'हरजीत सिंह', 'मनजीत कौर', '2012-11-19'],
  ['Ishita Yadav', 'Suresh Yadav', 'Rekha Yadav', 'इशिता यादव', 'सुरेश यादव', 'रेखा यादव', '2013-03-08'],
  ['Kabir Das', 'Mohan Das', 'Lata Das', 'कबीर दास', 'मोहन दास', 'लता दास', '2013-06-30'],
  ['Meera Iyer', 'Ramesh Iyer', 'Kavita Iyer', 'मीरा अय्यर', 'रमेश अय्यर', 'कविता अय्यर', '2013-09-21'],
  ['Rohan Gupta', 'Sanjay Gupta', 'Neha Gupta', 'रोहन गुप्ता', 'संजय गुप्ता', 'नेहा गुप्ता', '2013-02-11'],
];
export const demoPeople = (hi: boolean, kind: Kind = 's'): Student[] =>
  kind === 't'
    ? [['Priya Mishra', 'Maths Teacher', 'प्रिया मिश्रा', 'गणित शिक्षिका'], ['Vikram Rao', 'Office Assistant', 'विक्रम राव', 'कार्यालय सहायक']].map((r, i) => ({ ...nobody('t'), id: `demo-t${i}`, adm: `EMP-${11 + i}`, name: hi ? r[2] : r[0], cls: hi ? r[3] : r[1], phone: '98765 43210', blood: i ? 'O+' : 'B+', dob: i ? '1985-07-03' : '1990-12-09', address: hi ? 'सिविल लाइंस, कानपुर' : 'Civil Lines, Kanpur' }))
    : DEMO.map((r, i) => ({
        ...nobody(), id: `demo-${i}`, roll: String(i + 1), adm: `2026-${101 + i}`, name: hi ? r[3] : r[0], father: hi ? r[4] : r[1], mother: hi ? r[5] : r[2], cls: '8', sec: 'A', dob: r[6], phone: '98765 43210',
        address: hi ? 'किदवई नगर, कानपुर' : 'Kidwai Nagar, Kanpur', blood: ['B+', 'O+', 'A+', 'AB+'][i % 4],
      }));
