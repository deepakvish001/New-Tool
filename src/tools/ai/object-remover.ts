/** Object remover: paint over a thing in a photo and fill the hole on the device (MI-GAN or a built-in fill). */
import {
  h, stack, panel, row, field, segmented, range, button, notice, setChildren, dropzone, progressBar, checkbox,
  createCanvas, canvasToBlob, downloadBlob, baseName, clamp, toast, sideLayout, type Child,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { fileToCanvas, onWhite } from './_ai-runtime';

type Pt = { x: number; y: number };
type Box = { x: number; y: number; w: number; h: number };
type Mark =
  | { kind: 'brush' | 'erase'; r: number; pts: Pt[] }
  | { kind: 'lasso'; pts: Pt[] }
  | { kind: 'box'; a: Pt; b: Pt };
type Patch = { x: number; y: number; before: ImageData; after: ImageData };
type Op = Mark | { kind: 'fill'; patches: Patch[] };

/** The painted marks are kept on a canvas of at most this many pixels per side. */
const MASK_SIDE = 2048;
/** Steps kept for undo. Older fills stay in the picture but can not be taken back. */
const MAX_FILLS = 12;
const MAX_UNDO_PIXELS = 40e6;
const MODEL_PAGE = 'https://huggingface.co/andraniksargsyan/migan';

class Stopped extends Error {}

async function modelSaved(): Promise<boolean> {
  try {
    if (!(await caches.has('transformers-cache'))) return false;
    const keys = await (await caches.open('transformers-cache')).keys();
    return keys.some((k) => k.url.includes('/andraniksargsyan/migan/'));
  } catch {
    return false;
  }
}

const mount: ToolMount = (root, ctx) => {
  let photo: HTMLCanvasElement | null = null;
  let file: File | null = null;
  let original: HTMLCanvasElement | null = null;
  let name = 'photo';
  let mask = createCanvas(1, 1);
  let ms = 1;
  let ops: Op[] = [];
  let pos = 0;
  let live: Mark | null = null;
  let tool = 'brush';
  let size = 40; // brush width on the screen, in CSS pixels
  let margin = 4;
  let method: 'ai' | 'patch' = 'ai';
  let running = false;
  let compare = false;
  let unsaved = false; // a filled photo that was not downloaded yet
  addEventListener('beforeunload', (e) => (unsaved || running) && e.preventDefault(), { signal: ctx.signal });

  // ---- Status panel -------------------------------------------------------
  const info = h('div', { class: 'tk-hint' });
  const bar = progressBar();
  const label = h('div', { class: 'tk-hint', 'aria-live': 'polite' });
  const progressRow = h('div', { class: 'tk-col', style: 'gap:6px' }, bar, row(label, button('Cancel', { size: 'sm', variant: 'ghost', icon: 'x', onClick: () => stop() })));
  progressRow.hidden = true;
  const msg = h('div', { 'aria-live': 'polite' });

  async function refreshInfo() {
    const saved = method === 'ai' && (await modelSaved());
    setChildren(
      info,
      'Runs on your device: this tool never uploads your photo. ',
      method === 'patch'
        ? 'The quick fill needs no download.'
        : [
            saved
              ? 'The model is already saved in this browser. '
              : 'The first run downloads the model (about 28 MB, plus a 5 MB engine) from huggingface.co and cdn.jsdelivr.net; it is then kept in this browser. ',
            h('span', null, 'Model:'),
            ' ',
            h('a', { href: MODEL_PAGE, target: '_blank', rel: 'noopener noreferrer' }, 'MI-GAN'),
          ],
    );
  }

  // ---- Picture area -------------------------------------------------------
  const view = createCanvas(10, 10);
  view.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none';
  view.setAttribute('aria-label', 'Photo. Paint over what should go.');
  view.setAttribute('role', 'img');
  const stage = h('div', { class: 'tk-preview', style: 'position:relative;padding:0;overflow:hidden;width:100%;min-height:0;display:block' }, view);
  let z = 1; // CSS pixels per photo pixel
  let ox = 0;
  let oy = 0;
  let cw = 0;
  let ch = 0;
  let hover: Pt | null = null;
  const fitZ = () => (photo ? Math.min(cw / photo.width, ch / photo.height) : 1);

  function layout() {
    if (!photo || !stage.clientWidth) return;
    const wasFit = !cw || Math.abs(z - fitZ()) < 1e-6;
    cw = stage.clientWidth;
    ch = Math.round(clamp((cw * photo.height) / photo.width, 220, Math.max(260, innerHeight * 0.62)));
    stage.style.height = ch + 'px';
    const dpr = Math.min(2, devicePixelRatio || 1);
    view.width = Math.round(cw * dpr);
    view.height = Math.round(ch * dpr);
    if (wasFit) z = fitZ();
    settle();
    draw();
  }
  function settle() {
    if (!photo) return;
    z = clamp(z, fitZ(), Math.max(fitZ(), 12));
    const w = photo.width * z;
    const hh = photo.height * z;
    ox = w <= cw ? (cw - w) / 2 : clamp(ox, cw - w, 0);
    oy = hh <= ch ? (ch - hh) / 2 : clamp(oy, ch - hh, 0);
  }
  function zoomAt(k: number, x = cw / 2, y = ch / 2) {
    const old = z;
    z = clamp(z * k, fitZ(), Math.max(fitZ(), 12));
    ox = x - ((x - ox) * z) / old;
    oy = y - ((y - oy) * z) / old;
    settle();
    draw();
  }

  /** Half the brush in photo pixels. A dot thinner than three mask pixels would get lost. */
  const radius = () => Math.max(size / 2 / z, 1.5 / ms);

  let raf = 0;
  function draw() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (!photo) return;
      const g = view.getContext('2d')!;
      const k = view.width / cw;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, view.width, view.height);
      g.setTransform(k * z, 0, 0, k * z, k * ox, k * oy);
      g.imageSmoothingEnabled = z < 3;
      g.imageSmoothingQuality = 'high';
      g.drawImage(photo, 0, 0);
      if (compare && original) {
        const x = (photo.width * Number(split.value)) / 100;
        g.save();
        g.beginPath();
        g.rect(0, 0, x, photo.height);
        g.clip();
        g.drawImage(original, 0, 0);
        g.restore();
        g.fillStyle = '#fff';
        g.fillRect(x - 1.5 / z, 0, 3 / z, photo.height);
      } else {
        g.globalAlpha = 0.5;
        g.drawImage(mask, 0, 0, photo.width, photo.height);
        g.globalAlpha = 1;
        const line = (paint: () => void) => {
          g.lineWidth = 3 / z;
          g.strokeStyle = 'rgba(0,0,0,.65)';
          paint();
          g.lineWidth = 1.5 / z;
          g.strokeStyle = '#fff';
          paint();
        };
        if (live?.kind === 'box') {
          const { a, b } = live;
          line(() => g.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y)));
        } else if (live?.kind === 'lasso') {
          const pts = live.pts;
          line(() => {
            g.beginPath();
            pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
            g.stroke();
          });
        }
        if (hover && (tool === 'brush' || tool === 'erase')) {
          const p = hover;
          line(() => {
            g.beginPath();
            g.arc(p.x, p.y, radius(), 0, Math.PI * 2);
            g.stroke();
          });
        }
      }
    });
  }

  // ---- Marks --------------------------------------------------------------
  const COLOR = '#ff1e62';
  function paintMark(g: CanvasRenderingContext2D, m: Mark, fromPoint = 0) {
    g.save();
    g.setTransform(ms, 0, 0, ms, 0, 0);
    g.globalCompositeOperation = m.kind === 'erase' ? 'destination-out' : 'source-over';
    g.fillStyle = g.strokeStyle = COLOR;
    if (m.kind === 'box') g.fillRect(Math.min(m.a.x, m.b.x), Math.min(m.a.y, m.b.y), Math.abs(m.a.x - m.b.x), Math.abs(m.a.y - m.b.y));
    else if (m.kind === 'lasso') {
      g.beginPath();
      m.pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
      g.fill();
    } else {
      g.lineCap = g.lineJoin = 'round';
      g.lineWidth = m.r * 2;
      const pts = m.pts.slice(Math.max(0, fromPoint - 1));
      // A line without length is not drawn at all, so a single tap needs its own round dot.
      g.beginPath();
      g.arc(pts[0].x, pts[0].y, m.r, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (const p of pts.slice(1)) g.lineTo(p.x, p.y);
      g.stroke();
    }
    g.restore();
  }
  function replay() {
    const g = mask.getContext('2d')!;
    g.clearRect(0, 0, mask.width, mask.height);
    let from = pos;
    while (from > 0 && ops[from - 1].kind !== 'fill') from--;
    for (const o of ops.slice(from, pos)) paintMark(g, o as Mark);
  }
  const painted = () => {
    for (let i = pos - 1; i >= 0 && ops[i].kind !== 'fill'; i--) if (ops[i].kind !== 'erase') return true;
    return false;
  };
  function push(o: Op) {
    ops.length = pos;
    ops.push(o);
    // Give back memory: the oldest steps become part of the picture.
    const weigh = () => ops.reduce((s, x) => s + (x.kind === 'fill' ? x.patches.reduce((a, p) => a + p.before.width * p.before.height * 2, 0) : 0), 0);
    while (ops.filter((x) => x.kind === 'fill').length > MAX_FILLS || (weigh() > MAX_UNDO_PIXELS && ops.filter((x) => x.kind === 'fill').length > 1))
      ops.splice(0, ops.findIndex((x) => x.kind === 'fill') + 1);
    pos = ops.length;
    sync();
  }
  function put(patches: Patch[], which: 'before' | 'after') {
    const g = photo!.getContext('2d')!;
    for (const p of which === 'before' ? [...patches].reverse() : patches) g.putImageData(p[which], p.x, p.y);
  }
  function undo() {
    if (running || !pos) return;
    const o = ops[--pos];
    if (o.kind === 'fill') put(o.patches, 'before');
    replay();
    sync();
  }
  function redo() {
    if (running || pos >= ops.length) return;
    const o = ops[pos++];
    if (o.kind === 'fill') put(o.patches, 'after');
    replay();
    sync();
  }

  // ---- Fingers, pen and mouse ---------------------------------------------
  const at = (e: PointerEvent): Pt => {
    const r = view.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const toPhoto = (p: Pt): Pt => ({ x: (p.x - ox) / z, y: (p.y - oy) / z });
  const fingers = new Map<number, Pt>();
  let pan: Pt | null = null;
  let pinch: { d: number; c: Pt } | null = null;
  const pair = () => {
    const [a, b] = [...fingers.values()];
    return { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), c: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  };

  view.addEventListener('pointerdown', (e) => {
    if (!photo || (e.pointerType === 'mouse' && e.button > 1)) return;
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur?.();
    view.setPointerCapture(e.pointerId);
    const p = at(e);
    fingers.set(e.pointerId, p);
    if (fingers.size === 2) {
      // The second finger turns the gesture into zoom and move: take back what the first one drew.
      if (live) {
        live = null;
        replay();
      }
      pan = null;
      hover = null;
      pinch = pair();
      return draw();
    }
    if (fingers.size > 2) return;
    if (tool === 'move' || e.button === 1 || compare || running) {
      pan = p;
      return;
    }
    const q = toPhoto(p);
    if (tool === 'box') live = { kind: 'box', a: q, b: q };
    else if (tool === 'lasso') live = { kind: 'lasso', pts: [q] };
    else {
      live = { kind: tool as 'brush' | 'erase', r: radius(), pts: [q] };
      paintMark(mask.getContext('2d')!, live);
      hover = q;
    }
    draw();
  });
  view.addEventListener('pointermove', (e) => {
    if (!photo) return;
    const p = at(e);
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, p);
    if (pinch && fingers.size >= 2) {
      const n = pair();
      ox += n.c.x - pinch.c.x;
      oy += n.c.y - pinch.c.y;
      const k = n.d / pinch.d;
      pinch = n;
      return zoomAt(k, n.c.x, n.c.y);
    }
    if (pan) {
      ox += p.x - pan.x;
      oy += p.y - pan.y;
      pan = p;
      settle();
      return draw();
    }
    const q = toPhoto(p);
    hover = e.pointerType === 'mouse' || live ? q : null;
    if (live) {
      if (live.kind === 'box') live.b = { x: clamp(q.x, 0, photo.width), y: clamp(q.y, 0, photo.height) };
      else {
        const events = e.getCoalescedEvents?.() ?? [];
        const more = events.length ? events.map((x) => toPhoto(at(x))) : [q];
        const n = live.pts.length;
        live.pts.push(...more);
        if (live.kind !== 'lasso') paintMark(mask.getContext('2d')!, live, n);
      }
    }
    draw();
  });
  const up = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    pan = null;
    if (pinch) {
      if (!fingers.size) pinch = null;
      return;
    }
    const m = live;
    live = null;
    if (e.pointerType !== 'mouse') hover = null;
    if (!m) return draw();
    if (e.type === 'pointercancel') {
      replay();
      return draw();
    }
    const tiny = 3 / z;
    if (m.kind === 'box') {
      m.a = { x: clamp(m.a.x, 0, photo!.width), y: clamp(m.a.y, 0, photo!.height) };
      if (Math.abs(m.a.x - m.b.x) < tiny || Math.abs(m.a.y - m.b.y) < tiny) return draw();
    }
    if (m.kind === 'lasso' && m.pts.length < 3) return draw();
    push(m);
    replay();
    draw();
  };
  view.addEventListener('pointerup', up);
  view.addEventListener('pointercancel', up);
  view.addEventListener('pointerleave', () => {
    if (live) return;
    hover = null;
    draw();
  });
  view.addEventListener(
    'wheel',
    (e) => {
      if (!photo || !(e.ctrlKey || e.metaKey)) return; // the plain wheel scrolls the page
      e.preventDefault();
      const r = view.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY / 200), e.clientX - r.left, e.clientY - r.top);
    },
    { passive: false },
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (!photo || (e.target as HTMLElement).matches?.('input:not([type=range]):not([type=checkbox]), textarea, select')) return;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      } else if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        redo();
      } else if (!e.ctrlKey && !e.metaKey && (key === '[' || key === ']')) {
        size = clamp(size * (key === '[' ? 0.85 : 1.18), 6, 160);
        sizeR.value = String(Math.round(size));
        draw();
      }
    },
    { signal: ctx.signal },
  );

  // ---- Filling ------------------------------------------------------------
  let worker: Worker | null = null;
  let seq = 0;
  let give: ((e: Error) => void) | null = null;
  function stop() {
    worker?.terminate();
    worker = null;
    give?.(new Stopped());
  }
  ctx.signal.addEventListener('abort', stop);

  function fillOne(cut: ImageData, marks: Uint8Array, k: number, n: number): Promise<Uint8ClampedArray> {
    return new Promise((resolve, reject) => {
      give = reject;
      if (!worker) worker = new Worker(new URL('./_erase-worker.ts', import.meta.url), { type: 'module' });
      const id = ++seq;
      const part = n > 1 ? `Filling hole ${k} of ${n}…` : 'Filling the hole…';
      worker.onmessage = (e) => {
        const m = e.data;
        if (m.id !== id) return;
        if (m.type === 'download') {
          bar.set(m.loaded / m.total);
          label.textContent = `Loading the model: ${Math.floor(m.loaded / 1e6)} of ${Math.round(m.total / 1e6)} MB`;
        } else if (m.type === 'step') {
          bar.set(m.text === 'start' || n === 1 ? null : (k - 1) / n);
          label.textContent = m.text === 'start' ? 'Starting the model…' : part;
        } else if (m.type === 'part') bar.set((k - 1 + m.done) / n);
        else if (m.type === 'done') resolve(m.rgba);
        else if (m.type === 'error') reject(new Error(m.message));
      };
      worker.onerror = (e) => {
        e.preventDefault?.();
        worker?.terminate();
        worker = null;
        reject(new Error(e.message || 'worker'));
      };
      worker.postMessage({ id, rgba: cut.data, mask: marks, w: cut.width, h: cut.height, margin, ai: method === 'ai' });
    });
  }

  /** The painted places as boxes in photo pixels. Places close to each other are filled together. */
  function findHoles(): Box[] {
    const W = photo!.width;
    const H = photo!.height;
    const s = Math.min(1, 640 / Math.max(W, H));
    const c = { width: Math.ceil(W * s), height: Math.ceil(H * s) };
    // Every cell takes the strongest paint in it. A drawn copy would lose thin lines and dots.
    const d = new Uint8Array(c.width * c.height);
    const full = mask.getContext('2d')!.getImageData(0, 0, mask.width, mask.height).data;
    for (let y = 0, i = 3; y < mask.height; y++) {
      const r = Math.min(c.height - 1, Math.floor((y * s) / ms)) * c.width;
      for (let x = 0; x < mask.width; x++, i += 4) {
        const q = r + Math.min(c.width - 1, Math.floor((x * s) / ms));
        if (full[i] > d[q]) d[q] = full[i];
      }
    }
    const seen = new Uint8Array(c.width * c.height);
    let list: Box[] = [];
    for (let i = 0; i < seen.length; i++) {
      if (seen[i] || d[i] < 100) continue;
      let [x0, y0, x1, y1] = [c.width, c.height, 0, 0];
      const todo = [i];
      seen[i] = 1;
      while (todo.length) {
        const p = todo.pop()!;
        const x = p % c.width;
        const y = (p / c.width) | 0;
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
        for (let j = -1; j <= 1; j++)
          for (let k = -1; k <= 1; k++) {
            const nx = x + k;
            const ny = y + j;
            const q = ny * c.width + nx;
            if (nx < 0 || ny < 0 || nx >= c.width || ny >= c.height || seen[q] || d[q] < 100) continue;
            seen[q] = 1;
            todo.push(q);
          }
      }
      list.push({ x: (x0 - 1) / s, y: (y0 - 1) / s, w: (x1 - x0 + 3) / s, h: (y1 - y0 + 3) / s });
    }
    for (let again = true; again; ) {
      again = false;
      outer: for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i];
          const b = list[j];
          const x = Math.min(a.x, b.x);
          const y = Math.min(a.y, b.y);
          const u = { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
          if (Math.max(u.w, u.h) > Math.max(250, 1.25 * Math.max(a.w, a.h, b.w, b.h))) continue;
          list = [...list.filter((_, n) => n !== i && n !== j), u];
          again = true;
          break outer;
        }
    }
    return list.map((b) => {
      const x = Math.floor(clamp(b.x, 0, W - 1));
      const y = Math.floor(clamp(b.y, 0, H - 1));
      return { x, y, w: Math.ceil(Math.min(W, b.x + b.w)) - x, h: Math.ceil(Math.min(H, b.y + b.h)) - y };
    });
  }

  async function go() {
    if (!photo || running) return;
    if (!painted()) return setChildren(msg, notice('Paint over the thing you want to remove first.', 'warn'));
    if (compare) setCompare(false);
    running = true;
    setChildren(msg);
    progressRow.hidden = false;
    bar.set(null);
    label.textContent = 'Preparing…';
    sync();
    const patches: Patch[] = [];
    try {
      const g = photo.getContext('2d')!;
      const holes = findHoles();
      let large = false;
      // What is still to fill. Where two places overlap, the second must not draw over the first again.
      const todo = createCanvas(mask.width, mask.height);
      const tg = todo.getContext('2d')!;
      tg.drawImage(mask, 0, 0);
      for (const [i, b] of holes.entries()) {
        // The cut-out: the hole with enough of its surroundings for the model to go by.
        const side = Math.max(512, Math.round(Math.max(b.w, b.h) * 2.2 + margin * 2));
        const w = Math.min(photo.width, side);
        const hh = Math.min(photo.height, side);
        const x = Math.round(clamp(b.x + b.w / 2 - w / 2, 0, photo.width - w));
        const y = Math.round(clamp(b.y + b.h / 2 - hh / 2, 0, photo.height - hh));
        const cut = g.getImageData(x, y, w, hh);
        const mc = createCanvas(w, hh);
        const mg = mc.getContext('2d', { willReadFrequently: true })!;
        mg.drawImage(todo, x * ms, y * ms, w * ms, hh * ms, 0, 0, w, hh);
        const md = mg.getImageData(0, 0, w, hh).data;
        const marks = new Uint8Array(w * hh);
        let any = 0;
        for (let k = 0; k < marks.length; k++) if (md[k * 4 + 3] > 100) any += marks[k] = 1;
        mc.width = mc.height = 0;
        if (!any) continue;
        if (any > 0.06 * Math.min(photo.width, photo.height) ** 2) large = true;
        const px = await fillOne(cut, marks, i + 1, holes.length);
        // Keep only the box around the hole for undo.
        const bx = Math.max(x, Math.floor(b.x - margin - 2));
        const by = Math.max(y, Math.floor(b.y - margin - 2));
        const bw = Math.min(x + w, Math.ceil(b.x + b.w + margin + 2)) - bx;
        const bh = Math.min(y + hh, Math.ceil(b.y + b.h + margin + 2)) - by;
        const before = g.getImageData(bx, by, bw, bh);
        const after = new ImageData(bw, bh);
        for (let r = 0; r < bh; r++) {
          const s = ((by - y + r) * w + bx - x) * 4;
          after.data.set(px.subarray(s, s + bw * 4), r * bw * 4);
        }
        g.putImageData(after, bx, by);
        tg.clearRect(Math.floor(b.x * ms), Math.floor(b.y * ms), Math.ceil(b.w * ms) + 1, Math.ceil(b.h * ms) + 1);
        patches.push({ x: bx, y: by, before, after });
        draw();
      }
      if (!patches.length) return setChildren(msg, notice('The painted spot is too small to fill. Paint a little more around it.', 'warn'));
      push({ kind: 'fill', patches });
      unsaved = true;
      replay();
      setChildren(
        msg,
        notice(
          large
            ? 'Done. This was a large hole, so look closely: the new part is invented and can be soft or odd. Painting smaller parts one after the other often works better.'
            : 'Done. Look closely at the place. If a trace is left, paint over it and press the button again.',
          'success',
        ),
      );
    } catch (e: any) {
      if (patches.length) put(patches, 'before');
      if (ctx.signal.aborted) return;
      if (e instanceof Stopped) setChildren(msg, notice('Cancelled. Nothing was changed.', 'info'));
      else {
        const text = String(e?.message ?? e);
        console.warn('Object remover:', e);
        const swap = button('Use the quick fill instead', {
          icon: 'wand-sparkles',
          onClick: () => {
            setMethod('patch');
            void go();
          },
        });
        const say = (t: string, more?: Child) => setChildren(msg, h('div', { class: 'tk-col' }, notice(t, 'error'), more));
        if (/nothing left/.test(text)) say('Leave more of the photo unpainted. The fill needs to see what is around the hole.');
        else if (method === 'patch') say('The fill ran out of memory on this device. Close other tabs or try a smaller photo.');
        else if (/memory|alloc|out of bounds|OrtRun|Aborted/i.test(text)) say('The model ran out of memory on this device. Close other tabs, or use the quick fill: it is simpler and needs less memory.', swap);
        else
          say(
            'The model could not be loaded. Check your internet connection, or an ad blocker that blocks huggingface.co or cdn.jsdelivr.net. The quick fill works without a download: it copies texture from around the hole and is best for small spots.',
            swap,
          );
      }
    } finally {
      give = null;
      running = false;
      progressRow.hidden = true;
      sync();
      draw();
      void refreshInfo();
    }
  }

  // ---- Controls -----------------------------------------------------------
  const tools = segmented(
    [
      { value: 'brush', label: 'Brush' },
      { value: 'lasso', label: 'Lasso' },
      { value: 'box', label: 'Box' },
      { value: 'erase', label: 'Unpaint' },
      { value: 'move', label: 'Move' },
    ],
    {
      value: tool,
      onChange: (v) => {
        tool = v;
        view.style.cursor = v === 'move' ? 'grab' : v === 'brush' || v === 'erase' ? 'none' : 'crosshair';
        sizeField.hidden = !(v === 'brush' || v === 'erase');
        draw();
      },
    },
  );
  const sizeR = range({ min: 6, max: 160, value: size, onInput: (v) => { size = v; draw(); } });
  const sizeField = h('label', { style: 'display:flex;gap:10px;align-items:center;flex:1 1 150px;min-width:0;min-height:44px' }, h('span', { class: 'tk-hint', style: 'white-space:nowrap' }, 'Brush size'), sizeR);
  const marginR = range({ min: 0, max: 40, value: margin, onInput: (v) => { margin = v; marginText.textContent = `${v} px`; } });
  const marginText = h('span', { class: 'tk-hint', style: 'white-space:nowrap' }, '4 px');
  marginR.setAttribute('aria-label', 'Extra margin');
  const goBtn = button('Remove', { variant: 'primary', size: 'lg', icon: 'eraser', onClick: () => void go() });
  const undoBtn = button('Undo', { icon: 'undo-2', onClick: undo });
  const redoBtn = button('Redo', { icon: 'redo-2', onClick: redo });
  const clearBtn = button('Clear paint', { variant: 'ghost', icon: 'x', onClick: () => {
    let n = pos;
    while (n > 0 && ops[n - 1].kind !== 'fill') n--;
    ops.length = pos = n;
    replay();
    sync();
  } });
  const zoomRow = h(
    'div',
    { style: 'display:flex;gap:2px' },
    button('', { icon: 'zoom-out', title: 'Zoom out', onClick: () => zoomAt(1 / 1.6) }),
    button('', { icon: 'zoom-in', title: 'Zoom in', onClick: () => zoomAt(1.6) }),
    button('', { icon: 'maximize', title: 'Show the whole photo', onClick: () => { z = 0; settle(); draw(); } }),
  );
  const split = range({ min: 0, max: 100, value: 50, onInput: () => draw() });
  const splitField = field('Before on the left, after on the right', split);
  splitField.hidden = true;
  const compareBox = checkbox('Compare with the original', { onChange: (v) => void setCompare(v) });
  async function setCompare(on: boolean) {
    compareBox.input.checked = on;
    if (on && !original && file) {
      try {
        original = await fileToCanvas(file);
      } catch {
        on = compareBox.input.checked = false;
        toast('The original could not be opened again', 'error');
      }
    }
    if (!on && original) {
      original.width = original.height = 0; // a large photo is a lot of memory
      original = null;
    }
    compare = on;
    splitField.hidden = !on;
    draw();
  }
  const methodSeg = segmented(
    [
      { value: 'ai', label: 'AI model' },
      { value: 'patch', label: 'Quick fill' },
    ],
    { value: method, onChange: (v) => setMethod(v as 'ai' | 'patch') },
  );
  const methodHint = h('span', { class: 'tk-hint' });
  function setMethod(v: 'ai' | 'patch') {
    method = v;
    methodSeg.value = v;
    methodHint.textContent =
      v === 'ai' ? 'Draws new content that suits the surroundings.' : 'Copies texture from around the hole. Good for small spots on grass, sand, sky or a wall, weak for anything else.';
    void refreshInfo();
  }
  const pngBtn = button('Download PNG', { icon: 'download', onClick: () => void save('image/png', 'png') });
  const jpgBtn = button('Download JPG', { icon: 'download', onClick: () => void save('image/jpeg', 'jpg') });
  async function save(type: string, ext: string) {
    if (!photo) return;
    try {
      downloadBlob(await canvasToBlob(photo, type, 0.95), `${name}-cleaned.${ext}`);
      unsaved = false;
    } catch (e: any) {
      toast(e?.message ?? 'Could not encode image', 'error');
    }
  }
  function sync() {
    undoBtn.disabled = running || pos === 0;
    redoBtn.disabled = running || pos >= ops.length;
    clearBtn.disabled = running || !painted();
    goBtn.disabled = pngBtn.disabled = jpgBtn.disabled = running;
    draw();
  }

  // ---- Opening a photo ----------------------------------------------------
  const openErr = h('div');
  const dz = dropzone({
    accept: 'image/*',
    ctx,
    label: 'Drop a photo here, or click to choose',
    hint: 'JPG, PNG or WebP. The photo stays on your device.',
    onFiles: async ([f]) => {
      if (!f) return;
      if (running) return toast('Wait until the hole is filled, or press Cancel', 'error');
      setChildren(openErr);
      try {
        const c = await fileToCanvas(f);
        if (compare) await setCompare(false);
        photo = /jpe?g/i.test(f.type) ? c : onWhite(c);
        file = f;
        name = baseName(f.name);
        ms = Math.min(1, MASK_SIDE / Math.max(photo.width, photo.height));
        mask = createCanvas(Math.ceil(photo.width * ms), Math.ceil(photo.height * ms));
        ops = [];
        pos = 0;
        unsaved = false;
        margin = clamp(Math.round(Math.max(photo.width, photo.height) / 300), 2, 16);
        marginR.value = String(margin);
        marginText.textContent = `${margin} px`;
        dz.classList.add('compact');
        work.hidden = false;
        cw = 0;
        z = 0;
        const fw = Number(c.dataset.fileWidth);
        const fh = Number(c.dataset.fileHeight);
        const probe = createCanvas(Math.min(300, c.width), Math.min(300, c.height));
        const pg = probe.getContext('2d', { willReadFrequently: true })!;
        pg.drawImage(c, 0, 0, probe.width, probe.height);
        const clear = pg.getImageData(0, 0, probe.width, probe.height).data.some((v, i) => i % 4 === 3 && v < 250);
        setChildren(
          msg,
          fw > c.width || fh > c.height
            ? notice(`This photo has ${fw} × ${fh} pixels. It was reduced to ${c.width} × ${c.height}, the most this tool works with.`, 'info')
            : null,
          clear ? notice('The transparent parts of this picture were filled with white.', 'info') : null,
        );
        layout();
        sync();
      } catch (e: any) {
        setChildren(openErr, notice(e?.message ?? 'Could not open this image.', 'error'));
      }
    },
  });

  const main = h(
    'div',
    { class: 'tk-col' },
    row(tools, h('div', { style: 'display:flex;gap:10px;align-items:center;flex:1 1 260px;min-width:0' }, zoomRow, sizeField)),
    stage,
    splitField,
    row(goBtn, undoBtn, redoBtn, clearBtn),
    progressRow,
    msg,
    compareBox,
    h('div', { class: 'tk-hint' }, 'Paint over the whole thing, with its shadow. Zoom in for small things: two fingers zoom and move the photo, on a computer hold Ctrl and turn the wheel.'),
  );
  const side = panel(
    'Options',
    field('Extra margin', h('div', { style: 'display:flex;gap:10px;align-items:center' }, marginR, marginText), 'Added around the paint, with a soft edge. Every pixel farther away stays as it is.'),
    h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Fill with'), methodSeg, methodHint),
    row(pngBtn, jpgBtn),
    h('div', { class: 'tk-hint' }, 'PNG keeps every pixel. JPG is a smaller file and changes pixels slightly.'),
  );
  const work = sideLayout(side, main);
  work.hidden = true;
  root.append(
    stack(
      h('div', { class: 'tk-col' }, dz, openErr),
      panel(null, info),
      work,
      h('div', { class: 'tk-hint' }, 'Use it on your own photos, or on pictures you may change. A picture belongs to the person who made it, and so does the mark they put on it.'),
    ),
  );
  setMethod('ai');
  const ro = new ResizeObserver(() => layout());
  ro.observe(stage);
  addEventListener('resize', layout, { signal: ctx.signal });
  return () => {
    ro.disconnect();
    stop();
  };
};

export default mount;
