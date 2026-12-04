/**
 * Canvas text-layer editor used by Meme Generator and Add Text to Image.
 * Layers are stored in image-relative units, so the export is rendered at full resolution.
 */
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  button,
  busy,
  dropzone,
  loadImage,
  toast,
  setChildren,
  select,
  segmented,
  checkbox,
  range,
  colorInput,
  textarea,
  createCanvas,
  downloadBlob,
  formatBytes,
  baseName,
  field,
  numberInput,
} from '../../lib/ui';
import { exportControls, copyCanvas, canvasPoint, FONT_CHOICES, previewColumn } from './_fx-ui';
import { ensureFont } from './_fx-core';

export interface TextLayer {
  id: number;
  text: string;
  x: number; // 0..1 centre
  y: number; // 0..1 anchor point
  anchor: 'top' | 'center' | 'bottom';
  size: number; // % of image width
  font: string;
  bold: boolean;
  italic: boolean;
  color: string;
  stroke: string;
  strokeW: number; // % of font size
  align: 'left' | 'center' | 'right';
  upper: boolean;
  width: number; // wrap width, fraction of image width
  rotation: number;
  opacity: number;
  shadow: boolean;
  box: boolean;
  boxColor: string;
  autoFit: boolean;
}

export interface EditorCfg {
  initialLayers: () => Partial<TextLayer>[];
  defaults: Partial<TextLayer>;
  suffix: string;
  blankOption?: boolean;
  sample: () => HTMLCanvasElement;
  addLabel?: string;
}

let nextId = 1;
const BASE: TextLayer = {
  id: 0,
  text: 'Your text',
  x: 0.5,
  y: 0.5,
  anchor: 'center',
  size: 8,
  font: FONT_CHOICES[1].value,
  bold: true,
  italic: false,
  color: '#ffffff',
  stroke: '#000000',
  strokeW: 0,
  align: 'center',
  upper: false,
  width: 0.9,
  rotation: 0,
  opacity: 100,
  shadow: true,
  box: false,
  boxColor: '#000000',
  autoFit: false,
};

interface Laid {
  lines: string[];
  fs: number;
  lh: number;
  bw: number;
  bh: number;
  font: string;
  cx: number;
  cy: number; // block centre
}

function wrapLines(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const words = para.split(/(\s+)/).filter((w) => w.length);
    let line = '';
    for (const w of words) {
      const test = line + w;
      if (g.measureText(test.trimEnd()).width <= maxW || !line.trim()) {
        if (g.measureText(test.trimEnd()).width > maxW && !line.trim()) {
          // single long word: break by characters
          let chunk = '';
          for (const ch of [...w]) {
            if (g.measureText(chunk + ch).width > maxW && chunk) {
              out.push(chunk);
              chunk = ch;
            } else chunk += ch;
          }
          line = chunk;
        } else line = test;
      } else {
        out.push(line.trimEnd());
        line = w.trimStart();
      }
    }
    out.push(line.trimEnd());
  }
  return out;
}

export function layoutLayer(g: CanvasRenderingContext2D, L: TextLayer, W: number, H: number): Laid {
  const text = L.upper ? L.text.toUpperCase() : L.text;
  let fs = Math.max(4, (L.size / 100) * W);
  const maxW = Math.max(10, L.width * W);
  const fontOf = (s: number) => `${L.italic ? 'italic ' : ''}${L.bold ? '700' : '400'} ${s}px ${L.font}`;
  g.font = fontOf(fs);
  let lines = wrapLines(g, text, maxW);
  if (L.autoFit) {
    let guard = 0;
    while (lines.length > 2 && fs > W * 0.03 && guard++ < 40) {
      fs *= 0.93;
      g.font = fontOf(fs);
      lines = wrapLines(g, text, maxW);
    }
  }
  const lh = fs * 1.12;
  const bw = Math.max(...lines.map((l) => g.measureText(l).width), fs * 0.3);
  const bh = lines.length * lh;
  const ay = L.y * H;
  const cy = L.anchor === 'top' ? ay + bh / 2 : L.anchor === 'bottom' ? ay - bh / 2 : ay;
  return { lines, fs, lh, bw, bh, font: fontOf(fs), cx: L.x * W, cy };
}

