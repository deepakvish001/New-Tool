/** Shop kit storage: IndexedDB on this device, mirrored in memory. Nothing leaves the browser. */
import { emptyData, cleanProfile, khataEntry, makeBill, type Bill, type Customer, type Entry, type Item, type PayMode, type Profile, type ShopData, type Totals } from './_kit-shop-core';

const DB = 'tn-shop-kit';
const TABLES = ['items', 'customers', 'entries', 'bills'] as const;
type Table = (typeof TABLES)[number];

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('kv');
      for (const t of TABLES) r.result.createObjectStore(t, { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('blocked'));
  });
}

export class ShopStore {
  data: ShopData = emptyData();
  /** ISO time of the last backup saved from this device. */
  lastBackup = '';
  private db: IDBDatabase | null = null;
  private bus: BroadcastChannel | null = null;
  /** Another tab changed the data. */
  stale = false;

  get saves() {
    return !!this.db;
  }
  static async load(): Promise<ShopStore> {
    const s = new ShopStore();
    try {
      await s.connect();
      await s.reload();
    } catch (e) {
      console.warn('Shop kit storage is not available', e);
      s.db = null;
    }
    s.listen();
    return s;
  }
  private async connect() {
    const db = await open();
    db.onversionchange = () => db.close();
    this.db = db;
  }
  /** Phones drop the database connection of a page left in the background, so connect again when that happened. */
  private async begin(mode: IDBTransactionMode): Promise<IDBTransaction> {
    try {
      return this.db!.transaction(['kv', ...TABLES], mode);
    } catch {
      try {
        await this.connect();
        return this.db!.transaction(['kv', ...TABLES], mode);
      } catch {
        throw new Error('This browser lost its connection to the saved data. Reload the page and try again.');
      }
    }
  }
  listen() {
    if (this.bus || typeof BroadcastChannel === 'undefined') return;
    this.bus = new BroadcastChannel(DB);
    this.bus.onmessage = () => (this.stale = true);
  }
  close() {
    this.bus?.close();
    this.bus = null;
  }

  async reload() {
    if (!this.db) return;
    const tx = await this.begin('readonly');
    const get = <T>(r: IDBRequest<T>) => new Promise<T>((res, rej) => ((r.onsuccess = () => res(r.result)), (r.onerror = () => rej(r.error))));
    const [profile, seq, sample, last, items, customers, entries, bills] = await Promise.all([
      ...['profile', 'seq', 'sample', 'lastBackup'].map((k) => get(tx.objectStore('kv').get(k))),
      ...TABLES.map((t) => get(tx.objectStore(t).getAll())),
    ] as Promise<any>[]);
    bills.sort((a: Bill, b: Bill) => a.at - b.at || a.seq - b.seq);
    items.sort((a: Item, b: Item) => a.name.localeCompare(b.name));
    this.data = { profile: cleanProfile(profile), seq: seq ?? {}, sample: !!sample, items, customers, entries, bills };
    this.lastBackup = last ?? '';
    this.stale = false;
  }

  /** Run one all-or-nothing write, then refresh the copy in memory. */
  private async write(fn: (tx: IDBTransaction) => void, memory: () => void): Promise<void> {
    if (this.db) {
      const tx = await this.begin('readwrite');
      await new Promise<void>((res, rej) => {
        tx.oncomplete = () => res();
        tx.onerror = tx.onabort = () => rej(new Error(tx.error?.name === 'QuotaExceededError' ? 'This device is out of storage, so the change was not saved.' : 'The change could not be saved on this device.'));
        fn(tx);
      });
      this.bus?.postMessage(1);
    }
    memory();
  }
  private upsert<T extends { id: string }>(table: Table, rows: T[]) {
    const list = this.data[table] as unknown as T[];
    const at = new Map(list.map((x, i) => [x.id, i]));
    for (const r of rows) {
      const i = at.get(r.id);
      if (i === undefined) list.push(r);
      else list[i] = r;
    }
  }

