/**
 * Business document engine: one editor + live preview + real PDF export (jsPDF + autotable),
 * configured per document type (invoice, receipt, quote, bill, PO, credit note, expense report, packing slip…).
 */
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  button,
  input,
  textarea,
  select,
  checkbox,
  colorInput,
  field,
  setChildren,
  notice,
  toast,
  persisted,
  pickFiles,
  loadImage,
  downloadBlob,
  debounce,
  busy,
  segmented,
  numberInput,
} from '../../lib/ui';
import { CURRENCIES, injectStyle, todayISO, parseISODate } from '../utilities/_kit';
import { rowsEditor, type Row, type RowCol } from '../utilities/_rows';
import { amountInWords, CURRENCY_WORDS } from '../utilities/_words';
import { needsShaping, pictureText } from '../pdf/_textpic';
// Unicode-capable fonts (Latin Extended, Greek, Cyrillic), only fetched when text needs them.
import liberationRegularUrl from 'pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf?url';
import liberationBoldUrl from 'pdfjs-dist/standard_fonts/LiberationSans-Bold.ttf?url';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type ItemMode = 'standard' | 'hours' | 'expense' | 'packing';
export interface Variant {
  slug: string;
  title: string;
  prefix: string;
  numberLabel?: string;
  fromLabel: string;
  toLabel: string;
  shipTo?: 'always' | 'optional' | 'never';
  shipLabel?: string;
  dateLabel?: string;
  dueLabel?: string | null;
  dueDays?: number;
  refLabel?: string | null;
  refDefault?: string;
  refOptions?: string[];
  items: ItemMode;
  totalLabel: string;
  paidLabel?: string | null; // e.g. "Amount paid" (invoice) → balance due
  balanceLabel?: string;
  stamp?: string; // e.g. "PAID"
  notes?: string;
  terms?: string;
  notesLabel?: string;
  signatureLabel?: string;
  signatureDefault?: boolean;
  defaultCurrency?: string;
  words?: boolean;
  footnote?: string;
  fileBase: string;
  showPayment?: boolean;
}

interface Party {
  name: string;
  address: string;
  email: string;
  phone: string;
  taxId: string;
  website?: string;
}
interface Company extends Party {
  logo: string;
  color: string;
  currency: string;
  payment: string;
  page: 'a4' | 'letter';
  remember: boolean;
}
interface Draft {
  number: string;
  date: string;
  due: string;
  ref: string;
  to: Party;
  ship: Party;
  showShip: boolean;
  items: Row[];
  taxMode: 'none' | 'total' | 'line';
  taxLabel: string;
  taxRate: number;
  discount: number;
  discountType: 'pct' | 'amt';
  shipping: number;
  paid: number;
  notes: string;
  terms: string;
  words: boolean;
  signature: string;
  defaultRate: number;
}

const emptyParty = (): Party => ({ name: '', address: '', email: '', phone: '', taxId: '' });
const num = (v: any) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

injectStyle(
  'doc',
  `
.ub-doc{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:14px;align-items:start}
@media (max-width:1100px){.ub-doc{grid-template-columns:minmax(0,1fr)}}
.ub-docprev{position:sticky;top:76px}
.ub-paperwrap{background:var(--surface-3);border-radius:var(--radius);padding:14px;overflow:hidden}
.ub-paperscale{transform-origin:top left}
.ub-paper{width:794px;min-height:1050px;background:#fff;color:#1f2330;box-shadow:0 2px 12px rgba(0,0,0,.18);padding:48px 52px;font:13px/1.45 Helvetica,Arial,sans-serif;box-sizing:border-box;position:relative}
.ub-paper h1{font-size:28px;margin:0;letter-spacing:.02em;font-weight:700}
.ub-paper .muted{color:#6b7080}
.ub-paper .lbl{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:#8a8fa0;font-weight:700;margin-bottom:4px}
.ub-paper table{width:100%;border-collapse:collapse;margin-top:22px}
.ub-paper th{color:#fff;text-align:left;font-size:11px;padding:8px 8px;font-weight:700}
.ub-paper td{padding:7px 8px;border-bottom:1px solid #eceef3;vertical-align:top}
.ub-paper tr:nth-child(even) td{background:#f7f8fb}
.ub-paper .r{text-align:right}
.ub-paper .tot{margin-left:auto;width:300px;margin-top:14px}
.ub-paper .tot div{display:flex;justify-content:space-between;padding:4px 8px}
.ub-paper .tot .grand{color:#fff;font-weight:700;font-size:15px;border-radius:4px;margin-top:4px;padding:8px}
.ub-paper .stamp{position:absolute;top:40px;left:calc(50% - 60px);border:4px solid #16a34a;color:#16a34a;font-weight:800;font-size:30px;padding:4px 16px;transform:rotate(-14deg);border-radius:8px;opacity:.85;letter-spacing:.1em}
.ub-paper .sig{margin-top:46px;display:flex;justify-content:flex-end}
.ub-paper .sig div{border-top:1px solid #9aa0ae;width:220px;text-align:center;padding-top:6px;font-size:11px;color:#6b7080}
.ub-paper pre{font:inherit;white-space:pre-wrap;margin:0}
.ub-sect{display:flex;flex-direction:column;gap:10px}
.ub-docactions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ub-mobonly{display:none}
@media (max-width:1100px){.ub-mobonly{display:flex}}
`,
);

// ---------------------------------------------------------------------------
// Money formatting that works with standard PDF fonts
// ---------------------------------------------------------------------------
const PDF_SYMBOL: Record<string, string> = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', CNY: 'CN¥', INR: 'Rs.', CAD: 'CA$', AUD: 'A$', NZD: 'NZ$', SGD: 'S$', HKD: 'HK$' };
export function docMoney(n: number, code: string): string {
  const digits = CURRENCY_WORDS[code]?.digits ?? 2;
  const s = Math.abs(n).toLocaleString(code === 'INR' ? 'en-IN' : 'en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const sym = PDF_SYMBOL[code];
  const body = sym ? (sym.length > 1 && /[A-Za-z.]$/.test(sym) ? `${sym} ${s}` : `${sym}${s}`) : `${code} ${s}`;
  return (n < -0.0000001 ? '-' : '') + body;
}
const qtyFmt = (n: number) => (Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 3 }) : '');
function fmtDate(iso: string): string {
  const d = parseISODate(iso);
  return d ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
}

