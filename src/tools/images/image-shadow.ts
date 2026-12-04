/**
 * Drop Shadow: soft shadow or glow around transparent PNGs (follows the shape) or photos.
 */
import { imageTool } from '../../lib/factories';
import { createCanvas } from '../../lib/ui';
import { hexToRgb, roundRectPath } from './_fx-core';

export default imageTool({
  options: [
    { key: 'mode', label: 'Style', type: 'segmented', default: 'drop', options: [{ value: 'drop', label: 'Drop shadow' }, { value: 'glow', label: 'Glow' }, { value: 'solid', label: 'Hard shadow' }] },
    { key: 'color', label: 'Colour', type: 'color', default: '#000000' },
    { key: 'opacity', label: 'Opacity', type: 'range', min: 5, max: 100, default: 45, unit: '%' },
    { key: 'blur', label: 'Softness', type: 'range', min: 0, max: 200, default: 30, unit: 'px', showIf: (v) => v.mode !== 'solid' },
    { key: 'x', label: 'Offset X', type: 'range', min: -200, max: 200, default: 0, unit: 'px', showIf: (v) => v.mode !== 'glow' },
    { key: 'y', label: 'Offset Y', type: 'range', min: -200, max: 200, default: 18, unit: 'px', showIf: (v) => v.mode !== 'glow' },
    { key: 'radius', label: 'Round photo corners', type: 'range', min: 0, max: 200, default: 0, unit: 'px', hint: 'For photos without transparency.' },
    { key: 'bg', label: 'Background', type: 'segmented', default: 'transparent', options: [{ value: 'transparent', label: 'Transparent' }, { value: 'color', label: 'Colour' }] },
    { key: 'bgColor', label: 'Background colour', type: 'color', default: '#f4f4f7', showIf: (v) => v.bg === 'color' },
  ],
  process: (src, o, info) => {
    const s = src.width / Math.max(1, info.width);
    const blur = o.mode === 'solid' ? 0 : o.blur * s;
    const ox = o.mode === 'glow' ? 0 : o.x * s;
    const oy = o.mode === 'glow' ? 0 : o.y * s;
    let img = src;
    if (o.radius > 0) {
      const c = createCanvas(src.width, src.height);
      const g = c.getContext('2d')!;
      roundRectPath(g, 0, 0, src.width, src.height, o.radius * s);
      g.clip();
      g.drawImage(src, 0, 0);
      img = c;
    }
    const reach = blur * 1.2;
    const padL = Math.ceil(Math.max(0, reach - ox)) + 2;
    const padR = Math.ceil(Math.max(0, reach + ox)) + 2;
    const padT = Math.ceil(Math.max(0, reach - oy)) + 2;
    const padB = Math.ceil(Math.max(0, reach + oy)) + 2;
    const out = createCanvas(src.width + padL + padR, src.height + padT + padB);
    const g = out.getContext('2d')!;
    if (o.bg === 'color') {
      g.fillStyle = o.bgColor;
      g.fillRect(0, 0, out.width, out.height);
    }
    const [r, gg, b] = hexToRgb(o.color);
    const OFF = 30000;
    g.shadowColor = `rgba(${r},${gg},${b},${o.opacity / 100})`;
    g.shadowBlur = blur;
    g.shadowOffsetX = OFF + ox;
    g.shadowOffsetY = oy;
    // draw the shape far off-canvas so only its shadow lands (works for semi-transparent images too)
    const passes = o.mode === 'glow' ? 2 : 1;
    for (let i = 0; i < passes; i++) g.drawImage(img, padL - OFF, padT);
    g.shadowColor = 'transparent';
    g.drawImage(img, padL, padT);
    return out;
  },
  suffix: '-shadow',
  compare: false,
  previewMax: 1400,
  formats: ['png', 'webp', 'jpeg'],
  defaultFormat: 'png',
});
