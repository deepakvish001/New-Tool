/** Front and back of an ID card on one A4 page at true size, straightened, like a photocopy. */
import {
  h, stack, sideLayout, panel, button, busy, dropzone, downloadBlob, field, input, notice, pickFiles, persisted, row, setChildren, toast, createCanvas, clamp,
} from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { limited, quadSize, warpQuad, type Pt, type Quad } from '../images/_pix-core';
import { ctx2d } from '../images/_a-img';
import { drawPage, makePdf, type Doc } from '../documents/_docs-studio';
import { hindiFont } from '../pdf/_textpic';
import { injectStyle } from '../utilities/_kit';
import { rotate90 } from './_exam-engine';
import { CARD_ACCEPT, inHindi, openCard } from './_cards-open';
import { cardCorners, copyQuad, quadEditor, WHOLE, type QuadEditor } from './_cards-quad';
import { pageJpg, printDoc } from './_cards-print';

interface Side {
  full: HTMLCanvasElement;
  small: HTMLCanvasElement;
  quad: Quad;
  /** Half turns, or quarter turns for a square. */
  turns: number;
  /** Straightened card at print size; null when it has to be made again. */
  flat: HTMLCanvasElement | null;
}
const SIZES: Record<string, [number, number]> = { id: [85.6, 54], passport: [125, 88], open: [125, 176], letter: [180, 60] };
/** Pixels per millimetre of the cut-out cards (305 dpi). */
const PX = 12;
const MARGIN = 9;
/** Radius of the corners of a plastic card, in millimetres. */
const ROUND = 3.1;

injectStyle(
  'card-print',
  `
.ip-sides{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
@media (max-width:700px){.ip-sides{grid-template-columns:minmax(0,1fr);gap:8px}}
.ip-side .tk-row{margin-top:10px}
.ip-side .tk-drop{min-height:150px}
.ip-page{display:grid;place-items:center;padding:14px;border-radius:18px;background:var(--field)}
.ip-page canvas{display:block;max-width:100%;max-height:70vh;width:auto;height:auto;background:#fff;box-shadow:0 2px 14px rgb(0 0 0/.22)}
.ip-chips{display:flex;flex-wrap:wrap;gap:6px}
.ip-chips button{min-height:38px;padding:4px 12px;border:0;border-radius:11px;background:var(--card);color:var(--text);font:600 .92rem/1.25 var(--font);cursor:pointer}
.ip-chips button:hover{background:var(--tint);color:var(--ink)}
@media (max-width:700px){.ip-chips button,.ip-side .tk-btn{min-height:44px}}
.ip .tk-col>div:empty{display:none}
`,
);

export interface Cell {
  side: number;
  x: number;
  y: number;
}
/** Where the cards go on A4 in millimetres. Turns the page, then the order, then takes fewer copies until all fits. */
export function place(w: number, hh: number, sides: number, copies: number, order: 'row' | 'col'): { W: number; H: number; order: 'row' | 'col'; copies: number; cells: Cell[] } | null {
  const gap = 6;
  const between = 10;
  for (let n = copies; n >= 1; n--)
    for (const o of sides === 1 ? [order] : order === 'row' ? (['row', 'col'] as const) : (['col', 'row'] as const))
      for (const [W, H] of [[210, 297], [297, 210]]) {
        const bw = sides === 2 && o === 'row' ? 2 * w + gap : w;
        const bh = sides === 2 && o === 'col' ? 2 * hh + gap : hh;
        const cols = Math.floor((W - 2 * MARGIN + between + 0.01) / (bw + between));
        const rows = Math.floor((H - 2 * MARGIN + between + 0.01) / (bh + between));
        if (cols * rows < n || cols < 1) continue;
        const nx = Math.min(cols, n > rows ? Math.ceil(n / rows) : 1);
        const ny = Math.ceil(n / nx);
        const x0 = (W - nx * bw - (nx - 1) * between) / 2;
        // From the top, so there is room to sign below.
        const y0 = Math.max(MARGIN, Math.min(18, (H - ny * bh - (ny - 1) * between) / 2));
        const cells: Cell[] = [];
        for (let i = 0; i < n; i++) {
          const x = x0 + (i % nx) * (bw + between);
          const y = y0 + Math.floor(i / nx) * (bh + between);
          for (let s = 0; s < sides; s++) cells.push({ side: s, x: x + (o === 'row' ? s * (w + gap) : 0), y: y + (o === 'col' ? s * (hh + gap) : 0) });
        }
        return { W, H, order: o, copies: n, cells };
      }
  return null;
}

