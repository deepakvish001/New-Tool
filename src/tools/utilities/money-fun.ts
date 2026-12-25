/** Chance, scoring and reaction tools. */
import type { ToolMount } from '../types';
import { fmt, h, stack, panel, notice, statGrid, setChildren, input, numberInput, textarea, segmented, select, field, persisted, button, copyButton, toast, checkbox, downloadButton, toggleFullscreen } from '../../lib/ui';
import { dataTable, todayISO, isoDate, parseISODate, injectStyle, PALETTE } from './_kit';
import { daysBetween, pad } from './_time';
import { randInt, num, svg } from './_money-ui';

injectStyle(
  'money-fun',
  `
.mf-coin{width:150px;height:150px;border-radius:50%;margin:10px auto;display:grid;place-items:center;font-weight:800;font-size:1.35rem;color:#5b3d00;background:radial-gradient(circle at 35% 30%,#ffe9a3,#f0b429 60%,#c98a12);border:6px solid #d79a1c;box-shadow:var(--shadow);-webkit-user-select:none;user-select:none;cursor:pointer}
.mf-coin.t{color:#33384a;background:radial-gradient(circle at 35% 30%,#fff,#c9ced8 60%,#98a0ae);border-color:#a9b0bd}
.mf-coin.spin{animation:mf-spin .7s ease-out}
@keyframes mf-spin{0%{transform:rotateY(0)}50%{transform:rotateY(900deg) scale(1.15)}100%{transform:rotateY(1800deg)}}
.mf-pad{width:100%;min-height:260px;border:0;border-radius:var(--radius-lg);font:inherit;font-weight:700;font-size:1.4rem;cursor:pointer;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;touch-action:manipulation;-webkit-user-select:none;user-select:none;color:#fff;background:#4b5bd6;padding:16px;text-align:center}
.mf-pad small{font-weight:500;font-size:.95rem;opacity:.95}
.mf-pad.wait{background:#c43131}
.mf-pad.go{background:#15803d}
.mf-count{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px;border:1px solid var(--border);border-radius:var(--radius)}
.mf-count .n{font-size:2.2rem;font-weight:800;min-width:90px;text-align:center;font-variant-numeric:tabular-nums}
.mf-big{min-width:64px;height:56px;border-radius:14px;border:1px solid var(--border);background:var(--accent);color:var(--accent-ink);font-size:1.6rem;font-weight:700;cursor:pointer;touch-action:manipulation}
.mf-big.minus{background:var(--surface-2);color:var(--text)}
.mf-score{flex:1 1 220px;border-radius:var(--radius-lg);border:1px solid var(--border);background:var(--surface-2);padding:14px;text-align:center;display:flex;flex-direction:column;gap:10px}
.mf-score .n{font-size:clamp(3.5rem,14vw,6.5rem);line-height:1;font-weight:800;font-variant-numeric:tabular-nums}
.mf-chess{width:100%;min-height:150px;border-radius:var(--radius-lg);border:2px solid var(--border);background:var(--surface-2);color:var(--text);font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;touch-action:manipulation}
.mf-chess .n{font-size:clamp(2.6rem,11vw,5rem);font-weight:800;font-variant-numeric:tabular-nums;line-height:1}
.mf-chess.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.mf-chess.out{background:var(--danger);color:#fff;border-color:var(--danger)}
.mf-ball{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-weight:750;font-size:1.1rem;background:var(--accent);color:var(--accent-ink)}
.mf-ball.b{background:#f59e0b;color:#3b2500}
@media (prefers-reduced-motion:reduce){.mf-coin.spin{animation:none}}
`,
);

// ---------------------------------------------------------------------------
const coin: ToolMount = (root) => {
  const a = input({ value: 'Heads', onInput: () => render() });
  const b = input({ value: 'Tails', onInput: () => render() });
  const n = numberInput({ value: 1, min: 1, max: 10000, step: 1 });
  let seq: number[] = [];
  let last = 0;
  const face = h('div', { class: 'mf-coin', role: 'button', tabindex: 0, 'aria-label': 'Flip the coin' }, 'Heads');
  const out = h('div', { style: 'text-align:center;font-size:1.3rem;font-weight:700', 'aria-live': 'polite' }, 'Tap the coin');
  const box = h('div', { class: 'tk-col' });
  const nm = (x: number) => (x ? b.value || 'Tails' : a.value || 'Heads').slice(0, 40);
  function render() {
    face.textContent = nm(last).slice(0, 10);
    face.classList.toggle('t', last === 1);
    const heads = seq.filter((x) => !x).length;
    let best = 0;
    let run = 0;
    seq.forEach((x, i) => {
      run = i && x === seq[i - 1] ? run + 1 : 1;
      best = Math.max(best, run);
    });
    setChildren(
      box,
      seq.length
        ? [
            statGrid([
              { label: nm(0), value: fmt(heads), hint: `${fmt((heads / seq.length) * 100, 1)}%` },
              { label: nm(1), value: fmt(seq.length - heads), hint: `${fmt(((seq.length - heads) / seq.length) * 100, 1)}%` },
              { label: 'Total flips', value: fmt(seq.length) },
              { label: 'Longest streak', value: fmt(best) },
            ]),
            h('div', { class: 'tk-hint', style: 'overflow-wrap:anywhere' }, 'Latest: ', seq.slice(-60).reverse().map(nm).join(' · ')),
          ]
        : h('div', { class: 'tk-hint' }, 'No flips yet.'),
    );
  }
  function flip() {
    const k = Math.min(10000, Math.max(1, Math.round(Number(n.value) || 1)));
    const res = Array.from({ length: k }, () => randInt(0, 1));
    seq = [...seq, ...res].slice(-100000);
    last = res[res.length - 1];
    face.classList.remove('spin');
    void face.offsetWidth;
    face.classList.add('spin');
    const hd = res.filter((x) => !x).length;
    out.textContent = k === 1 ? nm(last) : `${fmt(hd)} × ${nm(0)}, ${fmt(k - hd)} × ${nm(1)}`;
    render();
  }
  face.addEventListener('click', flip);
  face.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      flip();
    }
  });
  root.append(
    stack(
      panel(null, face, out, h('div', { class: 'tk-row', style: 'justify-content:center;margin-top:14px' }, button('Flip', { variant: 'primary', size: 'lg', icon: 'refresh-cw', onClick: flip }))),
      panel({ title: 'Results', actions: [button('Reset', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: () => { seq = []; out.textContent = 'Tap the coin'; render(); } })] }, box),
      panel('Options', h('div', { class: 'tk-options' }, field('Side one', a), field('Side two', b), field('Coins per flip', n, 'Up to 10,000'))),
    ),
  );
  render();
};

