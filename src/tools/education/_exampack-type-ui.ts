/** Pieces shared by the typing test and the dictation tool: keyboard on the screen, marked text, list of mistakes, graph. */
import { h, setChildren, table, type Child } from '../../lib/ui';
import { WHY, type Compared, type Step } from './_exampack-compare';
import { keyOf, rowsOf, type LayoutId } from './_exampack-type-keys';

let styled = false;
export function typeStyle() {
  if (styled) return;
  styled = true;
  document.head.append(h('style', null, `
.xt [hidden]{display:none!important}
.xt-kb{display:flex;flex-direction:column;gap:4px;user-select:none;-webkit-user-select:none}
.xt-kb>div{display:flex;gap:4px}
.xt-key{position:relative;flex:1 1 0;min-width:0;min-height:50px;padding:3px 1px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);font:600 1.02rem/1.25 var(--font);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:manipulation;overflow:hidden}
.xt-key small{font-size:.8rem;font-weight:500;color:var(--text-2);line-height:1.25}
.xt-key em{position:absolute;left:4px;top:1px;font:500 .62rem/1.3 var(--mono);color:var(--text-3);font-style:normal}
.xt-key.next{background:var(--pick);color:var(--pick-ink);border-color:transparent}
.xt-key.next small,.xt-key.next em{color:inherit}
.xt-key.on{background:var(--tint)}
.xt-key.wide{flex-grow:1.7;font-size:.88rem;color:var(--text-2)}
.xt-key.space{flex-grow:7}
.xt-key.next.wide{color:var(--pick-ink)}
.xt-text{max-height:13.4em;overflow:auto;padding:12px 14px;border-radius:var(--radius);background:var(--surface-2);font-size:1.16rem;line-height:1.75;overflow-wrap:anywhere;user-select:none;-webkit-user-select:none;position:relative}
.xt-text[lang=en]{line-height:1.6}
.xt-text span.now{background:var(--pick);color:var(--pick-ink);border-radius:6px;box-shadow:0 0 0 3px var(--pick)}
.xt-text span.ok{color:var(--text-3)}
.xt-text span.bad{color:var(--danger);text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px}
.xt-in{font-size:1.16rem;line-height:1.65;min-height:8.4em}
.xt-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}
.xt-clock{font:700 1.9rem/1 var(--display);font-variant-numeric:tabular-nums;color:var(--ink);min-width:3.3em}
.xt-rev{font-size:1.1rem;line-height:2;overflow-wrap:anywhere;max-height:26em;overflow:auto;padding:10px 14px;border-radius:var(--radius);background:var(--surface-2)}
.xt-rev mark{padding:1px 6px;border-radius:7px;color:var(--text)}
.xt-rev mark.full{background:var(--danger-soft)}
.xt-rev mark.half{background:var(--warning-soft)}
.xt-rev mark del{color:var(--danger);text-decoration-thickness:2px}
.xt-rev mark.half del{color:var(--warning)}
.xt-rev mark b{color:var(--success);font-weight:650}
.xt-leg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:.92rem;color:var(--text-2)}
.xt-graph{width:100%;max-width:760px;height:auto;display:block}
@media (max-width:860px){.xt .tk-btn.sm{min-height:44px}}
@media (max-width:700px){.xt-kb>div{gap:2px}.xt-kb{gap:3px}.xt-key{min-height:46px;border-radius:6px;font-size:.92rem;padding:2px 0}.xt-key small{font-size:.68rem}.xt-key em{display:none}.xt-key.wide{font-size:.74rem;flex-grow:1.4}.xt-text{max-height:9.6em;font-size:1.06rem}.xt-in{font-size:1.06rem;min-height:5.4em}}
`));
}

