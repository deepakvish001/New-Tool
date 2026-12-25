/** AI tools that look at a photo: objects, captions, categories and depth. */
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
  input,
  button,
  notice,
  statGrid,
  setChildren,
  previewBox,
  copyButton,
  downloadButton,
  downloadBlob,
  canvasToBlob,
  createCanvas,
  dropzone,
  baseName,
  table,
  sideLayout,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { createAi, drawBlurred, fileToCanvas, imageInput, onWhite, scoreBar, scaled, toCsv, toInput, type ModelSpec, type PixelData } from './_ai-runtime';

// ---------------------------------------------------------------------------
// Object detector
// ---------------------------------------------------------------------------
type Box = { label: string; score: number; x: number; y: number; w: number; h: number };
const BOX_COLORS = ['#e11d48', '#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#ea580c', '#4f46e5'];

function iou(a: Box, b: Box) {
  const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const i = x * y;
  return i / (a.w * a.h + b.w * b.h - i || 1);
}

const objectDetector: ToolMount = (root, ctx) => {
  const MODELS: Record<string, ModelSpec> = {
    detr: { task: 'object-detection', id: 'Xenova/detr-resnet-50', name: 'DETR ResNet-50', dtype: 'q8', mb: 44, gpu: { dtype: 'fp16', mb: 84, f16: true } },
    yolos: { task: 'object-detection', id: 'Xenova/yolos-tiny', name: 'YOLOS Tiny', dtype: 'q8', mb: 10, gpu: { dtype: 'fp32', mb: 26 } },
  };
  let model = 'detr';
  let src: HTMLCanvasElement | null = null;
  let name = 'photo';
  let boxes: Box[] = [];
  let done = false;
  let threshold = 0.6;
  let labelsOn = true;

  const ai = createAi(ctx, { models: () => [MODELS[model]], keeps: 'your photo' });
  const canvas = createCanvas(10, 10);
  canvas.style.cssText = 'max-width:100%;max-height:70vh;height:auto';
  const view = previewBox(canvas);
  const results = h('div', { class: 'tk-col' });
  const thrLabel = h('span', { class: 'tk-val' }, '60%');
  const thr = range({
    min: 30,
    max: 95,
    value: 60,
    onInput: (v) => {
      threshold = v / 100;
      thrLabel.textContent = v + '%';
      draw();
    },
  });
  thr.setAttribute('aria-label', 'Minimum confidence');
  const runBtn = button('Find objects', { variant: 'primary', size: 'lg', icon: 'search', onClick: () => go() });

  const shown = () => boxes.filter((b) => b.score >= threshold);

  function draw() {
    if (!src) return;
    canvas.width = src.width;
    canvas.height = src.height;
    const g = canvas.getContext('2d')!;
    g.drawImage(src, 0, 0);
    const list = shown();
    const kinds = [...new Set(boxes.map((b) => b.label))];
    const u = Math.max(src.width, src.height) / 1000;
    const lw = Math.max(1.5, 3 * u);
    const fs = Math.max(11, 20 * u);
    g.textBaseline = 'middle';
    for (const b of list) {
      const color = BOX_COLORS[kinds.indexOf(b.label) % BOX_COLORS.length];
      g.strokeStyle = color;
      g.lineWidth = lw;
      g.strokeRect(b.x, b.y, b.w, b.h);
      if (!labelsOn) continue;
      g.font = `600 ${fs}px system-ui, sans-serif`;
      const t = `${b.label} ${Math.round(b.score * 100)}%`;
      const w = g.measureText(t).width + fs * 0.8;
      const hh = fs * 1.5;
      const ty = Math.max(0, b.y - hh);
      const tx = Math.min(Math.max(0, b.x), Math.max(0, src.width - w));
      g.fillStyle = color;
      g.fillRect(tx, ty, w, hh);
      g.fillStyle = '#fff';
      g.fillText(t, tx + fs * 0.4, ty + hh / 2);
    }
    if (!done) return setChildren(results);
    if (!list.length)
      return setChildren(results, notice('No objects found at this confidence. Lower the slider or try a clearer photo.', 'warn'));
    const counts = new Map<string, number>();
    list.forEach((b) => counts.set(b.label, (counts.get(b.label) ?? 0) + 1));
    const rows = [...list].sort((a, b) => b.score - a.score);
    const data = () => [
      ['label', 'confidence', 'x', 'y', 'width', 'height'],
      ...rows.map((b) => [b.label, b.score.toFixed(3), ...[b.x, b.y, b.w, b.h].map(Math.round)]),
    ];
    setChildren(
      results,
      statGrid([...counts].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }))),
      row(
        button('Download image', {
          variant: 'primary',
          size: 'sm',
          icon: 'download',
          onClick: async () => downloadBlob(await canvasToBlob(canvas), `${name}-objects.png`),
        }),
        downloadButton('CSV', () => toCsv(data()), () => `${name}-objects.csv`, 'text/csv'),
        downloadButton(
          'JSON',
          () => JSON.stringify(rows.map((b) => ({ label: b.label, confidence: +b.score.toFixed(3), box: [b.x, b.y, b.w, b.h].map(Math.round) })), null, 2),
          () => `${name}-objects.json`,
          'application/json',
        ),
      ),
      table(
        ['Object', 'Confidence', 'Position (x, y)', 'Size (px)'],
        rows.map((b) => [b.label, Math.round(b.score * 100) + '%', `${Math.round(b.x)}, ${Math.round(b.y)}`, `${Math.round(b.w)} × ${Math.round(b.h)}`]),
      ),
    );
  }

  function go() {
    if (!src) return;
    const photo = src;
    void ai.job(runBtn, async () => {
      const inp = toInput(onWhite(photo), 1333);
      const out: any[] = await ai.run(MODELS[model], [inp], { options: { threshold: 0.3 } });
      const s = photo.width / inp.width;
      const all: Box[] = out
        .map((o) => {
          const x = Math.max(0, o.box.xmin * s);
          const y = Math.max(0, o.box.ymin * s);
          return { label: o.label, score: o.score, x, y, w: Math.min(photo.width, o.box.xmax * s) - x, h: Math.min(photo.height, o.box.ymax * s) - y };
        })
        .filter((b) => b.w > 1 && b.h > 1)
        .sort((a, b) => b.score - a.score);
      boxes = [];
      for (const b of all) if (!boxes.some((k) => k.label === b.label && iou(k, b) > 0.7)) boxes.push(b);
      done = true;
      draw();
    });
  }

  const work = h(
    'div',
    { class: 'tk-col' },
    sideLayout(
      panel(
        'Options',
        field('Model', select([{ value: 'detr', label: 'Accurate (44 MB)' }, { value: 'yolos', label: 'Fast (10 MB)' }], { value: model, onChange: (v) => ((model = v), ai.refresh()) })),
        h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Minimum confidence ', thrLabel), thr),
        checkbox('Show labels on the photo', { checked: true, onChange: (v) => ((labelsOn = v), draw()) }),
        runBtn,
      ),
      view,
    ),
    results,
  );
  work.hidden = true;
  root.append(
    stack(
      imageInput(ctx, (c, n) => {
        if (ai.running) return;
        src = c;
        name = n;
        boxes = [];
        done = false;
        work.hidden = false;
        draw();
      }),
      ai.el,
      work,
    ),
  );
};

