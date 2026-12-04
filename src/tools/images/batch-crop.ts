import { batchImageTool } from './_a-batch';
import { RATIOS, cropToRatio, ratioValue, type Anchor } from './_a-presets';
import { resizeHQ } from './_a-img';

export default batchImageTool({
  options: [
    { key: 'ratio', label: 'Aspect ratio', type: 'select', options: RATIOS, default: '1:1' },
    { key: 'custom', label: 'Custom ratio (width:height)', type: 'text', default: '5:4', placeholder: 'e.g. 5:4', showIf: (v) => v.ratio === 'custom' },
    {
      key: 'anchor',
      label: 'Keep',
      type: 'select',
      options: [
        { value: 'center', label: 'Center' },
        { value: 'smart', label: 'Smart (most detailed area)' },
        { value: 'top', label: 'Top' },
        { value: 'bottom', label: 'Bottom' },
        { value: 'left', label: 'Left' },
        { value: 'right', label: 'Right' },
      ],
      default: 'center',
    },
    { key: 'width', label: 'Output width (px, optional)', type: 'number', min: 1, max: 20000, step: 1, placeholder: 'original', hint: 'Leave empty to keep the cropped size.' },
  ],
  process: (src, o, info) => {
    const r = ratioValue(o);
    if (!r) throw new Error('Enter a ratio like 4:5 or 16:9.');
    let c = cropToRatio(src, r, o.anchor as Anchor);
    const w = Number(o.width) * info.scale;
    if (Number.isFinite(w) && w > 0 && Math.round(w) !== c.width) c = resizeHQ(c, w, w / r);
    return c;
  },
  formats: ['jpeg', 'png', 'webp'],
  defaultFormat: 'same',
  previewMax: 1400,
  suffix: '-cropped',
  rename: true,
  dropLabel: 'Drop many images here or click to choose',
  zipName: 'cropped-images.zip',
  describe: (r) => `Output ${r.width} × ${r.height} px`,
  previewHint: 'Click files in the list to check how each one is cropped.',
});
