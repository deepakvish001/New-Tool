import { batchImageTool } from './_a-batch';
import { colorKey, colorToAlpha, composeOver } from './_a-bg';

export default batchImageTool({
  options: [
    {
      key: 'method',
      label: 'Method',
      type: 'segmented',
      options: [
        { value: 'smart', label: 'Smart (logos, scans)' },
        { value: 'cut', label: 'Cut out (photos)' },
      ],
      default: 'smart',
      hint: 'Smart turns every white pixel transparent and keeps soft anti-aliased edges. Cut out only removes white connected to the image border, so white inside the subject stays.',
    },
    { key: 'th', label: 'Whiteness threshold', type: 'range', min: 0, max: 60, default: 8, unit: '%', hint: 'Raise it if off-white paper or JPEG noise remains.' },
    { key: 'soft', label: 'Edge softness', type: 'range', min: 0, max: 100, default: 20, unit: '%', showIf: (v) => v.method === 'cut' },
    { key: 'replace', label: 'Put a new color behind it', type: 'checkbox', default: false },
    { key: 'newBg', label: 'New background color', type: 'color', default: '#f1f5f9', showIf: (v) => v.replace },
  ],
  process: (src, o) => {
    let out =
      o.method === 'smart'
        ? colorToAlpha(src, [255, 255, 255], o.th / 100)
        : colorKey(src, [255, 255, 255], { tol: (o.th / 100) * 0.6 + 0.02, soft: (o.soft / 100) * 0.3, contiguous: true });
    if (o.replace) out = composeOver(out, o.newBg);
    return out;
  },
  formats: ['png', 'webp'],
  defaultFormat: 'png',
  allowSame: false,
  quality: 0.95,
  previewMax: 1200,
  suffix: '-transparent',
  zipName: 'transparent-images.zip',
  compare: false,
  previewHint: 'The checkerboard shows transparent areas.',
});
