/** Watermark, page numbers, header & footer, date stamp and Bates numbering. */
import { h, button, loadImage, setChildren, downloadText } from '../../lib/ui';
import { PL } from './_doc';
import { stampTool, FONT_OPTIONS, POSITIONS, PAGE_SCOPE, hexToRgb, placeText, embedFont } from './_stamp';
import { plainText } from './_build';
import type { OptionSpec } from '../../lib/options';

const { degrees } = PL;

// ---------------------------------------------------------------------------
// Watermark
// ---------------------------------------------------------------------------
const watermark = stampTool({
  suffix: '-watermarked',
  runLabel: 'Add watermark',
  extra: (change) => {
    let image: { bytes: Uint8Array; png: boolean; w: number; h: number; name: string } | null = null;
    const info = h('span', { class: 'tk-hint' }, 'PNG with transparency works best.');
    const fileIn = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/svg+xml', style: 'display:none' });
    fileIn.addEventListener('change', async () => {
      const f = fileIn.files?.[0];
      fileIn.value = '';
      if (!f) return;
      const url = URL.createObjectURL(f);
      try {
        const img = await loadImage(url);
        let bytes = new Uint8Array(await f.arrayBuffer());
        let png = bytes[0] === 0x89;
        const jpg = bytes[0] === 0xff && bytes[1] === 0xd8;
        if (!png && !jpg) {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth || 800;
          c.height = img.naturalHeight || 800;
          c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
          const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
          bytes = new Uint8Array(await b!.arrayBuffer());
          png = true;
        }
        image = { bytes, png, w: img.naturalWidth, h: img.naturalHeight, name: f.name };
        info.textContent = `${f.name} (${img.naturalWidth}×${img.naturalHeight})`;
        change();
      } catch (e: any) {
        info.textContent = e.message;
      } finally {
        URL.revokeObjectURL(url);
      }
    });
    const el = h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Watermark image'), h('div', { class: 'tk-row' }, fileIn, button('Choose image', { size: 'sm', icon: 'image', onClick: () => fileIn.click() }), info));
    return { el, state: () => ({ image }), sync: (o) => (el.hidden = o.kind !== 'image') };
  },
  options: [
    { key: 'kind', label: 'Watermark type', type: 'segmented', options: [{ value: 'text', label: 'Text' }, { value: 'image', label: 'Image / logo' }], default: 'text' },
    { key: 'text', label: 'Text', type: 'text', default: 'CONFIDENTIAL', showIf: (v) => v.kind === 'text' },
    { key: 'font', label: 'Font', type: 'select', options: FONT_OPTIONS, default: 'Helvetica-Bold', showIf: (v) => v.kind === 'text' },
    { key: 'size', label: 'Size (% of page width)', type: 'range', min: 5, max: 100, default: 50, unit: '%' },
    { key: 'color', label: 'Colour', type: 'color', default: '#e11d48', showIf: (v) => v.kind === 'text' },
    { key: 'opacity', label: 'Opacity', type: 'range', min: 5, max: 100, default: 25, unit: '%' },
    {
      key: 'layout',
      label: 'Layout',
      type: 'select',
      options: [
        { value: 'diagonal', label: 'Centered, diagonal' },
        { value: 'center', label: 'Centered, horizontal' },
        { value: 'tile', label: 'Tiled across the page' },
        { value: 'position', label: 'At a position…' },
      ],
      default: 'diagonal',
    },
    { key: 'angle', label: 'Angle', type: 'range', min: -90, max: 90, default: 45, unit: '°', showIf: (v) => v.layout === 'tile' || v.layout === 'diagonal' },
    { key: 'pos', label: 'Position', type: 'select', options: POSITIONS, default: 'bottom-right', showIf: (v) => v.layout === 'position' },
    { key: 'layer', label: 'Layer', type: 'segmented', options: [{ value: 'over', label: 'Over content' }, { value: 'under', label: 'Behind content' }], default: 'over' },
    ...PAGE_SCOPE,
  ],
  behind: (o) => o.layer === 'under',
  prepare: async (doc, o, ex) => {
    const font = await embedFont(doc, o.font);
    let img: PL.PDFImage | null = null;
    if (o.kind === 'image') {
      if (!ex?.image) throw new Error('Choose an image for the watermark.');
      img = ex.image.png ? await doc.embedPng(ex.image.bytes) : await doc.embedJpg(ex.image.bytes);
    }
    return { font, img, kind: o.kind };
  },
  draw: (page, c) => {
    const { o, res, width: W, height: H } = c;
    const opacity = o.opacity / 100;
    // Item size
    let iw: number;
    let ih: number;
    let fontSize = 0;
    const text = plainText(String(o.text ?? '').trim() || ' ');
    if (res.kind === 'image' && res.img) {
      iw = (W * o.size) / 100;
      ih = (iw * res.img.height) / res.img.width;
    } else {
      // fit the text to size% of the page width
      const unit = res.font.widthOfTextAtSize(text, 1) || 1;
      fontSize = Math.max(4, Math.min(400, ((W * o.size) / 100) / unit));
      iw = res.font.widthOfTextAtSize(text, fontSize);
      ih = fontSize * 0.72;
    }
    const drawAt = (cx: number, cy: number, angle: number) => {
      // (cx, cy) is the centre of the item; rotate around it
      const rad = (angle * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const x = cx - (iw / 2) * cos + (ih / 2) * sin;
      const y = cy - (iw / 2) * sin - (ih / 2) * cos;
      if (res.kind === 'image' && res.img) page.drawImage(res.img, { x, y, width: iw, height: ih, rotate: degrees(angle), opacity });
      else res.font.draw(page, text, { x, y, size: fontSize, color: o.color, opacity, rotate: angle });
    };
    if (o.layout === 'tile') {
      const stepX = iw * 1.6 + 40;
      const stepY = Math.max(ih * 4, 80);
      let row = 0;
      for (let y = -H * 0.2; y < H * 1.2; y += stepY, row++) for (let x = -W * 0.2 + (row % 2) * (stepX / 2); x < W * 1.2; x += stepX) drawAt(x, y, o.angle);
    } else if (o.layout === 'position') {
      const p = placeText(o.pos, W, H, iw, ih / 0.72, 28);
      drawAt(p.x + iw / 2, p.y + ih / 2, 0);
    } else drawAt(W / 2, H / 2, o.layout === 'center' ? 0 : o.angle);
  },
});

// ---------------------------------------------------------------------------
// Page numbers
// ---------------------------------------------------------------------------
function roman(n: number): string {
  if (n <= 0 || n >= 4000) return String(n);
  const m: [number, string][] = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']];
  let s = '';
  for (const [v, r] of m) while (n >= v) ((s += r), (n -= v));
  return s;
}
function letters(n: number): string {
  let s = '';
  while (n > 0) {
    n--;
    s = String.fromCharCode(97 + (n % 26)) + s;
    n = Math.floor(n / 26);
  }
  return s;
}

const pageNumbers = stampTool({
  suffix: '-numbered',
  runLabel: 'Add page numbers',
  options: [
    {
      key: 'format',
      label: 'Format',
      type: 'select',
      options: [
        { value: '{n}', label: '1, 2, 3' },
        { value: 'Page {n}', label: 'Page 1' },
        { value: 'Page {n} of {total}', label: 'Page 1 of 10' },
        { value: '{n} / {total}', label: '1 / 10' },
        { value: '{n} of {total}', label: '1 of 10' },
        { value: '- {n} -', label: '- 1 -' },
        { value: 'roman', label: 'i, ii, iii' },
        { value: 'ROMAN', label: 'I, II, III' },
        { value: 'letters', label: 'a, b, c' },
        { value: 'custom', label: 'Custom text…' },
      ],
      default: 'Page {n} of {total}',
    },
    { key: 'custom', label: 'Custom text', type: 'text', default: 'Page {n} of {total}', hint: '{n} = page number, {total} = number of pages', showIf: (v) => v.format === 'custom' },
    { key: 'pos', label: 'Position', type: 'select', options: POSITIONS.filter((p) => !p.value.startsWith('middle')), default: 'bottom-center' },
    { key: 'mirror', label: 'Mirror left/right on even pages (books)', type: 'checkbox', default: false, showIf: (v) => !String(v.pos).endsWith('center') },
    { key: 'start', label: 'First number', type: 'number', default: 1, min: 0 },
    { key: 'from', label: 'Start numbering on page', type: 'number', default: 1, min: 1, hint: 'Pages before it get no number (e.g. 2 to skip a cover).' },
    { key: 'countAll', label: 'Total counts only numbered pages', type: 'checkbox', default: true },
    { key: 'font', label: 'Font', type: 'select', options: FONT_OPTIONS, default: 'Helvetica' },
    { key: 'size', label: 'Font size', type: 'range', min: 6, max: 36, default: 11, unit: ' pt' },
    { key: 'color', label: 'Colour', type: 'color', default: '#333333' },
    { key: 'margin', label: 'Distance from edge', type: 'range', min: 6, max: 90, default: 28, unit: ' pt' },
  ],
  pages: (o, total) => {
    const from = Math.max(1, Math.floor(Number(o.from) || 1));
    return Array.from({ length: total }, (_, i) => i).filter((i) => i >= from - 1);
  },
  prepare: async (doc, o) => ({ font: await embedFont(doc, o.font) }),
  draw: (page, c) => {
    const { o, res, width: W, height: H } = c;
    const from = Math.max(1, Math.floor(Number(o.from) || 1));
    const n = (Number.isFinite(o.start) ? Number(o.start) : 1) + (c.index - (from - 1));
    const total = o.countAll ? c.total - (from - 1) + ((Number.isFinite(o.start) ? Number(o.start) : 1) - 1) : c.total;
    let text: string;
    if (o.format === 'roman') text = roman(n);
    else if (o.format === 'ROMAN') text = roman(n).toUpperCase();
    else if (o.format === 'letters') text = letters(n);
    else text = (o.format === 'custom' ? String(o.custom ?? '') : o.format).replace(/\{n\}/g, String(n)).replace(/\{total\}/g, String(total));
    text = plainText(text);
    const tw = res.font.widthOfTextAtSize(text, o.size);
    const p = placeText(o.pos, W, H, tw, o.size, o.margin, o.mirror, c.index);
    res.font.draw(page, text, { x: p.x, y: p.y, size: o.size, color: o.color });
  },
});

// ---------------------------------------------------------------------------
// Header & footer
// ---------------------------------------------------------------------------
function fillTokens(s: string, c: { index: number; total: number; fileName: string; title: string }, o: any) {
  const now = new Date();
  const d = o.date ? new Date(o.date + 'T00:00:00') : now;
  return s
    .replace(/\{page\}/g, String(c.index + 1))
    .replace(/\{total\}/g, String(c.total))
    .replace(/\{date\}/g, d.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }))
    .replace(/\{time\}/g, now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }))
    .replace(/\{filename\}/g, c.fileName)
    .replace(/\{title\}/g, c.title);
}