// ---------------------------------------------------------------------------
const wheel: ToolMount = (root) => {
  const PRE: Record<string, string> = { yn: 'Yes\nNo', ynm: 'Yes\nNo\nMaybe', ynx: 'Yes\nNo\nYes\nNo\nYes\nNo\nYes\nNo', custom: 'Pizza\nBiryani\nNoodles\nBurger' };
  const store = persisted('money-wheel', { mode: 'yn', custom: PRE.custom });
  let mode = PRE[store.get()?.mode] ? store.get().mode : 'yn';
  const q = input({ placeholder: 'Your question (optional)' });
  const ta = textarea({ rows: 6, value: String(store.get()?.custom ?? PRE.custom), onInput: () => { store.set({ mode, custom: ta.value }); draw(); } });
  const taField = field('Choices, one per line', ta);
  const holder = h('div', { style: 'position:relative;width:min(100%,360px);margin:0 auto' });
  const out = h('div', { style: 'text-align:center;font-size:1.8rem;font-weight:800;min-height:2.4rem;overflow-wrap:anywhere', 'aria-live': 'polite' });
  const log = h('div', { class: 'tk-hint' });
  const hist: string[] = [];
  let angle = 0;
  let busy = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const items = () => (mode === 'custom' ? ta.value : PRE[mode]).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 60);
  let disc: SVGElement | null = null;
  function draw() {
    // A redraw replaces the wheel, so a running spin no longer has a result.
    clearTimeout(timer);
    busy = false;
    out.textContent = '';
    taField.hidden = mode !== 'custom';
    const it = items();
    spinBtn.disabled = it.length < 2;
    if (it.length < 2) {
      disc = null;
      return setChildren(holder, notice('Add at least two choices.', 'warn'));
    }
    const s = svg('svg', { viewBox: '-105 -110 210 215', width: '100%', role: 'img', 'aria-label': 'Decision wheel' });
    disc = svg('g', { style: `transform:rotate(${angle}deg);transform-origin:0 0` });
    const A = (2 * Math.PI) / it.length;
    const pos: Record<string, string> = { Yes: '#15803d', No: '#c43131', Maybe: '#b45309' };
    it.forEach((t, i) => {
      const a0 = i * A - Math.PI / 2;
      const a1 = a0 + A;
      const p = (a: number, r: number) => `${(Math.cos(a) * r).toFixed(3)},${(Math.sin(a) * r).toFixed(3)}`;
      const pal = PALETTE[i % PALETTE.length === 0 && i === it.length - 1 ? 1 : i % PALETTE.length];
      disc!.append(svg('path', { d: `M0,0 L${p(a0, 100)} A100,100 0 ${A > Math.PI ? 1 : 0} 1 ${p(a1, 100)} Z`, style: `fill:${mode === 'custom' ? pal : pos[t] ?? pal};stroke:var(--surface);stroke-width:1.5` }));
      const mid = (a0 + a1) / 2;
      disc!.append(svg('text', { x: 92, y: 0, 'text-anchor': 'end', 'dominant-baseline': 'central', transform: `rotate(${(mid * 180) / Math.PI})`, style: `fill:#fff;font-weight:700;font-size:${Math.max(5, Math.min(18, 170 / it.length + 4))}px` }, t.length > 14 ? t.slice(0, 13) + '…' : t));
    });
    s.append(disc, svg('circle', { r: 11, style: 'fill:var(--surface);stroke:var(--border)' }), svg('path', { d: 'M-9,-109 L9,-109 L0,-90 Z', style: 'fill:var(--text)' }));
    setChildren(holder, s);
  }
  function spin() {
    const it = items();
    if (busy || !disc || it.length < 2) return;
    busy = true;
    const k = randInt(0, it.length - 1);
    const seg = 360 / it.length;
    const within = (randInt(10, 90) / 100) * seg;
    const want = (360 - (k * seg + within)) % 360;
    const cur0 = ((angle % 360) + 360) % 360;
    angle += 360 * 6 + ((want - cur0 + 360) % 360);
    const slow = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 3600;
    disc.style.transition = `transform ${slow}ms cubic-bezier(.12,.75,.15,1)`;
    disc.style.transform = `rotate(${angle}deg)`;
    out.textContent = '…';
    timer = setTimeout(() => {
      busy = false;
      out.textContent = it[k];
      hist.unshift((q.value.trim() ? q.value.trim() + ' → ' : '') + it[k]);
      log.textContent = 'Last results: ' + hist.slice(0, 10).join(' · ');
    }, slow + 50);
  }
  const spinBtn = button('Spin', { variant: 'primary', size: 'lg', icon: 'refresh-cw', onClick: spin });
  root.append(
    stack(
      panel(
        'Wheel',
        h('div', { class: 'tk-col' },
          segmented([{ value: 'yn', label: 'Yes / No' }, { value: 'ynm', label: 'With maybe' }, { value: 'ynx', label: '8 slices' }, { value: 'custom', label: 'My choices' }], { value: mode, onChange: (v) => { mode = v; angle = 0; store.set({ mode, custom: ta.value }); draw(); } }),
          q, taField, holder, out, h('div', { class: 'tk-row', style: 'justify-content:center' }, spinBtn), log),
      ),
    ),
  );
  draw();
};

