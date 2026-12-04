import { h, button, loadImage, toast, createCanvas } from '../../lib/ui';
import { batchImageTool } from './_a-batch';
import { ctx2d } from './_a-img';

const FONTS = [
  { value: "'Inter Variable', system-ui, sans-serif", label: 'Sans (Inter)' },
  { value: 'Georgia, "Times New Roman", serif', label: 'Serif' },
  { value: '"Courier New", ui-monospace, monospace', label: 'Monospace' },
  { value: 'Impact, "Arial Black", sans-serif', label: 'Impact' },
  { value: '"Brush Script MT", "Segoe Script", cursive', label: 'Script' },
];
const POS = [
  { value: 'br', label: 'Bottom right' },
  { value: 'bl', label: 'Bottom left' },
  { value: 'bc', label: 'Bottom center' },
  { value: 'tr', label: 'Top right' },
  { value: 'tl', label: 'Top left' },
  { value: 'tc', label: 'Top center' },
  { value: 'cc', label: 'Center' },
  { value: 'tile', label: 'Tiled (repeat across the image)' },
];

function textMark(o: Record<string, any>, W: number): HTMLCanvasElement | null {
  const text = String(o.text || '').trim();
  if (!text) return null;
  const size = Math.max(6, (W * o.size) / 100);
  const font = `${o.bold ? 700 : 500} ${size}px ${o.font}`;
  const probe = ctx2d(createCanvas(1, 1));
  probe.font = font;
  const lines = text.split(/\\n|\n/);
  const tw = Math.max(...lines.map((l) => probe.measureText(l).width));
  const lh = size * 1.2;
  const pad = Math.ceil(size * 0.35);
  const c = createCanvas(tw + pad * 2, lh * lines.length + pad * 2);
  const g = ctx2d(c);
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach((l, i) => {
    const y = pad + lh * (i + 0.5);
    if (o.shadow) {
      g.shadowColor = 'rgba(0,0,0,.45)';
      g.shadowBlur = size * 0.15;
      g.shadowOffsetY = size * 0.04;
    }
    if (o.outline) {
      g.lineJoin = 'round';
      g.lineWidth = Math.max(1, size * 0.08);
      g.strokeStyle = o.outlineColor;
      g.strokeText(l, c.width / 2, y);
      g.shadowColor = 'transparent';
    }
    g.fillStyle = o.color;
    g.fillText(l, c.width / 2, y);
  });
  return c;
}