export interface Board {
  el: HTMLElement;
  /** Show which key comes next: a key character, 'back', or null for none. */
  next(c: string | null): void;
  destroy(): void;
}
const show = (s: string) => (/^[\u0900-\u0903\u093a-\u094f\u0962\u0963]/.test(s) ? '◌' + s : s);
export function board(layout: LayoutId, o: { press: (c: string) => void; back: () => void }): Board {
  let shift = false;
  const keys = new Map<string, HTMLElement>();
  const stay = (e: Event) => e.preventDefault(); // the caret stays in the text box
  const raw: Record<string, [string, string]> = {};
  const setShift = (v: boolean) => {
    shift = v;
    for (const s of shifts) s.classList.toggle('on', v);
  };
  const special = (cls: string, label: string, name: string, fn: () => void) => h('button', { type: 'button', class: 'xt-key ' + cls, tabIndex: -1, 'aria-label': name, onMousedown: stay, onClick: fn }, label);
  const shifts = [special('wide', 'Shift', 'Shift', () => setShift(!shift)), special('wide', 'Shift', 'Shift', () => setShift(!shift))];
  const back = special('wide', '⌫', 'Backspace', o.back);
  const US = rowsOf('system');
  const rows = rowsOf(layout).map((r, ri) => {
    const els: HTMLElement[] = r.map(([code, a, b, cap], i) => {
      raw[code] = [cap, US[ri][i][2]];
      const letters = layout === 'system' && /^[a-z]$/.test(a);
      const el = h('button', { type: 'button', class: 'xt-key', tabIndex: -1, 'data-no-translate': '', onMousedown: stay, onClick: () => {
        o.press(raw[code][shift ? 1 : 0]);
        if (shift) setShift(false);
      } }, layout === 'system' ? null : h('em', null, cap.toUpperCase()), letters ? h('span', null, a.toUpperCase()) : [h('small', null, show(b)), h('span', null, show(a))]);
      keys.set(code, el);
      return el;
    });
    if (ri === 0) els.push(back);
    if (ri === 3) (els.unshift(shifts[0]), els.push(shifts[1]));
    return h('div', null, els);
  });
  const space = special('space', '', 'Space', () => o.press(' '));
  keys.set('Space', space);
  const el = h('div', { class: 'xt-kb', lang: layout === 'system' ? 'en' : 'hi' }, rows, h('div', null, space));
  const down = (e: KeyboardEvent) => e.key === 'Shift' && setShift(e.type === 'keydown');
  document.addEventListener('keydown', down);
  document.addEventListener('keyup', down);
  let lit: HTMLElement[] = [];
  return {
    el,
    next(c) {
      lit.forEach((x) => x.classList.remove('next'));
      lit = [];
      if (c === 'back') lit = [back];
      else if (c) {
        const k = keyOf(c);
        if (k) lit = [keys.get(k.code)!, ...(k.shift ? [shifts[/^(Key[QWERTASDFGZXCVB]|Digit[1-5]|Backquote)$/.test(k.code) ? 1 : 0]] : [])].filter(Boolean);
      }
      lit.forEach((x) => x.classList.add('next'));
    },
    destroy() {
      document.removeEventListener('keydown', down);
      document.removeEventListener('keyup', down);
    },
  };
}

/** The whole text with every mistake marked. */
export function review(c: Compared, lang: string): HTMLElement {
  const part = (s: Step): Child => {
    if (s.why === 'ok') return s.ref + ' ';
    const cls = s.cost === 2 ? 'full' : 'half';
    return [h('mark', { class: cls, title: WHY[s.why] }, s.typed ? h('del', null, s.typed) : null, s.typed && s.ref ? ' ' : null, s.ref ? h('b', null, s.ref) : null), ' '];
  };
  // Neighbouring right words are one text, so a long test stays light.
  const out: Child[] = [];
  let run = '';
  for (const s of c.steps) {
    if (s.why === 'ok') run += s.ref + ' ';
    else {
      if (run) out.push(run);
      run = '';
      out.push(part(s));
    }
  }
  if (run) out.push(run);
  return h('div', { class: 'tk-col', style: 'gap:8px' },
    h('div', { class: 'xt-leg' }, h('span', null, h('mark', { style: 'background:var(--danger-soft);color:inherit;border-radius:6px;padding:1px 8px' }, 'Full mistake')), h('span', null, h('mark', { style: 'background:var(--warning-soft);color:inherit;border-radius:6px;padding:1px 8px' }, 'Half mistake')), h('span', null, 'Struck out: what you typed. Green: what is right.')),
    h('div', { class: 'xt-rev', lang, 'data-no-translate': '' }, out));
}
/** Count of every kind of mistake. */
export function kinds(c: Compared): HTMLElement | null {
  const m = new Map<string, { n: number; cost: number; ex: string[] }>();
  for (const s of c.steps) {
    if (s.why === 'ok') continue;
    const x = m.get(s.why) ?? { n: 0, cost: s.cost, ex: [] };
    x.n++;
    if (x.ex.length < 3) x.ex.push(s.typed && s.ref ? `${s.typed} → ${s.ref}` : s.typed || s.ref);
    m.set(s.why, x);
  }
  if (!m.size) return null;
  return table(['Mistake', 'Counts as', 'How many', 'Examples'], [...m].sort((a, b) => b[1].n - a[1].n).map(([k, x]) => [WHY[k as keyof typeof WHY], x.cost === 2 ? 'Full' : 'Half', x.n, h('span', { 'data-no-translate': '' }, x.ex.join(', '))]));
}