// ---------------------------------------------------------------------------
type Gen = { list: string[]; note: string };
/** Options, a result list, Regenerate, copy and download. */
function listTool(build: (rerun: () => void) => { el: HTMLElement; make: () => Gen }, file: string): ToolMount {
  return (root) => {
    const box = h('div', { class: 'tk-col' });
    let text = '';
    const run = () => {
      try {
        const g = b.make();
        text = g.list.join('\n');
        setChildren(box, h('div', { class: g.list.length === 1 ? 'tk-big-result' : 'tk-code', style: g.list.length === 1 ? '' : 'white-space:pre-wrap;max-height:420px;overflow:auto' }, text), h('div', { class: 'tk-hint' }, g.note));
      } catch (e: any) {
        text = '';
        setChildren(box, notice(e?.message ?? 'Check the options.', 'warn'));
      }
    };
    const b = build(run);
    root.append(
      stack(
        panel('Options', b.el),
        panel({ title: 'Result', actions: [button('Generate again', { size: 'sm', variant: 'primary', icon: 'refresh-cw', onClick: run }), copyButton(() => text), downloadButton('Download', () => text, file)] }, box),
      ),
    );
    run();
  };
}
const countOf = (v: string, max = 1000) => {
  const n = Math.round(Number(v));
  if (!(n >= 1 && n <= max)) throw new Error(`Choose between 1 and ${fmt(max)} results.`);
  return n;
};
const randomDate = listTool((run) => {
  const a = input({ type: 'date', value: '2000-01-01', onInput: run });
  const b = input({ type: 'date', value: todayISO(), onInput: run });
  const n = numberInput({ value: 5, min: 1, max: 1000, onInput: run });
  const f = select([{ value: 'long', label: 'Mon, January 5, 2026' }, { value: 'iso', label: '2026-01-05' }, { value: 'dmy', label: '05/01/2026 (day first)' }, { value: 'mdy', label: '01/05/2026 (month first)' }], { onChange: run });
  const d = select([{ value: 'any', label: 'Any day' }, { value: 'wd', label: 'Weekdays only' }, { value: 'we', label: 'Weekends only' }], { onChange: run });
  const u = checkbox('No repeats', { checked: true, onChange: run });
  const s = checkbox('Sort by date', { onChange: run });
  return {
    el: h('div', { class: 'tk-options' }, field('From', a), field('To', b), field('How many', n), field('Format', f), field('Days', d), h('div', { class: 'tk-field is-check' }, u), h('div', { class: 'tk-field is-check' }, s)),
    make: () => {
      const A = parseISODate(a.value);
      const B = parseISODate(b.value);
      if (!A || !B) throw new Error('Pick both dates.');
      const span = daysBetween(A, B);
      if (span < 0) throw new Error('The end date is before the start date.');
      const want = countOf(n.value);
      const at = (i: number) => new Date(A.getFullYear(), A.getMonth(), A.getDate() + i);
      const ok = (x: Date) => d.value === 'any' || (x.getDay() === 0 || x.getDay() === 6) === (d.value === 'we');
      const seen = new Set<number>();
      let total = 0;
      if (span < 40000) {
        for (let i = 0; i <= span; i++) if (ok(at(i))) total++;
        if (!total) throw new Error('No matching day in this range.');
        if (u.input.checked && total < want) throw new Error(`Only ${total} different days match. Ask for fewer or allow repeats.`);
      }
      const picks: Date[] = [];
      while (picks.length < want) {
        const i = randInt(0, span);
        const x = at(i);
        if (!ok(x) || (u.input.checked && seen.has(i))) continue;
        seen.add(i);
        picks.push(x);
      }
      if (s.input.checked) picks.sort((x, y) => x.getTime() - y.getTime());
      const show = (x: Date) => {
        const [y, m, dd] = isoDate(x).split('-');
        return f.value === 'iso' ? isoDate(x) : f.value === 'dmy' ? `${dd}/${m}/${y}` : f.value === 'mdy' ? `${m}/${dd}/${y}` : x.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' });
      };
      return { list: picks.map(show), note: total ? `Picked from ${fmt(total)} possible days, each equally likely.` : 'Every day in the range is equally likely.' };
    },
  };
}, 'random-dates.txt');

