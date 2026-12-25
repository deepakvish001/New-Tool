// Text to Handwriting: render text in a handwriting font on ruled paper; export PNG pages or a PDF.
import type { ToolMount } from '../types';
import { h, stack, panel, button, textarea, setChildren, notice, debounce, downloadBlob, downloadZip, canvasToBlob, busy, readText, toast } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { injectCss } from '../data/_kit';
import caveat400 from '@fontsource/caveat/files/caveat-latin-400-normal.woff2?url';
import caveatExt from '@fontsource/caveat/files/caveat-latin-ext-400-normal.woff2?url';
import kalamLatin from '@fontsource/kalam/files/kalam-latin-400-normal.woff2?url';
import kalamDeva from '@fontsource/kalam/files/kalam-devanagari-400-normal.woff2?url';

injectCss(
  'handwriting',
  `.hw-pages{display:flex;flex-direction:column;gap:16px;align-items:center}
.hw-pages canvas{width:100%;max-width:760px;height:auto;box-shadow:0 4px 24px rgba(0,0,0,.18);border-radius:4px;background:#fff}
.hw-cap{font-size:.78rem;color:var(--text-3);margin-top:-8px}`,
);

let fontsReady: Promise<void> | null = null;
function loadFonts() {
  fontsReady ??= (async () => {
    const DEVA = 'U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20A8, U+20B9, U+25CC, U+A830-A839, U+A8E0-A8FF';
    const faces = [
      new FontFace('TN Caveat', `url(${caveat400}) format('woff2')`, { unicodeRange: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }),
      new FontFace('TN Caveat', `url(${caveatExt}) format('woff2')`, { unicodeRange: 'U+0100-024F, U+0259, U+1E00-1EFF, U+2020, U+20A0-20AB, U+20AD-20CF, U+2113, U+2C60-2C7F, U+A720-A7FF' }),
      new FontFace('TN Kalam', `url(${kalamLatin}) format('woff2')`),
      new FontFace('TN Kalam', `url(${kalamDeva}) format('woff2')`, { unicodeRange: DEVA }),
      new FontFace('TN Caveat', `url(${kalamDeva}) format('woff2')`, { unicodeRange: DEVA }),
    ];
    await Promise.all(faces.map((f) => f.load().then((ff) => document.fonts.add(ff))));
  })();
  return fontsReady;
}

const SAMPLE = `Dear Diary,

Today I finally finished my science project on renewable energy. We built a tiny solar panel that powers a little fan, and everyone in class wanted to try it!

Tomorrow I will write the summary and practise my presentation.

आज का दिन बहुत अच्छा था।`;

const PAPER = { w: 1240, h: 1754 }; // A4 at 150 dpi

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

interface Opts {
  font: string;
  size: number;
  ink: string;
  custom: string;
  paper: string;
  spacing: number;
  margin: number;
  jitter: number;
  heading: string;
}

