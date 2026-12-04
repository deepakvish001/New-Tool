import { h, canEncode } from '../../lib/ui';
import { batchImageTool } from './_a-batch';
import { resizeOptions, resizeProcess, resizeBehaviour, pickFmt } from './_a-presets';
import { encodeCanvas, encodePNGQuantized } from './_a-img';
import type { OptionSpec } from '../../lib/options';

const resize = resizeOptions({ mode: 'long', long: 1920, noUp: true }).map((s) => ({
  ...s,
  showIf: (v: Record<string, any>) => v.doResize && (s.showIf ? s.showIf(v) : true),
})) as OptionSpec[];

export default batchImageTool({
  options: [
    { key: 'doResize', label: '1. Resize', type: 'checkbox', default: true },
    ...resize,
    {
      key: 'fmt',
      label: '2. Convert to',
      type: 'select',
      options: [
        { value: 'same', label: 'Keep format' },
        { value: 'jpeg', label: 'JPG' },
        { value: 'webp', label: 'WebP' },
        { value: 'avif', label: 'AVIF (if supported)' },
        { value: 'png', label: 'PNG' },
      ],
      default: 'webp',
    },
    { key: 'quality', label: '3. Compress: quality', type: 'range', min: 5, max: 100, default: 80, unit: '%', showIf: (v) => v.fmt !== 'png' },
    {
      key: 'colors',
      label: '3. Compress: PNG colors',
      type: 'select',
      options: [
        { value: '0', label: 'Lossless' },
        { value: '256', label: '256 colors' },
        { value: '128', label: '128 colors' },
        { value: '64', label: '64 colors' },
      ],
      default: '0',
      showIf: (v) => v.fmt === 'png' || v.fmt === 'same',
      hint: 'Applies to PNG output.',
    },
    { key: 'bg', label: 'Background for JPG', type: 'color', default: '#ffffff', showIf: (v) => v.fmt === 'jpeg' || v.fmt === 'same' },
  ],
  process: (src, o, info) => (o.doResize ? resizeProcess(src, o, info) : src),
  encode: async (out, o, _ex, info) => {
    let fmt = pickFmt(o.fmt, info.item.file);
    if (fmt === 'avif' && !(await canEncode('image/avif'))) fmt = 'webp';
    if (fmt === 'png' && Number(o.colors) > 0) return { blob: await encodePNGQuantized(out, Number(o.colors), true), fmt };
    const r = await encodeCanvas(out, fmt, Number(o.quality) / 100, o.bg);
    return { blob: r.blob, fmt: r.fmt, note: r.note };
  },
  onChange: resizeBehaviour,
  fixedFormat: true,
  defaultFormat: 'same',
  quality: false,
  showBg: false,
  previewMode: 'encoded',
  auto: true,
  rename: true,
  suffix: '',
  intro: h('div', { class: 'tk-hint' }, 'Pipeline: every image is resized, converted and compressed with the settings below, then packed into one ZIP. Metadata such as GPS is removed along the way.'),
  dropLabel: 'Drop many images here or click to choose',
  zipName: 'processed-images.zip',
  settingsTitle: 'Pipeline',
  describe: (r) => `Output ${r.width} × ${r.height} px`,
});