const headerFooter = stampTool({
  suffix: '-header-footer',
  runLabel: 'Apply header & footer',
  intro: h('div', { class: 'tk-hint' }, 'Placeholders: {page}, {total}, {date}, {time}, {filename}, {title}.'),
  options: [
    { key: 'hl', label: 'Header left', type: 'text', default: '{title}' },
    { key: 'hc', label: 'Header center', type: 'text', default: '' },
    { key: 'hr', label: 'Header right', type: 'text', default: '{date}' },
    { key: 'fl', label: 'Footer left', type: 'text', default: '{filename}' },
    { key: 'fc', label: 'Footer center', type: 'text', default: '' },
    { key: 'fr', label: 'Footer right', type: 'text', default: 'Page {page} of {total}' },
    { key: 'line', label: 'Draw a thin line under the header and above the footer', type: 'checkbox', default: false },
    { key: 'font', label: 'Font', type: 'select', options: FONT_OPTIONS, default: 'Helvetica' },
    { key: 'size', label: 'Font size', type: 'range', min: 6, max: 24, default: 9, unit: ' pt' },
    { key: 'color', label: 'Colour', type: 'color', default: '#444444' },
    { key: 'margin', label: 'Distance from edge', type: 'range', min: 8, max: 80, default: 24, unit: ' pt' },
    { key: 'date', label: 'Date for {date}', type: 'date', default: '' },
    ...PAGE_SCOPE,
  ],
  prepare: async (doc, o) => ({ font: await embedFont(doc, o.font) }),
  draw: (page, c) => {
    const { o, res, width: W, height: H } = c;
    const color = hexToRgb(o.color);
    const slots: [string, string][] = [
      ['hl', 'top-left'],
      ['hc', 'top-center'],
      ['hr', 'top-right'],
      ['fl', 'bottom-left'],
      ['fc', 'bottom-center'],
      ['fr', 'bottom-right'],
    ];
    let hasHeader = false;
    let hasFooter = false;
    for (const [k, pos] of slots) {
      const raw = String(o[k] ?? '').trim();
      if (!raw) continue;
      let text = plainText(fillTokens(raw, c, o));
      // keep each slot within a third of the width
      const maxW = (W - 2 * o.margin) / (o[k.replace(/.$/, 'c')] ? 3 : 2) - 6;
      while (text.length > 3 && res.font.widthOfTextAtSize(text, o.size) > maxW) text = text.slice(0, -2) + '…';
      text = plainText(text);
      const tw = res.font.widthOfTextAtSize(text, o.size);
      const p = placeText(pos, W, H, tw, o.size, o.margin);
      res.font.draw(page, text, { x: p.x, y: p.y, size: o.size, color: o.color });
      if (pos.startsWith('top')) hasHeader = true;
      else hasFooter = true;
    }
    if (o.line) {
      if (hasHeader) page.drawLine({ start: { x: o.margin, y: H - o.margin - o.size * 0.72 - 5 }, end: { x: W - o.margin, y: H - o.margin - o.size * 0.72 - 5 }, thickness: 0.5, color });
      if (hasFooter) page.drawLine({ start: { x: o.margin, y: o.margin + o.size + 3 }, end: { x: W - o.margin, y: o.margin + o.size + 3 }, thickness: 0.5, color });
    }
  },
});