// ---------------------------------------------------------------------------
// Totals
// ---------------------------------------------------------------------------
export interface Totals {
  lines: { row: Row; amount: number; tax: number }[];
  subtotal: number;
  discount: number;
  tax: number;
  shipping: number;
  total: number;
  paid: number;
  balance: number;
  qty: number;
  shipped: number;
}
export function computeTotals(d: Pick<Draft, 'items' | 'taxMode' | 'taxRate' | 'discount' | 'discountType' | 'shipping' | 'paid'>, mode: ItemMode): Totals {
  const lines = d.items.map((row) => {
    const amount = mode === 'expense' ? num(row.rate) : mode === 'packing' ? 0 : num(row.qty) * num(row.rate);
    return { row, amount, tax: 0 };
  });
  const subtotal = lines.reduce((a, l) => a + l.amount, 0);
  const discount = mode === 'packing' ? 0 : d.discountType === 'pct' ? (subtotal * num(d.discount)) / 100 : Math.min(num(d.discount), subtotal);
  const factor = subtotal ? (subtotal - discount) / subtotal : 1;
  let tax = 0;
  if (d.taxMode === 'total') tax = ((subtotal - discount) * num(d.taxRate)) / 100;
  else if (d.taxMode === 'line')
    for (const l of lines) {
      l.tax = (l.amount * factor * num(l.row.tax)) / 100;
      tax += l.tax;
    }
  const shipping = mode === 'packing' ? 0 : num(d.shipping);
  const total = subtotal - discount + tax + shipping;
  const paid = num(d.paid);
  return {
    lines,
    subtotal,
    discount,
    tax,
    shipping,
    total,
    paid,
    balance: total - paid,
    qty: d.items.reduce((a, r) => a + num(r.qty), 0),
    shipped: d.items.reduce((a, r) => a + num(r.shipped), 0),
  };
}

// ---------------------------------------------------------------------------
// Fonts: use built-in Helvetica unless text needs more than Windows-1252
// ---------------------------------------------------------------------------
const CP1252_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const needsUnicode = (s: string) => [...s].some((ch) => {
  if (needsShaping(ch)) return false; // Hindi and similar scripts go into the PDF as pictures
  const c = ch.codePointAt(0)!;
  return !((c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || c === 10 || c === 13 || c === 9 || CP1252_EXTRA.includes(ch));
});
function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
let fontCache: Promise<[string, string]> | null = null;
async function loadUnicodeFont(): Promise<[string, string]> {
  fontCache ??= (async () => {
    const [a, b] = await Promise.all([fetch(liberationRegularUrl).then((r) => r.arrayBuffer()), fetch(liberationBoldUrl).then((r) => r.arrayBuffer())]);
    return [toBase64(a), toBase64(b)] as [string, string];
  })();
  return fontCache;
}

const hexRgb = (hex: string): [number, number, number] => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex) ?? ['', '6d', '5e', 'fc'];
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
};

// ---------------------------------------------------------------------------
// Table definition per item mode
// ---------------------------------------------------------------------------
function tableSpec(v: Variant, d: Draft, t: Totals, cur: string): { head: string[]; body: string[][]; right: number[] } {
  const lineTax = d.taxMode === 'line';
  switch (v.items) {
    case 'packing':
      return {
        head: ['#', 'Item', 'SKU', 'Ordered', 'Shipped'],
        body: d.items.map((r, i) => [String(i + 1), r.desc ?? '', r.sku ?? '', qtyFmt(num(r.qty)), qtyFmt(num(r.shipped))]),
        right: [3, 4],
      };
    case 'expense':
      return {
        head: ['Date', 'Category', 'Description', 'Amount'],
        body: t.lines.map((l) => [fmtDate(l.row.date), l.row.category ?? '', l.row.desc ?? '', docMoney(l.amount, cur)]),
        right: [3],
      };
    case 'hours':
      return {
        head: ['Date', 'Task', 'Hours', 'Rate', ...(lineTax ? [`${d.taxLabel} %`] : []), 'Amount'],
        body: t.lines.map((l) => [fmtDate(l.row.date), l.row.desc ?? '', qtyFmt(num(l.row.qty)), docMoney(num(l.row.rate), cur), ...(lineTax ? [qtyFmt(num(l.row.tax))] : []), docMoney(l.amount, cur)]),
        right: lineTax ? [2, 3, 4, 5] : [2, 3, 4],
      };
    default:
      return {
        head: ['#', 'Description', 'Qty', 'Unit price', ...(lineTax ? [`${d.taxLabel} %`] : []), 'Amount'],
        body: t.lines.map((l, i) => [String(i + 1), l.row.desc ?? '', qtyFmt(num(l.row.qty)), docMoney(num(l.row.rate), cur), ...(lineTax ? [qtyFmt(num(l.row.tax))] : []), docMoney(l.amount, cur)]),
        right: lineTax ? [2, 3, 4, 5] : [2, 3, 4],
      };
  }
}
function totalRows(v: Variant, d: Draft, t: Totals, cur: string): { label: string; value: string; grand?: boolean }[] {
  if (v.items === 'packing') return [{ label: 'Total items shipped', value: qtyFmt(t.shipped), grand: true }];
  const rows: { label: string; value: string; grand?: boolean }[] = [{ label: 'Subtotal', value: docMoney(t.subtotal, cur) }];
  if (t.discount) rows.push({ label: d.discountType === 'pct' ? `Discount (${qtyFmt(num(d.discount))}%)` : 'Discount', value: '-' + docMoney(t.discount, cur) });
  if (d.taxMode === 'total' && num(d.taxRate)) rows.push({ label: `${d.taxLabel || 'Tax'} (${qtyFmt(num(d.taxRate))}%)`, value: docMoney(t.tax, cur) });
  if (d.taxMode === 'line' && t.tax) rows.push({ label: d.taxLabel || 'Tax', value: docMoney(t.tax, cur) });
  if (t.shipping) rows.push({ label: 'Shipping', value: docMoney(t.shipping, cur) });
  rows.push({ label: v.totalLabel, value: docMoney(t.total, cur), grand: !v.paidLabel || !t.paid });
  if (v.paidLabel && t.paid) {
    rows.push({ label: v.paidLabel, value: '-' + docMoney(t.paid, cur) });
    rows.push({ label: v.balanceLabel ?? 'Balance due', value: docMoney(t.balance, cur), grand: true });
  }
  return rows;
}
const partyLines = (p: Party, taxLabel = 'Tax ID') =>
  [p.name, ...p.address.split('\n'), p.email, p.phone, p.website ?? '', p.taxId ? `${taxLabel}: ${p.taxId}` : ''].map((s) => s.trim()).filter(Boolean);