export function drawLayer(g: CanvasRenderingContext2D, L: TextLayer, W: number, H: number) {
  if (!L.text.trim()) return;
  const m = layoutLayer(g, L, W, H);
  g.save();
  g.translate(m.cx, m.cy);
  g.rotate((L.rotation * Math.PI) / 180);
  g.globalAlpha = Math.max(0, Math.min(1, L.opacity / 100));
  g.font = m.font;
  g.textBaseline = 'middle';
  g.textAlign = L.align;
  const ax = L.align === 'left' ? -m.bw / 2 : L.align === 'right' ? m.bw / 2 : 0;
  if (L.box) {
    const p = m.fs * 0.3;
    g.fillStyle = L.boxColor;
    const r = m.fs * 0.18;
    g.beginPath();
    (g as any).roundRect ? (g as any).roundRect(-m.bw / 2 - p, -m.bh / 2 - p * 0.6, m.bw + 2 * p, m.bh + p * 1.2, r) : g.rect(-m.bw / 2 - p, -m.bh / 2 - p * 0.6, m.bw + 2 * p, m.bh + p * 1.2);
    g.fill();
  }
  m.lines.forEach((line, i) => {
    const y = -m.bh / 2 + i * m.lh + m.lh / 2;
    if (L.strokeW > 0) {
      g.lineJoin = 'round';
      g.miterLimit = 2;
      g.lineWidth = (L.strokeW / 100) * m.fs * 2;
      g.strokeStyle = L.stroke;
      if (L.shadow) {
        g.shadowColor = 'rgba(0,0,0,0.45)';
        g.shadowBlur = m.fs * 0.12;
        g.shadowOffsetY = m.fs * 0.04;
      }
      g.strokeText(line, ax, y);
      g.shadowColor = 'transparent';
    } else if (L.shadow) {
      g.shadowColor = 'rgba(0,0,0,0.55)';
      g.shadowBlur = m.fs * 0.12;
      g.shadowOffsetY = m.fs * 0.04;
    }
    g.fillStyle = L.color;
    g.fillText(line, ax, y);
    g.shadowColor = 'transparent';
  });
  g.restore();
}

