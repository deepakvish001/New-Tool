/** Random generators: numbers, colors, names, spin-the-wheel picker, dice & coins. All use crypto randomness. */
import { generatorTool } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, stack, panel, button, textarea, checkbox, setChildren, copyText, toast, numberInput, field, segmented, select, persisted, fmt, notice } from '../../lib/ui';
import { injectStyle } from './_kit';
import { NAME_SETS } from './_names';

/** Uniform random integer in [0, n) without modulo bias. */
export function randInt(n: number): number {
  if (!(n > 0) || !Number.isFinite(n)) return 0;
  if (n <= 2 ** 32) {
    const lim = Math.floor(2 ** 32 / n) * n;
    const buf = new Uint32Array(1);
    for (;;) {
      crypto.getRandomValues(buf);
      if (buf[0] < lim) return buf[0] % n;
    }
  }
  // larger ranges: combine two 32-bit values (53-bit precision)
  const buf = new Uint32Array(2);
  for (;;) {
    crypto.getRandomValues(buf);
    const x = (buf[0] * 2 ** 21 + (buf[1] >>> 11)) / 2 ** 53;
    const v = Math.floor(x * n);
    if (v < n) return v;
  }
}
const pick = <T,>(a: T[]) => a[randInt(a.length)];
function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

injectStyle(
  'random',
  `
.ub-swatches{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}
.ub-sw{all:unset;cursor:pointer;border-radius:12px;overflow:hidden;border:1px solid var(--border);background:var(--surface);display:flex;flex-direction:column}
.ub-sw span:first-child{height:84px;display:block}
.ub-sw span:last-child{padding:7px 9px;font-family:var(--mono);font-size:.8rem;color:var(--text-2)}
.ub-sw:hover{box-shadow:var(--shadow)}
.ub-bignum{font-size:clamp(3rem,10vw,5.5rem);font-weight:800;text-align:center;font-variant-numeric:tabular-nums;color:var(--accent);letter-spacing:-.03em;padding:8px 0}
.ub-wheelwrap{position:relative;width:min(460px,100%);margin:0 auto}
.ub-wheelwrap canvas{width:100%;height:auto;display:block}
.ub-pointer{position:absolute;left:50%;top:-4px;transform:translateX(-50%);width:0;height:0;border-left:16px solid transparent;border-right:16px solid transparent;border-top:30px solid var(--text);filter:drop-shadow(0 2px 2px rgba(0,0,0,.3))}
.ub-winner{text-align:center;font-size:1.6rem;font-weight:800;min-height:2.2rem;color:var(--accent)}
.ub-dice{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;padding:10px 0}
.ub-die{width:74px;height:74px;border-radius:16px;background:var(--surface);border:2px solid var(--border-strong);display:flex;align-items:center;justify-content:center;font-size:1.7rem;font-weight:800;box-shadow:var(--shadow-sm);font-variant-numeric:tabular-nums}
.ub-die.rolling{animation:ub-shake .12s linear infinite}
.ub-die svg{width:60px;height:60px}
.ub-coin{width:96px;height:96px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1rem;background:radial-gradient(circle at 35% 30%,#fde68a,#f59e0b 60%,#b45309);color:#451a03;border:3px solid #b45309;box-shadow:var(--shadow)}
.ub-coin.rolling{animation:ub-flip .25s linear infinite}
@keyframes ub-shake{0%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}100%{transform:rotate(-8deg)}}
@keyframes ub-flip{0%{transform:scaleX(1)}50%{transform:scaleX(.1)}100%{transform:scaleX(1)}}
`,
);

