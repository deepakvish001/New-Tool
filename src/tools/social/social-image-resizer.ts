import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, dropzone, loadImage, checkbox, select, field, button, busy, downloadBlob, downloadZip, canvasToBlob, createCanvas, toast, baseName, colorInput, sideLayout, segmented, canEncode, range } from '../../lib/ui';
import { ensureStyles } from '../design/_css';
import { SIZES, type PlatformSize } from './_platforms';

const DEFAULTS = ['ig-square', 'ig-portrait', 'ig-story', 'x-post', 'li-post', 'yt-thumb', 'og', 'pin'];

interface State {
  img: HTMLImageElement | null;
  name: string;
  fx: number;
  fy: number;
  mode: 'cover' | 'blur' | 'color';
  color: string;
  zoom: number;
}

function render(st: State, size: PlatformSize, W: number, H: number): HTMLCanvasElement {
  const c = createCanvas(W, H);
  const g = c.getContext('2d')!;
  const img = st.img!;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (st.mode === 'cover') {
    const s = Math.max(W / iw, H / ih) * st.zoom;
    const dw = iw * s;
    const dh = ih * s;
    // Keep the focal point as close to the center as the crop allows.
    let dx = W / 2 - st.fx * dw;
    let dy = H / 2 - st.fy * dh;
    dx = Math.min(0, Math.max(W - dw, dx));
    dy = Math.min(0, Math.max(H - dh, dy));
    g.drawImage(img, dx, dy, dw, dh);
  } else {
    if (st.mode === 'blur') {
      const s = Math.max(W / iw, H / ih) * 1.1;
      g.filter = `blur(${Math.round(Math.min(W, H) / 22)}px) brightness(0.85)`;
      g.drawImage(img, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s);
      g.filter = 'none';
    } else {
      g.fillStyle = st.color;
      g.fillRect(0, 0, W, H);
    }
    const s = Math.min(W / iw, H / ih) * Math.min(1, st.zoom);
    g.drawImage(img, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s);
  }
  void size;
  return c;
}

