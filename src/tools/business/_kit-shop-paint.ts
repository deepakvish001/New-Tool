/**
 * Shop kit paper: one small painter with two outputs (canvas for preview and print, jsPDF for files),
 * so what is on screen is what comes out. Text that standard PDF fonts cannot show (₹, Hindi and other
 * Indian scripts) is drawn by the browser and placed as a sharp image.
 */
import { h, loadImage, createCanvas, sleep } from '../../lib/ui';
import { buildUpiUri } from '../india/_upi';
import { rupeesInWords } from '../india/_words';
import { amount, balances, barcodeKind, byDate, niceDate, niceTime, qtyText, rupees, scanAmount, stateOf, taxByRate, type Bill, type Customer, type Entry, type Item, type Paper, type Profile } from './_kit-shop-core';

type Pic = HTMLImageElement | HTMLCanvasElement;
interface TextOpts {
  size?: number;
  bold?: boolean;
  color?: string;
  align?: 'left' | 'center' | 'right';
}
/** Units are millimetres, text sizes are points, y is the baseline. */
export interface Painter {
  w: number;
  h: number;
  width(s: string, size?: number, bold?: boolean): number;
  text(s: string, x: number, y: number, o?: TextOpts): void;
  rect(x: number, y: number, w: number, hh: number, o: { fill?: string; stroke?: string; lw?: number; r?: number; dash?: boolean }): void;
  image(img: Pic, x: number, y: number, w: number, hh: number): void;
  page(): void;
}
const PT = 25.4 / 72;
const FAMILY = 'Arial, Helvetica, "Liberation Sans", "Noto Sans Devanagari", "Nirmala UI", "Kohinoor Devanagari", "Noto Sans", sans-serif';
const cssFont = (px: number, bold?: boolean) => `${bold ? 700 : 400} ${px}px ${FAMILY}`;
let probe: CanvasRenderingContext2D | null = null;
function measure(s: string, size: number, bold?: boolean): number {
  probe ??= createCanvas(8, 8).getContext('2d')!;
  probe.font = cssFont(100, bold);
  return (probe.measureText(s).width / 100) * size * PT;
}

/** `done` gets each finished page, so long jobs do not hold every page in memory. */
export function canvasPainter(w: number, hh: number, pxPerMm: number, done?: (c: HTMLCanvasElement, page: number) => void): Painter & { pages: HTMLCanvasElement[] } {
  const pages: HTMLCanvasElement[] = [];
  let g!: CanvasRenderingContext2D;
  const page = () => {
    if (done && pages.length) done(pages[pages.length - 1], pages.length - 1);
    const c = createCanvas(w * pxPerMm, hh * pxPerMm);
    g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.scale(pxPerMm, pxPerMm);
    pages.push(c);
  };
  page();
  return {
    w, h: hh, pages, page,
    width: (s, size = 10, bold) => measure(s, size, bold),
    text(s, x, y, o = {}) {
      g.font = cssFont((o.size ?? 10) * PT, o.bold);
      g.fillStyle = o.color ?? '#111';
      g.textAlign = o.align ?? 'left';
      g.fillText(s, x, y);
    },
    rect(x, y, rw, rh, o) {
      g.beginPath();
      g.roundRect(x, y, rw, rh, o.r ?? 0);
      if (o.fill) {
        g.fillStyle = o.fill;
        g.fill();
      }
      if (o.stroke) {
        g.strokeStyle = o.stroke;
        g.lineWidth = o.lw ?? 0.2;
        g.setLineDash(o.dash ? [1.2, 1] : []);
        g.stroke();
      }
    },
    image(img, x, y, iw, ih) {
      g.imageSmoothingEnabled = !(img instanceof HTMLCanvasElement);
      g.drawImage(img, x, y, iw, ih);
    },
  };
}