function metaRows(v: Variant, d: Draft): [string, string][] {
  const out: [string, string][] = [[v.numberLabel ?? 'Number', d.number]];
  if (d.date) out.push([v.dateLabel ?? 'Date', fmtDate(d.date)]);
  if (v.dueLabel && d.due) out.push([v.dueLabel, fmtDate(d.due)]);
  if (v.refLabel && d.ref.trim()) out.push([v.refLabel, d.ref.trim()]);
  return out;
}

// ---------------------------------------------------------------------------
// PDF
// ---------------------------------------------------------------------------
export async function buildPdf(v: Variant, co: Company, d: Draft): Promise<{ blob: Blob; warn?: string }> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ unit: 'pt', format: co.page === 'letter' ? 'letter' : 'a4' });
  const cur = co.currency;
  const t = computeTotals(d, v.items);
  const allText = JSON.stringify([co.name, co.address, co.email, co.phone, co.taxId, co.website, co.payment, d]);
  let font = 'helvetica';
  let warn: string | undefined;
  if (needsUnicode(allText)) {
    try {
      const [reg, bold] = await loadUnicodeFont();
      doc.addFileToVFS('LiberationSans-Regular.ttf', reg);
      doc.addFont('LiberationSans-Regular.ttf', 'LiberationSans', 'normal');
      doc.addFileToVFS('LiberationSans-Bold.ttf', bold);
      doc.addFont('LiberationSans-Bold.ttf', 'LiberationSans', 'bold');
      font = 'LiberationSans';
    } catch {
      warn = 'Some special characters may not appear correctly in the PDF.';
    }
  }
  if (font !== 'helvetica' || needsShaping(allText)) await pictureText(doc, allText);
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 42;
  const accent = hexRgb(co.color);
  const ink: [number, number, number] = [31, 35, 48];
  const muted: [number, number, number] = [107, 112, 128];
  const set = (size: number, style: 'normal' | 'bold' = 'normal', color = ink) => {
    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
  };

  // Header: logo or company name on the left; title + meta on the right
  let leftBottom = M;
  if (co.logo) {
    try {
      const img = await loadImage(co.logo);
      const maxW = 160;
      const maxH = 64;
      const s = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
      const lw = img.naturalWidth * s;
      const lh = img.naturalHeight * s;
      doc.addImage(co.logo, co.logo.startsWith('data:image/png') ? 'PNG' : 'JPEG', M, M - 6, lw, lh);
      leftBottom = M - 6 + lh;
    } catch {
      /* ignore broken logo */
    }
  } else if (co.name) {
    set(18, 'bold');
    doc.text(doc.splitTextToSize(co.name, W / 2 - M), M, M + 14);
    leftBottom = M + 22;
  }
  set(24, 'bold', accent);
  doc.text(v.title, W - M, M + 16, { align: 'right' });
  let y = M + 38;
  set(9.5);
  for (const [k, val] of metaRows(v, d)) {
    set(9.5, 'normal', muted);
    const vw = doc.getTextWidth(val);
    set(9.5, 'bold');
    doc.text(val, W - M - doc.getTextWidth(val), y);
    set(9.5, 'normal', muted);
    doc.text(k, W - M - Math.max(vw, 80) - 10, y, { align: 'right' });
    y += 14;
  }
  const headerBottom = Math.max(y, leftBottom + 10);

  // Party blocks
  const blocks: { label: string; lines: string[] }[] = [{ label: v.fromLabel, lines: partyLines({ ...co, website: co.website }) }];
  blocks.push({ label: v.toLabel, lines: partyLines(d.to) });
  if (v.shipTo === 'always' || (v.shipTo === 'optional' && d.showShip)) blocks.push({ label: v.shipLabel ?? 'Ship to', lines: partyLines(d.ship) });
  const colW = (W - 2 * M - (blocks.length - 1) * 16) / blocks.length;
  let by = headerBottom + 18;
  let maxBottom = by;
  blocks.forEach((b, i) => {
    const x = M + i * (colW + 16);
    set(8, 'bold', [138, 143, 160]);
    doc.text(b.label.toUpperCase(), x, by);
    let yy = by + 14;
    b.lines.forEach((ln, j) => {
      set(j === 0 ? 10.5 : 9.5, j === 0 ? 'bold' : 'normal', j === 0 ? ink : muted);
      const wrapped = doc.splitTextToSize(ln, colW) as string[];
      doc.text(wrapped, x, yy);
      yy += wrapped.length * (j === 0 ? 13 : 12);
    });
    if (!b.lines.length) {
      set(9.5, 'normal', muted);
      doc.text('—', x, yy);
      yy += 12;
    }
    maxBottom = Math.max(maxBottom, yy);
  });

  if (v.stamp) {
    doc.saveGraphicsState();
    set(26, 'bold', [22, 163, 74]);
    doc.setDrawColor(22, 163, 74);
    doc.setLineWidth(3);
    const sx = W / 2 - 60;
    const sy = M - 2;
    doc.roundedRect(sx, sy, 120, 40, 6, 6);
    doc.text(v.stamp, sx + 60, sy + 29, { align: 'center' });
    doc.restoreGraphicsState();
  }

  // Items table
  const spec = tableSpec(v, d, t, cur);
  const columnStyles: Record<number, any> = {};
  spec.right.forEach((c) => (columnStyles[c] = { halign: 'right' }));
  if (spec.head[0] === '#') columnStyles[0] = { cellWidth: 24, textColor: muted };
  if (v.items === 'expense' || v.items === 'hours') columnStyles[0] = { cellWidth: 72 };
  autoTable(doc, {
    startY: maxBottom + 14,
    head: [spec.head],
    body: spec.body.length ? spec.body : [spec.head.map((_, i) => (i === 1 ? 'No items' : ''))],
    margin: { left: M, right: M, bottom: 50 },
    theme: 'striped',
    styles: { font, fontSize: 9.5, cellPadding: { top: 6, bottom: 6, left: 6, right: 6 }, textColor: ink, lineColor: [236, 238, 243], overflow: 'linebreak' },
    headStyles: { fillColor: accent, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
    alternateRowStyles: { fillColor: [247, 248, 251] },
    columnStyles,
    didParseCell: (data) => {
      if (data.section === 'head' && spec.right.includes(data.column.index)) data.cell.styles.halign = 'right';
    },
  });
  y = (doc as any).lastAutoTable.finalY + 16;

  const ensure = (need: number) => {
    if (y + need > H - 56) {
      doc.addPage();
      y = M;
    }
  };

  // Totals box (right)
  const rows = totalRows(v, d, t, cur);
  const tw = 230;
  const tx = W - M - tw;
  ensure(rows.length * 20 + 10);
  const totalsTop = y;
  for (const r of rows) {
    if (r.grand) {
      doc.setFillColor(...accent);
      doc.roundedRect(tx, y - 2, tw, 24, 3, 3, 'F');
      set(11, 'bold', [255, 255, 255]);
      doc.text(r.label, tx + 8, y + 14);
      doc.text(r.value, W - M - 8, y + 14, { align: 'right' });
      y += 28;
    } else {
      set(9.5, 'normal', muted);
      doc.text(r.label, tx + 8, y + 10);
      set(9.5, 'normal');
      doc.text(r.value, W - M - 8, y + 10, { align: 'right' });
      y += 18;
    }
  }
  // Amount in words (left of totals)
  if (d.words && v.items !== 'packing') {
    const due = v.paidLabel && t.paid ? t.balance : t.total;
    try {
      const words = amountInWords(Math.abs(due).toFixed(CURRENCY_WORDS[cur]?.digits ?? 2), cur, { system: ['INR', 'PKR', 'NPR', 'BDT', 'LKR'].includes(cur) ? 'indian' : 'intl', only: true, case: 'title' });
      set(8, 'bold', [138, 143, 160]);
      doc.text('AMOUNT IN WORDS', M, totalsTop + 10);
      set(9.5, 'normal');
      doc.text(doc.splitTextToSize(words, tx - M - 20), M, totalsTop + 24);
    } catch {
      /* ignore */
    }
  }
  y += 10;

  // Notes, terms, payment details
  const sections: [string, string][] = [];
  if (v.showPayment !== false && co.payment.trim() && v.items !== 'packing') sections.push(['Payment details', co.payment.trim()]);
  if (d.notes.trim()) sections.push([v.notesLabel ?? 'Notes', d.notes.trim()]);
  if (d.terms.trim()) sections.push(['Terms & conditions', d.terms.trim()]);
  for (const [label, text] of sections) {
    set(9.5);
    const lines = doc.splitTextToSize(text, W - 2 * M) as string[];
    ensure(24 + lines.length * 12);
    set(8, 'bold', [138, 143, 160]);
    doc.text(label.toUpperCase(), M, y);
    set(9.5, 'normal');
    doc.text(lines, M, y + 14);
    y += 22 + lines.length * 12;
  }
  if (d.signature.trim() || v.signatureLabel) {
    ensure(70);
    y = Math.max(y + 30, y);
    doc.setDrawColor(154, 160, 174);
    doc.setLineWidth(0.8);
    doc.line(W - M - 200, y + 20, W - M, y + 20);
    set(9, 'normal', muted);
    const name = d.signature.trim() || v.signatureLabel || 'Authorized signature';
    doc.text(name, W - M - 100 - doc.getTextWidth(name) / 2, y + 34);
    if (d.signature.trim() && v.signatureLabel) doc.text(v.signatureLabel, W - M - 100, y + 46, { align: 'center' });
  }
  if (v.footnote) {
    ensure(20);
    set(8.5, 'normal', muted);
    doc.text(v.footnote, W / 2, H - 46, { align: 'center' });
  }
  // Footer on every page
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(236, 238, 243);
    doc.setLineWidth(0.8);
    doc.line(M, H - 34, W - M, H - 34);
    set(8, 'normal', muted);
    doc.text(`${v.title.charAt(0) + v.title.slice(1).toLowerCase()} ${d.number}`, M, H - 22);
    doc.text(`Page ${p} of ${pages}`, W - M, H - 22, { align: 'right' });
  }
  doc.setProperties({ title: `${v.title} ${d.number}`, subject: v.title, creator: 'Tuloza', author: co.name || 'Tuloza' });
  return { blob: doc.output('blob'), warn };
}

