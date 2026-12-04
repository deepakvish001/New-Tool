import { batchImageTool } from './_a-batch';
import { createCanvas } from '../../lib/ui';
import { ctx2d, roundRectPath } from './_a-img';

export default batchImageTool({
  options: [
    {
      key: 'unit',
      label: 'Radius in',
      type: 'segmented',
      options: [
        { value: 'pct', label: '% of shorter side' },
        { value: 'px', label: 'Pixels' },
      ],
      default: 'pct',
    },
    { key: 'pct', label: 'Radius', type: 'range', min: 0, max: 50, default: 10, unit: '%', showIf: (v) => v.unit === 'pct', hint: '50% turns a square into a circle.' },
    { key: 'px', label: 'Radius', type: 'range', min: 0, max: 1000, default: 48, unit: ' px', showIf: (v) => v.unit === 'px' },
    { key: 'tl', label: 'Top left', type: 'checkbox', default: true },
    { key: 'tr', label: 'Top right', type: 'checkbox', default: true },
    { key: 'br', label: 'Bottom right', type: 'checkbox', default: true },
    { key: 'bl', label: 'Bottom left', type: 'checkbox', default: true },
    { key: 'fill', label: 'Fill corners with a color (instead of transparent)', type: 'checkbox', default: false },
    { key: 'bg', label: 'Corner color', type: 'color', default: '#ffffff', showIf: (v) => v.fill },
  ],
  process: (src, o, info) => {
    const r = o.unit === 'pct' ? (Math.min(src.width, src.height) * o.pct) / 100 : o.px * info.scale;
    const c = createCanvas(src.width, src.height);
    const g = ctx2d(c);
    if (o.fill) {
      g.fillStyle = o.bg;
      g.fillRect(0, 0, c.width, c.height);
    }
    roundRectPath(g, 0, 0, c.width, c.height, [o.tl ? r : 0, o.tr ? r : 0, o.br ? r : 0, o.bl ? r : 0]);
    g.save();
    g.clip();
    g.drawImage(src, 0, 0);
    g.restore();
    return c;
  },
  formats: ['png', 'webp', 'jpeg'],
  defaultFormat: 'png',
  allowSame: false,
  quality: 0.95,
  previewMax: 1400,
  suffix: '-rounded',
  zipName: 'rounded-images.zip',
  previewHint: 'Save as PNG or WebP to keep the corners transparent.',
});