export async function pdfPainter(w: number, hh: number, title: string): Promise<Painter & { blob(): Blob }> {
  const { jsPDF } = await import('jspdf');
  const make = () => new jsPDF({ unit: 'mm', format: [w, hh], orientation: w > hh ? 'landscape' : 'portrait', compress: true });
  const doc = make();
  doc.setProperties({ title, creator: 'Tuloza Shop Kit' });
  const plainText = (s: string) => /^[\x20-\x7e\xa0-\xff]*$/.test(s);
  const pics = new Map<Pic, string>();
  const drawn = new Map<string, { c: HTMLCanvasElement; wmm: number }>();
  const put = (img: Pic, x: number, y: number, iw: number, ih: number) => {
    let id = pics.get(img);
    if (!id) pics.set(img, (id = `p${pics.size}`));
    doc.addImage(img as any, 'PNG', x, y, iw, ih, id, 'FAST');
  };
  const width = (s: string, size = 10, bold = false) => {
    if (!plainText(s)) return measure(s, size, bold);
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    return doc.getTextWidth(s);
  };
  return {
    w, h: hh, width,
    text(s, x, y, o = {}) {
      const { size = 10, bold = false, color = '#111', align = 'left' } = o;
      if (!s) return;
      if (plainText(s)) {
        doc.setFont('helvetica', bold ? 'bold' : 'normal');
        doc.setFontSize(size);
        doc.setTextColor(color);
        doc.text(s, x, y, { align });
        return;
      }
      const key = `${size}|${bold}|${color}|${s}`;
      let hit = drawn.get(key);
      if (!hit) {
        const k = 5; // canvas pixels per point (360 dpi)
        const wmm = measure(s, size, bold);
        const c = createCanvas((wmm / PT) * k + 2 * k, size * 1.7 * k);
        const g = c.getContext('2d')!;
        g.font = cssFont(size * k, bold);
        g.fillStyle = color;
        g.fillText(s, k, size * 1.2 * k);
        drawn.set(key, (hit = { c, wmm }));
      }
      const x0 = align === 'right' ? x - hit.wmm : align === 'center' ? x - hit.wmm / 2 : x;
      put(hit.c, x0 - PT, y - size * 1.2 * PT, hit.wmm + 2 * PT, size * 1.7 * PT);
    },
    rect(x, y, rw, rh, o) {
      if (o.fill) doc.setFillColor(o.fill);
      if (o.stroke) {
        doc.setDrawColor(o.stroke);
        doc.setLineWidth(o.lw ?? 0.2);
        doc.setLineDashPattern(o.dash ? [1.2, 1] : [], 0);
      }
      const style = o.fill && o.stroke ? 'FD' : o.fill ? 'F' : 'S';
      if (o.r) doc.roundedRect(x, y, rw, rh, o.r, o.r, style);
      else doc.rect(x, y, rw, rh, style);
    },
    image: put,
    page: () => void doc.addPage([w, hh], w > hh ? 'landscape' : 'portrait'),
    blob: () => doc.output('blob'),
  };
}

/** Break text into lines that fit. Long words are cut between letters. */
export function wrap(p: Painter, s: string, max: number, size: number, bold = false, maxLines = 99): string[] {
  const lines: string[] = [];
  const fits = (t: string) => p.width(t, size, bold) <= max;
  for (const para of s.split('\n')) {
    let cur = '';
    for (const word of para.trim().split(/\s+/)) {
      const next = cur ? `${cur} ${word}` : word;
      if (fits(next)) {
        cur = next;
        continue;
      }
      if (cur) lines.push(cur);
      cur = '';
      for (const ch of splitLetters(word)) {
        if (cur && !fits(cur + ch)) {
          lines.push(cur);
          cur = ch;
        } else cur += ch;
      }
    }
    if (cur) lines.push(cur);
  }
  if (lines.length > maxLines) {
    let last = lines[maxLines - 1];
    while (last && !fits(last + '…')) last = splitLetters(last).slice(0, -1).join('');
    return [...lines.slice(0, maxLines - 1), last.trimEnd() + '…'];
  }
  return lines;
}
const splitLetters = (s: string): string[] => ('Segmenter' in Intl ? Array.from(new Intl.Segmenter().segment(s), (x) => x.segment) : Array.from(s));

// ---------------------------------------------------------------------------
// QR and barcodes
// ---------------------------------------------------------------------------
export async function qrCanvas(text: string, module = 8): Promise<HTMLCanvasElement> {
  const QR = (await import('qrcode')).default;
  const c = document.createElement('canvas');
  await QR.toCanvas(c, text, { errorCorrectionLevel: 'M', margin: 2, scale: module, color: { dark: '#000000', light: '#ffffff' } });
  c.removeAttribute('style');
  return c;
}
export const billUpiLink = (b: Bill) => (b.shop.upi && scanAmount(b) ? buildUpiUri({ vpa: b.shop.upi, name: b.shop.name || b.shop.upi, amount: scanAmount(b) / 100, note: `Bill ${b.no}` }) : '');
export const shopUpiLink = (p: Profile) => buildUpiUri({ vpa: p.upi, name: p.name || p.upi });

const codes = new Map<string, HTMLCanvasElement | null>();
async function barcodeCanvas(code: string): Promise<HTMLCanvasElement | null> {
  if (!codes.has(code)) {
    const m: any = await import('jsbarcode');
    const c = document.createElement('canvas');
    let ok = true;
    try {
      (m.default ?? m)(c, code, { format: barcodeKind(code), width: 4, height: 90, margin: 0, displayValue: false, flat: true, background: '#ffffff', lineColor: '#000000', valid: (v: boolean) => (ok = v) });
    } catch {
      ok = false;
    }
    codes.set(code, ok ? c : null);
  }
  return codes.get(code)!;
}

export async function shopLogo(p: Profile): Promise<HTMLImageElement | null> {
  return p.logo ? loadImage(p.logo).catch(() => null) : null;
}
const fitBox = (img: HTMLImageElement, w: number, hh: number) => {
  const s = Math.min(w / img.naturalWidth, hh / img.naturalHeight);
  return { w: img.naturalWidth * s, h: img.naturalHeight * s };
};

