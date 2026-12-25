/**
 * Region tool (Blur & Redact, Pixelate): draw boxes on an image and hide what is inside.
 */
import { h, stack, panel, button, busy, downloadBlob, toast, formatBytes, baseName, setChildren, createCanvas, select, checkbox, colorInput, type Child } from '../../lib/ui';
import type { ToolMount } from '../types';
import { singleImageShell } from './_a-single';
import { decodedToCanvas } from './_a-decode';
import { ctx2d, blurRGBA, encodeCanvas, fmtOfFile, toCanvas, FMT, type OutFmt } from './_a-img';
import { chips, fieldRow } from './_a-ui';

export type RegionMode = 'blur' | 'pixelate' | 'black' | 'color';
interface Region {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  mode: RegionMode;
  shape: 'rect' | 'ellipse';
}

/** Apply region effects to canvas c (which is the image at scale p of full size W×H). */
function applyRegions(c: HTMLCanvasElement, regions: Region[], p: number, W: number, H: number, strength: number, color: string) {
  const g = ctx2d(c, true);
  const unit = (Math.max(W, H) / 100) * p;
  for (const r of regions) {
    const x = Math.round(r.x * p);
    const y = Math.round(r.y * p);
    const w = Math.max(1, Math.round(r.w * p));
    const hh = Math.max(1, Math.round(r.h * p));
    g.save();
    g.beginPath();
    if (r.shape === 'ellipse') g.ellipse(x + w / 2, y + hh / 2, w / 2, hh / 2, 0, 0, Math.PI * 2);
    else g.rect(x, y, w, hh);
    g.clip();
    if (r.mode === 'black' || r.mode === 'color') {
      g.fillStyle = r.mode === 'black' ? '#000000' : color;
      g.fillRect(x, y, w, hh);
    } else if (r.mode === 'pixelate') {
      const block = Math.max(2, Math.round((strength / 100) * 4 * unit));
      const sw = Math.max(1, Math.ceil(w / block));
      const sh = Math.max(1, Math.ceil(hh / block));
      const small = createCanvas(sw, sh);
      const sg = ctx2d(small);
      sg.imageSmoothingEnabled = true;
      sg.imageSmoothingQuality = 'medium';
      sg.drawImage(c, x, y, sw * block, sh * block, 0, 0, sw, sh);
      g.imageSmoothingEnabled = false;
      g.drawImage(small, 0, 0, sw, sh, x, y, sw * block, sh * block);
      g.imageSmoothingEnabled = true;
    } else {
      const rad = Math.max(2, (strength / 100) * 3 * unit);
      const m = Math.ceil(rad * 2);
      const x0 = Math.max(0, x - m);
      const y0 = Math.max(0, y - m);
      const x1 = Math.min(c.width, x + w + m);
      const y1 = Math.min(c.height, y + hh + m);
      const img = g.getImageData(x0, y0, x1 - x0, y1 - y0);
      // Two blur passes make text unreadable even at moderate strength.
      let d = blurRGBA(img.data, img.width, img.height, rad);
      d = blurRGBA(d, img.width, img.height, rad * 0.5);
      img.data.set(d);
      const tmp = createCanvas(img.width, img.height);
      ctx2d(tmp).putImageData(img, 0, 0);
      g.drawImage(tmp, x0, y0);
    }
    g.restore();
  }
}

