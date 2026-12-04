import { calcTool } from '../../lib/factories';
import { h } from '../../lib/ui';
import { n3 } from './_css';

const COMMON: [string, number, number][] = [
  ['16:9 (HD video, YouTube)', 16, 9],
  ['9:16 (Stories, Reels, TikTok)', 9, 16],
  ['4:3 (classic screen)', 4, 3],
  ['3:2 (35mm photo)', 3, 2],
  ['1:1 (square)', 1, 1],
  ['4:5 (Instagram portrait)', 4, 5],
  ['21:9 (ultrawide)', 21, 9],
  ['1.91:1 (link preview)', 1.91, 1],
  ['2:3 (portrait print)', 2, 3],
  ['5:4', 5, 4],
  ['16:10 (laptop)', 16, 10],
  ['3:1 (banner)', 3, 1],
];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

function nameRatio(w: number, hh: number) {
  if (Number.isInteger(w) && Number.isInteger(hh) && w > 0 && hh > 0) {
    const g = gcd(w, hh);
    const a = w / g;
    const b = hh / g;
    if (a <= 100 && b <= 100) return `${a}:${b}`;
  }
  const r = w / hh;
  return r >= 1 ? `${n3(r, 3)}:1` : `1:${n3(1 / r, 3)}`;
}

export default calcTool({
  fields: [
    {
      key: 'preset',
      label: 'Aspect ratio',
      type: 'select',
      options: [{ value: 'custom', label: 'From a size (enter width × height)' }, ...COMMON.map(([l, a, b]) => ({ value: `${a}:${b}`, label: l }))],
      default: 'custom',
    },
    { key: 'w', label: 'Original width', type: 'number', default: 1920, min: 0, showIf: (v) => v.preset === 'custom' },
    { key: 'h', label: 'Original height', type: 'number', default: 1080, min: 0, showIf: (v) => v.preset === 'custom' },
    {
      key: 'target',
      label: 'Resize by',
      type: 'segmented',
      options: [
        { value: 'width', label: 'New width' },
        { value: 'height', label: 'New height' },
      ],
      default: 'width',
    },
    { key: 'size', label: 'New size', type: 'number', default: 1280, min: 0 },
  ],
  compute: (v) => {
    let rw: number;
    let rh: number;
    if (v.preset === 'custom') {
      rw = v.w;
      rh = v.h;
    } else [rw, rh] = String(v.preset).split(':').map(Number);
    if (!(rw > 0 && rh > 0)) return { error: 'Enter a width and height greater than zero.' };
    const ratio = rw / rh;
    const name = nameRatio(rw, rh);
    const near = COMMON.map(([l, a, b]) => ({ l, d: Math.abs(a / b - ratio) })).sort((a, b) => a.d - b.d)[0];
    const results: { label: string; value: string; big?: boolean; hint?: string }[] = [{ label: 'Aspect ratio', value: name, big: true, hint: near.d < 0.01 ? near.l : `closest common ratio: ${near.l}` }, { label: 'Decimal', value: n3(ratio, 4) }];
    if (Number.isFinite(v.size) && v.size > 0) {
      const other = v.target === 'width' ? v.size / ratio : v.size * ratio;
      const ow = v.target === 'width' ? v.size : other;
      const oh = v.target === 'width' ? other : v.size;
      results.push({ label: 'New size', value: `${n3(ow, 2)} × ${n3(oh, 2)}`, hint: Number.isInteger(Math.round(other * 100) / 100) ? 'exact' : `rounded: ${Math.round(ow)} × ${Math.round(oh)}` });
    }
    results.push({ label: 'CSS', value: `aspect-ratio: ${Number.isInteger(rw) && Number.isInteger(rh) ? `${rw / gcd(rw, rh)} / ${rh / gcd(rw, rh)}` : n3(ratio, 4)};` });
    const widths = [320, 480, 640, 720, 800, 1024, 1080, 1280, 1600, 1920, 2560, 3840];
    const boxW = ratio >= 1 ? 220 : 220 * ratio;
    const boxH = ratio >= 1 ? 220 / ratio : 220;
    return {
      results,
      table: { title: 'Sizes at this ratio', headers: ['Width', 'Height'], rows: widths.map((w) => [w, n3(w / ratio, 2)]), csvName: 'aspect-ratio-sizes.csv' },
      element: h(
        'div',
        { style: 'display:grid;place-items:center;padding:16px;border-radius:12px;background:var(--surface-2);border:1px solid var(--border)' },
        h('div', { style: { width: boxW + 'px', height: boxH + 'px', borderRadius: '8px', background: 'linear-gradient(135deg, var(--accent), #ec4899)', display: 'grid', placeItems: 'center', color: '#fff', fontWeight: '700' } }, name),
      ),
    };
  },
});