// ---------------------------------------------------------------------------
const randomNumber = generatorTool({
  options: [
    { key: 'min', label: 'Minimum', type: 'number', default: 1, width: 'sm' },
    { key: 'max', label: 'Maximum', type: 'number', default: 100, width: 'sm' },
    { key: 'count', label: 'How many', type: 'number', default: 1, min: 1, max: 10000 },
    { key: 'decimals', label: 'Decimal places', type: 'number', default: 0, min: 0, max: 10 },
    { key: 'unique', label: 'No repeats', type: 'checkbox', default: false },
    { key: 'sort', label: 'Order', type: 'segmented', options: [{ value: 'none', label: 'As drawn' }, { value: 'asc', label: 'Ascending' }, { value: 'desc', label: 'Descending' }], default: 'none' },
    { key: 'sep', label: 'Separator', type: 'select', options: [{ value: '\n', label: 'New line' }, { value: ', ', label: 'Comma' }, { value: ' ', label: 'Space' }], default: '\n' },
  ],
  regenerate: true,
  filename: 'random-numbers.txt',
  generate: (o) => {
    const d = Math.max(0, Math.min(10, Math.floor(o.decimals) || 0));
    const k = Math.pow(10, d);
    if (!Number.isFinite(o.min) || !Number.isFinite(o.max)) throw new Error('Enter a minimum and maximum.');
    const lo = Math.ceil(Math.min(o.min, o.max) * k);
    const hi = Math.floor(Math.max(o.min, o.max) * k);
    const span = hi - lo + 1;
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || !Number.isFinite(span) || span > 2 ** 53) throw new Error('The range is too large.');
    if (span < 1) throw new Error('The range is too small for the chosen decimal places.');
    const count = Math.max(1, Math.min(10000, Math.floor(o.count) || 1));
    let vals: number[] = [];
    if (o.unique) {
      if (count > span) throw new Error(`Only ${fmt(span)} different values exist in this range, so ${fmt(count)} unique numbers are impossible.`);
      if (span <= 200000 && count > span / 4) vals = shuffle(Array.from({ length: span }, (_, i) => lo + i)).slice(0, count);
      else {
        const seen = new Set<number>();
        while (seen.size < count) seen.add(lo + randInt(span));
        vals = [...seen];
      }
    } else for (let i = 0; i < count; i++) vals.push(lo + randInt(span));
    if (o.sort === 'asc') vals.sort((a, b) => a - b);
    if (o.sort === 'desc') vals.sort((a, b) => b - a);
    const nums = vals.map((v) => (v / k).toFixed(d));
    const sum = vals.reduce((a, b) => a + b, 0) / k;
    return {
      text: nums.join(o.sep),
      element: count === 1 ? h('div', { class: 'ub-bignum' }, nums[0]) : undefined,
      stats: count > 1 ? [{ label: 'Count', value: count }, { label: 'Sum', value: fmt(sum, d) }, { label: 'Average', value: fmt(sum / count, 4) }] : undefined,
    };
  },
});

