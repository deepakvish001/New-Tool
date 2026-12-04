import { calcTool } from '../../lib/factories';
import { n3 } from './_css';

const PRESETS: { value: string; label: string }[] = [
  { value: 'custom', label: 'Custom size' },
  { value: '360x800', label: 'Android phone (360 × 800)' },
  { value: '390x844', label: 'iPhone 14/15 (390 × 844)' },
  { value: '430x932', label: 'iPhone Pro Max (430 × 932)' },
  { value: '768x1024', label: 'iPad portrait (768 × 1024)' },
  { value: '1024x768', label: 'iPad landscape (1024 × 768)' },
  { value: '1280x800', label: 'Laptop (1280 × 800)' },
  { value: '1440x900', label: 'MacBook Air (1440 × 900)' },
  { value: '1536x864', label: 'Windows laptop (1536 × 864)' },
  { value: '1920x1080', label: 'Full HD desktop (1920 × 1080)' },
  { value: '2560x1440', label: 'QHD desktop (2560 × 1440)' },
];

export default calcTool({
  fields: [
    { key: 'preset', label: 'Screen', type: 'select', options: PRESETS, default: '1440x900' },
    { key: 'w', label: 'Viewport width (px)', type: 'number', default: 1440, min: 1, showIf: (v) => v.preset === 'custom' },
    { key: 'h', label: 'Viewport height (px)', type: 'number', default: 900, min: 1, showIf: (v) => v.preset === 'custom' },
    {
      key: 'dir',
      label: 'Convert',
      type: 'segmented',
      options: [
        { value: 'px', label: 'px → vw/vh' },
        { value: 'vp', label: 'vw/vh → px' },
      ],
      default: 'px',
    },
    { key: 'value', label: 'Value', type: 'number', default: 48 },
    { key: 'unit', label: 'Input unit', type: 'select', options: ['vw', 'vh', 'vmin', 'vmax'], default: 'vw', showIf: (v) => v.dir === 'vp' },
  ],
  compute: (v) => {
    let w = v.w;
    let hh = v.h;
    if (v.preset !== 'custom') [w, hh] = String(v.preset).split('x').map(Number);
    if (!(w > 0 && hh > 0)) return { error: 'Enter a viewport width and height.' };
    if (!Number.isFinite(v.value)) return { error: 'Enter a value to convert.' };
    const vmin = Math.min(w, hh);
    const vmax = Math.max(w, hh);
    if (v.dir === 'px') {
      const px = v.value;
      return {
        results: [
          { label: 'vw', value: `${n3((px / w) * 100, 4)}vw`, big: true },
          { label: 'vh', value: `${n3((px / hh) * 100, 4)}vh` },
          { label: 'vmin', value: `${n3((px / vmin) * 100, 4)}vmin` },
          { label: 'vmax', value: `${n3((px / vmax) * 100, 4)}vmax` },
        ],
        table: {
          title: `Common sizes at ${w} × ${hh}`,
          headers: ['Pixels', 'vw', 'vh'],
          rows: [8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 120, 160, 200, 320].map((p) => [`${p}px`, `${n3((p / w) * 100, 3)}vw`, `${n3((p / hh) * 100, 3)}vh`]),
          csvName: 'px-to-vw.csv',
        },
        note: `1vw = ${n3(w / 100, 2)}px and 1vh = ${n3(hh / 100, 2)}px on this screen. On phones, consider dvh/svh units so browser toolbars don't hide content.`,
      };
    }
    const base = v.unit === 'vw' ? w : v.unit === 'vh' ? hh : v.unit === 'vmin' ? vmin : vmax;
    const px = (v.value / 100) * base;
    return {
      results: [
        { label: `${v.value}${v.unit} in pixels`, value: `${n3(px, 2)}px`, big: true },
        { label: 'Viewport', value: `${w} × ${hh}` },
        { label: `1${v.unit}`, value: `${n3(base / 100, 2)}px` },
      ],
      table: {
        title: `${v.value}${v.unit} on common screens`,
        headers: ['Screen', 'Pixels'],
        rows: PRESETS.slice(1).map((p) => {
          const [pw, ph] = p.value.split('x').map(Number);
          const b = v.unit === 'vw' ? pw : v.unit === 'vh' ? ph : v.unit === 'vmin' ? Math.min(pw, ph) : Math.max(pw, ph);
          return [p.label, `${n3((v.value / 100) * b, 2)}px`];
        }),
        csvName: 'viewport-units.csv',
      },
    };
  },
});
