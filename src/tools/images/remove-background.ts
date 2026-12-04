import { batchImageTool } from './_a-batch';
import { colorKey, detectBorderColor, composeOver, toHex } from './_a-bg';
import { hexToRgb } from './_a-img';

export default batchImageTool({
  options: [
    { key: 'auto', label: 'Detect the background color automatically', type: 'checkbox', default: true },
    { key: 'color', label: 'Background color to remove', type: 'color', default: '#ffffff', showIf: (v) => !v.auto, hint: 'Tip: click the background in the preview to pick it.' },
    { key: 'tol', label: 'Tolerance', type: 'range', min: 0, max: 100, default: 18, unit: '%', hint: 'Raise it if parts of the background remain.' },
    { key: 'soft', label: 'Edge softness', type: 'range', min: 0, max: 100, default: 15, unit: '%' },
    {
      key: 'mode',
      label: 'Remove',
      type: 'segmented',
      options: [
        { value: 'edge', label: 'Background only' },
        { value: 'all', label: 'Every matching pixel' },
      ],
      default: 'edge',
      hint: '"Background only" keeps matching colors inside your subject.',
    },
    { key: 'replace', label: 'Replace with a solid color', type: 'checkbox', default: false },
    { key: 'newBg', label: 'New background color', type: 'color', default: '#ffffff', showIf: (v) => v.replace },
  ],
  process: (src, o) => {
    const key = o.auto ? detectBorderColor(src) : hexToRgb(o.color);
    let out = colorKey(src, key, { tol: (o.tol / 100) * 0.5, soft: (o.soft / 100) * 0.3, contiguous: o.mode === 'edge' });
    if (o.replace) out = composeOver(out, o.newBg);
    return out;
  },
  onPreviewClick: (pt, api) => {
    const [r, g, b] = api.sampleColor(pt.x, pt.y);
    api.set('auto', false);
    api.set('color', toHex([r, g, b]), true);
  },
  describe: (_r, it) => `${it.dec.width} × ${it.dec.height} px`,
  formats: ['png', 'webp', 'jpeg'],
  defaultFormat: 'png',
  allowSame: false,
  quality: 0.95,
  previewMax: 1200,
  suffix: '-no-bg',
  zipName: 'transparent-images.zip',
  previewHint: 'Click on the background in the preview to pick its color. The checkerboard shows transparent areas.',
});