  saveProfile(p: Profile) {
    // In memory first: a slower, older write must never put an older profile back.
    this.data.profile = p;
    return this.write((tx) => tx.objectStore('kv').put(p, 'profile'), () => undefined);
  }
  /** Set the number the next bill gets. It cannot go back to a used one. */
  setNext(fy: string, next: number) {
    const seq = { ...this.data.seq, [fy]: next - 1 };
    return this.write((tx) => tx.objectStore('kv').put(seq, 'seq'), () => (this.data.seq = seq));
  }
  markBackup() {
    const t = new Date().toISOString();
    return this.write((tx) => tx.objectStore('kv').put(t, 'lastBackup'), () => (this.lastBackup = t));
  }
  putItems(rows: Item[]) {
    return this.write(
      (tx) => rows.forEach((r) => tx.objectStore('items').put(r)),
      () => {
        this.upsert('items', rows);
        this.data.items.sort((a, b) => a.name.localeCompare(b.name));
      },
    );
  }
  deleteItem(id: string) {
    return this.write((tx) => tx.objectStore('items').delete(id), () => (this.data.items = this.data.items.filter((i) => i.id !== id)));
  }
  putKhata(customers: Customer[], entries: Entry[]) {
    return this.write(
      (tx) => {
        customers.forEach((c) => tx.objectStore('customers').put(c));
        entries.forEach((e) => tx.objectStore('entries').put(e));
      },
      () => {
        this.upsert('customers', customers);
        this.upsert('entries', entries);
      },
    );
  }
  deleteEntry(id: string) {
    return this.write((tx) => tx.objectStore('entries').delete(id), () => (this.data.entries = this.data.entries.filter((e) => e.id !== id)));
  }
  deleteCustomer(id: string) {
    const gone = this.data.entries.filter((e) => e.custId === id);
    return this.write(
      (tx) => {
        tx.objectStore('customers').delete(id);
        gone.forEach((e) => tx.objectStore('entries').delete(e.id));
      },
      () => {
        this.data.customers = this.data.customers.filter((c) => c.id !== id);
        this.data.entries = this.data.entries.filter((e) => e.custId !== id);
      },
    );
  }

  /** Give the bill its number and save it together with its khata entry. The number is read inside the write, so two open tabs never share one. */
  async saveBill(t: Totals, o: { mode: PayMode; paid: number; customer: Bill['customer'] }, newCustomer: Customer | null): Promise<Bill> {
    let bill!: Bill;
    let entry: Entry | null = null;
    let seq = this.data.seq;
    const build = (used: Record<string, number>) => {
      bill = makeBill({ profile: this.data.profile, seq: used }, t, { ...o, at: Date.now() });
      entry = bill.credit ? khataEntry(bill) : null;
      seq = { ...used, [bill.fy]: bill.seq };
    };
    await this.write(
      (tx) => {
        const kv = tx.objectStore('kv');
        const r = kv.get('seq');
        r.onsuccess = () => {
          build(r.result ?? {});
          kv.put(seq, 'seq');
          tx.objectStore('bills').put(bill);
          if (newCustomer) tx.objectStore('customers').put(newCustomer);
          if (entry) tx.objectStore('entries').put(entry);
        };
      },
      () => {
        if (!bill) build(this.data.seq);
        this.data.seq = seq;
        this.data.bills.push(bill);
        if (newCustomer) this.upsert('customers', [newCustomer]);
        if (entry) this.data.entries.push(entry);
      },
    );
    // Ask the browser not to clear this site when the device runs low on space.
    if (this.db && !this.data.sample) void navigator.storage?.persist?.().catch(() => undefined);
    return bill;
  }
  /** The number stays in the series; the amounts and the khata entry no longer count. */
  async cancelBill(id: string) {
    const old = this.data.bills.find((b) => b.id === id);
    if (!old) return;
    const b = { ...old, cancelled: true };
    const gone = this.data.entries.filter((e) => e.billId === id);
    await this.write(
      (tx) => {
        tx.objectStore('bills').put(b);
        gone.forEach((e) => tx.objectStore('entries').delete(e.id));
      },
      () => {
        this.upsert('bills', [b]);
        this.data.entries = this.data.entries.filter((e) => e.billId !== id);
      },
    );
  }

  replaceAll(d: ShopData, lastBackup = '') {
    const { profile, seq, sample } = d;
    return this.write(
      (tx) => {
        const kv = tx.objectStore('kv');
        kv.clear();
        kv.put(profile, 'profile');
        kv.put(seq, 'seq');
        kv.put(sample, 'sample');
        kv.put(lastBackup, 'lastBackup');
        for (const t of TABLES) {
          const s = tx.objectStore(t);
          s.clear();
          for (const r of d[t]) s.put(r);
        }
      },
      () => {
        this.data = { profile, seq, sample, items: [...d.items].sort((a, b) => a.name.localeCompare(b.name)), customers: [...d.customers], entries: [...d.entries], bills: [...d.bills].sort((a, b) => a.at - b.at || a.seq - b.seq) };
        this.lastBackup = lastBackup;
      },
    );
  }
  erase() {
    return this.replaceAll(emptyData());
  }
}
