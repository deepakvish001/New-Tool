// CSS declaration -> Tailwind utility classes for common properties.
import { splitTop, type Decl } from './_devx-css';

interface TwOpts {
  v4: boolean;
  arbitrary: boolean;
}
const esc = (v: string) => v.trim().replace(/_/g, '\\_').replace(/\s*,\s*/g, ',').replace(/\s+/g, '_');

/** Lengths to the spacing scale (1 unit = 0.25rem = 4px). */
const V3 = new Set([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96]);
function rem(v: string): number | null {
  const m = /^(-?(?:\d+\.?\d*|\.\d+))(px|rem)?$/.exec(v);
  if (!m) return null;
  const n = Number(m[1]);
  if (!m[2]) return n === 0 ? 0 : null;
  return m[2] === 'px' ? n / 16 : n;
}
function space(v: string, o: TwOpts): string | null {
  const r = rem(v);
  if (r === null) return null;
  if (Math.abs(r * 16) === 1) return 'px';
  const u = Math.abs(r) * 4;
  return o.v4 ? (Number.isInteger(u * 4) ? String(u) : null) : V3.has(u) ? String(u) : null;
}
/** Class such as p-4, -mt-2 or p-[13px]. */
function sized(prefix: string, v: string, o: TwOpts, extra: Record<string, string> = {}): string | null {
  if (extra[v]) return `${prefix}-${extra[v]}`;
  const s = space(v, o);
  if (s !== null) return `${v.startsWith('-') && s !== '0' ? '-' : ''}${prefix}-${s}`;
  return o.arbitrary ? `${prefix}-[${esc(v)}]` : null;
}

const FRACTION: Record<string, string> = { '50%': '1/2', '25%': '1/4', '75%': '3/4', '33.333333%': '1/3', '33.3333%': '1/3', '33.33%': '1/3', '66.666667%': '2/3', '66.6667%': '2/3', '66.67%': '2/3', '20%': '1/5', '40%': '2/5', '60%': '3/5', '80%': '4/5' };
const SIZE = (axis: 'w' | 'h'): Record<string, string> => ({ ...FRACTION, auto: 'auto', '100%': 'full', '100vw': axis === 'w' ? 'screen' : '[100vw]', '100vh': axis === 'h' ? 'screen' : '[100vh]', '100dvh': 'dvh', '100svh': 'svh', 'min-content': 'min', 'max-content': 'max', 'fit-content': 'fit' });
const MAXW: Record<number, string> = { 20: 'xs', 24: 'sm', 28: 'md', 32: 'lg', 36: 'xl', 42: '2xl', 48: '3xl', 56: '4xl', 64: '5xl', 72: '6xl', 80: '7xl' };

