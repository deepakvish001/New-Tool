/**
 * Interactive crop box over an image: move, resize with 8 handles, draw a new box,
 * aspect-ratio lock, circle mask, keyboard nudging, optional guide overlay.
 */
import { h, createCanvas } from '../../lib/ui';
import { ensureStyles } from './_a-ui';

export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}
type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
const HANDLES: Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const CURSORS: Record<Handle, string> = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', ne: 'nesw-resize', sw: 'nesw-resize', nw: 'nwse-resize', se: 'nwse-resize' };

export interface CropBox {
  el: HTMLElement;
  setImage(src: CanvasImageSource, w: number, h: number): void;
  setAspect(r: number | null, keepCenter?: boolean): void;
  get(): CropRect;
  set(r: CropRect, fire?: boolean): void;
  setShape(s: 'rect' | 'circle'): void;
  setOverlay(el: Element | null): void;
  onChange(cb: (r: CropRect, final: boolean) => void): void;
  reset(): void;
  layout(): void;
  readonly imageSize: { w: number; h: number };
}

export function cropBox(o: { maxHeight?: number; minSize?: number } = {}): CropBox {
  ensureStyles();
  const view = createCanvas(1, 1);
  const box = h('div', { class: 'ia-crop', tabindex: 0, role: 'group', 'aria-label': 'Crop area. Use arrow keys to move it.' }, h('div', { class: 'ia-grid' }));
  const sizeTag = h('div', { class: 'ia-sz' });
  box.append(sizeTag);
  const handles = HANDLES.map((k) => {
    const el = h('div', { class: 'ia-hd', dataset: { h: k }, style: { cursor: CURSORS[k] } });
    box.append(el);
    return el;
  });
  let overlay: Element | null = null;
  const inner = h('div', { class: 'ia-stage-inner' }, view, box);
  const stage = h('div', { class: 'ia-stage' }, inner);
  let W = 1;
  let H = 1;
  let scale = 1;
  let aspect: number | null = null;
  let rect: CropRect = { x: 0, y: 0, w: 1, h: 1 };
  const listeners: ((r: CropRect, final: boolean) => void)[] = [];
  const minSize = o.minSize ?? 8;
  let src: CanvasImageSource | null = null;

  const emit = (final: boolean) => listeners.forEach((f) => f({ ...rect }, final));

  function clampRect(r: CropRect): CropRect {
    let { x, y, w, h: hh } = r;
    w = Math.max(minSize, Math.min(W, w));
    hh = Math.max(minSize, Math.min(H, hh));
    x = Math.max(0, Math.min(W - w, x));
    y = Math.max(0, Math.min(H - hh, y));
    return { x, y, w, h: hh };
  }

  function draw() {
    box.style.left = rect.x * scale + 'px';
    box.style.top = rect.y * scale + 'px';
    box.style.width = rect.w * scale + 'px';
    box.style.height = rect.h * scale + 'px';
    sizeTag.textContent = `${Math.round(rect.w)} × ${Math.round(rect.h)}`;
    const small = rect.w * scale < 60 || rect.h * scale < 60;
    handles.forEach((el, i) => {
      const k = HANDLES[i];
      const left = k.includes('w') ? 0 : k.includes('e') ? 100 : 50;
      const top = k.includes('n') ? 0 : k.includes('s') ? 100 : 50;
      el.style.left = left + '%';
      el.style.top = top + '%';
      el.hidden = small && k.length === 1;
    });
  }

  function layout() {
    if (!src) return;
    const availW = Math.max(120, (stage.clientWidth || 800) - 34);
    const availH = o.maxHeight ?? Math.max(260, Math.min(window.innerHeight * 0.66, 680));
    scale = Math.min(availW / W, availH / H, 4);
    const dw = Math.max(1, Math.round(W * scale));
    const dh = Math.max(1, Math.round(H * scale));
    view.style.width = dw + 'px';
    view.style.height = dh + 'px';
    draw();
  }

  function renderView() {
    if (!src) return;
    const max = 1800;
    const s = Math.min(1, max / Math.max(W, H));
    view.width = Math.max(1, Math.round(W * s));
    view.height = Math.max(1, Math.round(H * s));
    const g = view.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, view.width, view.height);
  }

  function fitAspect(r: CropRect, a: number, keepCenter = true): CropRect {
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    let w = r.w;
    let hh = r.h;
    if (w / hh > a) w = hh * a;
    else hh = w / a;
    if (w > W) {
      w = W;
      hh = W / a;
    }
    if (hh > H) {
      hh = H;
      w = H * a;
    }
    return clampRect(keepCenter ? { x: cx - w / 2, y: cy - hh / 2, w, h: hh } : { x: r.x, y: r.y, w, h: hh });
  }

  function fullRect(): CropRect {
    if (!aspect) return { x: 0, y: 0, w: W, h: H };
    let w = W;
    let hh = W / aspect;
    if (hh > H) {
      hh = H;
      w = H * aspect;
    }
    return { x: (W - w) / 2, y: (H - hh) / 2, w, h: hh };
  }

  // ----- pointer interaction ------------------------------------------------
  type Drag = { mode: 'move' | 'resize' | 'new'; handle?: Handle; sx: number; sy: number; start: CropRect; ax?: number; ay?: number };
  let drag: Drag | null = null;
  const toImg = (e: PointerEvent) => {
    const r = view.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  function resizeFromAnchor(ax: number, ay: number, px: number, py: number) {
    // Anchor (ax, ay) stays fixed; pointer (px, py) defines the opposite corner.
    px = Math.max(0, Math.min(W, px));
    py = Math.max(0, Math.min(H, py));
    let dx = px - ax;
    let dy = py - ay;
    const sx = dx < 0 ? -1 : 1;
    const sy = dy < 0 ? -1 : 1;
    let w = Math.abs(dx);
    let hh = Math.abs(dy);
    if (aspect) {
      const maxW = sx > 0 ? W - ax : ax;
      const maxH = sy > 0 ? H - ay : ay;
      if (w / Math.max(1e-6, hh) > aspect) hh = w / aspect;
      else w = hh * aspect;
      const lim = Math.min(maxW, maxH * aspect, w);
      w = Math.max(minSize, lim);
      hh = w / aspect;
    } else {
      w = Math.max(minSize, Math.min(w, sx > 0 ? W - ax : ax));
      hh = Math.max(minSize, Math.min(hh, sy > 0 ? H - ay : ay));
    }
    dx = sx * w;
    dy = sy * hh;
    return { x: Math.min(ax, ax + dx), y: Math.min(ay, ay + dy), w, h: hh };
  }

  stage.addEventListener('pointerdown', (e) => {
    if (!src || e.button > 0) return;
    const t = e.target as HTMLElement;
    const p = toImg(e);
    const hd = t.dataset?.h as Handle | undefined;
    if (hd) drag = { mode: 'resize', handle: hd, sx: p.x, sy: p.y, start: { ...rect } };
    else if (t === box || box.contains(t)) drag = { mode: 'move', sx: p.x, sy: p.y, start: { ...rect } };
    else if (p.x >= 0 && p.y >= 0 && p.x <= W && p.y <= H) drag = { mode: 'new', sx: p.x, sy: p.y, start: { ...rect }, ax: p.x, ay: p.y };
    else return;
    e.preventDefault();
    stage.setPointerCapture(e.pointerId);
    box.classList.add('dragging');
    box.focus({ preventScroll: true });
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = toImg(e);
    const s = drag.start;
    if (drag.mode === 'move') {
      rect = clampRect({ ...s, x: s.x + p.x - drag.sx, y: s.y + p.y - drag.sy });
    } else if (drag.mode === 'new') {
      if (Math.abs(p.x - drag.sx) < 3 && Math.abs(p.y - drag.sy) < 3) return;
      rect = resizeFromAnchor(drag.ax!, drag.ay!, p.x, p.y);
    } else {
      const k = drag.handle!;
      if (k.length === 2) {
        const ax = k.includes('w') ? s.x + s.w : s.x;
        const ay = k.includes('n') ? s.y + s.h : s.y;
        rect = resizeFromAnchor(ax, ay, p.x, p.y);
      } else if (!aspect) {
        let { x, y, w, h: hh } = s;
        if (k === 'e') w = Math.max(minSize, Math.min(W - x, p.x - x));
        if (k === 's') hh = Math.max(minSize, Math.min(H - y, p.y - y));
        if (k === 'w') {
          const nx = Math.max(0, Math.min(x + w - minSize, p.x));
          w = x + w - nx;
          x = nx;
        }
        if (k === 'n') {
          const ny = Math.max(0, Math.min(y + hh - minSize, p.y));
          hh = y + hh - ny;
          y = ny;
        }
        rect = { x, y, w, h: hh };
      } else {
        // Edge handle with locked aspect: resize around the perpendicular center.
        const cx = s.x + s.w / 2;
        const cy = s.y + s.h / 2;
        let w = s.w;
        let hh = s.h;
        if (k === 'e') w = p.x - s.x;
        if (k === 'w') w = s.x + s.w - p.x;
        if (k === 's') hh = p.y - s.y;
        if (k === 'n') hh = s.y + s.h - p.y;
        if (k === 'e' || k === 'w') hh = w / aspect;
        else w = hh * aspect;
        // limits
        const maxW = k === 'e' ? W - s.x : k === 'w' ? s.x + s.w : Math.min(cx, W - cx) * 2;
        const maxH = k === 's' ? H - s.y : k === 'n' ? s.y + s.h : Math.min(cy, H - cy) * 2;
        w = Math.max(minSize, Math.min(w, maxW, maxH * aspect));
        hh = w / aspect;
        let x = k === 'e' ? s.x : k === 'w' ? s.x + s.w - w : cx - w / 2;
        let y = k === 's' ? s.y : k === 'n' ? s.y + s.h - hh : cy - hh / 2;
        x = Math.max(0, Math.min(W - w, x));
        y = Math.max(0, Math.min(H - hh, y));
        rect = { x, y, w, h: hh };
      }
    }
    draw();
    emit(false);
  });
  const end = () => {
    if (!drag) return;
    drag = null;
    box.classList.remove('dragging');
    rect = { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.w), h: Math.round(rect.h) };
    rect = clampRect(rect);
    draw();
    emit(true);
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  box.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 10 : 1;
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    rect = clampRect({ ...rect, x: rect.x + v[0], y: rect.y + v[1] });
    draw();
    emit(true);
  });

  const ro = new ResizeObserver(() => layout());
  ro.observe(stage);

  const api: CropBox = {
    el: stage,
    get imageSize() {
      return { w: W, h: H };
    },
    setImage(s, w, hh) {
      src = s;
      W = Math.max(1, Math.round(w));
      H = Math.max(1, Math.round(hh));
      renderView();
      rect = fullRect();
      layout();
      emit(true);
    },
    setAspect(r, keepCenter = true) {
      aspect = r && Number.isFinite(r) && r > 0 ? r : null;
      if (aspect && src) rect = fitAspect(rect, aspect, keepCenter);
      draw();
      emit(true);
    },
    get: () => ({ ...rect }),
    set(r, fire = true) {
      rect = clampRect(aspect ? fitAspect(r, aspect, false) : r);
      draw();
      if (fire) emit(true);
    },
    setShape(sh) {
      box.classList.toggle('circle', sh === 'circle');
    },
    setOverlay(el) {
      overlay?.remove();
      overlay = el;
      if (el) box.append(el);
    },
    onChange(cb) {
      listeners.push(cb);
    },
    reset() {
      rect = fullRect();
      draw();
      emit(true);
    },
    layout,
  };
  return api;
}