// ---------------------------------------------------------------------------
// Batch helper for captioner and classifier
// ---------------------------------------------------------------------------
type Item = { file: File; canvas: HTMLCanvasElement; name: string; out: HTMLElement };

function batch(cfg: {
  models: Record<string, ModelSpec>;
  modelLabels?: { value: string; label: string }[];
  runLabel: string;
  options?: HTMLElement[];
  process: (item: Item, run: (args: any[], options: any) => Promise<any>) => Promise<void>;
  actions: (items: Item[]) => HTMLElement[];
}): ToolMount {
  return (root, ctx) => {
    let model = Object.keys(cfg.models)[0];
    let items: Item[] = [];
    const ai = createAi(ctx, { models: () => [cfg.models[model]], keeps: 'your photos' });
    const list = h('div', { class: 'tk-col' });
    const err = h('div');
    const actions = row();
    const runBtn = button(cfg.runLabel, { variant: 'primary', size: 'lg', icon: 'sparkles', onClick: () => go() });
    const clear = button('Clear', {
      variant: 'ghost',
      icon: 'trash',
      onClick: () => {
        if (ai.running) return;
        items = [];
        render();
      },
    });
    const controls = panel(
      null,
      h(
        'div',
        { class: 'tk-options' },
        cfg.modelLabels ? field('Model', select(cfg.modelLabels, { value: model, onChange: (v) => ((model = v), ai.refresh()) })) : null,
        cfg.options,
      ),
      row(runBtn, clear),
    );
    controls.hidden = true;

    function render() {
      controls.hidden = !items.length;
      setChildren(actions);
      setChildren(
        list,
        items.map((it) => {
          const t = scaled(it.canvas, ...fit(it.canvas, 320));
          t.style.cssText = 'max-width:100%;height:auto;border-radius:var(--radius)';
          return panel(null, h('div', { class: 'tk-side' }, t, h('div', { class: 'tk-col' }, h('strong', { style: 'overflow-wrap:anywhere' }, it.file.name), it.out)));
        }),
      );
    }
    function go() {
      if (!items.length) return;
      void ai.job(runBtn, async () => {
        try {
          for (const [i, it] of items.entries()) {
            ai.progress(null, `Photo ${i + 1} of ${items.length}…`);
            await cfg.process(it, (args, options) => ai.run(cfg.models[model], args, { options }));
          }
        } finally {
          if (items.some((it) => it.out.childNodes.length)) setChildren(actions, cfg.actions(items));
        }
      });
    }
    root.append(
      stack(
        dropzone({
          accept: 'image/*',
          multiple: true,
          ctx,
          label: 'Drop photos here, or click to choose',
          hint: 'JPG, PNG or WebP, one or many. They stay on your device.',
          onFiles: async (files) => {
            if (ai.running) return;
            setChildren(err);
            const bad: string[] = [];
            for (const f of files.slice(0, 50)) {
              try {
                // Models look at a small copy, so a modest size keeps memory low.
                items.push({ file: f, canvas: await fileToCanvas(f, 1200), name: baseName(f.name), out: h('div', { class: 'tk-col' }) });
              } catch {
                bad.push(f.name);
              }
            }
            if (files.length > 50) bad.push(`${files.length - 50} more files (the limit is 50 at a time)`);
            if (bad.length) setChildren(err, notice('Skipped: ' + bad.join(', '), 'warn'));
            render();
          },
        }),
        err,
        ai.el,
        controls,
        actions,
        list,
      ),
    );
  };
}

