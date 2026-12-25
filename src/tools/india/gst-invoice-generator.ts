import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  setChildren,
  notice,
  button,
  busy,
  downloadBlob,
  input,
  numberInput,
  select,
  table,
  badge,
  persisted,
  toast,
  debounce,
} from '../../lib/ui';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { STATE_OPTIONS, STATES, validateGSTIN } from './_validators';
import { rupeesInWords } from './_words';
import { inr } from './_fin';
import { buildUpiUri, VPA_RE } from './_upi';
import { pictureText } from '../pdf/_textpic';

const GST_RATES = ['0', '0.25', '3', '5', '12', '18', '28', '40'];
const UNITS = ['Nos', 'Pcs', 'Kg', 'g', 'Ltr', 'm', 'Box', 'Set', 'Hrs', 'Days', 'Month', 'Job'];

interface Item {
  desc: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  disc: number;
  gst: string;
}

const today = () => new Date().toISOString().slice(0, 10);
const plus = (d: string, days: number) => {
  const t = new Date(d + 'T00:00:00');
  t.setDate(t.getDate() + days);
  return t.toISOString().slice(0, 10);
};

const sellerSpec: OptionSpec[] = [
  { key: 'sName', label: 'Business name', type: 'text', default: 'Sharma Traders' },
  { key: 'sAddr', label: 'Address', type: 'textarea', rows: 3, default: '12, MG Road, Andheri East\nMumbai 400069' },
  { key: 'sGstin', label: 'GSTIN', type: 'text', default: '27AAPFU0939F1ZV', mono: true },
  { key: 'sState', label: 'State', type: 'select', options: STATE_OPTIONS, default: '27' },
  { key: 'sContact', label: 'Phone / email (optional)', type: 'text', default: '+91 98200 00000 · accounts@example.in' },
];
const buyerSpec: OptionSpec[] = [
  { key: 'bName', label: 'Customer name', type: 'text', default: 'Bengaluru Retail Pvt Ltd' },
  { key: 'bAddr', label: 'Address', type: 'textarea', rows: 3, default: '45, 100 Feet Road, Indiranagar\nBengaluru 560038' },
  { key: 'bGstin', label: 'Customer GSTIN (leave empty for B2C)', type: 'text', default: '29AAGCB7383J1Z4', mono: true },
  { key: 'bState', label: 'Customer state', type: 'select', options: STATE_OPTIONS, default: '29' },
  { key: 'pos', label: 'Place of supply', type: 'select', options: STATE_OPTIONS, default: '29', hint: 'Usually the customer’s state. Same as your state → CGST + SGST; different → IGST.' },
];
const invSpec: OptionSpec[] = [
  { key: 'no', label: 'Invoice number', type: 'text', default: `INV-${new Date().getFullYear()}-001`, mono: true },
  { key: 'date', label: 'Invoice date', type: 'date', default: today() },
  { key: 'due', label: 'Due date', type: 'date', default: plus(today(), 15) },
  { key: 'reverse', label: 'Tax payable on reverse charge', type: 'checkbox', default: false },
  { key: 'copy', label: 'Copy label', type: 'select', options: ['Original for Recipient', 'Duplicate for Transporter', 'Triplicate for Supplier', '(none)'], default: 'Original for Recipient' },
];
const extraSpec: OptionSpec[] = [
  { key: 'bankName', label: 'Bank name', type: 'text', default: 'HDFC Bank' },
  { key: 'accName', label: 'Account name', type: 'text', default: 'Sharma Traders' },
  { key: 'accNo', label: 'Account number', type: 'text', default: '50200012345678', mono: true },
  { key: 'ifsc', label: 'IFSC', type: 'text', default: 'HDFC0000123', mono: true },
  { key: 'upi', label: 'UPI ID for a "scan to pay" QR (optional)', type: 'text', default: 'sharmatraders@okhdfcbank', mono: true },
  { key: 'terms', label: 'Notes / terms', type: 'textarea', rows: 3, default: 'Goods once sold will not be taken back.\nInterest @18% p.a. on payments after the due date.\nSubject to Mumbai jurisdiction.' },
  { key: 'sign', label: 'Signatory name (optional)', type: 'text', default: '' },
];

