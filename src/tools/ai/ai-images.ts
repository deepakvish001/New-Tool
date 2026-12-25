/** AI tools that edit a photo: background removal, upscaling and face blurring. */
import {
  h,
  stack,
  panel,
  row,
  field,
  select,
  segmented,
  range,
  checkbox,
  colorInput,
  button,
  notice,
  statGrid,
  setChildren,
  previewBox,
  downloadBlob,
  canvasToBlob,
  createCanvas,
  pickFiles,
  sideLayout,
  clamp,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { createAi, drawBlurred, fileToCanvas, imageInput, onWhite, scaled, toInput, type ModelSpec, type PixelData } from './_ai-runtime';

const VIEW = 'max-width:100%;max-height:70vh;height:auto';
const first = (o: any) => (Array.isArray(o) ? o[0] : o);

// ---------------------------------------------------------------------------
// Background remover
// ---------------------------------------------------------------------------
const backgroundRemover: ToolMount = (root, ctx) => {
  const MODELS: Record<string, ModelSpec> = {
    people: { task: 'background-removal', id: 'Xenova/modnet', name: 'MODNet', dtype: 'fp32', mb: 26, gpu: { dtype: 'fp32', mb: 26 } },
    any: { task: 'background-removal', id: 'onnx-community/ormbg-ONNX', name: 'Open RMBG', dtype: 'q8', mb: 45, gpu: { dtype: 'fp16', mb: 89, f16: true } },
  };
  let model = 'people';
  let src: HTMLCanvasElement | null = null;
  let name = 'photo';
  let mask: HTMLCanvasElement | null = null;
  let bg = 'none';
  let bgImage: HTMLCanvasElement | null = null;
  let hard = 0;
  let showOriginal = false;

  const ai = createAi(ctx, { models: () => [MODELS[model]], keeps: 'your photo' });
  const view = previewBox();
  const runBtn = button('Remove background', { variant: 'primary', size: 'lg', icon: 'wand-sparkles', onClick: () => go() });
  const color = colorInput({ value: '#ffffff', onInput: () => draw() });
  const colorField = field('Background colour', color);
  const pick = button('Choose background image', {
    icon: 'image',
    onClick: async () => {
      const [f] = await pickFiles('image/*');
      if (!f) return;
      try {
        bgImage = await fileToCanvas(f, 4000);
        setChildren(err);
        draw();
      } catch (e: any) {
        setChildren(err, notice(e.message, 'error'));
      }
    },
  });
  const err = h('div');
  const hardR = range({ min: 0, max: 100, value: 0, onInput: (v) => ((hard = v / 100), draw()) });
  const png = button('Download PNG', { icon: 'download', onClick: () => save('png') });
  const jpg = button('Download JPG', { icon: 'download', onClick: () => save('jpg') });

  function compose(): HTMLCanvasElement | null {
    if (!src || !mask) return null;
    const m = createCanvas(src.width, src.height);
    const mg = m.getContext('2d')!;
    let useMask = mask;
    if (hard > 0) {
      // Push semi-transparent edge pixels towards fully opaque or fully clear.
      useMask = createCanvas(mask.width, mask.height);
      const g = useMask.getContext('2d')!;
      const im = mask.getContext('2d')!.getImageData(0, 0, mask.width, mask.height);
      const k = 1 / Math.max(0.05, 1 - hard);
      for (let i = 3; i < im.data.length; i += 4) im.data[i] = ((im.data[i] / 255 - 0.5) * k + 0.5) * 255;
      g.putImageData(im, 0, 0);
    }
    mg.imageSmoothingQuality = 'high';
    mg.drawImage(useMask, 0, 0, m.width, m.height);
    mg.globalCompositeOperation = 'source-in';
    mg.drawImage(src, 0, 0);
    if (bg === 'none') return m;
    const out = createCanvas(src.width, src.height);
    const g = out.getContext('2d')!;
    if (bg === 'color') {
      g.fillStyle = color.value;
      g.fillRect(0, 0, out.width, out.height);
    } else {
      const from = bg === 'blur' ? src : bgImage;
      if (from) {
        const s = Math.max(out.width / from.width, out.height / from.height);
        const w = from.width * s;
        const hh = from.height * s;
        const r = bg === 'blur' ? Math.max(out.width, out.height) / 60 : 0;
        if (r) drawBlurred(g, from, r, (out.width - w) / 2 - r * 2, (out.height - hh) / 2 - r * 2, w + r * 4, hh + r * 4);
        else g.drawImage(from, (out.width - w) / 2, (out.height - hh) / 2, w, hh);
      }
    }
    g.drawImage(m, 0, 0);
    return out;
  }

  let raf = 0;
  function draw() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      colorField.hidden = bg !== 'color';
      pick.hidden = bg !== 'image';
      png.disabled = jpg.disabled = !mask;
      const c = (showOriginal ? null : compose()) ?? src;
      if (!c) return;
      c.style.cssText = VIEW;
      setChildren(view, c);
    });
  }
  async function save(kind: 'png' | 'jpg') {
    const c = compose();
    if (!c) return;
    const n = `${name}-${bg === 'none' ? 'no-background' : 'new-background'}.${kind}`;
    downloadBlob(kind === 'png' ? await canvasToBlob(c) : await canvasToBlob(onWhite(c), 'image/jpeg', 0.93), n);
  }
  function go() {
    if (!src) return;
    const photo = src;
    void ai.job(runBtn, async () => {
      const out: PixelData = first(await ai.run(MODELS[model], [toInput(onWhite(photo), 1536)]));
      const m = createCanvas(out.width, out.height);
      const g = m.getContext('2d')!;
      const im = g.createImageData(out.width, out.height);
      let sum = 0;
      for (let i = 0; i < out.width * out.height; i++) {
        const a = out.data[i * out.channels + out.channels - 1];
        im.data[i * 4 + 3] = a;
        sum += a;
      }
      g.putImageData(im, 0, 0);
      const share = sum / 255 / (out.width * out.height);
      setChildren(
        err,
        share < 0.01
          ? notice('No clear subject was found. Try the "Any subject" model or a photo with a more visible subject.', 'warn')
          : null,
      );
      mask = m;
      draw();
    });
  }

  const work = sideLayout(
    panel(
      'Options',
      field(
        'What is in the photo?',
        segmented(
          [
            { value: 'people', label: 'People' },
            { value: 'any', label: 'Any subject' },
          ],
          { value: model, onChange: (v) => ((model = v), ai.refresh()) },
        ),
      ),
      runBtn,
      field(
        'New background',
        select(
          [
            { value: 'none', label: 'Transparent' },
            { value: 'color', label: 'Solid colour' },
            { value: 'image', label: 'Another photo' },
            { value: 'blur', label: 'Blurred original' },
          ],
          { value: bg, onChange: (v) => ((bg = v), draw()) },
        ),
      ),
      colorField,
      pick,
      field('Sharpen the edge', hardR, 'Raise it if a faint halo is left. Lower it to keep soft hair.'),
      checkbox('Show the original', { onChange: (v) => ((showOriginal = v), draw()) }),
      row(png, jpg),
      err,
    ),
    view,
  );
  work.hidden = true;
  root.append(
    stack(
      imageInput(ctx, (c, n) => {
        if (ai.running) return;
        src = c;
        name = n;
        mask = null;
        work.hidden = false;
        draw();
      }),
      ai.el,
      work,
    ),
  );
};