const fit = (c: HTMLCanvasElement, max: number): [number, number] => {
  const s = Math.min(1, max / Math.max(c.width, c.height));
  return [c.width * s, c.height * s];
};

// ---------------------------------------------------------------------------
// Captioner (alt text)
// ---------------------------------------------------------------------------
const imageCaptioner: ToolMount = (root, ctx) => {
  const texts = new Map<Item, HTMLInputElement>();
  const style = select(
    [
      { value: 'plain', label: 'Plain sentence' },
      { value: 'alt', label: 'Alt text (short, no full stop)' },
    ],
    { value: 'alt' },
  );
  const format = (raw: string) => {
    let t = raw.trim().replace(/\s+/g, ' ').replace(/\s*\.$/, '');
    t = t.charAt(0).toUpperCase() + t.slice(1);
    return style.value === 'plain' ? t + '.' : t;
  };
  const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return batch({
    models: {
      vit: { task: 'image-to-text', id: 'Xenova/vit-gpt2-image-captioning', name: 'ViT-GPT2 captioning', dtype: 'q8', mb: 247 },
    },
    runLabel: 'Write captions',
    options: [field('Style', style)],
    process: async (it, run) => {
      const out = await run([toInput(onWhite(it.canvas), 512)], { max_new_tokens: 40 });
      const box = input({ value: format(out?.[0]?.generated_text ?? ''), attrs: { 'aria-label': 'Caption for ' + it.file.name } });
      texts.set(it, box);
      setChildren(
        it.out,
        box,
        h('div', { class: 'tk-hint' }, 'You can edit the text. Check names, numbers and details before you publish it.'),
        row(
          copyButton(() => box.value, 'Copy text'),
          copyButton(() => `<img src="${attr(it.file.name)}" alt="${attr(box.value)}" width="${it.canvas.dataset.fileWidth}" height="${it.canvas.dataset.fileHeight}">`, 'Copy HTML'),
        ),
      );
    },
    actions: (items) => [
      downloadButton(
        'Download all as CSV',
        () => toCsv([['file', 'caption'], ...items.filter((i) => texts.has(i)).map((i) => [i.file.name, texts.get(i)!.value])]),
        'captions.csv',
        'text/csv',
      ),
    ],
  })(root, ctx);
};

