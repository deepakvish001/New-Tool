/**
 * Shop kit: data shapes, money maths and text/CSV formats.
 * Money is always whole paise, quantities are thousandths, GST rates are basis points (5% = 500),
 * so no total ever depends on floating point rounding.
 */
import { validateGSTIN, STATES } from '../india/_validators';
import { VPA_RE } from '../india/_upi';
import { gs1Check } from '../utilities/barcode';
import { isoDate, parseISODate } from '../utilities/_kit';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------
export type GstMode = 'none' | 'regular' | 'composition';
export type PayMode = 'cash' | 'upi' | 'card';
export type Paper = '58' | '80' | 'a4';

export interface Profile {
  name: string;
  address: string;
  phone: string;
  gstMode: GstMode;
  gstin: string;
  upi: string;
  logo: string;
  footer: string;
  prefix: string;
  roundOff: boolean;
  paper: Paper;
}
export interface Item {
  id: string;
  name: string;
  price: number;
  mrp: number;
  unit: string;
  gst: number;
  incl: boolean;
  barcode: string;
  hsn: string;
}
export interface Line {
  itemId: string;
  name: string;
  qty: number;
  unit: string;
  rate: number;
  gst: number;
  incl: boolean;
  hsn: string;
}
export interface BilledLine extends Line {
  /** Line price with GST, before discount. */
  full: number;
  /** After discount. taxable + 2 × half = net */
  net: number;
  taxable: number;
  half: number;
}
export interface Totals {
  lines: BilledLine[];
  sub: number;
  discount: number;
  taxable: number;
  cgst: number;
  sgst: number;
  net: number;
  round: number;
  total: number;
}
export interface Bill extends Totals {
  id: string;
  no: string;
  seq: number;
  fy: string;
  at: number;
  date: string;
  title: string;
  gst: boolean;
  shop: Pick<Profile, 'name' | 'address' | 'phone' | 'gstin' | 'upi' | 'gstMode'>;
  customer: { id: string; name: string; phone: string };
  pays: Record<PayMode, number>;
  credit: number;
  cancelled: boolean;
}
export interface Customer {
  id: string;
  name: string;
  phone: string;
}
export interface Entry {
  id: string;
  custId: string;
  kind: 'credit' | 'payment';
  amount: number;
  date: string;
  at: number;
  mode: PayMode;
  note: string;
  billId: string;
}
export interface ShopData {
  profile: Profile;
  items: Item[];
  customers: Customer[];
  entries: Entry[];
  bills: Bill[];
  /** Last used serial per financial year. */
  seq: Record<string, number>;
  sample: boolean;
}

export const emptyProfile = (): Profile => ({
  name: '',
  address: '',
  phone: '',
  gstMode: 'none',
  gstin: '',
  upi: '',
  logo: '',
  footer: 'Thank you. Please visit again.',
  prefix: 'B',
  roundOff: true,
  paper: '58',
});
export const emptyData = (): ShopData => ({ profile: emptyProfile(), items: [], customers: [], entries: [], bills: [], seq: {}, sample: false });

export const UNITS = ['pc', 'kg', 'g', 'L', 'ml', 'pkt', 'box', 'doz', 'm', 'set', 'job'];
export const GST_BP = [0, 500, 1800, 4000, 25, 150, 300, 1200, 2800];
export const GST_OPTIONS = GST_BP.map((bp, i) => ({ value: String(bp), label: `${bp / 100}%`, group: i < 4 ? 'Main rates' : 'Other rates' }));
export const PAY_LABEL: Record<PayMode, string> = { cash: 'Cash', upi: 'UPI', card: 'Card' };