// ---------------------------------------------------------------------------
function hslToRgb(hh: number, s: number, l: number): [number, number, number] {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + hh / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}
const hex = (rgb: number[]) => '#' + rgb.map((x) => x.toString(16).padStart(2, '0')).join('');
const between = (a: number, b: number) => a + randInt(b - a + 1);
const randomColor = generatorTool({
  options: [
    { key: 'count', label: 'How many', type: 'number', default: 8, min: 1, max: 60 },
    {
      key: 'mode',
      label: 'Style',
      type: 'select',
      options: [
        { value: 'any', label: 'Any color' },
        { value: 'pastel', label: 'Pastel' },
        { value: 'vivid', label: 'Vivid' },
        { value: 'dark', label: 'Dark' },
        { value: 'light', label: 'Light' },
        { value: 'warm', label: 'Warm' },
        { value: 'cool', label: 'Cool' },
        { value: 'gray', label: 'Grayscale' },
        { value: 'harmony', label: 'Harmonious palette' },
      ],
      default: 'any',
    },
    { key: 'format', label: 'Format', type: 'segmented', options: [{ value: 'hex', label: 'HEX' }, { value: 'rgb', label: 'RGB' }, { value: 'hsl', label: 'HSL' }], default: 'hex' },
  ],
  regenerate: true,
  filename: 'random-colors.txt',
  generate: (o) => {
    const n = Math.max(1, Math.min(60, Math.floor(o.count) || 1));
    const base = randInt(360);
    const cols = Array.from({ length: n }, (_, i) => {
      let hh = randInt(360);
      let s = between(0, 100);
      let l = between(0, 100);
      switch (o.mode) {
        case 'pastel':
          s = between(55, 90);
          l = between(78, 90);
          break;
        case 'vivid':
          s = between(80, 100);
          l = between(45, 58);
          break;
        case 'dark':
          s = between(30, 80);
          l = between(12, 30);
          break;
        case 'light':
          s = between(30, 80);
          l = between(80, 94);
          break;
        case 'warm':
          hh = (between(-30, 60) + 360) % 360;
          s = between(60, 95);
          l = between(40, 65);
          break;
        case 'cool':
          hh = between(160, 280);
          s = between(45, 90);
          l = between(35, 65);
          break;
        case 'gray':
          s = 0;
          l = between(5, 95);
          break;
        case 'harmony':
          hh = (base + Math.round((i * 360) / n) + between(-8, 8) + 360) % 360;
          s = between(55, 75);
          l = between(50, 65);
          break;
        default:
          s = between(25, 100);
          l = between(20, 85);
      }
      const rgb = hslToRgb(hh, s, l);
      const text = o.format === 'rgb' ? `rgb(${rgb.join(', ')})` : o.format === 'hsl' ? `hsl(${hh}, ${s}%, ${l}%)` : hex(rgb);
      return { hex: hex(rgb), text };
    });
    const grid = h(
      'div',
      { class: 'ub-swatches' },
      cols.map((c) =>
        h(
          'button',
          { type: 'button', class: 'ub-sw', title: 'Click to copy', onClick: async () => (await copyText(c.text), toast(`Copied ${c.text}`)) },
          h('span', { style: `background:${c.hex}` }),
          h('span', null, c.text),
        ),
      ),
    );
    return { text: cols.map((c) => c.text).join('\n'), element: grid };
  },
});

// ---------------------------------------------------------------------------
const randomName = generatorTool({
  options: [
    { key: 'culture', label: 'Origin', type: 'select', options: [{ value: 'mix', label: 'Mixed (all)' }, ...Object.entries(NAME_SETS).map(([k, v]) => ({ value: k, label: v.label }))], default: 'mix' },
    { key: 'gender', label: 'Gender', type: 'segmented', options: [{ value: 'any', label: 'Any' }, { value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }], default: 'any' },
    { key: 'part', label: 'Name parts', type: 'segmented', options: [{ value: 'full', label: 'Full name' }, { value: 'first', label: 'First only' }, { value: 'last', label: 'Last only' }], default: 'full' },
    { key: 'count', label: 'How many', type: 'number', default: 10, min: 1, max: 1000 },
    { key: 'unique', label: 'No duplicates', type: 'checkbox', default: true },
  ],
  regenerate: true,
  filename: 'random-names.txt',
  generate: (o) => {
    const keys = o.culture === 'mix' ? Object.keys(NAME_SETS) : [o.culture];
    const n = Math.max(1, Math.min(1000, Math.floor(o.count) || 1));
    const out = new Set<string>();
    const list: string[] = [];
    let guard = 0;
    while (list.length < n && guard++ < n * 50) {
      const set = NAME_SETS[pick(keys)];
      const g = o.gender === 'any' ? (randInt(2) ? 'male' : 'female') : o.gender;
      const first = pick(set[g as 'male' | 'female'].split(' '));
      const last = pick(set.last.split(' ')).replace('_', ' ');
      const name = o.part === 'first' ? first : o.part === 'last' ? last : `${first} ${last}`;
      if (o.unique && out.has(name)) continue;
      out.add(name);
      list.push(name);
    }
    return {
      text: list.join('\n'),
      stats: list.length < n ? [{ label: 'Note', value: `Only ${list.length} unique names available for these settings` }] : undefined,
    };
  },
});

