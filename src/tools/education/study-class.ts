import { h, stack, panel, sideLayout, button, input, textarea, select, field, numberInput, checkbox, notice, setChildren, persisted, segmented, downloadText, copyButton, toast, debounce, range } from '../../lib/ui';
import type { ToolMount } from '../types';
import { lines, num, csvCell } from './_study-ui';
import { shuffle, sheetView, page, txt, rc, wrapText, fitSize } from './_study-sheet';

const NAMES = 'Aarav\nMaya\nLiam\nSara\nNoah\nPriya\nOmar\nEmma\nKabir\nZoe\nArjun\nLily\nHugo\nNisha\nLeo\nAnika\nBen\nTara\nIvan\nRuth';

const groups: ToolMount = (root) => {
  const store = persisted('study-groups', { names: NAMES, by: 'count', n: 4, apart: '', title: 'Team', leader: true });
  const st = { ...store.get() };
  const out = h('div', { class: 'tk-col' });
  let teams: string[][] = [];
  const upd = () => store.set(st);
  function make() {
    upd();
    const names = lines(st.names);
    if (names.length < 2) return setChildren(out, notice('Enter at least two names.', 'error'));
    if (!Number.isInteger(st.n) || st.n < 1) return setChildren(out, notice('Enter a whole number of 1 or more.', 'error'));
    const k = st.by === 'count' ? st.n : Math.ceil(names.length / st.n);
    if (k > names.length) return setChildren(out, notice(`You have ${names.length} names, so you can make at most ${names.length} groups.`, 'error'));
    const low = names.map((x) => x.toLowerCase());
    const rules = lines(st.apart).map((l) => l.split(/[,;]/).map((x) => x.trim().toLowerCase()).filter((x) => low.includes(x))).filter((r) => r.length > 1);
    const clash = (t: string[][]) => t.reduce((s, g) => { const l = g.map((x) => x.toLowerCase()); return s + rules.reduce((a, r) => a + Math.max(0, r.filter((x) => l.includes(x)).length - 1), 0); }, 0);
    let best: string[][] = [], bc = Infinity;
    for (let i = 0; i < (rules.length ? 600 : 1) && bc > 0; i++) {
      const t: string[][] = Array.from({ length: k }, () => []);
      shuffle(names).forEach((x, j) => t[j % k].push(x));
      let c = clash(t);
      // fix clashes by swapping people while it helps
      for (let r = 0; c > 0 && r < 60; r++) { const a = Math.floor(Math.random() * k), b = Math.floor(Math.random() * k); if (a === b) continue; const x = Math.floor(Math.random() * t[a].length), y = Math.floor(Math.random() * t[b].length); [t[a][x], t[b][y]] = [t[b][y], t[a][x]]; const d = clash(t); if (d <= c) c = d; else [t[a][x], t[b][y]] = [t[b][y], t[a][x]]; }
      if (c < bc) { best = t; bc = c; }
    }
    teams = best;
    const name = (i: number) => `${st.title.trim() || 'Team'} ${i + 1}`, big = Math.max(...teams.map((t) => t.length));
    setChildren(out, bc > 0 ? notice('Some people in your keep-apart list had to share a group. Make more groups to avoid this.', 'warn') : null,
      panel({ title: `${k} ${k === 1 ? 'group' : 'groups'}, ${names.length} people`, actions: [button('Shuffle again', { icon: 'shuffle', size: 'sm', variant: 'primary', onClick: make }), copyButton(() => teams.map((t, i) => `${name(i)}\n${t.map((x) => '- ' + x).join('\n')}`).join('\n\n')), button('CSV', { icon: 'download', size: 'sm', onClick: () => downloadText([teams.map((_, i) => csvCell(name(i))).join(','), ...Array.from({ length: big }, (_, r) => teams.map((t) => csvCell(t[r] ?? '')).join(','))].join('\n') + '\n', 'groups.csv', 'text/csv;charset=utf-8') })] },
        h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px' }, teams.map((t, i) => h('div', { style: 'border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;background:var(--surface)' }, h('div', { style: 'padding:9px 14px;font-weight:700;background:var(--accent-soft)' }, `${name(i)} (${t.length})`), h('ol', { style: 'margin:0;padding:10px 14px 12px 32px' }, t.map((x, j) => h('li', { style: 'padding:2px 0;overflow-wrap:anywhere' }, x, st.leader && !j ? h('span', { class: 'tk-hint' }, ' · leader') : null))))))));
  }
  const n = numberInput({ value: st.n, min: 1, step: 1, onInput: (v) => { st.n = num(v); later(); } });
  const later = debounce(make, 350);
  root.append(stack(sideLayout(panel('People', field('Names, one per line', textarea({ rows: 10, value: st.names, onInput: (v) => { st.names = v; later(); } })), field('Split by', segmented([{ value: 'count', label: 'Number of groups' }, { value: 'size', label: 'Most people per group' }], { value: st.by, onChange: (v) => { st.by = v; make(); } })), field('Number', n), field('Group name', input({ value: st.title, onInput: (v) => { st.title = v; later(); } })), field('Keep apart (optional)', textarea({ rows: 3, value: st.apart, placeholder: 'Maya, Liam', onInput: (v) => { st.apart = v; later(); } }), 'One line per set of people who should not be together.'), checkbox('Choose a leader for each group', { checked: st.leader, onChange: (v) => { st.leader = v; make(); } }), button('Make groups', { variant: 'primary', icon: 'shuffle', onClick: make })), out)));
  make();
};

const timer: ToolMount = (root, ctx) => {
  let total = 300, left = 300, end = 0, iv = 0, sound = true, label = 'Group work', warn = 60;
  let ac: AudioContext | null = null;
  const size = 2 * Math.PI * 140;
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (n: string, a: Record<string, string>) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const ring = mk('circle', { cx: '150', cy: '150', r: '140', fill: 'none', 'stroke-width': '14', 'stroke-linecap': 'round', transform: 'rotate(-90 150 150)', 'stroke-dasharray': String(size), style: 'stroke:var(--accent)' });
  const num1 = mk('text', { x: '150', y: '170', 'text-anchor': 'middle', 'font-size': '66', 'font-weight': '780', style: 'fill:var(--text);font-variant-numeric:tabular-nums' });
  const svg = mk('svg', { viewBox: '0 0 300 300', role: 'timer', style: 'width:min(100%,68vh);max-width:640px;display:block;margin:0 auto' });
  svg.append(mk('circle', { cx: '150', cy: '150', r: '140', fill: 'none', 'stroke-width': '14', style: 'stroke:var(--surface-3)' }), ring, num1);
  const title = h('div', { style: 'text-align:center;font-size:clamp(1.3rem,4vw,2.4rem);font-weight:700;overflow-wrap:anywhere' }), msg = h('div', { style: 'text-align:center;font-weight:700;min-height:30px;font-size:1.2rem;color:var(--danger)', 'aria-live': 'assertive' });
  const beep = (n: number) => { if (!sound || !ac) return; for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.45; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.4); } };
  const go = button('Start', { variant: 'primary', size: 'lg', onClick: () => (iv ? pause() : start()) });
  function draw() {
    const s = Math.max(0, Math.ceil(left)), hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60);
    num1.textContent = hh ? `${hh}:${String(mm).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${mm}:${String(s % 60).padStart(2, '0')}`;
    num1.setAttribute('font-size', hh ? '50' : '66');
    ring.setAttribute('stroke-dashoffset', String(size * (1 - Math.min(1, total ? left / total : 0))));
    ring.setAttribute('style', `stroke:var(${left <= Math.min(10, total / 4) ? '--danger' : left <= warn && total > warn ? '--warning' : '--accent'})`);
    title.textContent = label; go.lastChild!.textContent = iv ? 'Pause' : left < total && left > 0 ? 'Continue' : 'Start';
  }
  function tick() { const was = left; left = Math.max(0, (end - Date.now()) / 1000); if (total > warn && was > warn && left <= warn && left > 0) beep(1); if (left <= 0) { stop(); msg.textContent = 'Time is up!'; beep(4); } draw(); }
  function stop() { clearInterval(iv); iv = 0; }
  function pause() { left = Math.max(0, (end - Date.now()) / 1000); stop(); draw(); }
  function start() { if (!ac) try { ac = new AudioContext(); } catch { ac = null; } void ac?.resume(); if (left <= 0) left = total; if (left <= 0) return toast('Set a time first', 'error'); msg.textContent = ''; end = Date.now() + left * 1000; iv = window.setInterval(tick, 100); draw(); }
  function set(s: number) { stop(); total = left = Math.max(1, Math.min(86400, s)); m.value = String(Math.floor(total / 60)); sec.value = String(total % 60); msg.textContent = ''; draw(); }
  const m = numberInput({ value: 5, min: 0, step: 1 }), sec = numberInput({ value: 0, min: 0, max: 59, step: 1 });
  const typed = () => { const a = num(m.value || '0'), b = num(sec.value || '0'); if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < 0) return; const s = Math.round(a * 60 + b); if (s < 1) return; stop(); total = left = Math.min(86400, s); draw(); };
  m.addEventListener('input', typed); sec.addEventListener('input', typed);
  const board = h('div', { class: 'tk-col', style: 'background:var(--surface);padding:24px;justify-content:center;border-radius:var(--radius-lg);border:1px solid var(--border)' }, title, svg, msg, h('div', { class: 'tk-row', style: 'justify-content:center' }, go, button('Reset', { size: 'lg', icon: 'rotate-ccw', onClick: () => { stop(); left = total; msg.textContent = ''; draw(); } }), button('+1 min', { size: 'lg', onClick: () => { if (iv) { end += 60000; left = (end - Date.now()) / 1000; total = Math.max(total, left); } else { left += 60; total = Math.max(total, left); } msg.textContent = ''; draw(); } }), button('Full screen', { size: 'lg', icon: 'fullscreen', onClick: () => { if (document.fullscreenElement) void document.exitFullscreen(); else board.requestFullscreen?.().catch(() => toast('Full screen is not available', 'error')); } })));
  root.append(stack(board, panel('Settings', h('div', { class: 'tk-row' }, [1, 2, 3, 5, 10, 15, 20, 30, 45].map((x) => button(`${x} min`, { size: 'sm', onClick: () => set(x * 60) }))), h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px' }, field('Minutes', m), field('Seconds', sec), field('Activity', input({ value: label, onInput: (v) => { label = v; draw(); } })), field('Warn when left', select([{ value: '0', label: 'No warning' }, { value: '30', label: '30 seconds' }, { value: '60', label: '1 minute' }, { value: '300', label: '5 minutes' }], { value: '60', onChange: (v) => { warn = Number(v); draw(); } }))), checkbox('Sound', { checked: true, onChange: (v) => (sound = v) }))));
  draw();
  const off = () => { stop(); void ac?.close().catch(() => undefined); };
  ctx.signal.addEventListener('abort', off);
  return off;
};

const seating: ToolMount = (root) => {
  const init = { title: 'Class seating chart', names: NAMES, rows: 4, cols: 6, aisle: 3, blocked: [] as number[], seats: null as (string | null)[] | null };
  const store = persisted('study-seating', init);
  const st = { ...init, ...store.get() };
  const view = sheetView(() => 'seating-chart'), grid = h('div'), msg = h('div');
  let pick = -1, mode = 'swap';
  const total = () => st.rows * st.cols;
  const save = () => store.set(st);
  function fill(mix: boolean) {
    const n = lines(st.names), order = mix ? shuffle(n) : n, s: (string | null)[] = Array(total()).fill(null);
    let i = 0;
    for (let k = 0; k < s.length && i < order.length; k++) if (!st.blocked.includes(k)) s[k] = order[i++];
    st.seats = s; pick = -1; draw();
  }
  function draw() {
    if (!st.seats || st.seats.length !== total()) { st.blocked = st.blocked.filter((b) => b < total()); return fill(false); }
    save();
    const seats = st.seats, free = total() - st.blocked.length, n = lines(st.names).length;
    setChildren(msg, n > free ? notice(`${n} names but only ${free} seats. Add rows or columns: ${n - free} people have no seat.`, 'warn') : null);
    const cols: string[] = [];
    for (let c = 0; c < st.cols; c++) { cols.push('minmax(74px,1fr)'); if (st.aisle && (c + 1) % st.aisle === 0 && c < st.cols - 1) cols.push('22px'); }
    setChildren(grid, h('div', { style: 'text-align:center;padding:8px;border-radius:8px;background:var(--surface-3);font-weight:650;margin-bottom:12px' }, 'Front of the class'), h('div', { style: 'overflow:auto' }, h('div', { style: `display:grid;gap:8px;grid-template-columns:${cols.join(' ')}` }, Array.from({ length: total() }, (_, i) => {
      const c = i % st.cols, blk = st.blocked.includes(i);
      const b = h('button', { type: 'button', draggable: !blk && seats[i] ? 'true' : undefined, 'aria-label': blk ? 'Empty space' : `Seat ${i + 1}: ${seats[i] ?? 'free'}`, onClick: () => tap(i), style: `min-height:56px;padding:6px;font:inherit;font-size:.86rem;font-weight:600;border-radius:10px;cursor:pointer;overflow-wrap:anywhere;color:var(--text);border:${blk ? '1px dashed var(--border)' : `2px solid var(${pick === i ? '--accent' : '--border-strong'})`};background:var(${blk ? '--bg' : pick === i ? '--accent-soft' : '--surface'})` }, blk ? '' : seats[i] ?? '—');
      b.addEventListener('dragstart', (e) => e.dataTransfer?.setData('text/plain', 'seat:' + i));
      b.addEventListener('dragover', (e) => { if (!blk) e.preventDefault(); });
      b.addEventListener('drop', (e) => { e.preventDefault(); const m = /^seat:(\d+)$/.exec(e.dataTransfer?.getData('text/plain') ?? ''); if (m && !blk) swap(+m[1], i); });
      return st.aisle && (c + 1) % st.aisle === 0 && c < st.cols - 1 ? [b, h('div')] : b;
    }))));
    const W = 1123, H = 794, gaps = st.aisle ? Math.floor((st.cols - 1) / st.aisle) : 0, dw = Math.min(170, (W - 100 - gaps * 26) / st.cols), dh = Math.min(100, (H - 190) / st.rows), x0 = (W - dw * st.cols - gaps * 26) / 2;
    let s = txt(W / 2, 56, st.title || 'Seating chart', { size: fitSize(st.title || 'Seating chart', 900, 26, 700), weight: 700, anchor: 'middle' }) + rc(W / 2 - 160, 80, 320, 34, '#ececf2', '#777', 1, 6) + txt(W / 2, 102, 'Front of the class', { size: 14, weight: 600, anchor: 'middle' });
    seats.forEach((nm, i) => { if (st.blocked.includes(i)) return; const c = i % st.cols, r = Math.floor(i / st.cols), x = x0 + c * dw + (st.aisle ? Math.floor(c / st.aisle) : 0) * 26, y = 142 + r * dh; s += rc(x + 5, y + 5, dw - 10, dh - 10, '#fff', '#555', 1.4, 8); if (nm) { const size = Math.min(15, dh / 3), l = wrapText(nm, dw - 22, size, 600).slice(0, 2); l.forEach((q, k) => (s += txt(x + dw / 2, y + dh / 2 + 5 + (k - (l.length - 1) / 2) * size * 1.2, q, { size, weight: 600, anchor: 'middle' }))); } });
    view.set([page(s, W, H)]);
  }
  function swap(a: number, b: number) { const s = st.seats!; if (a >= s.length || st.blocked.includes(a)) return; [s[a], s[b]] = [s[b], s[a]]; pick = -1; draw(); }
  function tap(i: number) {
    if (mode === 'block') { 
      const s = st.seats!, free = (k: number) => !s[k] && !st.blocked.includes(k), who = s[i];
      if (st.blocked.includes(i)) {
        st.blocked = st.blocked.filter((x) => x !== i);
        const sat = [...s], left = lines(st.names).filter((x) => { const k = sat.indexOf(x); if (k < 0) return true; sat[k] = null; return false; });
        if (left.length) s[i] = left[0];
      } else {
        // the person on a removed desk moves to the first free seat
        st.blocked = [...st.blocked, i]; s[i] = null;
        const k = who ? s.findIndex((_, j) => free(j)) : -1;
        if (k >= 0) s[k] = who;
      }
      return draw();
    }
    if (st.blocked.includes(i)) return;
    if (pick < 0) { pick = i; draw(); } else if (pick === i) { pick = -1; draw(); } else swap(pick, i);
  }
  const slider = (label: string, k: 'rows' | 'cols', max: number) => { const v = h('b', null, String(st[k])); return field(label, h('div', { style: 'display:flex;gap:10px;align-items:center' }, range({ min: 1, max, value: st[k], onInput: (x) => { st[k] = x; v.textContent = String(x); st.blocked = []; fill(false); } }), v)); };
  const later = debounce(() => fill(false), 300);
  root.append(stack(sideLayout(panel('Class', field('Title', input({ value: st.title, onInput: (v) => { st.title = v; draw(); } })), field('Names, one per line', textarea({ rows: 9, value: st.names, onInput: (v) => { st.names = v; later(); } })), slider('Rows', 'rows', 10), slider('Seats per row', 'cols', 10), field('Aisle after every', select([{ value: '0', label: 'No aisle' }, { value: '1', label: '1 seat' }, { value: '2', label: '2 seats' }, { value: '3', label: '3 seats' }, { value: '4', label: '4 seats' }], { value: String(st.aisle), onChange: (v) => { st.aisle = Number(v); draw(); } })), button('Shuffle seats', { variant: 'primary', icon: 'shuffle', onClick: () => fill(true) }), button('Fill in list order', { onClick: () => fill(false) })),
    h('div', { class: 'tk-col' }, msg, panel({ title: 'Seats', actions: [segmented([{ value: 'swap', label: 'Move people' }, { value: 'block', label: 'Remove desks' }], { value: mode, onChange: (v) => { mode = v; pick = -1; draw(); } })] }, h('div', { class: 'tk-hint' }, 'Click two seats to swap them, or drag a name. In "Remove desks", click a desk to remove it or bring it back.'), grid), view.el))));
  draw();
};

export default { 'group-maker': groups, 'classroom-timer': timer, 'seating-chart-maker': seating } as Record<string, ToolMount>;
