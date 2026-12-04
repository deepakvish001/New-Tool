import { h, button, loadImage, toast } from '../../lib/ui';
import { batchImageTool } from './_a-batch';
import { chromaKey, detectBorderColor, composeOver, toHex } from './_a-bg';
import { hexToRgb } from './_a-img';

let bgImage: HTMLImageElement | null = null;
let picker: HTMLElement | null = null;

export default batchImageTool({
  options: [
    { key: 'auto', label: 'Detect the screen color automatically', type: 'checkbox', default: true },
    { key: 'key', label: 'Screen color', type: 'color', default: '#00b140', showIf: (v) => !v.auto, hint: 'Tip: click the green (or blue) area in the preview.' },
    { key: 'sim', label: 'Similarity', type: 'range', min: 0, max: 100, default: 30, unit: '%', hint: 'Raise it if parts of the screen remain.' },
    { key: 'smooth', label: 'Edge smoothness', type: 'range', min: 0, max: 100, default: 15, unit: '%' },
    { key: 'spill', label: 'Spill suppression', type: 'range', min: 0, max: 100, default: 60, unit: '%', hint: 'Removes the green tint reflected on hair and edges.' },
    {
      key: 'bgMode',
      label: 'New background',
      type: 'segmented',
      options: [
        { value: 'none', label: 'Transparent' },
        { value: 'color', label: 'Color' },
        { value: 'image', label: 'Image' },
      ],
      default: 'none',
    },
    { key: 'bgColor', label: 'Background color', type: 'color', default: '#1e293b', showIf: (v) => v.bgMode === 'color' },
  ],
  sideExtra: (api) => {
    const label = h('span', { class: 'tk-hint' }, 'No image chosen');
    const fi = h('input', { type: 'file', accept: 'image/*', style: 'display:none' });
    fi.addEventListener('change', async () => {
      const f = fi.files?.[0];
      fi.value = '';
      if (!f) return;
      try {
        bgImage = await loadImage(f);
        label.textContent = f.name;
        api.refresh();
      } catch (e: any) {
        toast(e.message, 'error');
      }
    });
    picker = h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Background image'), h('div', { class: 'tk-row' }, button('Choose image', { size: 'sm', icon: 'image', onClick: () => fi.click() }), label), fi);
    picker.hidden = true;
    return picker;
  },
  onChange: (key, v) => {
    if (key === 'bgMode' && picker) picker.hidden = v.bgMode !== 'image';
  },
  process: (src, o) => {
    const key = o.auto ? detectBorderColor(src) : hexToRgb(o.key);
    const out = chromaKey(src, key, { similarity: o.sim / 100, smooth: o.smooth / 100, spill: o.spill / 100 });
    if (o.bgMode === 'color') return composeOver(out, o.bgColor);
    if (o.bgMode === 'image' && bgImage) return composeOver(out, bgImage);
    return out;
  },
  onPreviewClick: (pt, api) => {
    const [r, g, b] = api.sampleColor(pt.x, pt.y);
    api.set('auto', false);
    api.set('key', toHex([r, g, b]), true);
  },
  formats: ['png', 'webp', 'jpeg'],
  defaultFormat: 'png',
  allowSame: false,
  quality: 0.92,
  previewMax: 1200,
  suffix: '-keyed',
  zipName: 'keyed-images.zip',
  previewHint: 'Click the screen color in the preview to pick it exactly.',
});
