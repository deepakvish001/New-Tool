/** Tools where the user clicks or drags on the image: curves, levels, white balance, pickers, polygon crop, red eye. */
import { button, clamp, copyText, createCanvas, field, h, panel, row, segmented, setChildren, statGrid, toast, badge, previewBox } from '../../lib/ui';
import { fileTool } from '../../lib/factories';
import { IMAGE_ACCEPT } from './_a-decode';
import { chips, ensureStyles } from './_a-ui';
import { fileToCanvas, handle, imageEditor, type EditorApi } from './_pix-editor';
import {
  applyLuts,
  blurCanvas,
  ctxOf,
  fromPixels,
  hexRgb,
  histogram,
  levelsLut,
  limited,
  luma,
  makeLut,
  percentile,
  pixels,
  rgbHex,
  type Hist,
  type Lut,
  type Pt,
  type RGB,
} from './_pix-core';

type Ch = 'm' | 'r' | 'g' | 'b';
const CH_OPTS = [
  { value: 'm', label: 'RGB' },
  { value: 'r', label: 'Red' },
  { value: 'g', label: 'Green' },
  { value: 'b', label: 'Blue' },
];
const CH_COLOR: Record<Ch, string> = { m: '#8a8f98', r: '#e5484d', g: '#30a46c', b: '#3e63dd' };

function cssVar(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function drawHist(g: CanvasRenderingContext2D, hist: Hist | null, ch: Ch, w: number, hh: number) {
  g.clearRect(0, 0, w, hh);
  if (!hist) return;
  const a = ch === 'm' ? hist.l : hist[ch];
  // Ignore the clipped ends when scaling, otherwise one spike flattens everything.
  let max = 1;
  for (let i = 1; i < 255; i++) max = Math.max(max, a[i]);
  g.fillStyle = CH_COLOR[ch];
  g.globalAlpha = 0.45;
  // One path, so neighbouring bars do not overlap into darker stripes.
  g.beginPath();
  g.moveTo(0, hh);
  for (let i = 0; i < 256; i++) {
    const y = hh - Math.min(1, Math.sqrt(a[i] / max)) * hh;
    g.lineTo((i / 256) * w, y);
    g.lineTo(((i + 1) / 256) * w, y);
  }
  g.lineTo(w, hh);
  g.closePath();
  g.fill();
  g.globalAlpha = 1;
}

// --- curves ----------------------------------------------------------------
/** Monotone cubic interpolation (Fritsch-Carlson): smooth, and never overshoots between points. */
function curveLut(pts: Pt[]): Lut {
  const n = pts.length;
  const d: number[] = [];
  const m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return makeLut((x) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const w = pts[i + 1][0] - pts[i][0];
    const t = (x - pts[i][0]) / w;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * w * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * w * m[i + 1];
  });
}

const line = (): Pt[] => [
  [0, 0],
  [255, 255],
];
const CURVE_PRESETS: Record<string, { label: string; c: Partial<Record<Ch, Pt[]>> }> = {
  none: { label: 'Reset', c: {} },
  contrast: { label: 'Contrast', c: { m: [[0, 0], [64, 48], [192, 210], [255, 255]] } },
  strong: { label: 'Strong contrast', c: { m: [[0, 0], [64, 32], [128, 128], [192, 226], [255, 255]] } },
  bright: { label: 'Brighten', c: { m: [[0, 0], [110, 150], [255, 255]] } },
  dark: { label: 'Darken', c: { m: [[0, 0], [145, 105], [255, 255]] } },
  matte: { label: 'Matte fade', c: { m: [[0, 38], [70, 78], [190, 200], [255, 240]] } },
  warm: { label: 'Warm', c: { r: [[0, 0], [128, 144], [255, 255]], b: [[0, 0], [128, 112], [255, 245]] } },
  cross: {
    label: 'Cross process',
    c: { r: [[0, 0], [70, 45], [185, 215], [255, 255]], g: [[0, 0], [80, 70], [180, 200], [255, 255]], b: [[0, 40], [255, 215]] },
  },
  negative: { label: 'Negative', c: { m: [[0, 255], [255, 0]] } },
};