// ---------------------------------------------------------------------------
// Paper jobs: draw once, use as preview, print or PDF
// ---------------------------------------------------------------------------
export interface Job {
  w: number;
  h: number;
  title: string;
  draw(p: Painter): void | Promise<void>;
}
export async function jobPdf(j: Job): Promise<Blob> {
  const p = await pdfPainter(j.w, j.h, j.title);
  await j.draw(p);
  return p.blob();
}
export async function jobPages(j: Job, pxPerMm: number): Promise<HTMLCanvasElement[]> {
  const p = canvasPainter(j.w, j.h, pxPerMm);
  await j.draw(p);
  return p.pages;
}
/** First page only, and how many there are. */
export async function jobPreview(j: Job, pxPerMm: number): Promise<{ first: HTMLCanvasElement; count: number }> {
  const p = canvasPainter(j.w, j.h, pxPerMm, (c, i) => i && (c.width = c.height = 0));
  await j.draw(p);
  return { first: p.pages[0], count: p.pages.length };
}
export async function printJob(j: Job): Promise<void> {
  // Turn each page into a picture as soon as it is drawn and free its canvas: phones run out of canvas memory after a few A4 pages.
  const srcs: string[] = [];
  const keep = (c: HTMLCanvasElement) => {
    srcs.push(c.toDataURL('image/png'));
    c.width = c.height = 0;
  };
  const p = canvasPainter(j.w, j.h, 10, keep);
  await j.draw(p);
  keep(p.pages[p.pages.length - 1]);
  await printFrame(
    j.title,
    `@page{size:${j.w}mm ${j.h}mm;margin:0}html,body{margin:0}img{display:block;width:${j.w}mm;height:${j.h - 0.5}mm;break-after:page}img:last-child{break-after:auto}`,
    srcs.map((src) => h('img', { src, alt: '' })),
  );
}
async function printFrame(title: string, css: string, nodes: HTMLElement[], size?: (doc: Document) => string) {
  const f = h('iframe', { title: 'Print', style: 'position:fixed;left:-9999px;top:0;width:220mm;height:300mm;border:0' });
  document.body.append(f);
  const doc = f.contentDocument!;
  const style = doc.createElement('style');
  style.textContent = css;
  doc.title = title;
  doc.head.append(style);
  doc.body.append(...nodes);
  await Promise.all([...doc.images].map((i) => i.decode().catch(() => undefined)));
  if (size) style.textContent += size(doc);
  await sleep(30);
  const win = f.contentWindow!;
  const done = () => f.remove();
  win.addEventListener('afterprint', () => setTimeout(done, 500));
  setTimeout(done, 120_000);
  win.focus();
  win.print();
}