const SAMPLE_ITEMS: Item[] = [
  { desc: 'Cotton T-shirt (round neck)', hsn: '6109', qty: 50, unit: 'Pcs', rate: 249, disc: 0, gst: '5' },
  { desc: 'Printed coffee mug 330 ml', hsn: '6912', qty: 40, unit: 'Pcs', rate: 180, disc: 5, gst: '18' },
  { desc: 'Design & printing charges', hsn: '998912', qty: 1, unit: 'Job', rate: 3500, disc: 0, gst: '18' },
];

const r2 = (n: number) => Math.round(n * 100) / 100;
const pdfMoney = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function computeLines(items: Item[], intra: boolean) {
  const lines = items
    .filter((it) => it.desc.trim() || it.qty || it.rate)
    .map((it, i) => {
      const qty = Number.isFinite(it.qty) ? it.qty : 0;
      const rate = Number.isFinite(it.rate) ? it.rate : 0;
      const disc = Number.isFinite(it.disc) ? Math.min(100, Math.max(0, it.disc)) : 0;
      const taxable = r2(qty * rate * (1 - disc / 100));
      const g = Number(it.gst);
      const gst = r2((taxable * g) / 100);
      const cgst = intra ? r2(gst / 2) : 0;
      const sgst = intra ? r2(gst - cgst) : 0;
      const igst = intra ? 0 : gst;
      return { i: i + 1, ...it, qty, rate, disc, taxable, g, cgst, sgst, igst, total: r2(taxable + gst) };
    });
  const sum = (k: 'taxable' | 'cgst' | 'sgst' | 'igst' | 'total') => r2(lines.reduce((s, l) => s + l[k], 0));
  const taxable = sum('taxable');
  const cgst = sum('cgst');
  const sgst = sum('sgst');
  const igst = sum('igst');
  const exact = r2(taxable + cgst + sgst + igst);
  const grand = Math.round(exact);
  const roundOff = r2(grand - exact);
  // Rate-wise summary
  const byRate = new Map<number, { taxable: number; cgst: number; sgst: number; igst: number; hsn: Set<string> }>();
  for (const l of lines) {
    const e = byRate.get(l.g) ?? { taxable: 0, cgst: 0, sgst: 0, igst: 0, hsn: new Set<string>() };
    e.taxable += l.taxable;
    e.cgst += l.cgst;
    e.sgst += l.sgst;
    e.igst += l.igst;
    if (l.hsn) e.hsn.add(l.hsn);
    byRate.set(l.g, e);
  }
  return { lines, taxable, cgst, sgst, igst, exact, grand, roundOff, byRate };
}

