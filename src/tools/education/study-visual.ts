import { h, stack, panel, sideLayout, button, input, select, field, range, notice, setChildren, statGrid, table, fmt } from '../../lib/ui';
import type { ToolContext, ToolMount } from '../types';
import { shuffle } from './_study-sheet';

/** Shared step player: play, pause, step and scrub through frames. */
function player(ctx: ToolContext, show: (i: number) => void) {
  let n = 0, i = 0, t = 0, delay = 120;
  const bar = range({ min: 0, max: 0, value: 0, onInput: (v) => { pause(); go(v); } });
  bar.setAttribute('aria-label', 'Step');
  const lab = h('span', { class: 'tk-hint', style: 'font-variant-numeric:tabular-nums;white-space:nowrap' });
  const play = button('Play', { variant: 'primary', onClick: () => (t ? pause() : start()) });
  const go = (k: number) => { i = Math.max(0, Math.min(n - 1, k)); bar.value = String(i); lab.textContent = n ? `Step ${i} of ${n - 1}` : ''; if (n) show(i); };
  const sync = () => (play.lastChild!.textContent = t ? 'Pause' : 'Play');
  function pause() { clearTimeout(t); t = 0; sync(); }
  const loop = () => { if (i >= n - 1) return pause(); go(i + 1); t = window.setTimeout(loop, delay); };
  function start() { if (n < 2) return; if (i >= n - 1) go(0); t = window.setTimeout(loop, delay); sync(); }
  ctx.signal.addEventListener('abort', pause);
  const el = h('div', { class: 'tk-col', style: 'gap:10px' }, h('div', { style: 'display:flex;gap:12px;align-items:center' }, bar, lab), h('div', { class: 'tk-row' }, play, button('Back', { icon: 'chevron-left', onClick: () => { pause(); go(i - 1); } }), button('Next', { icon: 'chevron-right', onClick: () => { pause(); go(i + 1); } }), button('Restart', { icon: 'rotate-ccw', variant: 'ghost', onClick: () => { pause(); go(0); } })));
  return { el, pause, start, load(c: number) { pause(); n = c; bar.max = String(Math.max(0, c - 1)); go(0); }, speed(ms: number) { delay = ms; } };
}
function parseNums(s: string, max: number): number[] {
  const p = s.split(/[\s,;]+/).filter(Boolean), v = p.map(Number);
  const bad = p.find((_, i) => !Number.isFinite(v[i]));
  if (bad !== undefined) throw new Error(`"${bad.slice(0, 20)}" is not a number.`);
  if (v.length < 2) throw new Error('Enter at least two numbers.');
  if (v.length > max) throw new Error(`Use ${max} numbers or fewer.`);
  return v;
}