// ---------------------------------------------------------------------------
// Classifier
// ---------------------------------------------------------------------------
const imageClassifier: ToolMount = (root, ctx) => {
  const found = new Map<Item, { label: string; score: number }[]>();
  const count = select(['3', '5', '10'], { value: '5' });
  return batch({
    models: {
      resnet: { task: 'image-classification', id: 'Xenova/resnet-50', name: 'ResNet-50', dtype: 'q8', mb: 26 },
      vit: { task: 'image-classification', id: 'Xenova/vit-base-patch16-224', name: 'ViT Base', dtype: 'q8', mb: 89 },
    },
    modelLabels: [
      { value: 'resnet', label: 'ResNet-50 (26 MB)' },
      { value: 'vit', label: 'ViT Base (89 MB)' },
    ],
    runLabel: 'Classify',
    options: [field('Suggestions', count)],
    process: async (it, run) => {
      const out: { label: string; score: number }[] = await run([toInput(onWhite(it.canvas), 512)], { top_k: Number(count.value) });
      found.set(it, out);
      setChildren(
        it.out,
        out[0].score < 0.3 ? notice('Low confidence: the subject may not be one of the 1,000 categories the model knows.', 'warn') : null,
        out.map((o) => scoreBar(o.label.split(',')[0], o.score)),
      );
    },
    actions: (items) => [
      downloadButton(
        'Download all as CSV',
        () => toCsv([['file', 'rank', 'label', 'confidence'], ...items.flatMap((i) => (found.get(i) ?? []).map((o, n) => [i.file.name, n + 1, o.label, o.score.toFixed(4)]))]),
        'image-categories.csv',
        'text/csv',
      ),
    ],
  })(root, ctx);
};

// ---------------------------------------------------------------------------
// Depth map
// ---------------------------------------------------------------------------
const TURBO = [
  [48, 18, 59],
  [70, 107, 227],
  [40, 188, 235],
  [50, 242, 152],
  [164, 252, 60],
  [238, 207, 58],
  [251, 126, 33],
  [208, 47, 5],
  [122, 4, 3],
];
function heat(v: number): [number, number, number] {
  const p = (v / 255) * (TURBO.length - 1);
  const i = Math.min(TURBO.length - 2, Math.floor(p));
  const t = p - i;
  return [0, 1, 2].map((k) => TURBO[i][k] + (TURBO[i + 1][k] - TURBO[i][k]) * t) as [number, number, number];
}