function renderPages(text: string, o: Opts, seed: number): HTMLCanvasElement[] {
  const fontName = o.font === 'kalam' ? 'TN Kalam' : 'TN Caveat';
  const size = o.size * (o.font === 'kalam' ? 0.82 : 1);
  const lineH = Math.round(o.size * o.spacing);
  const top = 150;
  const left = o.paper === 'ruled' || o.paper === 'yellow' ? 170 + o.margin : 90 + o.margin;
  const right = PAPER.w - 90;
  const width = right - left;
  const linesPerPage = Math.floor((PAPER.h - top - 90) / lineH);
  const ink = o.ink === 'custom' ? o.custom : o.ink;
  const r = rng(seed || 1);
  // measure + wrap
  const meas = document.createElement('canvas').getContext('2d')!;
  meas.font = `${size}px "${fontName}"`;
  const space = meas.measureText(' ').width;
  type W = { t: string; w: number };
  const lines: W[][] = [];
  for (const para of text.replace(/\r\n?/g, '\n').split('\n')) {
    if (!para.trim()) {
      lines.push([]);
      continue;
    }
    let cur: W[] = [];
    let cw = 0;
    for (const word of para.split(/[ \t]+/).filter(Boolean)) {
      let w = meas.measureText(word).width;
      let t = word;
      while (w > width) {
        // break very long words
        let k = t.length - 1;
        while (k > 1 && meas.measureText(t.slice(0, k)).width > width) k--;
        if (cur.length) lines.push(cur);
        lines.push([{ t: t.slice(0, k), w: meas.measureText(t.slice(0, k)).width }]);
        cur = [];
        cw = 0;
        t = t.slice(k);
        w = meas.measureText(t).width;
      }
      if (cur.length && cw + space + w > width) {
        lines.push(cur);
        cur = [];
        cw = 0;
      }
      cur.push({ t, w });
      cw += (cur.length > 1 ? space : 0) + w;
    }
    lines.push(cur);
  }
  const headingLines = o.heading.trim() ? 2 : 0;
  const pages: HTMLCanvasElement[] = [];
  let li = 0;
  do {
    const c = document.createElement('canvas');
    c.width = PAPER.w;
    c.height = PAPER.h;
    const g = c.getContext('2d')!;
    drawPaper(g, o.paper, top, lineH);
    let row = 0;
    if (headingLines && pages.length === 0) {
      g.font = `${size * 1.05}px "${fontName}"`;
      g.fillStyle = ink;
      g.textBaseline = 'alphabetic';
      g.textAlign = 'right';
      g.fillText(o.heading.trim(), right, top + lineH - lineH * 0.22);
      g.textAlign = 'left';
      row = headingLines;
    }
    g.font = `${size}px "${fontName}"`;
    g.textBaseline = 'alphabetic';
    for (; row < linesPerPage && li < lines.length; row++, li++) {
      const baseY = top + (row + 1) * lineH - lineH * 0.22;
      let x = left + (r() - 0.5) * o.jitter * 3;
      const lineDrift = (r() - 0.5) * o.jitter * 1.5;
      for (const w of lines[li]) {
        g.save();
        const dy = (r() - 0.5) * o.jitter * 2.2 + lineDrift;
        const rot = ((r() - 0.5) * o.jitter * 0.9 * Math.PI) / 180;
        const sc = 1 + (r() - 0.5) * o.jitter * 0.025;
        g.translate(x, baseY + dy);
        g.rotate(rot);
        g.scale(sc, sc);
        g.globalAlpha = 0.82 + r() * 0.16;
        g.fillStyle = ink;
        g.fillText(w.t, 0, 0);
        g.restore();
        x += w.w * sc + space * (0.85 + r() * 0.35 * (o.jitter / 5 + 0.2));
      }
    }
    // page number
    g.globalAlpha = 0.5;
    g.font = `24px "${fontName}"`;
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.fillText(String(pages.length + 1), PAPER.w / 2, PAPER.h - 40);
    pages.push(c);
  } while (li < lines.length && pages.length < 50);
  return pages;
}

function drawPaper(g: CanvasRenderingContext2D, paper: string, top: number, lineH: number) {
  const W = PAPER.w;
  const H = PAPER.h;
  g.fillStyle = paper === 'yellow' ? '#fdf6d8' : '#ffffff';
  g.fillRect(0, 0, W, H);
  if (paper === 'yellow') {
    // subtle paper texture
    const r = rng(7);
    g.fillStyle = 'rgba(150,120,40,0.035)';
    for (let i = 0; i < 2500; i++) g.fillRect(r() * W, r() * H, 1.5, 1.5);
  }
  if (paper === 'ruled' || paper === 'yellow') {
    g.strokeStyle = paper === 'yellow' ? 'rgba(120,150,200,0.45)' : 'rgba(90,140,220,0.45)';
    g.lineWidth = 2;
    for (let y = top + lineH; y < H - 60; y += lineH) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    g.strokeStyle = 'rgba(220,60,60,0.55)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(140, 0);
    g.lineTo(140, H);
    g.stroke();
  } else if (paper === 'grid') {
    g.strokeStyle = 'rgba(90,140,220,0.25)';
    g.lineWidth = 1.5;
    const step = lineH / 2;
    for (let y = top % step; y < H; y += step) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    for (let x = 0; x < W; x += step) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, H);
      g.stroke();
    }
  }
}