const randomTime = listTool((run) => {
  const a = input({ type: 'time', value: '09:00', onInput: run });
  const b = input({ type: 'time', value: '18:00', onInput: run });
  const n = numberInput({ value: 5, min: 1, max: 1000, onInput: run });
  const st = select([{ value: '1', label: 'Any minute' }, { value: '5', label: 'Every 5 minutes' }, { value: '15', label: 'Every 15 minutes' }, { value: '30', label: 'Every half hour' }, { value: '60', label: 'Full hours' }], { onChange: run });
  const f = select([{ value: '12', label: '2:05 PM' }, { value: '24', label: '14:05' }], { onChange: run });
  const s = checkbox('Sort by time', { checked: true, onChange: run });
  return {
    el: h('div', { class: 'tk-options' }, field('From', a), field('To', b, 'Earlier than “From” means past midnight'), field('How many', n), field('Steps', st), field('Clock', f), h('div', { class: 'tk-field is-check' }, s)),
    make: () => {
      const m = (x: string) => (/^\d\d:\d\d/.test(x) ? Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5)) : NaN);
      const A = m(a.value);
      let B = m(b.value);
      if (!Number.isFinite(A) || !Number.isFinite(B)) throw new Error('Pick both times.');
      if (B < A) B += 1440;
      const step = Number(st.value);
      const lo = Math.ceil(A / step);
      const hi = Math.floor(B / step);
      if (hi < lo) throw new Error('No matching time in this range. Use smaller steps.');
      const picks = Array.from({ length: countOf(n.value) }, () => randInt(lo, hi) * step);
      if (s.input.checked) picks.sort((x, y) => x - y);
      return {
        list: picks.map((p) => {
          const hh = Math.floor(p / 60) % 24;
          return f.value === '24' ? `${pad(hh)}:${pad(p % 60)}` : `${hh % 12 || 12}:${pad(p % 60)} ${hh < 12 ? 'AM' : 'PM'}`;
        }),
        note: `Picked from ${fmt(hi - lo + 1)} possible times.`,
      };
    },
  };
}, 'random-times.txt');

// ---------------------------------------------------------------------------
const GAMES: Record<string, { label: string; n: number; max: number; b?: number; bmax?: number; bname?: string; note?: string }> = {
  powerball: { label: 'US Powerball', n: 5, max: 69, b: 1, bmax: 26, bname: 'Powerball' },
  mega: { label: 'US Mega Millions', n: 5, max: 70, b: 1, bmax: 24, bname: 'Mega Ball' },
  euro: { label: 'EuroMillions', n: 5, max: 50, b: 2, bmax: 12, bname: 'Lucky Stars' },
  jackpot: { label: 'Eurojackpot', n: 5, max: 50, b: 2, bmax: 12, bname: 'Euro numbers' },
  uk: { label: 'UK Lotto', n: 6, max: 59, note: ' for one draw. Since June 2026 every UK Lotto line plays in two draws, so the chance per ticket is about twice that' },
  six49: { label: '6 from 49', n: 6, max: 49 },
  custom: { label: 'Custom game', n: 6, max: 49 },
};
function choose(n: number, k: number) {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}
const lottery: ToolMount = (root) => {
  const g = select(Object.entries(GAMES).map(([value, x]) => ({ value, label: x.label })), { onChange: () => run() });
  const lines = numberInput({ value: 3, min: 1, max: 100, step: 1, onInput: () => run() });
  const cn = numberInput({ value: 6, min: 1, max: 20, onInput: () => run() });
  const cm = numberInput({ value: 49, min: 2, max: 999, onInput: () => run() });
  const cb = numberInput({ value: 0, min: 0, max: 10, onInput: () => run() });
  const cbm = numberInput({ value: 10, min: 1, max: 999, onInput: () => run() });
  const custom = h('div', { class: 'tk-options' }, field('Numbers to pick', cn), field('Highest number', cm), field('Bonus numbers', cb), field('Highest bonus', cbm));
  const box = h('div', { class: 'tk-col' });
  let text = '';
  const draw = (n: number, max: number) => {
    const s = new Set<number>();
    while (s.size < n) s.add(randInt(1, max));
    return [...s].sort((a, b) => a - b);
  };
  function run() {
    custom.hidden = g.value !== 'custom';
    const x = g.value === 'custom' ? { ...GAMES.custom, n: Math.round(Number(cn.value)), max: Math.round(Number(cm.value)), b: Math.round(Number(cb.value)), bmax: Math.round(Number(cbm.value)), bname: 'Bonus' } : GAMES[g.value];
    const k = Math.round(Number(lines.value));
    const b = x.b ?? 0;
    text = '';
    if (!(k >= 1 && k <= 100)) return setChildren(box, notice('Choose 1 to 100 lines.', 'warn'));
    if (!(x.n >= 1 && x.n <= 20 && x.max <= 999 && x.max >= x.n && b >= 0 && b <= 10 && (b === 0 || ((x.bmax ?? 0) >= b && x.bmax! <= 999)))) return setChildren(box, notice('Check the custom game: you cannot pick more numbers than exist.', 'warn'));
    const all = Array.from({ length: k }, () => ({ m: draw(x.n, x.max), b: b ? draw(b, x.bmax!) : [] }));
    text = all.map((l) => l.m.join(' ') + (l.b.length ? ` + ${l.b.join(' ')}` : '')).join('\n');
    const odds = choose(x.max, x.n) * (b ? choose(x.bmax!, b) : 1);
    setChildren(
      box,
      all.map((l) => h('div', { class: 'tk-row', style: 'gap:8px' }, l.m.map((n) => h('span', { class: 'mf-ball' }, String(n))), l.b.map((n) => h('span', { class: 'mf-ball b', title: x.bname }, String(n))))),
      h('p', { class: 'tk-hint', style: 'margin:0' }, `Jackpot odds: 1 in ${fmt(odds, 0)} per line${x.note ?? ''}. Every combination has the same chance, so no method can improve these odds. Game formats change, so check the official rules. Please play responsibly.`),
    );
  }
  root.append(
    stack(
      panel('Game', h('div', { class: 'tk-col' }, h('div', { class: 'tk-options' }, field('Lottery', g), field('Lines', lines)), custom)),
      panel({ title: 'Your numbers', actions: [button('Pick again', { size: 'sm', variant: 'primary', icon: 'refresh-cw', onClick: run }), copyButton(() => text), downloadButton('Download', () => text, 'lottery-numbers.txt')] }, box),
    ),
  );
  run();
};