// ---------------------------------------------------------------------------
// Date stamp
// ---------------------------------------------------------------------------
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
function formatDate(iso: string, fmt: string): string {
  const d = iso ? new Date(iso + 'T00:00:00') : new Date();
  if (isNaN(d.getTime())) return iso;
  const p2 = (n: number) => String(n).padStart(2, '0');
  const Y = d.getFullYear();
  const M = d.getMonth() + 1;
  const D = d.getDate();
  const monthLong = d.toLocaleDateString('en-US', { month: 'long' });
  const monthShort = d.toLocaleDateString('en-US', { month: 'short' });
  switch (fmt) {
    case 'iso':
      return `${Y}-${p2(M)}-${p2(D)}`;
    case 'dmy':
      return `${p2(D)}/${p2(M)}/${Y}`;
    case 'mdy':
      return `${p2(M)}/${p2(D)}/${Y}`;
    case 'dmy-dot':
      return `${p2(D)}.${p2(M)}.${Y}`;
    case 'long':
      return `${D} ${monthLong} ${Y}`;
    case 'us-long':
      return `${monthLong} ${D}, ${Y}`;
    case 'short':
      return `${D} ${monthShort} ${Y}`;
    default:
      return `${Y}-${p2(M)}-${p2(D)}`;
  }
}

