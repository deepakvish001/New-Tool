import { h } from '../../lib/ui';
import { batchImageTool } from './_a-batch';
import { encodeCanvas, resizeHQ, type OutFmt } from './_a-img';
import { cropToRatio } from './_a-presets';
import { chips } from './_a-ui';

const KB = 1024;
/** Shortcut buttons under the options; they follow the target, also one typed by hand or set by the page. */
let targets: ReturnType<typeof chips> | null = null;

export default batchImageTool({
  options: [
    { key: 'kb', label: 'Target size (KB)', type: 'number', min: 2, max: 20000, step: 1, default: 50, hint: 'The result will be at or just under this size (1 KB = 1024 bytes).' },
    { key: 'minkb', label: 'Minimum size (KB, optional)', type: 'number', min: 0, max: 20000, step: 1, placeholder: 'none', hint: 'Some forms also require a minimum, e.g. 10–50 KB.' },
    {
      key: 'dims',
      label: 'Dimensions',
      type: 'select',
      options: [
        { value: 'auto', label: 'Automatic (shrink only if needed)' },
        { value: 'exact', label: 'Exact width × height (crop to fit)' },
        { value: 'max', label: 'Limit the longest side' },
      ],
      default: 'auto',
    },
    { key: 'w', label: 'Width (px)', type: 'number', min: 10, max: 10000, step: 1, default: 200, width: 'sm', showIf: (v) => v.dims === 'exact' },
    { key: 'h', label: 'Height (px)', type: 'number', min: 10, max: 10000, step: 1, default: 230, width: 'sm', showIf: (v) => v.dims === 'exact' },
    { key: 'max', label: 'Longest side (px)', type: 'number', min: 10, max: 10000, step: 1, default: 1200, showIf: (v) => v.dims === 'max' },
    {
      key: 'fmt',
      label: 'Format',
      type: 'segmented',
      options: [
        { value: 'jpeg', label: 'JPG' },
        { value: 'webp', label: 'WebP' },
      ],
      default: 'jpeg',
      hint: 'Most forms only accept JPG.',
    },
  ],
  onChange: (key, v) => {
    if (key === 'kb' && targets) targets.value = String(v.kb);
  },
  sideExtra: (api) =>
    h(
      'div',
      { class: 'tk-field' },
      h('span', { class: 'tk-label' }, 'Common targets'),
      (targets = chips(
        [10, 20, 30, 50, 100, 200, 500, 1000].map((k) => ({ value: String(k), label: k >= 1000 ? `${k / 1000} MB` : `${k} KB` })),
        { value: String(api.values.kb), onChange: (v) => api.set('kb', Number(v), true) },
      )),
    ),
  process: (src, o, info) => {
    if (o.dims === 'exact') {
      const w = Number(o.w);
      const hh = Number(o.h);
      if (!(w > 0 && hh > 0)) throw new Error('Enter the width and height required by the form.');
      return resizeHQ(cropToRatio(src, w / hh, 'center'), w * info.scale, hh * info.scale);
    }
    if (o.dims === 'max') {
      const m = Number(o.max) * info.scale;
      if (m > 0 && Math.max(src.width, src.height) > m) {
        const s = m / Math.max(src.width, src.height);
        return resizeHQ(src, src.width * s, src.height * s);
      }
    }
    return src;
  },
  encode: async (out, o, _ex, info) => {
    if (!(Number(o.kb) > 0)) throw new Error('Enter a target size in KB.');
    // A JPG that is already under the limit must not come out larger than it went in.
    const file = info.item.file;
    const small = o.dims === 'auto' && o.fmt === 'jpeg' && /jpe?g$/i.test(file.type) && !(Number(o.minkb) * KB > file.size);
    const target = small ? Math.min(Number(o.kb) * KB, file.size) : Number(o.kb) * KB;
    const fmt = o.fmt as OutFmt;
    const enc = async (c: HTMLCanvasElement, q: number) => (await encodeCanvas(c, fmt, q, '#ffffff')).blob;
    const canShrink = o.dims !== 'exact';
    let c = out;
    let best: { blob: Blob; q: number; c: HTMLCanvasElement } | null = null;
    for (let round = 0; round < 14 && !best; round++) {
      const top = await enc(c, 0.95);
      if (top.size <= target) {
        best = { blob: top, q: 0.95, c };
        break;
      }
      const low = await enc(c, 0.08);
      if (low.size > target) {
        if (!canShrink || Math.max(c.width, c.height) < 32) {
          return { blob: low, fmt, width: c.width, height: c.height, note: `Could not get under ${o.kb} KB at ${c.width} × ${c.height} px. Choose smaller dimensions.` };
        }
        const s = Math.max(0.5, Math.min(0.92, Math.sqrt(target / low.size) * 0.95));
        c = resizeHQ(c, c.width * s, c.height * s);
        continue;
      }
      let lo = 0.08;
      let hi = 0.95;
      best = { blob: low, q: lo, c };
      for (let i = 0; i < 8; i++) {
        const q = (lo + hi) / 2;
        const b = await enc(c, q);
        if (b.size <= target) {
          best = { blob: b, q, c };
          lo = q;
        } else hi = q;
      }
      // At low quality a slightly smaller image often looks better than heavy artifacts.
      if (best.q < 0.35 && canShrink && round < 10) {
        c = resizeHQ(c, c.width * 0.85, c.height * 0.85);
        best = null;
      }
    }
    if (!best) throw new Error('Could not reach the target size.');
    const min = Number(o.minkb) * KB;
    let note = `${Math.round(best.q * 100)}% quality · target ${o.kb} KB`;
    if (min > 0 && best.blob.size < min) note += ` · below your ${o.minkb} KB minimum: this image is too simple to reach it, try larger dimensions`;
    return { blob: best.blob, fmt, note, width: best.c.width, height: best.c.height };
  },
  fixedFormat: true,
  defaultFormat: 'jpeg',
  quality: false,
  showBg: false,
  previewMode: 'encoded',
  compare: false,
  auto: true,
  suffix: '-small',
  zipName: 'resized-to-kb.zip',
  settingsTitle: 'Target',
  previewHint: 'For exam and job forms check both the KB limit and the required pixel size (for example 200 × 230 px for photos).',
});
