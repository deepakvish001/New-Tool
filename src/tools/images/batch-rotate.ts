import { batchImageTool } from './_a-batch';
import { rotateCanvas, flipCanvas } from './_a-img';

export default batchImageTool({
  options: [
    {
      key: 'rot',
      label: 'Rotate',
      type: 'segmented',
      options: [
        { value: '0', label: 'None' },
        { value: '-90', label: '↺ 90°' },
        { value: '90', label: '↻ 90°' },
        { value: '180', label: '180°' },
        { value: 'custom', label: 'Custom' },
      ],
      default: '90',
    },
    { key: 'angle', label: 'Custom angle', type: 'range', min: -180, max: 180, step: 0.5, default: 15, unit: '°', showIf: (v) => v.rot === 'custom' },
    { key: 'bg', label: 'Corner color', type: 'color', default: '#ffffff', showIf: (v) => v.rot === 'custom' && !v.transparent },
    { key: 'transparent', label: 'Transparent corners', type: 'checkbox', default: false, showIf: (v) => v.rot === 'custom' },
    { key: 'fh', label: 'Flip horizontally (mirror)', type: 'checkbox', default: false },
    { key: 'fv', label: 'Flip vertically', type: 'checkbox', default: false },
  ],
  process: (src, o) => {
    let c = src;
    if (o.fh || o.fv) c = flipCanvas(c, !!o.fh, !!o.fv);
    const a = o.rot === 'custom' ? Number(o.angle) || 0 : Number(o.rot);
    if (a) c = rotateCanvas(c, a, 'expand', o.transparent ? null : o.bg);
    return c;
  },
  formats: ['png', 'jpeg', 'webp'],
  defaultFormat: 'same',
  previewMax: 1200,
  suffix: '-rotated',
  rename: true,
  dropLabel: 'Drop many images here or click to choose',
  zipName: 'rotated-images.zip',
  describe: (r) => `Output ${r.width} × ${r.height} px`,
});