// Tailwind v3 palette (hex). v4 uses the same names with near-identical colours.
const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const PAL: Record<string, string> = {
  slate: 'f8fafc f1f5f9 e2e8f0 cbd5e1 94a3b8 64748b 475569 334155 1e293b 0f172a 020617',
  gray: 'f9fafb f3f4f6 e5e7eb d1d5db 9ca3af 6b7280 4b5563 374151 1f2937 111827 030712',
  zinc: 'fafafa f4f4f5 e4e4e7 d4d4d8 a1a1aa 71717a 52525b 3f3f46 27272a 18181b 09090b',
  neutral: 'fafafa f5f5f5 e5e5e5 d4d4d4 a3a3a3 737373 525252 404040 262626 171717 0a0a0a',
  stone: 'fafaf9 f5f5f4 e7e5e4 d6d3d1 a8a29e 78716c 57534e 44403c 292524 1c1917 0c0a09',
  red: 'fef2f2 fee2e2 fecaca fca5a5 f87171 ef4444 dc2626 b91c1c 991b1b 7f1d1d 450a0a',
  orange: 'fff7ed ffedd5 fed7aa fdba74 fb923c f97316 ea580c c2410c 9a3412 7c2d12 431407',
  amber: 'fffbeb fef3c7 fde68a fcd34d fbbf24 f59e0b d97706 b45309 92400e 78350f 451a03',
  yellow: 'fefce8 fef9c3 fef08a fde047 facc15 eab308 ca8a04 a16207 854d0e 713f12 422006',
  lime: 'f7fee7 ecfccb d9f99d bef264 a3e635 84cc16 65a30d 4d7c0f 3f6212 365314 1a2e05',
  green: 'f0fdf4 dcfce7 bbf7d0 86efac 4ade80 22c55e 16a34a 15803d 166534 14532d 052e16',
  emerald: 'ecfdf5 d1fae5 a7f3d0 6ee7b7 34d399 10b981 059669 047857 065f46 064e3b 022c22',
  teal: 'f0fdfa ccfbf1 99f6e4 5eead4 2dd4bf 14b8a6 0d9488 0f766e 115e59 134e4a 042f2e',
  cyan: 'ecfeff cffafe a5f3fc 67e8f9 22d3ee 06b6d4 0891b2 0e7490 155e75 164e63 083344',
  sky: 'f0f9ff e0f2fe bae6fd 7dd3fc 38bdf8 0ea5e9 0284c7 0369a1 075985 0c4a6e 082f49',
  blue: 'eff6ff dbeafe bfdbfe 93c5fd 60a5fa 3b82f6 2563eb 1d4ed8 1e40af 1e3a8a 172554',
  indigo: 'eef2ff e0e7ff c7d2fe a5b4fc 818cf8 6366f1 4f46e5 4338ca 3730a3 312e81 1e1b4b',
  violet: 'f5f3ff ede9fe ddd6fe c4b5fd a78bfa 8b5cf6 7c3aed 6d28d9 5b21b6 4c1d95 2e1065',
  purple: 'faf5ff f3e8ff e9d5ff d8b4fe c084fc a855f7 9333ea 7e22ce 6b21a8 581c87 3b0764',
  fuchsia: 'fdf4ff fae8ff f5d0fe f0abfc e879f9 d946ef c026d3 a21caf 86198f 701a75 4a044e',
  pink: 'fdf2f8 fce7f3 fbcfe8 f9a8d4 f472b6 ec4899 db2777 be185d 9d174d 831843 500724',
  rose: 'fff1f2 ffe4e6 fecdd3 fda4af fb7185 f43f5e e11d48 be123c 9f1239 881337 4c0519',
};
const HEX = new Map<string, string>([['ffffff', 'white'], ['000000', 'black']]);
for (const [n, l] of Object.entries(PAL)) l.split(' ').forEach((x, i) => HEX.set(x, `${n}-${SHADES[i]}`));
const isColor = (v: string) => /^(#[0-9a-f]{3,8}|(rgb|hsl|hwb|lab|lch|oklch|oklab|color|color-mix)a?\(.*\)|transparent|currentcolor|white|black|red|green|blue|gray|grey|orange|yellow|purple|pink|navy|teal|silver|gold|tomato|crimson|coral|indigo|violet|brown|cyan|magenta|lime|maroon|olive|aqua|fuchsia|[a-z]+(blue|green|red|gray|grey|white|pink|orange|violet|brown|cyan|salmon|slategray))$/i.test(v);
function color(prefix: string, v: string, o: TwOpts): string | null {
  const l = v.toLowerCase();
  if (l === 'transparent' || l === 'inherit') return `${prefix}-${l}`;
  if (l === 'currentcolor') return `${prefix}-current`;
  if (l === 'white' || l === 'black') return `${prefix}-${l}`;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(l);
  if (m) {
    const x = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
    if (HEX.has(x)) return `${prefix}-${HEX.get(x)}`;
  }
  if (!o.arbitrary) return null;
  const vr = /^var\((--[\w-]+)\)$/.exec(v);
  if (vr) return o.v4 ? `${prefix}-(${prefix === 'text' ? 'color:' : ''}${vr[1]})` : `${prefix}-[${prefix === 'text' || prefix === 'border' ? 'color:' : ''}${v}]`;
  return `${prefix}-[${esc(v)}]`;
}

const EXACT: Record<string, Record<string, string>> = {
  display: { block: 'block', 'inline-block': 'inline-block', inline: 'inline', flex: 'flex', 'inline-flex': 'inline-flex', grid: 'grid', 'inline-grid': 'inline-grid', none: 'hidden', table: 'table', 'table-row': 'table-row', 'table-cell': 'table-cell', contents: 'contents', 'flow-root': 'flow-root', 'list-item': 'list-item' },
  position: { static: 'static', relative: 'relative', absolute: 'absolute', fixed: 'fixed', sticky: 'sticky' },
  'flex-direction': { row: 'flex-row', 'row-reverse': 'flex-row-reverse', column: 'flex-col', 'column-reverse': 'flex-col-reverse' },
  'flex-wrap': { wrap: 'flex-wrap', nowrap: 'flex-nowrap', 'wrap-reverse': 'flex-wrap-reverse' },
  flex: { '1': 'flex-1', '1 1 0%': 'flex-1', '1 1 0': 'flex-1', '1 1 auto': 'flex-auto', auto: 'flex-auto', '0 1 auto': 'flex-initial', initial: 'flex-initial', none: 'flex-none' },
  'flex-grow': { '1': 'grow', '0': 'grow-0' },
  'flex-shrink': { '1': 'shrink', '0': 'shrink-0' },
  'align-items': { 'flex-start': 'items-start', start: 'items-start', 'flex-end': 'items-end', end: 'items-end', center: 'items-center', baseline: 'items-baseline', stretch: 'items-stretch' },
  'align-self': { auto: 'self-auto', 'flex-start': 'self-start', start: 'self-start', 'flex-end': 'self-end', end: 'self-end', center: 'self-center', stretch: 'self-stretch', baseline: 'self-baseline' },
  'align-content': { center: 'content-center', 'flex-start': 'content-start', 'flex-end': 'content-end', 'space-between': 'content-between', 'space-around': 'content-around', 'space-evenly': 'content-evenly', stretch: 'content-stretch' },
  'justify-content': { 'flex-start': 'justify-start', start: 'justify-start', 'flex-end': 'justify-end', end: 'justify-end', center: 'justify-center', 'space-between': 'justify-between', 'space-around': 'justify-around', 'space-evenly': 'justify-evenly', stretch: 'justify-stretch', normal: 'justify-normal' },
  'justify-items': { start: 'justify-items-start', end: 'justify-items-end', center: 'justify-items-center', stretch: 'justify-items-stretch' },
  'justify-self': { auto: 'justify-self-auto', start: 'justify-self-start', end: 'justify-self-end', center: 'justify-self-center', stretch: 'justify-self-stretch' },
  'place-items': { center: 'place-items-center', start: 'place-items-start', end: 'place-items-end', stretch: 'place-items-stretch' },
  'place-content': { center: 'place-content-center', start: 'place-content-start', end: 'place-content-end', 'space-between': 'place-content-between' },
  'text-align': { left: 'text-left', center: 'text-center', right: 'text-right', justify: 'text-justify', start: 'text-start', end: 'text-end' },
  'text-transform': { uppercase: 'uppercase', lowercase: 'lowercase', capitalize: 'capitalize', none: 'normal-case' },
  'font-style': { italic: 'italic', normal: 'not-italic' },
  'text-decoration': { underline: 'underline', none: 'no-underline', 'line-through': 'line-through', overline: 'overline' },
  'text-decoration-line': { underline: 'underline', none: 'no-underline', 'line-through': 'line-through', overline: 'overline' },
  'text-overflow': { ellipsis: 'text-ellipsis', clip: 'text-clip' },
  'white-space': { normal: 'whitespace-normal', nowrap: 'whitespace-nowrap', pre: 'whitespace-pre', 'pre-line': 'whitespace-pre-line', 'pre-wrap': 'whitespace-pre-wrap', 'break-spaces': 'whitespace-break-spaces' },
  'word-break': { 'break-all': 'break-all', 'keep-all': 'break-keep' },
  visibility: { visible: 'visible', hidden: 'invisible', collapse: 'collapse' },
  'box-sizing': { 'border-box': 'box-border', 'content-box': 'box-content' },
  'pointer-events': { none: 'pointer-events-none', auto: 'pointer-events-auto' },
  'user-select': { none: 'select-none', text: 'select-text', all: 'select-all', auto: 'select-auto' },
  'object-fit': { contain: 'object-contain', cover: 'object-cover', fill: 'object-fill', none: 'object-none', 'scale-down': 'object-scale-down' },
  'border-style': { solid: 'border-solid', dashed: 'border-dashed', dotted: 'border-dotted', double: 'border-double', none: 'border-none' },
  'border-collapse': { collapse: 'border-collapse', separate: 'border-separate' },
  'background-size': { cover: 'bg-cover', contain: 'bg-contain', auto: 'bg-auto' },
  'background-repeat': { 'no-repeat': 'bg-no-repeat', repeat: 'bg-repeat', 'repeat-x': 'bg-repeat-x', 'repeat-y': 'bg-repeat-y' },
  'background-position': { center: 'bg-center', top: 'bg-top', bottom: 'bg-bottom', left: 'bg-left', right: 'bg-right' },
  'background-attachment': { fixed: 'bg-fixed', local: 'bg-local', scroll: 'bg-scroll' },
  'list-style-type': { none: 'list-none', disc: 'list-disc', decimal: 'list-decimal' },
  'list-style': { none: 'list-none', disc: 'list-disc', decimal: 'list-decimal' },
  'vertical-align': { baseline: 'align-baseline', top: 'align-top', middle: 'align-middle', bottom: 'align-bottom', 'text-top': 'align-text-top', 'text-bottom': 'align-text-bottom' },
  float: { left: 'float-left', right: 'float-right', none: 'float-none' },
  clear: { left: 'clear-left', right: 'clear-right', both: 'clear-both', none: 'clear-none' },
  resize: { none: 'resize-none', both: 'resize', vertical: 'resize-y', horizontal: 'resize-x' },
  isolation: { isolate: 'isolate', auto: 'isolation-auto' },
  'aspect-ratio': { '1': 'aspect-square', '1 / 1': 'aspect-square', '1/1': 'aspect-square', '16 / 9': 'aspect-video', '16/9': 'aspect-video', auto: 'aspect-auto' },
  'scroll-behavior': { smooth: 'scroll-smooth', auto: 'scroll-auto' },
  appearance: { none: 'appearance-none', auto: 'appearance-auto' },
  'grid-auto-flow': { row: 'grid-flow-row', column: 'grid-flow-col', dense: 'grid-flow-dense', 'row dense': 'grid-flow-row-dense', 'column dense': 'grid-flow-col-dense' },
  '-webkit-font-smoothing': { antialiased: 'antialiased', auto: 'subpixel-antialiased' },
  'transition-timing-function': { linear: 'ease-linear', 'ease-in': 'ease-in', 'ease-out': 'ease-out', 'ease-in-out': 'ease-in-out' },
  animation: { none: 'animate-none' },
};
const FS: Record<number, string> = { 0.75: 'xs', 0.875: 'sm', 1: 'base', 1.125: 'lg', 1.25: 'xl', 1.5: '2xl', 1.875: '3xl', 2.25: '4xl', 3: '5xl', 3.75: '6xl', 4.5: '7xl', 6: '8xl', 8: '9xl' };
const FW: Record<string, string> = { '100': 'thin', '200': 'extralight', '300': 'light', '400': 'normal', normal: 'normal', '500': 'medium', '600': 'semibold', '700': 'bold', bold: 'bold', '800': 'extrabold', '900': 'black' };
const LH: Record<string, string> = { '1': 'none', '1.25': 'tight', '1.375': 'snug', '1.5': 'normal', '1.625': 'relaxed', '2': 'loose' };
const LS: Record<string, string> = { '-0.05em': 'tighter', '-0.025em': 'tight', '0': 'normal', '0em': 'normal', normal: 'normal', '0.025em': 'wide', '0.05em': 'wider', '0.1em': 'widest' };
const DUR = new Set([0, 75, 100, 150, 200, 300, 500, 700, 1000]);
const SIDES = ['top', 'right', 'bottom', 'left'];

function radius(v: string, o: TwOpts): string | null {
  if (/^(9999px|999px|50rem|100vmax)$/.test(v)) return 'full';
  // 50% makes an ellipse, rounded-full makes a pill: only the same on squares.
  if (v === '50%') return o.arbitrary ? '[50%]' : null;
  const r = rem(v);
  if (r !== null) {
    const m: Record<number, string> = o.v4 ? { 0: 'none', 0.125: 'xs', 0.25: 'sm', 0.375: 'md', 0.5: 'lg', 0.75: 'xl', 1: '2xl', 1.5: '3xl', 2: '4xl' } : { 0: 'none', 0.125: 'sm', 0.25: '', 0.375: 'md', 0.5: 'lg', 0.75: 'xl', 1: '2xl', 1.5: '3xl' };
    if (m[r] !== undefined) return m[r];
  }
  return o.arbitrary ? `[${esc(v)}]` : null;
}
const join = (a: string, b: string | null) => (b === null ? null : b === '' ? a : `${a}-${b}`);

function box(prefix: 'p' | 'm', v: string, o: TwOpts): string[] | null {
  const p = splitTop(v, ' ').filter(Boolean);
  if (p.length < 1 || p.length > 4) return null;
  const [t, r = t, b = t, l = r] = p;
  const f = (s: string, x: string) => sized(prefix + s, x, o, prefix === 'm' ? { auto: 'auto' } : {});
  const set = t === r && r === b && b === l ? [f('', t)] : [...(t === b ? [f('y', t)] : [f('t', t), f('b', b)]), ...(l === r ? [f('x', r)] : [f('r', r), f('l', l)])];
  return set.every((x) => x !== null) ? (set as string[]) : null;
}
function borderWidth(side: string, v: string, o: TwOpts): string | null {
  const base = 'border' + (side ? '-' + side : '');
  const r = rem(v);
  if (r === null) return o.arbitrary ? `${base}-[${esc(v)}]` : null;
  const px = r * 16;
  if (px === 1) return base;
  if ([0, 2, 4, 8].includes(px) || (o.v4 && Number.isInteger(px))) return `${base}-${px}`;
  return o.arbitrary ? `${base}-[${esc(v)}]` : null;
}

export function twClasses(d: Decl, o: TwOpts): string[] | null {
  const { prop } = d;
  const v = d.value;
  const lv = v.toLowerCase();
  const one = (s: string | null) => (s === null ? null : [s]);
  const arbitrary = () => (o.arbitrary ? [`[${prop}:${esc(v)}]`] : null);
  const hit = EXACT[prop]?.[lv];
  if (hit) return [hit];
  const need = (s: string | null) => (s === null ? arbitrary() : [s]);

  switch (prop) {
    case 'padding':
      return box('p', lv, o) ?? arbitrary();
    case 'margin':
      return box('m', lv, o) ?? arbitrary();
    case 'padding-inline': case 'padding-block': case 'margin-inline': case 'margin-block':
      if (v.includes(' ')) return arbitrary();
      return need(sized(prop[0] + (prop.endsWith('inline') ? 'x' : 'y'), lv, o, prop[0] === 'm' ? { auto: 'auto' } : {}));
    case 'gap': {
      const p = splitTop(lv, ' ').filter(Boolean);
      if (p.length === 1) return one(sized('gap', p[0], o));
      const r = [sized('gap-y', p[0], o), sized('gap-x', p[1], o)];
      return r.every(Boolean) ? (r as string[]) : null;
    }
    case 'row-gap': return one(sized('gap-y', lv, o));
    case 'column-gap': return one(sized('gap-x', lv, o));
    case 'width': return one(sized('w', lv, o, SIZE('w')));
    case 'height': return one(sized('h', lv, o, SIZE('h')));
    case 'min-width': return one(sized('min-w', lv, o, { '100%': 'full', 'min-content': 'min', 'max-content': 'max', 'fit-content': 'fit', auto: o.v4 ? 'auto' : '[auto]' }));
    case 'min-height': return one(sized('min-h', lv, o, { '100%': 'full', '100vh': 'screen', '100dvh': 'dvh', '100svh': 'svh', 'min-content': 'min', 'max-content': 'max', 'fit-content': 'fit' }));
    case 'max-height': return one(sized('max-h', lv, o, { '100%': 'full', '100vh': 'screen', '100dvh': 'dvh', none: 'none', 'min-content': 'min', 'max-content': 'max', 'fit-content': 'fit' }));
    case 'max-width': {
      const r = rem(lv);
      if (r !== null && MAXW[r]) return [`max-w-${MAXW[r]}`];
      return one(sized('max-w', lv, o, { '100%': 'full', none: 'none', '65ch': 'prose', 'min-content': 'min', 'max-content': 'max', 'fit-content': 'fit' }));
    }
    case 'top': case 'right': case 'bottom': case 'left': case 'inset':
      if (v.includes(' ')) return arbitrary();
      return one(sized(prop, lv, o, { auto: 'auto', '100%': 'full', '50%': '1/2', '-50%': '[-50%]' }));
    case 'inset-inline': return v.includes(' ') ? arbitrary() : one(sized('inset-x', lv, o, { auto: 'auto' }));
    case 'inset-block': return v.includes(' ') ? arbitrary() : one(sized('inset-y', lv, o, { auto: 'auto' }));
    case 'z-index':
      if (lv === 'auto') return ['z-auto'];
      if (/^\d+$/.test(lv) && (o.v4 || ['0', '10', '20', '30', '40', '50'].includes(lv))) return [`z-${lv}`];
      if (o.v4 && /^-\d+$/.test(lv)) return [`-z-${lv.slice(1)}`];
      return o.arbitrary ? [`z-[${lv}]`] : null;
    case 'order':
      return /^\d+$/.test(lv) && (o.v4 || (Number(lv) >= 1 && Number(lv) <= 12)) ? [`order-${lv}`] : o.arbitrary ? [`order-[${esc(lv)}]`] : null;
    case 'opacity': {
      const n = lv.endsWith('%') ? parseFloat(lv) : Number(lv) * 100;
      const p = Math.round(n * 100) / 100;
      return Number.isFinite(p) && Number.isInteger(o.v4 ? p : p / 5) ? [`opacity-${p}`] : o.arbitrary ? [`opacity-[${esc(lv)}]`] : null;
    }
    case 'overflow': case 'overflow-x': case 'overflow-y':
      return ['hidden', 'auto', 'scroll', 'visible', 'clip'].includes(lv) ? [`${prop}-${lv}`] : arbitrary();
    case 'cursor': return /^[a-z-]+$/.test(lv) ? [`cursor-${lv}`] : arbitrary();
    case 'overflow-wrap': case 'word-wrap':
      return lv === 'break-word' ? [o.v4 ? 'wrap-break-word' : 'break-words'] : lv === 'anywhere' && o.v4 ? ['wrap-anywhere'] : arbitrary();
    case 'color': return one(color('text', v, o));
    case 'background-color': return one(color('bg', v, o));
    case 'border-color': return v.includes(' ') && !v.includes('(') ? arbitrary() : one(color('border', v, o));
    case 'outline-color': return one(color('outline', v, o));
    case 'fill': return lv === 'none' ? ['fill-none'] : one(color('fill', v, o));
    case 'stroke': return lv === 'none' ? ['stroke-none'] : one(color('stroke', v, o));
    case 'accent-color': return lv === 'auto' ? ['accent-auto'] : one(color('accent', v, o));
    case 'caret-color': return one(color('caret', v, o));
    case 'background':
      if (lv === 'none') return ['bg-none'];
      return isColor(v) || /^var\(--[\w-]+\)$/.test(v) ? one(color('bg', v, o)) : arbitrary();
    case 'background-image': return lv === 'none' ? ['bg-none'] : o.arbitrary ? [`bg-[${esc(v)}]`] : null;
    case 'font-size': {
      const r = rem(lv);
      // Arbitrary sizes keep line-height untouched; named ones also set it, like Tailwind does.
      if (r !== null && FS[r]) return [`text-${FS[r]}`];
      return o.arbitrary ? [`text-[${/^(var|clamp|calc|min|max)\(/.test(lv) ? 'length:' : ''}${esc(v)}]`] : null;
    }
    case 'font-weight': return FW[lv] ? [`font-${FW[lv]}`] : o.arbitrary ? [`font-[${esc(v)}]`] : null;
    case 'font-family':
      if (/monospace/.test(lv)) return ['font-mono'];
      if (/sans-serif|system-ui/.test(lv)) return ['font-sans'];
      if (/serif/.test(lv)) return ['font-serif'];
      return arbitrary();
    case 'line-height': return LH[lv] ? [`leading-${LH[lv]}`] : /^[\d.]+$/.test(lv) ? (o.arbitrary ? [`leading-[${lv}]`] : null) : !o.v4 && !/^leading-([3-9]|10)$/.test(sized('leading', lv, o) ?? '') ? (o.arbitrary ? [`leading-[${esc(lv)}]`] : null) : one(sized('leading', lv, o));
    case 'letter-spacing': {
      const k = lv.replace(/^(-?)\./, '$10.');
      return LS[k] ? [`tracking-${LS[k]}`] : o.arbitrary ? [`tracking-[${esc(v)}]`] : null;
    }
    case 'border-radius': return v.includes(' ') ? arbitrary() : one(join('rounded', radius(lv, o)));
    case 'border-top-left-radius': return one(join('rounded-tl', radius(lv, o)));
    case 'border-top-right-radius': return one(join('rounded-tr', radius(lv, o)));
    case 'border-bottom-left-radius': return one(join('rounded-bl', radius(lv, o)));
    case 'border-bottom-right-radius': return one(join('rounded-br', radius(lv, o)));
    case 'border-width': return v.includes(' ') ? arbitrary() : one(borderWidth('', lv, o));
    case 'border': case 'border-top': case 'border-right': case 'border-bottom': case 'border-left': {
      const side = prop.split('-')[1]?.[0] ?? '';
      if (lv === 'none' || lv === '0') return [`border${side ? '-' + side : ''}-0`];
      const out: (string | null)[] = [];
      let width = false;
      for (const p of splitTop(v, ' ').filter(Boolean)) {
        const l = p.toLowerCase();
        if (rem(l) !== null || /^[\d.]+(em|vw)$/.test(l)) {
          out.unshift(borderWidth(side, l, o));
          width = true;
        } else if (EXACT['border-style'][l]) {
          if (l !== 'solid') out.push(EXACT['border-style'][l]);
        } else out.push(color('border' + (side ? '-' + side : ''), p, o));
      }
      if (!width) out.unshift(borderWidth(side, '3px', o));
      return out.every((x) => x !== null) ? (out as string[]) : arbitrary();
    }
    case 'outline':
      if (lv === 'none' || lv === '0') return [o.v4 && lv === 'none' ? 'outline-none' : lv === '0' ? 'outline-0' : 'outline-none'];
      return arbitrary();
    case 'box-shadow': {
      if (lv === 'none') return ['shadow-none'];
      const k = lv.replace(/\s+/g, '').replace(/rgba?\(0,?0,?0[,/](0?\.\d+)\)/g, '$1').replace(/0?\.(\d+)/g, '.$1');
      const S: Record<string, [string, string]> = {
        '01px2px0.05': ['shadow-sm', 'shadow-xs'],
        '01px3px0.1,01px2px-1px.1': ['shadow', 'shadow-sm'],
        '04px6px-1px.1,02px4px-2px.1': ['shadow-md', 'shadow-md'],
        '010px15px-3px.1,04px6px-4px.1': ['shadow-lg', 'shadow-lg'],
        '020px25px-5px.1,08px10px-6px.1': ['shadow-xl', 'shadow-xl'],
      };
      if (S[k]) return [S[k][o.v4 ? 1 : 0]];
      return o.arbitrary ? [`shadow-[${esc(v)}]`] : null;
    }
    case 'grid-template-columns': case 'grid-template-rows': {
      const p = prop.endsWith('columns') ? 'grid-cols' : 'grid-rows';
      if (lv === 'none') return [`${p}-none`];
      const m = /^repeat\(\s*(\d+)\s*,\s*(?:minmax\(\s*0(?:px)?\s*,\s*1fr\s*\)|1fr)\s*\)$/.exec(lv);
      if (m && (o.v4 || Number(m[1]) <= 12)) return [`${p}-${m[1]}`];
      if (/^1fr( 1fr)*$/.test(lv)) return [`${p}-${lv.split(' ').length}`];
      return o.arbitrary ? [`${p}-[${esc(v)}]`] : null;
    }
    case 'grid-column': case 'grid-row': {
      const p = prop === 'grid-column' ? 'col' : 'row';
      const m = /^span (\d+)( ?\/ ?span \1)?$/.exec(lv);
      if (m) return [`${p}-span-${m[1]}`];
      if (/^1 ?\/ ?-1$/.test(lv)) return [`${p}-span-full`];
      return arbitrary();
    }
    case 'flex-basis': return one(sized('basis', lv, o, { ...FRACTION, auto: 'auto', '100%': 'full' }));
    case 'transition-duration': case 'transition-delay': {
      const ms = /ms$/.test(lv) ? parseFloat(lv) : /s$/.test(lv) ? parseFloat(lv) * 1000 : NaN;
      const p = prop === 'transition-duration' ? 'duration' : 'delay';
      return Number.isFinite(ms) && (o.v4 || DUR.has(ms)) ? [`${p}-${ms}`] : o.arbitrary ? [`${p}-[${esc(v)}]`] : null;
    }
    case 'transition-property': case 'transition': {
      const K: Record<string, string> = { all: 'transition-all', none: 'transition-none', opacity: 'transition-opacity', transform: 'transition-transform', 'box-shadow': 'transition-shadow', color: 'transition-colors', 'background-color': 'transition-colors', background: 'transition-colors', 'border-color': 'transition-colors' };
      if (splitTop(lv, ',').length > 1) return arbitrary();
      const out: string[] = [];
      let times = 0;
      for (const p of splitTop(lv, ' ').filter(Boolean)) {
        if (/^[\d.]+m?s$/.test(p)) {
          const c = twClasses({ prop: times++ ? 'transition-delay' : 'transition-duration', value: p, important: false }, o);
          if (!c) return null;
          out.push(...c);
        } else if (K[p]) out.unshift(K[p]);
        else if (p === 'ease') out.push(o.arbitrary ? 'ease-[ease]' : 'ease-in-out');
        else if (EXACT['transition-timing-function'][p]) out.push(EXACT['transition-timing-function'][p]);
        else if (/^cubic-bezier/.test(p)) out.push(`ease-[${esc(p)}]`);
        else return arbitrary();
      }
      if (!out[0]?.startsWith('transition')) out.unshift('transition-all');
      return out;
    }
    case 'transform': {
      if (lv === 'none') return ['transform-none'];
      const out: string[] = [];
      for (const f of splitTop(lv, ' ').filter(Boolean)) {
        const m = /^(translatex|translatey|translate|rotate|scale)\((.*)\)$/.exec(f);
        if (!m) return arbitrary();
        const a = m[2].split(',').map((x) => x.trim());
        const tr = (ax: string, x: string) => (x === '50%' || x === '-50%' ? `${x[0] === '-' ? '-' : ''}translate-${ax}-1/2` : x === '100%' || x === '-100%' ? `${x[0] === '-' ? '-' : ''}translate-${ax}-full` : sized(`translate-${ax}`, x, o));
        if (m[1] === 'translatex' || m[1] === 'translatey') out.push(tr(m[1].slice(-1), a[0]) ?? '');
        else if (m[1] === 'translate') out.push(tr('x', a[0]) ?? '', ...(a[1] ? [tr('y', a[1]) ?? ''] : []));
        else if (m[1] === 'rotate') {
          const n = /^(-?)(\d+)deg$/.exec(a[0]);
          if (n && (o.v4 || ['0', '1', '2', '3', '6', '12', '45', '90', '180'].includes(n[2]))) out.push(`${n[1]}rotate-${n[2]}`);
          else out.push(o.arbitrary ? `rotate-[${esc(a[0])}]` : '');
        } else {
          const n = Math.round(Number(a[0]) * 1e4) / 100;
          if (a.length > 1 || !Number.isFinite(n)) return arbitrary();
          out.push(n >= 0 && Number.isInteger(n) && (o.v4 || [0, 50, 75, 90, 95, 100, 105, 110, 125, 150].includes(n)) ? `scale-${n}` : o.arbitrary ? `scale-[${a[0]}]` : '');
        }
      }
      return out.every(Boolean) && out.length ? out : null;
    }
    case 'backdrop-filter': case 'filter': {
      const m = /^blur\((.+)\)$/.exec(lv);
      return m && o.arbitrary ? [`${prop === 'filter' ? '' : 'backdrop-'}blur-[${esc(m[1])}]`] : arbitrary();
    }
    case 'content': return o.arbitrary ? [`content-[${esc(v)}]`] : null;
  }
  const side = /^(padding|margin)-(top|right|bottom|left)$/.exec(prop);
  if (side) return one(sized(side[1][0] + side[2][0], lv, o, side[1] === 'margin' ? { auto: 'auto' } : {}));
  const bs = /^border-(top|right|bottom|left)-(width|color)$/.exec(prop);
  if (bs && SIDES.includes(bs[1])) return bs[2] === 'width' ? one(borderWidth(bs[1][0], lv, o)) : one(color(`border-${bs[1][0]}`, v, o));
  return arbitrary();
}
