import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, dropzone, loadImage, field, select, button, busy, downloadBlob, canvasToBlob, createCanvas, toast, baseName, sideLayout, withFilter } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { ensureStyles } from '../design/_css';

interface St {
  img: HTMLImageElement | null;
  name: string;
  zoom: number;
  panX: number;
  panY: number;
}

function shapePath(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, shape: string) {
  g.beginPath();
  if (shape === 'circle') g.arc(cx, cy, Math.max(0, r), 0, Math.PI * 2);
  else g.roundRect(cx - r, cy - r, r * 2, r * 2, shape === 'rounded' ? r * 0.36 : shape === 'squircle' ? r * 0.6 : 0);
}

function draw(g: CanvasRenderingContext2D, S: number, st: St, v: Record<string, any>) {
  g.clearRect(0, 0, S, S);
  const R = S / 2;
  const ringW = v.ring === 'none' ? 0 : (S * v.ringWidth) / 100;
  const gap = v.ring === 'none' ? 0 : (S * v.gap) / 100;
  const photoR = R - ringW - gap;
  if (ringW > 0) {
    if (v.ring === 'gradient') {
      const grd = g.createLinearGradient(0, S, S, 0);
      grd.addColorStop(0, v.ring1);
      grd.addColorStop(0.5, v.ring2);
      grd.addColorStop(1, v.ring3);
      g.fillStyle = grd;
    } else g.fillStyle = v.ring1;
    shapePath(g, R, R, R, v.shape);
    g.fill();
    // inner gap
    g.save();
    if (v.transparentBg) g.globalCompositeOperation = 'destination-out';
    g.fillStyle = v.transparentBg ? '#000' : v.bg;
    shapePath(g, R, R, R - ringW, v.shape);
    g.fill();
    g.restore();
  }
  g.save();
  shapePath(g, R, R, photoR, v.shape);
  g.clip();
  if (!v.transparentBg) {
    g.fillStyle = v.bg;
    g.fillRect(0, 0, S, S);
  }
  if (st.img) {
    const iw = st.img.naturalWidth;
    const ih = st.img.naturalHeight;
    const base = (photoR * 2) / Math.min(iw, ih);
    const sc = base * st.zoom;
    g.translate(R + st.panX * photoR * 2, R + st.panY * photoR * 2);
    g.rotate((v.rotate * Math.PI) / 180);
    const img = st.img;
    withFilter(g, v.grayscale ? 'grayscale(1)' : 'none', (x) => x.drawImage(img, (-iw * sc) / 2, (-ih * sc) / 2, iw * sc, ih * sc));
  }
  g.restore();
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles({
    id: 'pfp',
    css: `.pf-edit{position:relative;display:grid;place-items:center;padding:16px;border-radius:var(--radius);background:var(--checker);border:1px solid var(--border)}
.pf-edit canvas{width:min(380px,100%);height:auto;cursor:grab;touch-action:none;border-radius:4px}
.pf-sm{display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap}
.pf-sm div{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:.72rem;color:var(--text-3)}
.pf-sm canvas{display:block}`,
  });
  const st: St = { img: null, name: 'avatar', zoom: 1, panX: 0, panY: 0 };
  const opts = renderOptions(
    [
      {
        key: 'shape',
        label: 'Shape',
        type: 'segmented',
        options: [
          { value: 'circle', label: 'Circle' },
          { value: 'squircle', label: 'Squircle' },
          { value: 'rounded', label: 'Rounded' },
          { value: 'square', label: 'Square' },
        ],
        default: 'circle',
      },
      { key: 'zoom', label: 'Zoom', type: 'range', min: 1, max: 4, step: 0.01, default: 1, format: (x) => `${Math.round(x * 100)}%` },
      { key: 'rotate', label: 'Rotate', type: 'range', min: -180, max: 180, default: 0, unit: '°' },
      {
        key: 'ring',
        label: 'Ring',
        type: 'segmented',
        options: [
          { value: 'none', label: 'None' },
          { value: 'solid', label: 'Solid' },
          { value: 'gradient', label: 'Gradient' },
        ],
        default: 'gradient',
      },
      { key: 'ring1', label: 'Ring color', type: 'color', default: '#f59e0b', showIf: (v) => v.ring !== 'none' },
      { key: 'ring2', label: 'Ring color 2', type: 'color', default: '#ec4899', showIf: (v) => v.ring === 'gradient' },
      { key: 'ring3', label: 'Ring color 3', type: 'color', default: '#8b5cf6', showIf: (v) => v.ring === 'gradient' },
      { key: 'ringWidth', label: 'Ring width', type: 'range', min: 1, max: 12, step: 0.5, default: 4, unit: '%', showIf: (v) => v.ring !== 'none' },
      { key: 'gap', label: 'Gap', type: 'range', min: 0, max: 8, step: 0.5, default: 2, unit: '%', showIf: (v) => v.ring !== 'none' },
      { key: 'bg', label: 'Background', type: 'color', default: '#ffffff', showIf: (v) => !v.transparentBg },
      { key: 'transparentBg', label: 'Transparent background', type: 'checkbox', default: false },
      { key: 'grayscale', label: 'Black & white photo', type: 'checkbox', default: false },
    ],
    (v, key) => {
      if (key === 'zoom') st.zoom = v.zoom;
      paint();
    },
    { stack: true },
  );
  const size = select(['256', '400', '512', '800', '1024', '2048'].map((s) => ({ value: s, label: `${s} × ${s} px` })), { value: '800' });
  const fmt = select([
    { value: 'png', label: 'PNG (transparent corners)' },
    { value: 'jpeg', label: 'JPG' },
    { value: 'webp', label: 'WebP' },
  ]);
  const editor = createCanvas(760, 760);
  editor.setAttribute('aria-label', 'Drag to reposition the photo, scroll to zoom');
  const smalls = [128, 64, 40].map((n) => {
    const c = createCanvas(n * 2, n * 2);
    c.style.width = c.style.height = n + 'px';
    return { n, c };
  });
  function paint() {
    draw(editor.getContext('2d')!, editor.width, st, opts.values);
    for (const s of smalls) draw(s.c.getContext('2d')!, s.c.width, st, opts.values);
  }
  // pan by dragging, zoom by wheel
  editor.addEventListener('pointerdown', (e) => {
    if (!st.img) return;
    e.preventDefault();
    editor.setPointerCapture(e.pointerId);
    editor.style.cursor = 'grabbing';
    const r = editor.getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY, px: st.panX, py: st.panY };
    const move = (ev: PointerEvent) => {
      st.panX = start.px + (ev.clientX - start.x) / r.width;
      st.panY = start.py + (ev.clientY - start.y) / r.height;
      paint();
    };
    const up = () => {
      editor.style.cursor = '';
      editor.removeEventListener('pointermove', move);
      editor.removeEventListener('pointerup', up);
    };
    editor.addEventListener('pointermove', move);
    editor.addEventListener('pointerup', up);
  });
  editor.addEventListener(
    'wheel',
    (e) => {
      if (!st.img) return;
      e.preventDefault();
      st.zoom = Math.min(4, Math.max(1, st.zoom * (e.deltaY < 0 ? 1.06 : 1 / 1.06)));
      opts.set('zoom', Math.round(st.zoom * 100) / 100);
      paint();
    },
    { passive: false },
  );
  const reset = button('Reset position', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: () => ((st.panX = st.panY = 0), (st.zoom = 1), opts.set('zoom', 1), opts.set('rotate', 0), paint()) });
  const dl = button('Download', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(dl, async () => {
        if (!st.img) return toast('Choose a photo first', 'error');
        const S = Number(size.value);
        const c = createCanvas(S, S);
        draw(c.getContext('2d')!, S, st, opts.values);
        let out = c;
        const f = fmt.value;
        if (f === 'jpeg') {
          out = createCanvas(S, S);
          const g = out.getContext('2d')!;
          g.fillStyle = opts.values.transparentBg ? '#ffffff' : opts.values.bg;
          g.fillRect(0, 0, S, S);
          g.drawImage(c, 0, 0);
        }
        downloadBlob(await canvasToBlob(out, `image/${f}`, 0.92), `${baseName(st.name)}-avatar-${S}.${f === 'jpeg' ? 'jpg' : f}`);
      }),
  });
  const work = h('div');
  work.hidden = true;
  const drop = dropzone({
    accept: 'image/*',
    ctx,
    label: 'Drop your photo here or click to choose',
    hint: 'Your photo never leaves your device',
    onFiles: async (files) => {
      try {
        st.img = await loadImage(files[0]);
        st.name = files[0].name;
        st.panX = st.panY = 0;
        st.zoom = 1;
        opts.set('zoom', 1);
        work.hidden = false;
        drop.classList.add('compact');
        paint();
      } catch (e: any) {
        toast(e?.message ?? 'Could not open this image', 'error', 4000);
      }
    },
  });
  setChildren(
    work,
    sideLayout(
      panel('Style', opts.el),
      h(
        'div',
        { class: 'tk-col' },
        panel({ title: 'Crop', actions: [reset] }, h('div', { class: 'pf-edit' }, editor), h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Drag the photo to reposition it. Scroll or use the Zoom slider to zoom.')),
        panel('How it looks small', h('div', { class: 'pf-sm' }, smalls.map((s) => h('div', null, s.c, `${s.n}px`)))),
        panel('Download', h('div', { class: 'tk-row', style: 'align-items:flex-end' }, h('div', { style: 'width:170px' }, field('Size', size)), h('div', { style: 'width:220px' }, field('Format', fmt)), dl)),
      ),
    ),
  );
  root.append(stack(drop, work));
};

export default mount;
