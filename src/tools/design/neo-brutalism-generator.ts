import { h, setChildren } from '../../lib/ui';
import { cssGenerator, ensureStyles } from './_css';

function rules(v: Record<string, any>) {
  const shadow = `${v.sx}px ${v.sy}px 0 ${v.shadowColor}`;
  const base = [
    `background: ${v.bg};`,
    `color: ${v.text};`,
    `border: ${v.border}px solid ${v.borderColor};`,
    `border-radius: ${v.radius}px;`,
    `box-shadow: ${shadow};`,
    `font-weight: ${v.weight};`,
    `transition: transform 0.12s ease, box-shadow 0.12s ease;`,
  ];
  const hover =
    v.hover === 'press'
      ? [`transform: translate(${v.sx}px, ${v.sy}px);`, `box-shadow: 0 0 0 ${v.shadowColor};`]
      : v.hover === 'lift'
        ? [`transform: translate(-2px, -2px);`, `box-shadow: ${v.sx + 2}px ${v.sy + 2}px 0 ${v.shadowColor};`]
        : [];
  return { base, hover, shadow };
}

export default cssGenerator({
  options: [
    { key: 'bg', label: 'Fill color', type: 'color', default: '#ffde59' },
    { key: 'text', label: 'Text color', type: 'color', default: '#111111' },
    { key: 'borderColor', label: 'Border color', type: 'color', default: '#111111' },
    { key: 'border', label: 'Border width', type: 'range', min: 0, max: 8, default: 3, unit: 'px' },
    { key: 'shadowColor', label: 'Shadow color', type: 'color', default: '#111111' },
    { key: 'sx', label: 'Shadow X', type: 'range', min: -16, max: 16, default: 6, unit: 'px' },
    { key: 'sy', label: 'Shadow Y', type: 'range', min: -16, max: 16, default: 6, unit: 'px' },
    { key: 'radius', label: 'Radius', type: 'range', min: 0, max: 32, default: 8, unit: 'px' },
    { key: 'weight', label: 'Font weight', type: 'select', options: ['500', '600', '700', '800', '900'], default: '800' },
    {
      key: 'hover',
      label: 'Hover effect',
      type: 'segmented',
      options: [
        { value: 'press', label: 'Press' },
        { value: 'lift', label: 'Lift' },
        { value: 'none', label: 'None' },
      ],
      default: 'press',
    },
    { key: 'page', label: 'Page color', type: 'color', default: '#fdf6e3' },
  ],
  presets: [
    { name: 'Lemon', values: { bg: '#ffde59', text: '#111111', page: '#fdf6e3' }, swatch: '#ffde59' },
    { name: 'Pink', values: { bg: '#ff90e8', text: '#111111', page: '#fff4fb' }, swatch: '#ff90e8' },
    { name: 'Mint', values: { bg: '#7df9c3', text: '#111111', page: '#effff7' }, swatch: '#7df9c3' },
    { name: 'Sky', values: { bg: '#88c8ff', text: '#111111', page: '#eef6ff' }, swatch: '#88c8ff' },
    { name: 'Inverted', values: { bg: '#111111', text: '#ffffff', borderColor: '#111111', shadowColor: '#ff5c5c', page: '#ffffff' }, swatch: '#111111' },
  ],
  stageHeight: 360,
  stageSwitcher: false,
  render: (inner, v, stageEl) => {
    ensureStyles({
      id: 'nb-prev',
      css: '.nb-prev{cursor:pointer;font:inherit;padding:14px 26px;font-size:1.05rem}.nb-card{padding:22px;max-width:300px;text-align:left}',
    });
    stageEl.style.background = v.page;
    const { base, hover } = rules(v);
    const style = base.join('');
    const btn = h('button', { type: 'button', class: 'nb-prev', style }, 'Get started →');
    const card = h('div', { class: 'nb-card', style: style + 'font-weight:500' }, h('div', { style: `font-weight:${v.weight};font-size:1.25rem;margin-bottom:6px` }, 'Bold & honest'), h('div', { style: 'line-height:1.5' }, 'Thick borders, flat colors and hard shadows.'));
    const applyHover = (el: HTMLElement, on: boolean) => {
      el.style.cssText = (el === btn ? style : style + 'font-weight:500') + (on ? hover.join('') : '');
    };
    for (const el of [btn, card]) {
      el.addEventListener('pointerenter', () => applyHover(el, true));
      el.addEventListener('pointerleave', () => applyHover(el, false));
    }
    setChildren(inner, h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:26px' }, btn, card));
  },
  code: (v) => {
    const { base, hover } = rules(v);
    const css = `.brutal {\n  padding: 14px 26px;\n${base.map((r) => '  ' + r).join('\n')}\n}${hover.length ? `\n\n.brutal:hover {\n${hover.map((r) => '  ' + r).join('\n')}\n}` : ''}\n\n.brutal:focus-visible {\n  outline: ${v.border || 2}px dashed ${v.borderColor};\n  outline-offset: 4px;\n}`;
    return [
      { label: 'CSS', code: css, filename: 'neo-brutalism.css' },
      { label: 'HTML', code: '<button class="brutal">Get started →</button>', filename: '', plain: true },
    ];
  },
});
