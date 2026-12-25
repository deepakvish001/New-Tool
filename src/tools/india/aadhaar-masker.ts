/** Hide Aadhaar number: finds the 12 digits on the device, covers the first 8 and burns the covers into new pictures. */
import {
  h, stack, panel, button, busy, checkbox, dropzone, downloadBlob, downloadZip, field, formatBytes, icon, notice, numberInput, pickFiles, progressBar, row,
  segmented, setChildren, toast, clamp, createCanvas, canvasToBlob,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { injectStyle } from '../utilities/_kit';
import { rotateCanvas } from '../images/_a-img';
import { rotate90 } from './_exam-engine';
import { CARD_ACCEPT, jpegUnder, kbLimit, openCard } from './_cards-open';
import { addHits, findQr, overlap, pdfWords, pick, readPage, Reader, Stopped, type Digits, type Hit, type Rect } from './_cards-digits';

type Kind = 'number' | 'vid' | 'qr' | 'own';
interface Cover extends Rect {
  id: number;
  kind: Kind;
  /** Placed, moved or confirmed by the visitor: a new search leaves it alone. */
  mine?: boolean;
}
interface Page {
  canvas: HTMLCanvasElement;
  pt?: [number, number];
  covers: Cover[];
  /** Looks like a number, but its check digit does not fit. */
  maybe: Rect[];
  /** Digits taken from the text of a PDF page. */
  words: Digits[];
  last4: string[];
  counts: { number: number; vid: number; qr: number };
  read: boolean;
  seen: boolean;
}
const MAX_PAGES = 10;

injectStyle(
  'card-mask',
  `
.cm-stage{position:relative;max-height:min(74vh,760px);border-radius:18px;background:var(--field);overflow:auto;overscroll-behavior:auto}
.cm-in{position:relative;margin:0 auto;user-select:none;-webkit-user-select:none}
.cm-in canvas{display:block;width:100%;height:100%;cursor:crosshair}
.cm-box{position:absolute;display:grid;place-items:center;background:#000;color:#fff;cursor:move;touch-action:none;outline:0;overflow:visible}
.cm-box.white{background:#fff;color:#000}
.cm-box.white span{font:700 10px/1 Arial,sans-serif;white-space:nowrap}
.cm-box[aria-selected=true]{background:rgb(0 0 0/.5);box-shadow:0 0 0 2px #fff,0 0 0 4px var(--accent);z-index:3}
.cm-box.white[aria-selected=true]{background:rgb(255 255 255/.6)}
.cm-box i{position:absolute;display:none;width:44px;height:44px;touch-action:none}
.cm-box[aria-selected=true] i{display:block}
.cm-box i::after{content:'';position:absolute;inset:12px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px var(--accent)}
.cm-box .a{left:-34px;top:-34px;cursor:nwse-resize}
.cm-box .b{right:-34px;bottom:-34px;cursor:nwse-resize}
.cm-maybe{position:absolute;padding:0;border:3px dashed #d9480f;background:rgb(255 170 0/.18);cursor:pointer}
.cm-facts{display:flex;flex-direction:column;gap:7px;margin:0;padding:0;list-style:none}
.cm-facts li{display:grid;grid-template-columns:20px minmax(0,1fr);gap:8px;line-height:1.4}
.cm-facts .icon{margin-top:3px;color:var(--success)}
.cm-facts .no .icon{color:var(--warning)}
.cm-go{display:flex;flex-direction:column;gap:6px}
.cm-tick{padding:8px 14px;border-radius:14px;background:var(--card)}
.cm-side .tk-col>:is(div,ul):empty{display:none}
@media (max-width:860px){.cm-side{order:2}.cm .tk-btn{min-height:44px;min-width:44px}}
`,
);

/** A rectangle on a canvas after the canvas is turned by quarter turns. */
function turnRect(r: Rect, W: number, H: number, turns: number): Rect {
  const t = ((turns % 4) + 4) % 4;
  if (t === 1) return { x: H - r.y - r.h, y: r.x, w: r.h, h: r.w };
  if (t === 2) return { x: W - r.x - r.w, y: H - r.y - r.h, w: r.w, h: r.h };
  if (t === 3) return { x: r.y, y: W - r.x - r.w, w: r.h, h: r.w };
  return r;
}

/** The upright box around a rectangle after the canvas was turned by some degrees and made larger. */
function spun(r: Rect, W: number, H: number, W2: number, H2: number, deg: number): Rect {
  const a = (deg * Math.PI) / 180;
  const cx = r.x + r.w / 2 - W / 2;
  const cy = r.y + r.h / 2 - H / 2;
  const x = cx * Math.cos(a) - cy * Math.sin(a) + W2 / 2;
  const y = cx * Math.sin(a) + cy * Math.cos(a) + H2 / 2;
  const w = Math.abs(r.w * Math.cos(a)) + Math.abs(r.h * Math.sin(a));
  const h2 = Math.abs(r.w * Math.sin(a)) + Math.abs(r.h * Math.cos(a));
  return { x: x - w / 2, y: y - h2 / 2, w, h: h2 };
}

const mount: ToolMount = (root, ctx) => {
  let pages: Page[] = [];
  let cur = 0;
  let nextId = 1;
  let selected = 0;
  let zoom = 1;
  let reader: Reader | null = null;
  let job = 0;
  const page = () => pages[cur] as Page | undefined;

  // ----- what is covered -------------------------------------------------
  const vidTick = checkbox('Cover the 16-digit VID', { checked: true, onChange: () => changed() });
  const qrTick = checkbox('Cover the QR code', { checked: true, onChange: () => changed() });
  const styleSeg = segmented([{ value: 'black', label: 'Black' }, { value: 'white', label: 'White with XXXX' }], { value: 'black', onChange: () => draw() });
  const active = (p: Page) => p.covers.filter((c) => (c.kind !== 'vid' || vidTick.input.checked) && (c.kind !== 'qr' || qrTick.input.checked));

  // ----- stage -----------------------------------------------------------
  const inner = h('div', { class: 'cm-in' });
  const stage = h('div', { class: 'cm-stage', tabindex: 0, 'aria-label': 'The picture with its covers' }, inner);
  const tabs = h('div', { class: 'tk-row' });
  let fit = 1;
  const layout = () => {
    const p = page();
    if (!p) return;
    const room = Math.max(120, stage.clientWidth);
    fit = Math.min(room / p.canvas.width, 1.6);
    const k = fit * zoom;
    inner.style.width = `${p.canvas.width * k}px`;
    inner.style.height = `${p.canvas.height * k}px`;
    draw();
  };
  const ro = new ResizeObserver(() => layout());
  ro.observe(stage);

  const NAME: Record<Kind, string> = { number: 'Cover on the Aadhaar number', vid: 'Cover on the VID', qr: 'Cover on the QR code', own: 'Your cover' };
  function draw() {
    const p = page();
    if (!p) return;
    const k = fit * zoom;
    const white = styleSeg.value === 'white';
    const keep = document.activeElement?.closest<HTMLElement>('.cm-box')?.dataset.id;
    setChildren(
      inner,
      p.canvas,
      p.maybe.map((r) =>
        h('button', { type: 'button', class: 'cm-maybe', title: 'Tap to cover this number', 'aria-label': 'Tap to cover this number', style: { left: `${r.x * k}px`, top: `${r.y * k}px`, width: `${r.w * k}px`, height: `${r.h * k}px` }, onClick: () => coverMaybe(p, r) }),
      ),
      active(p).map((c) => {
        const on = c.id === selected;
        const x = maskText(c);
        return h(
          'div',
          {
            class: 'cm-box' + (white ? ' white' : ''),
            tabindex: 0,
            role: 'group',
            'aria-label': NAME[c.kind],
            'aria-selected': String(on),
            dataset: { id: String(c.id) },
            style: { left: `${c.x * k}px`, top: `${c.y * k}px`, width: `${c.w * k}px`, height: `${c.h * k}px` },
          },
          white && x ? h('span', { 'aria-hidden': 'true', style: { fontSize: `${Math.max(3, textSize(c, x) * k)}px`, transform: c.h > c.w ? 'rotate(90deg)' : undefined } }, x) : null,
          h('i', { class: 'a', dataset: { grip: 'a' } }),
          h('i', { class: 'b', dataset: { grip: 'b' } }),
        );
      }),
    );
    if (keep) inner.querySelector<HTMLElement>(`.cm-box[data-id="${keep}"]`)?.focus({ preventScroll: true });
    removeBtn.disabled = !p.covers.some((c) => c.id === selected);
  }
  const maskText = (c: Cover) => (c.kind === 'number' ? 'XXXX XXXX' : c.kind === 'vid' ? 'XXXX XXXX XXXX XXXX' : '');
  function textSize(c: Rect, t: string) {
    const long = Math.max(c.w, c.h);
    const short = Math.min(c.w, c.h);
    return Math.min(short * 0.74, (long * 0.94) / (t.length * 0.64));
  }

  type Drag = { c: Cover; how: 'move' | 'a' | 'b' | 'new'; sx: number; sy: number; from: Rect };
  let drag: Drag | null = null;
  const at = (e: PointerEvent) => {
    const r = inner.getBoundingClientRect();
    const p = page()!;
    return { x: ((e.clientX - r.left) / r.width) * p.canvas.width, y: ((e.clientY - r.top) / r.height) * p.canvas.height };
  };
  inner.addEventListener('pointerdown', (e) => {
    const p = page();
    if (!p || e.button > 0) return;
    const t = e.target as HTMLElement;
    const el = t.closest<HTMLElement>('.cm-box');
    const pt = at(e);
    if (el) {
      const c = p.covers.find((q) => q.id === Number(el.dataset.id));
      if (!c) return;
      selected = c.id;
      drag = { c, how: (t.dataset.grip as 'a' | 'b') || 'move', sx: pt.x, sy: pt.y, from: { ...c } };
    } else if (t.closest('.cm-maybe')) return;
    else if (e.pointerType === 'mouse') {
      // With a finger, dragging on the picture scrolls it; the Add button makes a cover there.
      const c: Cover = { id: nextId++, kind: 'own', mine: true, x: pt.x, y: pt.y, w: 1, h: 1 };
      p.covers.push(c);
      selected = c.id;
      drag = { c, how: 'new', sx: pt.x, sy: pt.y, from: { ...c } };
    } else {
      if (selected) {
        selected = 0;
        draw();
      }
      return;
    }
    e.preventDefault();
    try {
      inner.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is already gone */
    }
    draw();
    inner.querySelector<HTMLElement>(`.cm-box[data-id="${selected}"]`)?.focus({ preventScroll: true });
  });
  inner.addEventListener('pointermove', (e) => {
    const p = page();
    if (!drag || !p) return;
    const pt = at(e);
    const { c, from: f } = drag;
    const W = p.canvas.width;
    const H = p.canvas.height;
    const dx = pt.x - drag.sx;
    const dy = pt.y - drag.sy;
    if (dx || dy) c.mine = true;
    const min = Math.max(6, Math.max(W, H) / 250);
    if (drag.how === 'move') {
      c.x = clamp(f.x + dx, 0, Math.max(0, W - f.w));
      c.y = clamp(f.y + dy, 0, Math.max(0, H - f.h));
    } else if (drag.how === 'new') {
      const x = clamp(pt.x, 0, W);
      const y = clamp(pt.y, 0, H);
      Object.assign(c, { x: Math.min(x, f.x), y: Math.min(y, f.y), w: Math.abs(x - f.x), h: Math.abs(y - f.y) });
    } else if (drag.how === 'a') {
      const x = clamp(f.x + dx, 0, f.x + f.w - min);
      const y = clamp(f.y + dy, 0, f.y + f.h - min);
      Object.assign(c, { x, y, w: f.x + f.w - x, h: f.y + f.h - y });
    } else {
      c.w = clamp(f.w + dx, min, W - f.x);
      c.h = clamp(f.h + dy, min, H - f.y);
    }
    // Only this box moves: no need to build the others again.
    const el = inner.querySelector<HTMLElement>(`.cm-box[data-id="${c.id}"]`);
    const k = fit * zoom;
    if (el) Object.assign(el.style, { left: `${c.x * k}px`, top: `${c.y * k}px`, width: `${c.w * k}px`, height: `${c.h * k}px` });
  });
  const drop1 = () => {
    if (!drag) return;
    const p = page();
    const { c, how } = drag;
    drag = null;
    if (how === 'new' && p && (c.w < 8 || c.h < 8)) {
      p.covers = p.covers.filter((q) => q !== c);
      selected = 0;
    }
    changed();
  };
  inner.addEventListener('pointerup', drop1);
  inner.addEventListener('pointercancel', drop1);
  inner.addEventListener('keydown', (e) => {
    const p = page();
    const el = (e.target as HTMLElement).closest<HTMLElement>('.cm-box');
    const c = p?.covers.find((q) => q.id === Number(el?.dataset.id));
    if (!p || !c) return;
    const step = Math.max(1, p.canvas.width / 200);
    const dir = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key];
    if (e.key === 'Delete' || e.key === 'Backspace') remove(c.id);
    else if (e.key === 'Enter' || e.key === ' ') selected = selected === c.id ? 0 : c.id;
    else if (dir && e.shiftKey) {
      c.mine = true;
      c.w = clamp(c.w + dir[0] * step, 6, p.canvas.width - c.x);
      c.h = clamp(c.h + dir[1] * step, 6, p.canvas.height - c.y);
    } else if (dir) {
      c.mine = true;
      c.x = clamp(c.x + dir[0] * step, 0, p.canvas.width - c.w);
      c.y = clamp(c.y + dir[1] * step, 0, p.canvas.height - c.h);
    } else return;
    e.preventDefault();
    changed();
  });

  function remove(id: number) {
    const p = page();
    if (!p) return;
    p.covers = p.covers.filter((c) => c.id !== id);
    selected = 0;
  }
  function add() {
    const p = page();
    if (!p) return;
    const k = fit * zoom;
    // In the middle of what is on the screen now.
    const s = stage.getBoundingClientRect();
    const i = inner.getBoundingClientRect();
    const midX = (clamp((s.left + s.right) / 2, i.left, i.right) - i.left) / k;
    const top = Math.max(s.top, 0);
    const midY = (clamp((top + Math.min(s.bottom, innerHeight)) / 2, i.top, i.bottom) - i.top) / k;
    const w = Math.min(p.canvas.width * 0.5, 170 / k);
    const hh = Math.min(p.canvas.height * 0.3, 44 / k);
    const c: Cover = { id: nextId++, kind: 'own', mine: true, w, h: hh, x: clamp(midX - w / 2, 0, p.canvas.width - w), y: clamp(midY - hh / 2, 0, p.canvas.height - hh) };
    p.covers.push(c);
    selected = c.id;
    changed();
    inner.querySelector<HTMLElement>(`.cm-box[data-id="${c.id}"]`)?.focus({ preventScroll: true });
  }
  function coverMaybe(p: Page, r: Rect) {
    p.maybe = p.maybe.filter((q) => q !== r);
    p.covers.push({ id: nextId++, kind: 'number', mine: true, ...r });
    changed();
  }
  const setZoom = (z: number) => {
    const old = zoom;
    zoom = clamp(z, 1, 6);
    const cx = stage.scrollLeft + stage.clientWidth / 2;
    const cy = stage.scrollTop + stage.clientHeight / 2;
    layout();
    stage.scrollLeft = (cx * zoom) / old - stage.clientWidth / 2;
    stage.scrollTop = (cy * zoom) / old - stage.clientHeight / 2;
  };
  function turn(p: Page, turns: number) {
    const { width: W, height: H } = p.canvas;
    const c = rotate90(p.canvas, turns);
    if (c === p.canvas) return;
    p.covers = p.covers.map((q) => ({ ...q, ...turnRect(q, W, H, turns) }));
    p.maybe = p.maybe.map((q) => turnRect(q, W, H, turns));
    if (p.pt && turns % 2) p.pt = [p.pt[1], p.pt[0]];
    p.words = [];
    p.canvas.width = p.canvas.height = 0;
    p.canvas = c;
  }
  const removeBtn = button('Remove cover', { icon: 'trash', size: 'sm', onClick: () => (remove(selected), changed()) });
  const turnBtn = button('Turn', {
    icon: 'refresh-cw',
    size: 'sm',
    onClick: () => {
      const p = page();
      if (!p) return;
      turn(p, 1);
      layout();
      changed();
    },
  });
  const tools = row(
    button('Add cover', { icon: 'plus', size: 'sm', onClick: add }),
    removeBtn,
    button('', { icon: 'zoom-in', size: 'sm', title: 'Zoom in', onClick: () => setZoom(zoom * 1.5) }),
    button('', { icon: 'zoom-out', size: 'sm', title: 'Zoom out', onClick: () => setZoom(zoom / 1.5) }),
    turnBtn,
  );

  // ----- finding ---------------------------------------------------------
  const bar = progressBar();
  const barText = h('div', { class: 'tk-hint', role: 'status' });
  const stopBtn = button('Stop', { icon: 'x', size: 'sm', onClick: () => reader?.stop() });
  const progress = h('div', { class: 'tk-col', style: 'gap:8px' }, bar, row(barText, stopBtn));
  progress.hidden = true;
  const facts = h('ul', { class: 'cm-facts' });
  const note = h('div');
  const again = button('Search again', { icon: 'search', size: 'sm', onClick: () => void search(pages) });

  async function search(list: Page[]) {
    const mine = ++job;
    reader?.stop();
    const r = (reader = new Reader((label, f) => {
      if (mine !== job) return;
      bar.set(f);
      if (label === 'load') barText.textContent = 'Loading the reader, only the first time…';
    }));
    tick.input.checked = false;
    progress.hidden = false;
    again.disabled = true;
    bar.set(null);
    setChildren(note);
    sync();
    const known: string[] = [...knownNumbers];
    try {
      for (const p of list) {
        await new Promise((res) => setTimeout(res, 20));
        if (mine !== job) return;
        const say = () => {
          if (progress.dataset.look) barText.textContent = 'Looking for numbers that stand another way round…';
          else barText.textContent = pages.length > 1 ? `Reading page ${pages.indexOf(p) + 1} of ${pages.length}…` : 'Reading the picture…';
        };
        delete progress.dataset.look;
        const hits: Hit[] = [];
        let near: Hit[] = [];
        addHits(hits, pick(p.words, known).hits);
        const learn = () => hits.forEach((q) => q.kind === 'number' && !known.includes(q.digits) && known.push(q.digits));
        const numbers = (l: Hit[]) => l.filter((q) => q.kind === 'number').length;
        const has = () => numbers(hits) > 0;
        learn();
        say();
        /** Read `src`, which is the page after `t` quarter turns. False when the search was given up. */
        const look = async (src: HTMLCanvasElement, t: number, into: Hit[]): Promise<boolean> => {
          let any = false;
          for (const mode of ['sparse', 'page'] as const) {
            const a = await readPage(r, src, mode, known);
            if (mine !== job) return false;
            say();
            addHits(into, a.hits.map((q) => ({ ...q, box: turnRect(q.box, src.width, src.height, -t) })));
            if (t === 0) near.push(...a.near);
            any ||= a.hits.length > 0;
            learn();
            // Turned the wrong way there is nothing to read, so one look is enough.
            if (t && !any) break;
          }
          return true;
        };
        const inside = (b: Rect): Rect => {
          const { width: W, height: H } = p.canvas;
          const x = clamp(b.x, 0, W - 2);
          const y = clamp(b.y, 0, H - 2);
          return { x, y, w: clamp(b.x + b.w, x + 2, W) - x, h: clamp(b.y + b.h, y + 2, H) - y };
        };
        const fresh = () => {
          p.last4 = [...new Set(hits.filter((q) => q.kind === 'number').map((q) => q.digits.slice(8)))];
          p.counts.number = numbers(hits);
          p.counts.vid = hits.length - p.counts.number;
          if (p !== page()) return;
          if (!drag) layout();
          sync();
        };
        /** Put what was found on the page; covers made by the visitor stay. */
        const place = () => {
          near = near.filter((n, i) => !hits.some((q) => overlap(q.box, n.box) > 0.2) && near.findIndex((q) => overlap(q.box, n.box) > 0.3) === i);
          const qr = findQr(p.canvas);
          const own = p.covers.filter((c) => c.mine);
          p.covers = [
            ...own,
            ...hits.map((q) => ({ id: nextId++, kind: q.kind, ...inside(q.box) })),
            ...qr.map((q) => ({ id: nextId++, kind: 'qr' as const, ...inside(q) })),
          ];
          p.maybe = near.map((n) => inside(n.box)).filter((n) => !own.some((c) => overlap(c, n) > 0.5));
          p.counts.qr = qr.length;
          p.read = true;
          fresh();
        };
        /** Use another version of the picture from now on. Covers of the visitor move along (`to` maps a rectangle). */
        const swap = (src: HTMLCanvasElement, to: (q: Rect) => Rect) => {
          if (p.pt) p.pt = [(p.pt[0] * src.width) / p.canvas.width, (p.pt[1] * src.height) / p.canvas.height];
          p.covers = p.covers.filter((c) => c.mine).map((c) => ({ ...c, ...to(c) }));
          p.canvas.width = p.canvas.height = 0;
          p.canvas = src;
          p.words = [];
        };
        /** Turn by some degrees and keep the result when the number still reads there. */
        const straighten = async (deg: number): Promise<boolean | null> => {
          const src = rotateCanvas(p.canvas, deg, 'expand', '#ffffff');
          const got: Hit[] = [];
          const old = near;
          near = [];
          if (!(await look(src, 0, got))) return null;
          if (!numbers(got) || numbers(got) < numbers(hits)) {
            src.width = src.height = 0;
            near = old;
            return false;
          }
          const [w0, h0] = [p.canvas.width, p.canvas.height];
          swap(src, (q) => spun(q, w0, h0, src.width, src.height, deg));
          hits.splice(0, hits.length, ...got);
          learn();
          return true;
        };
        const done = new Set<number>();
        let level = true;
        for (const t of [0, 1, 3, 2]) {
          const src = rotate90(p.canvas, t);
          const ok = await look(src, t, hits);
          if (src !== p.canvas) src.width = src.height = 0;
          if (!ok) return;
          learn();
          done.add(t);
          if (!has()) continue;
          level = !t || !p.pt;
          if (t && !p.pt) {
            // From now on the number stands upright.
            const { width: W, height: H } = p.canvas;
            hits.forEach((q) => (q.box = turnRect(q.box, W, H, t)));
            turn(p, t);
            const was = [...done];
            done.clear();
            was.forEach((d) => done.add((d - t + 4) % 4));
          }
          break;
        }
        // Still nothing: the photo may be tilted. When a small turn helps, the straight picture is kept.
        if (!has())
          for (const deg of [-8, 8, -16, 16, -24, 24]) {
            const ok = await straighten(deg);
            if (ok === null) return;
            if (!ok) continue;
            done.clear();
            done.add(0);
            break;
          }
        // A slanted line needs a tall cover that also hides other lines, so level the picture.
        const slant = !level ? 0 : (Math.atan(hits.find((q) => q.kind === 'number')?.slope ?? 0) * 180) / Math.PI;
        if (has() && Math.abs(slant) > 2 && Math.abs(slant) < 25) {
          const ok = await straighten(-slant);
          if (ok === null) return;
          if (ok) {
            done.clear();
            done.add(0);
          }
        }
        place();
        // The back of the card, or a second card, often lies another way round on the same page.
        if (has())
          for (const t of [2, 1, 3]) {
            if (done.has(t)) continue;
            progress.dataset.look = '1';
            say();
            const before = p.canvas;
            const src = rotate90(p.canvas, t);
            const more: Hit[] = [];
            const ok = await look(src, t, more);
            src.width = src.height = 0;
            if (!ok) return;
            if (before !== p.canvas || !more.length) continue;
            // Only add: the visitor may already be moving or removing the others.
            for (const q of more) {
              if (hits.some((o) => o.kind === q.kind && overlap(o.box, q.box) > 0.4)) continue;
              hits.push(q);
              p.covers.push({ id: nextId++, kind: q.kind, ...inside(q.box) });
            }
            fresh();
          }
      }
      knownNumbers = known;
    } catch (e: any) {
      if (mine !== job) return;
      if (e instanceof Stopped || r.stopped) setChildren(note, notice('Stopped. Draw the covers yourself, or search again.', 'warn'));
      else {
        console.warn(e);
        setChildren(note, notice('The reader could not be loaded. Check your internet connection and search again, or draw the covers yourself. Only the reader is downloaded; your card is not sent anywhere.', 'error'));
      }
    } finally {
      r.stop();
      if (mine === job) {
        reader = null;
        progress.hidden = true;
        again.disabled = false;
        layout();
        sync();
      }
    }
  }
  /** Kept only while the page is open, so the back of the same card is read more surely. */
  let knownNumbers: string[] = [];

  function sync() {
    const p = page();
    setChildren(
      tabs,
      pages.length > 1 &&
        segmented(pages.map((_, i) => ({ value: String(i), label: `Page ${i + 1}` })), {
          value: String(cur),
          onChange: (v) => show(Number(v)),
        }),
    );
    if (!p) return;
    const li = (ok: boolean, t: string) => h('li', { class: ok ? '' : 'no' }, icon(ok ? 'circle-check' : 'triangle-exclamation-point'), h('span', null, t));
    const places = (n: number) => `${n} place${n === 1 ? '' : 's'}`;
    const busyNow = !progress.hidden;
    const n = p.counts;
    // Count the covers that are there now, not the ones that were found at first.
    const now = (k: Kind) => p.covers.filter((c) => c.kind === k).length;
    const [num, vid, qr] = [now('number'), now('vid'), now('qr')];
    setChildren(
      facts,
      p.read && n.number > 0 && p.last4.map((d) => li(true, `Aadhaar number ending ${d}`)),
      num > 0 && li(true, `First 8 digits covered in ${places(num)}`),
      p.read && num < n.number && li(false, 'You removed a cover from an Aadhaar number. Check that the number can not be seen.'),
      p.read && !n.number && !num && li(false, 'No Aadhaar number was found here. If you see one, cover its first 8 digits yourself.'),
      p.read && n.vid > 0 && li(vidTick.input.checked && vid >= n.vid, vidTick.input.checked && vid ? `VID covered in ${places(vid)}` : 'The VID is not covered'),
      p.read && !n.vid && vidTick.input.checked && li(false, 'No VID was found here. Not every card has one. If you see one, cover it yourself.'),
      p.read && n.qr > 0 && li(qrTick.input.checked && qr >= n.qr, qrTick.input.checked && qr ? `QR code covered in ${places(qr)}` : 'The QR code is not covered'),
      p.read && !n.qr && qrTick.input.checked && li(false, 'No QR code was found here. If you see one, cover it yourself.'),
      p.maybe.length > 0 && li(false, 'A number inside a dashed line looks similar, but its check digit does not fit. Tap it to cover it.'),
      !p.read && !busyNow && li(false, 'This page was not read. Cover the first 8 digits yourself.'),
    );
    saveBtn.disabled = busyNow || !tick.input.checked;
    tick.input.disabled = busyNow;
    turnBtn.disabled = busyNow;
  }
  /** Something about the covers changed: the visitor has to look again. */
  function changed() {
    tick.input.checked = false;
    draw();
    sync();
  }
  function show(i: number) {
    cur = i;
    selected = 0;
    zoom = 1;
    const p = page();
    if (p) p.seen = true;
    layout();
    sync();
  }

  // ----- saving ----------------------------------------------------------
  const tick = checkbox('I looked at every page. No full number can be seen.', {
    onChange: (on) => {
      const left = pages.findIndex((p) => !p.seen);
      if (on && left >= 0) {
        tick.input.checked = false;
        show(left);
        toast(`Look at page ${left + 1} too, then tick the box`, 'info', 3500);
      }
      sync();
    },
  });
  const fmt = segmented([{ value: 'jpg', label: 'JPG' }, { value: 'png', label: 'PNG' }, { value: 'pdf', label: 'PDF' }], { value: 'jpg', onChange: () => (limitField.hidden = fmt.value === 'png') });
  const limit = numberInput({ min: 10, max: 20000, placeholder: 'No limit', attrs: { inputmode: 'numeric' } });
  const limitField = field('Largest file size (KB)', limit, 'Leave empty if the form has no limit.');
  const saveBtn = button('Save masked copy', { variant: 'primary', icon: 'download', disabled: true, onClick: () => busy(saveBtn, save, 'Saving…').finally(sync) });
  const done = h('div');

  /** New canvas with the covers painted over the pixels. */
  function burn(p: Page): HTMLCanvasElement {
    const c = createCanvas(p.canvas.width, p.canvas.height);
    const g = c.getContext('2d')!;
    g.drawImage(p.canvas, 0, 0);
    const white = styleSeg.value === 'white';
    for (const q of active(p)) {
      const x = Math.floor(q.x);
      const y = Math.floor(q.y);
      const w = Math.ceil(q.x + q.w) - x;
      const hh = Math.ceil(q.y + q.h) - y;
      g.fillStyle = white ? '#fff' : '#000';
      g.fillRect(x, y, w, hh);
      const t = maskText(q);
      if (!white || !t) continue;
      g.save();
      g.translate(x + w / 2, y + hh / 2);
      if (hh > w) g.rotate(Math.PI / 2);
      g.fillStyle = '#000';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `700 ${textSize(q, t)}px Arial, sans-serif`;
      g.fillText(t, 0, 0);
      g.restore();
    }
    return c;
  }
  async function save() {
    try {
      setChildren(done);
      if (!pages.some((p) => active(p).length)) throw new Error('Nothing is covered yet. Add a cover over the first 8 digits.');
      const max = fmt.value === 'png' ? 0 : kbLimit(limit.valueAsNumber);
      const files: { name: string; data: Blob }[] = [];
      if (fmt.value === 'pdf') {
        const { PDFDocument } = await import('@cantoo/pdf-lib');
        const doc = await PDFDocument.create();
        doc.setTitle('Masked copy');
        // About 1 KB for the PDF itself and 0.6 KB for each page.
        const each = max ? Math.floor((max - 1200 - 600 * pages.length) / pages.length) : 0;
        if (max && each < 6000) throw new Error('This limit is too small for so many pages. Enter a higher KB limit.');
        for (const p of pages) {
          const c = burn(p);
          const { blob, w, h: hh } = await jpegUnder(c, each, 200);
          c.width = c.height = 0;
          const im = await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
          let [pw, ph] = p.pt ?? (w > hh ? [841.89, 595.28] : [595.28, 841.89]);
          const m = p.pt ? 0 : 28;
          const s = Math.min((pw - 2 * m) / w, (ph - 2 * m) / hh);
          doc.addPage([pw, ph]).drawImage(im, { x: (pw - w * s) / 2, y: (ph - hh * s) / 2, width: w * s, height: hh * s });
        }
        files.push({ name: 'aadhaar-masked.pdf', data: new Blob([(await doc.save()) as BlobPart], { type: 'application/pdf' }) });
      } else {
        for (const [i, p] of pages.entries()) {
          const c = burn(p);
          const blob = fmt.value === 'png' ? await canvasToBlob(c) : (await jpegUnder(c, max, 200)).blob;
          c.width = c.height = 0;
          files.push({ name: `aadhaar-masked${pages.length > 1 ? `-${i + 1}` : ''}.${fmt.value}`, data: blob });
        }
      }
      if (files.length === 1) downloadBlob(files[0].data, files[0].name);
      else await downloadZip(files, 'aadhaar-masked.zip');
      const total = files.reduce((a, f) => a + f.data.size, 0);
      setChildren(done, notice(h('div', null, h('div', null, files.length > 1 ? `Saved ${files.length} pictures in one ZIP, ${formatBytes(total)}.` : `Saved, ${formatBytes(total)}.`), h('div', null, 'Open the file once before you send it.')), 'success'));
    } catch (e: any) {
      setChildren(done, notice(e?.message ?? String(e), 'error'));
    }
  }

  // ----- files -----------------------------------------------------------
  async function open(files: File[], more: boolean) {
    const mine = ++job;
    reader?.stop();
    reader = null;
    progress.hidden = true;
    const had = more ? pages : [];
    if (!more) knownNumbers = [];
    const fresh: Page[] = [];
    let skipped = 0;
    for (const f of files) {
      const room = MAX_PAGES - had.length - fresh.length;
      if (room <= 0) {
        skipped++;
        continue;
      }
      try {
        const n = await openCard(f, {
          max: 2400,
          maxPages: room,
          signal: ctx.signal,
          each: async (o) => {
            const words = o.page && o.pt ? await pdfWords(o.page, o.canvas.width / o.pt[0]).catch(() => []) : [];
            fresh.push({ canvas: o.canvas, pt: o.pt, covers: [], maybe: [], words, last4: [], counts: { number: 0, vid: 0, qr: 0 }, read: false, seen: false });
          },
        });
        if (n > room) skipped += n - room;
      } catch (e: any) {
        toast(e?.message ?? String(e), 'error', 5000);
      }
      if (mine !== job) return;
    }
    if (skipped) toast(`Only ${MAX_PAGES} pages can be opened at once. The rest was left out.`, 'error', 5000);
    if (!fresh.length) {
      if (more) void search(pages.filter((p) => !p.read));
      return;
    }
    if (!more) pages.forEach((p) => (p.canvas.width = p.canvas.height = 0));
    pages = [...had, ...fresh];
    work.hidden = false;
    drop.classList.add('compact');
    setChildren(done);
    show(more ? had.length : 0);
    void search(pages.filter((p) => !p.read));
  }
  const addPage = button('Add the back or another page', { icon: 'plus', size: 'sm', onClick: async () => {
    const f = await pickFiles(CARD_ACCEPT, true);
    if (f.length) void open(f, true);
  } });
  const drop = dropzone({
    accept: CARD_ACCEPT,
    multiple: true,
    ctx,
    label: 'Choose a photo or PDF of the Aadhaar card',
    hint: 'Front, back or the full letter. JPG, PNG, HEIC or PDF. It is not uploaded.',
    onFiles: (f) => void open(f, false),
  });

  const work = h(
    'div',
    { class: 'tk-side cm' },
    h(
      'div',
      { class: 'tk-col cm-side' },
      panel('What was found', h('div', { class: 'tk-col' }, facts, note, vidTick, qrTick, field('Look of the cover', styleSeg), again)),
      panel('Save', h('div', { class: 'tk-col' }, h('div', { class: 'cm-tick' }, tick), field('File type', fmt), limitField, saveBtn, done, h('div', { class: 'tk-hint' }, 'This is not the official masked Aadhaar. Some offices accept only the one downloaded from UIDAI.'))),
    ),
    panel({ title: 'Look and correct', actions: [addPage] }, progress, tabs, h('div', { class: 'tk-hint' }, 'Tap a cover to move it or change its size. Zoom in to see the digits.'), stage, tools),
  );
  work.hidden = true;
  root.append(stack(drop, work));
  const end = () => {
    job++;
    reader?.stop();
    ro.disconnect();
  };
  ctx.signal.addEventListener('abort', end);
  return end;
};
export default mount;