interface Frame { a: number[]; hot: number[]; kind: 'cmp' | 'move' | 'done' | 'idle'; ok: number[]; c: number; m: number; msg: string }
const ALGOS: Record<string, { n: string; best: string; avg: string; worst: string; mem: string; stable: string; how: string }> = {
  bubble: { n: 'Bubble sort', best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', mem: 'O(1)', stable: 'Yes', how: 'Compares neighbours and swaps them when they are in the wrong order. The largest value moves to the end in each round.' },
  selection: { n: 'Selection sort', best: 'O(n²)', avg: 'O(n²)', worst: 'O(n²)', mem: 'O(1)', stable: 'No', how: 'Finds the smallest value in the unsorted part and swaps it to the front.' },
  insertion: { n: 'Insertion sort', best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', mem: 'O(1)', stable: 'Yes', how: 'Takes the next value and moves it left until it is in place, like sorting playing cards in your hand.' },
  merge: { n: 'Merge sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', mem: 'O(n)', stable: 'Yes', how: 'Splits the list in halves, sorts each half, then merges the two sorted halves.' },
  quick: { n: 'Quick sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', mem: 'O(log n)', stable: 'No', how: 'Picks a pivot (here the last value), puts smaller values to its left, then sorts both sides the same way.' },
  heap: { n: 'Heap sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', mem: 'O(1)', stable: 'No', how: 'Builds a max heap, then moves the largest value to the end again and again.' },
};
function sortFrames(src: number[], algo: string): Frame[] {
  const a = [...src], n = a.length, F: Frame[] = [], ok = new Set<number>();
  let c = 0, m = 0;
  const f = (hot: number[], kind: Frame['kind'], msg: string) => F.push({ a: [...a], hot, kind, ok: [...ok], c, m, msg });
  const cmp = (i: number, j: number) => { c++; f([i, j], 'cmp', `Compare ${a[i]} and ${a[j]}`); return a[i] - a[j]; };
  const swap = (i: number, j: number) => { if (i === j) return; [a[i], a[j]] = [a[j], a[i]]; m++; f([i, j], 'move', `Swap ${a[j]} and ${a[i]}`); };
  f([], 'idle', 'Start');
  if (algo === 'bubble') { for (let e = n - 1; e > 0; e--) { let sw = false; for (let i = 0; i < e; i++) if (cmp(i, i + 1) > 0) { swap(i, i + 1); sw = true; } ok.add(e); if (!sw) break; } }
  else if (algo === 'selection') { for (let i = 0; i < n - 1; i++) { let k = i; for (let j = i + 1; j < n; j++) if (cmp(j, k) < 0) k = j; swap(i, k); ok.add(i); } }
  else if (algo === 'insertion') { for (let i = 1; i < n; i++) for (let j = i; j > 0 && cmp(j - 1, j) > 0; j--) swap(j - 1, j); }
  else if (algo === 'merge') {
    const go = (l: number, r: number) => {
      if (l >= r) return; const md = (l + r) >> 1; go(l, md); go(md + 1, r);
      const t: number[] = []; let i = l, j = md + 1;
      while (i <= md && j <= r) t.push(cmp(i, j) <= 0 ? a[i++] : a[j++]);
      while (i <= md) t.push(a[i++]); while (j <= r) t.push(a[j++]);
      t.forEach((v, k) => { a[l + k] = v; m++; f([l + k], 'move', `Write ${v} at position ${l + k + 1}`); });
    }; go(0, n - 1);
  } else if (algo === 'quick') {
    const go = (l: number, r: number) => { if (l > r) return; if (l === r) { ok.add(l); return; } let p = l; for (let i = l; i < r; i++) if (cmp(i, r) < 0) { swap(i, p); p++; } swap(p, r); ok.add(p); go(l, p - 1); go(p + 1, r); }; go(0, n - 1);
  } else {
    const down = (i: number, e: number) => { for (;;) { let b = i; const l = 2 * i + 1; if (l < e && cmp(l, b) > 0) b = l; if (l + 1 < e && cmp(l + 1, b) > 0) b = l + 1; if (b === i) return; swap(i, b); i = b; } };
    for (let i = (n >> 1) - 1; i >= 0; i--) down(i, n);
    for (let e = n - 1; e > 0; e--) { swap(0, e); ok.add(e); down(0, e); }
  }
  for (let i = 0; i < n; i++) ok.add(i);
  f([], 'done', 'Sorted');
  return F;
}

const sorting: ToolMount = (root, ctx) => {
  let nums = [38, 12, 45, 7, 29, 51, 18, 33, 4, 24, 41, 15], algo = 'bubble', F: Frame[] = [];
  const bars = h('div', { style: 'display:flex;align-items:flex-end;gap:3px;height:300px;padding-top:24px' }), msg = h('div', { style: 'text-align:center;font-weight:600;min-height:26px' }), stats = statGrid(), info = h('div', { class: 'tk-col' }), err = h('div');
  const p = player(ctx, (i) => {
    const f = F[i], lo = Math.min(0, ...f.a), hi = Math.max(...f.a), sp = hi - lo || 1, small = f.a.length <= 24, okk = new Set(f.ok);
    setChildren(bars, f.a.map((v, k) => h('div', { title: String(v), style: `flex:1;min-width:0;height:${4 + ((v - lo) / sp) * 96}%;border-radius:5px 5px 0 0;background:var(${f.hot.includes(k) ? (f.kind === 'move' ? '--danger' : '--warning') : okk.has(k) ? '--success' : '--text-3'});position:relative` }, small ? h('span', { style: 'position:absolute;top:-20px;left:50%;transform:translateX(-50%);font-size:.74rem;font-weight:650;color:var(--text-2)' }, String(v)) : null)));
    msg.textContent = f.msg;
    stats.update([{ label: 'Comparisons', value: fmt(f.c) }, { label: algo === 'merge' ? 'Writes' : 'Swaps', value: fmt(f.m) }, { label: 'Numbers', value: f.a.length }]);
  });
  function load() {
    F = sortFrames(nums, algo); p.load(F.length);
    const a = ALGOS[algo];
    setChildren(info, panel(a.n, h('p', { style: 'margin:0;color:var(--text-2)' }, a.how), table(['Best', 'Average', 'Worst', 'Extra memory', 'Stable'], [[a.best, a.avg, a.worst, a.mem, a.stable]])),
      panel('Same numbers, every method', table(['Method', 'Comparisons', 'Swaps or writes'], Object.entries(ALGOS).map(([k, v]) => { const r = sortFrames(nums, k), l = r[r.length - 1]; return [v.n, l.c, l.m]; }))));
  }
  const inp = input({ value: nums.join(', '), onInput: (v) => { try { nums = parseNums(v, 60); setChildren(err); load(); } catch (e: any) { p.pause(); setChildren(err, notice(e.message, 'error')); } } });
  let size = 12;
  const fill = (kind: string) => { const b = Array.from({ length: size }, (_, i) => Math.round(((i + 1) * 95) / size) + 4); nums = kind === 'rev' ? b.reverse() : kind === 'near' ? b.map((v, i) => (i % 4 === 1 && b[i + 1] !== undefined ? b[i + 1] : i % 4 === 2 ? b[i - 1] : v)) : shuffle(b); inp.value = nums.join(', '); setChildren(err); load(); };
  const key = (c: string, t: string) => h('span', { style: 'display:inline-flex;gap:6px;align-items:center;font-size:.84rem;color:var(--text-2)' }, h('span', { style: `width:12px;height:12px;border-radius:3px;background:var(${c})` }), t);
  const sizeLab = h('b', null, '12');
  root.append(stack(sideLayout(panel('Settings', field('Method', select(Object.entries(ALGOS).map(([value, v]) => ({ value, label: v.n })), { value: algo, onChange: (v) => { algo = v; load(); } })), field('Your numbers', inp, 'Up to 60, separated by commas or spaces.'), err,
    field('How many random numbers', h('div', { style: 'display:flex;gap:10px;align-items:center' }, range({ min: 5, max: 60, value: 12, onInput: (v) => { size = v; sizeLab.textContent = String(v); fill('rand'); } }), sizeLab)), h('div', { class: 'tk-row' }, button('Random', { size: 'sm', icon: 'shuffle', onClick: () => fill('rand') }), button('Nearly sorted', { size: 'sm', onClick: () => fill('near') }), button('Reversed', { size: 'sm', onClick: () => fill('rev') })),
    field('Speed', select([{ value: '600', label: 'Slow' }, { value: '200', label: 'Normal' }, { value: '60', label: 'Fast' }, { value: '10', label: 'Very fast' }], { value: '200', onChange: (v) => p.speed(Number(v)) }))),
    panel('Animation', bars, msg, h('div', { class: 'tk-row', style: 'justify-content:center' }, key('--warning', 'Comparing'), key('--danger', 'Moving'), key('--success', 'In place'), key('--text-3', 'Waiting')), p.el, stats)), info));
  p.speed(200); load();
  return p.pause;
};

const binary: ToolMount = (root, ctx) => {
  let nums = [3, 8, 12, 17, 21, 26, 30, 34, 41, 47, 52, 58, 63, 70, 77, 85], target = 58;
  interface S { lo: number; hi: number; mid: number; msg: string; found?: boolean; end?: boolean }
  let F: S[] = [];
  const row = h('div', { style: 'display:flex;flex-wrap:wrap;gap:44px 6px;justify-content:center;padding:26px 0 24px' }), msg = h('div', { style: 'text-align:center;font-weight:600;min-height:28px', 'aria-live': 'polite' }), err = h('div'), out = h('div', { class: 'tk-col' });
  const p = player(ctx, (i) => {
    const s = F[i];
    setChildren(row, nums.map((v, k) => {
      const inside = k >= s.lo && k <= s.hi, mid = k === s.mid, tags = [k === s.lo && inside && 'low', mid && 'mid', k === s.hi && inside && 'high'].filter(Boolean).join(' ');
      return h('div', { style: `position:relative;min-width:46px;padding:11px 8px;text-align:center;font-weight:700;border-radius:10px;font-variant-numeric:tabular-nums;border:2px solid var(${mid ? (s.found ? '--success' : '--accent') : '--border'});background:var(${mid ? (s.found ? '--success-soft' : '--accent-soft') : '--surface'});opacity:${inside || (mid && s.found) ? 1 : 0.32}` }, String(v), h('span', { style: 'position:absolute;top:-19px;left:0;right:0;font-size:.68rem;font-weight:500;color:var(--text-3)' }, String(k)), h('span', { style: 'position:absolute;bottom:-20px;left:-8px;right:-8px;font-size:.7rem;font-weight:700;color:var(--accent);white-space:nowrap' }, tags));
    }));
    msg.textContent = s.msg; msg.style.color = `var(${s.found ? '--success' : s.end ? '--danger' : '--text'})`;
  });
  function load() {
    let lo = 0, hi = nums.length - 1, c = 0;
    F = [{ lo, hi, mid: -1, msg: `Looking for ${target} in ${nums.length} sorted numbers` }];
    const log: (string | number)[][] = []; let at = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1, v = nums[mid]; c++;
      if (v === target) { at = mid; F.push({ lo, hi, mid, found: true, msg: `mid = (${lo} + ${hi}) ÷ 2 = ${mid}. ${v} = ${target}, found at index ${mid}.` }); log.push([c, lo, hi, mid, v, 'Found']); break; }
      const up = v < target;
      F.push({ lo, hi, mid, msg: `mid = (${lo} + ${hi}) ÷ 2${(lo + hi) % 2 ? ', rounded down' : ''} = ${mid}. ${v} is ${up ? 'less' : 'greater'} than ${target}, so search the ${up ? 'right' : 'left'} half.` });
      log.push([c, lo, hi, mid, v, up ? 'Go right' : 'Go left']);
      if (up) lo = mid + 1; else hi = mid - 1;
    }
    if (at < 0) F.push({ lo, hi, mid: -1, end: true, msg: `low is now past high, so ${target} is not in the list.` });
    const lin = nums.findIndex((x) => x >= target);
    p.load(F.length);
    setChildren(out, panel('Every step', table(['Step', 'low', 'high', 'mid', 'Value', 'Decision'], log)), panel('Why it is fast', statGrid([{ label: 'Binary search checks', value: c, big: true }, { label: 'One by one from the left', value: lin < 0 ? nums.length : lin + 1 }, { label: 'Most checks ever needed here', value: Math.floor(Math.log2(nums.length)) + 1 }, { label: 'For 1,000,000 numbers', value: 20 }]), h('div', { class: 'tk-hint' }, 'Every check removes half of the numbers that are left, so the work grows with log₂(n). The list must be sorted first.')));
  }
  const listIn = input({ value: nums.join(', '), onInput: () => read() }), tIn = input({ type: 'number', value: target, onInput: () => read(), attrs: { step: 'any' } });
  function read() {
    p.pause();
    try {
      const v = parseNums(listIn.value, 100), t = Number(tIn.value);
      if (tIn.value.trim() === '' || !Number.isFinite(t)) throw new Error('Enter a number to look for.');
      const s = [...v].sort((a, b) => a - b), ch = s.some((x, i) => x !== v[i]);
      nums = s; target = t; setChildren(err, ch ? notice('Your list was sorted first, because binary search needs sorted numbers.') : null); load();
    } catch (e: any) { setChildren(err, notice(e.message, 'error')); }
  }
  const rand = () => { const s = new Set<number>(); while (s.size < 16) s.add(1 + Math.floor(Math.random() * 99)); const l = [...s].sort((a, b) => a - b); listIn.value = l.join(', '); tIn.value = String(Math.random() < 0.8 ? l[Math.floor(Math.random() * 16)] : 50); read(); };
  root.append(stack(sideLayout(panel('Settings', field('Numbers', listIn), field('Look for', tIn), err, button('Random example', { icon: 'shuffle', onClick: rand }), field('Speed', select([{ value: '2500', label: 'Slow' }, { value: '1400', label: 'Normal' }, { value: '600', label: 'Fast' }], { value: '1400', onChange: (v) => p.speed(Number(v)) }))), panel('Search', row, msg, p.el)), out));
  p.speed(1400); load();
  return p.pause;
};

export default { 'number-sorting-visualizer': sorting, 'binary-search-visualizer': binary } as Record<string, ToolMount>;