// ---------------------------------------------------------------------------
// Upscaler: overlapping tiles so memory stays flat and seams are invisible
// ---------------------------------------------------------------------------
const upscaler: ToolMount = (root, ctx) => {
  const MODELS: Record<string, ModelSpec & { scale: number; secs: number }> = {
    // secs: rough seconds per tile on one processor core, measured in Chromium.
    x2: { task: 'image-to-image', id: 'Xenova/swin2SR-lightweight-x2-64', name: 'Swin2SR Lightweight 2×', dtype: 'fp32', mb: 9, scale: 2, secs: 4, gpu: { dtype: 'fp32', mb: 9 } },
    x4: { task: 'image-to-image', id: 'Xenova/swin2SR-realworld-sr-x4-64-bsrgan-psnr', name: 'Swin2SR Real-World 4×', dtype: 'q8', mb: 22, scale: 4, secs: 14, gpu: { dtype: 'fp32', mb: 53 } },
  };
  const TILE = 128;
  const PAD = 8;
  let model = 'x2';
  let maxEdge = 384;
  let src: HTMLCanvasElement | null = null;
  let full: HTMLCanvasElement | null = null;
  let result: HTMLCanvasElement | null = null;
  let name = 'photo';
  const ai = createAi(ctx, { models: () => [MODELS[model]], keeps: 'your photo' });
  const view = previewBox();
  const stats = statGrid();
  const msg = h('div');
  const runBtn = button('Upscale photo', { variant: 'primary', size: 'lg', icon: 'maximize', onClick: () => go() });
  const png = button('Download PNG', { icon: 'download', onClick: () => save('image/png', 'png') });
  const jpg = button('Download JPG', { icon: 'download', onClick: () => save('image/jpeg', 'jpg') });
  const split = range({ min: 0, max: 100, value: 50, onInput: () => draw() });
  const splitField = field('Compare: normal enlargement on the left, AI on the right', split);

  function plan() {
    if (!full) return;
    const s = Math.min(1, maxEdge / Math.max(full.width, full.height));
    src = s < 1 ? scaled(full, full.width * s, full.height * s) : full;
    result = null;
    const k = MODELS[model].scale;
    const tiles = starts(src.width).length * starts(src.height).length;
    const wait = tiles * MODELS[model].secs;
    stats.update([
      { label: 'Starting size', value: `${src.width} × ${src.height}` },
      { label: 'Result size', value: `${src.width * k} × ${src.height * k}` },
      { label: 'Tiles to process', value: tiles },
      { label: 'Rough time without a graphics card', value: wait < 90 ? `${wait} s` : `${Math.round(wait / 60)} min` },
    ]);
    setChildren(
      msg,
      s < 1 && src.width * k <= full.width
        ? notice(`This photo is already ${full.width} × ${full.height}. AI upscaling helps small pictures; this one would not get larger with the current limit.`, 'warn')
        : s < 1
          ? notice(`The photo is first reduced to ${src.width} × ${src.height} to keep the time reasonable. Raise the limit for a larger result.`, 'info')
          : null,
    );
    draw();
  }

  function starts(size: number): number[] {
    if (size <= TILE) return [0];
    const core = TILE - PAD * 2;
    const out: number[] = [];
    for (let p = 0; p < size; p += core) out.push(p);
    return out;
  }

  let raf = 0;
  function draw() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (!src) return;
      png.disabled = jpg.disabled = !result;
      splitField.hidden = !result;
      if (!result) {
        src.style.cssText = VIEW;
        setChildren(view, src);
        return;
      }
      const c = createCanvas(result.width, result.height);
      const g = c.getContext('2d')!;
      g.drawImage(result, 0, 0);
      const x = Math.round((c.width * Number(split.value)) / 100);
      if (x > 0) {
        g.save();
        g.beginPath();
        g.rect(0, 0, x, c.height);
        g.clip();
        g.clearRect(0, 0, x, c.height);
        g.imageSmoothingQuality = 'high';
        g.drawImage(src, 0, 0, c.width, c.height);
        g.restore();
        if (x < c.width) {
          g.fillStyle = '#fff';
          g.fillRect(x - Math.max(1, c.width / 600), 0, Math.max(2, c.width / 300), c.height);
        }
      }
      c.style.cssText = VIEW;
      setChildren(view, c);
    });
  }
  async function save(type: string, ext: string) {
    if (!result) return;
    downloadBlob(await canvasToBlob(type === 'image/jpeg' ? onWhite(result) : result, type, 0.94), `${name}-upscaled-${MODELS[model].scale}x.${ext}`);
  }

  function go() {
    if (!src) return;
    const photo = src;
    const spec = MODELS[model];
    const k = spec.scale;
    void ai.job(runBtn, async () => {
      const flat = onWhite(photo);
      const fg = flat.getContext('2d', { willReadFrequently: true })!;
      const out = createCanvas(photo.width * k, photo.height * k);
      const og = out.getContext('2d')!;
      const xs = starts(photo.width);
      const ys = starts(photo.height);
      const core = TILE - PAD * 2;
      const total = xs.length * ys.length;
      let n = 0;
      let t0 = 0;
      for (const y of ys)
        for (const x of xs) {
          // Every tile has the same size (shifted inwards at the edges) and is cropped to its core.
          const tw = Math.min(TILE, photo.width);
          const th = Math.min(TILE, photo.height);
          const sx = clamp(x - PAD, 0, photo.width - tw);
          const sy = clamp(y - PAD, 0, photo.height - th);
          const d = fg.getImageData(sx, sy, tw, th);
          const r: PixelData = first(await ai.run(spec, [{ kind: 'image', data: d.data, width: tw, height: th }]));
          if (!t0) t0 = performance.now();
          const tile = createCanvas(r.width, r.height);
          const tg = tile.getContext('2d')!;
          const im = tg.createImageData(r.width, r.height);
          for (let i = 0; i < r.width * r.height; i++) {
            const j = i * r.channels;
            im.data[i * 4] = r.data[j];
            im.data[i * 4 + 1] = r.data[j + (r.channels > 1 ? 1 : 0)];
            im.data[i * 4 + 2] = r.data[j + (r.channels > 2 ? 2 : 0)];
            im.data[i * 4 + 3] = 255;
          }
          tg.putImageData(im, 0, 0);
          const cw = photo.width <= TILE ? photo.width : Math.min(core, photo.width - x);
          const ch = photo.height <= TILE ? photo.height : Math.min(core, photo.height - y);
          og.drawImage(tile, (x - sx) * k, (y - sy) * k, cw * k, ch * k, x * k, y * k, cw * k, ch * k);
          n++;
          const left = n > 1 ? ((performance.now() - t0) / (n - 1)) * (total - n) : NaN;
          ai.progress(
            n / total,
            `Tile ${n} of ${total}` + (Number.isFinite(left) ? `, about ${left > 90000 ? Math.round(left / 60000) + ' min' : Math.ceil(left / 1000) + ' s'} left` : ''),
          );
        }
      // Bring back transparency with a normal enlargement of the alpha channel.
      og.globalCompositeOperation = 'destination-in';
      og.imageSmoothingQuality = 'high';
      og.drawImage(photo, 0, 0, out.width, out.height);
      result = out;
      split.value = '50';
      draw();
    });
  }

  const work = h(
    'div',
    { class: 'tk-col' },
    sideLayout(
      panel(
        'Options',
        field(
          'Enlarge',
          segmented(
            [
              { value: 'x2', label: '2×' },
              { value: 'x4', label: '4× and clean up' },
            ],
            { value: model, onChange: (v) => { if (ai.running) return; model = v; ai.refresh(); plan(); } },
          ),
          '4× also repairs blur and JPEG noise, but takes several times longer.',
        ),
        field(
          'Longest side before upscaling',
          select(
            [
              { value: '256', label: '256 px (quickest)' },
              { value: '384', label: '384 px' },
              { value: '640', label: '640 px (slow without a graphics card)' },
              { value: '1024', label: '1024 px (very slow without a graphics card)' },
              { value: '1600', label: '1600 px (very slow without a graphics card)' },
            ],
            { value: String(maxEdge), onChange: (v) => { if (ai.running) return; maxEdge = Number(v); plan(); } },
          ),
        ),
        runBtn,
        row(png, jpg),
      ),
      h('div', { class: 'tk-col' }, view, splitField),
    ),
    stats,
    msg,
  );
  work.hidden = true;
  root.append(
    stack(
      imageInput(ctx, (c, n) => {
        if (ai.running) return;
        full = c;
        name = n;
        work.hidden = false;
        plan();
      }, 'Best for small pictures: old photos, thumbnails, screenshots.'),
      ai.el,
      work,
    ),
  );
};