const mount: ToolMount = (root, ctx) => {
  const ta = textarea({ rows: 10, value: SAMPLE, placeholder: 'Type the text to write by hand…' });
  const pagesBox = h('div', { class: 'hw-pages' });
  const status = h('div');
  let seed = 12345;
  let pages: HTMLCanvasElement[] = [];
  const opts = renderOptions(
    [
      { key: 'font', label: 'Handwriting', type: 'select', options: [{ value: 'caveat', label: 'Caveat (neat cursive)' }, { value: 'kalam', label: 'Kalam (print, supports हिंदी)' }], default: 'caveat' },
      { key: 'size', label: 'Text size', type: 'range', min: 30, max: 80, default: 50, unit: 'px' },
      { key: 'spacing', label: 'Line spacing', type: 'range', min: 1.1, max: 2.2, step: 0.05, default: 1.45, format: (v) => v.toFixed(2) },
      { key: 'ink', label: 'Ink', type: 'select', options: [{ value: '#1a3d8f', label: 'Blue pen' }, { value: '#1d1d24', label: 'Black pen' }, { value: '#b3261e', label: 'Red pen' }, { value: '#2f6b3a', label: 'Green pen' }, { value: '#5a5a5a', label: 'Pencil' }, { value: 'custom', label: 'Custom colour' }], default: '#1a3d8f' },
      { key: 'custom', label: 'Custom ink', type: 'color', default: '#6d28d9', showIf: (v) => v.ink === 'custom' },
      { key: 'paper', label: 'Paper', type: 'select', options: [{ value: 'ruled', label: 'Ruled notebook' }, { value: 'yellow', label: 'Old yellow ruled' }, { value: 'grid', label: 'Grid / maths' }, { value: 'plain', label: 'Plain white' }], default: 'ruled' },
      { key: 'margin', label: 'Extra left margin', type: 'range', min: 0, max: 160, default: 20, unit: 'px' },
      { key: 'jitter', label: 'Messiness', type: 'range', min: 0, max: 10, default: 4 },
      { key: 'heading', label: 'Top-right heading (e.g. date)', type: 'text', default: '', placeholder: 'e.g. 12 March 2025' },
    ],
    debounce(() => draw(), 120),
    { stack: true },
  );
  async function draw() {
    try {
      await loadFonts();
    } catch {
      setChildren(status, notice('Could not load the handwriting font; using a fallback.', 'warn'));
    }
    if (!ta.value.trim()) {
      pages = [];
      setChildren(pagesBox, h('div', { class: 'dt-empty' }, 'Type some text to see it handwritten.'));
      return;
    }
    pages = renderPages(ta.value, opts.values as Opts, seed);
    setChildren(pagesBox, ...pages.flatMap((p, i) => [p, h('div', { class: 'hw-cap' }, `Page ${i + 1} of ${pages.length}`)]));
    setChildren(status, pages.length >= 50 ? notice('Only the first 50 pages are shown.', 'warn') : null);
  }
  ta.addEventListener('input', debounce(draw, 250));
  const pngBtn = button('PNG', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(pngBtn, async () => {
        if (!pages.length) return toast('Nothing to download');
        if (pages.length === 1) downloadBlob(await canvasToBlob(pages[0]), 'handwriting.png');
        else await downloadZip(await Promise.all(pages.map(async (p, i) => ({ name: `handwriting-page-${i + 1}.png`, data: await canvasToBlob(p) }))), 'handwriting-pages.zip');
      }),
  });
  const pdfBtn = button('PDF', {
    icon: 'download',
    onClick: () =>
      busy(pdfBtn, async () => {
        if (!pages.length) return toast('Nothing to download');
        const { jsPDF } = await import('jspdf');
        const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
        pages.forEach((p, i) => {
          if (i) pdf.addPage();
          pdf.addImage(p.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297);
        });
        downloadBlob(pdf.output('blob'), 'handwriting.pdf');
      }),
  });
  root.append(
    h(
      'div',
      { class: 'tk-side' },
      h('div', { class: 'tk-col' }, panel({ title: 'Text', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((ta.value = SAMPLE), draw()) })] }, ta), panel('Style', opts.el)),
      panel(
        { title: 'Preview', actions: [button('New variation', { size: 'sm', variant: 'ghost', icon: 'shuffle', onClick: () => ((seed = Math.floor(Math.random() * 1e6) + 1), draw()) }), pngBtn, pdfBtn] },
        status,
        pagesBox,
      ),
    ),
  );
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => ((ta.value = t), draw()));
  draw();
};
export default mount;