export default (() => {
  let logo: HTMLImageElement | null = null;
  let logoField: HTMLElement | null = null;
  return batchImageTool({
    options: [
      {
        key: 'type',
        label: 'Watermark',
        type: 'segmented',
        options: [
          { value: 'text', label: 'Text' },
          { value: 'logo', label: 'Logo image' },
        ],
        default: 'text',
      },
      { key: 'text', label: 'Text', type: 'text', default: '© Your Name', showIf: (v) => v.type === 'text' },
      { key: 'font', label: 'Font', type: 'select', options: FONTS, default: FONTS[0].value, showIf: (v) => v.type === 'text' },
      { key: 'bold', label: 'Bold', type: 'checkbox', default: true, showIf: (v) => v.type === 'text' },
      { key: 'color', label: 'Text color', type: 'color', default: '#ffffff', showIf: (v) => v.type === 'text' },
      { key: 'outline', label: 'Outline', type: 'checkbox', default: false, showIf: (v) => v.type === 'text' },
      { key: 'outlineColor', label: 'Outline color', type: 'color', default: '#000000', showIf: (v) => v.type === 'text' && v.outline },
      { key: 'shadow', label: 'Shadow', type: 'checkbox', default: true, showIf: (v) => v.type === 'text' },
      { key: 'size', label: 'Size', type: 'range', min: 1, max: 60, step: 0.5, default: 5, unit: '% of width' },
      { key: 'opacity', label: 'Opacity', type: 'range', min: 5, max: 100, default: 60, unit: '%' },
      { key: 'pos', label: 'Position', type: 'select', options: POS, default: 'br' },
      { key: 'margin', label: 'Margin from edge', type: 'range', min: 0, max: 20, step: 0.5, default: 3, unit: '%', showIf: (v) => v.pos !== 'tile' && v.pos !== 'cc' },
      { key: 'gap', label: 'Tile spacing', type: 'range', min: 0, max: 100, default: 30, unit: '%', showIf: (v) => v.pos === 'tile' },
      { key: 'angle', label: 'Rotation', type: 'range', min: -90, max: 90, default: 0, unit: '°' },
    ],
    sideExtra: (api) => {
      const name = h('span', { class: 'tk-hint' }, 'PNG with transparency works best');
      const fi = h('input', { type: 'file', accept: 'image/*', style: 'display:none' });
      fi.addEventListener('change', async () => {
        const f = fi.files?.[0];
        fi.value = '';
        if (!f) return;
        try {
          logo = await loadImage(f);
          name.textContent = f.name;
          api.refresh();
        } catch (e: any) {
          toast(e.message, 'error');
        }
      });
      logoField = h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Logo image'), h('div', { class: 'tk-row' }, button('Choose logo', { size: 'sm', icon: 'image', onClick: () => fi.click() }), name), fi);
      logoField.hidden = true;
      return logoField;
    },
    onChange: (key, v) => {
      if (key === 'type' && logoField) logoField.hidden = v.type !== 'logo';
    },
    process: (src, o) => {
      const W = src.width;
      const H = src.height;
      let mark: HTMLCanvasElement | null = null;
      if (o.type === 'logo') {
        if (logo) {
          const lw = Math.max(4, (W * o.size * 3) / 100);
          const lh = (lw * logo.naturalHeight) / logo.naturalWidth;
          mark = createCanvas(lw, lh);
          const mg = ctx2d(mark);
          mg.imageSmoothingQuality = 'high';
          mg.drawImage(logo, 0, 0, mark.width, mark.height);
        }
      } else mark = textMark(o, W);
      if (!mark) return src;
      const g = ctx2d(src);
      g.save();
      g.globalAlpha = o.opacity / 100;
      const rad = (o.angle * Math.PI) / 180;
      const draw = (cx: number, cy: number) => {
        g.save();
        g.translate(cx, cy);
        g.rotate(rad);
        g.drawImage(mark!, -mark!.width / 2, -mark!.height / 2);
        g.restore();
      };
      // Rotated bounding box of the mark.
      const bw = Math.abs(mark.width * Math.cos(rad)) + Math.abs(mark.height * Math.sin(rad));
      const bh = Math.abs(mark.width * Math.sin(rad)) + Math.abs(mark.height * Math.cos(rad));
      if (o.pos === 'tile') {
        const sx = bw * (1 + o.gap / 100);
        const sy = bh * (1 + o.gap / 100) * 1.4;
        let row = 0;
        for (let y = -sy; y < H + sy; y += sy, row++) for (let x = -sx + (row % 2 ? sx / 2 : 0); x < W + sx; x += sx) draw(x, y);
      } else {
        const m = (Math.min(W, H) * o.margin) / 100;
        const p = o.pos as string;
        const cx = p[1] === 'l' ? m + bw / 2 : p[1] === 'r' ? W - m - bw / 2 : W / 2;
        const cy = p[0] === 't' ? m + bh / 2 : p[0] === 'b' ? H - m - bh / 2 : H / 2;
        draw(cx, cy);
      }
      g.restore();
      return src;
    },
    formats: ['jpeg', 'png', 'webp'],
    defaultFormat: 'same',
    quality: 0.92,
    previewMax: 1600,
    compare: true,
    suffix: '-watermarked',
    rename: true,
    zipName: 'watermarked-images.zip',
    previewHint: 'Sizes are relative to each image, so the watermark looks the same on every photo in a batch.',
  });
})();