export function uid(): string {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------
export const MAX_PAISE = 100_000_000_00; // ₹10 crore per value
const MAX_MILLI = 100_000_000; // 1,00,000 units: any line still fits an exact whole number

/** a × b ÷ c rounded half up, exact for whole numbers ≥ 0. */
export function mulDiv(a: number, b: number, c: number): number {
  const n = BigInt(a) * BigInt(b);
  const d = BigInt(c);
  return Number((n * 2n + d) / (d * 2n));
}

function parseFixed(raw: string, decimals: number, max: number): number | null {
  const s = raw.replace(/[₹,\s]/g, '').replace(/^rs\.?/i, '').replace(/\/-$/, '');
  const m = /^(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (!m[1] && !m[2])) return null;
  const frac = m[2] ?? '';
  if (frac.slice(decimals).replace(/0/g, '')) return null;
  const v = Number((m[1] || '0') + frac.slice(0, decimals).padEnd(decimals, '0'));
  return v <= max ? v : null;
}
/** "1,234.50" → 123450. Null when it is not an amount with at most 2 decimals. */
export const parseMoney = (s: string) => parseFixed(s, 2, MAX_PAISE);
/** "1.25" → 1250 */
export const parseQty = (s: string) => parseFixed(s, 3, MAX_MILLI);
/** "2.5" (percent) → 250 */
export const parsePct = (s: string) => parseFixed(s.replace(/%/g, ''), 2, 10000);

const group = (n: number) => n.toLocaleString('en-IN');
/** 123450 → "1,234.50" */
export function amount(p: number): string {
  const a = Math.abs(p);
  return `${p < 0 ? '-' : ''}${group(Math.floor(a / 100))}.${String(a % 100).padStart(2, '0')}`;
}
/** ₹ with paise only when there are any. */
export function rupees(p: number): string {
  const a = Math.abs(p);
  return `${p < 0 ? '-' : ''}₹${a % 100 ? amount(a) : group(a / 100)}`;
}
/** Value for an input box or CSV cell: "1234.50" or "1234". */
export function plain(p: number): string {
  const a = Math.abs(p);
  return `${p < 0 ? '-' : ''}${Math.floor(a / 100)}${a % 100 ? '.' + String(a % 100).padStart(2, '0') : ''}`;
}
export const qtyText = (q: number) => String(q / 1000);

// ---------------------------------------------------------------------------
// Bill maths
// ---------------------------------------------------------------------------
/** Share an amount over weights so the parts add up exactly (largest remainder). */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!sum || !total) return weights.map(() => 0);
  const parts = weights.map((w, i) => {
    const n = BigInt(total) * BigInt(w);
    return { i, v: Number(n / BigInt(sum)), r: n % BigInt(sum) };
  });
  let left = total - parts.reduce((a, p) => a + p.v, 0);
  for (const p of [...parts].sort((a, b) => (a.r === b.r ? a.i - b.i : a.r > b.r ? -1 : 1))) {
    if (left <= 0) break;
    p.v++;
    left--;
  }
  return parts.map((p) => p.v);
}

export interface Discount {
  type: 'amt' | 'pct';
  /** Paise, or basis points for a percentage. */
  value: number;
}
/**
 * The discount comes off the price the customer pays, then GST is worked back out of what is left.
 * CGST and SGST are each rounded to the paisa, so they are always equal and always add up.
 */
export function computeBill(lines: Line[], o: { gst: boolean; discount: Discount; roundOff: boolean }): Totals {
  const quoted = lines.map((l) => mulDiv(l.qty, l.rate, 1000));
  const fulls = lines.map((l, i) => (o.gst && !l.incl ? quoted[i] + 2 * mulDiv(quoted[i], l.gst, 20000) : quoted[i]));
  const sub = fulls.reduce((a, b) => a + b, 0);
  const discount = Math.min(sub, o.discount.type === 'pct' ? mulDiv(sub, Math.min(10000, o.discount.value), 10000) : o.discount.value);
  const cut = allocate(discount, fulls);
  const out = lines.map((l, i): BilledLine => {
    const net = fulls[i] - cut[i];
    const bp = o.gst ? l.gst : 0;
    const half = !bp ? 0 : !l.incl && !cut[i] ? (net - quoted[i]) / 2 : mulDiv(net, bp, 2 * (10000 + bp));
    return { ...l, gst: bp, full: fulls[i], net, half, taxable: net - 2 * half };
  });
  const sum = (k: 'taxable' | 'half' | 'net') => out.reduce((a, l) => a + l[k], 0);
  const net = sum('net');
  const total = o.roundOff ? mulDiv(net, 1, 100) * 100 : net;
  return { lines: out, sub, discount, taxable: sum('taxable'), cgst: sum('half'), sgst: sum('half'), net, round: total - net, total };
}
/** GST per rate, for the bill's tax table and the day report. */
export function taxByRate(lines: BilledLine[]): { gst: number; taxable: number; half: number }[] {
  const m = new Map<number, { gst: number; taxable: number; half: number }>();
  for (const l of lines) {
    const e = m.get(l.gst) ?? { gst: l.gst, taxable: 0, half: 0 };
    e.taxable += l.taxable;
    e.half += l.half;
    m.set(l.gst, e);
  }
  return [...m.values()].sort((a, b) => a.gst - b.gst);
}
/** Arithmetic check used by the files screen. */
export const billAddsUp = (b: Bill) =>
  b.taxable + b.cgst + b.sgst === b.net && b.net + b.round === b.total && b.sub - b.discount === b.net && b.pays.cash + b.pays.upi + b.pays.card + b.credit === b.total;