// ---------------------------------------------------------------------------
const tally: ToolMount = (root, ctx) => {
  interface C { name: string; n: number; step: number }
  const store = persisted<C[]>('money-tally', [{ name: 'Counter', n: 0, step: 1 }]);
  let list: C[] = (Array.isArray(store.get()) ? store.get() : []).map((c) => ({ name: String(c?.name ?? 'Counter'), n: num(c?.n), step: num(c?.step, 1) || 1 }));
  if (!list.length) list = [{ name: 'Counter', n: 0, step: 1 }];
  const box = h('div', { class: 'tk-col' });
  const total = h('div', { class: 'tk-hint' });
  const save = () => {
    store.set(list);
    total.textContent = list.length > 1 ? `Total: ${fmt(list.reduce((a, c) => a + c.n, 0))}` : 'Tip: press Space or + to count, and − to go back.';
  };
  const add = (i: number, s: number) => {
    if (!list[i]) return;
    list[i].n += s * list[i].step;
    const el = box.children[i]?.querySelector('.n');
    if (el) el.textContent = fmt(list[i].n);
    if (navigator.vibrate) navigator.vibrate(15);
    save();
  };
  function render() {
    setChildren(
      box,
      list.map((c, i) =>
        h(
          'div',
          { class: 'mf-count' },
          input({ value: c.name, attrs: { 'aria-label': 'Counter name', style: 'flex:1 1 130px;width:auto' }, onInput: (v) => { c.name = v; save(); } }),
          h('button', { type: 'button', class: 'mf-big minus', 'aria-label': 'Subtract', onClick: () => add(i, -1) }, '−'),
          h('div', { class: 'n', 'aria-live': 'polite' }, fmt(c.n)),
          h('button', { type: 'button', class: 'mf-big', 'aria-label': 'Add', onClick: () => add(i, 1) }, '+'),
          h('label', { class: 'tk-row tk-hint', style: 'gap:6px' }, 'Step', numberInput({ value: c.step, min: 1, attrs: { style: 'width:70px' }, onInput: (v) => { const s = Number(v); if (s > 0) c.step = s; save(); } })),
          button('', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', title: 'Set to zero', onClick: () => { c.n = 0; render(); } }),
          button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove counter', disabled: list.length < 2, onClick: () => { list.splice(i, 1); render(); } }),
        ),
      ),
    );
    save();
  }
  document.addEventListener(
    'keydown',
    (e) => {
      const t = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName) || e.ctrlKey || e.metaKey || !root.isConnected) return;
      if (e.key === ' ' || e.key === '+' || e.key === '=') {
        e.preventDefault();
        add(0, 1);
      } else if (e.key === '-') add(0, -1);
    },
    { signal: ctx.signal },
  );
  root.append(
    stack(
      panel(
        {
          title: 'Counters',
          actions: [
            button('Add counter', { size: 'sm', icon: 'plus', onClick: () => { list.push({ name: `Counter ${list.length + 1}`, n: 0, step: 1 }); render(); } }),
            downloadButton('CSV', () => ['Counter,Count', ...list.map((c) => `"${c.name.replace(/"/g, '""')}",${c.n}`)].join('\n'), 'tally.csv'),
          ],
        },
        box,
        total,
      ),
      h('p', { class: 'tk-hint', style: 'margin:0' }, 'Counts are saved in this browser.'),
    ),
  );
  render();
};