function drawGuides(c: HTMLCanvasElement, size: PlatformSize) {
  const g = c.getContext('2d')!;
  const k = c.width / size.w;
  for (const gd of size.guides) {
    if (gd.kind === 'safe' && gd.w >= size.w && gd.h >= size.h) continue;
    g.save();
    g.setLineDash([5, 4]);
    g.lineWidth = 1.5;
    if (gd.kind === 'cover') {
      g.fillStyle = 'rgba(239,68,68,0.22)';
      g.fillRect(gd.x * k, gd.y * k, gd.w * k, gd.h * k);
      g.strokeStyle = 'rgba(239,68,68,0.9)';
    } else g.strokeStyle = 'rgba(34,211,238,0.95)';
    g.strokeRect(gd.x * k + 0.5, gd.y * k + 0.5, gd.w * k - 1, gd.h * k - 1);
    g.restore();
  }
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles({
    id: 'resizer',
    css: `.rz-orig{position:relative;display:inline-block;max-width:100%;cursor:crosshair;line-height:0;touch-action:none}
.rz-orig img{max-width:100%;max-height:340px;border-radius:8px;display:block}
.rz-dot{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:3px solid #fff;background:rgba(109,94,252,.85);box-shadow:0 0 0 1px rgba(0,0,0,.4),0 2px 8px rgba(0,0,0,.35);pointer-events:none}
.rz-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.rz-card{border:1px solid var(--border);border-radius:14px;background:var(--surface);padding:10px;display:flex;flex-direction:column;gap:8px}
.rz-card .rz-c{display:grid;place-items:center;background:var(--checker);border-radius:8px;height:200px;overflow:hidden}
.rz-card canvas{max-width:100%;max-height:200px;display:block}
.rz-card b{font-size:.84rem}
.rz-card span{font-size:.75rem;color:var(--text-3)}
.rz-sizes{display:flex;flex-direction:column;gap:2px;max-height:420px;overflow:auto}
.rz-sizes .tk-check{min-height:30px;font-size:.84rem}
.rz-group{font-size:.72rem;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:.05em;margin-top:8px}`,
  });
  const st: State = { img: null, name: 'image', fx: 0.5, fy: 0.5, mode: 'cover', color: '#ffffff', zoom: 1 };
  const chosen = new Set(DEFAULTS);
  let guides = true;
  const work = h('div');
  work.hidden = true;
  const origWrap = h('div', { class: 'rz-orig', title: 'Click to set the focal point (the part that must stay visible)' });
  const dot = h('div', { class: 'rz-dot' });
  const results = h('div', { class: 'rz-grid' });
  const mode = segmented(
    [
      { value: 'cover', label: 'Crop to fill' },
      { value: 'blur', label: 'Fit + blur' },
      { value: 'color', label: 'Fit + color' },
    ],
    { value: 'cover', onChange: (v) => ((st.mode = v as State['mode']), syncMode(), renderResults()) },
  );
  const colorIn = colorInput({ value: '#ffffff', onInput: (v) => ((st.color = v), renderResults()) });
  const colorField = field('Fill color', colorIn);
  const zoomLbl = h('span', { class: 'tk-val' }, '100%');
  const zoom = range({ min: 1, max: 3, step: 0.01, value: 1, onInput: (v) => ((st.zoom = v), (zoomLbl.textContent = Math.round(v * 100) + '%'), renderResults()) });
  const zoomField = h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Zoom', zoomLbl), zoom);
  const fmt = select([
    { value: 'jpeg', label: 'JPG (smaller files)' },
    { value: 'png', label: 'PNG' },
    { value: 'webp', label: 'WebP' },
  ]);
  const guideBox = checkbox('Show safe-area guides', { checked: true, onChange: (v) => ((guides = v), renderResults()) });
  function syncMode() {
    colorField.hidden = st.mode !== 'color';
    zoomField.hidden = st.mode !== 'cover';
  }
  const sizesEl = h('div', { class: 'rz-sizes' });
  let lastGroup = '';
  for (const s of SIZES) {
    if (s.group !== lastGroup) {
      lastGroup = s.group;
      sizesEl.append(h('div', { class: 'rz-group' }, s.group));
    }
    sizesEl.append(checkbox(`${s.label} · ${s.w}×${s.h}`, { checked: chosen.has(s.id), onChange: (v) => (v ? chosen.add(s.id) : chosen.delete(s.id), renderResults()) }));
  }
  origWrap.addEventListener('pointerdown', (e) => {
    const r = origWrap.getBoundingClientRect();
    const set = (ev: PointerEvent) => {
      st.fx = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
      st.fy = Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height));
      dot.style.left = st.fx * 100 + '%';
      dot.style.top = st.fy * 100 + '%';
    };
    set(e);
    origWrap.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => set(ev);
    const up = () => {
      origWrap.removeEventListener('pointermove', move);
      origWrap.removeEventListener('pointerup', up);
      renderResults();
    };
    origWrap.addEventListener('pointermove', move);
    origWrap.addEventListener('pointerup', up);
  });

  async function encode(s: PlatformSize) {
    let f = fmt.value;
    if (f === 'webp' && !(await canEncode('image/webp'))) f = 'png';
    const c = render(st, s, s.w, s.h);
    const blob = await canvasToBlob(c, `image/${f}`, 0.9);
    return { blob, name: `${baseName(st.name)}-${s.id}-${s.w}x${s.h}.${f === 'jpeg' ? 'jpg' : f}` };
  }

  function renderResults() {
    if (!st.img) return;
    const list = SIZES.filter((s) => chosen.has(s.id));
    setChildren(
      results,
      list.length
        ? list.map((s) => {
            const k = Math.min(1, 220 / Math.max(s.w, s.h));
            const c = render(st, s, Math.round(s.w * k), Math.round(s.h * k));
            if (guides) drawGuides(c, s);
            const dl = button('Download', { size: 'sm', icon: 'download' });
            dl.addEventListener('click', () =>
              busy(dl, async () => {
                const { blob, name } = await encode(s);
                downloadBlob(blob, name);
              }),
            );
            return h('div', { class: 'rz-card' }, h('div', { class: 'rz-c' }, c), h('b', null, s.label), h('span', null, `${s.w} × ${s.h} px`), h('div', { class: 'tk-row' }, dl));
          })
        : h('div', { class: 'tk-hint' }, 'Choose at least one size on the left.'),
    );
  }
  const all = button('Download all (ZIP)', {
    variant: 'primary',
    icon: 'file-archive',
    onClick: () =>
      busy(all, async () => {
        const list = SIZES.filter((s) => chosen.has(s.id));
        if (!list.length) return toast('Choose at least one size', 'error');
        const files: { name: string; data: Blob }[] = [];
        for (const s of list) {
          const { blob, name } = await encode(s);
          files.push({ name, data: blob });
        }
        await downloadZip(files, `${baseName(st.name)}-social-sizes.zip`);
      }, 'Rendering…'),
  });

  const drop = dropzone({
    accept: 'image/*',
    ctx,
    label: 'Drop a photo here or click to choose',
    hint: 'JPG, PNG, WebP, HEIC (if your browser supports it) · Stays on your device',
    onFiles: async (files) => {
      try {
        const img = await loadImage(files[0]);
        st.img = img;
        st.name = files[0].name;
        st.fx = st.fy = 0.5;
        setChildren(origWrap, h('img', { src: img.src, alt: 'Original' }), dot);
        dot.style.left = dot.style.top = '50%';
        drop.classList.add('compact');
        work.hidden = false;
        renderResults();
      } catch (e: any) {
        toast(e?.message ?? 'Could not open this image', 'error', 4000);
      }
    },
  });
  setChildren(
    work,
    sideLayout(
      h(
        'div',
        { class: 'tk-col' },
        panel('Fit', h('div', { class: 'tk-col' }, mode, zoomField, colorField, field('Format', fmt), guideBox)),
        panel('Sizes', sizesEl),
      ),
      h('div', { class: 'tk-col' }, panel('Focal point', origWrap, h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Click or drag on the photo to choose what must stay in frame when cropping.')), panel({ title: 'Results', actions: [all] }, results)),
    ),
  );
  root.append(stack(drop, work));
  syncMode();
};

export default mount;
