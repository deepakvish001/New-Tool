import { batchImageTool } from './_a-batch';
import { createCanvas } from '../../lib/ui';
import { ctx2d, roundRectPath, hexToRgb } from './_a-img';

export default batchImageTool({
  options: [
    { key: 'border', label: 'Border width', type: 'range', min: 0, max: 300, default: 24, unit: ' px' },
    { key: 'color', label: 'Border color', type: 'color', default: '#ffffff' },
    { key: 'inner', label: 'Inner line', type: 'range', min: 0, max: 40, default: 0, unit: ' px', hint: 'A thin line between the photo and the border (mat style).' },
    { key: 'innerColor', label: 'Inner line color', type: 'color', default: '#111827', showIf: (v) => v.inner > 0 },
    { key: 'radius', label: 'Corner radius', type: 'range', min: 0, max: 400, default: 0, unit: ' px' },
    { key: 'shadow', label: 'Shadow size', type: 'range', min: 0, max: 200, default: 0, unit: ' px' },
    { key: 'shadowY', label: 'Shadow offset', type: 'range', min: 0, max: 100, default: 12, unit: ' px', showIf: (v) => v.shadow > 0 },
    { key: 'shadowColor', label: 'Shadow color', type: 'color', default: '#000000', showIf: (v) => v.shadow > 0 },
    { key: 'shadowOp', label: 'Shadow opacity', type: 'range', min: 0, max: 100, default: 35, unit: '%', showIf: (v) => v.shadow > 0 },
    { key: 'canvasT', label: 'Transparent outside area', type: 'checkbox', default: true, showIf: (v) => v.shadow > 0 || v.radius > 0 },
    { key: 'canvas', label: 'Outside color', type: 'color', default: '#f1f5f9', showIf: (v) => (v.shadow > 0 || v.radius > 0) && !v.canvasT },
  ],
  process: (src, o, info) => {
    const s = info.scale;
    const b = Math.round(o.border * s);
    const il = Math.round(o.inner * s);
    const r = o.radius * s;
    const sh = o.shadow * s;
    const off = sh ? o.shadowY * s : 0;
    const W = src.width + 2 * b;
    const H = src.height + 2 * b;
    const m = sh > 0 ? Math.ceil(sh * 1.2 + off) : 0;
    const c = createCanvas(W + 2 * m, H + 2 * m);
    const g = ctx2d(c);
    if (!o.canvasT && (sh > 0 || r > 0)) {
      g.fillStyle = o.canvas;
      g.fillRect(0, 0, c.width, c.height);
    }
    const frame = () => roundRectPath(g, m, m, W, H, r);
    if (sh > 0) {
      const [cr, cg, cb] = hexToRgb(o.shadowColor);
      g.save();
      g.shadowColor = `rgba(${cr},${cg},${cb},${o.shadowOp / 100})`;
      g.shadowBlur = sh;
      g.shadowOffsetY = off;
      frame();
      g.fillStyle = b > 0 ? o.color : '#000';
      g.fill();
      g.restore();
    }
    if (b > 0) {
      frame();
      g.fillStyle = o.color;
      g.fill();
    }
    const ir = Math.max(0, r - b);
    g.save();
    roundRectPath(g, m + b, m + b, src.width, src.height, ir);
    g.clip();
    g.drawImage(src, m + b, m + b);
    g.restore();
    if (il > 0) {
      g.save();
      roundRectPath(g, m + b + il / 2, m + b + il / 2, src.width - il, src.height - il, Math.max(0, ir - il / 2));
      g.lineWidth = il;
      g.strokeStyle = o.innerColor;
      g.stroke();
      g.restore();
    }
    return c;
  },
  formats: ['png', 'jpeg', 'webp'],
  defaultFormat: 'png',
  quality: 0.92,
  previewMax: 1400,
  suffix: '-framed',
  zipName: 'framed-images.zip',
  describe: (r) => `Output ${r.width} × ${r.height} px`,
  previewHint: 'Sizes are in pixels of the full-size image. Use PNG to keep transparent corners and shadows.',
});
