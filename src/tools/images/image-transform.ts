import { batchImageTool } from './_a-batch';
import { RATIOS, cropToRatio, ratioValue, rotateFlip, padCanvas, type Anchor } from './_a-presets';

export default batchImageTool({
  options: [
    {
      key: 'rot',
      label: 'Rotate',
      type: 'segmented',
      options: [
        { value: '0', label: '0°' },
        { value: '90', label: '90°' },
        { value: '180', label: '180°' },
        { value: '270', label: '270°' },
      ],
      default: '0',
    },
    { key: 'fh', label: 'Flip horizontally', type: 'checkbox', default: false },
    { key: 'fv', label: 'Flip vertically', type: 'checkbox', default: false },
    { key: 'ratio', label: 'Crop to ratio', type: 'select', options: [{ value: 'none', label: 'No crop' }, ...RATIOS], default: 'none' },
    { key: 'custom', label: 'Custom ratio', type: 'text', default: '5:4', showIf: (v) => v.ratio === 'custom' },
    {
      key: 'anchor',
      label: 'Crop position',
      type: 'select',
      options: [
        { value: 'center', label: 'Center' },
        { value: 'smart', label: 'Smart (most detail)' },
        { value: 'top', label: 'Top' },
        { value: 'bottom', label: 'Bottom' },
        { value: 'left', label: 'Left' },
        { value: 'right', label: 'Right' },
      ],
      default: 'center',
      showIf: (v) => v.ratio !== 'none',
    },
    { key: 'pad', label: 'Frame padding', type: 'range', min: 0, max: 300, default: 0, unit: ' px' },
    { key: 'padColor', label: 'Frame color', type: 'color', default: '#ffffff', showIf: (v) => v.pad > 0 && !v.padT },
    { key: 'padT', label: 'Transparent frame', type: 'checkbox', default: false, showIf: (v) => v.pad > 0 },
  ],
  process: (src, o, info) => {
    let c = rotateFlip(src, Number(o.rot), !!o.fh, !!o.fv);
    if (o.ratio !== 'none') {
      const r = ratioValue(o);
      if (!r) throw new Error('Enter a ratio like 4:5 or 16:9.');
      c = cropToRatio(c, r, o.anchor as Anchor);
    }
    return padCanvas(c, Math.round(Number(o.pad) * info.scale), o.padT ? null : o.padColor);
  },
  formats: ['jpeg', 'png', 'webp'],
  defaultFormat: 'same',
  previewMax: 1400,
  suffix: '-transformed',
  rename: true,
  zipName: 'transformed-images.zip',
  describe: (r) => `Output ${r.width} × ${r.height} px`,
});