const depthMap: ToolMount = (root, ctx) => {
  const MODEL: ModelSpec = {
    task: 'depth-estimation',
    id: 'onnx-community/depth-anything-v2-small',
    name: 'Depth Anything V2 Small',
    dtype: 'q8',
    mb: 28,
    gpu: { dtype: 'fp16', mb: 50, f16: true },
  };
  let src: HTMLCanvasElement | null = null;
  let name = 'photo';
  let depth: { data: Uint8ClampedArray; width: number; height: number } | null = null;
  let mode = 'gray';
  let focus = 200;
  let blur = 50;
  const ai = createAi(ctx, { models: () => [MODEL], keeps: 'your photo' });
  const view = previewBox();
  const runBtn = button('Create depth map', { variant: 'primary', size: 'lg', icon: 'layers', onClick: () => go() });
  const invert = checkbox('Invert (near is dark)', { onChange: () => draw() });
  const focusR = range({ min: 0, max: 255, value: focus, onInput: (v) => ((focus = v), draw()) });
  const blurR = range({ min: 5, max: 100, value: blur, onInput: (v) => ((blur = v), draw()) });
  const bokeh = h('div', { class: 'tk-col' }, field('Focus distance (far to near)', focusR), field('Blur amount', blurR));
  const dl = button('Download PNG', {
    icon: 'download',
    onClick: async () => {
      const c = view.querySelector('canvas');
      if (depth && c) downloadBlob(await canvasToBlob(c), `${name}-${mode === 'blur' ? 'background-blur' : 'depth'}.png`);
    },
  });
  dl.disabled = true;

  function depthCanvas(map: (v: number) => [number, number, number, number]): HTMLCanvasElement {
    const d = depth!;
    const c = createCanvas(d.width, d.height);
    const g = c.getContext('2d')!;
    const im = g.createImageData(d.width, d.height);
    for (let i = 0; i < d.width * d.height; i++) im.data.set(map(d.data[i]), i * 4);
    g.putImageData(im, 0, 0);
    return c;
  }

  let raf = 0;
  function draw() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (!src) return;
      bokeh.hidden = mode !== 'blur';
      invert.hidden = mode === 'blur';
      dl.disabled = !depth;
      let c: HTMLCanvasElement;
      if (!depth) c = src;
      else if (mode === 'blur') {
        // Blurred copy, with the in-focus depth range painted back through a soft mask.
        c = createCanvas(src.width, src.height);
        const g = c.getContext('2d')!;
        const r = (Math.max(src.width, src.height) * blur) / 4000;
        drawBlurred(g, src, r, -r * 2, -r * 2, src.width + r * 4, src.height + r * 4);
        const mask = scaled(
          depthCanvas((v) => {
            const away = Math.abs(v - focus);
            return [0, 0, 0, 255 * Math.max(0, Math.min(1, 1 - (away - 45) / 35))];
          }),
          src.width,
          src.height,
        );
        const mg = mask.getContext('2d')!;
        mg.globalCompositeOperation = 'source-in';
        mg.drawImage(src, 0, 0);
        g.drawImage(mask, 0, 0);
      } else {
        const inv = invert.input.checked;
        c = scaled(
          depthCanvas((v0) => {
            const v = inv ? 255 - v0 : v0;
            const [r, g, b] = mode === 'heat' ? heat(v) : [v, v, v];
            return [r, g, b, 255];
          }),
          src.width,
          src.height,
        );
      }
      c.style.cssText = 'max-width:100%;max-height:70vh;height:auto';
      setChildren(view, c);
    });
  }

  function go() {
    if (!src) return;
    const photo = src;
    void ai.job(runBtn, async () => {
      const out = await ai.run(MODEL, [toInput(onWhite(photo), 1024)]);
      const r = Array.isArray(out) ? out[0] : out;
      const d: PixelData = r.depth;
      const n = d.width * d.height;
      const step = d.data.length / n;
      const data = new Uint8ClampedArray(n);
      for (let i = 0; i < n; i++) data[i] = d.data[Math.floor(i * step)];
      depth = { data, width: d.width, height: d.height };
      draw();
    });
  }

  const work = sideLayout(
    panel(
      'Options',
      field(
        'Result',
        segmented(
          [
            { value: 'gray', label: 'Greyscale' },
            { value: 'heat', label: 'Heat map' },
            { value: 'blur', label: 'Blur background' },
          ],
          { value: mode, onChange: (v) => ((mode = v), draw()) },
        ),
      ),
      invert,
      bokeh,
      runBtn,
      dl,
    ),
    view,
  );
  work.hidden = true;
  root.append(
    stack(
      imageInput(ctx, (c, n) => {
        if (ai.running) return;
        // 4000 px keeps the effect responsive.
        src = Math.max(c.width, c.height) > 4000 ? scaled(c, ...fit(c, 4000)) : c;
        name = n;
        depth = null;
        work.hidden = false;
        draw();
      }),
      ai.el,
      work,
    ),
  );
};

export default {
  'ai-object-detector': objectDetector,
  'ai-image-captioner': imageCaptioner,
  'ai-image-classifier': imageClassifier,
  'ai-depth-map': depthMap,
} as Record<string, ToolMount>;