const addDate = stampTool({
  suffix: '-dated',
  runLabel: 'Stamp date',
  options: [
    { key: 'date', label: 'Date', type: 'date', default: today() },
    {
      key: 'fmt',
      label: 'Format',
      type: 'select',
      options: [
        { value: 'iso', label: '2025-01-31' },
        { value: 'dmy', label: '31/01/2025' },
        { value: 'mdy', label: '01/31/2025' },
        { value: 'dmy-dot', label: '31.01.2025' },
        { value: 'long', label: '31 January 2025' },
        { value: 'us-long', label: 'January 31, 2025' },
        { value: 'short', label: '31 Jan 2025' },
      ],
      default: 'long',
    },
    { key: 'prefix', label: 'Text before the date', type: 'text', default: 'Date: ' },
    { key: 'time', label: 'Add the current time', type: 'checkbox', default: false },
    { key: 'pos', label: 'Position', type: 'select', options: POSITIONS, default: 'top-right' },
    { key: 'box', label: 'Draw a stamp border', type: 'checkbox', default: false },
    { key: 'font', label: 'Font', type: 'select', options: FONT_OPTIONS, default: 'Helvetica-Bold' },
    { key: 'size', label: 'Font size', type: 'range', min: 6, max: 48, default: 12, unit: ' pt' },
    { key: 'color', label: 'Colour', type: 'color', default: '#1d4ed8' },
    { key: 'margin', label: 'Distance from edge', type: 'range', min: 8, max: 120, default: 30, unit: ' pt' },
    { ...(PAGE_SCOPE[0] as any), default: 'first' } as OptionSpec,
    PAGE_SCOPE[1],
  ],
  prepare: async (doc, o) => ({ font: await embedFont(doc, o.font) }),
  draw: (page, c) => {
    const { o, res, width: W, height: H } = c;
    let text = String(o.prefix ?? '') + formatDate(o.date, o.fmt);
    if (o.time) text += ' ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    text = plainText(text);
    const tw = res.font.widthOfTextAtSize(text, o.size);
    const pad = o.box ? o.size * 0.5 : 0;
    const p = placeText(o.pos, W, H, tw + pad * 2, o.size + pad * 2, o.margin);
    const color = hexToRgb(o.color);
    if (o.box) page.drawRectangle({ x: p.x, y: p.y - pad * 0.2, width: tw + pad * 2, height: o.size * 0.72 + pad * 2, borderColor: color, borderWidth: Math.max(1, o.size / 10), opacity: 0 });
    res.font.draw(page, text, { x: p.x + pad, y: p.y + pad * 0.8, size: o.size, color: o.color });
  },
});