const curvesTool: import('../types').ToolMount = (root, ctx) => {
  ensureStyles();
  let ch: Ch = 'm';
  let hist: Hist | null = null;
  const curves: Record<Ch, Pt[]> = { m: line(), r: line(), g: line(), b: line() };
  const S = 280;
  const pad = createCanvas(S * 2, S * 2);
  pad.style.cssText = 'width:100%;max-width:320px;aspect-ratio:1;display:block;touch-action:none;cursor:crosshair;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface-2)';
  pad.tabIndex = 0;
  pad.setAttribute('role', 'application');
  pad.setAttribute('aria-label', 'Tone curve. Click to add a point, arrow keys move the selected point, Delete removes it.');
  let sel = -1;
  let editor: EditorApi | null = null;
  const draw = () => {
    const g = ctxOf(pad);
    const N = pad.width;
    drawHist(g, hist, ch, N, N);
    g.strokeStyle = cssVar('--border-strong', '#999');
    g.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      g.beginPath();
      g.moveTo((N * i) / 4, 0);
      g.lineTo((N * i) / 4, N);
      g.moveTo(0, (N * i) / 4);
      g.lineTo(N, (N * i) / 4);
      g.stroke();
    }
    const lut = curveLut(curves[ch]);
    g.beginPath();
    for (let i = 0; i < 256; i++) g.lineTo((i / 255) * N, N - (lut[i] / 255) * N);
    g.strokeStyle = ch === 'm' ? cssVar('--text', '#222') : CH_COLOR[ch];
    g.lineWidth = 4;
    g.stroke();
    curves[ch].forEach(([x, y], i) => handle(g, (x / 255) * N, N - (y / 255) * N, i === sel ? 7 : 5, 2, i === sel ? '#1f6feb' : '#ffffff'));
  };
  const changed = () => {
    draw();
    editor?.refresh();
  };
  const pos = (e: PointerEvent): Pt => {
    const r = pad.getBoundingClientRect();
    return [clamp(((e.clientX - r.left) / r.width) * 255, 0, 255), clamp((1 - (e.clientY - r.top) / r.height) * 255, 0, 255)];
  };
  const place = (i: number, x: number, y: number) => {
    const c = curves[ch];
    const lo = i > 0 ? c[i - 1][0] + 2 : 0;
    const hi = i < c.length - 1 ? c[i + 1][0] - 2 : 255;
    c[i] = [clamp(x, lo, hi), clamp(y, 0, 255)];
  };
  let drag = false;
  pad.addEventListener('pointerdown', (e) => {
    const [x, y] = pos(e);
    const c = curves[ch];
    sel = c.findIndex((p) => Math.hypot(p[0] - x, p[1] - y) < 14);
    if (sel < 0) {
      sel = c.findIndex((p) => p[0] > x);
      if (sel < 0) sel = c.length;
      const left = c[sel - 1];
      const right = c[sel];
      if ((left && x - left[0] < 3) || (right && right[0] - x < 3)) sel = left && x - left[0] < 3 ? sel - 1 : sel;
      else c.splice(sel, 0, [x, y]);
    }
    drag = true;
    pad.setPointerCapture(e.pointerId);
    pad.focus({ preventScroll: true });
    changed();
  });
  pad.addEventListener('pointermove', (e) => {
    if (!drag || sel < 0) return;
    place(sel, ...pos(e));
    changed();
  });
  const stop = () => (drag = false);
  pad.addEventListener('pointerup', stop);
  pad.addEventListener('pointercancel', stop);
  const remove = () => {
    if (sel > 0 && sel < curves[ch].length - 1) {
      curves[ch].splice(sel, 1);
      sel = -1;
      changed();
    } else toast('Select a point between the two ends first');
  };
  pad.addEventListener('dblclick', remove);
  pad.addEventListener('keydown', (e) => {
    if (sel < 0) return;
    const c = curves[ch][sel];
    const step = e.shiftKey ? 10 : 2;
    const mv: Record<string, Pt> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (mv[e.key]) {
      place(sel, c[0] + mv[e.key][0], c[1] + mv[e.key][1]);
      changed();
      e.preventDefault();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      remove();
      e.preventDefault();
    }
  });
  const chan = segmented(CH_OPTS, {
    value: 'm',
    onChange: (v) => {
      ch = v as Ch;
      sel = -1;
      draw();
    },
  });
  const presets = row(
    ...Object.values(CURVE_PRESETS).map((p) =>
      button(p.label, {
        size: 'sm',
        onClick: () => {
          for (const k of ['m', 'r', 'g', 'b'] as Ch[]) curves[k] = (p.c[k] ?? line()).map((q): Pt => [q[0], q[1]]);
          sel = -1;
          changed();
        },
      }),
    ),
  );
  return imageEditor({
    suffix: '-curves',
    setup: (api) => {
      editor = api;
      return {
        top: [
          panel(
            'Tone curve',
            h(
              'div',
              { class: 'tk-col' },
              chan,
              pad,
              h('div', { class: 'tk-hint' }, 'Click the curve to add a point and drag it. Double-click a point to remove it.'),
              row(button('Remove point', { size: 'sm', icon: 'trash', onClick: remove })),
              field('Presets', presets),
            ),
          ),
        ],
      };
    },
    onLoad: (api) => {
      hist = histogram(pixels(api.src));
      draw();
    },
    render: (src) => {
      const m = curveLut(curves.m);
      const ch3 = (['r', 'g', 'b'] as Ch[]).map((k) => {
        const c = curveLut(curves[k]);
        return makeLut((v) => c[m[v]]);
      });
      return applyLuts(src, ch3[0], ch3[1], ch3[2]);
    },
  })(root, ctx);
};

// --- levels ----------------------------------------------------------------
type Lv = { black: number; gamma: number; white: number; ob: number; ow: number };
const LV0: Lv = { black: 0, gamma: 1, white: 255, ob: 0, ow: 255 };