export function textEditor(cfg: EditorCfg): ToolMount {
  return (root, ctx) => {
    let base: HTMLCanvasElement | HTMLImageElement = cfg.sample();
    let isSample = true;
    let fileName = 'image';
    let layers: TextLayer[] = cfg.initialLayers().map((p) => ({ ...BASE, ...cfg.defaults, ...p, id: nextId++ }));
    let sel: number | null = layers[0]?.id ?? null;
    const view = createCanvas(10, 10);
    view.tabIndex = 0;
    view.style.cssText = 'max-width:100%;max-height:72vh;height:auto;display:block;touch-action:none;cursor:default;outline:none;box-shadow:0 2px 12px rgba(0,0,0,.12)';
    const stage = h('div', { class: 'tk-preview', style: 'min-height:300px' }, view);
    const status = h('div', { class: 'tk-hint' });

    const bw = () => (base as HTMLImageElement).naturalWidth || base.width;
    const bh = () => (base as HTMLImageElement).naturalHeight || base.height;
    function setupView() {
      const W = bw(), H = bh();
      const k = Math.min(1, 1800 / Math.max(W, H));
      view.width = Math.max(1, Math.round(W * k));
      view.height = Math.max(1, Math.round(H * k));
      status.textContent = `${W} × ${H}px${isSample ? ' · sample background: drop your own image above' : ''} · drag text to move it, drag the corner dot to resize`;
    }

    function renderTo(c: HTMLCanvasElement, showSel: boolean) {
      const g = c.getContext('2d')!;
      const W = c.width, H = c.height;
      g.clearRect(0, 0, W, H);
      g.imageSmoothingQuality = 'high';
      g.drawImage(base, 0, 0, W, H);
      for (const L of layers) drawLayer(g, L, W, H);
      if (showSel && sel !== null) {
        const L = layers.find((l) => l.id === sel);
        if (L) {
          const m = layoutLayer(g, L, W, H);
          g.save();
          g.translate(m.cx, m.cy);
          g.rotate((L.rotation * Math.PI) / 180);
          const p = m.fs * 0.15;
          const lw = Math.max(1.5, W / 600);
          g.lineWidth = lw;
          g.setLineDash([lw * 4, lw * 3]);
          g.strokeStyle = '#ffffff';
          g.strokeRect(-m.bw / 2 - p, -m.bh / 2 - p, m.bw + 2 * p, m.bh + 2 * p);
          g.strokeStyle = '#6d5efc';
          g.lineDashOffset = lw * 3.5;
          g.strokeRect(-m.bw / 2 - p, -m.bh / 2 - p, m.bw + 2 * p, m.bh + 2 * p);
          g.setLineDash([]);
          g.fillStyle = '#6d5efc';
          g.strokeStyle = '#fff';
          g.beginPath();
          g.arc(m.bw / 2 + p, m.bh / 2 + p, Math.max(6, W / 120), 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }
      }
    }
    let raf = 0;
    const redraw = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => renderTo(view, true));
    };

    // ---------- hit testing & dragging
    function local(L: TextLayer, x: number, y: number) {
      const g = view.getContext('2d')!;
      const m = layoutLayer(g, L, view.width, view.height);
      const a = (-L.rotation * Math.PI) / 180;
      const dx = x - m.cx, dy = y - m.cy;
      return { lx: dx * Math.cos(a) - dy * Math.sin(a), ly: dx * Math.sin(a) + dy * Math.cos(a), m };
    }
    let drag: { id: number; mode: 'move' | 'resize'; ox: number; oy: number; startSize: number; startDist: number } | null = null;
    view.addEventListener('pointerdown', (e) => {
      const { x, y } = canvasPoint(view, e);
      // resize handle of selected layer
      if (sel !== null) {
        const L = layers.find((l) => l.id === sel);
        if (L) {
          const { lx, ly, m } = local(L, x, y);
          const p = m.fs * 0.15;
          const hr = Math.max(10, view.width / 70);
          if (Math.hypot(lx - (m.bw / 2 + p), ly - (m.bh / 2 + p)) <= hr) {
            drag = { id: L.id, mode: 'resize', ox: 0, oy: 0, startSize: L.size, startDist: Math.max(1, Math.hypot(lx, ly)) };
            view.setPointerCapture(e.pointerId);
            return;
          }
        }
      }
      for (let i = layers.length - 1; i >= 0; i--) {
        const L = layers[i];
        if (!L.text.trim()) continue;
        const { lx, ly, m } = local(L, x, y);
        const p = m.fs * 0.2;
        if (Math.abs(lx) <= m.bw / 2 + p && Math.abs(ly) <= m.bh / 2 + p) {
          sel = L.id;
          drag = { id: L.id, mode: 'move', ox: x - L.x * view.width, oy: y - L.y * view.height, startSize: L.size, startDist: 1 };
          view.setPointerCapture(e.pointerId);
          view.style.cursor = 'grabbing';
          syncPanel();
          redraw();
          return;
        }
      }
      sel = null;
      syncPanel();
      redraw();
    });
    view.addEventListener('pointermove', (e) => {
      const { x, y } = canvasPoint(view, e);
      if (!drag) {
        let over = false;
        for (const L of layers) {
          const { lx, ly, m } = local(L, x, y);
          if (Math.abs(lx) <= m.bw / 2 + m.fs * 0.2 && Math.abs(ly) <= m.bh / 2 + m.fs * 0.2) over = true;
        }
        view.style.cursor = over ? 'grab' : 'default';
        return;
      }
      const L = layers.find((l) => l.id === drag!.id);
      if (!L) return;
      if (drag.mode === 'move') {
        L.x = Math.max(0, Math.min(1, (x - drag.ox) / view.width));
        L.y = Math.max(0, Math.min(1, (y - drag.oy) / view.height));
      } else {
        const { lx, ly } = local(L, x, y);
        const d = Math.hypot(lx, ly);
        L.size = Math.max(1, Math.min(40, (drag.startSize * d) / drag.startDist));
        L.autoFit = false;
        syncPanel();
      }
      redraw();
    });
    const endDrag = () => {
      drag = null;
      view.style.cursor = 'default';
    };
    view.addEventListener('pointerup', endDrag);
    view.addEventListener('pointercancel', endDrag);
    view.addEventListener('dblclick', () => (propsHost.querySelector('textarea') as HTMLTextAreaElement | null)?.focus());
    view.addEventListener('keydown', (e) => {
      const L = layers.find((l) => l.id === sel);
      if (!L) return;
      const step = e.shiftKey ? 0.02 : 0.004;
      if (e.key === 'ArrowLeft') L.x -= step;
      else if (e.key === 'ArrowRight') L.x += step;
      else if (e.key === 'ArrowUp') L.y -= step;
      else if (e.key === 'ArrowDown') L.y += step;
      else if (e.key === 'Delete' || e.key === 'Backspace') {
        layers = layers.filter((l) => l.id !== L.id);
        sel = layers[layers.length - 1]?.id ?? null;
        syncPanel();
      } else return;
      e.preventDefault();
      redraw();
    });

    // ---------- side panel
    const layerList = h('div', { class: 'tk-row' });
    const propsHost = h('div', { class: 'tk-col' });
    function addLayer(p: Partial<TextLayer> = {}) {
      const L: TextLayer = { ...BASE, ...cfg.defaults, text: 'New text', x: 0.5, y: 0.5, anchor: 'center', autoFit: false, ...p, id: nextId++ };
      layers.push(L);
      sel = L.id;
      syncPanel();
      redraw();
      setTimeout(() => (propsHost.querySelector('textarea') as HTMLTextAreaElement | null)?.select(), 0);
    }
    function syncPanel() {
      setChildren(
        layerList,
        layers.map((L, i) =>
          button((L.text.trim() || 'Empty').slice(0, 14) || `Text ${i + 1}`, {
            size: 'sm',
            variant: L.id === sel ? 'primary' : 'secondary',
            onClick: () => {
              sel = L.id;
              syncPanel();
              redraw();
            },
          }),
        ),
        button(cfg.addLabel ?? 'Add text', { size: 'sm', variant: 'ghost', icon: 'plus', onClick: () => addLayer() }),
      );
      const L = layers.find((l) => l.id === sel);
      if (!L) {
        setChildren(propsHost, h('div', { class: 'tk-hint' }, layers.length ? 'Click a text on the image or a button above to edit it.' : 'Add a text box to get started.'));
        return;
      }
      const upd = (fn: () => void) => {
        fn();
        redraw();
        syncListOnly();
      };
      const ta = textarea({ rows: 3, value: L.text, onInput: (v) => upd(() => (L.text = v)) });
      ta.style.minHeight = '0';
      const fontSel = select(FONT_CHOICES, {
        value: L.font,
        onChange: async (v) => {
          L.font = v;
          await ensureFont(`700 40px ${v}`, L.text || 'A');
          redraw();
        },
      });
      const sizeVal = h('span', { class: 'tk-val' }, L.size.toFixed(1) + '%');
      const sizeR = range({ min: 1, max: 30, step: 0.1, value: L.size, onInput: (v) => upd(() => ((L.size = v), (L.autoFit = false), (sizeVal.textContent = v.toFixed(1) + '%'))) });
      const color = colorInput({ value: L.color, onInput: (v) => upd(() => (L.color = v)) });
      const stroke = colorInput({ value: L.stroke, onInput: (v) => upd(() => (L.stroke = v)) });
      const swVal = h('span', { class: 'tk-val' }, L.strokeW + '%');
      const strokeW = range({ min: 0, max: 25, value: L.strokeW, onInput: (v) => upd(() => ((L.strokeW = v), (swVal.textContent = v + '%'))) });
      const align = segmented(
        [
          { value: 'left', label: 'Left' },
          { value: 'center', label: 'Center' },
          { value: 'right', label: 'Right' },
        ],
        { value: L.align, onChange: (v) => upd(() => (L.align = v as any)) },
      );
      const rotVal = h('span', { class: 'tk-val' }, L.rotation + '°');
      const rot = range({ min: -45, max: 45, value: L.rotation, onInput: (v) => upd(() => ((L.rotation = v), (rotVal.textContent = v + '°'))) });
      const opVal = h('span', { class: 'tk-val' }, L.opacity + '%');
      const op = range({ min: 10, max: 100, value: L.opacity, onInput: (v) => upd(() => ((L.opacity = v), (opVal.textContent = v + '%'))) });
      const wVal = h('span', { class: 'tk-val' }, Math.round(L.width * 100) + '%');
      const wr = range({ min: 10, max: 100, value: Math.round(L.width * 100), onInput: (v) => upd(() => ((L.width = v / 100), (wVal.textContent = v + '%'))) });
      const boxColor = colorInput({ value: L.boxColor, onInput: (v) => upd(() => (L.boxColor = v)) });
      const lab = (t: string, val?: HTMLElement) => h('span', { class: 'tk-label' }, t, val ?? null);
      const fld = (t: string, c: HTMLElement, val?: HTMLElement) => h('div', { class: 'tk-field' }, lab(t, val), c);
      const chk = (t: string, k: 'bold' | 'italic' | 'upper' | 'shadow' | 'box' | 'autoFit') =>
        checkbox(t, { checked: !!L[k], onChange: (v) => upd(() => ((L[k] as boolean) = v)) });
      const xIn = numberInput({ value: Math.round(L.x * 100), min: 0, max: 100, onInput: (v) => upd(() => (L.x = Math.max(0, Math.min(100, Number(v) || 0)) / 100)) });
      const yIn = numberInput({ value: Math.round(L.y * 100), min: 0, max: 100, onInput: (v) => upd(() => (L.y = Math.max(0, Math.min(100, Number(v) || 0)) / 100)) });
      setChildren(
        propsHost,
        fld('Text', ta),
        fld('Font', fontSel),
        fld('Size', sizeR, sizeVal),
        h('div', { class: 'tk-row' }, chk('Bold', 'bold'), chk('Italic', 'italic'), chk('UPPERCASE', 'upper'), cfg.blankOption ? chk('Auto-fit', 'autoFit') : null),
        fld('Text colour', color),
        fld('Outline colour', stroke),
        fld('Outline width', strokeW, swVal),
        fld('Alignment', align),
        fld('Wrap width', wr, wVal),
        fld('Rotation', rot, rotVal),
        fld('Opacity', op, opVal),
        h('div', { class: 'tk-row' }, chk('Shadow', 'shadow'), chk('Background box', 'box')),
        fld('Box colour', boxColor),
        h('div', { class: 'tk-grid-2' }, field('X position %', xIn), field('Y position %', yIn)),
        h(
          'div',
          { class: 'tk-row' },
          button('Duplicate', { size: 'sm', icon: 'copy', onClick: () => addLayer({ ...L, y: Math.min(0.95, L.y + 0.08), anchor: L.anchor }) }),
          button('Delete', {
            size: 'sm',
            variant: 'danger',
            icon: 'trash',
            onClick: () => {
              layers = layers.filter((l) => l.id !== L.id);
              sel = layers[layers.length - 1]?.id ?? null;
              syncPanel();
              redraw();
            },
          }),
        ),
      );
    }
    function syncListOnly() {
      const btns = [...layerList.querySelectorAll('button')];
      layers.forEach((L, i) => {
        const span = btns[i]?.querySelector('span');
        if (span) span.textContent = (L.text.trim() || 'Empty').slice(0, 14);
      });
    }

    // ---------- source image
    const drop = dropzone({
      accept: 'image/*',
      ctx,
      label: 'Drop an image here, click to choose, or paste with Ctrl+V',
      hint: 'PNG, JPEG, WebP, GIF (first frame) · stays on your device',
      onFiles: async (f) => {
        try {
          const img = await loadImage(f[0]);
          if (base instanceof HTMLImageElement) URL.revokeObjectURL(base.src);
          base = img;
          isSample = false;
          fileName = baseName(f[0].name);
          drop.classList.add('compact');
          setupView();
          redraw();
        } catch (e: any) {
          toast(e.message, 'error', 4000);
        }
      },
    });
    const blankColor = colorInput({ value: '#ffffff' });
    const blankSize = select(
      [
        { value: '1080x1080', label: 'Square 1080×1080' },
        { value: '1200x900', label: 'Landscape 1200×900' },
        { value: '1080x1350', label: 'Portrait 1080×1350' },
        { value: '1920x1080', label: 'Wide 1920×1080' },
      ],
      { value: '1080x1080' },
    );
    const blankBtn = button('Use blank canvas', {
      size: 'sm',
      icon: 'square',
      onClick: () => {
        const [w, hh] = blankSize.value.split('x').map(Number);
        const c = createCanvas(w, hh);
        const g = c.getContext('2d')!;
        g.fillStyle = blankColor.value;
        g.fillRect(0, 0, w, hh);
        base = c;
        isSample = false;
        fileName = 'meme';
        setupView();
        redraw();
      },
    });
    const blankPanel = cfg.blankOption ? panel('Or start blank', h('div', { class: 'tk-col' }, field('Size', blankSize), field('Colour', blankColor), blankBtn)) : null;

    // ---------- export
    const exp = exportControls({ value: 'jpeg', quality: 0.92 });
    function renderFull() {
      const c = createCanvas(bw(), bh());
      renderTo(c, false);
      return c;
    }
    const dl = button('Download', {
      variant: 'primary',
      icon: 'download',
      onClick: () =>
        busy(dl, async () => {
          const c = renderFull();
          const blob = await exp.encode(c);
          const name = exp.name(fileName, cfg.suffix);
          downloadBlob(blob, name);
          toast(`Saved ${name} (${formatBytes(blob.size)})`);
        }),
    });
    const cp = button('Copy', { icon: 'copy', onClick: () => busy(cp, async () => void (await copyCanvas(renderFull()))) });

    const fontsReady = Promise.all(FONT_CHOICES.slice(0, 3).map((f) => ensureFont(`700 40px ${f.value}`)));
    root.append(
      stack(
        drop,
        h(
          'div',
          { class: 'tk-side' },
          h(
            'div',
            { class: 'tk-col' },
            panel({ title: 'Text boxes' }, layerList, h('div', { style: 'margin-top:12px' }, propsHost)),
            blankPanel,
            panel('Export', exp.el, h('div', { class: 'tk-row', style: 'margin-top:12px' }, dl, cp)),
          ),
          panel({ title: 'Editor', class: 'fx-sticky' }, stage, h('div', { style: 'margin-top:8px' }, status)),
        ),
      ),
    );
    const ed = root.querySelector('.fx-sticky') as HTMLElement | null;
    if (ed) previewColumn(ed);
    setupView();
    syncPanel();
    redraw();
    fontsReady.then(redraw);
  };
}