/** Looks for the second card in the part of the picture that the first card leaves free. */
function besides(s: Side): Quad {
  const xs = s.quad.map((p) => p[0]);
  const ys = s.quad.map((p) => p[1]);
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const free = [[0, b, 1, 1 - b], [0, 0, 1, t], [r, 0, 1 - r, 1], [0, 0, l, 1]].sort((p, q) => q[2] * q[3] - p[2] * p[3])[0];
  const [x, y, w, hh] = free;
  if (w * hh < 0.12) return copyQuad(WHOLE);
  const c = createCanvas(w * s.small.width, hh * s.small.height);
  ctx2d(c).drawImage(s.small, -x * s.small.width, -y * s.small.height);
  return cardCorners(c).map((p): Pt => [x + p[0] * w, y + p[1] * hh]) as Quad;
}

/** Cut the card out of the photo and make it straight. */
function cut(s: Side, w: number, hh: number): HTMLCanvasElement {
  const q = s.quad.map((p): Pt => [p[0] * s.full.width, p[1] * s.full.height]) as Quad;
  const size = quadSize(q);
  if (Math.min(size.w, size.h) < 12) throw new Error('The chosen part is too small. Move the corners further apart.');
  const W = Math.round(w * PX);
  const H = Math.round(hh * PX);
  // A card photographed on its side is turned to fit the shape.
  const sideways = size.w > size.h !== w > hh && Math.max(w / hh, hh / w) > 1.1;
  const c = sideways ? warpQuad(s.full, q, H, W) : warpQuad(s.full, q, W, H);
  return rotate90(c, (sideways ? 3 : 0) + s.turns);
}

function dress(flat: HTMLCanvasElement, round: number, look: string, ink: number, text: string, repeat: boolean, strength: number): HTMLCanvasElement {
  const c = createCanvas(flat.width, flat.height);
  const g0 = ctx2d(c);
  g0.fillStyle = '#fff';
  g0.fillRect(0, 0, c.width, c.height);
  g0.drawImage(flat, 0, 0);
  if (look !== 'color') {
    const g = ctx2d(c, true);
    const d = g.getImageData(0, 0, c.width, c.height);
    const p = d.data;
    const hist = new Uint32Array(256);
    for (let i = 0; i < p.length; i += 4) hist[(p[i] = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8)]++;
    let lo = 0;
    let hi = 255;
    if (look === 'clean') {
      // The card ground becomes white and the ink black, with one curve for the whole card so the face stays a face.
      const at = (f: number) => {
        let v = 0;
        for (let n = f * c.width * c.height; v < 255 && (n -= hist[v]) > 0; ) v++;
        return v;
      };
      lo = at(0.004);
      hi = Math.max(lo + 40, at(0.6) * 0.97);
    }
    const gamma = look === 'clean' ? 0.6 + ink / 62 : 1;
    const curve = Uint8ClampedArray.from({ length: 256 }, (_, v) => 255 * Math.min(1, Math.max(0, (v - lo) / (hi - lo))) ** gamma);
    for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = curve[p[i]];
    g.putImageData(d, 0, 0);
  }
  const g = ctx2d(c);
  const W = c.width;
  const H = c.height;
  if (round) {
    // The table shows behind the round corners of the card: make those bits white.
    g.fillStyle = '#fff';
    g.beginPath();
    g.rect(0, 0, W, H);
    g.moveTo(round, 0);
    for (const [x1, y1, x2, y2] of [[W, 0, W, H], [W, H, 0, H], [0, H, 0, 0], [0, 0, W, 0]]) g.arcTo(x1, y1, x2, y2, round);
    g.closePath();
    g.fill('evenodd');
  }
  if (!text) return c;
  const ang = -Math.min(Math.atan2(H, W) * 0.55, 0.5);
  const css = (px: number) => `700 ${px}px Arial, "Liberation Sans", "Noto Sans Devanagari", "Nirmala UI", "TL Deva", sans-serif`;
  // Straight line through the middle at this angle, as far as the card reaches.
  const room = Math.min(W / Math.cos(ang), H / Math.abs(Math.sin(ang))) * (repeat ? 0.68 : 0.9);
  g.font = css(100);
  const px = clamp((room / Math.max(1, g.measureText(text).width)) * 100, 10, Math.min(W, H) * (repeat ? 0.1 : 0.14));
  g.font = css(px);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.translate(W / 2, H / 2);
  g.rotate(ang);
  const step = Math.min(W, H) * 0.34;
  for (const y of repeat ? [-step, 0, step] : [0]) {
    // A thin light edge keeps the words readable over a dark photo.
    g.globalAlpha = strength * 0.7;
    g.strokeStyle = '#fff';
    g.lineWidth = px * 0.14;
    g.strokeText(text, 0, y, room);
    g.globalAlpha = strength;
    g.fillStyle = '#10243f';
    g.fillText(text, 0, y, room);
  }
  return c;
}