const levelsTool: import('../types').ToolMount = (root, ctx) => {
  const st: Record<Ch, Lv> = { m: { ...LV0 }, r: { ...LV0 }, g: { ...LV0 }, b: { ...LV0 } };
  let ch: Ch = 'm';
  let hist: Hist | null = null;
  const cv = createCanvas(512, 180);
  cv.style.cssText = 'width:100%;height:120px;display:block;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface-2)';
  const draw = () => {
    const g = ctxOf(cv);
    drawHist(g, hist, ch, cv.width, cv.height);
    const v = st[ch];
    const mid = v.black + (v.white - v.black) * Math.pow(0.5, v.gamma);
    for (const [x, col] of [
      [v.black, '#000000'],
      [mid, '#8a8f98'],
      [v.white, '#ffffff'],
    ] as [number, string][]) {
      const X = (x / 255) * cv.width;
      g.fillStyle = '#1f6feb';
      g.fillRect(X - 1.5, 0, 3, cv.height);
      g.fillStyle = col;
      g.strokeStyle = '#1f6feb';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(X, cv.height - 22);
      g.lineTo(X + 11, cv.height - 2);
      g.lineTo(X - 11, cv.height - 2);
      g.closePath();
      g.fill();
      g.stroke();
    }
  };
  let ed: EditorApi | null = null;
  const sync = () => {
    for (const k of ['black', 'gamma', 'white', 'ob', 'ow'] as (keyof Lv)[]) ed?.opts?.set(k, st[ch][k]);
    draw();
    ed?.refresh();
  };
  const auto = (perChannel: boolean) => {
    if (!hist) return;
    const n = hist.n;
    for (const k of ['m', 'r', 'g', 'b'] as Ch[]) st[k] = { ...LV0 };
    for (const k of (perChannel ? ['r', 'g', 'b'] : ['m']) as Ch[]) {
      const a = k === 'm' ? hist.l : hist[k];
      const lo = percentile(a, n, 0.003);
      const hi = percentile(a, n, 0.997);
      if (hi - lo > 10) st[k] = { ...LV0, black: lo, white: hi };
    }
    sync();
  };
  return imageEditor({
    suffix: '-levels',
    options: [
      { key: 'black', label: 'Black point', type: 'range', min: 0, max: 253, default: 0 },
      { key: 'gamma', label: 'Midtones (gamma)', type: 'range', min: 0.2, max: 4, step: 0.01, default: 1 },
      { key: 'white', label: 'White point', type: 'range', min: 2, max: 255, default: 255 },
      { key: 'ob', label: 'Output black', type: 'range', min: 0, max: 255, default: 0 },
      { key: 'ow', label: 'Output white', type: 'range', min: 0, max: 255, default: 255 },
    ],
    setup: (api) => {
      ed = api;
      return {
        top: [
          panel(
            'Histogram',
            h(
              'div',
              { class: 'tk-col' },
              segmented(CH_OPTS, {
                value: 'm',
                onChange: (v) => {
                  ch = v as Ch;
                  sync();
                },
              }),
              cv,
              row(
                button('Auto levels', { size: 'sm', icon: 'sparkles', onClick: () => auto(false) }),
                button('Auto per channel', { size: 'sm', onClick: () => auto(true) }),
                button('Reset', {
                  size: 'sm',
                  variant: 'ghost',
                  onClick: () => {
                    for (const k of ['m', 'r', 'g', 'b'] as Ch[]) st[k] = { ...LV0 };
                    sync();
                  },
                }),
              ),
            ),
          ),
        ],
      };
    },
    onLoad: (api) => {
      hist = histogram(pixels(api.src));
      draw();
    },
    onOption: (key, o, api) => {
      const v = st[ch];
      (v as any)[key] = Number(o[key]);
      if (v.white - v.black < 2) {
        if (key === 'black') v.white = Math.min(255, v.black + 2);
        else v.black = Math.max(0, v.white - 2);
        api.opts?.set('white', v.white);
        api.opts?.set('black', v.black);
      }
      draw();
    },
    render: (src) => {
      const lut = (v: Lv) => levelsLut(v.black, v.gamma, v.white, v.ob, v.ow);
      const m = lut(st.m);
      const [r, g, b] = [st.r, st.g, st.b].map((v) => {
        const c = lut(v);
        return makeLut((x) => m[c[x]]);
      });
      return applyLuts(src, r, g, b);
    },
  })(root, ctx);
};

// --- white balance ---------------------------------------------------------
const whiteBalance: import('../types').ToolMount = (root, ctx) => {
  let picked: RGB | null = null;
  let spot: Pt | null = null;
  let auto: { world: RGB; white: RGB } = { world: [128, 128, 128], white: [255, 255, 255] };
  const swatch = h('div', { class: 'tk-hint' }, 'Click something that should be white or gray in the photo.');
  return imageEditor({
    suffix: '-balanced',
    cursor: 'crosshair',
    options: [
      {
        key: 'method',
        label: 'Method',
        type: 'select',
        options: [
          { value: 'world', label: 'Automatic (average gray)' },
          { value: 'white', label: 'Automatic (brightest area is white)' },
          { value: 'pick', label: 'Picked neutral spot' },
          { value: 'none', label: 'Manual only' },
        ],
        default: 'world',
      },
      { key: 'strength', label: 'Correction strength', type: 'range', min: 0, max: 100, default: 90, unit: '%', showIf: (v) => v.method !== 'none' },
      { key: 'temp', label: 'Temperature (cool to warm)', type: 'range', min: -100, max: 100, default: 0 },
      { key: 'tint', label: 'Tint (green to magenta)', type: 'range', min: -100, max: 100, default: 0 },
    ],
    setup: () => ({ below: [swatch] }),
    onLoad: (api) => {
      picked = null;
      spot = null;
      const small = pixels(limited(api.src, 400));
      const p = small.data;
      const s = [0, 0, 0];
      let n = 0;
      for (let i = 0; i < p.length; i += 4) {
        const mx = Math.max(p[i], p[i + 1], p[i + 2]);
        const mn = Math.min(p[i], p[i + 1], p[i + 2]);
        // Clipped and nearly black pixels say nothing about the light colour.
        if (mx > 250 || mx < 12 || p[i + 3] < 128 || mx - mn > 150) continue;
        s[0] += p[i];
        s[1] += p[i + 1];
        s[2] += p[i + 2];
        n++;
      }
      const hist = histogram(small);
      auto = {
        world: n ? (s.map((v) => v / n) as RGB) : [128, 128, 128],
        white: [percentile(hist.r, hist.n, 0.985), percentile(hist.g, hist.n, 0.985), percentile(hist.b, hist.n, 0.985)],
      };
    },
    down: (p, api) => {
      const g = ctxOf(api.src);
      const r = Math.max(2, Math.round(api.src.width / 250));
      const x = clamp(Math.round(p[0] * api.src.width) - r, 0, Math.max(0, api.src.width - 2 * r));
      const y = clamp(Math.round(p[1] * api.src.height) - r, 0, Math.max(0, api.src.height - 2 * r));
      const d = g.getImageData(x, y, 2 * r, 2 * r).data;
      const s = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) s[c] += d[i + c];
      const avg = s.map((v) => v / (d.length / 4)) as RGB;
      if (Math.max(...avg) < 20) {
        toast('That spot is too dark to measure. Pick a light gray or white area.', 'error', 3000);
        return;
      }
      picked = avg;
      spot = p;
      api.opts?.set('method', 'pick');
      setChildren(swatch, h('span', { class: 'tk-swatch', style: { background: rgbHex(...avg), display: 'inline-block', width: '16px', height: '16px', verticalAlign: 'middle', marginRight: '6px' } }), `Neutral spot measured as ${rgbHex(...avg)}`);
      api.refresh();
    },
    overlay: (g, api) => {
      if (spot && api.opts?.values.method === 'pick') {
        g.beginPath();
        g.arc(spot[0] * api.view.width, spot[1] * api.view.height, 9 * api.k(), 0, Math.PI * 2);
        g.lineWidth = 2.5 * api.k();
        g.strokeStyle = '#1f6feb';
        g.stroke();
      }
    },
    render: (src, o) => {
      const ref: RGB | null = o.method === 'world' ? auto.world : o.method === 'white' ? auto.white : o.method === 'pick' ? picked : null;
      const gain: RGB = [1, 1, 1];
      if (ref) {
        const target = luma(...ref);
        for (let c = 0; c < 3; c++) gain[c] = 1 + (clamp(target / Math.max(4, ref[c]), 0.3, 3.5) - 1) * (o.strength / 100);
      }
      gain[0] *= 1 + o.temp / 350;
      gain[2] *= 1 - o.temp / 350;
      gain[1] *= 1 - o.tint / 400;
      // Keep overall brightness unchanged.
      const keep = 1 / (0.299 * gain[0] + 0.587 * gain[1] + 0.114 * gain[2]);
      const [r, g, b] = gain.map((k) => makeLut((v) => v * k * keep));
      return applyLuts(src, r, g, b);
    },
  })(root, ctx);
};