/** What is still to be paid by scanning: the UPI part, or the part put on khata. */
export const scanAmount = (b: Pick<Bill, 'pays' | 'credit' | 'cancelled'>) => (b.cancelled ? 0 : b.pays.upi || b.credit);

export const gstinOk = (s: string) => validateGSTIN(s).valid;
export const upiOk = (s: string) => VPA_RE.test(s.trim());
/** GST may only be charged by a regular taxpayer with a GSTIN. */
export const chargesGst = (p: Profile) => p.gstMode === 'regular' && gstinOk(p.gstin);
export function gstinProblem(s: string): string {
  const v = validateGSTIN(s);
  if (v.valid) return '';
  if (!v.normalized) return 'Enter your 15-character GSTIN.';
  if (v.normalized.length !== 15) return `A GSTIN has 15 characters, this has ${v.normalized.length}.`;
  const bad = v.checks.find((c) => !c.ok)?.label ?? '';
  if (/state code/.test(bad)) return 'The first two digits are not a state code.';
  if (/PAN/.test(bad)) return 'Characters 3 to 12 should be a PAN, like ABCDE1234F.';
  if (/^Check digit/.test(bad)) return 'The last character does not match the rest. Look for a typing mistake.';
  return 'This is not the format of a GSTIN. Look for a typing mistake.';
}
export const stateOf = (gstin: string) => STATES[gstin.slice(0, 2)] ?? '';
export function billTitle(p: Profile, t: Totals): string {
  if (p.gstMode === 'composition') return 'BILL OF SUPPLY';
  if (!chargesGst(p)) return 'BILL';
  const taxed = t.lines.some((l) => l.gst > 0);
  const exempt = t.lines.some((l) => !l.gst);
  return taxed && exempt ? 'INVOICE-CUM-BILL OF SUPPLY' : taxed ? 'TAX INVOICE' : 'BILL OF SUPPLY';
}