// ---------------------------------------------------------------------------
// Bates numbering
// ---------------------------------------------------------------------------
const bates = stampTool({
  multiple: true,
  suffix: '-bates',
  runLabel: 'Apply Bates numbers',
  intro: h('div', { class: 'tk-hint' }, 'Add several PDFs to number them as one production set. Numbering continues from file to file in the order listed.'),
  options: [
    { key: 'prefix', label: 'Prefix', type: 'text', default: 'ABC' },
    { key: 'start', label: 'Start number', type: 'number', default: 1, min: 0 },
    { key: 'digits', label: 'Digits (zero padding)', type: 'range', min: 1, max: 10, default: 6 },
    { key: 'suffix', label: 'Suffix', type: 'text', default: '' },
    { key: 'pos', label: 'Position', type: 'select', options: POSITIONS.filter((p) => !p.value.startsWith('middle')), default: 'bottom-right' },
    { key: 'box', label: 'White box behind the number (readable on any page)', type: 'checkbox', default: true },
    { key: 'font', label: 'Font', type: 'select', options: FONT_OPTIONS, default: 'Courier-Bold' },
    { key: 'size', label: 'Font size', type: 'range', min: 6, max: 24, default: 10, unit: ' pt' },
    { key: 'color', label: 'Colour', type: 'color', default: '#000000' },
    { key: 'margin', label: 'Distance from edge', type: 'range', min: 6, max: 72, default: 18, unit: ' pt' },
  ],
  prepare: async (doc, o) => ({ font: await embedFont(doc, o.font) }),
  draw: (page, c) => {
    const { o, res, width: W, height: H } = c;
    const text = plainText(`${o.prefix ?? ''}${String(c.running).padStart(Math.max(1, o.digits), '0')}${o.suffix ?? ''}`);
    const tw = res.font.widthOfTextAtSize(text, o.size);
    const p = placeText(o.pos, W, H, tw, o.size, o.margin);
    if (o.box) page.drawRectangle({ x: p.x - 3, y: p.y - 3, width: tw + 6, height: o.size * 0.72 + 6, color: PL.rgb(1, 1, 1) });
    res.font.draw(page, text, { x: p.x, y: p.y, size: o.size, color: o.color });
  },
  report: (log) => {
    const el = h('div', { class: 'tk-col' });
    const lines = log.map((l) => `${l.name},${l.first},${l.last}`);
    setChildren(
      el,
      h('div', { class: 'tk-hint' }, log.map((l) => `${l.name}: ${l.first}–${l.last}`).join(' · ')),
      h('div', null, button('Download Bates log (CSV)', { size: 'sm', icon: 'download', onClick: () => downloadText(['file,first,last', ...lines].join('\n'), 'bates-log.csv', 'text/csv') })),
    );
    return el;
  },
});

export default {
  'pdf-watermark': watermark,
  'pdf-page-numbers': pageNumbers,
  'pdf-header-footer': headerFooter,
  'pdf-add-date': addDate,
  'pdf-bates': bates,
};