// --- replace colour --------------------------------------------------------
const colorReplace: import('../types').ToolMount = imageEditor({
  suffix: '-recolored',
  cursor: 'crosshair',
  previewTitle: 'Click the color you want to change',
  options: [
    { key: 'from', label: 'Color to replace', type: 'color', default: '#ffffff', hint: 'Click the image to pick it.' },
    { key: 'to', label: 'New color', type: 'color', default: '#1f6feb', showIf: (v) => !v.clear },
    { key: 'clear', label: 'Make it transparent instead', type: 'checkbox', default: false },
    { key: 'tol', label: 'Tolerance', type: 'range', min: 1, max: 100, default: 12, unit: '%' },
    { key: 'soft', label: 'Soft edge', type: 'range', min: 0, max: 60, default: 6, unit: '%' },
    { key: 'shade', label: 'Keep light and shadow', type: 'checkbox', default: true, showIf: (v) => !v.clear },
  ],
  onLoad: (api) => {
    // Start from the colour in the middle, so the effect is visible at once.
    const d = ctxOf(api.src).getImageData(api.src.width >> 1, api.src.height >> 1, 1, 1).data;
    api.opts?.set('from', rgbHex(d[0], d[1], d[2]));
  },
  down: (p, api) => {
    const d = ctxOf(api.src).getImageData(clamp(Math.floor(p[0] * api.src.width), 0, api.src.width - 1), clamp(Math.floor(p[1] * api.src.height), 0, api.src.height - 1), 1, 1).data;
    api.opts?.set('from', rgbHex(d[0], d[1], d[2]));
    api.refresh();
  },
  render: (src, o) => {
    const [fr, fg, fb] = hexRgb(o.from);
    const [tr, tg, tb] = hexRgb(o.to);
    const inner = (o.tol / 100) * 255;
    const soft = (o.soft / 100) * 255 + 0.001;
    // When shading is kept, light and dark versions of the same color belong together.
    const wy = o.shade && !o.clear ? 0.5 : 1;
    const d = pixels(src);
    const p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const dr = p[i] - fr;
      const dg = p[i + 1] - fg;
      const db = p[i + 2] - fb;
      // Brightness and color difference (YCbCr) are weighed separately.
      const dy = luma(dr, dg, db);
      const dist = Math.hypot(wy * dy, 0.564 * (db - dy), 0.713 * (dr - dy));
      if (dist >= inner + soft) continue;
      const k = dist <= inner ? 1 : 1 - (dist - inner) / soft;
      if (o.clear) {
        p[i + 3] *= 1 - k;
        continue;
      }
      const s = o.shade ? dy : 0;
      p[i] += (tr + s - p[i]) * k;
      p[i + 1] += (tg + s - p[i + 1]) * k;
      p[i + 2] += (tb + s - p[i + 2]) * k;
    }
    return fromPixels(d);
  },
});

// --- colour picker ---------------------------------------------------------
function rgbToHsl(r: number, g: number, b: number): RGB {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const mx = Math.max(R, G, B);
  const mn = Math.min(R, G, B);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  if (!d) return [0, 0, Math.round(l * 100)];
  const s = d / (1 - Math.abs(2 * l - 1));
  const hh = mx === R ? ((G - B) / d + 6) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [Math.round(hh * 60) % 360, Math.round(s * 100), Math.round(l * 100)];
}