// ---------------------------------------------------------------------------
// Thermal receipt (HTML, so the printer driver gets real text)
// ---------------------------------------------------------------------------
/** Also used for the on-screen preview. A receipt is black ink on white paper in both themes. */
export const RECEIPT_CSS = `
.sk-rcpt{box-sizing:border-box;background:#fff;color:#000;font:12.5px/1.35 Arial,Helvetica,"Noto Sans","Noto Sans Devanagari",sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.sk-rcpt[data-paper="58"]{width:58mm;padding:3mm 5mm 5mm}
.sk-rcpt[data-paper="80"]{width:80mm;padding:4mm 4mm 6mm;font-size:12.5px}
.sk-rcpt .c{text-align:center}
.sk-rcpt .shop{font-size:1.45em;font-weight:700;line-height:1.2}
.sk-rcpt .logo{display:block;margin:0 auto 1.5mm;max-width:30mm;max-height:14mm;filter:grayscale(1) contrast(1.3)}
.sk-rcpt .kind{font-weight:700;letter-spacing:.02em;margin-top:1.5mm}
.sk-rcpt .r{display:flex;justify-content:space-between;gap:3mm}
.sk-rcpt .r>:last-child{text-align:right;white-space:nowrap}
.sk-rcpt .r.w>:first-child{flex:none}
.sk-rcpt .r.w>:last-child{white-space:normal;min-width:0}
.sk-rcpt .r.no{flex-wrap:wrap;gap:0 1.5mm;font-size:.94em}
.sk-rcpt .r.no>*{white-space:nowrap}
.sk-rcpt .cut{border-top:1px dashed #000;margin:1.6mm 0}
.sk-rcpt .it{margin:.9mm 0}
.sk-rcpt .it b{font-weight:700}
.sk-rcpt .tot{font-size:1.5em;font-weight:700;line-height:1.3}
.sk-rcpt .qr{display:block;width:32mm;height:32mm;margin:1mm auto 0;image-rendering:pixelated}
.sk-rcpt table{width:100%;border-collapse:collapse;font-size:.9em}
.sk-rcpt th,.sk-rcpt td{padding:0;text-align:right;font-weight:400}
.sk-rcpt th:first-child,.sk-rcpt td:first-child{text-align:left}
.sk-rcpt .void{border:2px solid #000;font-weight:700;text-align:center;font-size:1.3em;margin:1.5mm 0}
.sk-rcpt .pre{white-space:pre-line}
`;
export async function receipt(b: Bill, paper: Exclude<Paper, 'a4'>, prof: Pick<Profile, 'logo' | 'footer'>): Promise<HTMLElement> {
  const link = billUpiLink(b);
  const qr = link ? (await qrCanvas(link, 6)).toDataURL('image/png') : '';
  const r = (a: string, v: string, cls = '') => h('div', { class: `r ${cls}` }, h('span', null, a), h('span', null, v));
  const cut = () => h('div', { class: 'cut' });
  const tax = b.gst ? taxByRate(b.lines).filter((t) => t.gst) : [];
  return h(
    'div',
    { class: 'sk-rcpt', dataset: { paper, noTranslate: '1' } },
    prof.logo ? h('img', { class: 'logo', src: prof.logo, alt: '' }) : null,
    h('div', { class: 'c shop' }, b.shop.name || 'My shop'),
    b.shop.address ? h('div', { class: 'c pre' }, b.shop.address) : null,
    b.shop.phone ? h('div', { class: 'c' }, `Phone ${b.shop.phone}`) : null,
    b.shop.gstin ? h('div', { class: 'c' }, `GSTIN ${b.shop.gstin}`) : null,
    h('div', { class: 'c kind' }, b.title),
    b.shop.gstMode === 'composition' ? h('div', { class: 'c' }, 'Composition taxable person, not eligible to collect tax on supplies') : null,
    b.cancelled ? h('div', { class: 'void' }, 'CANCELLED') : null,
    cut(),
    r(b.no, `${niceDate(b.date)}, ${niceTime(b.at)}`, 'no'),
    b.customer.name ? r('Customer', b.customer.name, 'w') : null,
    cut(),
    b.lines.map((l) => h('div', { class: 'it' }, h('b', null, l.name), r(`${qtyText(l.qty)} ${l.unit} x ${amount(l.rate)}${b.gst && l.gst && !l.incl ? ' + GST' : ''}`, amount(l.full)))),
    cut(),
    b.discount ? [r('Items total', amount(b.sub)), r('Discount', `-${amount(b.discount)}`)] : null,
    b.round ? r('Round off', `${b.round > 0 ? '+' : ''}${amount(b.round)}`) : null,
    r('TOTAL', rupees(b.total), 'tot'),
    b.pays.cash ? r('Paid by cash', amount(b.pays.cash)) : null,
    b.pays.card ? r('Paid by card', amount(b.pays.card)) : null,
    b.pays.upi ? r('By UPI', amount(b.pays.upi)) : null,
    b.credit ? r('On khata (to pay)', amount(b.credit)) : null,
    tax.length
      ? [
          cut(),
          h(
            'table',
            null,
            h('tr', null, ['GST', 'Taxable', 'CGST', 'SGST'].map((x) => h('th', null, x))),
            tax.map((t) => h('tr', null, [`${t.gst / 100}%`, amount(t.taxable), amount(t.half), amount(t.half)].map((x) => h('td', null, x)))),
          ),
        ]
      : null,
    qr ? [cut(), h('div', { class: 'c' }, `Scan to pay ${rupees(scanAmount(b))} by UPI`), h('img', { class: 'qr', src: qr, alt: 'UPI QR code' }), h('div', { class: 'c' }, b.shop.upi)] : null,
    prof.footer ? [cut(), h('div', { class: 'c pre' }, prof.footer)] : null,
  );
}
export async function printReceipt(b: Bill, paper: Exclude<Paper, 'a4'>, prof: Pick<Profile, 'logo' | 'footer'>) {
  const el = await receipt(b, paper, prof);
  await printFrame(`Bill ${b.no}`, `html,body{margin:0;background:#fff}${RECEIPT_CSS}`, [el], (doc) => {
    // Rolls have no fixed length: make the page exactly as long as the bill.
    const mm = Math.ceil((doc.querySelector('.sk-rcpt')!.getBoundingClientRect().height * 25.4) / 96) + 2;
    return `@page{size:${paper}mm ${Math.max(mm, Number(paper) + 1)}mm;margin:0}`;
  });
}

// ---------------------------------------------------------------------------
// A4 bill
// ---------------------------------------------------------------------------
const INK = '#17211d';
const SOFT = '#5d6963';
const RULE = '#d5dcd8';
const TINT = '#f1f5f3';
const BRAND = '#0b6b4f';