// ---------------------------------------------------------------------------
// HTML preview (mirrors the PDF layout)
// ---------------------------------------------------------------------------
function preview(v: Variant, co: Company, d: Draft): HTMLElement {
  const cur = co.currency;
  const t = computeTotals(d, v.items);
  const spec = tableSpec(v, d, t, cur);
  const accent = co.color;
  const party = (label: string, p: Party) =>
    h(
      'div',
      { style: 'flex:1;min-width:0' },
      h('div', { class: 'lbl' }, label),
      partyLines(p).length
        ? partyLines(p).map((ln, i) => h('div', { style: i === 0 ? 'font-weight:700;font-size:14px' : 'color:#6b7080' }, ln))
        : h('div', { class: 'muted' }, '—'),
    );
  const blocks = [party(v.fromLabel, co), party(v.toLabel, d.to)];
  if (v.shipTo === 'always' || (v.shipTo === 'optional' && d.showShip)) blocks.push(party(v.shipLabel ?? 'Ship to', d.ship));
  const rows = totalRows(v, d, t, cur);
  const due = v.paidLabel && t.paid ? t.balance : t.total;
  let words = '';
  if (d.words && v.items !== 'packing')
    try {
      words = amountInWords(Math.abs(due).toFixed(CURRENCY_WORDS[cur]?.digits ?? 2), cur, { system: ['INR', 'PKR', 'NPR', 'BDT', 'LKR'].includes(cur) ? 'indian' : 'intl', only: true, case: 'title' });
    } catch {
      words = '';
    }
  const sections: [string, string][] = [];
  if (v.showPayment !== false && co.payment.trim() && v.items !== 'packing') sections.push(['Payment details', co.payment.trim()]);
  if (d.notes.trim()) sections.push([v.notesLabel ?? 'Notes', d.notes.trim()]);
  if (d.terms.trim()) sections.push(['Terms & conditions', d.terms.trim()]);
  return h(
    'div',
    { class: 'ub-paper', 'data-no-translate': '1' },
    v.stamp ? h('div', { class: 'stamp' }, v.stamp) : null,
    h(
      'div',
      { style: 'display:flex;justify-content:space-between;gap:20px;align-items:flex-start' },
      h('div', null, co.logo ? h('img', { src: co.logo, alt: 'Logo', style: 'max-width:200px;max-height:80px' }) : h('div', { style: 'font-size:22px;font-weight:700' }, co.name || '')),
      h(
        'div',
        { style: 'text-align:right' },
        h('h1', { style: `color:${accent}` }, v.title),
        h(
          'div',
          { style: 'margin-top:8px;display:grid;grid-template-columns:auto auto;gap:2px 14px;justify-content:end;font-size:12px' },
          metaRows(v, d).flatMap(([k, val]) => [h('span', { class: 'muted' }, k), h('strong', null, val)]),
        ),
      ),
    ),
    h('div', { style: 'display:flex;gap:18px;margin-top:28px' }, blocks),
    h(
      'table',
      null,
      h('thead', null, h('tr', null, spec.head.map((x, i) => h('th', { class: spec.right.includes(i) ? 'r' : undefined, style: `background:${accent}` }, x)))),
      h(
        'tbody',
        null,
        spec.body.length
          ? spec.body.map((r) => h('tr', null, r.map((c, i) => h('td', { class: spec.right.includes(i) ? 'r' : undefined, style: i === 0 && spec.head[0] === '#' ? 'color:#8a8fa0;width:24px' : undefined }, c))))
          : h('tr', null, h('td', { colspan: spec.head.length, class: 'muted' }, 'No items yet')),
      ),
    ),
    h(
      'div',
      { style: 'display:flex;gap:20px;align-items:flex-start' },
      h('div', { style: 'flex:1;padding-top:16px' }, words ? [h('div', { class: 'lbl' }, 'Amount in words'), h('div', null, words)] : null),
      h('div', { class: 'tot' }, rows.map((r) => h('div', { class: r.grand ? 'grand' : '', style: r.grand ? `background:${accent}` : undefined }, h('span', { class: r.grand ? '' : 'muted' }, r.label), h('span', null, r.value)))),
    ),
    sections.map(([label, text]) => h('div', { style: 'margin-top:18px' }, h('div', { class: 'lbl' }, label), h('pre', null, text))),
    d.signature.trim() || v.signatureLabel ? h('div', { class: 'sig' }, h('div', null, d.signature.trim() || v.signatureLabel, d.signature.trim() && v.signatureLabel ? h('div', { style: 'border:0;width:auto;padding:0' }, v.signatureLabel) : null)) : null,
    v.footnote ? h('div', { class: 'muted', style: 'text-align:center;margin-top:30px;font-size:11px' }, v.footnote) : null,
  );
}