const picker: import('../types').ToolMount = (root, ctx) => {
  ensureStyles();
  const lens = createCanvas(242, 242);
  lens.style.cssText = 'width:100%;max-width:242px;aspect-ratio:1;border-radius:var(--radius);border:1px solid var(--border);display:block';
  const now = h('div', { class: 'tk-col' });
  const list = h('div', { class: 'tk-col' });
  const picks: string[] = [];
  const sample = (p: Pt, api: EditorApi, size: number) => {
    const { full } = api;
    const x = clamp(Math.floor(p[0] * full.width), 0, full.width - 1);
    const y = clamp(Math.floor(p[1] * full.height), 0, full.height - 1);
    const r = (size - 1) / 2;
    const x0 = Math.max(0, x - r);
    const y0 = Math.max(0, y - r);
    const d = ctxOf(full).getImageData(x0, y0, Math.min(full.width, x + r + 1) - x0, Math.min(full.height, y + r + 1) - y0).data;
    const s = [0, 0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 4; c++) s[c] += d[i + c];
    const n = d.length / 4;
    return { x, y, rgb: [Math.round(s[0] / n), Math.round(s[1] / n), Math.round(s[2] / n)] as RGB, a: s[3] / n / 255 };
  };
  const showLens = (x: number, y: number, api: EditorApi) => {
    const g = ctxOf(lens);
    const cells = 11;
    const u = lens.width / cells;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, lens.width, lens.height);
    const half = (cells - 1) / 2;
    g.drawImage(api.full, x - half, y - half, cells, cells, 0, 0, lens.width, lens.height);
    g.strokeStyle = '#fff';
    g.lineWidth = 4;
    g.strokeRect(half * u, half * u, u, u);
    g.strokeStyle = '#000';
    g.lineWidth = 1.5;
    g.strokeRect(half * u, half * u, u, u);
  };
  const formats = (c: RGB): [string, string][] => {
    const [hh, s, l] = rgbToHsl(...c);
    return [
      ['HEX', rgbHex(...c)],
      ['RGB', `rgb(${c.join(', ')})`],
      ['HSL', `hsl(${hh}, ${s}%, ${l}%)`],
    ];
  };
  const copy = async (t: string) => {
    await copyText(t);
    toast(`Copied ${t}`);
  };
  const show = (s: ReturnType<typeof sample>) =>
    setChildren(
      now,
      h('div', { style: { background: rgbHex(...s.rgb), height: '56px', borderRadius: 'var(--radius)', border: '1px solid var(--border)' } }),
      ...formats(s.rgb).map(([l, v]) => h('div', { class: 'tk-row', style: 'justify-content:space-between' }, h('span', { class: 'tk-mono' }, v), button(`Copy ${l}`, { size: 'sm', onClick: () => copy(v) }))),
      h('div', { class: 'tk-hint' }, `Pixel ${s.x}, ${s.y}${s.a < 1 ? ` · ${Math.round(s.a * 100)}% opaque` : ''}`),
    );
  const drawList = () =>
    setChildren(
      list,
      picks.length
        ? [
            ...picks.map((c, i) =>
              h(
                'div',
                { class: 'tk-row' },
                h('span', { style: { background: c, width: '26px', height: '26px', borderRadius: '6px', border: '1px solid var(--border)' } }),
                h('span', { class: 'tk-mono', style: 'flex:1' }, c),
                button('Copy', { size: 'sm', onClick: () => copy(c) }),
                button('', {
                  size: 'sm',
                  variant: 'ghost',
                  icon: 'x',
                  title: 'Remove',
                  onClick: () => {
                    picks.splice(i, 1);
                    drawList();
                  },
                }),
              ),
            ),
            row(button('Copy all', { size: 'sm', icon: 'copy', onClick: () => copy(picks.join(', ')) })),
          ]
        : h('div', { class: 'tk-hint' }, 'Click the image to save colors here.'),
    );
  drawList();
  let locked: Pt | null = null;
  return imageEditor({
    noExport: true,
    cursor: 'crosshair',
    previewMax: 1600,
    previewTitle: 'Hover to inspect, click to pick',
    options: [
      {
        key: 'size',
        label: 'Sample size',
        type: 'select',
        options: [
          { value: '1', label: 'Single pixel' },
          { value: '3', label: '3 × 3 average' },
          { value: '5', label: '5 × 5 average' },
          { value: '11', label: '11 × 11 average' },
        ],
        default: '1',
      },
    ],
    setup: () => ({ top: [panel('Zoom lens', lens), panel('Color', now)], bottom: [panel('Picked colors', list)] }),
    onLoad: (api) => {
      locked = null;
      const s = sample([0.5, 0.5], api, Number(api.opts!.values.size));
      show(s);
      showLens(s.x, s.y, api);
    },
    render: (src) => src,
    overlay: (g, api) => {
      if (locked) handle(g, locked[0] * api.view.width, locked[1] * api.view.height, 6, api.k(), 'rgba(255,255,255,.25)');
    },
    hover: (p, api) => {
      const q = p ?? locked;
      if (!q) return;
      const s = sample(q, api, Number(api.opts!.values.size));
      show(s);
      showLens(s.x, s.y, api);
    },
    down: (p, api) => {
      locked = p;
      const s = sample(p, api, Number(api.opts!.values.size));
      show(s);
      showLens(s.x, s.y, api);
      const hex = rgbHex(...s.rgb);
      if (!picks.includes(hex)) picks.unshift(hex);
      picks.length = Math.min(picks.length, 24);
      drawList();
      api.repaint();
      void copy(hex).catch(() => {});
    },
  })(root, ctx);
};