export interface Dot {
  /** Time in milliseconds. */
  at: number;
  v: number;
  /** Second line, such as the error percent. */
  e: number;
}
/** Net speed of the last tests as a line. The numbers stand at the points, so colour is not needed to read it. */
export function graph(dots: Dot[], goal: number, label: string): HTMLElement {
  // Drawn for the width of the screen, so the numbers stay readable on a phone.
  const W = innerWidth < 700 ? 340 : 640;
  const H = 190;
  const L = 34;
  const list = dots.slice(innerWidth < 700 ? -8 : -20);
  const max = Math.max(10, goal, ...list.map((d) => d.v)) * 1.18;
  const X = (i: number) => (list.length < 2 ? W / 2 : L + 14 + (i * (W - L - 34)) / (list.length - 1));
  const Y = (v: number) => H - 24 - (v / max) * (H - 44);
  const S = 'http://www.w3.org/2000/svg';
  const n = (tag: string, a: Record<string, string | number>, t?: string) => {
    const el = document.createElementNS(S, tag);
    for (const [k, v] of Object.entries(a)) el.setAttribute(k, String(v));
    if (t !== undefined) el.textContent = t;
    return el;
  };
  const svg = n('svg', { viewBox: `0 0 ${W} ${H}`, class: 'xt-graph', role: 'img', 'aria-label': label });
  const step = [1, 2, 5, 10, 20, 25, 50].find((s) => max / s <= 5) ?? 100;
  for (let v = 0; v <= max; v += step) svg.append(n('line', { x1: L, x2: W, y1: Y(v), y2: Y(v), stroke: 'var(--border)', 'stroke-width': 1 }), n('text', { x: L - 6, y: Y(v) + 4, 'text-anchor': 'end', 'font-size': 12, fill: 'var(--text-3)' }, String(v)));
  if (goal > 0) svg.append(n('line', { x1: L, x2: W, y1: Y(goal), y2: Y(goal), stroke: 'var(--text-2)', 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }));
  svg.append(n('polyline', { points: list.map((d, i) => `${X(i)},${Y(d.v)}`).join(' '), fill: 'none', stroke: 'var(--cat)', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
  list.forEach((d, i) => svg.append(n('circle', { cx: X(i), cy: Y(d.v), r: 4.5, fill: 'var(--cat)' }), n('text', { x: X(i), y: Y(d.v) - 10, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 600, fill: 'var(--text)' }, String(Math.round(d.v)))));
  svg.append(n('text', { x: X(0), y: H - 5, 'text-anchor': list.length < 2 ? 'middle' : 'start', 'font-size': 12, fill: 'var(--text-3)' }, new Date(list[0].at).toLocaleDateString(document.documentElement.lang.startsWith('hi') ? 'hi-IN' : 'en-GB', { day: 'numeric', month: 'short' })));
  if (list.length > 1) svg.append(n('text', { x: W, y: H - 5, 'text-anchor': 'end', 'font-size': 12, fill: 'var(--text-3)' }, new Date(list[list.length - 1].at).toLocaleDateString(document.documentElement.lang.startsWith('hi') ? 'hi-IN' : 'en-GB', { day: 'numeric', month: 'short' })));
  const box = h('div', { 'data-no-translate': '' });
  setChildren(box, svg as unknown as HTMLElement);
  return box;
}
export const clock = (s: number) => {
  const t = Math.max(0, Math.ceil(s - 1e-6));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