// ---------------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------------
const EXPENSE_CATS = ['Travel', 'Meals', 'Lodging', 'Transport', 'Fuel / mileage', 'Supplies', 'Software', 'Phone & internet', 'Client entertainment', 'Training', 'Other'];

function sampleItems(mode: ItemMode, today: string): Row[] {
  switch (mode) {
    case 'hours':
      return [
        { date: today, desc: 'Discovery workshop', qty: 3, rate: 85, tax: 0 },
        { date: today, desc: 'Wireframes and design', qty: 6.5, rate: 85, tax: 0 },
        { date: today, desc: 'Front-end development', qty: 12, rate: 85, tax: 0 },
      ];
    case 'expense':
      return [
        { date: today, category: 'Travel', desc: 'Flight to client site', rate: 320 },
        { date: today, category: 'Lodging', desc: 'Hotel, 2 nights', rate: 260 },
        { date: today, category: 'Meals', desc: 'Team dinner', rate: 84.5 },
      ];
    case 'packing':
      return [
        { desc: 'Ceramic mug, 350 ml', sku: 'MUG-350-WH', qty: 4, shipped: 4 },
        { desc: 'Notebook A5, dotted', sku: 'NB-A5-DOT', qty: 10, shipped: 8 },
      ];
    default:
      return [
        { desc: 'Website design', qty: 1, rate: 1200, tax: 0 },
        { desc: 'Hosting (12 months)', qty: 12, rate: 15, tax: 0 },
        { desc: 'Logo refresh', qty: 1, rate: 350, tax: 0 },
      ];
  }
}