// ---------------------------------------------------------------------------
const scoreboard: ToolMount = (root) => {
  interface T { name: string; pts: number; sets: number }
  const init = (): T[] => [{ name: 'Home', pts: 0, sets: 0 }, { name: 'Guest', pts: 0, sets: 0 }];
  const store = persisted<{ teams: T[]; steps: string }>('money-scoreboard', { teams: init(), steps: '1,2,3' });
  const sv = store.get();
  let teams: T[] = (Array.isArray(sv?.teams) && sv.teams.length > 1 ? sv.teams : init()).map((t) => ({ name: String(t?.name ?? ''), pts: num(t?.pts), sets: num(t?.sets) }));
  let undo: string[] = [];
  const steps = select([{ value: '1', label: '+1' }, { value: '1,2,3', label: '+1 +2 +3 (basketball)' }, { value: '1,4,6', label: '+1 +4 +6 (cricket)' }, { value: '1,2,3,6', label: '+1 +2 +3 +6 (US football)' }, { value: '5,10', label: '+5 +10 (quiz)' }], { value: sv?.steps ?? '1,2,3', onChange: () => render() });
  const box = h('div', { style: 'display:flex;flex-wrap:wrap;gap:12px' });
  const act = (fn: () => void) => {
    undo.push(JSON.stringify(teams));
    undo = undo.slice(-100);
    fn();
    render();
  };
  function render() {
    store.set({ teams, steps: steps.value });
    const top = Math.max(...teams.map((t) => t.pts));
    const lead = teams.filter((t) => t.pts === top).length === 1;
    setChildren(
      box,
      teams.map((t, i) =>
        h(
          'div',
          { class: 'mf-score', style: lead && t.pts === top ? 'border-color:var(--accent)' : '' },
          input({ value: t.name, attrs: { 'aria-label': 'Team name', style: 'text-align:center;font-weight:700' }, onInput: (v) => { t.name = v; store.set({ teams, steps: steps.value }); } }),
          h('div', { class: 'n', 'aria-live': 'polite' }, String(t.pts)),
          h('div', { class: 'tk-row', style: 'justify-content:center;gap:6px' }, steps.value.split(',').map((s) => button(`+${s}`, { variant: 'primary', onClick: () => act(() => (t.pts += Number(s))) })), button('−1', { onClick: () => act(() => (t.pts = Math.max(0, t.pts - 1))) })),
          h('div', { class: 'tk-row tk-hint', style: 'justify-content:center' }, `Sets won: ${t.sets}`, button('Win set', { size: 'sm', variant: 'ghost', onClick: () => act(() => { t.sets++; teams.forEach((x) => (x.pts = 0)); }) })),
          teams.length > 2 ? button('Remove', { size: 'sm', variant: 'ghost', onClick: () => act(() => teams.splice(i, 1)) }) : null,
        ),
      ),
    );
  }
  const wrap = panel(
    {
      title: 'Score',
      actions: [
        button('Undo', { size: 'sm', icon: 'undo-2', onClick: () => { const p = undo.pop(); if (p) { teams = JSON.parse(p); render(); } else toast('Nothing to undo'); } }),
        button('New game', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: () => act(() => teams.forEach((t) => { t.pts = 0; t.sets = 0; })) }),
        button('Full screen', { size: 'sm', variant: 'ghost', icon: 'maximize', onClick: () => toggleFullscreen(wrap) }),
      ],
    },
    box,
  );
  root.append(stack(wrap, panel('Options', h('div', { class: 'tk-options' }, field('Point buttons', steps), h('div', { class: 'tk-field' }, button('Add team', { icon: 'plus', onClick: () => { if (teams.length >= 8) return toast('Up to 8 teams', 'error'); act(() => teams.push({ name: `Team ${teams.length + 1}`, pts: 0, sets: 0 })); } }))))));
  render();
};