// ---------------------------------------------------------------------------
const WHEEL_COLORS = ['#6d5efc', '#f59e0b', '#10b981', '#ef4444', '#0ea5e9', '#ec4899', '#84cc16', '#a855f7', '#14b8a6', '#f97316', '#3b82f6', '#e11d48'];
const picker: ToolMount = (root, ctx) => {
  const store = persisted('random-picker', { items: 'Asha\nBen\nChen\nDiego\nElif\nFatima\nGeorge\nHiro', remove: false });
  const st = store.get();
  const ta = textarea({ value: st.items, rows: 12, placeholder: 'One entry per line' });
  const remove = checkbox('Remove the winner after each spin', { checked: st.remove, onChange: (v) => ((st.remove = v), store.set(st)) });
  const canvas = document.createElement('canvas');
  canvas.width = 920;
  canvas.height = 920;
  const winnerEl = h('div', { class: 'ub-winner', 'aria-live': 'polite' }, ' ');
  const countEl = h('div', { class: 'tk-hint' });
  const drawCount = numberInput({ value: 3, min: 1 });
  const drawOut = h('div');
  const historyEl = h('div', { class: 'tk-hint' });
  const winners: string[] = [];
  let angle = 0;
  let spinning = false;
  let raf = 0;
  const items = () => ta.value.split('\n').map((s) => s.trim()).filter(Boolean);

  function draw() {
    const list = items();
    const g = canvas.getContext('2d')!;
    const W = canvas.width;
    const R = W / 2 - 10;
    g.clearRect(0, 0, W, W);
    g.save();
    g.translate(W / 2, W / 2);
    if (!list.length) {
      g.fillStyle = '#e5e7eb';
      g.beginPath();
      g.arc(0, 0, R, 0, Math.PI * 2);
      g.fill();
      g.restore();
      return;
    }
    const seg = (Math.PI * 2) / list.length;
    g.rotate(angle);
    list.forEach((name, i) => {
      const a0 = -Math.PI / 2 + i * seg;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, R, a0, a0 + seg);
      g.closePath();
      g.fillStyle = WHEEL_COLORS[(list.length % WHEEL_COLORS.length === 1 && i === list.length - 1 ? i + 1 : i) % WHEEL_COLORS.length];
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,.7)';
      g.lineWidth = 2;
      g.stroke();
      g.save();
      g.rotate(a0 + seg / 2);
      g.textAlign = 'right';
      g.textBaseline = 'middle';
      g.fillStyle = '#ffffff';
      const fs = Math.max(14, Math.min(42, (seg * R) / 2.2, 520 / Math.max(6, name.length)));
      g.font = `700 ${fs}px Inter, system-ui, sans-serif`;
      const label = name.length > 26 ? name.slice(0, 25) + '…' : name;
      g.fillText(label, R - 24, 0, R * 0.78);
      g.restore();
    });
    g.restore();
    g.beginPath();
    g.arc(W / 2, W / 2, 46, 0, Math.PI * 2);
    g.fillStyle = '#ffffff';
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = '#15151c';
    g.stroke();
    countEl.textContent = `${list.length} entr${list.length === 1 ? 'y' : 'ies'}`;
  }

  function spin() {
    const list = items();
    if (list.length < 2) return toast('Add at least two entries', 'error');
    if (spinning) return;
    spinning = true;
    spinBtn.disabled = true;
    winnerEl.textContent = ' ';
    const n = list.length;
    const seg = (Math.PI * 2) / n;
    const win = randInt(n);
    const frac = 0.15 + (randInt(1000) / 1000) * 0.7;
    const targetMod = (Math.PI * 2 - (win + frac) * seg) % (Math.PI * 2);
    const start = angle;
    const startMod = ((start % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const turns = 5 + randInt(3);
    let delta = targetMod - startMod;
    if (delta < 0) delta += Math.PI * 2;
    const total = turns * Math.PI * 2 + delta;
    const dur = 4200 + randInt(1200);
    const t0 = performance.now();
    const ease = (t: number) => 1 - Math.pow(1 - t, 4);
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      angle = start + total * ease(t);
      draw();
      if (t < 1) raf = requestAnimationFrame(step);
      else {
        spinning = false;
        spinBtn.disabled = false;
        const winner = list[win];
        winnerEl.textContent = `${winner}!`;
        winners.unshift(winner);
        historyEl.textContent = 'Previous winners: ' + winners.slice(0, 12).join(', ');
        if (st.remove) {
          const arr = ta.value.split('\n');
          const idx = arr.findIndex((s) => s.trim() === winner);
          if (idx >= 0) arr.splice(idx, 1);
          ta.value = arr.join('\n');
          st.items = ta.value;
          store.set(st);
          setTimeout(draw, 900);
        }
      }
    };
    raf = requestAnimationFrame(step);
  }
  const spinBtn = button('Spin the wheel', { variant: 'primary', size: 'lg', icon: 'refresh-cw', onClick: spin });
  canvas.addEventListener('click', spin);
  canvas.style.cursor = 'pointer';
  ta.addEventListener('input', () => {
    st.items = ta.value;
    store.set(st);
    if (!spinning) draw();
  });
  const shuffleBtn = button('Shuffle list', {
    size: 'sm',
    variant: 'ghost',
    icon: 'shuffle',
    onClick: () => {
      ta.value = shuffle(items()).join('\n');
      st.items = ta.value;
      store.set(st);
      draw();
    },
  });
  const drawBtn = button('Draw', {
    size: 'sm',
    onClick: () => {
      const list = items();
      const k = Math.min(list.length, Math.max(1, Math.floor(Number(drawCount.value)) || 1));
      if (!list.length) return;
      const picked = shuffle([...list]).slice(0, k);
      setChildren(drawOut, h('ol', { style: 'margin:6px 0 0;padding-left:22px' }, picked.map((p) => h('li', null, p))));
    },
  });
  ctx.signal.addEventListener('abort', () => cancelAnimationFrame(raf));
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side' },
        h(
          'div',
          { class: 'tk-col' },
          panel({ title: 'Entries', actions: [shuffleBtn] }, ta, countEl, remove),
          panel('Draw several at once', h('div', { class: 'tk-row' }, h('div', { style: 'width:90px' }, drawCount), drawBtn), drawOut),
        ),
        panel(null, h('div', { class: 'tk-col', style: 'gap:14px' }, h('div', { class: 'ub-wheelwrap' }, h('div', { class: 'ub-pointer' }), canvas), winnerEl, h('div', { class: 'tk-row', style: 'justify-content:center' }, spinBtn), historyEl)),
      ),
    ),
  );
  draw();
  return () => cancelAnimationFrame(raf);
};