export function regionTool(o: { modes: RegionMode[]; defaultMode: RegionMode; whole?: boolean; strength?: number; suffix: string; intro?: string }): ToolMount {
  return (root, ctx) => {
    let full: HTMLCanvasElement | null = null;
    let file: File | null = null;
    let regions: Region[] = [];
    let selected: number | null = null;
    let nextId = 1;
    let mode: RegionMode = o.defaultMode;
    let shape: 'rect' | 'ellipse' = 'rect';
    let strength = o.strength ?? 50;
    let wholeImage = false;
    const view = createCanvas(1, 1);
    view.style.display = 'block';
    view.style.maxWidth = '100%';
    const layer = h('div', { style: 'position:absolute;inset:0' });
    const inner = h('div', { class: 'ia-stage-inner' }, view, layer);
    const stage = h('div', { class: 'ia-stage', style: 'cursor:crosshair' }, inner);
    const count = h('span', { class: 'ia-mini' });
    let p = 1;
    let dispScale = 1;
    const MODE_LABEL: Record<RegionMode, string> = { blur: 'Blur', pixelate: 'Pixelate', black: 'Black box', color: 'Color box' };
    const colorPick = colorInput({ value: '#ffffff', onInput: () => render() });
    const colorField = fieldRow('Box color', colorPick);

    function render() {
      if (!full) return;
      p = Math.min(1, 1600 / Math.max(full.width, full.height));
      const c = toCanvas(full, full.width * p, full.height * p);
      const list = wholeImage ? [{ id: 0, x: 0, y: 0, w: full.width, h: full.height, mode, shape: 'rect' as const }] : regions;
      applyRegions(c, list, p, full.width, full.height, strength, colorPick.value);
      view.width = c.width;
      view.height = c.height;
      ctx2d(view).drawImage(c, 0, 0);
      layout();
    }
    function layout() {
      if (!full) return;
      const availW = Math.max(160, stage.clientWidth - 34);
      const availH = Math.max(260, Math.min(window.innerHeight * 0.68, 720));
      dispScale = Math.min(availW / full.width, availH / full.height, 4);
      view.style.width = Math.round(full.width * dispScale) + 'px';
      view.style.height = Math.round(full.height * dispScale) + 'px';
      drawBoxes();
    }
    function drawBoxes() {
      count.textContent = wholeImage ? 'Whole image' : `${regions.length} area${regions.length === 1 ? '' : 's'}`;
      setChildren(
        layer,
        wholeImage
          ? []
          : regions.map((r) => {
              const el = h(
                'div',
                {
                  class: 'ia-region',
                  'aria-selected': String(r.id === selected),
                  dataset: { id: String(r.id) },
                  title: MODE_LABEL[r.mode],
                  style: { left: r.x * dispScale + 'px', top: r.y * dispScale + 'px', width: r.w * dispScale + 'px', height: r.h * dispScale + 'px', borderRadius: r.shape === 'ellipse' ? '50%' : '0' },
                },
                h('button', { type: 'button', class: 'ia-x', title: 'Remove', dataset: { del: String(r.id) } }, '×'),
                h('div', { class: 'ia-hd', dataset: { rs: String(r.id) } }),
              );
              return el;
            }),
      );
    }
    const ro = new ResizeObserver(() => layout());
    ro.observe(stage);

    // ----- pointer ---------------------------------------------------------
    type Drag = { kind: 'new' | 'move' | 'resize'; id: number; sx: number; sy: number; start: Region };
    let drag: Drag | null = null;
    const toImg = (e: PointerEvent) => {
      const r = view.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * full!.width, y: ((e.clientY - r.top) / r.height) * full!.height };
    };
    const clampR = (r: Region) => {
      r.w = Math.max(4, Math.min(full!.width, r.w));
      r.h = Math.max(4, Math.min(full!.height, r.h));
      r.x = Math.max(0, Math.min(full!.width - r.w, r.x));
      r.y = Math.max(0, Math.min(full!.height - r.h, r.y));
    };
    stage.addEventListener('pointerdown', (e) => {
      if (!full || wholeImage || e.button > 0) return;
      const t = e.target as HTMLElement;
      const pt = toImg(e);
      if (t.dataset.del) {
        regions = regions.filter((r) => r.id !== Number(t.dataset.del));
        selected = null;
        render();
        return;
      }
      if (t.dataset.rs) {
        const r = regions.find((x) => x.id === Number(t.dataset.rs))!;
        drag = { kind: 'resize', id: r.id, sx: pt.x, sy: pt.y, start: { ...r } };
      } else if (t.classList.contains('ia-region')) {
        const r = regions.find((x) => x.id === Number(t.dataset.id))!;
        selected = r.id;
        drag = { kind: 'move', id: r.id, sx: pt.x, sy: pt.y, start: { ...r } };
        syncSelected();
      } else {
        if (pt.x < 0 || pt.y < 0 || pt.x > full.width || pt.y > full.height) return;
        const r: Region = { id: nextId++, x: pt.x, y: pt.y, w: 1, h: 1, mode, shape };
        regions.push(r);
        selected = r.id;
        drag = { kind: 'new', id: r.id, sx: pt.x, sy: pt.y, start: { ...r } };
      }
      e.preventDefault();
      stage.setPointerCapture(e.pointerId);
      drawBoxes();
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag || !full) return;
      const pt = toImg(e);
      const r = regions.find((x) => x.id === drag!.id);
      if (!r) return;
      const s = drag.start;
      if (drag.kind === 'new') {
        r.x = Math.min(s.x, pt.x);
        r.y = Math.min(s.y, pt.y);
        r.w = Math.abs(pt.x - s.x);
        r.h = Math.abs(pt.y - s.y);
        r.x = Math.max(0, r.x);
        r.y = Math.max(0, r.y);
        r.w = Math.min(r.w, full.width - r.x);
        r.h = Math.min(r.h, full.height - r.y);
      } else if (drag.kind === 'move') {
        r.x = s.x + pt.x - drag.sx;
        r.y = s.y + pt.y - drag.sy;
        clampR(r);
      } else {
        r.w = Math.max(4, Math.min(full.width - s.x, s.w + pt.x - drag.sx));
        r.h = Math.max(4, Math.min(full.height - s.y, s.h + pt.y - drag.sy));
      }
      drawBoxes();
    });
    const end = () => {
      if (!drag) return;
      const r = regions.find((x) => x.id === drag!.id);
      if (drag.kind === 'new' && r && (r.w < 6 || r.h < 6)) regions = regions.filter((x) => x !== r);
      drag = null;
      render();
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (selected === null || !root.isConnected || (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'))) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        regions = regions.filter((r) => r.id !== selected);
        selected = null;
        render();
      }
    };
    document.addEventListener('keydown', onKey);
    ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', onKey));

    // ----- controls --------------------------------------------------------
    function syncSelected() {
      const r = regions.find((x) => x.id === selected);
      if (r) {
        modeChips.value = r.mode;
        shapeChips.value = r.shape;
        mode = r.mode;
        shape = r.shape;
        colorField.hidden = mode !== 'color';
      }
    }
    const modeChips = chips(
      o.modes.map((m) => ({ value: m, label: MODE_LABEL[m] })),
      {
        value: mode,
        onChange: (v) => {
          mode = v as RegionMode;
          colorField.hidden = mode !== 'color';
          const r = regions.find((x) => x.id === selected);
          if (r) r.mode = mode;
          render();
        },
      },
    );
    const shapeChips = chips(
      [
        { value: 'rect', label: 'Rectangle' },
        { value: 'ellipse', label: 'Ellipse' },
      ],
      {
        value: 'rect',
        onChange: (v) => {
          shape = v as 'rect' | 'ellipse';
          const r = regions.find((x) => x.id === selected);
          if (r) r.shape = shape;
          render();
        },
      },
    );
    colorField.hidden = mode !== 'color';
    const strengthIn = h('input', { type: 'range', class: 'tk-range', min: 5, max: 100, value: strength });
    const strengthVal = h('span', { class: 'tk-val' }, `${strength}%`);
    strengthIn.addEventListener('input', () => {
      strength = Number(strengthIn.value);
      strengthVal.textContent = `${strength}%`;
      render();
    });
    const wholeBox = o.whole
      ? checkbox('Apply to the whole image', {
          onChange: (v) => {
            wholeImage = v;
            render();
          },
        })
      : null;
    const fmtSel = select(
      [
        { value: 'same', label: 'Same as input' },
        { value: 'png', label: 'PNG' },
        { value: 'jpeg', label: 'JPG' },
        { value: 'webp', label: 'WebP' },
      ],
      { value: 'same' },
    );
    async function save() {
      if (!full || !file) return;
      const c = toCanvas(full);
      const list = wholeImage ? [{ id: 0, x: 0, y: 0, w: full.width, h: full.height, mode, shape: 'rect' as const }] : regions;
      if (!list.length) toast('No areas selected yet: the image is saved unchanged.');
      applyRegions(c, list, 1, full.width, full.height, strength, colorPick.value);
      const f = fmtOfFile(file);
      const fmt: OutFmt = fmtSel.value === 'same' ? (f === 'jpeg' || f === 'webp' ? f : /\.(heic|heif|hif)$/i.test(file.name) ? 'jpeg' : 'png') : (fmtSel.value as OutFmt);
      const enc = await encodeCanvas(c, fmt, 0.92);
      const name = `${baseName(file.name)}${o.suffix}.${FMT[enc.fmt].ext}`;
      downloadBlob(enc.blob, name);
      toast(`Saved ${name} (${formatBytes(enc.blob.size)})`);
    }
    const dl = button('Download', { variant: 'primary', icon: 'download', onClick: () => busy(dl, save) });
    const side = h(
      'div',
      { class: 'tk-col' },
      panel(
        'Settings',
        h(
          'div',
          { class: 'tk-col', style: 'gap:12px' },
          wholeBox,
          o.modes.length > 1 ? fieldRow('Effect', modeChips) : null,
          fieldRow('Shape', shapeChips),
          colorField,
          h('div', { class: 'tk-field' }, h('label', { class: 'tk-label' }, h('span', null, 'Strength'), strengthVal), strengthIn),
          button('Remove all areas', {
            size: 'sm',
            variant: 'ghost',
            icon: 'trash',
            onClick: () => {
              regions = [];
              selected = null;
              render();
            },
          }),
          h('div', { class: 'tk-hint' }, o.intro ?? 'Drag on the image to cover an area. Drag a box to move it, use its corner to resize, × or Delete to remove it.'),
        ),
      ),
      panel('Export', h('div', { class: 'tk-col', style: 'gap:10px' }, fieldRow('Format', fmtSel), dl), h('div', { class: 'tk-hint' }, 'Exported images are rendered fresh from your pixels: hidden content cannot be recovered, and metadata is removed.')),
    );
    const main = panel({ title: 'Image', actions: [count] }, stage);
    const shell = singleImageShell(ctx, {
      workspace: [h('div', { class: 'tk-side ia-main-first' }, side, main) as Child],
      onLoad: (dec, f) => {
        file = f;
        full = decodedToCanvas(dec);
        regions = [];
        selected = null;
        render();
        requestAnimationFrame(layout);
      },
    });
    root.append(stack(shell.drop, shell.workspace));
  };
}