// ---------------------------------------------------------------------------
const chess: ToolMount = (root, ctx) => {
  const preset = select([{ value: '1|0', label: '1 + 0 Bullet' }, { value: '3|2', label: '3 + 2 Blitz' }, { value: '5|0', label: '5 + 0 Blitz' }, { value: '10|0', label: '10 + 0 Rapid' }, { value: '15|10', label: '15 + 10 Rapid' }, { value: '30|0', label: '30 + 0 Classical' }, { value: '90|30', label: '90 + 30 Classical' }, { value: 'c', label: 'Custom' }], { value: '10|0', onChange: () => { sync(); reset(); } });
  const mn = numberInput({ value: 10, min: 0.1, max: 600, onInput: () => { preset.value = 'c'; reset(); } });
  const inc = numberInput({ value: 0, min: 0, max: 300, onInput: () => { preset.value = 'c'; reset(); } });
  const type = select([{ value: 'fischer', label: 'Increment (Fischer)' }, { value: 'delay', label: 'Delay before the clock runs' }], { onChange: () => reset() });
  const sound = checkbox('Beep in the last 10 seconds and at the end', { checked: true });
  let left = [600000, 600000];
  let moves = [0, 0];
  let turn = -1;
  let running = false;
  let mark = 0;
  let delay = 0;
  let lastBeep = 99;
  let ac: AudioContext | null = null;
  const beep = (f: number, d: number) => {
    if (!sound.input.checked) return;
    try {
      ac ??= new AudioContext();
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.15, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
      o.connect(g).connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + d);
    } catch {
      /* no audio */
    }
  };
  const mk = (i: number) => h('button', { type: 'button', class: 'mf-chess', onClick: () => press(i) }, h('span', { class: 'n' }), h('span', { class: 'm' }));
  const els = [mk(0), mk(1)];
  els[0].style.transform = 'rotate(180deg)';
  const flip = checkbox('Turn the top clock around (players face each other)', { checked: true, onChange: (c) => (els[0].style.transform = c ? 'rotate(180deg)' : '') });
  const status = h('div', { class: 'tk-hint', style: 'text-align:center' });
  const pauseBtn = button('Pause', { icon: 'pause', onClick: () => pause() });
  const show = (ms: number) => {
    const t = Math.max(0, ms);
    if (t < 20000) return (Math.ceil(t / 100) / 10).toFixed(1);
    const s = Math.ceil(t / 1000);
    return s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`;
  };
  const over = () => left[0] <= 0 || left[1] <= 0;
  function sync() {
    if (preset.value === 'c') return;
    const [a, b] = preset.value.split('|');
    mn.value = a;
    inc.value = b;
  }
  function settle() {
    if (!running || turn < 0) return;
    const now = performance.now();
    let dt = now - mark;
    mark = now;
    const d = Math.min(delay, dt);
    delay -= d;
    dt -= d;
    left[turn] -= dt;
  }
  function render() {
    els.forEach((e, i) => {
      e.classList.toggle('on', turn === i && !over());
      e.classList.toggle('out', left[i] <= 0);
      e.querySelector('.n')!.textContent = show(left[i]);
      e.querySelector('.m')!.textContent = left[i] <= 0 ? 'Time over' : `${moves[i]} move${moves[i] === 1 ? '' : 's'}${turn === i && delay > 0 && running ? ` · delay ${Math.ceil(delay / 1000)}` : ''}`;
    });
    status.textContent = over() ? 'Flag! Press Reset for a new game.' : turn < 0 ? 'The player with the black pieces taps their own clock to start White.' : running ? 'Tap your clock after each move, or press Space.' : 'Paused';
    pauseBtn.querySelector('span:last-child')?.replaceChildren(running ? 'Pause' : 'Resume');
    pauseBtn.disabled = turn < 0 || over();
  }
  function press(i: number) {
    if (over()) return;
    // iPhones only allow sound that was made ready during a tap.
    try {
      ac ??= new AudioContext();
      if (ac.state !== 'running') void ac.resume();
    } catch {
      /* no audio */
    }
    if (turn === -1) {
      turn = 1 - i;
      running = true;
    } else {
      if (turn !== i || !running) return;
      settle();
      if (left[i] <= 0) return render();
      moves[i]++;
      if (type.value === 'fischer') left[i] += num(Number(inc.value)) * 1000;
      turn = 1 - i;
    }
    mark = performance.now();
    delay = type.value === 'delay' ? num(Number(inc.value)) * 1000 : 0;
    lastBeep = 99;
    beep(700, 0.05);
    render();
  }
  function pause() {
    if (turn < 0 || over()) return;
    if (running) settle();
    running = !running;
    mark = performance.now();
    render();
  }
  function reset() {
    const m = Number(mn.value);
    const ms = (m > 0 && m <= 600 ? m : 10) * 60000;
    left = [ms, ms];
    moves = [0, 0];
    turn = -1;
    running = false;
    render();
  }
  const timer = setInterval(() => {
    if (!running) return;
    settle();
    if (left[turn] <= 0) {
      left[turn] = 0;
      running = false;
      beep(330, 0.9);
    } else {
      const s = Math.ceil(left[turn] / 1000);
      if (s <= 10 && s < lastBeep) {
        lastBeep = s;
        beep(880, 0.08);
      }
    }
    render();
  }, 60);
  ctx.signal.addEventListener('abort', () => {
    clearInterval(timer);
    void ac?.close();
  });
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== ' ' || /^(INPUT|SELECT|TEXTAREA)$/.test((e.target as HTMLElement).tagName) || !root.isConnected) return;
      if (turn >= 0) {
        e.preventDefault();
        press(turn);
      }
    },
    { signal: ctx.signal },
  );
  root.append(
    stack(
      panel(null, h('div', { class: 'tk-col' }, els[0], h('div', { class: 'tk-row', style: 'justify-content:center' }, pauseBtn, button('Reset', { icon: 'rotate-ccw', onClick: reset })), els[1], status)),
      panel('Time control', h('div', { class: 'tk-options' }, field('Preset', preset), field('Minutes each', mn), field('Extra seconds per move', inc), field('Extra time as', type), h('div', { class: 'tk-field is-check' }, sound), h('div', { class: 'tk-field is-check' }, flip))),
    ),
  );
  reset();
};

// ---------------------------------------------------------------------------
const reaction: ToolMount = (root, ctx) => {
  const store = persisted<{ best: number | null }>('money-reaction', { best: null });
  let state: 'idle' | 'wait' | 'go' = 'idle';
  let t0 = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let res: number[] = [];
  const big = h('span', null, 'Click to start');
  const small = h('small', null, 'Wait for green, then click as fast as you can');
  const padEl = h('button', { type: 'button', class: 'mf-pad' }, big, small);
  const box = h('div', { class: 'tk-col' });
  const set = (s: typeof state, a: string, b: string) => {
    state = s;
    padEl.className = `mf-pad ${s === 'idle' ? '' : s}`;
    big.textContent = a;
    small.textContent = b;
  };
  const rate = (m: number) => (m < 150 ? 'did you guess?' : m < 200 ? 'excellent' : m < 250 ? 'faster than average' : m < 300 ? 'average' : 'a bit slow, try again');
  function render() {
    if (!res.length) return setChildren(box, h('div', { class: 'tk-hint' }, store.get()?.best ? `Your best so far: ${fmt(store.get().best!, 0)} ms` : 'Do five rounds for a fair average.'));
    const s = [...res].sort((a, b) => a - b);
    const avg = res.reduce((a, b) => a + b, 0) / res.length;
    setChildren(
      box,
      statGrid([
        { label: 'Average', value: `${fmt(avg, 0)} ms`, big: true, hint: `${res.length} round${res.length === 1 ? '' : 's'}, ${rate(avg)}` },
        { label: 'Median', value: `${fmt(s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2, 0)} ms` },
        { label: 'Fastest now', value: `${fmt(s[0], 0)} ms` },
        { label: 'Best ever', value: `${fmt(store.get()?.best ?? s[0], 0)} ms` },
      ]),
      dataTable(['Round', 'Time'], res.map((x, i) => [i + 1, `${fmt(x, 0)} ms`]), { title: 'Rounds', csvName: 'reaction-times.csv' }),
    );
  }
  function hit(stamp: number) {
    if (state === 'idle') {
      set('wait', 'Wait for green…', 'Do not click yet');
      timer = setTimeout(() => {
        set('go', 'Click!', '');
        requestAnimationFrame(() => (t0 = performance.now()));
        t0 = performance.now();
      }, randInt(1200, 4200));
    } else if (state === 'wait') {
      clearTimeout(timer);
      set('idle', 'Too soon!', 'Click to try again');
    } else {
      const ms = Math.max(1, stamp - t0);
      res.push(ms);
      const b = store.get()?.best;
      if (!b || ms < b) store.set({ best: ms });
      set('idle', `${fmt(ms, 0)} ms`, `${rate(ms)}. Click for the next round`);
      render();
    }
  }
  padEl.addEventListener('pointerdown', (e) => {
    if (e.button === 0) hit(performance.now());
  });
  padEl.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      hit(performance.now());
    }
  });
  ctx.signal.addEventListener('abort', () => clearTimeout(timer));
  root.append(stack(panel(null, padEl), panel({ title: 'Results', actions: [button('Clear', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: () => { res = []; render(); } })] }, box), h('p', { class: 'tk-hint', style: 'margin:0' }, 'Your screen, mouse and browser add roughly 10–50 ms, so compare results from the same device only.')));
  render();
};

// ---------------------------------------------------------------------------
const clicks: ToolMount = (root, ctx) => {
  const store = persisted<Record<string, number>>('money-cps', {});
  let secs = 5;
  let n = 0;
  let start = 0;
  let end = -Infinity;
  let timer: ReturnType<typeof setInterval> | undefined;
  const big = h('span', null, 'Click here to start');
  const small = h('small', null, 'The timer begins with your first click');
  const padEl = h('button', { type: 'button', class: 'mf-pad' }, big, small);
  const box = h('div', { class: 'tk-col' });
  const hist: { s: number; n: number; cps: number }[] = [];
  function render() {
    const best = store.get() ?? {};
    const l = hist[hist.length - 1];
    setChildren(
      box,
      statGrid([
        { label: 'Clicks per second', value: l ? fmt(l.cps, 2) : '—', big: true, hint: l ? (l.cps < 4 ? 'relaxed' : l.cps < 7 ? 'average' : l.cps < 10 ? 'fast' : 'very fast') : undefined },
        { label: 'Clicks', value: l ? l.n : '—' },
        { label: `Best in ${secs} s`, value: best[secs] ? `${fmt(best[secs], 2)} CPS` : '—' },
      ]),
      hist.length > 1 ? dataTable(['Try', 'Seconds', 'Clicks', 'CPS'], hist.map((x, i) => [i + 1, x.s, x.n, fmt(x.cps, 2)]), { title: 'This session', csvName: 'click-speed.csv' }) : null,
    );
  }
  function finish() {
    clearInterval(timer);
    timer = undefined;
    end = performance.now();
    const cps = n / secs;
    hist.push({ s: secs, n, cps });
    const b = { ...(store.get() ?? {}) };
    if (!b[secs] || cps > b[secs]) {
      b[secs] = cps;
      store.set(b);
    }
    padEl.className = 'mf-pad';
    big.textContent = `${fmt(cps, 2)} clicks per second`;
    small.textContent = 'Click to go again';
    render();
  }
  function hit() {
    const now = performance.now();
    if (!timer) {
      if (now - end < 900) return; // ignore clicks that were still in flight
      n = 1;
      start = now;
      padEl.className = 'mf-pad go';
      timer = setInterval(() => {
        const l = secs - (performance.now() - start) / 1000;
        if (l <= 0) return finish();
        small.textContent = `${l.toFixed(1)} s left`;
      }, 50);
    } else {
      if (now - start >= secs * 1000) return;
      n++;
    }
    big.textContent = String(n);
  }
  padEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    hit();
  });
  padEl.addEventListener('contextmenu', (e) => e.preventDefault());
  padEl.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      hit();
    }
  });
  ctx.signal.addEventListener('abort', () => clearInterval(timer));
  root.append(
    stack(
      panel('Test length', segmented([1, 5, 10, 15, 30, 60].map((s) => ({ value: String(s), label: `${s} s` })), { value: '5', onChange: (v) => { clearInterval(timer); timer = undefined; secs = Number(v); padEl.className = 'mf-pad'; big.textContent = 'Click here to start'; small.textContent = `${secs}-second test`; render(); } })),
      panel(null, padEl),
      panel('Results', box),
    ),
  );
  render();
};

export default {
  'coin-flip': coin,
  'yes-no-wheel': wheel,
  'random-date': randomDate,
  'random-time': randomTime,
  'lottery-number-picker': lottery,
  'tally-counter': tally,
  scoreboard,
  'chess-clock': chess,
  'reaction-time-test': reaction,
  'click-speed-test': clicks,
};