const mount: ToolMount = (root, ctx) => {
  const sides: (Side | null)[] = [null, null];
  const hi = inHindi();
  let doc: Doc | null = null;
  let timer = 0;

  // ----- the two sides ---------------------------------------------------
  const boxes = [h('div', { class: 'ip-side' }), h('div', { class: 'ip-side' })];
  const editors: QuadEditor[] = [0, 1].map((i) =>
    quadEditor('Drag the four corners onto the corners of the card', (q) => {
      const s = sides[i];
      if (!s) return;
      s.quad = q;
      s.flat = null;
      later();
    }),
  );
  const newSide = (full: HTMLCanvasElement): Side => {
    const small = limited(full, 1000);
    return { full, small, quad: cardCorners(small), turns: 0, flat: null };
  };
  const drops = [0, 1].map((i) =>
    dropzone({
      accept: CARD_ACCEPT,
      multiple: true,
      paste: false,
      label: i ? 'Add the back' : 'Add the front',
      hint: 'Photo or PDF',
      onFiles: (f) => void open(f, i),
    }),
  );
  const same = button('Take the back from the same picture', {
    icon: 'copy',
    size: 'sm',
    onClick: () => {
      const s = sides[0];
      if (!s) return;
      sides[1] = { full: s.full, small: s.small, quad: besides(s), turns: 0, flat: null };
      showSide(1);
      later();
    },
  });
  function showSide(i: number) {
    const s = sides[i];
    const title = i ? 'Back' : 'Front';
    if (!s) {
      setChildren(boxes[i], panel(title, drops[i], i === 1 && sides[0] ? row(same) : null));
      return;
    }
    const re = (q: Quad) => {
      s.quad = q;
      s.flat = null;
      editors[i].set(s.small, q);
      later();
    };
    setChildren(
      boxes[i],
      panel(
        title,
        editors[i].el,
        row(
          button('Find corners', { size: 'sm', icon: 'sparkles', onClick: () => re(cardCorners(s.small)) }),
          button('Whole picture', { size: 'sm', icon: 'maximize', onClick: () => re(copyQuad(WHOLE)) }),
          button('Turn the card', {
            size: 'sm',
            icon: 'refresh-cw',
            onClick: () => {
              const [w, hh] = size();
              s.turns = (s.turns + (Math.max(w / hh, hh / w) > 1.1 ? 2 : 1)) % 4;
              s.flat = null;
              later();
            },
          }),
          button('Change', { size: 'sm', icon: 'image', onClick: async () => {
            const f = await pickFiles(CARD_ACCEPT);
            if (f.length) void open(f, i, true);
          } }),
          button('Remove', {
            size: 'sm',
            icon: 'trash',
            onClick: () => {
              sides[i] = null;
              if (i === 0 && sides[1]) [sides[0], sides[1]] = [sides[1], null];
              showSide(0);
              showSide(1);
              later();
            },
          }),
        ),
      ),
    );
    editors[i].set(s.small, s.quad);
  }

  // ----- options ---------------------------------------------------------
  const store = persisted<Record<string, any>>('id-card-print', {});
  const layoutOpts = renderOptions(
    [
      {
        key: 'size',
        label: 'Real size',
        type: 'select',
        default: 'id',
        options: [
          { value: 'id', label: 'ID card: Aadhaar, PAN, licence, voter (85.6 × 54 mm)' },
          { value: 'passport', label: 'Passport, one page (125 × 88 mm)' },
          { value: 'open', label: 'Passport, open book (125 × 176 mm)' },
          { value: 'letter', label: 'Aadhaar letter, cut-out part (about 180 × 60 mm)' },
          { value: 'own', label: 'Own size' },
        ],
      },
      { key: 'w', label: 'Width (mm)', type: 'number', min: 10, max: 279, step: 0.1, default: 85.6, width: 'sm', showIf: (v) => v.size === 'own' },
      { key: 'h', label: 'Height (mm)', type: 'number', min: 10, max: 279, step: 0.1, default: 54, width: 'sm', showIf: (v) => v.size === 'own' },
      { key: 'order', label: 'Front and back', type: 'segmented', default: 'col', options: [{ value: 'col', label: 'One under the other' }, { value: 'row', label: 'Side by side' }] },
      { key: 'copies', label: 'Copies on the page', type: 'segmented', default: '1', options: ['1', '2', '3', '4'] },
      { key: 'line', label: 'Thin line around the card', type: 'checkbox', default: true },
    ],
    (v, k?: string) => {
      if (k === undefined || ['size', 'w', 'h'].includes(k)) sides.forEach((s) => s && (s.flat = null));
      later();
    },
    { stack: true },
  );
  const lookOpts = renderOptions(
    [
      { key: 'look', label: 'Look', type: 'segmented', default: 'color', options: [{ value: 'color', label: 'Color' }, { value: 'gray', label: 'Gray' }, { value: 'clean', label: 'Photocopy' }] },
      { key: 'ink', label: 'Darkness of the print', type: 'range', min: 0, max: 100, default: 45, unit: '%', showIf: (v) => v.look === 'clean' },
    ],
    () => later(),
    { stack: true },
  );
  const saved = store.get();
  for (const k of ['size', 'w', 'h', 'order', 'copies', 'line']) if (saved[k] !== undefined && saved[k] !== null) layoutOpts.set(k, saved[k]);
  for (const k of ['look', 'ink']) if (saved[k] !== undefined && saved[k] !== null) lookOpts.set(k, saved[k]);
  layoutOpts.refresh();
  lookOpts.refresh();

  const today = new Date().toLocaleDateString(hi ? 'hi-IN' : 'en-GB', { day: 'numeric', month: hi ? 'long' : 'short', year: 'numeric' });
  const text = input({ placeholder: hi ? `जैसे: सिर्फ़ बैंक KYC के लिए, ${today}` : `For bank KYC only, ${today}`, attrs: { maxlength: 90 }, onInput: () => later() });
  const ideas = hi
    ? ['सिर्फ़ बैंक KYC के लिए', 'सिर्फ़ SIM कार्ड के लिए', 'सिर्फ़ होटल के लिए', 'सिर्फ़ किराये के मकान के लिए', 'सिर्फ़ स्कूल के लिए']
    : ['For bank KYC only', 'For SIM card only', 'For hotel only', 'For rent agreement only', 'For school only'];
  const chipRow = h('div', { class: 'ip-chips' }, ideas.map((t) => h('button', { type: 'button', onClick: () => ((text.value = `${t}, ${today}`), later()) }, t)), h('button', { type: 'button', onClick: () => ((text.value = ''), later()) }, 'No text'));
  const textOpts = renderOptions(
    [
      { key: 'repeat', label: 'Three times across the card', type: 'checkbox', default: false },
      { key: 'strong', label: 'Strength of the text', type: 'range', min: 25, max: 100, default: 60, unit: '%' },
    ],
    () => later(),
    { stack: true },
  );
  const size = (): [number, number] => {
    const v = layoutOpts.values;
    if (v.size !== 'own') return SIZES[v.size] ?? SIZES.id;
    if (!(v.w >= 10 && v.w <= 279) || !(v.h >= 10 && v.h <= 279)) throw new Error('Enter a width and height between 10 and 279 mm.');
    return [v.w, v.h];
  };

  // ----- the A4 page -----------------------------------------------------
  const pageBox = h('div', { class: 'ip-page' });
  const msg = h('div', { class: 'tk-col', style: 'gap:8px' });
  async function make() {
    const v = { ...layoutOpts.values, ...lookOpts.values };
    store.set(Object.fromEntries(['size', 'w', 'h', 'order', 'copies', 'line', 'look', 'ink'].map((k) => [k, v[k]])));
    doc = null;
    save.forEach((b) => (b.disabled = true));
    const have = sides.filter((s): s is Side => !!s);
    if (!have.length) return setChildren(pageBox);
    try {
      const [w, hh] = size();
      const at = place(w, hh, have.length, Number(v.copies), v.order);
      if (!at) throw new Error('This size does not fit on an A4 page. Enter a smaller size.');
      const t = text.value.trim();
      if (/[\u0900-\u097f]/.test(t)) await hindiFont();
      const round = v.size === 'id' ? ROUND : 0;
      const cards = have.map((s) => dress((s.flat ??= cut(s, w, hh)), round * PX, v.look, v.ink, t, textOpts.values.repeat, textOpts.values.strong / 100));
      doc = {
        w: at.W,
        h: at.H,
        file: 'id-card-copy',
        pages: [
          (p) => {
            for (const c of at.cells) {
              p.img(cards[c.side], c.x, c.y, w, hh);
              if (v.line) p.rect(c.x, c.y, w, hh, { stroke: '#8a8a8a', lw: 0.15, r: round });
            }
          },
        ],
      };
      setChildren(pageBox, drawPage(doc, 0, 4));
      pageBox.firstElementChild!.setAttribute('role', 'img');
      pageBox.firstElementChild!.setAttribute('aria-label', 'The A4 page as it will be printed');
      setChildren(
        msg,
        at.copies < Number(v.copies) && notice(`Only ${at.copies} ${at.copies === 1 ? 'copy fits' : 'copies fit'} on one A4 page at this size.`, 'warn'),
        have.length > 1 && at.order !== v.order && notice(at.order === 'col' ? 'Side by side does not fit, so the back is under the front.' : 'One under the other does not fit, so the back is next to the front.', 'info'),
      );
      save.forEach((b) => (b.disabled = false));
    } catch (e: any) {
      setChildren(pageBox);
      setChildren(msg, notice(e?.message ?? String(e), 'error'));
    }
  }
  function later() {
    clearTimeout(timer);
    timer = window.setTimeout(() => void make(), 140);
  }
  const act = (label: string, icon: string, primary: boolean, fn: (d: Doc) => Promise<unknown> | unknown) => {
    const b = button(label, {
      icon,
      variant: primary ? 'primary' : undefined,
      disabled: true,
      onClick: () =>
        busy(b, async () => {
          try {
            clearTimeout(timer);
            await make(); // what was typed a moment ago counts too
            if (doc) await fn(doc);
          } catch (e: any) {
            toast(e?.message ?? String(e), 'error', 4500);
          }
        }).finally(() => (b.disabled = !doc)),
    });
    return b;
  };
  const save = [
    act('Download PDF', 'file-text', true, (d) => downloadBlob(makePdf(d), 'id-card-copy.pdf')),
    act('Print', 'printer', false, (d) => printDoc(d)),
    act('Download JPG', 'image', false, async (d) => downloadBlob(await pageJpg(d), 'id-card-copy.jpg')),
  ];

  // ----- files -----------------------------------------------------------
  async function open(files: File[], from: number, only = false) {
    const got: HTMLCanvasElement[] = [];
    let more = false;
    for (const f of files) {
      if (got.length >= (only ? 1 : 2)) {
        more = true;
        break;
      }
      try {
        const n = await openCard(f, { max: 3300, maxPages: only ? 1 : 2 - got.length, signal: ctx.signal, each: (o) => void got.push(o.canvas) });
        if (n > 2) more = true;
      } catch (e: any) {
        toast(e?.message ?? String(e), 'error', 5000);
      }
    }
    if (!got.length) return;
    if (more && !only) toast('Only the first two pictures were taken: front and back.', 'info', 4500);
    if (from === 0 && got.length === 2) sides[0] = sides[1] = null;
    got.forEach((c, k) => {
      const i = only ? from : Math.min(1, from + k);
      sides[i] = newSide(c);
    });
    if (!sides[0] && sides[1]) [sides[0], sides[1]] = [sides[1], null];
    start.hidden = true;
    work.hidden = false;
    showSide(0);
    showSide(1);
    later();
  }
  const start = dropzone({
    accept: CARD_ACCEPT,
    multiple: true,
    ctx,
    label: 'Choose photos of the front and back',
    hint: 'Two photos or a PDF. They stay on your device.',
    onFiles: (f) => void open(f, 0),
  });
  const work = h(
    'div',
    { class: 'tk-col ip' },
    h('div', { class: 'tk-hint' }, 'Drag the four corners onto the corners of the card. The card is then made straight.'),
    h('div', { class: 'ip-sides' }, boxes),
    sideLayout(
      h(
        'div',
        { class: 'tk-col' },
        panel('Size and place', layoutOpts.el),
        panel('Text across the copy', h('div', { class: 'tk-col' }, field('Say what this copy is for', text, 'It becomes part of the picture, so the copy is hard to use for anything else.'), chipRow, textOpts.el)),
        panel('Look of the copy', lookOpts.el),
      ),
      panel('A4 page', pageBox, msg, h('div', { class: 'tk-row' }, save), h('div', { class: 'tk-hint' }, 'In the print window choose A4 and 100% or "Actual size". With "Fit to page" the card gets smaller.')),
    ),
  );
  work.hidden = true;
  root.append(stack(start, work));
  return () => clearTimeout(timer);
};
export default mount;