// --- polygon crop ----------------------------------------------------------
const polygonCrop: import('../types').ToolMount = (root, ctx) => {
  let pts: Pt[] = [];
  let closed = false;
  let active = -1;
  let ed: EditorApi | null = null;
  const again = () => ed?.refresh();
  return imageEditor({
    suffix: '-shape',
    cursor: 'crosshair',
    previewTitle: 'Click to place corners, or press and drag to draw freehand',
    options: [
      { key: 'smooth', label: 'Smooth the outline', type: 'range', min: 0, max: 100, default: 0, unit: '%' },
      { key: 'feather', label: 'Soft edge', type: 'range', min: 0, max: 40, default: 0, unit: ' px' },
      { key: 'invert', label: 'Remove the inside instead', type: 'checkbox', default: false },
      { key: 'trim', label: 'Trim to the shape', type: 'checkbox', default: true, showIf: (v) => !v.invert },
      { key: 'fill', label: 'Fill the cut-away area', type: 'checkbox', default: false },
      { key: 'bg', label: 'Fill color', type: 'color', default: '#ffffff', showIf: (v) => v.fill },
    ],
    setup: (api) => {
      ed = api;
      return {
        top: [
          panel(
            'Shape',
            h(
              'div',
              { class: 'tk-col' },
              h('div', { class: 'tk-hint' }, 'Click the first corner again to close the shape. Drag any corner to adjust it.'),
              row(
                button('Close shape', {
                  size: 'sm',
                  icon: 'check',
                  onClick: () => {
                    if (pts.length < 3) return toast('Place at least three corners first', 'error');
                    closed = true;
                    again();
                  },
                }),
                button('Undo corner', {
                  size: 'sm',
                  onClick: () => {
                    if (closed) closed = false;
                    else pts.pop();
                    again();
                  },
                }),
                button('Start over', {
                  size: 'sm',
                  variant: 'ghost',
                  onClick: () => {
                    pts = [];
                    closed = false;
                    again();
                  },
                }),
              ),
            ),
          ),
        ],
      };
    },
    onLoad: () => {
      // A starting shape shows how it works.
      closed = true;
      pts = [
        [0.5, 0.08],
        [0.9, 0.35],
        [0.78, 0.9],
        [0.22, 0.9],
        [0.1, 0.35],
      ];
    },
    down: (p, api, e) => {
      const near = (q: Pt) => Math.hypot((q[0] - p[0]) * api.view.width, (q[1] - p[1]) * api.view.height) < (e.pointerType === 'touch' ? 20 : 12) * api.k();
      active = pts.findIndex(near);
      if (!closed && active === 0 && pts.length > 2) {
        closed = true;
        api.repaint();
        return true;
      }
      if (active < 0) {
        if (closed) {
          if (pts.length > 60) {
            toast('Press "Start over" to draw a new shape');
            return;
          }
          // Insert a corner on the closest edge.
          let best = Infinity;
          let at = 0;
          pts.forEach((a, i) => {
            const b = pts[(i + 1) % pts.length];
            const vx = b[0] - a[0];
            const vy = b[1] - a[1];
            const t = clamp(((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy || 1), 0, 1);
            const dd = Math.hypot(a[0] + vx * t - p[0], a[1] + vy * t - p[1]);
            if (dd < best) (best = dd), (at = i + 1);
          });
          pts.splice(at, 0, p);
          active = at;
        } else {
          pts.push(p);
          active = -2;
        }
      }
      api.repaint();
      return true;
    },
    move: (p, api) => {
      const q: Pt = [clamp(p[0], 0, 1), clamp(p[1], 0, 1)];
      if (active >= 0) pts[active] = q;
      else if (active === -2 && !closed) {
        const last = pts[pts.length - 1];
        if (Math.hypot(last[0] - q[0], last[1] - q[1]) > 0.012) pts.push(q);
      }
      api.repaint();
    },
    render: (src, o, { preview, scale }) => {
      if (preview) return src;
      if (pts.length < 3) throw new Error('Place at least three corners first.');
      const w = src.width;
      const hh = src.height;
      const mask = createCanvas(w, hh);
      const m = ctxOf(mask);
      tracePoly(m, pts, w, hh, o.smooth / 100, true);
      m.fill();
      const out = createCanvas(w, hh);
      const g = ctxOf(out);
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = o.invert ? 'destination-out' : 'destination-in';
      g.drawImage(o.feather > 0 ? blurCanvas(mask, o.feather * scale) : mask, 0, 0);
      if (o.fill) {
        g.globalCompositeOperation = 'destination-over';
        g.fillStyle = o.bg;
        g.fillRect(0, 0, w, hh);
      }
      if (o.invert || !o.trim) return out;
      const xs = pts.map((p) => p[0] * w);
      const ys = pts.map((p) => p[1] * hh);
      const x0 = Math.max(0, Math.floor(Math.min(...xs) - o.feather));
      const y0 = Math.max(0, Math.floor(Math.min(...ys) - o.feather));
      const x1 = Math.min(w, Math.ceil(Math.max(...xs) + o.feather));
      const y1 = Math.min(hh, Math.ceil(Math.max(...ys) + o.feather));
      if (x1 - x0 < 1 || y1 - y0 < 1) throw new Error('The shape is too small to crop.');
      const cut = createCanvas(x1 - x0, y1 - y0);
      ctxOf(cut).drawImage(out, -x0, -y0);
      return cut;
    },
    overlay: (g, api) => {
      if (!pts.length) return;
      const w = api.view.width;
      const hh = api.view.height;
      const k = api.k();
      const o = api.opts!.values;
      if (closed) {
        g.save();
        g.beginPath();
        if (!o.invert) g.rect(0, 0, w, hh);
        tracePoly(g, pts, w, hh, o.smooth / 100, true, false);
        g.fillStyle = 'rgba(0,0,0,.6)';
        g.fill('evenodd');
        g.restore();
      }
      tracePoly(g, pts, w, hh, o.smooth / 100, closed);
      g.lineWidth = 4 * k;
      g.strokeStyle = '#fff';
      g.stroke();
      g.lineWidth = 2 * k;
      g.strokeStyle = '#1f6feb';
      g.stroke();
      const small = pts.length > 60;
      pts.forEach((p, i) => (!small || i === 0) && handle(g, p[0] * w, p[1] * hh, i === 0 && !closed ? 8 : 5.5, k, i === 0 && !closed ? '#ffd33d' : '#fff'));
    },
  })(root, ctx);
};

/** Trace the polygon; `smooth` rounds each corner with a quadratic curve. */
function tracePoly(g: CanvasRenderingContext2D, pts: Pt[], w: number, h: number, smooth: number, closed: boolean, begin = true) {
  const P = pts.map((p): Pt => [p[0] * w, p[1] * h]);
  if (begin) g.beginPath();
  if (!closed || smooth <= 0 || P.length < 3) {
    P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    if (closed) g.closePath();
    return;
  }
  const n = P.length;
  const f = smooth / 2;
  const mix = (a: Pt, b: Pt): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  for (let i = 0; i < n; i++) {
    const c = P[i];
    const a = mix(c, P[(i + n - 1) % n]);
    const b = mix(c, P[(i + 1) % n]);
    if (i) g.lineTo(a[0], a[1]);
    else g.moveTo(a[0], a[1]);
    g.quadraticCurveTo(c[0], c[1], b[0], b[1]);
  }
  g.closePath();
}

// --- red eye ---------------------------------------------------------------
const redEye: import('../types').ToolMount = (root, ctx) => {
  let spots: { p: Pt; r: number }[] = [];
  let cursor: Pt | null = null;
  let ed: EditorApi | null = null;
  return imageEditor({
    suffix: '-fixed',
    cursor: 'crosshair',
    format: 'jpeg',
    previewMax: 1600,
    previewTitle: 'Click each red pupil',
    options: [
      { key: 'size', label: 'Brush size', type: 'range', min: 0.5, max: 15, step: 0.1, default: 3, unit: '%', hint: 'Cover the whole pupil.' },
      { key: 'sens', label: 'Red sensitivity', type: 'range', min: 0, max: 100, default: 60, unit: '%' },
      { key: 'dark', label: 'Darken pupil', type: 'range', min: 0, max: 90, default: 35, unit: '%' },
    ],
    setup: (api) => {
      ed = api;
      return {
        bottom: [
          row(
            button('Undo', {
              size: 'sm',
              onClick: () => {
                spots.pop();
                ed?.refresh();
              },
            }),
            button('Clear all', {
              size: 'sm',
              variant: 'ghost',
              onClick: () => {
                spots = [];
                ed?.refresh();
              },
            }),
          ),
        ],
      };
    },
    onLoad: () => {
      spots = [];
      cursor = null;
    },
    down: (p, api) => {
      spots.push({ p, r: api.opts!.values.size / 100 });
      api.refresh();
    },
    hover: (p, api) => {
      cursor = p;
      api.repaint();
    },
    overlay: (g, api) => {
      if (!cursor) return;
      const r = (api.opts!.values.size / 100) * api.view.width;
      g.beginPath();
      g.arc(cursor[0] * api.view.width, cursor[1] * api.view.height, r, 0, Math.PI * 2);
      g.lineWidth = 3 * api.k();
      g.strokeStyle = 'rgba(0,0,0,.6)';
      g.stroke();
      g.lineWidth = 1.5 * api.k();
      g.strokeStyle = '#fff';
      g.stroke();
    },
    render: (src, o) => {
      if (!spots.length) return src;
      const d = pixels(src);
      const p = d.data;
      const w = src.width;
      const hh = src.height;
      const limit = 2.3 - (o.sens / 100) * 1.25;
      for (const s of spots) {
        const cx = s.p[0] * w;
        const cy = s.p[1] * hh;
        const r = Math.max(1, s.r * w);
        for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(hh - 1, cy + r); y++)
          for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, cx + r); x++) {
            const dist = Math.hypot(x - cx, y - cy) / r;
            if (dist > 1) continue;
            const i = (y * w + x) * 4;
            const other = Math.max(1, (p[i + 1] + p[i + 2]) / 2);
            const ratio = p[i] / other;
            if (p[i] < 40 || ratio < limit) continue;
            // Fade in with redness and out at the brush edge, so skin near the eye stays natural.
            const k = Math.min(1, (ratio - limit) / 0.3 + 0.35) * Math.min(1, (1 - dist) * 5);
            const v = other * (1 - o.dark / 100);
            p[i] += (v - p[i]) * k;
            p[i + 1] += (Math.min(p[i + 1], v) - p[i + 1]) * k;
            p[i + 2] += (Math.min(p[i + 2], v) - p[i + 2]) * k;
          }
      }
      return fromPixels(d);
    },
  })(root, ctx);
};