// ---------------------------------------------------------------------------
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};
function d6Face(v: number): HTMLElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.innerHTML = PIPS[v].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" style="fill:var(--text)"/>`).join('');
  return svg as unknown as HTMLElement;
}
const dice: ToolMount = (root, ctx) => {
  const mode = segmented(
    [
      { value: 'dice', label: 'Dice' },
      { value: 'coin', label: 'Coin flip' },
    ],
    { value: 'dice', onChange: () => sync() },
  );
  const countIn = numberInput({ value: 2, min: 1, max: 30 });
  const sidesSel = select(
    [4, 6, 8, 10, 12, 20, 100].map((s) => ({ value: String(s), label: `d${s}` })),
    { value: '6' },
  );
  const modIn = numberInput({ value: 0 });
  const diceOpts = h('div', { class: 'tk-options' }, field('Number of dice', countIn), field('Sides', sidesSel), field('Modifier (+/−)', modIn));
  const coinCount = numberInput({ value: 1, min: 1, max: 100 });
  const coinOpts = h('div', { class: 'tk-options' }, field('Number of coins', coinCount));
  const stage = h('div', { class: 'ub-dice' });
  const total = h('div', { class: 'ub-winner' }, ' ');
  const detail = h('div', { class: 'tk-hint', style: 'text-align:center' });
  const hist = h('div', { class: 'tk-col', style: 'gap:4px;font-size:.86rem' });
  const history: string[] = [];
  let anim: ReturnType<typeof setInterval> | undefined;
  function sync() {
    diceOpts.hidden = mode.value !== 'dice';
    coinOpts.hidden = mode.value !== 'coin';
    setChildren(stage);
    total.textContent = ' ';
    detail.textContent = '';
  }
  function face(v: number, sides: number) {
    return sides === 6 ? d6Face(v) : String(v);
  }
  function roll() {
    clearInterval(anim);
    const isCoin = mode.value === 'coin';
    const n = Math.max(1, Math.min(isCoin ? 100 : 30, Math.floor(Number(isCoin ? coinCount.value : countIn.value)) || 1));
    const sides = Number(sidesSel.value);
    const results = Array.from({ length: n }, () => (isCoin ? randInt(2) : 1 + randInt(sides)));
    const els = results.map(() => h('div', { class: isCoin ? 'ub-coin rolling' : 'ub-die rolling' }));
    setChildren(stage, els);
    total.textContent = ' ';
    let ticks = 0;
    anim = setInterval(() => {
      ticks++;
      els.forEach((el) => setChildren(el, isCoin ? (randInt(2) ? 'HEADS' : 'TAILS') : face(1 + randInt(sides), sides)));
      if (ticks > 6) {
        clearInterval(anim);
        els.forEach((el, i) => {
          el.classList.remove('rolling');
          setChildren(el, isCoin ? (results[i] ? 'HEADS' : 'TAILS') : face(results[i], sides));
        });
        if (isCoin) {
          const heads = results.filter(Boolean).length;
          total.textContent = n === 1 ? (heads ? 'Heads' : 'Tails') : `${heads} heads, ${n - heads} tails`;
          detail.textContent = n > 1 ? `${fmt((heads / n) * 100, 1)}% heads` : '';
          history.unshift(total.textContent);
        } else {
          const mod = Math.round(Number(modIn.value) || 0);
          const sum = results.reduce((a, b) => a + b, 0) + mod;
          total.textContent = `Total: ${sum}`;
          detail.textContent = `${n}d${sides}${mod ? (mod > 0 ? '+' : '') + mod : ''} → ${results.join(' + ')}${mod ? ` ${mod > 0 ? '+' : '−'} ${Math.abs(mod)}` : ''} · highest ${Math.max(...results)}, lowest ${Math.min(...results)}`;
          history.unshift(`${n}d${sides}${mod ? (mod > 0 ? '+' : '') + mod : ''}: ${results.join(', ')} = ${sum}`);
        }
        setChildren(hist, history.slice(0, 15).map((x) => h('div', null, x)));
      }
    }, 70);
  }
  ctx.signal.addEventListener('abort', () => clearInterval(anim));
  const rollBtn = button('Roll', { variant: 'primary', size: 'lg', icon: 'dice-5', onClick: roll });
  const quick = h(
    'div',
    { class: 'tk-row' },
    h('span', { class: 'tk-hint' }, 'Quick:'),
    ['1d6', '2d6', '1d20', '3d6', '4d6', '1d100', '2d10'].map((q) =>
      button(q, {
        size: 'sm',
        variant: 'ghost',
        onClick: () => {
          const [c, s] = q.split('d');
          mode.value = 'dice';
          sync();
          countIn.value = c;
          sidesSel.value = s;
          modIn.value = '0';
          roll();
        },
      }),
    ),
  );
  root.append(
    stack(
      panel(null, h('div', { class: 'tk-col' }, mode, diceOpts, coinOpts, quick)),
      panel(null, h('div', { class: 'tk-col', style: 'gap:12px' }, stage, total, detail, h('div', { class: 'tk-row', style: 'justify-content:center' }, rollBtn))),
      panel('History', hist, notice('Results use your browser’s cryptographic random generator, so every roll is fair.', 'info')),
    ),
  );
  sync();
  roll();
};

export default {
  'random-number': randomNumber,
  'random-color': randomColor,
  'random-name': randomName,
  'random-picker': picker,
  'dice-roller': dice,
};
