import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, setChildren, select, numberInput, field, button, busy, downloadBlob, downloadText, canvasToBlob, toast } from '../../lib/ui';
import { renderOptions, type OptionValues } from '../../lib/options';
import { ensureStyles, codePanel, presetChips, applyValues, n3 } from './_css';
import { svgToCanvas, toDataUri } from './_svg';
import { SIZE_PRESETS } from './_canvas-gen';

type Tile = { w: number; h: number; body: string };
const f = (v: number) => n3(v, 2);

function tile(v: OptionValues): Tile {
  const s = v.size as number;
  const fg = v.fg as string;
  const t = v.stroke as number;
  const k = (v.scale as number) / 100;
  const st = `stroke="${fg}" stroke-width="${f(t)}" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  switch (v.pattern) {
    case 'dots':
      return { w: s, h: s, body: `<circle cx="${f(s / 2)}" cy="${f(s / 2)}" r="${f(s * 0.22 * k)}" fill="${fg}"/>` };
    case 'dots-offset':
      return { w: s, h: s, body: `<circle cx="${f(s / 4)}" cy="${f(s / 4)}" r="${f(s * 0.14 * k)}" fill="${fg}"/><circle cx="${f((3 * s) / 4)}" cy="${f((3 * s) / 4)}" r="${f(s * 0.14 * k)}" fill="${fg}"/>` };
    case 'grid':
      return { w: s, h: s, body: `<path d="M0 0H${f(s)}M0 0V${f(s)}" ${st}/>` };
    case 'stripes':
      return { w: s, h: s, body: `<rect x="0" y="0" width="${f((s / 2) * k)}" height="${f(s)}" fill="${fg}"/>` };
    case 'checks':
      return { w: s, h: s, body: `<rect width="${f(s / 2)}" height="${f(s / 2)}" fill="${fg}"/><rect x="${f(s / 2)}" y="${f(s / 2)}" width="${f(s / 2)}" height="${f(s / 2)}" fill="${fg}"/>` };
    case 'waves':
      return { w: s, h: s / 2, body: `<path d="M0 ${f(s / 4)} Q ${f(s / 4)} ${f(s / 4 - (s / 4) * k)} ${f(s / 2)} ${f(s / 4)} T ${f(s)} ${f(s / 4)}" ${st}/>` };
    case 'zigzag':
      return { w: s, h: s / 2, body: `<path d="M0 ${f((s / 2) * (0.5 + 0.35 * k))} L${f(s / 2)} ${f((s / 2) * (0.5 - 0.35 * k))} L${f(s)} ${f((s / 2) * (0.5 + 0.35 * k))}" ${st}/>` };
    case 'crosses': {
      const a = s * 0.18 * k;
      return { w: s, h: s, body: `<path d="M${f(s / 2 - a)} ${f(s / 2)}H${f(s / 2 + a)}M${f(s / 2)} ${f(s / 2 - a)}V${f(s / 2 + a)}" ${st}/>` };
    }
    case 'diamonds': {
      const a = (s / 2) * k;
      return { w: s, h: s, body: `<path d="M${f(s / 2)} ${f(s / 2 - a)}L${f(s / 2 + a)} ${f(s / 2)}L${f(s / 2)} ${f(s / 2 + a)}L${f(s / 2 - a)} ${f(s / 2)}Z" fill="${fg}"/>` };
    }
    case 'triangles':
      return { w: s, h: s, body: `<path d="M0 ${f(s)}L${f(s / 2)} ${f(s - s * k)}L${f(s)} ${f(s)}Z" fill="${fg}"/>` };
    case 'rings':
      return { w: s, h: s, body: `<circle cx="${f(s / 2)}" cy="${f(s / 2)}" r="${f(s * 0.3 * k)}" ${st}/>` };
    case 'hexagons': {
      const r = s / 2;
      const hh = Math.sqrt(3) * r;
      const hex = (cx: number, cy: number) => {
        const p = Array.from({ length: 6 }, (_, i) => {
          const a = (Math.PI / 3) * i;
          return `${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`;
        });
        return `M${p.join('L')}Z`;
      };
      return { w: 3 * r, h: hh, body: `<path d="${hex(r, hh / 2)}${hex(2.5 * r, 0)}${hex(2.5 * r, hh)}" ${st}/>` };
    }
    case 'plus-grid':
      return { w: s, h: s, body: `<path d="M0 0H${f(s)}M0 0V${f(s)}" ${st} opacity="0.35"/><path d="M${f(s / 2 - s * 0.1)} ${f(s / 2)}H${f(s / 2 + s * 0.1)}M${f(s / 2)} ${f(s / 2 - s * 0.1)}V${f(s / 2 + s * 0.1)}" ${st}/>` };
    case 'scales': {
      const r = s / 2;
      return { w: s, h: r, body: `<path d="M0 ${f(r)}A${f(r)} ${f(r)} 0 0 1 ${f(s)} ${f(r)}M${f(-r)} 0A${f(r)} ${f(r)} 0 0 1 ${f(r)} 0M${f(r)} 0A${f(r)} ${f(r)} 0 0 1 ${f(s + r)} 0" ${st}/>` };
    }
    default:
      return { w: s, h: s, body: '' };
  }
}

function tileSvg(v: OptionValues): string {
  const t = tile(v);
  const bg = v.transparent ? '' : `<rect width="100%" height="100%" fill="${v.bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(t.w)}" height="${f(t.h)}" viewBox="0 0 ${f(t.w)} ${f(t.h)}">${bg}<g opacity="${n3(v.opacity / 100, 2)}">${t.body}</g></svg>`;
}
function fullSvg(v: OptionValues, w: number | string, hh: number | string): string {
  const t = tile(v);
  const bg = v.transparent ? '' : `<rect width="100%" height="100%" fill="${v.bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}"${typeof w === 'number' ? ` viewBox="0 0 ${w} ${hh}"` : ''}><defs><pattern id="p" width="${f(t.w)}" height="${f(t.h)}" patternUnits="userSpaceOnUse"${v.angle ? ` patternTransform="rotate(${v.angle})"` : ''}><g opacity="${n3(v.opacity / 100, 2)}">${t.body}</g></pattern></defs>${bg}<rect width="100%" height="100%" fill="url(#p)"/></svg>`;
}

const mount: ToolMount = (root) => {
  ensureStyles({ id: 'pattern', css: `.pt-prev{display:grid;place-items:center;border-radius:var(--radius);border:1px solid var(--border);background:var(--checker);padding:14px;min-height:300px}.pt-prev img{max-width:100%;max-height:60vh;box-shadow:0 2px 12px rgba(0,0,0,.15);border-radius:4px}` });
  const opts = renderOptions(
    [
      {
        key: 'pattern',
        label: 'Pattern',
        type: 'select',
        options: [
          { value: 'dots', label: 'Dots' },
          { value: 'dots-offset', label: 'Offset dots' },
          { value: 'grid', label: 'Grid' },
          { value: 'plus-grid', label: 'Blueprint grid' },
          { value: 'stripes', label: 'Stripes' },
          { value: 'checks', label: 'Checks' },
          { value: 'waves', label: 'Waves' },
          { value: 'zigzag', label: 'Zigzag' },
          { value: 'crosses', label: 'Crosses' },
          { value: 'diamonds', label: 'Diamonds' },
          { value: 'triangles', label: 'Triangles' },
          { value: 'rings', label: 'Rings' },
          { value: 'hexagons', label: 'Hexagons' },
          { value: 'scales', label: 'Scales' },
        ],
        default: 'dots',
      },
      { key: 'fg', label: 'Pattern color', type: 'color', default: '#6d5efc' },
      { key: 'bg', label: 'Background', type: 'color', default: '#f4f2ff', showIf: (v) => !v.transparent },
      { key: 'transparent', label: 'Transparent background', type: 'checkbox', default: false },
      { key: 'size', label: 'Tile size', type: 'range', min: 8, max: 160, default: 48, unit: 'px' },
      { key: 'scale', label: 'Shape size', type: 'range', min: 10, max: 100, default: 60, unit: '%' },
      { key: 'stroke', label: 'Line thickness', type: 'range', min: 0.5, max: 12, step: 0.5, default: 2, unit: 'px' },
      { key: 'angle', label: 'Rotation', type: 'range', min: 0, max: 180, default: 0, unit: '°' },
      { key: 'opacity', label: 'Pattern opacity', type: 'range', min: 5, max: 100, default: 100, unit: '%' },
    ],
    () => update(),
    { stack: true },
  );
  const sizeSel = select(SIZE_PRESETS, { value: '1920x1080', onChange: () => (sync(), update()) });
  const wIn = numberInput({ value: 1200, min: 16, max: 8000, onInput: () => update() });
  const hIn = numberInput({ value: 800, min: 16, max: 8000, onInput: () => update() });
  const custom = h('div', { class: 'tk-grid-2' }, field('Width (px)', wIn), field('Height (px)', hIn));
  const prev = h('div', { class: 'pt-prev' });
  const info = h('div', { class: 'tk-hint' });
  const code = codePanel('Code');
  const sync = () => (custom.hidden = sizeSel.value !== 'custom');
  const size = (): [number, number] | null => {
    if (sizeSel.value !== 'custom') return sizeSel.value.split('x').map(Number) as [number, number];
    const w = Math.round(+wIn.value);
    const hh = Math.round(+hIn.value);
    return w >= 16 && hh >= 16 && w <= 8000 && hh <= 8000 ? [w, hh] : null;
  };
  function update() {
    const v = opts.values;
    const s = size() ?? [1200, 800];
    const svg = fullSvg(v, s[0], s[1]);
    const img = h('img', { src: toDataUri(svg), alt: 'Pattern preview' });
    setChildren(prev, img);
    info.textContent = `${s[0]} × ${s[1]} px`;
    const t = tile(v);
    // A turned tile does not repeat, so with a rotation the SVG fills the element and repeats the pattern itself.
    const bgSvg = v.angle ? fullSvg({ ...v, transparent: true }, '100%', '100%') : tileSvg({ ...v, transparent: true });
    const css = `.pattern {\n  ${v.transparent ? '' : `background-color: ${v.bg};\n  `}background-image: url("${toDataUri(bgSvg)}");\n  background-size: ${v.angle ? '100% 100%' : `${f(t.w)}px ${f(t.h)}px`};\n}`;
    code.update([
      { label: 'CSS', code: css, filename: 'pattern.css', wrap: true },
      { label: 'SVG tile', code: tileSvg(v), filename: 'pattern-tile.svg', plain: true, wrap: true },
      { label: 'SVG (full size)', code: svg, filename: `pattern-${s[0]}x${s[1]}.svg`, plain: true, wrap: true },
    ]);
  }
  const png = button('Download PNG', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(png, async () => {
        const s = size();
        if (!s) return toast('Enter a size between 16 and 8000 px', 'error');
        const c = await svgToCanvas(fullSvg(opts.values, s[0], s[1]), s[0], s[1]);
        downloadBlob(await canvasToBlob(c), `pattern-${s[0]}x${s[1]}.png`);
      }, 'Rendering…'),
  });
  const svgBtn = button('Download SVG', {
    icon: 'download',
    onClick: () => {
      const s = size();
      if (!s) return toast('Enter a size between 16 and 8000 px', 'error');
      downloadText(fullSvg(opts.values, s[0], s[1]), `pattern-${s[0]}x${s[1]}.svg`, 'image/svg+xml');
    },
  });
  const presets = presetChips(
    [
      { name: 'Polka', values: { pattern: 'dots', fg: '#ec4899', bg: '#fdf2f8', size: 28, scale: 55 } },
      { name: 'Blueprint', values: { pattern: 'plus-grid', fg: '#e0f2fe', bg: '#1e3a8a', size: 40, stroke: 1.5 } },
      { name: 'Candy stripes', values: { pattern: 'stripes', fg: '#ef4444', bg: '#ffffff', size: 24, scale: 100, angle: 45 } },
      { name: 'Honeycomb', values: { pattern: 'hexagons', fg: '#b45309', bg: '#fef3c7', size: 30, stroke: 2 } },
      { name: 'Seigaiha waves', values: { pattern: 'scales', fg: '#0e7490', bg: '#ecfeff', size: 40, stroke: 2 } },
      { name: 'Graph paper', values: { pattern: 'grid', fg: '#94a3b8', bg: '#ffffff', size: 20, stroke: 1 } },
    ],
    (p) => applyValues(opts, { angle: 0, opacity: 100, transparent: false, ...p.values }),
  );
  root.append(
    stack(
      sideLayout(
        h('div', { class: 'tk-col' }, panel('Presets', presets), panel('Pattern', opts.el)),
        h('div', { class: 'tk-col' }, panel('Preview', prev, h('div', { style: 'margin-top:8px' }, info)), panel('Size & download', field('Image size', sizeSel), custom, h('div', { class: 'tk-row', style: 'margin-top:10px' }, png, svgBtn)), code.el),
      ),
    ),
  );
  sync();
  update();
};

export default mount;