const mount: ToolMount = (root) => {
  const saved = persisted<Record<string, any> | null>('gst-invoice-seller', null);
  const savedItems = persisted<Item[] | null>('gst-invoice-items', null);
  const change = debounce(() => refresh(), 120);
  const seller = renderOptions(sellerSpec, (v, k) => {
    if (k === 'sGstin') autoState(v.sGstin, 'sState', seller);
    change();
  }, { initial: saved.get() ?? undefined, stack: true });
  const buyer = renderOptions(buyerSpec, (v, k) => {
    if (k === 'bGstin') autoState(v.bGstin, 'bState', buyer);
    if (k === 'bState' || k === 'bGstin') buyer.set('pos', buyer.values.bState);
    change();
  }, { stack: true });
  const inv = renderOptions(invSpec, change);
  const extra = renderOptions(extraSpec, change, { initial: saved.get() ?? undefined });
  let items: Item[] = savedItems.get() ?? SAMPLE_ITEMS.map((x) => ({ ...x }));

  function autoState(gstin: string, key: string, form: ReturnType<typeof renderOptions>) {
    const code = String(gstin || '').trim().slice(0, 2);
    if (/^\d{2}$/.test(code) && STATE_OPTIONS.some((o) => o.value === code)) form.set(key, code);
  }

  const itemsBox = h('div', { class: 'tk-col', style: 'gap:8px' });
  const summary = h('div', { class: 'tk-col' });
  const warnings = h('div', { class: 'tk-col' });

  function renderItems() {
    const head = h(
      'div',
      { class: 'inv-row inv-head' },
      ['Description', 'HSN/SAC', 'Qty', 'Unit', 'Rate (₹)', 'Disc %', 'GST %', 'Amount', ''].map((t) => h('div', null, t)),
    );
    const rows = items.map((it, idx) => {
      const amt = h('div', { class: 'inv-amt' });
      const upd = () => {
        const l = computeLines([it], true).lines[0];
        amt.textContent = l ? inr(l.total, 2) : '—';
        change();
      };
      const set = (k: keyof Item, val: any) => {
        (it as any)[k] = val;
        upd();
      };
      const row = h(
        'div',
        { class: 'inv-row' },
        input({ value: it.desc, placeholder: 'Item or service', onInput: (v) => set('desc', v), attrs: { 'aria-label': 'Description' } }),
        input({ value: it.hsn, placeholder: '6109', mono: true, onInput: (v) => set('hsn', v.trim()), attrs: { 'aria-label': 'HSN/SAC' } }),
        numberInput({ value: it.qty, min: 0, onInput: (v) => set('qty', v === '' ? NaN : Number(v)), attrs: { 'aria-label': 'Quantity' } }),
        select(UNITS, { value: it.unit, onChange: (v) => set('unit', v), attrs: { 'aria-label': 'Unit' } }),
        numberInput({ value: it.rate, min: 0, onInput: (v) => set('rate', v === '' ? NaN : Number(v)), attrs: { 'aria-label': 'Rate' } }),
        numberInput({ value: it.disc, min: 0, max: 100, onInput: (v) => set('disc', v === '' ? 0 : Number(v)), attrs: { 'aria-label': 'Discount %' } }),
        select(GST_RATES.map((r) => ({ value: r, label: `${r}%` })), { value: it.gst, onChange: (v) => set('gst', v), attrs: { 'aria-label': 'GST rate' } }),
        amt,
        button('', { icon: 'x', variant: 'ghost', size: 'sm', title: 'Remove item', onClick: () => { items.splice(idx, 1); renderItems(); change(); } }),
      );
      upd();
      return row;
    });
    setChildren(
      itemsBox,
      h('div', { class: 'inv-scroll' }, head, rows),
      h(
        'div',
        { class: 'tk-row' },
        button('Add item', { icon: 'plus', size: 'sm', onClick: () => { items.push({ desc: '', hsn: '', qty: 1, unit: 'Nos', rate: 0, disc: 0, gst: '18' }); renderItems(); change(); } }),
        button('Clear items', { icon: 'trash', size: 'sm', variant: 'ghost', onClick: () => { items = [{ desc: '', hsn: '', qty: 1, unit: 'Nos', rate: 0, disc: 0, gst: '18' }]; renderItems(); change(); } }),
        button('Load sample', { size: 'sm', variant: 'ghost', onClick: () => { items = SAMPLE_ITEMS.map((x) => ({ ...x })); renderItems(); change(); } }),
      ),
    );
  }

  const all = () => ({ ...seller.values, ...buyer.values, ...inv.values, ...extra.values });

  function refresh() {
    const v = all();
    const intra = v.sState === v.pos;
    const c = computeLines(items, intra);
    const warn: string[] = [];
    const sg = validateGSTIN(String(v.sGstin || ''));
    if (!String(v.sGstin || '').trim()) warn.push('Your GSTIN is empty. A tax invoice must show the supplier’s GSTIN.');
    else if (!sg.valid) warn.push(`Your GSTIN "${sg.normalized}" fails the format/check-digit test.`);
    else if (sg.normalized.slice(0, 2) !== v.sState) warn.push('Your GSTIN state code does not match the state you selected.');
    if (String(v.bGstin || '').trim()) {
      const bg = validateGSTIN(String(v.bGstin));
      if (!bg.valid) warn.push(`Customer GSTIN "${bg.normalized}" fails the format/check-digit test.`);
    }
    if (c.lines.some((l) => !l.hsn)) warn.push('Some items have no HSN/SAC code (required for most registered businesses).');
    if (v.upi && !VPA_RE.test(String(v.upi).trim())) warn.push('The UPI ID does not look valid, so no QR will be added.');
    setChildren(warnings, warn.length ? notice(h('div', null, warn.map((w) => h('div', null, w))), 'warn') : null);
    let words = '';
    try {
      words = rupeesInWords(String(c.grand));
    } catch {
      words = '';
    }
    const rows: (string | number)[][] = [['Taxable value', inr(c.taxable, 2)]];
    if (intra) rows.push(['CGST', inr(c.cgst, 2)], ['SGST / UTGST', inr(c.sgst, 2)]);
    else rows.push(['IGST', inr(c.igst, 2)]);
    rows.push(['Round off', (c.roundOff >= 0 ? '+' : '') + c.roundOff.toFixed(2)], ['Grand total', inr(c.grand, 2)]);
    setChildren(
      summary,
      h('div', { class: 'tk-row' }, badge(intra ? 'Intra-state: CGST + SGST' : 'Inter-state: IGST', 'ok'), h('span', { class: 'tk-hint' }, `Place of supply: ${STATES[v.pos] ?? v.pos}`)),
      table(['', 'Amount'], rows),
      h('p', { style: 'margin:0;font-weight:600' }, words),
    );
    if (remember.input.checked) {
      const keep: Record<string, any> = {};
      for (const k of [...sellerSpec, ...extraSpec].map((s) => s.key)) keep[k] = v[k];
      saved.set(keep);
      savedItems.set(items);
    }
  }

  async function makePdf(): Promise<Blob> {
    const v = all();
    if (!String(v.sName || '').trim()) throw new Error('Enter your business name.');
    if (!String(v.bName || '').trim()) throw new Error('Enter the customer name.');
    const intra = v.sState === v.pos;
    const c = computeLines(items, intra);
    if (!c.lines.length) throw new Error('Add at least one item.');
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    // Hindi and other letters the PDF fonts do not have are drawn as pictures.
    const allText = JSON.stringify([v, items]);
    if (/[^\u0000-ÿ–—‘’“”•…]/.test(allText)) await pictureText(doc, allText);
    const W = doc.internal.pageSize.getWidth();
    const M = 12;
    const accent: [number, number, number] = [55, 48, 163];
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...accent);
    doc.text('TAX INVOICE', W / 2, 16, { align: 'center' });
    doc.setTextColor(90);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    if (v.copy !== '(none)') doc.text(String(v.copy).toUpperCase(), W - M, 16, { align: 'right' });
    doc.setDrawColor(210);
    doc.line(M, 20, W - M, 20);

    // Seller (left) and invoice meta (right)
    let y = 27;
    doc.setTextColor(20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(String(v.sName), M, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const sLines = [
      ...doc.splitTextToSize(String(v.sAddr || ''), 100),
      v.sGstin ? `GSTIN: ${String(v.sGstin).toUpperCase()}` : '',
      `State: ${STATES[v.sState] ?? ''} (${v.sState})`,
      String(v.sContact || ''),
    ].filter(Boolean);
    doc.text(sLines, M, y + 5);
    const meta: [string, string][] = [
      ['Invoice No.', String(v.no || '')],
      ['Invoice date', fmtDate(v.date)],
      ['Due date', fmtDate(v.due)],
      ['Place of supply', `${STATES[v.pos] ?? ''} (${v.pos})`],
      ['Reverse charge', v.reverse ? 'Yes' : 'No'],
    ];
    meta.forEach(([k, val], i) => {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(110);
      doc.text(k, W - M - 62, y + i * 5);
      doc.setTextColor(20);
      doc.setFont('helvetica', 'bold');
      doc.text(val, W - M - doc.getTextWidth(val), y + i * 5);
    });
    y = Math.max(y + 5 + sLines.length * 4.2, y + meta.length * 5) + 4;

    // Buyer
    doc.setFillColor(244, 244, 250);
    const bLines = [
      String(v.bName),
      ...doc.splitTextToSize(String(v.bAddr || ''), W - 2 * M - 8),
      v.bGstin ? `GSTIN: ${String(v.bGstin).toUpperCase()}` : 'Unregistered (B2C)',
      `State: ${STATES[v.bState] ?? ''} (${v.bState})`,
    ];
    const bh = 7.5 + bLines.length * 4.2;
    doc.roundedRect(M, y, W - 2 * M, bh, 2, 2, 'F');
    doc.setFontSize(8);
    doc.setTextColor(110);
    doc.setFont('helvetica', 'bold');
    doc.text('BILL TO', M + 4, y + 5);
    doc.setTextColor(20);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(bLines[0], M + 4, y + 10);
    doc.setFont('helvetica', 'normal');
    doc.text(bLines.slice(1), M + 4, y + 14.2);
    y += bh + 5;

    // Items table
    const head = intra
      ? [['#', 'Description', 'HSN/SAC', 'Qty', 'Rate', 'Disc', 'Taxable', 'GST', 'CGST', 'SGST', 'Total']]
      : [['#', 'Description', 'HSN/SAC', 'Qty', 'Rate', 'Disc', 'Taxable', 'GST', 'IGST', 'Total']];
    const body = c.lines.map((l) => {
      const base = [String(l.i), l.desc || '-', l.hsn || '-', `${l.qty} ${l.unit}`, pdfMoney(l.rate), l.disc ? `${l.disc}%` : '-', pdfMoney(l.taxable), `${l.g}%`];
      return intra ? [...base, pdfMoney(l.cgst), pdfMoney(l.sgst), pdfMoney(l.total)] : [...base, pdfMoney(l.igst), pdfMoney(l.total)];
    });
    const foot = intra
      ? [['', 'Total', '', '', '', '', pdfMoney(c.taxable), '', pdfMoney(c.cgst), pdfMoney(c.sgst), pdfMoney(c.exact)]]
      : [['', 'Total', '', '', '', '', pdfMoney(c.taxable), '', pdfMoney(c.igst), pdfMoney(c.exact)]];
    const numCols: Record<number, any> = {};
    for (let i = 3; i < head[0].length; i++) numCols[i] = { halign: 'right' };
    numCols[0] = { cellWidth: 7 };
    numCols[1] = { cellWidth: intra ? 44 : 54 };
    autoTable(doc, {
      startY: y,
      head,
      body,
      foot,
      theme: 'grid',
      margin: { left: M, right: M },
      styles: { fontSize: 7.6, cellPadding: 1.6, lineColor: [220, 220, 230], lineWidth: 0.1, textColor: 20 },
      headStyles: { fillColor: accent, textColor: 255, fontStyle: 'bold', halign: 'center' },
      footStyles: { fillColor: [244, 244, 250], textColor: 20, fontStyle: 'bold' },
      columnStyles: numCols,
    });
    y = (doc as any).lastAutoTable.finalY + 5;

    // Rate-wise tax summary (left) + totals (right)
    const sumHead = intra ? [['GST rate', 'HSN/SAC', 'Taxable', 'CGST', 'SGST', 'Total tax']] : [['GST rate', 'HSN/SAC', 'Taxable', 'IGST', 'Total tax']];
    const sumBody = [...c.byRate.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([rate, e]) => {
        const hs = [...e.hsn].join(', ') || '-';
        return intra
          ? [`${rate}%`, hs, pdfMoney(e.taxable), pdfMoney(e.cgst), pdfMoney(e.sgst), pdfMoney(e.cgst + e.sgst)]
          : [`${rate}%`, hs, pdfMoney(e.taxable), pdfMoney(e.igst), pdfMoney(e.igst)];
      });
    const leftW = W - 2 * M - 74;
    autoTable(doc, {
      startY: y,
      head: sumHead,
      body: sumBody,
      theme: 'grid',
      margin: { left: M, right: W - M - leftW },
      tableWidth: leftW,
      styles: { fontSize: 7.2, cellPadding: 1.4, lineColor: [220, 220, 230], lineWidth: 0.1, textColor: 20 },
      headStyles: { fillColor: [244, 244, 250], textColor: 40, fontStyle: 'bold' },
      columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' } },
    });
    const afterSummary = (doc as any).lastAutoTable.finalY;
    const tot: [string, string][] = [['Taxable value', pdfMoney(c.taxable)]];
    if (intra) tot.push(['CGST', pdfMoney(c.cgst)], ['SGST / UTGST', pdfMoney(c.sgst)]);
    else tot.push(['IGST', pdfMoney(c.igst)]);
    tot.push(['Round off', (c.roundOff >= 0 ? '+' : '') + c.roundOff.toFixed(2)]);
    const tx = W - M - 70;
    doc.setFontSize(9);
    tot.forEach(([k, val], i) => {
      doc.setTextColor(90);
      doc.setFont('helvetica', 'normal');
      doc.text(k, tx, y + 4 + i * 5);
      doc.setTextColor(20);
      doc.text(val, W - M, y + 4 + i * 5, { align: 'right' });
    });
    const gy = y + 4 + tot.length * 5;
    doc.setFillColor(...accent);
    doc.roundedRect(tx - 2, gy - 3, 72, 9, 1.5, 1.5, 'F');
    doc.setTextColor(255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('Grand total', tx + 1, gy + 3);
    doc.text(`Rs. ${pdfMoney(c.grand)}`, W - M - 1, gy + 3, { align: 'right' });
    y = Math.max(afterSummary, gy + 6) + 6;

    doc.setTextColor(20);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Amount in words:', M, y);
    doc.setFont('helvetica', 'normal');
    const words = doc.splitTextToSize(rupeesInWords(String(c.grand)), W - 2 * M - 30);
    doc.text(words, M + 29, y);
    y += words.length * 4.2 + 4;

    // Bank + UPI + terms
    if (y > 240) {
      doc.addPage();
      y = 18;
    }
    const blockY = y;
    let lx = M;
    const upi = String(v.upi || '').trim();
    if (upi && VPA_RE.test(upi)) {
      const QR = (await import('qrcode')).default;
      const url = await QR.toDataURL(buildUpiUri({ vpa: upi, name: String(v.accName || v.sName), amount: c.grand, note: `Invoice ${v.no}`.slice(0, 50) }), { margin: 1, width: 300, errorCorrectionLevel: 'M' });
      doc.addImage(url, 'PNG', M, blockY, 30, 30, undefined, 'FAST');
      doc.setFontSize(7);
      doc.setTextColor(90);
      doc.text('Scan to pay (UPI)', M + 15, blockY + 33, { align: 'center' });
      lx = M + 35;
    }
    doc.setTextColor(20);
    doc.setFontSize(9);
    const bank: string[] = [];
    if (v.bankName || v.accNo) {
      doc.setFont('helvetica', 'bold');
      doc.text('Bank details', lx, blockY + 3);
      doc.setFont('helvetica', 'normal');
      if (v.accName) bank.push(`A/c name: ${v.accName}`);
      if (v.accNo) bank.push(`A/c no.: ${v.accNo}`);
      if (v.ifsc) bank.push(`IFSC: ${String(v.ifsc).toUpperCase()}`);
      if (v.bankName) bank.push(`Bank: ${v.bankName}`);
      if (upi) bank.push(`UPI: ${upi}`);
      doc.text(bank, lx, blockY + 8);
    }
    // Signature box (right)
    doc.setFont('helvetica', 'bold');
    const forName = `For ${v.sName}`;
    doc.text(forName, W - M - doc.getTextWidth(forName), blockY + 3);
    doc.setFont('helvetica', 'normal');
    doc.setDrawColor(180);
    doc.line(W - M - 55, blockY + 24, W - M, blockY + 24);
    doc.setFontSize(8);
    const signed = v.sign ? `${v.sign} (Authorised signatory)` : 'Authorised signatory';
    doc.text(signed, W - M - doc.getTextWidth(signed), blockY + 28);
    y = blockY + Math.max(41, 12 + bank.length * 4.2);
    if (String(v.terms || '').trim()) {
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.text('Terms & notes', M, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(70);
      const t = doc.splitTextToSize(String(v.terms), W - 2 * M);
      doc.text(t, M, y + 4.5);
    }
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p);
      doc.setFontSize(7);
      doc.setTextColor(140);
      doc.text(`This is a computer-generated invoice.${pages > 1 ? `  Page ${p} of ${pages}` : ''}`, W / 2, doc.internal.pageSize.getHeight() - 8, { align: 'center' });
    }
    return doc.output('blob');
  }

  function fmtDate(d: string) {
    if (!d) return '';
    const [yy, mm, dd] = d.split('-');
    return `${dd}-${mm}-${yy}`;
  }

  const previewWrap = h('div');
  const remember = (() => {
    const inp = h('input', { type: 'checkbox', checked: saved.get() !== null });
    inp.addEventListener('change', () => {
      if (!inp.checked) {
        saved.set(null);
        savedItems.set(null);
      } else refresh();
    });
    const el = h('label', { class: 'tk-check' }, inp, h('span', null, 'Remember my business, bank details and items on this device')) as any;
    el.input = inp;
    return el as HTMLLabelElement & { input: HTMLInputElement };
  })();
  const fileName = () => `${String(all().no || 'invoice').replace(/[^\w.-]+/g, '-')}.pdf`;
  const dl = button('Download PDF', {
    variant: 'primary',
    icon: 'download',
    size: 'lg',
    onClick: () =>
      busy(dl, async () => {
        try {
          downloadBlob(await makePdf(), fileName());
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error', 4000);
        }
      }, 'Creating PDF…'),
  });
  const pv = button('Preview', {
    icon: 'eye',
    size: 'lg',
    onClick: () =>
      busy(pv, async () => {
        try {
          const blob = await makePdf();
          const url = URL.createObjectURL(blob);
          setChildren(previewWrap, h('iframe', { src: url, title: 'Invoice preview', style: 'width:100%;height:80vh;border:1px solid var(--border);border-radius:var(--radius);background:#fff' }));
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error', 4000);
        }
      }, 'Rendering…'),
  });

  const style = h('style', null, `
    .inv-scroll{overflow-x:auto;display:flex;flex-direction:column;gap:6px;padding-bottom:4px}
    .inv-row{display:grid;grid-template-columns:minmax(180px,2.4fr) 90px 70px 82px 100px 64px 82px 110px 34px;gap:6px;align-items:center;min-width:860px}
    .inv-head{font-size:.75rem;font-weight:650;color:var(--text-3);text-transform:uppercase;letter-spacing:.03em}
    .inv-amt{text-align:right;font-variant-numeric:tabular-nums;font-weight:600;font-size:.9rem}
    .inv-row .tk-input,.inv-row .tk-select{padding-left:8px;padding-right:8px}
  `);

  root.append(
    stack(
      style,
      h('div', { class: 'tk-grid-2' }, panel('Your business (supplier)', seller.el), panel('Bill to (customer)', buyer.el)),
      panel('Invoice details', inv.el),
      panel('Items', itemsBox),
      h('div', { class: 'tk-grid-2' }, panel('Payment & notes', extra.el), panel('Summary', summary, h('div', { style: 'margin-top:12px' }, warnings), h('div', { class: 'tk-row', style: 'margin-top:12px' }, dl, pv), h('div', { style: 'margin-top:10px' }, remember))),
      previewWrap,
      notice('Your invoice is created entirely in your browser; nothing is uploaded. The PDF uses “Rs.” because standard PDF fonts have no ₹ symbol. Hindi and other scripts are printed as pictures, so they cannot be selected. Check GST rates and invoice rules (Rule 46 of the CGST Rules) for your business.', 'info'),
    ),
  );
  renderItems();
  refresh();
};

export default mount;