// ---------------------------------------------------------------------------
// Dates and bill numbers
// ---------------------------------------------------------------------------
export function fyOf(date: string): string {
  const y = Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < 4 ? 1 : 0);
  return `${String(y % 100).padStart(2, '0')}-${String((y + 1) % 100).padStart(2, '0')}`;
}
/** At most 16 characters, as GST rules ask. */
export const billNo = (prefix: string, fy: string, seq: number) => `${prefix ? prefix + '/' : ''}${fy}/${String(seq).padStart(4, '0')}`;
export const niceDate = (iso: string) => parseISODate(iso)?.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) ?? iso;
export const niceTime = (at: number) => new Date(at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, ' ');
/** 2026-04-05, 5/4/2026 and 05-04-26 (day first) → ISO. */
export function parseDate(raw: string): string | null {
  const s = raw.trim();
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
  let y: number, mo: number, d: number;
  if (m) [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  else {
    m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(s);
    if (!m) return null;
    [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (y < 100) y += 2000;
  }
  const t = new Date(y, mo - 1, d);
  return t.getFullYear() === y && t.getMonth() === mo - 1 && t.getDate() === d ? isoDate(t) : null;
}

// ---------------------------------------------------------------------------
// Phone, barcode, khata
// ---------------------------------------------------------------------------
/** Digits for a wa.me link, or '' when the number is not usable. */
export function waNumber(phone: string): string {
  const d = phone.replace(/\D/g, '').replace(/^0+/, '');
  if (/^[6-9]\d{9}$/.test(d)) return '91' + d;
  if (/^91[6-9]\d{9}$/.test(d)) return d;
  return /^\s*(\+|00)/.test(phone) && d.length >= 8 && d.length <= 15 ? d : '';
}
export const waLink = (phone: string, text: string) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;
const phoneKey = (p: string) => p.replace(/\D/g, '').slice(-10);
const nameKey = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

export function findCustomer(list: Customer[], name: string, phone: string): Customer | undefined {
  const pk = phoneKey(phone);
  const nk = nameKey(name);
  if (pk) {
    const hit = list.find((c) => phoneKey(c.phone) === pk && (!nk || nameKey(c.name) === nk));
    if (hit) return hit;
  }
  return nk ? list.find((c) => nameKey(c.name) === nk && (!pk || !phoneKey(c.phone))) : undefined;
}
export function balances(entries: Entry[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of entries) m.set(e.custId, (m.get(e.custId) ?? 0) + (e.kind === 'credit' ? e.amount : -e.amount));
  return m;
}
export const byDate = (a: { date: string; at: number }, b: { date: string; at: number }) => (a.date === b.date ? a.at - b.at : a.date < b.date ? -1 : 1);

export function barcodeKind(code: string): 'EAN13' | 'EAN8' | 'UPC' | 'CODE128' {
  if (/^\d+$/.test(code)) {
    const good = gs1Check(code.slice(0, -1)) === Number(code.slice(-1));
    if (good && code.length === 13) return 'EAN13';
    if (good && code.length === 12) return 'UPC';
    if (good && code.length === 8) return 'EAN8';
  }
  return 'CODE128';
}
/** Scanners read a 12-digit UPC as 13 digits with a zero in front, or the other way round. */
export const sameCode = (a: string, b: string) => !!a && (a === b || (/^\d{12,13}$/.test(a) && /^\d{12,13}$/.test(b) && a.padStart(13, '0') === b.padStart(13, '0')));
export function barcodeProblem(code: string): string {
  if (/^\d+(\.\d+)?E\+?\d+$/i.test(code)) return 'A spreadsheet has shortened this barcode. Format the column as text and export again.';
  if (!/^[\x20-\x7e]*$/.test(code)) return 'Use only English letters, digits and signs in a barcode.';
  if (code.length > 24) return 'Use at most 24 characters in a barcode.';
  return '';
}
/** EAN-13 codes that start with 20 are reserved for use inside a shop. */
export function nextShopCode(items: Item[]): string {
  let n = 0;
  for (const i of items) if (/^20\d{11}$/.test(i.barcode)) n = Math.max(n, Number(i.barcode.slice(2, 12)));
  const body = '20' + String(n + 1).padStart(10, '0');
  return body + gs1Check(body);
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------
export function billText(b: Bill): string {
  const out = [`*${b.shop.name || 'Bill'}*`, `Bill ${b.no}, ${niceDate(b.date)}`, ''];
  for (const l of b.lines) out.push(`${l.name}: ${qtyText(l.qty)} ${l.unit} x ${rupees(l.rate)}${b.gst && l.gst && !l.incl ? ' + GST' : ''} = ${rupees(l.full)}`);
  out.push('');
  if (b.discount) out.push(`Discount: -${rupees(b.discount)}`);
  if (b.gst && b.cgst) out.push(`GST in this bill: ${rupees(b.cgst + b.sgst)} (CGST ${amount(b.cgst)} + SGST ${amount(b.sgst)})`);
  out.push(`*Total: ${rupees(b.total)}*`);
  if (b.credit) out.push(`On khata: ${rupees(b.credit)}`);
  if (scanAmount(b) && b.shop.upi) out.push(`Pay by UPI: ${b.shop.upi}`);
  if (b.shop.gstin && b.shop.gstMode !== 'none') out.push(`GSTIN: ${b.shop.gstin}`);
  if (b.cancelled) out.push('This bill is cancelled.');
  return out.join('\n');
}
export type Lang = 'hinglish' | 'hi' | 'en';
export function reminderText(lang: Lang, c: Customer, bal: number, p: Profile): string {
  const amt = rupees(bal);
  const shop = p.name || (lang === 'hi' ? 'हमारी दुकान' : 'our shop');
  const upi = upiOk(p.upi) ? p.upi : '';
  if (lang === 'hi') return `नमस्ते ${c.name} जी,\n${shop} पर आपका ${amt} बाकी है। कृपया सुविधा से भुगतान कर दें।${upi ? `\nUPI: ${upi}` : ''}\nधन्यवाद।`;
  if (lang === 'en') return `Hello ${c.name},\nYour balance at ${shop} is ${amt}. Please pay when it is convenient.${upi ? `\nUPI: ${upi}` : ''}\nThank you.`;
  return `Namaste ${c.name} ji,\n${shop} par aapka ${amt} baaki hai. Aap suvidha se payment kar dijiye.${upi ? `\nUPI: ${upi}` : ''}\nDhanyavaad.`;
}

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------
/** Text cells that a spreadsheet could run as a formula get a leading apostrophe (removed on import). */
const safe = (s: string) => (/^[=+\-@\t]/.test(s) ? `'${s}` : s);
const unsafe = (s: string) => s.trim().replace(/^'(?=[=+\-@])/, '');
export function toCsv(rows: string[][]): string {
  return '\ufeff' + rows.map((r) => r.map((c) => (/[",\r\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\r\n') + '\r\n';
}
export async function readCsv(text: string): Promise<Record<string, string>[]> {
  const Papa = (await import('papaparse')).default;
  const res = Papa.parse<Record<string, string>>(text.replace(/^\ufeff/, ''), { header: true, skipEmptyLines: 'greedy', transformHeader: (x) => x.trim().toLowerCase().replace(/[^a-z]+/g, ' ').trim() });
  return res.data;
}
const pick = (r: Record<string, string>, names: string[]) => {
  for (const n of names) if (typeof r[n] === 'string' && r[n].trim()) return unsafe(r[n]);
  return '';
};

export const itemsCsv = (items: Item[]) =>
  toCsv([
    ['name', 'price', 'mrp', 'unit', 'gst percent', 'price includes gst', 'barcode', 'hsn'],
    ...items.map((i) => [safe(i.name), plain(i.price), i.mrp ? plain(i.mrp) : '', safe(i.unit), String(i.gst / 100), i.incl ? 'yes' : 'no', safe(i.barcode), safe(i.hsn)]),
  ]);

export interface ItemImport {
  add: Item[];
  update: Item[];
  bad: string[];
}
export async function parseItemsCsv(text: string, have: Item[]): Promise<ItemImport> {
  const rows = await readCsv(text);
  if (!rows.length) throw new Error('No rows found. The first line must hold the column names, such as name, price, barcode.');
  const cols = Object.keys(rows[0]);
  const NAME = ['name', 'item', 'item name', 'product', 'product name', 'description'];
  const PRICE = ['price', 'rate', 'selling price', 'sale price', 'amount', 'mrp'];
  if (!cols.some((c) => NAME.includes(c)) || !cols.some((c) => PRICE.includes(c))) throw new Error('This file needs at least a "name" and a "price" column.');
  const out: ItemImport = { add: [], update: [], bad: [] };
  const pool = have.map((i) => ({ ...i }));
  rows.forEach((r, n) => {
    const where = `Row ${n + 2}`;
    const name = pick(r, NAME).slice(0, 80);
    const price = parseMoney(pick(r, PRICE));
    if (!name) return out.bad.push(`${where}: no item name`);
    if (price === null) return out.bad.push(`${where}: price of "${name}" is not a number`);
    const gstRaw = pick(r, ['gst percent', 'gst', 'gst rate', 'tax', 'tax rate', 'tax percent']);
    const gst = gstRaw ? parsePct(gstRaw) : 0;
    if (gst === null || !GST_BP.includes(gst)) return out.bad.push(`${where}: "${gstRaw}" is not a GST rate`);
    const barcode = pick(r, ['barcode', 'ean', 'code', 'sku', 'upc']);
    const problem = barcodeProblem(barcode);
    if (problem) return out.bad.push(`${where}: ${problem}`);
    const incl = pick(r, ['price includes gst', 'includes gst', 'gst included', 'incl', 'inclusive']);
    const hit = pool.find((i) => (barcode && i.barcode === barcode) || nameKey(i.name) === nameKey(name));
    const item: Item = {
      id: hit?.id ?? uid(),
      name,
      price,
      mrp: parseMoney(pick(r, ['mrp'])) ?? 0,
      unit: pick(r, ['unit', 'uom']).slice(0, 8) || hit?.unit || 'pc',
      gst: gstRaw || !hit ? gst : hit.gst,
      incl: incl ? !/^(no|n|false|0|exclusive|excl)$/i.test(incl) : (hit?.incl ?? true),
      barcode: barcode || hit?.barcode || '',
      hsn: pick(r, ['hsn', 'hsn code', 'hsn sac', 'sac']).slice(0, 8) || hit?.hsn || '',
    };
    if (hit) {
      Object.assign(hit, item);
      const list = have.some((i) => i.id === hit.id) ? out.update : out.add;
      const at = list.findIndex((i) => i.id === hit.id);
      if (at >= 0) list[at] = item;
      else list.push(item);
    } else {
      pool.push(item);
      out.add.push(item);
    }
  });
  return out;
}

export function khataCsv(customers: Customer[], entries: Entry[]): string {
  const rows = [['customer', 'phone', 'date', 'type', 'amount', 'paid by', 'note', 'entry id']];
  const by = new Map<string, Entry[]>();
  for (const e of entries) by.set(e.custId, [...(by.get(e.custId) ?? []), e]);
  for (const c of customers) {
    const list = (by.get(c.id) ?? []).sort(byDate);
    if (!list.length) rows.push([safe(c.name), safe(c.phone), '', '', '', '', '', '']);
    for (const e of list) rows.push([safe(c.name), safe(c.phone), e.date, e.kind === 'credit' ? 'udhaar' : 'payment', plain(e.amount), e.kind === 'payment' ? e.mode : '', safe(e.note), e.id]);
  }
  return toCsv(rows);
}
export interface KhataImport {
  customers: Customer[];
  entries: Entry[];
  known: number;
  bad: string[];
}
export async function parseKhataCsv(text: string, data: ShopData): Promise<KhataImport> {
  const rows = await readCsv(text);
  if (!rows.length) throw new Error('No rows found. The first line must hold the column names: customer, phone, date, type, amount, note.');
  const NAME = ['customer', 'customer name', 'name', 'party'];
  if (!Object.keys(rows[0]).some((c) => NAME.includes(c))) throw new Error('This file needs a "customer" column.');
  const out: KhataImport = { customers: [], entries: [], known: 0, bad: [] };
  const ids = new Set(data.entries.map((e) => e.id));
  rows.forEach((r, n) => {
    const where = `Row ${n + 2}`;
    const name = pick(r, NAME).slice(0, 60);
    const phone = pick(r, ['phone', 'mobile', 'mobile number', 'phone number']).slice(0, 20);
    if (!name) return out.bad.push(`${where}: no customer name`);
    const rawType = pick(r, ['type', 'entry']).toLowerCase();
    const rawAmount = pick(r, ['amount', 'balance', 'due']);
    let entry: Omit<Entry, 'custId'> | null = null;
    if (rawAmount || rawType) {
      const amt = parseMoney(rawAmount);
      if (!amt) return out.bad.push(`${where}: "${rawAmount}" is not an amount`);
      const kind = !rawType || /^(udhaa?r|credit|gave|you gave|due|baaki)$/.test(rawType) ? 'credit' : /^(payment|paid|jama|got|you got|received)$/.test(rawType) ? 'payment' : null;
      if (!kind) return out.bad.push(`${where}: type "${rawType}" should be udhaar or payment`);
      const rawDate = pick(r, ['date']);
      const date = rawDate ? parseDate(rawDate) : isoDate(new Date());
      if (!date) return out.bad.push(`${where}: date "${rawDate}" is not clear, use 2026-04-25 or 25/04/2026`);
      const id = pick(r, ['entry id']);
      if (id && ids.has(id)) {
        out.known++;
        return;
      }
      const mode = pick(r, ['paid by', 'mode']).toLowerCase();
      entry = { id: /^[0-9a-f]{24}$/.test(id) ? id : uid(), kind, amount: amt, date, at: Date.now() + n, mode: mode === 'upi' || mode === 'card' ? mode : 'cash', note: pick(r, ['note', 'remarks', 'description']).slice(0, 80), billId: '' };
    }
    let c = findCustomer([...data.customers, ...out.customers], name, phone);
    if (!c) {
      c = { id: uid(), name, phone };
      out.customers.push(c);
    }
    if (entry) {
      ids.add(entry.id);
      out.entries.push({ ...entry, custId: c.id });
    }
  });
  return out;
}

export function salesCsv(bills: Bill[]): string {
  const m = (p: number) => (p / 100).toFixed(2);
  return toCsv([
    ['bill no', 'date', 'time', 'type', 'customer', 'phone', 'items', 'discount', 'taxable value', 'cgst', 'sgst', 'round off', 'total', 'cash', 'upi', 'card', 'udhaar', 'status'],
    ...bills.map((b) => [
      safe(b.no), b.date, niceTime(b.at), b.title, safe(b.customer.name), safe(b.customer.phone), safe(b.lines.map((l) => `${l.name} x ${qtyText(l.qty)}`).join('; ')),
      m(b.discount), m(b.taxable), m(b.cgst), m(b.sgst), m(b.round), m(b.total), m(b.pays.cash), m(b.pays.upi), m(b.pays.card), m(b.credit), b.cancelled ? 'cancelled' : 'ok',
    ]),
  ]);
}

// ---------------------------------------------------------------------------
// Backup file
// ---------------------------------------------------------------------------
export const BACKUP_APP = 'tuloza-shop-kit';
export const toBackup = (d: ShopData) => JSON.stringify({ app: BACKUP_APP, version: 1, savedAt: new Date().toISOString(), ...d });

const S = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
const N = (v: unknown) => (typeof v === 'number' && Number.isSafeInteger(v) ? v : 0);
const P = (v: unknown) => Math.max(0, N(v));
const ID = (v: unknown) => (typeof v === 'string' && /^[\w-]{1,64}$/.test(v) ? v : '');
const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const arr = (v: unknown): any[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const day = (v: unknown) => (typeof v === 'string' && parseISODate(v) ? v : '');

export function cleanProfile(p: any): Profile {
  const e = emptyProfile();
  if (!p || typeof p !== 'object') return e;
  return {
    name: S(p.name, 60), address: S(p.address), phone: S(p.phone, 40), gstMode: oneOf(p.gstMode, ['none', 'regular', 'composition'], 'none'), gstin: S(p.gstin, 20), upi: S(p.upi, 100),
    logo: typeof p.logo === 'string' && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p.logo) && p.logo.length < 2_000_000 ? p.logo : '',
    footer: typeof p.footer === 'string' ? S(p.footer) : e.footer, prefix: S(p.prefix, 4).replace(/[^A-Za-z0-9-]/g, ''), roundOff: p.roundOff !== false, paper: oneOf(p.paper, ['58', '80', 'a4'], '58'),
  };
}
const cleanLine = (l: any): Line => ({ itemId: ID(l.itemId), name: S(l.name, 80), qty: P(l.qty), unit: S(l.unit, 8), rate: P(l.rate), gst: Math.min(10000, P(l.gst)), incl: l.incl !== false, hsn: S(l.hsn, 8) });

/** Read a backup file. Everything in it is checked field by field, so a damaged or edited file cannot break the page. */
export function parseBackup(text: string): ShopData & { savedAt: string } {
  let j: any;
  try {
    j = JSON.parse(text);
  } catch {
    throw new Error('This is not a readable backup file.');
  }
  if (j?.app !== BACKUP_APP) throw new Error('This file is not a Shop Kit backup.');
  if (j.version !== 1) throw new Error('This backup comes from a newer version of Shop Kit. Reload the page and try again.');
  const profile = cleanProfile(j.profile);
  const customers = arr(j.customers).map((c): Customer => ({ id: ID(c.id), name: S(c.name, 60), phone: S(c.phone, 20) })).filter((c) => c.id && c.name);
  const known = new Set(customers.map((c) => c.id));
  const bills = arr(j.bills).map((b): Bill => ({
    ...{ sub: P(b.sub), discount: P(b.discount), taxable: P(b.taxable), cgst: P(b.cgst), sgst: P(b.sgst), net: P(b.net), round: N(b.round), total: P(b.total) },
    lines: arr(b.lines).map((l) => ({ ...cleanLine(l), full: P(l.full), net: P(l.net), taxable: P(l.taxable), half: P(l.half) })),
    id: ID(b.id), no: S(b.no, 20), seq: P(b.seq), fy: S(b.fy, 5), at: P(b.at), date: day(b.date), title: S(b.title, 40), gst: b.gst === true,
    shop: (({ name, address, phone, gstin, upi, gstMode }) => ({ name, address, phone, gstin, upi, gstMode }))(cleanProfile(b.shop)),
    customer: { id: ID(b.customer?.id), name: S(b.customer?.name, 60), phone: S(b.customer?.phone, 20) },
    pays: { cash: P(b.pays?.cash), upi: P(b.pays?.upi), card: P(b.pays?.card) }, credit: P(b.credit), cancelled: b.cancelled === true,
  })).filter((b) => b.id && b.no && b.date);
  const seq: Record<string, number> = {};
  for (const b of bills) seq[b.fy] = Math.max(seq[b.fy] ?? 0, b.seq);
  if (j.seq && typeof j.seq === 'object') for (const [k, v] of Object.entries(j.seq)) if (/^\d\d-\d\d$/.test(k)) seq[k] = Math.max(seq[k] ?? 0, P(v));
  return {
    profile,
    items: arr(j.items).map((i): Item => ({ id: ID(i.id), name: S(i.name, 80), price: P(i.price), mrp: P(i.mrp), unit: S(i.unit, 8), gst: Math.min(10000, P(i.gst)), incl: i.incl !== false, barcode: S(i.barcode, 24), hsn: S(i.hsn, 8) })).filter((i) => i.id && i.name),
    customers,
    entries: arr(j.entries).map((e): Entry => ({ id: ID(e.id), custId: ID(e.custId), kind: oneOf(e.kind, ['credit', 'payment'], 'credit'), amount: P(e.amount), date: day(e.date), at: P(e.at), mode: oneOf(e.mode, ['cash', 'upi', 'card'], 'cash'), note: S(e.note, 80), billId: ID(e.billId) })).filter((e) => e.id && e.date && known.has(e.custId)),
    bills,
    seq,
    sample: j.sample === true,
    savedAt: S(j.savedAt, 30),
  };
}

// ---------------------------------------------------------------------------
// Sample shop
// ---------------------------------------------------------------------------
export function sampleData(): ShopData {
  const d = emptyData();
  d.sample = true;
  Object.assign(d.profile, { name: 'Anand Kirana Store', address: '14, Station Road, Dadar West\nMumbai 400028', phone: '98200 00000', gstMode: 'regular', gstin: '27AAPFU0939F1ZV', upi: 'sample@example' } satisfies Partial<Profile>);
  const it = (name: string, price: number, unit: string, gst: number, hsn: string, mrp = 0): Item => ({ id: uid(), name, price, mrp, unit, gst, incl: true, barcode: '', hsn });
  for (const i of [
    it('Toor dal', 16800, 'kg', 0, '0713'), it('Basmati rice', 12400, 'kg', 0, '1006'), it('Sunflower oil 1 L', 15900, 'pc', 500, '1512', 17500), it('Tea 250 g', 14000, 'pkt', 500, '0902', 15000),
    it('Bath soap', 3800, 'pc', 500, '3401', 4000), it('Detergent 1 kg', 11200, 'pkt', 1800, '3402', 12000), it('Biscuit packet', 1000, 'pc', 500, '1905'), it('Notebook 180 pages', 6000, 'pc', 0, '4820'),
  ]) {
    i.barcode = nextShopCode(d.items);
    d.items.push(i);
  }
  const names: [string, string][] = [['Ramesh Patil', '98200 11111'], ['Sunita Joshi', '98200 22222'], ['Imran Shaikh', '98200 33333']];
  d.customers = names.map(([name, phone]) => ({ id: uid(), name, phone }));
  const now = new Date();
  const ago = (n: number) => isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n));
  const en = (c: number, kind: Entry['kind'], amt: number, n: number, note: string): Entry => ({ id: uid(), custId: d.customers[c].id, kind, amount: amt, date: ago(n), at: now.getTime() - n * 864e5, mode: 'cash', note, billId: '' });
  d.entries = [en(0, 'credit', 84000, 12, 'Monthly ration'), en(0, 'payment', 50000, 5, ''), en(1, 'credit', 26500, 3, 'Oil and soap'), en(2, 'credit', 12000, 9, ''), en(2, 'payment', 12000, 2, '')];
  const mk = (sel: [number, number][], mode: PayMode | 'credit', disc: number, cust: number, mins: number) => {
    const t = computeBill(sel.map(([i, q]) => ({ ...toLine(d.items[i]), qty: q })), { gst: true, discount: { type: 'amt', value: disc }, roundOff: true });
    d.bills.push(makeBill(d, t, { mode: mode === 'credit' ? 'cash' : mode, paid: mode === 'credit' ? 0 : t.total, customer: cust < 0 ? { id: '', name: '', phone: '' } : d.customers[cust], at: Math.max(now.getTime() - mins * 60000, new Date(now).setHours(0, 0, 0, 0)) }));
    const b = d.bills[d.bills.length - 1];
    d.seq[b.fy] = b.seq;
    if (b.credit) d.entries.push(khataEntry(b));
  };
  mk([[0, 1000], [2, 1000], [6, 4000]], 'cash', 0, -1, 150);
  mk([[1, 2500], [3, 1000], [5, 1000]], 'upi', 1000, 0, 95);
  mk([[4, 3000], [7, 2000]], 'credit', 0, 1, 40);
  return d;
}
export const toLine = (i: Item): Line => ({ itemId: i.id, name: i.name, qty: 1000, unit: i.unit, rate: i.price, gst: i.gst, incl: i.incl, hsn: i.hsn });

export function makeBill(d: Pick<ShopData, 'profile' | 'seq'>, t: Totals, o: { mode: PayMode; paid: number; customer: Bill['customer']; at: number }): Bill {
  const { name, address, phone, gstin, upi, gstMode } = d.profile;
  const date = isoDate(new Date(o.at));
  const fy = fyOf(date);
  const seq = (d.seq[fy] ?? 0) + 1;
  const paid = Math.min(o.paid, t.total);
  return {
    ...t,
    id: uid(), no: billNo(d.profile.prefix, fy, seq), seq, fy, at: o.at, date, title: billTitle(d.profile, t), gst: chargesGst(d.profile),
    shop: { name, address, phone, gstin: gstMode === 'none' ? '' : validateGSTIN(gstin).normalized, upi: upiOk(upi) ? upi.trim() : '', gstMode },
    customer: { id: o.customer.id, name: o.customer.name, phone: o.customer.phone },
    pays: { cash: 0, upi: 0, card: 0, [o.mode]: paid },
    credit: t.total - paid,
    cancelled: false,
  };
}
export const khataEntry = (b: Bill): Entry => ({ id: uid(), custId: b.customer.id, kind: 'credit', amount: b.credit, date: b.date, at: b.at, mode: 'cash', note: `Bill ${b.no}`, billId: b.id });