// --- transparency checker --------------------------------------------------
function fakeChecker(p: Uint8ClampedArray, w: number, h: number): boolean {
  // Saved "checkerboard" screenshots: the border is made of two light neutral grays.
  const count = new Map<number, number>();
  let n = 0;
  const add = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    n++;
    const mx = Math.max(p[i], p[i + 1], p[i + 2]);
    const mn = Math.min(p[i], p[i + 1], p[i + 2]);
    if (mx - mn > 8 || mn < 150) return;
    const key = Math.round(p[i] / 5);
    count.set(key, (count.get(key) ?? 0) + 1);
  };
  const m = Math.max(1, Math.round(Math.min(w, h) * 0.03));
  for (let k = 0; k < m; k++) {
    for (let x = 0; x < w; x++) add(x, k), add(x, h - 1 - k);
    for (let y = 0; y < h; y++) add(k, y), add(w - 1 - k, y);
  }
  // JPG noise spreads one gray over neighbouring buckets, so count each peak with its neighbours.
  const near = (k: number) => (count.get(k - 1) ?? 0) + (count.get(k) ?? 0) + (count.get(k + 1) ?? 0);
  const keys = [...count.keys()].sort((a, b) => count.get(b)! - count.get(a)!);
  const second = keys.find((k) => Math.abs(k - keys[0]) >= 3);
  const top = second === undefined ? [] : [keys[0], second].map((k) => [k, near(k)] as [number, number]).sort((a, b) => b[1] - a[1]);
  // A real checkerboard keeps switching between the two grays; a plain two-tone picture does not.
  const mid = top.length === 2 ? ((top[0][0] + top[1][0]) / 2) * 5 : 0;
  let flips = 0;
  for (let x = 1; x < w; x++) if (p[x * 4] > mid !== p[(x - 1) * 4] > mid) flips++;
  for (let y = 1; y < h; y++) if (p[y * w * 4] > mid !== p[(y - 1) * w * 4] > mid) flips++;
  if (flips < 8) return false;
  return top.length === 2 && top[1][1] / n > 0.25 && (top[0][1] + top[1][1]) / n > 0.75;
}