export function documentTool(v: Variant, keep?: { co: Company; d: Draft; picked: string }): ToolMount {
  return (root) => {
    const blank: Company = {
      name: '',
      address: '',
      email: '',
      phone: '',
      taxId: '',
      website: '',
      logo: '',
      color: '#4f46e5',
      currency: '',
      payment: '',
      page: 'a4',
      remember: true,
    };
    const company = persisted<Company>('doc-company', blank);
    // The employee on an expense report is a person, not the business that sends the invoices.
    const person = v.items === 'expense';
    const { logo, color, currency, page } = company.get();
    const coStore = person ? persisted<Company>('doc-employee', { ...blank, logo, color, currency, page }) : company;
    // Only a currency the user chose is shared; a tool's own default (INR on bills) is not.
    let picked = keep?.picked ?? coStore.get().currency;
    /** Delete the saved details and every saved document made with them. Colour, paper and currency stay. */
    const forget = () => {
      const { color, page } = coStore.get();
      coStore.set({ ...blank, color, currency: picked, page, remember: false });
      try {
        for (const k of Object.keys(localStorage)) if (k.startsWith('tn:tool:doc-draft-') && k.endsWith('-expense-report') === person) localStorage.removeItem(k);
      } catch {
        /* storage is blocked, so nothing was saved */
      }
    };
    if (!coStore.get().remember) forget();
    const co: Company = keep?.co ?? { ...coStore.get() };
    if (!co.currency) co.currency = v.defaultCurrency ?? 'USD';
    if (!co.name && !co.address) {
      co.name = person ? 'Your Name' : 'Your Company Ltd';
      co.address = person ? '' : '123 Market Street\nSpringfield, 10001';
      co.email = person ? '' : 'billing@yourcompany.com';
    }
    const draftStore = persisted<Draft | null>(`doc-draft-${v.slug}`, null);
    const numStore = persisted<number>(`doc-num-${v.slug}`, 1);
    const today = todayISO();
    const fresh = (n: number): Draft => ({
      number: `${v.prefix}${String(n).padStart(4, '0')}`,
      date: today,
      due: v.dueLabel ? todayISO(v.dueDays ?? 14) : '',
      ref: v.refDefault ?? '',
      to: { name: v.items === 'expense' ? 'Finance Department' : 'Client Name', address: '45 Client Avenue\nMetro City', email: '', phone: '', taxId: '' },
      ship: emptyParty(),
      showShip: false,
      items: sampleItems(v.items, today),
      taxMode: v.items === 'packing' || v.items === 'expense' ? 'none' : 'total',
      taxLabel: co.currency === 'INR' ? 'GST' : ['GBP', 'EUR', 'AED'].includes(co.currency) ? 'VAT' : 'Tax',
      taxRate: v.items === 'packing' || v.items === 'expense' ? 0 : co.currency === 'INR' ? 18 : 10,
      discount: 0,
      discountType: 'pct',
      shipping: 0,
      paid: 0,
      notes: v.notes ?? '',
      terms: v.terms ?? '',
      words: v.words ?? co.currency === 'INR',
      signature: '',
      defaultRate: 85,
    });
    let d: Draft = keep?.d ?? { ...fresh(numStore.get()), ...(draftStore.get() ?? {}) };
    d.to = { ...emptyParty(), ...d.to };
    d.ship = { ...emptyParty(), ...d.ship };

    const previewBox = h('div', { class: 'ub-paperscale' });
    const paperWrap = h('div', { class: 'ub-paperwrap' }, previewBox);
    const msg = h('div');
    const save = () => {
      if (!co.remember) return;
      draftStore.set(d);
      coStore.set({ ...co, currency: picked });
    };
    const saveLater = debounce(save, 400);
    function refresh() {
      setChildren(previewBox, preview(v, co, d));
      fit();
      saveLater();
    }
    function fit() {
      const avail = paperWrap.clientWidth - 28;
      const s = Math.min(1, Math.max(0.3, avail / 794));
      previewBox.style.transform = `scale(${s})`;
      const paper = previewBox.firstElementChild as HTMLElement | null;
      paperWrap.style.height = paper ? `${paper.offsetHeight * s + 28}px` : '';
    }
    const ro = new ResizeObserver(() => fit());
    ro.observe(paperWrap);

    // --- small field helpers
    const txt = (label: string, get: () => string, setv: (x: string) => void, o: { area?: boolean; rows?: number; ph?: string; type?: string } = {}) =>
      field(
        label,
        o.area
          ? textarea({ value: get(), rows: o.rows ?? 3, placeholder: o.ph, onInput: (x) => (setv(x), refresh()) })
          : input({ value: get(), placeholder: o.ph, type: o.type, onInput: (x) => (setv(x), refresh()) }),
      );
    const partyForm = (p: Party, o: { website?: boolean; taxLabel?: string } = {}) =>
      h(
        'div',
        { class: 'ub-sect' },
        txt('Name', () => p.name, (x) => (p.name = x)),
        txt('Address', () => p.address, (x) => (p.address = x), { area: true, rows: 3 }),
        h('div', { class: 'tk-grid-2' }, txt('Email', () => p.email, (x) => (p.email = x), { type: 'email' }), txt('Phone', () => p.phone, (x) => (p.phone = x), { type: 'tel' })),
        h(
          'div',
          { class: o.website ? 'tk-grid-2' : '' },
          txt(o.taxLabel ?? 'Tax ID (VAT / GSTIN / EIN)', () => p.taxId, (x) => (p.taxId = x)),
          o.website ? txt('Website', () => p.website ?? '', (x) => (p.website = x)) : null,
        ),
      );

    // --- Document settings
    const curSel = select(CURRENCIES, {
      value: co.currency,
      onChange: (x) => {
        co.currency = picked = x;
        refresh();
      },
    });
    const logoInfo = h('span', { class: 'tk-hint' }, co.logo ? 'Logo added' : 'No logo');
    const logoBtn = button(co.logo ? 'Change logo' : 'Add logo', {
      size: 'sm',
      icon: 'image',
      onClick: async () => {
        const [f] = await pickFiles('image/png,image/jpeg,image/webp,image/svg+xml');
        if (!f) return;
        try {
          const img = await loadImage(f);
          const s = Math.min(1, 480 / img.naturalWidth, 200 / img.naturalHeight);
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * s));
          c.height = Math.max(1, Math.round(img.naturalHeight * s));
          c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
          co.logo = c.toDataURL('image/png');
          logoInfo.textContent = f.name;
          removeLogo.hidden = false;
          refresh();
        } catch (e: any) {
          toast(e.message, 'error');
        }
      },
    });
    const removeLogo = button('Remove', {
      size: 'sm',
      variant: 'ghost',
      icon: 'x',
      onClick: () => {
        co.logo = '';
        logoInfo.textContent = 'No logo';
        removeLogo.hidden = true;
        refresh();
      },
    });
    removeLogo.hidden = !co.logo;
    const docPanel = panel(
      'Document',
      h(
        'div',
        { class: 'ub-sect' },
        h('div', { class: 'tk-grid-2' }, txt('Number', () => d.number, (x) => (d.number = x)), txt(v.dateLabel ?? 'Date', () => d.date, (x) => (d.date = x), { type: 'date' })),
        v.dueLabel || v.refLabel
          ? h(
              'div',
              { class: 'tk-grid-2' },
              v.dueLabel ? txt(v.dueLabel, () => d.due, (x) => (d.due = x), { type: 'date' }) : null,
              v.refLabel
                ? v.refOptions
                  ? field(
                      v.refLabel,
                      select(v.refOptions, {
                        value: d.ref || v.refOptions[0],
                        onChange: (x) => {
                          d.ref = x;
                          refresh();
                        },
                      }),
                    )
                  : txt(v.refLabel, () => d.ref, (x) => (d.ref = x))
                : null,
            )
          : null,
        h('div', { class: 'tk-grid-2' }, field('Currency', curSel), field('Accent colour', colorInput({ value: co.color, onInput: (x) => ((co.color = x), refresh()) }))),
        h(
          'div',
          { class: 'tk-grid-2' },
          field(
            'Paper size',
            segmented(
              [
                { value: 'a4', label: 'A4' },
                { value: 'letter', label: 'US Letter' },
              ],
              { value: co.page, onChange: (x) => ((co.page = x as Company['page']), refresh()) },
            ),
          ),
          h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Logo'), h('div', { class: 'tk-row' }, logoBtn, removeLogo), logoInfo),
        ),
      ),
    );
    const fromPanel = panel(
      v.fromLabel,
      partyForm(co, { website: true }),
      checkbox('Remember my details on this device', {
        checked: co.remember,
        onChange: (x) => {
          co.remember = x;
          if (x) save();
          else forget();
        },
      }),
    );
    const toPanel = panel(v.toLabel, partyForm(d.to));
    const shipBox = h('div');
    const shipPanel =
      v.shipTo && v.shipTo !== 'never'
        ? panel(
            v.shipLabel ?? 'Ship to',
            v.shipTo === 'optional'
              ? checkbox('Add a different shipping address', {
                  checked: d.showShip,
                  onChange: (x) => {
                    d.showShip = x;
                    shipBox.hidden = !x;
                    refresh();
                  },
                })
              : null,
            shipBox,
          )
        : null;
    shipBox.append(partyForm(d.ship));
    shipBox.hidden = v.shipTo === 'optional' && !d.showShip;

    // --- Items
    const itemsBox = h('div');
    const itemCols = (): RowCol[] => {
      const lineTax = d.taxMode === 'line';
      const cur = () => co.currency;
      switch (v.items) {
        case 'packing':
          return [
            { key: 'desc', label: 'Item', type: 'text', width: 'minmax(0,2.2fr)' },
            { key: 'sku', label: 'SKU', type: 'text', width: 'minmax(0,1fr)' },
            { key: 'qty', label: 'Ordered', type: 'number', width: '80px' },
            { key: 'shipped', label: 'Shipped', type: 'number', width: '80px' },
          ];
        case 'expense':
          return [
            { key: 'date', label: 'Date', type: 'date', width: '140px' },
            { key: 'category', label: 'Category', type: 'select', width: 'minmax(0,1fr)', options: EXPENSE_CATS },
            { key: 'desc', label: 'Description', type: 'text', width: 'minmax(0,1.6fr)' },
            { key: 'rate', label: 'Amount', type: 'number', width: '100px' },
          ];
        case 'hours':
          return [
            { key: 'date', label: 'Date', type: 'date', width: '140px' },
            { key: 'desc', label: 'Task', type: 'text', width: 'minmax(0,2fr)' },
            { key: 'qty', label: 'Hours', type: 'number', width: '72px', step: '0.25' },
            { key: 'rate', label: 'Rate', type: 'number', width: '84px' },
            ...(lineTax ? [{ key: 'tax', label: 'Tax %', type: 'number' as const, width: '64px' }] : []),
            { key: '_amt', label: 'Amount', type: 'computed', width: '96px', compute: (r) => docMoney(num(r.qty) * num(r.rate), cur()) },
          ];
        default:
          return [
            { key: 'desc', label: 'Description', type: 'text', width: 'minmax(0,2.4fr)' },
            { key: 'qty', label: 'Qty', type: 'number', width: '68px' },
            { key: 'rate', label: 'Unit price', type: 'number', width: '92px' },
            ...(lineTax ? [{ key: 'tax', label: 'Tax %', type: 'number' as const, width: '64px' }] : []),
            { key: '_amt', label: 'Amount', type: 'computed', width: '96px', compute: (r) => docMoney(num(r.qty) * num(r.rate), cur()) },
          ];
      }
    };
    let editor: ReturnType<typeof rowsEditor>;
    const buildItems = () => {
      editor = rowsEditor(itemCols(), d.items, {
        onChange: (rows) => {
          d.items = rows;
          refresh();
        },
        blank: () =>
          v.items === 'packing'
            ? { desc: '', sku: '', qty: 1, shipped: 1 }
            : v.items === 'expense'
              ? { date: today, category: 'Other', desc: '', rate: NaN }
              : v.items === 'hours'
                ? { date: today, desc: '', qty: 1, rate: d.defaultRate, tax: num(d.taxRate) }
                : { desc: '', qty: 1, rate: NaN, tax: num(d.taxRate) },
        addLabel: v.items === 'expense' ? 'Add expense' : v.items === 'hours' ? 'Add time entry' : 'Add item',
        min: 0,
      });
      d.items = editor.rows;
      setChildren(itemsBox, editor.el);
    };
    buildItems();
    const rateIn = numberInput({ value: d.defaultRate, min: 0 });
    rateIn.addEventListener('input', () => (d.defaultRate = Number(rateIn.value) || 0));
    const applyRate = button('Apply to all rows', {
      size: 'sm',
      onClick: () => {
        d.items = d.items.map((r) => ({ ...r, rate: d.defaultRate }));
        buildItems();
        refresh();
      },
    });
    const itemsPanel = panel(
      v.items === 'expense' ? 'Expenses' : v.items === 'hours' ? 'Time entries' : 'Items',
      v.items === 'hours' ? h('div', { class: 'tk-row' }, h('span', { class: 'tk-label' }, 'Default hourly rate'), h('div', { style: 'width:110px' }, rateIn), applyRate) : null,
      itemsBox,
    );

    // --- Totals settings
    const taxRateIn = numberInput({ value: d.taxRate, min: 0, step: 0.01 });
    taxRateIn.addEventListener('input', () => ((d.taxRate = Number(taxRateIn.value) || 0), refresh()));
    const taxRateField = field('Tax rate (%)', taxRateIn);
    const taxModeSel = select(
      [
        { value: 'none', label: 'No tax' },
        { value: 'total', label: 'One rate on the total' },
        { value: 'line', label: 'Different rate per line' },
      ],
      {
        value: d.taxMode,
        onChange: (x) => {
          d.taxMode = x as Draft['taxMode'];
          if (x === 'line') d.items = d.items.map((r) => ({ ...r, tax: Number.isFinite(r.tax) && r.tax ? r.tax : num(d.taxRate) }));
          taxRateField.hidden = x !== 'total';
          buildItems();
          refresh();
        },
      },
    );
    taxRateField.hidden = d.taxMode !== 'total';
    const discIn = numberInput({ value: d.discount, min: 0 });
    discIn.addEventListener('input', () => ((d.discount = Number(discIn.value) || 0), refresh()));
    const shipIn = numberInput({ value: d.shipping, min: 0 });
    shipIn.addEventListener('input', () => ((d.shipping = Number(shipIn.value) || 0), refresh()));
    const paidIn = numberInput({ value: d.paid, min: 0 });
    paidIn.addEventListener('input', () => ((d.paid = Number(paidIn.value) || 0), refresh()));
    const totalsPanel =
      v.items === 'packing'
        ? null
        : panel(
            'Tax, discount & payments',
            h(
              'div',
              { class: 'ub-sect' },
              h('div', { class: 'tk-grid-2' }, field('Tax', taxModeSel), txt('Tax name', () => d.taxLabel, (x) => (d.taxLabel = x), { ph: 'Tax, VAT, GST…' })),
              taxRateField,
              h(
                'div',
                { class: 'tk-grid-2' },
                field('Discount', discIn),
                field(
                  'Discount type',
                  segmented(
                    [
                      { value: 'pct', label: '%' },
                      { value: 'amt', label: 'Amount' },
                    ],
                    { value: d.discountType, onChange: (x) => ((d.discountType = x as Draft['discountType']), refresh()) },
                  ),
                ),
              ),
              h('div', { class: 'tk-grid-2' }, v.items === 'expense' ? null : field('Shipping / other charges', shipIn), v.paidLabel ? field(v.paidLabel, paidIn) : null),
              checkbox('Show the total in words', { checked: d.words, onChange: (x) => ((d.words = x), refresh()) }),
            ),
          );

    const notesPanel = panel(
      'Notes & terms',
      h(
        'div',
        { class: 'ub-sect' },
        v.items !== 'packing' && v.showPayment !== false ? txt('Payment details (bank, UPI, PayPal…)', () => co.payment, (x) => (co.payment = x), { area: true, rows: 3, ph: 'Bank: …\nAccount: …\nIFSC / SWIFT: …' }) : null,
        txt(v.notesLabel ?? 'Notes', () => d.notes, (x) => (d.notes = x), { area: true, rows: 2 }),
        txt('Terms & conditions', () => d.terms, (x) => (d.terms = x), { area: true, rows: 2 }),
        txt('Signature name (optional)', () => d.signature, (x) => (d.signature = x), { ph: 'e.g. Jane Doe, Director' }),
      ),
    );

    // --- Actions
    const fileName = () => `${v.fileBase}-${(d.number || 'document').replace(/[^\w.-]+/g, '_')}.pdf`;
    const dlBtn = button('Download PDF', {
      variant: 'primary',
      icon: 'download',
      onClick: () =>
        busy(dlBtn, async () => {
          try {
            const { blob, warn } = await buildPdf(v, co, d);
            downloadBlob(blob, fileName());
            setChildren(msg, warn ? notice(warn, 'warn') : null);
            const m = /(\d+)\s*$/.exec(d.number);
            if (m) numStore.set(Math.max(numStore.get(), Number(m[1]) + 1));
            toast(`Saved ${fileName()}`);
          } catch (e: any) {
            console.warn(e);
            setChildren(msg, notice(`Could not create the PDF: ${e?.message ?? e}`, 'error'));
          }
        }, 'Creating PDF…'),
    });
    const printBtn = button('Print', {
      icon: 'printer',
      onClick: () =>
        busy(printBtn, async () => {
          const { blob } = await buildPdf(v, co, d);
          const url = URL.createObjectURL(blob);
          const f = h('iframe', { style: 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0', src: url });
          f.addEventListener('load', () => {
            try {
              f.contentWindow?.print();
            } catch {
              window.open(url, '_blank');
            }
            setTimeout(() => {
              f.remove();
              URL.revokeObjectURL(url);
            }, 60000);
          });
          document.body.append(f);
        }),
    });
    const newBtn = button('New', {
      variant: 'ghost',
      icon: 'file',
      title: 'Start a new document with the next number',
      onClick: () => {
        if (!confirm('Start a new document? Your business details are kept; the client and items are cleared.')) return;
        const n = numStore.get();
        d = { ...fresh(n), to: emptyParty(), items: [], notes: v.notes ?? '', terms: v.terms ?? '' };
        rerender();
      },
    });
    const sampleBtn = button('Sample data', {
      variant: 'ghost',
      size: 'sm',
      onClick: () => {
        d = fresh(numStore.get());
        rerender();
      },
    });

    function rerender() {
      save();
      root.replaceChildren();
      ro.disconnect();
      documentTool(v, { co, d, picked })(root, { meta: {} as any, handoff: [], signal: new AbortController().signal });
    }
    const quickDl = button('Download PDF', { variant: 'primary', icon: 'download', onClick: () => dlBtn.click() });
    const quickBar = h('div', { class: 'ub-mobonly tk-row', style: 'justify-content:space-between' }, h('span', { class: 'tk-hint' }, 'Preview below'), quickDl);
    const left = h('div', { class: 'tk-col' }, docPanel, fromPanel, toPanel, shipPanel, itemsPanel, totalsPanel, notesPanel, quickBar);
    const right = h(
      'div',
      { class: 'ub-docprev tk-col' },
      panel(
        { title: 'Preview', actions: [sampleBtn] },
        h('div', { class: 'ub-docactions' }, dlBtn, printBtn, newBtn),
        msg,
        paperWrap,
        h('div', { class: 'tk-hint' }, `Your details are saved only in this browser. ${co.currency === 'INR' ? 'Rupee amounts appear as "Rs." in the PDF because standard PDF fonts have no ₹ sign.' : ''}`),
      ),
    );
    root.append(stack(h('div', { class: 'ub-doc' }, left, right)));
    // the editor may have normalised select values: save once
    refresh();
  };
}