// ---------------------------------------------------------------------------
// Face blur: YuNet finds faces, manual boxes cover the rest
// ---------------------------------------------------------------------------
type Face = { x: number; y: number; w: number; h: number; on: boolean; auto: boolean };

const faceBlur: ToolMount = (root, ctx) => {
  const YUNET: ModelSpec = { task: 'faces', id: 'opencv/face_detection_yunet', name: 'YuNet', dtype: 'fp32', mb: 0.3 };
  let src: HTMLCanvasElement | null = null;
  let name = 'photo';
  let list: Face[] = [];
  let style = 'blur';
  let shape = 'ellipse';
  let strength = 60;
  let pad = 20;
  let searched = false;
  let drag: { x0: number; y0: number; x: number; y: number } | null = null;

  const ai = createAi(ctx, { models: () => [YUNET], keeps: 'your photo' });
  const canvas = createCanvas(10, 10);
  canvas.style.cssText = VIEW + ';cursor:crosshair;touch-action:none';
  const view = previewBox(canvas, true);
  const status = h('div', { 'aria-live': 'polite' });
  const color = colorInput({ value: '#111111', onInput: () => draw() });
  const colorField = field('Cover colour', color);
  const strengthField = field('Strength', range({ min: 20, max: 100, value: strength, onInput: (v) => ((strength = v), draw()) }), 'Keep it high: a light blur can sometimes be reversed.');
  const small = checkbox('Look for small faces too (slower)', { checked: true });
  const runBtn = button('Find faces', { variant: 'primary', size: 'lg', icon: 'search', onClick: () => go() });
  const png = button('Download PNG', { icon: 'download', onClick: () => save('image/png', 'png') });
  const jpg = button('Download JPG', { icon: 'download', onClick: () => save('image/jpeg', 'jpg') });

  const grown = (f: Face) => {
    const p = f.auto ? pad / 100 : 0;
    return { x: f.x - f.w * p, y: f.y - f.h * p, w: f.w * (1 + 2 * p), h: f.h * (1 + 2 * p) };
  };

  function paint(target: HTMLCanvasElement, handles: boolean) {
    if (!src) return;
    target.width = src.width;
    target.height = src.height;
    const g = target.getContext('2d')!;
    g.drawImage(src, 0, 0);
    for (const f of list.filter((x) => x.on)) {
      const b = grown(f);
      const x = Math.max(0, Math.floor(b.x));
      const y = Math.max(0, Math.floor(b.y));
      const w = Math.min(src.width, Math.ceil(b.x + b.w)) - x;
      const hh = Math.min(src.height, Math.ceil(b.y + b.h)) - y;
      if (w < 1 || hh < 1) continue;
      g.save();
      g.beginPath();
      if (shape === 'ellipse') g.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, Math.PI * 2);
      else g.rect(b.x, b.y, b.w, b.h);
      g.clip();
      if (style === 'solid') {
        g.fillStyle = color.value;
        g.fillRect(x, y, w, hh);
      } else {
        // Reduce the area to a few averaged cells first, so the detail is really gone.
        const cells = Math.max(3, Math.round(24 - strength * 0.2));
        const m = Math.max(w, hh);
        let cw = w;
        let ch = hh;
        const crop = createCanvas(w, hh);
        crop.getContext('2d')!.drawImage(src, x, y, w, hh, 0, 0, w, hh);
        let tiny: HTMLCanvasElement = crop;
        const tw = Math.max(1, Math.round((w / m) * cells));
        const th = Math.max(1, Math.round((hh / m) * cells));
        // Halve repeatedly for a true average.
        while (cw > tw * 2 || ch > th * 2) {
          cw = Math.max(tw, Math.ceil(cw / 2));
          ch = Math.max(th, Math.ceil(ch / 2));
          tiny = scaled(tiny, cw, ch);
        }
        tiny = scaled(tiny, tw, th);
        g.imageSmoothingEnabled = style === 'blur';
        g.imageSmoothingQuality = 'high';
        // The first pass is fully opaque. A blur filter alone fades out at the border of the area and
        // would let the original show through there.
        g.drawImage(tiny, x, y, w, hh);
        if (style === 'blur' && typeof g.filter === 'string') {
          g.filter = `blur(${Math.max(1, m / cells / 2.5)}px)`;
          g.drawImage(tiny, x, y, w, hh);
          g.filter = 'none';
        }
      }
      g.restore();
    }
    if (!handles) return;
    const lw = Math.max(1.5, Math.max(src.width, src.height) / 500);
    g.lineWidth = lw;
    for (const f of list) {
      const b = grown(f);
      g.setLineDash(f.on ? [] : [lw * 4, lw * 3]);
      g.strokeStyle = f.on ? '#22c55e' : '#f59e0b';
      g.strokeRect(b.x, b.y, b.w, b.h);
    }
    if (drag) {
      g.setLineDash([lw * 3, lw * 2]);
      g.strokeStyle = '#3b82f6';
      g.strokeRect(Math.min(drag.x0, drag.x), Math.min(drag.y0, drag.y), Math.abs(drag.x - drag.x0), Math.abs(drag.y - drag.y0));
    }
    g.setLineDash([]);
  }

  let raf = 0;
  function draw() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      colorField.hidden = style !== 'solid';
      strengthField.hidden = style === 'solid';
      paint(canvas, true);
      const on = list.filter((f) => f.on).length;
      png.disabled = jpg.disabled = !on;
      setChildren(
        status,
        !searched && !list.length
          ? notice('Press "Find faces", or drag on the photo to cover an area yourself.', 'info')
          : !list.length
            ? notice('No faces were found. Drag on the photo to cover them by hand.', 'warn')
            : notice(`${on} of ${list.length} areas will be hidden. Click a box to switch it off or on. Drag to add one. Check the whole photo before you share it.`, 'success'),
      );
    });
  }

  async function save(type: string, ext: string) {
    if (!src) return;
    const c = createCanvas(1, 1);
    paint(c, false);
    downloadBlob(await canvasToBlob(type === 'image/jpeg' ? onWhite(c) : c, type, 0.93), `${name}-faces-hidden.${ext}`);
  }

  function crop640(photo: HTMLCanvasElement, x: number, y: number, w: number, hh: number) {
    const s = Math.min(640 / w, 640 / hh, 1.5);
    const c = createCanvas(w * s, hh * s);
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(photo, x, y, w, hh, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height);
    return { img: { data: d.data, width: d.width, height: d.height, channels: 4 }, x, y, s };
  }

  function go() {
    if (!src) return;
    const photo = src;
    void ai.job(runBtn, async () => {
      ai.progress(null, 'Loading the face finder…');
      const flat = onWhite(photo);
      const crops = [crop640(flat, 0, 0, photo.width, photo.height)];
      const long = Math.max(photo.width, photo.height);
      if (small.input.checked && long > 900) {
        const n = long > 2600 ? 3 : 2;
        const w = Math.ceil((photo.width / n) * 1.25);
        const hh = Math.ceil((photo.height / n) * 1.25);
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++)
            crops.push(crop640(flat, Math.round(((photo.width - w) * i) / (n - 1)), Math.round(((photo.height - hh) * j) / (n - 1)), w, hh));
      }
      const found: (Face & { score: number })[] = [];
      for (const [i, c] of crops.entries()) {
        const [res] = await ai.faces([c.img], 0.65);
        for (const f of res) found.push({ x: c.x + f.x / c.s, y: c.y + f.y / c.s, w: f.w / c.s, h: f.h / c.s, score: f.score, on: true, auto: true });
        ai.progress((i + 1) / crops.length, `Searching area ${i + 1} of ${crops.length}…`);
      }
      found.sort((a, b) => b.score - a.score);
      const keep: Face[] = [];
      for (const f of found) {
        const dup = keep.some((k) => {
          const ix = Math.max(0, Math.min(k.x + k.w, f.x + f.w) - Math.max(k.x, f.x));
          const iy = Math.max(0, Math.min(k.y + k.h, f.y + f.h) - Math.max(k.y, f.y));
          return (ix * iy) / Math.min(k.w * k.h, f.w * f.h) > 0.45;
        });
        if (!dup) keep.push(f);
      }
      list = [...keep, ...list.filter((f) => !f.auto)];
      searched = true;
      draw();
    });
  }

  const at = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: clamp(((e.clientX - r.left) / r.width) * canvas.width, 0, canvas.width), y: clamp(((e.clientY - r.top) / r.height) * canvas.height, 0, canvas.height) };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (!src) return;
    const p = at(e);
    drag = { x0: p.x, y0: p.y, ...p };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    Object.assign(drag, at(e));
    draw();
  });
  const end = (e: PointerEvent) => {
    if (!drag || !src) return;
    const d = drag;
    drag = null;
    const min = Math.max(src.width, src.height) / 100;
    const w = Math.abs(d.x - d.x0);
    const hh = Math.abs(d.y - d.y0);
    if (e.type === 'pointerup') {
      if (w > min && hh > min) list.push({ x: Math.min(d.x, d.x0), y: Math.min(d.y, d.y0), w, h: hh, on: true, auto: false });
      else {
        const hit = list.find((f) => {
          const b = grown(f);
          return d.x >= b.x && d.x <= b.x + b.w && d.y >= b.y && d.y <= b.y + b.h;
        });
        if (hit) hit.on = !hit.on;
      }
    }
    draw();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  const work = h(
    'div',
    { class: 'tk-col' },
    sideLayout(
      panel(
        'Options',
        runBtn,
        small,
        field(
          'Hide with',
          segmented(
            [
              { value: 'blur', label: 'Blur' },
              { value: 'pixel', label: 'Pixels' },
              { value: 'solid', label: 'Colour' },
            ],
            { value: style, onChange: (v) => ((style = v), draw()) },
          ),
        ),
        strengthField,
        colorField,
        field(
          'Shape',
          segmented(
            [
              { value: 'ellipse', label: 'Oval' },
              { value: 'rect', label: 'Box' },
            ],
            { value: shape, onChange: (v) => ((shape = v), draw()) },
          ),
        ),
        field('Extra margin around faces', range({ min: 0, max: 60, value: pad, onInput: (v) => ((pad = v), draw()) })),
        button('Remove all areas', { variant: 'ghost', icon: 'trash', onClick: () => { list = []; searched = false; draw(); } }),
        row(png, jpg),
      ),
      h('div', { class: 'tk-col' }, view, status),
    ),
  );
  work.hidden = true;
  root.append(
    stack(
      imageInput(ctx, (c, n) => {
        if (ai.running) return;
        src = c;
        name = n;
        list = [];
        searched = false;
        work.hidden = false;
        draw();
      }),
      ai.el,
      work,
    ),
  );
};

export default {
  'ai-background-remover': backgroundRemover,
  'ai-image-upscaler': upscaler,
  'ai-face-blur': faceBlur,
} as Record<string, ToolMount>;