const transparency = fileTool({
  accept: IMAGE_ACCEPT,
  multiple: true,
  auto: true,
  label: 'Drop images here to check them',
  hint: 'PNG, WebP, AVIF, GIF, SVG · Files stay on your device',
  run: async (files, _o, api) => {
    ensureStyles();
    const out = h('div', { class: 'tk-col' });
    for (let f = 0; f < files.length; f++) {
      api.progress(f / files.length, `Checking ${files[f].name}`);
      const c = await fileToCanvas(files[f]);
      const p = pixels(c).data;
      const total = c.width * c.height;
      let clear = 0;
      let semi = 0;
      let x0 = c.width;
      let y0 = c.height;
      let x1 = -1;
      let y1 = -1;
      for (let i = 3, j = 0; i < p.length; i += 4, j++) {
        if (p[i] === 0) clear++;
        else {
          if (p[i] < 255) semi++;
          const x = j % c.width;
          const y = (j / c.width) | 0;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          y1 = y;
        }
      }
      const corners = [0, c.width - 1, (c.height - 1) * c.width, total - 1].filter((j) => p[j * 4 + 3] === 0).length;
      const has = clear + semi > 0;
      const bgReady = corners === 4 && clear / total > 0.02;
      const fake = !has && fakeChecker(p, c.width, c.height);
      const verdict = fake
        ? 'Not transparent: the checkerboard is part of the picture.'
        : !has
          ? 'No transparency: every pixel is solid.'
          : bgReady
            ? 'Transparent background found.'
            : 'Has transparent pixels, but not all four corners are clear.';
      const pct = (n: number) => `${((n / total) * 100).toFixed(n && n / total < 0.001 ? 3 : 1)}%`;
      const box = previewBox(limited(c, 900));
      const map = () => {
        const s = limited(c, 900);
        const d = pixels(s);
        for (let i = 0; i < d.data.length; i += 4) {
          const a = d.data[i + 3];
          d.data.set(a === 0 ? [229, 72, 77, 255] : a === 255 ? [48, 164, 108, 255] : [255, 197, 61, 255], i);
        }
        return fromPixels(d);
      };
      const views = chips(
        [
          { value: 'grid', label: 'Checkerboard' },
          { value: '#ffffff', label: 'White' },
          { value: '#000000', label: 'Black' },
          { value: '#ff00c8', label: 'Pink' },
          { value: 'map', label: 'Alpha map' },
        ],
        {
          value: 'grid',
          onChange: (v) => {
            const s = v === 'map' ? map() : limited(c, 900);
            if (v.startsWith('#')) {
              const q = createCanvas(s.width, s.height);
              const g = ctxOf(q);
              g.fillStyle = v;
              g.fillRect(0, 0, q.width, q.height);
              g.drawImage(s, 0, 0);
              setChildren(box, q);
            } else setChildren(box, s);
          },
        },
      );
      out.append(
        panel(
          files[f].name,
          h(
            'div',
            { class: 'tk-col' },
            h('div', { class: 'tk-row' }, badge(has ? (bgReady ? 'Transparent' : 'Partly transparent') : 'Opaque', has ? (bgReady ? 'ok' : 'warn') : 'bad'), h('span', null, verdict)),
            statGrid([
              { label: 'Fully transparent', value: pct(clear) },
              { label: 'Semi-transparent', value: pct(semi) },
              { label: 'Clear corners', value: `${corners} of 4` },
              { label: 'Visible area', value: x1 < 0 ? 'Empty' : `${x1 - x0 + 1} × ${y1 - y0 + 1} px`, hint: `of ${c.width} × ${c.height}` },
            ]),
            views,
            box,
            h('div', { class: 'tk-hint' }, 'Alpha map: red is transparent, yellow is semi-transparent, green is solid.'),
          ),
        ),
      );
    }
    return { element: out };
  },
});

export default {
  'image-curves': curvesTool,
  'image-levels': levelsTool,
  'white-balance-fixer': whiteBalance,
  'color-replace-image': colorReplace,
  'image-color-picker': picker,
  'custom-shape-crop': polygonCrop,
  'image-red-eye-remover': redEye,
  'transparent-background-checker': transparency,
};
