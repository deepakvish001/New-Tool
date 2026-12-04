import { h, stack, panel, button, setChildren, dropzone, toast, formatBytes } from '../../lib/ui';
import type { ToolMount } from '../types';
import { decodeImage, IMAGE_ACCEPT, type Decoded } from './_a-decode';
import { ensureStyles, chips } from './_a-ui';
import { ratioLabel } from './_a-img';

interface Item {
  file: File;
  dec: Decoded;
}

const BGS: Record<string, string> = { checker: 'var(--checker)', dark: '#111114', light: '#f4f4f6', gray: '#808088' };

const mount: ToolMount = (root, ctx) => {
  ensureStyles();
  let items: Item[] = [];
  let cur = 0;
  let s = 1;
  let tx = 0;
  let ty = 0;
  let rot = 0;
  const img = h('img', { alt: '', draggable: 'false', style: 'position:absolute;left:50%;top:50%;transform-origin:center center;max-width:none;user-select:none;image-rendering:auto' });
  const viewport = h(
    'div',
    { tabindex: 0, 'aria-label': 'Image viewer. Arrow keys: previous/next, + and -: zoom, 0: fit, 1: actual size, R: rotate, F: full screen.', style: 'position:relative;height:min(70vh,720px);overflow:hidden;border-radius:var(--radius);border:1px solid var(--border);background:var(--checker);cursor:grab;touch-action:none;outline:none' },
    img,
  );
  const zoomLabel = h('span', { class: 'ia-mini', style: 'min-width:48px;text-align:center;font-variant-numeric:tabular-nums' }, '100%');
  const counter = h('span', { class: 'ia-mini', style: 'min-width:54px;text-align:center' });
  const infoBar = h('div', { class: 'tk-hint' });
  const strip = h('div', { style: 'display:flex;gap:8px;overflow-x:auto;padding:4px 2px' });

  const apply = () => {
    const d = items[cur]?.dec;
    if (!d) return;
    img.style.width = d.width + 'px';
    img.style.height = d.height + 'px';
    img.style.transform = `translate(-50%, -50%) translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${s})`;
    img.style.imageRendering = s >= 3 ? 'pixelated' : 'auto';
    zoomLabel.textContent = `${Math.round(s * 100)}%`;
  };
  const fitScale = () => {
    const d = items[cur]?.dec;
    if (!d) return 1;
    const r = viewport.getBoundingClientRect();
    const odd = rot % 180 !== 0;
    const w = odd ? d.height : d.width;
    const hh = odd ? d.width : d.height;
    return Math.min((r.width - 24) / w, (r.height - 24) / hh);
  };
  function fit(allowUp = true) {
    const f = fitScale();
    s = allowUp ? f : Math.min(1, f);
    tx = 0;
    ty = 0;
    apply();
  }
  function zoomAt(factor: number, cx?: number, cy?: number) {
    const r = viewport.getBoundingClientRect();
    const px = (cx ?? r.left + r.width / 2) - (r.left + r.width / 2);
    const py = (cy ?? r.top + r.height / 2) - (r.top + r.height / 2);
    const ns = Math.max(0.02, Math.min(40, s * factor));
    const k = ns / s;
    tx = px - k * (px - tx);
    ty = py - k * (py - ty);
    s = ns;
    apply();
  }
  function show(i: number) {
    if (!items.length) return;
    cur = (i + items.length) % items.length;
    const it = items[cur];
    img.src = it.dec.url;
    rot = 0;
    counter.textContent = `${cur + 1} / ${items.length}`;
    infoBar.textContent = `${it.file.name} · ${it.dec.width} × ${it.dec.height} px (${ratioLabel(it.dec.width, it.dec.height)}) · ${formatBytes(it.file.size)} · ${it.dec.kind}`;
    strip.querySelectorAll<HTMLElement>('[data-i]').forEach((el) => {
      const on = Number(el.dataset.i) === cur;
      el.style.outline = on ? '2px solid var(--accent)' : 'none';
      if (on) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    requestAnimationFrame(() => fit(false));
  }
  function renderStrip() {
    setChildren(
      strip,
      items.map((it, i) =>
        h(
          'button',
          {
            type: 'button',
            dataset: { i: String(i) },
            title: it.file.name,
            style: 'flex:0 0 auto;width:64px;height:64px;padding:0;border-radius:8px;border:1px solid var(--border);background:var(--checker);overflow:hidden;cursor:pointer;outline-offset:1px',
            onClick: () => show(i),
          },
          h('img', { src: it.dec.url, alt: '', style: 'width:100%;height:100%;object-fit:cover', loading: 'lazy' }),
        ),
      ),
    );
    strip.hidden = items.length < 2;
  }

  // ----- pointer: pan + pinch ------------------------------------------------
  const pointers = new Map<number, { x: number; y: number }>();
  let pinch: { d: number } | null = null;
  viewport.addEventListener('pointerdown', (e) => {
    viewport.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    viewport.style.cursor = 'grabbing';
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) };
    }
  });
  viewport.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const nx = e.clientX;
    const ny = e.clientY;
    if (pointers.size === 2 && pinch) {
      pointers.set(e.pointerId, { x: nx, y: ny });
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt(d / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch.d = d;
      return;
    }
    tx += nx - prev.x;
    ty += ny - prev.y;
    pointers.set(e.pointerId, { x: nx, y: ny });
    apply();
  });
  const up = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (!pointers.size) viewport.style.cursor = 'grab';
  };
  viewport.addEventListener('pointerup', up);
  viewport.addEventListener('pointercancel', up);
  viewport.addEventListener(
    'wheel',
    (e) => {
      if (!items.length) return;
      e.preventDefault();
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX, e.clientY);
    },
    { passive: false },
  );
  viewport.addEventListener('dblclick', (e) => {
    if (Math.abs(s - 1) < 0.01) fit();
    else {
      const k = 1 / s;
      zoomAt(k, e.clientX, e.clientY);
    }
  });
  const onKey = (e: KeyboardEvent) => {
    if (!items.length || !root.isConnected) return;
    const t = e.target as HTMLElement;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
    const k = e.key;
    let handled = true;
    if (k === 'ArrowRight' || k === 'PageDown') show(cur + 1);
    else if (k === 'ArrowLeft' || k === 'PageUp') show(cur - 1);
    else if (k === '+' || k === '=') zoomAt(1.25);
    else if (k === '-' || k === '_') zoomAt(0.8);
    else if (k === '0') fit();
    else if (k === '1') {
      s = 1;
      tx = ty = 0;
      apply();
    } else if (k === 'r' || k === 'R') rotate(k === 'R' ? -90 : 90);
    else if (k === 'f' || k === 'F') fullscreen();
    else if (k === 'Home') show(0);
    else if (k === 'End') show(items.length - 1);
    else handled = false;
    if (handled) e.preventDefault();
  };
  document.addEventListener('keydown', onKey);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', onKey));
  const ro = new ResizeObserver(() => items.length && apply());
  ro.observe(viewport);

  function rotate(d: number) {
    rot = (rot + d + 360) % 360;
    fit(false);
  }
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else viewport.requestFullscreen?.().then(() => setTimeout(() => fit(false), 120)).catch(() => toast('Full screen is not available here', 'error'));
  }
  const onFs = () => setTimeout(() => items.length && fit(false), 120);
  document.addEventListener('fullscreenchange', onFs);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('fullscreenchange', onFs));

  const bgChips = chips(
    [
      { value: 'checker', label: 'Checker' },
      { value: 'dark', label: 'Dark' },
      { value: 'light', label: 'Light' },
      { value: 'gray', label: 'Gray' },
    ],
    { value: 'checker', onChange: (v) => (viewport.style.background = BGS[v]) },
  );

  const toolbar = h(
    'div',
    { class: 'tk-row' },
    button('', { size: 'sm', icon: 'chevron-left', title: 'Previous (←)', onClick: () => show(cur - 1) }),
    counter,
    button('', { size: 'sm', icon: 'chevron-right', title: 'Next (→)', onClick: () => show(cur + 1) }),
    h('span', { class: 'ia-sep' }),
    button('', { size: 'sm', icon: 'zoom-out', title: 'Zoom out (-)', onClick: () => zoomAt(0.8) }),
    zoomLabel,
    button('', { size: 'sm', icon: 'zoom-in', title: 'Zoom in (+)', onClick: () => zoomAt(1.25) }),
    button('Fit', { size: 'sm', title: 'Fit to window (0)', onClick: () => fit() }),
    button('100%', { size: 'sm', title: 'Actual size (1)', onClick: () => { s = 1; tx = ty = 0; apply(); } }),
    h('span', { class: 'ia-sep' }),
    button('', { size: 'sm', icon: 'rotate-ccw', title: 'Rotate left (Shift+R)', onClick: () => rotate(-90) }),
    button('', { size: 'sm', icon: 'rotate-cw', title: 'Rotate right (R)', onClick: () => rotate(90) }),
    button('', { size: 'sm', icon: 'fullscreen', title: 'Full screen (F)', onClick: fullscreen }),
    h('span', { style: 'flex:1' }),
    button('', {
      size: 'sm',
      variant: 'ghost',
      icon: 'x',
      title: 'Close this image',
      onClick: () => {
        const it = items[cur];
        if (!it) return;
        it.dec.release();
        items = items.filter((x) => x !== it);
        renderStrip();
        if (!items.length) {
          workspace.hidden = true;
          drop.classList.remove('compact');
        } else show(Math.min(cur, items.length - 1));
      },
    }),
  );
  const drop = dropzone({
    accept: IMAGE_ACCEPT,
    multiple: true,
    ctx,
    label: 'Drop images (or a folder) here or click to choose',
    hint: 'Opens JPG, PNG, WebP, AVIF, GIF, SVG, BMP, HEIC and ICO · Nothing is uploaded',
    onFiles: async (files) => {
      const start = items.length;
      for (const f of files) {
        try {
          items.push({ file: f, dec: await decodeImage(f) });
        } catch (e: any) {
          toast(`${f.name}: ${e?.message ?? e}`, 'error', 3500);
        }
      }
      if (items.length === start) return;
      workspace.hidden = false;
      drop.classList.add('compact');
      renderStrip();
      show(start);
      viewport.focus({ preventScroll: true });
    },
  });
  const workspace = panel(
    null,
    toolbar,
    h('div', { style: 'margin-top:10px' }, viewport),
    h('div', { class: 'tk-row between', style: 'margin-top:8px' }, infoBar, h('div', { class: 'tk-row' }, h('span', { class: 'ia-mini' }, 'Background'), bgChips)),
    h('div', { style: 'margin-top:8px' }, strip),
    h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Scroll to zoom at the cursor, drag to pan, double-click to toggle 100%. Keys: ← → browse, + − zoom, 0 fit, 1 actual size, R rotate, F full screen.'),
  );
  workspace.hidden = true;
  root.append(stack(drop, workspace));
  return () => items.forEach((i) => i.dec.release());
};

export default mount;
