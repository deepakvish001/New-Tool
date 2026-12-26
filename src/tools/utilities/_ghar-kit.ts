/**
 * Shell shared by the house and farm calculators (sariya, plaster, timber, house cost, khaad, beej):
 * a form that redraws the result, saved entries with a backup file, and one list to send, save or print.
 */
import {
  button, busy, copyText, debounce, downloadBlob, downloadText, fmt, h, money, notice, persisted, pickFiles, readText, row, segmented, select, setChildren, sideLayout, stack, panel, toast, type Child, type SelectOption,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import type { ToolText } from '../../i18n/types';
import { makePdf, type Doc } from '../documents/_docs-studio';
import { drawFlow, flowText, loadFonts, paginate, space, tw, wrap, type Flow, type Surf, type Txt } from '../documents/_docs-draw';
import { waLink } from '../business/_kit-shop-core';
import { pageJpg, printDoc } from '../india/_cards-print';
import { injectStyle } from './_kit';

injectStyle(
  'ghar',
  `
.gh-form{display:flex;flex-direction:column;gap:12px}
.gh-two,.gh-three{display:grid;gap:12px 10px;align-items:start;grid-template-columns:repeat(2,minmax(0,1fr))}
.gh-three{grid-template-columns:repeat(3,minmax(0,1fr))}
.gh-wide{grid-column:1/-1}
.gh-in{position:relative;display:flex;min-width:0}
.gh-in .tk-input{padding-right:var(--unit,13px)}
.gh-in>span{position:absolute;right:12px;top:0;bottom:0;display:flex;align-items:center;color:var(--text-3);font-size:.9rem;pointer-events:none}
.gh-ftin{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:6px}
.gh-ftin .tk-input{padding:0 25px 0 8px}
.gh-ftin .gh-in>span{right:6px;font-size:.8rem}
.gh-form .tk-seg{display:flex}
.gh-form .tk-seg button{flex:1 1 auto;padding-inline:9px}
.gh-card{display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:16px;background:var(--card)}
.gh-cardtop{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:10px;align-items:center}
.gh-cardtop.noart{grid-template-columns:minmax(0,1fr) 44px}
.gh-cardtop svg.gh-art{width:44px;height:44px;color:var(--ink)}
.gh-out{font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
.gh-more{border-radius:16px;background:var(--card);padding:2px 14px}
.gh-more>summary{display:flex;align-items:center;gap:8px;min-height:46px;font-weight:600;list-style:none}
.gh-more>summary::-webkit-details-marker{display:none}
.gh-more>summary::before{content:'';width:8px;height:8px;margin:0 4px 0 2px;border:solid var(--ink);border-width:0 2.4px 2.4px 0;transform:rotate(-45deg);transition:transform .15s}
.gh-more[open]>summary::before{transform:rotate(45deg)}
.gh-more>div{display:flex;flex-direction:column;gap:12px;padding:4px 0 14px}
.gh-more .gh-card{background:var(--surface)}
.tk-panel .gh-more .tk-input,.tk-panel .gh-more .tk-select,.tk-panel .gh-card .tk-input,.tk-panel .gh-card .tk-select{background-color:var(--surface)}
.gh-table{max-height:none}
.gh-table .tk-table td,.gh-table .tk-table th{white-space:normal;vertical-align:top}
.gh-table .tk-table td:not(:first-child),.gh-table .tk-table th:not(:first-child){text-align:right;white-space:nowrap}
.gh-table .tk-table th:not(:first-child){white-space:normal}
.gh-tight .tk-table td:first-child{white-space:nowrap}
.gh-words .tk-table td:not(:first-child),.gh-words .tk-table th:not(:first-child){text-align:left;white-space:normal}
.gh-words .tk-table td:first-child{width:38%}
.gh-table .tk-table tr.sum td{font-weight:700;background:var(--tint-soft)}
.gh-list{white-space:pre-wrap;overflow-wrap:anywhere;padding:14px 16px;border-radius:16px;background:var(--field);line-height:1.5;font-size:.97rem;max-height:420px;overflow:auto}
.gh-pic{display:block;width:100%;height:auto;max-height:300px}
.gh-pic text{fill:var(--text);font:600 13px var(--font)}
.gh-link{font-weight:600}
@media (max-width:700px){
.gh-form .tk-seg button{padding-inline:6px;font-size:.93rem}
.gh-table .tk-table td,.gh-table .tk-table th{padding:9px 7px;font-size:.92rem}
.gh .tk-btn:not(.icon-only){min-height:44px}
#tool-root .gh-card .tk-btn.icon-only{min-width:44px;height:44px}
.gh-link{display:inline-flex;align-items:center;min-height:44px}
.gh-table.tk-table-wrap .tk-table td:first-child{overflow-wrap:break-word}
.gh-tight .gh-table .tk-table td,.gh-tight .gh-table .tk-table th{padding-inline:4px}
}
@media (max-width:400px){
.gh-table .tk-table td,.gh-table .tk-table th{padding-inline:5px;font-size:.88rem}
.gh-tight .gh-table .tk-table td,.gh-tight .gh-table .tk-table th{padding-inline:3px}
.gh-ftin{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
.gh-ftin .tk-input{padding:0 19px 0 6px}
.gh-ftin .gh-in>span{right:4px;font-size:.74rem}
}
@media (max-width:420px){.gh-three{gap:12px 7px}.gh-three .gh-in>span{right:8px;font-size:.84rem}.gh-three .tk-input{padding-left:9px}}
@media (max-width:340px){.gh-card .gh-two,.gh-more .gh-two{grid-template-columns:minmax(0,1fr)}.gh-three{grid-template-columns:repeat(2,minmax(0,1fr))}.gh-form .tk-seg button{padding-inline:4px;font-size:.86rem}.gh-table .tk-table td,.gh-table .tk-table th{padding-inline:3px;font-size:.8rem}}
`,
);

// ---------------------------------------------------------------------------
// Words and numbers
// ---------------------------------------------------------------------------
export type Lang = 'en' | 'hi';
/** Text in one language. '#' in the English key is filled with the values that follow. */
export type T = (en: string, ...values: (string | number)[]) => string;
type Dict = Record<string, string>;
const ONE: Dict = { '# bags': '# bag', '# bags of 40 kg': '# bag of 40 kg', '# pieces': '# piece', '# cubic feet': '# cubic foot', '# metres': '# metre' };
const words = (dict: Dict | null): T => (en, ...values) => {
  let i = 0;
  const s = dict?.[en] ?? (String(values[0]) === '1' ? ONE[en] : undefined) ?? en;
  return values.length ? s.replace(/#/g, () => String(values[i++] ?? '')) : s;
};
/** The words of the page itself: a Hindi page carries its dictionary. */
export function pageWords(): T {
  const el = document.getElementById('tool-dict');
  try {
    return words(el ? JSON.parse(el.textContent!) : null);
  } catch {
    return words(null);
  }
}
export const f = (n: number, max = 2) => fmt(n, max, 'en-IN');
/** Weight or volume with sensible decimals: 0.395, 12.6, 1,066 */
export const g = (n: number) => f(n, Math.abs(n) >= 1000 ? 0 : Math.abs(n) >= 100 ? 1 : Math.abs(n) >= 1 ? 2 : 3);
export const rs = (n: number) => money(Math.round(n), 'INR', 0);
/** Money in an estimate: no false precision. */
export const about = (n: number) => rs(n >= 1e4 ? Math.round(n / 100) * 100 : n);
export const rs2 = (n: number) => (Number.isInteger(n) ? rs(n) : money(n, 'INR'));
/** "1,00,000", "₹ 2.50" and Hindi digits are numbers too. Empty or unreadable is NaN. */
export const num = (s: unknown): number => {
  const t = String(s ?? '').replace(/[₹,\s%]/g, '').replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966));
  return /^\d*\.?\d*$/.test(t) && /\d/.test(t) ? Number(t) : NaN;
};
/** A number above zero, or a message that says what is missing. */
export function need(s: unknown, message: string): number {
  const v = num(s);
  if (!(v > 0)) throw new Error(message);
  if (v > 1e8) throw new Error('One of the numbers is too large. Please check it.');
  return v;
}
/** A number of zero or more; empty counts as `empty`. */
export function opt(s: unknown, message: string, empty = 0): number {
  if (!String(s ?? '').trim()) return empty;
  const v = num(s);
  if (!Number.isFinite(v)) throw new Error(message);
  if (v > 1e8) throw new Error('One of the numbers is too large. Please check it.');
  return v;
}
export const FT = 0.3048;
export const CFT = 35.3146667;
/** Take off float dust before rounding up, so 40.0000000001 bags stay 40. */
export const up = (n: number) => Math.ceil(n - 1e-6);

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
export type St = Record<string, any>;
export interface Rule {
  /** Allowed values of a choice, by field name. */
  oneOf?: Record<string, readonly string[]>;
  /** A blank row for each list. */
  rows?: Record<string, () => St>;
  /** Lists that may have no row at all. */
  empty?: string[];
}
/** Everything is checked against the start values, so old or damaged data can not break the page. */
export function clean(raw: any, start: St, rule: Rule): St {
  const out: St = {};
  for (const [k, v] of Object.entries(start)) {
    const x = raw && typeof raw === 'object' && Object.prototype.hasOwnProperty.call(raw, k) ? raw[k] : undefined;
    if (Array.isArray(v)) {
      const blank = rule.rows?.[k];
      const kept = Array.isArray(x) && blank ? x.filter((r) => r && typeof r === 'object').slice(0, 60).map((r) => clean(r, blank(), rule)) : null;
      out[k] = kept && (kept.length || rule.empty?.includes(k)) ? kept : v.map((r) => ({ ...r }));
    } else if (typeof v === 'boolean') out[k] = typeof x === 'boolean' ? x : v;
    else if (v && typeof v === 'object') out[k] = clean(x, v, rule);
    else {
      const s = typeof x === 'string' ? x.slice(0, 80) : typeof x === 'number' && Number.isFinite(x) ? String(x) : v;
      out[k] = rule.oneOf?.[k] && !rule.oneOf[k].includes(s) ? v : s;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// The list that is sent, saved or printed
// ---------------------------------------------------------------------------
export interface Part {
  head?: string;
  /** Column names; the first is the wide one. */
  cols?: string[];
  rows: string[][];
  /** A line in bold below the rows. */
  sum?: string[];
}
export interface Sheet {
  title: string;
  /** Lines below the title. */
  sub?: string[];
  total?: [string, string];
  /** The total stands above the parts. */
  first?: boolean;
  parts: Part[];
  notes?: string[];
}
export function sheetText(s: Sheet, t: T): string {
  const line = (r: string[]) => {
    const rest = r.slice(1).filter(Boolean);
    return rest.length ? `${r[0]}: ${rest.join(', ')}` : r[0];
  };
  const total = s.total ? ['', `*${s.total[0]}: ${s.total[1]}*`] : [];
  const out = [`*${s.title}*`, ...(s.sub ?? []), ...(s.first ? total : [])];
  for (const p of s.parts) {
    if (!p.rows.length) continue;
    out.push('');
    if (p.head) out.push(`*${p.head}*`);
    out.push(...p.rows.map(line));
    if (p.sum) out.push(`*${line(p.sum)}*`);
  }
  if (!s.first) out.push(...total);
  if (s.notes?.length) out.push('', ...s.notes);
  out.push('', t('Made on Tuloza'));
  return out.join('\n');
}
const INK = '#17303b';
const DEEP = '#0b4536';
const SOFT = '#e4f2ec';
/** `long`: everything on one page as tall as it needs, for a picture. */
export function sheetDoc(s: Sheet, t: T, file: string, long = false): Doc {
  const W = long ? 150 : 210;
  const M = long ? 9 : 16;
  const w = W - 2 * M;
  const base: Txt = { z: 10.5, c: INK };
  const flow: Flow[] = [];
  const putTotal = () => {
    if (!s.total) return;
    flow.push(space(6));
    flow.push({ h: 15, d: (q, x, y) => {
      q.rect(x, y, w, 14, { fill: SOFT, r: 3 });
      q.text(s.total![0], x + 5, y + 9, { z: 13, b: true, c: DEEP, max: w * 0.45 });
      q.text(s.total![1], x + w - 5, y + 9.4, { z: 17, b: true, c: DEEP, al: 'r', max: w * 0.48 });
    } });
  };
  if (s.first) putTotal();
  for (const p of s.parts) {
    if (!p.rows.length) continue;
    flow.push(space(4));
    if (p.head) flow.push({ h: 8.5, keep: true, d: (q, x, y) => void q.text(p.head!, x, y + 6, { z: 12.5, b: true, c: DEEP, max: w }) });
    const n = Math.max(1, ...p.rows.map((r) => r.length), p.cols?.length ?? 0);
    // The value columns are as wide as they need, the name gets the rest.
    const widths = Array.from({ length: n - 1 }, (_, i) => {
      const cells = [...p.rows, ...(p.sum ? [p.sum] : [])].map((r) => tw(r[i + 1] ?? '', { ...base, b: true }));
      return Math.max(12, tw(p.cols?.[i + 1] ?? '', { z: 9, b: true }), ...cells) + 4;
    });
    const k = Math.min(1, (w * 0.7) / Math.max(1, widths.reduce((a, b) => a + b, 0)));
    const cw = widths.map((x) => x * k);
    const first = w - cw.reduce((a, b) => a + b, 0);
    const cells = (q: Surf, r: string[], x: number, y: number, o: Txt) => {
      let right = x + first;
      cw.forEach((c, i) => {
        right += c;
        if (r[i + 1]) q.text(r[i + 1], right - 1, y, { ...o, al: 'r', max: c - 2 });
      });
    };
    if (p.cols)
      flow.push({ h: 7, keep: true, d: (q, x, y) => {
        q.rect(x, y, w, 6.6, { fill: SOFT });
        q.text(p.cols![0], x + 1.5, y + 4.7, { z: 9, b: true, c: DEEP, max: first - 3 });
        cells(q, p.cols!, x, y + 4.7, { z: 9, b: true, c: DEEP });
      } });
    const put = (r: string[], b: boolean) => {
      const o = { ...base, b };
      const lines = wrap(r[0], first - 4, o);
      const hh = Math.max(1, lines.length) * 4.8 + 2.4;
      flow.push({ h: hh, d: (q, x, y) => {
        if (b) q.rect(x, y, w, hh, { fill: SOFT });
        lines.forEach((l, i) => q.text(l, x + 1.5, y + 4.7 + i * 4.8, o));
        cells(q, r, x, y + 4.7, o);
        q.line(x, y + hh, x + w, y + hh, '#d5e0e5', 0.15);
      } });
    };
    p.rows.forEach((r) => put(r, false));
    if (p.sum) put(p.sum, true);
  }
  if (!s.first) putTotal();
  if (s.notes?.length) {
    flow.push(space(5));
    for (const x of s.notes) flow.push(...flowText(x, w, { z: 9, c: '#4a5f69' }), space(1.4));
  }
  const sub = (s.sub ?? []).flatMap((x) => wrap(x, w, { z: 10.5 }));
  const headH = 21 + sub.length * 5;
  const H = long ? headH + 6 + flow.reduce((a, b) => a + b.h, 0) + 14 : 297;
  const parts = paginate(flow, headH + 2, 16, long ? H : H - 16);
  const pages = parts.map((page, i) => (q: Surf) => {
    if (!i) {
      q.rect(0, 0, W, headH - 3, { fill: SOFT });
      q.text(s.title, M, 12.5, { z: 17, b: true, c: DEEP, max: w });
      sub.forEach((x, j) => q.text(x, M, 18.6 + j * 5, { z: 10.5, c: INK }));
    }
    drawFlow(q, page, M);
    q.text(t('Made on Tuloza'), M, H - 6, { z: 8, c: '#6a7d86' });
    if (parts.length > 1) q.text(`${i + 1}/${parts.length}`, W - M, H - 6, { z: 8, c: '#6a7d86', al: 'r' });
  });
  return { w: W, h: H, file, pages };
}

// ---------------------------------------------------------------------------
// Form parts
// ---------------------------------------------------------------------------
export interface Ctx {
  s: St;
  /** Words of the page. */
  t: T;
  /** Work out the result again. */
  calc(): void;
  /** Draw the form again, after a choice that changes which fields there are. */
  rebuild(): void;
  open: Set<string>;
}
type FieldOpts = { /** Name for screen readers when there is no label. */ aria?: string; hint?: Child; unit?: string; wide?: boolean; text?: boolean; placeholder?: string };
/** One line for a number (or words), bound to o[key]. */
export function box(c: Ctx, o: St, key: string, label: string, x: FieldOpts = {}): HTMLElement {
  const el = h('input', { class: 'tk-input', type: 'text', inputmode: x.text ? undefined : 'decimal', autocomplete: 'off', maxlength: x.text ? 60 : 14, placeholder: x.placeholder, dataset: { k: key }, 'data-no-translate': x.text ? '' : undefined }) as HTMLInputElement;
  el.value = o[key] ?? '';
  el.addEventListener('input', () => {
    o[key] = el.value;
    c.calc();
  });
  const unit = x.unit ? c.t(x.unit) : '';
  return h('label', { class: `tk-field${x.wide ? ' gh-wide' : ''}` }, h('span', { class: 'tk-label' }, label), h('div', { class: 'gh-in', style: unit ? `--unit:${18 + unit.length * 8}px` : undefined }, el, unit ? h('span', null, unit) : null), x.hint ? h('span', { class: 'tk-hint' }, x.hint) : null);
}
/** A choice from a list, bound to o[key]. `then` runs before the form is drawn again. */
export function pick(c: Ctx, o: St, key: string, label: string, options: SelectOption[], x: FieldOpts & { then?: () => void; stay?: boolean } = {}): HTMLElement {
  const el = select(options, { value: o[key], attrs: { dataset: { k: key }, 'aria-label': label || x.aria }, onChange: (v) => {
    o[key] = v;
    x.then?.();
    if (x.stay) c.calc();
    else c.rebuild();
  } });
  return h('label', { class: `tk-field${x.wide ? ' gh-wide' : ''}` }, label ? h('span', { class: 'tk-label' }, label) : null, el, x.hint ? h('span', { class: 'tk-hint' }, x.hint) : null);
}
/** The same as buttons side by side, for two to four short words. */
export function choose(c: Ctx, o: St, key: string, label: string, options: SelectOption[], x: FieldOpts & { then?: (was: string) => void } = {}): HTMLElement {
  const el = segmented(options, { value: o[key], onChange: (v) => {
    const was = o[key];
    o[key] = v;
    x.then?.(was);
    c.rebuild();
  } });
  el.dataset.k = key;
  el.setAttribute('aria-label', label);
  return h('div', { class: `tk-field${x.wide ? ' gh-wide' : ''}` }, label ? h('span', { class: 'tk-label' }, label) : null, el, x.hint ? h('span', { class: 'tk-hint' }, x.hint) : null);
}
export function tick(c: Ctx, o: St, key: string, label: string): HTMLElement {
  const el = h('input', { type: 'checkbox', checked: !!o[key], dataset: { k: key } }) as HTMLInputElement;
  el.addEventListener('change', () => {
    o[key] = el.checked;
    c.rebuild();
  });
  return h('label', { class: 'tk-check gh-wide' }, el, h('span', null, label));
}
export type LenUnit = 'ft' | 'm';
/** A length: two boxes for feet and inches (key and key_in), or one for metres. */
export function len(c: Ctx, o: St, key: string, label: string, unit: LenUnit, x: FieldOpts = {}): HTMLElement {
  if (unit === 'm') return box(c, o, key, label, { ...x, unit: 'm' });
  const one = (k: string, u: string, name: string) => {
    const el = h('input', { class: 'tk-input', type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: 9, 'aria-label': name, dataset: { k } }) as HTMLInputElement;
    el.value = o[k] ?? '';
    el.addEventListener('input', () => {
      o[k] = el.value;
      c.calc();
    });
    return h('div', { class: 'gh-in' }, el, h('span', null, c.t(u)));
  };
  return h('div', { class: `tk-field${x.wide ? ' gh-wide' : ''}`, role: 'group', 'aria-label': label }, h('span', { class: 'tk-label' }, label), h('div', { class: 'gh-ftin' }, one(key, 'ft', `${c.t(label)}, ${c.t('ft')}`), one(`${key}_in`, 'in', `${c.t(label)}, ${c.t('in')}`)), x.hint ? h('span', { class: 'tk-hint' }, x.hint) : null);
}
/** The length in metres. */
export function metres(o: St, key: string, unit: LenUnit, message: string): number {
  if (unit === 'm') return need(o[key], message);
  const a = opt(o[key], message);
  const b = opt(o[`${key}_in`], message);
  if (!(a + b > 0)) throw new Error(message);
  return a * FT + (b * FT) / 12;
}
const short = (n: number, d: number) => String(Number(n.toFixed(d)));
/** Keep the size when the unit changes. */
export function swapLen(o: St, keys: string[], to: LenUnit) {
  for (const k of keys) {
    const a = num(o[k]);
    const b = num(o[`${k}_in`]);
    if (!Number.isFinite(a) && !Number.isFinite(b)) continue;
    if (to === 'm') {
      const m = (a || 0) * FT + ((b || 0) * FT) / 12;
      // Quarter inches come from a size in metres: 39 ft 4.5 in is 12 m again, not 12.002 m.
      const cm = Math.round(m * 100) / 100;
      o[k] = short((b || 0) % 1 && cm && Math.abs(m - cm) < 0.0032 ? cm : m, 3);
      o[`${k}_in`] = '';
    } else {
      const inches = Math.round((a / FT) * 12 * 4) / 4;
      o[k] = String(Math.floor(inches / 12));
      o[`${k}_in`] = inches % 12 ? short(inches % 12, 2) : '';
    }
  }
}
/** A number in another unit as text. Whole numbers come back whole: 120 to 48.56 and back to 120. */
export function conv(v: number, k: number): string {
  const y = v * k;
  const r = Math.round(y);
  return String(r > 0 && Math.abs(y - r) <= Math.max(0.03, y * 1e-4) ? r : Number(y.toFixed(y < 1 ? 4 : 2)));
}
/** 3.2004 metres as 10 ft 6 in, or 3.2 m */
export function showLen(m: number, unit: LenUnit, t: T): string {
  if (unit === 'm') return t('# m', f(m, 3));
  const inches = Math.round((m / FT) * 12 * 4) / 4;
  const ft = Math.floor(inches / 12);
  const rest = Math.round((inches - ft * 12) * 100) / 100;
  return rest ? (ft ? t('# ft # in', f(ft, 0), f(rest)) : t('# in', f(rest))) : t('# ft', f(ft, 0));
}
export const UNITS: SelectOption[] = [{ value: 'ft', label: 'Feet and inches' }, { value: 'm', label: 'Metres' }];

/** A part of the form that opens; it stays as it was when the form is drawn again. */
export function more(c: Ctx, id: string, title: string, ...children: Child[]): HTMLElement {
  const el = h('details', { class: 'gh-more', open: c.open.has(id) }, h('summary', null, title), h('div', null, ...children)) as HTMLDetailsElement;
  el.addEventListener('toggle', () => (el.open ? c.open.add(id) : c.open.delete(id)));
  return el;
}
/** Editable list: one card for each row, with a button to add and to remove. */
export function cards(c: Ctx, list: St[], o: { add: string; blank: () => St; art?: (r: St) => Child; head: (r: St, i: number) => Child; body: (r: St, i: number) => Child[]; min?: number }): HTMLElement {
  return h(
    'div',
    { class: 'tk-col', style: 'gap:10px' },
    list.map((r, i) =>
      h(
        'div',
        { class: 'gh-card', role: 'group', 'aria-label': `Row ${i + 1}` },
        h('div', { class: `gh-cardtop${o.art ? '' : ' noart'}` }, o.art?.(r), o.head(r, i), button('', { icon: 'trash', variant: 'ghost', title: 'Remove', disabled: list.length <= (o.min ?? 1), onClick: () => {
          list.splice(i, 1);
          c.rebuild();
        } })),
        o.body(r, i),
      ),
    ),
    h('div', { class: 'tk-row' }, button(o.add, { icon: 'plus', onClick: () => {
      if (list.length >= 60) return toast(c.t('60 rows are the most that fit here.'), 'error');
      list.push(o.blank());
      c.rebuild();
    } })),
  );
}
export const two = (...x: Child[]) => h('div', { class: 'gh-two' }, ...x);
export const three = (...x: Child[]) => h('div', { class: 'gh-three' }, ...x);
export const hint = (...x: Child[]) => h('div', { class: 'tk-hint' }, ...x);
/** Table whose numbers stand on the right. The last row can be a total. */
export function grid(heads: string[], rows: string[][], sum?: string[]): HTMLElement {
  return h('div', { class: 'tk-table-wrap gh-table' }, h('table', { class: 'tk-table' }, h('thead', null, h('tr', null, heads.map((x) => h('th', null, x)))), h('tbody', null, rows.map((r) => h('tr', null, r.map((x) => h('td', null, x)))), sum ? h('tr', { class: 'sum' }, sum.map((x) => h('td', null, x))) : null)));
}
/** Link to another tool in the language of the page. */
export const toolLink = (slug: string, label: string, hindiPage = false) => h('a', { class: 'gh-link', href: `${hindiPage && document.documentElement.lang === 'hi' ? '/hi' : ''}/tools/${slug}/` }, label);

// ---------------------------------------------------------------------------
// The tool
// ---------------------------------------------------------------------------
export interface View {
  form: Child[];
  /** The result. Throws an Error with a readable message when something is missing. */
  result(): Child[];
  sheet(t: T): Sheet;
  /** Panels under both columns. `side` keeps them up to date and does not depend on the form being complete. */
  below?: Child[];
  side?(): void;
}
export function ghar(o: { slug: string; file: string; start: () => St; rule: Rule; hi: () => Promise<{ default: ToolText }>; view: (c: Ctx) => View }): ToolMount {
  return (root) => {
    const store = persisted<any>(o.slug, null);
    const t = pageWords();
    // Empty means the language of the page, until the visitor chooses one.
    const read = (raw: any) => clean(raw, { ...o.start(), listName: '', listLang: '' }, { ...o.rule, oneOf: { ...o.rule.oneOf, listLang: ['', 'en', 'hi'] } });
    const langOf = () => s.listLang || (document.documentElement.lang === 'hi' ? 'hi' : 'en');
    let s = read(store.get());
    const form = h('div', { class: 'gh-form' });
    const out = h('div', { class: 'tk-col' });
    const below = h('div', { class: 'tk-col' });
    // Saved at once, so that a quick reload or Back loses nothing; the sum follows a moment later.
    const c: Ctx = { s, t, calc: () => (store.set(s), soon()), rebuild, open: new Set() };
    let view: View;
    let ok = false;

    // ----- the list -----
    let hindi: T | null = null;
    const inWords = async (l: string): Promise<T> => {
      if (l === 'en') return words(null);
      hindi ??= words((await o.hi()).default.ui);
      return hindi;
    };
    const sheet = async (): Promise<[Sheet, T]> => {
      draw();
      if (!ok) throw new Error('Correct the form first.');
      const T2 = await inWords(langOf());
      const x = view.sheet(T2);
      const name = s.listName.trim();
      return [name ? { ...x, sub: [name, ...(x.sub ?? [])] } : x, T2];
    };
    const say = (e: any) => toast(t(e?.message ?? String(e)), 'error', 4000);
    const act = (label: string, ic: string, fn: () => Promise<unknown>) => {
      const b: HTMLButtonElement = button(label, { icon: ic, onClick: () => busy(b, fn).catch(say) });
      return b;
    };
    const doc = async (long = false) => {
      const [x, T2] = await sheet();
      await loadFonts();
      return sheetDoc(x, T2, o.file, long);
    };
    const preview = h('div', { class: 'gh-list', 'data-no-translate': '', tabindex: 0 });
    const text = async () => sheetText(...(await sheet()));
    let turn = 0;
    const showList = async () => {
      const my = ++turn;
      if (!ok) return;
      try {
        const x = await inWords(langOf());
        if (my !== turn) return;
        const sh = view.sheet(x);
        preview.textContent = sheetText(s.listName.trim() ? { ...sh, sub: [s.listName.trim(), ...(sh.sub ?? [])] } : sh, x);
      } catch (e) {
        say(e);
      }
    };
    const shareBox = h('div');
    const share = () =>
      panel(
        'Send, save or print',
        h(
          'div',
          { class: 'tk-col gh-form' },
          box(c, s, 'listName', 'Name on the list (optional)', { text: true }),
          h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Language of the list'), segmented([{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' }], { value: langOf(), onChange: (v) => {
            s.listLang = v;
            store.set(s);
            void showList();
          } })),
          preview,
          row(
            button('WhatsApp', { icon: 'phone', variant: 'primary', title: 'Opens WhatsApp with the list ready. You press send.', onClick: () => {
              // The window has to open in the same moment as the tap, before any waiting.
              const m = ok && preview.textContent;
              if (m) window.open(waLink('', m), '_blank', 'noopener');
              else toast(t('Correct the form first.'), 'error');
            } }),
            act('Copy the list', 'copy', async () => {
              await copyText(await text());
              toast('List copied');
            }),
            act('Download PDF', 'file-text', async () => downloadBlob(makePdf(await doc()), `${o.file}.pdf`)),
            act('Picture', 'image', async () => downloadBlob(await pageJpg(await doc(true), 0, 200), `${o.file}.jpg`)),
            act('Print', 'printer', async () => printDoc(await doc())),
          ),
          hint('In the PDF, Hindi words and the rupee sign are drawn as pictures: they print well but can not be searched or copied.'),
        ),
      );

    // ----- saved entries -----
    const backup = () =>
      h(
        'details',
        { class: 'gh-more', style: 'background:var(--surface)' },
        h('summary', null, 'Saved entries and backup'),
        h(
          'div',
          null,
          hint('What you type is saved only in this browser on this device. Clearing the browser data deletes it, so save a backup file if you want to keep it or move it to another phone.'),
          row(
            button('Save a backup file', { icon: 'download', onClick: () => downloadText(JSON.stringify({ app: 'tuloza', tool: o.slug, version: 1, savedAt: new Date().toISOString(), data: s }, null, 1), `${o.file}-backup.json`, 'application/json') }),
            button('Open a backup file', { icon: 'folder-open', onClick: async () => {
              const [file] = await pickFiles('.json,application/json');
              if (!file) return;
              try {
                if (file.size > 2e6) throw new Error('This is not a backup of this tool.');
                let j: any;
                try {
                  j = JSON.parse(await readText(file));
                } catch {
                  throw new Error('This is not a readable backup file.');
                }
                if (j?.app !== 'tuloza' || j.tool !== o.slug || !j.data) throw new Error('This is not a backup of this tool.');
                if (j.version !== 1) throw new Error('This backup comes from a newer version of this tool. Reload the page and try again.');
                fill(j.data);
                toast('Backup opened');
              } catch (e) {
                say(e);
              }
            } }),
            button('Start again', { icon: 'rotate-ccw', onClick: () => {
              if (!confirm('Delete what you typed and go back to the example?')) return;
              fill(null);
            } }),
          ),
        ),
      );
    function fill(raw: any) {
      s = read(raw);
      c.s = s;
      c.open.clear();
      setChildren(shareBox, share());
      rebuild();
    }

    function draw() {
      store.set(s);
      try {
        view.side?.();
      } catch {
        /* its own fields say what is wrong */
      }
      try {
        const x = view.result();
        ok = true;
        setChildren(out, x);
      } catch (e: any) {
        ok = false;
        setChildren(out, notice(t(e?.message ?? String(e)), 'warn'));
      }
      shareBox.hidden = !ok;
      void showList();
    }
    const soon = debounce(draw, 90);
    function rebuild() {
      const at = document.activeElement as HTMLElement | null;
      const held = at && form.contains(at) ? at.closest<HTMLElement>('[data-k]') : null;
      const same = (k: string) => [...form.querySelectorAll<HTMLElement>(`[data-k="${k}"]`)];
      const k = held?.dataset.k;
      const i = held && k ? same(k).indexOf(held) : -1;
      view = o.view(c);
      setChildren(form, view.form);
      setChildren(below, view.below ?? []);
      if (k && i >= 0) {
        const next = same(k)[i];
        (next?.matches('input,select') ? next : next?.querySelector<HTMLElement>('[aria-pressed=true]'))?.focus({ preventScroll: true });
      }
      draw();
    }
    setChildren(shareBox, share());
    const wrapEl = stack(sideLayout(h('div', { class: 'tk-col' }, form), h('div', { class: 'tk-col' }, out, shareBox)), below, backup());
    wrapEl.classList.add('gh');
    root.append(wrapEl);
    rebuild();
  };
}

/** Print-size drawing made of lines and words; colours follow the theme. */
const NS = 'http://www.w3.org/2000/svg';
export function svg(tag: string, attrs: Record<string, string | number | undefined> = {}, ...kids: (Node | string | null | false)[]): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) el.setAttribute(k, String(v));
  for (const k of kids) if (k) el.append(k);
  return el;
}