export async function drawBill(p: Painter, b: Bill, prof: Profile, logo: HTMLImageElement | null) {
  const M = 15;
  const R = p.w - M;
  const link = billUpiLink(b);
  const qr = link ? await qrCanvas(link) : null;
  if (b.cancelled) {
    p.rect(M, 4, R - M, 7.5, { fill: '#fdecea', stroke: '#b42318', lw: 0.4, r: 1 });
    p.text('CANCELLED', p.w / 2, 9.4, { size: 12, bold: true, color: '#b42318', align: 'center' });
  }
  let y = 20;
  let x = M;
  if (logo) {
    const s = fitBox(logo, 34, 20);
    p.image(logo, M, 14, s.w, s.h);
    x = M + s.w + 5;
  }
  const headW = p.w * 0.56 - x;
  for (const ln of wrap(p, b.shop.name || 'My shop', headW, 16, true, 2)) {
    p.text(ln, x, y, { size: 16, bold: true, color: INK });
    y += 6.6;
  }
  const info = [b.shop.address, b.shop.phone && `Phone ${b.shop.phone}`, b.shop.gstin && `GSTIN ${b.shop.gstin}`, b.gst && stateOf(b.shop.gstin) && `State: ${stateOf(b.shop.gstin)} (${b.shop.gstin.slice(0, 2)})`].filter(Boolean).join('\n');
  for (const ln of wrap(p, info, headW, 9)) {
    p.text(ln, x, y, { size: 9, color: SOFT });
    y += 4.3;
  }
  p.text(b.title, R, 20, { size: b.title.length > 14 ? 11 : 15, bold: true, color: BRAND, align: 'right' });
  let my = 27;
  for (const [k, v] of [['Bill no.', b.no], ['Date', niceDate(b.date)], ['Time', niceTime(b.at)]]) {
    p.text(k, R - 32, my, { size: 9, color: SOFT, align: 'right' });
    p.text(v, R, my, { size: 9, bold: true, color: INK, align: 'right' });
    my += 5;
  }
  y = Math.max(y, my, logo ? 38 : 0) + 3;
  if (b.shop.gstMode === 'composition') {
    p.text('Composition taxable person, not eligible to collect tax on supplies', M, y, { size: 8.5, color: SOFT });
    y += 6;
  }
  if (b.customer.name) {
    p.rect(M, y, R - M, 12, { fill: TINT, r: 1.5 });
    p.text('Bill to', M + 4, y + 7.4, { size: 8.5, color: SOFT });
    p.text(wrap(p, b.customer.name, 90, 10.5, true, 1)[0] ?? '', M + 18, y + 7.5, { size: 10.5, bold: true, color: INK });
    if (b.customer.phone) p.text(b.customer.phone, R - 4, y + 7.5, { size: 9.5, color: INK, align: 'right' });
    y += 17;
  }
  // Items
  const gst = b.gst;
  const cQty = gst ? 118 : 132;
  const cRate = gst ? 146 : 162;
  const cGst = 163;
  const nameW = cQty - 20 - (M + 9);
  const head = () => {
    p.rect(M, y, R - M, 8, { fill: BRAND, r: 1 });
    const t = (s: string, at: number, align: 'left' | 'right' = 'right') => p.text(s, at, y + 5.4, { size: 8.5, bold: true, color: '#ffffff', align });
    t('#', M + 3, 'left');
    t('Item', M + 9, 'left');
    t('Qty', cQty);
    t('Rate', cRate);
    if (gst) t('GST', cGst);
    t('Amount', R - 3);
    y += 8;
  };
  const room = (need: number, again = false) => {
    if (y + need <= p.h - 18) return;
    p.page();
    y = 18;
    if (again) head();
  };
  head();
  b.lines.forEach((l, i) => {
    const names = wrap(p, l.name, nameW, 10);
    const hh = names.length * 4.6 + (gst && l.hsn ? 3.6 : 0) + 3.6;
    room(hh, true);
    let ty = y + 5.4;
    p.text(String(i + 1), M + 3, ty, { size: 9, color: SOFT });
    p.text(`${qtyText(l.qty)} ${l.unit}`, cQty, ty, { size: 9.5, color: INK, align: 'right' });
    p.text(amount(l.rate) + (gst && l.gst && !l.incl ? ' +' : ''), cRate, ty, { size: 9.5, color: INK, align: 'right' });
    if (gst) p.text(`${l.gst / 100}%`, cGst, ty, { size: 9.5, color: INK, align: 'right' });
    p.text(amount(l.full), R - 3, ty, { size: 9.5, color: INK, align: 'right' });
    for (const n of names) {
      p.text(n, M + 9, ty, { size: 10, color: INK });
      ty += 4.6;
    }
    if (gst && l.hsn) p.text(`HSN ${l.hsn}`, M + 9, ty - 0.8, { size: 8, color: SOFT });
    y += hh;
    p.rect(M, y, R - M, 0.01, { stroke: RULE });
  });
  if (gst && b.lines.some((l) => l.gst && !l.incl)) {
    room(8);
    p.text('+ GST is added to this rate. Other rates include GST. Amounts include GST.', M, y + 4.6, { size: 8, color: SOFT });
    y += 4;
  }
  y += 5;
  // Totals (right) with tax table, words and QR (left)
  const tax = gst ? taxByRate(b.lines) : [];
  const words = wrap(p, rupeesInWords((b.total / 100).toFixed(2)), 88, 9.5, true);
  const rows: [string, string][] = [];
  if (b.discount) rows.push(['Items total', amount(b.sub)], ['Discount', `-${amount(b.discount)}`]);
  if (gst) rows.push(['Taxable value', amount(b.taxable)], ['CGST', amount(b.cgst)], ['SGST / UTGST', amount(b.sgst)]);
  if (b.round) rows.push(['Round off', `${b.round > 0 ? '+' : ''}${amount(b.round)}`]);
  const paid = (Object.entries(b.pays) as [string, number][]).filter(([, v]) => v).map(([k, v]): [string, string] => [k === 'upi' ? 'By UPI' : `Paid by ${k}`, amount(v)]);
  if (b.credit) paid.push(['On khata (to pay)', amount(b.credit)]);
  const rightH = rows.length * 5.6 + 13 + paid.length * 5.6;
  const leftH = (tax.length ? tax.length * 5 + 9 : 0) + words.length * 4.6 + 8 + (qr ? 36 : 0);
  room(Math.max(rightH, leftH) + 22);
  const top = y;
  const tx = R - 72;
  for (const [k, v] of rows) {
    p.text(k, tx, y + 4, { size: 9.5, color: SOFT });
    p.text(v, R - 3, y + 4, { size: 9.5, color: INK, align: 'right' });
    y += 5.6;
  }
  p.rect(tx - 3, y + 1, R - tx + 3, 10, { fill: BRAND, r: 1.2 });
  p.text('Total', tx, y + 7.6, { size: 12, bold: true, color: '#ffffff' });
  p.text(rupees(b.total), R - 3, y + 7.6, { size: 13, bold: true, color: '#ffffff', align: 'right' });
  y += 14;
  for (const [k, v] of paid) {
    p.text(k, tx, y + 4, { size: 9.5, color: SOFT });
    p.text(v, R - 3, y + 4, { size: 9.5, bold: true, color: INK, align: 'right' });
    y += 5.6;
  }
  const rightEnd = y;
  y = top;
  if (tax.length) {
    const c = [M, M + 38, M + 63, M + 88];
    ['GST rate', 'Taxable', 'CGST', 'SGST'].forEach((t, i) => p.text(t, c[i], y + 4, { size: 8, bold: true, color: SOFT, align: i ? 'right' : 'left' }));
    y += 5.6;
    p.rect(M, y, 88, 0.01, { stroke: RULE });
    for (const t of tax) {
      [`${t.gst / 100}%`, amount(t.taxable), t.gst ? `${amount(t.half)}` : '-', t.gst ? `${amount(t.half)}` : '-'].forEach((s, i) => p.text(s, c[i], y + 4, { size: 8.5, color: INK, align: i ? 'right' : 'left' }));
      y += 5;
    }
    y += 3.4;
  }
  p.text('Amount in words', M, y + 3, { size: 8, color: SOFT });
  y += 7.6;
  for (const w of words) {
    p.text(w, M, y, { size: 9.5, bold: true, color: INK });
    y += 4.6;
  }
  if (qr) {
    p.image(qr, M - 1.5, y, 34, 34);
    p.text(`Scan to pay ${rupees(scanAmount(b))}`, M + 36, y + 13, { size: 10.5, bold: true, color: INK });
    p.text('Use any UPI app', M + 36, y + 18, { size: 9, color: SOFT });
    for (const [i, ln] of wrap(p, b.shop.upi, 48, 9, false, 2).entries()) p.text(ln, M + 36, y + 23 + i * 4.3, { size: 9, color: SOFT });
    y += 36;
  }
  y = Math.max(y, rightEnd) + 6;
  p.text(`For ${wrap(p, b.shop.name || 'My shop', 60, 9.5, true, 1)[0]}`, R, y, { size: 9.5, bold: true, color: INK, align: 'right' });
  p.text('Authorised signatory', R, y + 14, { size: 8.5, color: SOFT, align: 'right' });
  if (prof.footer) for (const [i, ln] of wrap(p, prof.footer, 100, 9, false, 3).entries()) p.text(ln, M, y + 6 + i * 4.3, { size: 9, color: SOFT });
}
export function billJob(bills: Bill[], prof: Profile, title = bills.length === 1 ? `Bill ${bills[0].no}` : 'Bills'): Job {
  return {
    w: 210, h: 297, title,
    async draw(p) {
      const logo = await shopLogo(prof);
      for (const [i, b] of bills.entries()) {
        if (i) p.page();
        if (i % 10 === 9) await sleep(0); // keep the page alive during a long job
        await drawBill(p, b, prof, logo);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Khata statement
// ---------------------------------------------------------------------------
export function statementJob(c: Customer, entries: Entry[], prof: Profile): Job {
  return {
    w: 210, h: 297, title: `Khata ${c.name}`,
    async draw(p) {
      const M = 15;
      const R = p.w - M;
      const logo = await shopLogo(prof);
      let x = M;
      if (logo) {
        const s = fitBox(logo, 26, 16);
        p.image(logo, M, 13, s.w, s.h);
        x += s.w + 4;
      }
      p.text(wrap(p, prof.name || 'My shop', 100, 15, true, 1)[0], x, 20, { size: 15, bold: true, color: INK });
      p.text(prof.phone ? `Phone ${prof.phone}` : '', x, 26, { size: 9, color: SOFT });
      p.text('KHATA STATEMENT', R, 20, { size: 12, bold: true, color: BRAND, align: 'right' });
      p.text(niceDate(new Date().toLocaleDateString('en-CA')), R, 26, { size: 9, color: SOFT, align: 'right' });
      const bal = balances(entries).get(c.id) ?? 0;
      p.rect(M, 34, R - M, 16, { fill: TINT, r: 1.5 });
      p.text(wrap(p, c.name, 90, 12, true, 1)[0], M + 4, 41, { size: 12, bold: true, color: INK });
      p.text(c.phone, M + 4, 46.5, { size: 9, color: SOFT });
      p.text(bal < 0 ? 'Advance with shop' : 'Balance to pay', R - 4, 40, { size: 8.5, color: SOFT, align: 'right' });
      p.text(rupees(Math.abs(bal)), R - 4, 46.8, { size: 14, bold: true, color: INK, align: 'right' });
      let y = 56;
      const cols = [M + 3, M + 32, 135, 163, R - 3];
      const head = () => {
        p.rect(M, y, R - M, 8, { fill: BRAND, r: 1 });
        ['Date', 'Details', 'Udhaar', 'Paid', 'Balance'].forEach((t, i) => p.text(t, cols[i], y + 5.4, { size: 8.5, bold: true, color: '#ffffff', align: i > 1 ? 'right' : 'left' }));
        y += 8;
      };
      head();
      let run = 0;
      for (const e of [...entries].filter((e) => e.custId === c.id).sort(byDate)) {
        run += e.kind === 'credit' ? e.amount : -e.amount;
        if (y > p.h - 22) {
          p.page();
          y = 18;
          head();
        }
        const note = e.note || (e.kind === 'credit' ? 'Udhaar' : `Payment by ${e.mode === 'upi' ? 'UPI' : e.mode}`);
        [niceDate(e.date), wrap(p, note, 68, 9.5, false, 1)[0] ?? '', e.kind === 'credit' ? amount(e.amount) : '', e.kind === 'payment' ? amount(e.amount) : '', amount(run)].forEach((t, i) => p.text(t, cols[i], y + 5, { size: 9.5, color: INK, align: i > 1 ? 'right' : 'left' }));
        y += 7.4;
        p.rect(M, y, R - M, 0.01, { stroke: RULE });
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Price tags
// ---------------------------------------------------------------------------
export const TAG_SIZES = [
  { value: 'a4-24', label: '24 on A4 (64 × 34 mm)', w: 63.5, h: 33.9, cols: 3, rows: 8, gx: 2.5, sheet: true },
  { value: 'a4-10', label: '10 on A4 (99 × 57 mm)', w: 99.1, h: 57, cols: 2, rows: 5, gx: 2.5, sheet: true },
  { value: 'a4-65', label: '65 on A4 (38 × 21 mm)', w: 38.1, h: 21.2, cols: 5, rows: 13, gx: 2.5, sheet: true },
  { value: 'roll-50', label: 'Label roll 50 × 25 mm', w: 50, h: 25, cols: 1, rows: 1, gx: 0, sheet: false },
  { value: 'roll-38', label: 'Label roll 38 × 25 mm', w: 38, h: 25, cols: 1, rows: 1, gx: 0, sheet: false },
] as const;
export interface TagOpts {
  size: string;
  skip: number;
  shop: boolean;
  mrp: boolean;
  barcode: boolean;
  lines: boolean;
}
export function tagsJob(list: { item: Item; copies: number }[], o: TagOpts, prof: Profile, gst: boolean): Job {
  const s = TAG_SIZES.find((x) => x.value === o.size) ?? TAG_SIZES[0];
  return {
    w: s.sheet ? 210 : s.w, h: s.sheet ? 297 : s.h, title: 'Price tags',
    async draw(p) {
      const perPage = s.cols * s.rows;
      const x0 = (p.w - s.cols * s.w - (s.cols - 1) * s.gx) / 2;
      const y0 = (p.h - s.rows * s.h) / 2;
      let n = s.sheet ? Math.min(perPage - 1, Math.max(0, o.skip)) : 0;
      for (const { item, copies } of list) {
        const code = o.barcode && item.barcode ? await barcodeCanvas(item.barcode) : null;
        for (let k = 0; k < copies; k++, n++) {
          if (n && n % perPage === 0) {
            p.page();
            await sleep(0);
          }
          const i = n % perPage;
          drawTag(p, item, x0 + (i % s.cols) * (s.w + s.gx), y0 + Math.floor(i / s.cols) * s.h, s.w, s.h, o, prof, gst, code, s.sheet);
        }
      }
    },
  };
}
function drawTag(p: Painter, it: Item, x: number, y: number, w: number, hh: number, o: TagOpts, prof: Profile, gst: boolean, code: HTMLCanvasElement | null, sheet: boolean) {
  const k = Math.min(w / 63.5, hh / 33.9); // everything scales with the label
  const pad = Math.max(1.6, 3 * k);
  if (o.lines && sheet) p.rect(x, y, w, hh, { stroke: '#b9c3be', lw: 0.15, dash: true });
  const inner = w - 2 * pad;
  let ty = y + pad;
  if (o.shop && prof.name) {
    const fs = Math.max(4.5, 6.5 * k);
    p.text(wrap(p, prof.name, inner, fs, false, 1)[0], x + w / 2, ty + fs * PT * 0.8, { size: fs, color: SOFT, align: 'center' });
    ty += fs * PT * 1.25;
  }
  const nameSize = Math.max(6, 10 * k);
  for (const ln of wrap(p, it.name, inner, nameSize, true, code && k < 0.75 ? 1 : 2)) {
    p.text(ln, x + w / 2, ty + nameSize * PT * 0.85, { size: nameSize, bold: true, align: 'center' });
    ty += nameSize * PT * 1.12;
  }
  const codeH = code ? 8 * k + Math.max(4.5, 6 * k) * PT * 1.25 : 0;
  const small = Math.max(4.5, 6.5 * k);
  const extra = [it.unit !== 'pc' ? `per ${it.unit}` : '', gst && it.gst ? (it.incl ? 'incl. GST' : '+ GST') : ''].filter(Boolean).join(', ');
  const showMrp = o.mrp && it.mrp > it.price;
  const bottom = y + hh - pad - codeH;
  const space = bottom - ty - (extra ? small * PT * 1.15 : 0);
  let ps = Math.min(22 * k, (space / PT) * 1.05);
  const price = rupees(it.price);
  const mrp = showMrp ? `MRP ${rupees(it.mrp)}` : '';
  const wide = () => p.width(price, ps, true) + (mrp ? 2 * k + p.width(mrp, small) : 0);
  while (ps > 6 && wide() > inner) ps -= 0.5;
  const total = wide();
  const base = ty + (space + ps * PT * 0.72) / 2;
  const px = x + (w - total) / 2;
  p.text(price, px, base, { size: ps, bold: true });
  if (mrp) {
    const mw = p.width(mrp, small);
    p.text(mrp, px + total - mw, base, { size: small, color: SOFT });
    p.rect(px + total - mw, base - small * PT * 0.28, mw, 0.01, { stroke: SOFT, lw: 0.2 });
  }
  if (extra) p.text(extra, x + w / 2, bottom - small * PT * 0.3, { size: small, color: SOFT, align: 'center' });
  if (code) {
    const bw = Math.min(inner - 2, 40 * k * 1.1);
    const by = y + hh - pad - codeH + 0.6 * k;
    p.image(code, x + (w - bw) / 2, by, bw, 8 * k);
    const fs = Math.max(4.5, 6 * k);
    p.text(it.barcode, x + w / 2, by + 8 * k + fs * PT * 1.1, { size: fs, align: 'center' });
  }
}

// ---------------------------------------------------------------------------
// UPI counter card
// ---------------------------------------------------------------------------
export const CARD_SIZES = [
  { value: 'a6', label: 'A6, small stand', w: 105, h: 148 },
  { value: 'a5', label: 'A5, counter', w: 148, h: 210 },
  { value: 'a4', label: 'A4, wall', w: 210, h: 297 },
];
export const CARD_COLORS = [
  { value: '#0b6b4f', label: 'Green' },
  { value: '#1f4b99', label: 'Blue' },
  { value: '#8a2b4d', label: 'Maroon' },
  { value: '#1d2320', label: 'Black' },
];
export interface CardOpts {
  size: string;
  color: string;
  hindi: boolean;
  phone: boolean;
}
export function cardJob(o: CardOpts, prof: Profile): Job {
  const s = CARD_SIZES.find((x) => x.value === o.size) ?? CARD_SIZES[0];
  return {
    w: s.w, h: s.h, title: 'UPI counter card',
    async draw(p) {
      const k = p.w / 105;
      const mid = p.w / 2;
      const qr = await qrCanvas(shopUpiLink(prof), 12);
      const logo = await shopLogo(prof);
      p.rect(0, 0, p.w, p.h, { fill: o.color });
      p.text('Scan to pay', mid, 17 * k, { size: 25 * k, bold: true, color: '#ffffff', align: 'center' });
      p.text(o.hindi ? 'स्कैन करें, भुगतान करें' : 'with any UPI app', mid, 25 * k, { size: 12 * k, color: '#ffffff', align: 'center' });
      // paper
      const top = 31 * k;
      p.rect(6 * k, top, p.w - 12 * k, p.h - top - 6 * k, { fill: '#ffffff', r: 5 * k });
      let y = top + 6 * k;
      if (logo) {
        const b = fitBox(logo, 40 * k, 11 * k);
        p.image(logo, mid - b.w / 2, y, b.w, b.h);
        y += 13 * k;
      }
      const lines = wrap(p, prof.name || 'My shop', p.w - 24 * k, 16 * k, true, logo ? 1 : 2);
      for (const ln of lines) {
        p.text(ln, mid, y + 4.5 * k, { size: 16 * k, bold: true, align: 'center' });
        y += 7 * k;
      }
      y += 2 * k;
      const foot = p.h - 6 * k - (o.phone && prof.phone ? 15 : 10) * k;
      const q = Math.min(70 * k, foot - y - 3 * k);
      const qy = y + (foot - y - q) / 2 - 1 * k;
      p.rect(mid - q / 2 - 1 * k, qy - 1 * k, q + 2 * k, q + 2 * k, { stroke: o.color, lw: 0.7 * k, r: 3 * k });
      p.image(qr, mid - q / 2, qy, q, q);
      let fs = 11 * k;
      while (fs > 5 && p.width(prof.upi, fs, true) > p.w - 22 * k) fs -= 0.5;
      p.text(prof.upi, mid, foot + 4 * k, { size: fs, bold: true, align: 'center' });
      if (o.phone && prof.phone) p.text(`Phone ${prof.phone}`, mid, foot + 9.5 * k, { size: 9 * k, color: SOFT, align: 'center' });
    },
  };
}
/** Read the QR on the finished card back, to be sure a phone will see the right UPI ID. */
export async function cardScans(o: CardOpts, prof: Profile): Promise<boolean> {
  const { default: jsQR } = await import('jsqr');
  const [c] = await jobPages(cardJob({ ...o, size: 'a6' }, prof), 8);
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
  return jsQR(d.data, d.width, d.height)?.data === shopUpiLink(prof);
}
