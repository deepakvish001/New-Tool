import { h, stack, panel, sideLayout, button, notice, setChildren, toast, copyButton, statGrid, input, field } from '../../lib/ui';
import type { ToolMount } from '../types';
import { sheetTool, page, txt, rc, ln, wrapText, header, rng, A4, INK, type Page } from './_study-sheet';
import { lines } from './_study-ui';

// ---------------------------------------------------------------- sudoku
const FULL = 511;
const bits = (n: number) => { let c = 0; while (n) { n &= n - 1; c++; } return c; };
const boxOf = (i: number) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
/** Finds up to `limit` solutions. order lets the generator randomise digits. */
function solve(g: number[], limit = 1, order = [1, 2, 3, 4, 5, 6, 7, 8, 9]): { count: number; sol: number[] | null; gaveUp: boolean } {
  const a = [...g], R = Array(9).fill(0), C = Array(9).fill(0), B = Array(9).fill(0);
  for (let i = 0; i < 81; i++) if (a[i]) { const b = 1 << (a[i] - 1), r = Math.floor(i / 9), c = i % 9, x = boxOf(i); if ((R[r] | C[c] | B[x]) & b) return { count: 0, sol: null, gaveUp: false }; R[r] |= b; C[c] |= b; B[x] |= b; }
  let count = 0, sol: number[] | null = null, nodes = 0, gaveUp = false;
  const go = (): void => {
    if (++nodes > 5000000) { gaveUp = true; return; }
    let bi = -1, bm = 0, bn = 10;
    for (let i = 0; i < 81; i++) if (!a[i]) { const m = FULL & ~(R[Math.floor(i / 9)] | C[i % 9] | B[boxOf(i)]), n = bits(m); if (n < bn) { bn = n; bi = i; bm = m; if (n < 2) break; } }
    if (bi < 0) { count++; sol ??= [...a]; return; }
    const r = Math.floor(bi / 9), c = bi % 9, x = boxOf(bi);
    for (const d of order) { const b = 1 << (d - 1); if (!(bm & b)) continue; a[bi] = d; R[r] |= b; C[c] |= b; B[x] |= b; go(); a[bi] = 0; R[r] &= ~b; C[c] &= ~b; B[x] &= ~b; if (count >= limit || gaveUp) return; }
  };
  go();
  return { count, sol, gaveUp };
}
function conflicts(g: number[]): Set<number> {
  const bad = new Set<number>();
  for (let i = 0; i < 81; i++) if (g[i]) for (let j = i + 1; j < 81; j++) if (g[i] === g[j] && (Math.floor(i / 9) === Math.floor(j / 9) || i % 9 === j % 9 || boxOf(i) === boxOf(j))) { bad.add(i); bad.add(j); }
  return bad;
}
function makeSudoku(R: ReturnType<typeof rng>, clues: number) {
  const g = Array(81).fill(0), D = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (const b of [0, 4, 8]) R.shuffle(D).forEach((v, k) => (g[Math.floor(b / 3) * 27 + Math.floor(k / 3) * 9 + (b % 3) * 3 + (k % 3)] = v));
  const full = solve(g, 1, R.shuffle(D)).sol!;
  let best = [...full], bn = 81;
  for (let t = 0; t < 3 && bn > clues; t++) {
    const p = [...full]; let n = 81;
    for (const i of R.shuffle([...Array(41).keys()])) { const j = 80 - i, k = i === j ? 1 : 2; if (n - k < clues) continue; const a = p[i], b = p[j]; p[i] = p[j] = 0; if (solve(p, 2).count === 1) n -= k; else { p[i] = a; p[j] = b; } }
    for (const i of R.shuffle([...Array(81).keys()])) { if (n <= clues) break; if (!p[i]) continue; const a = p[i]; p[i] = 0; if (solve(p, 2).count === 1) n--; else p[i] = a; }
    if (n < bn) { best = p; bn = n; }
  }
  return { puzzle: best, full, clues: bn };
}
function sudokuSvg(x: number, y: number, size: number, g: number[], given?: number[]) {
  const c = size / 9; let s = '';
  for (let i = 0; i <= 9; i++) { const w = i % 3 ? 0.8 : 2.4; s += ln(x + i * c, y, x + i * c, y + size, INK, w) + ln(x, y + i * c, x + size, y + i * c, INK, w); }
  g.forEach((v, i) => { if (v) s += txt(x + (i % 9 + 0.5) * c, y + (Math.floor(i / 9) + 0.5) * c + c * 0.21, String(v), { size: c * 0.58, weight: given && !given[i] ? 400 : 700, anchor: 'middle', fill: given && !given[i] ? '#5a4af0' : INK }); });
  return s;
}
const SAMPLE = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';

const sudokuSolver: ToolMount = (root) => {
  let given = SAMPLE.split('').map(Number), cur = [...given];
  const cells: HTMLInputElement[] = [], msg = h('div'), stats = statGrid();
  const board = h('div', { role: 'group', 'aria-label': 'Sudoku grid', style: 'display:grid;grid-template-columns:repeat(9,1fr);width:100%;max-width:480px;margin:0 auto;border:2.5px solid var(--text);border-radius:6px;overflow:hidden' });
  const setCell = (i: number, v: number) => { given[i] = v; cur[i] = v; };
  for (let i = 0; i < 81; i++) {
    const r = Math.floor(i / 9), c = i % 9;
    const el = h('input', { type: 'text', inputmode: 'numeric', maxlength: '1', autocomplete: 'off', 'aria-label': `Row ${r + 1}, column ${c + 1}`, style: `width:100%;aspect-ratio:1;min-width:0;border:0;border-right:${c === 8 ? 0 : c % 3 === 2 ? '2.5px solid var(--text)' : '1px solid var(--border-strong)'};border-bottom:${r === 8 ? 0 : r % 3 === 2 ? '2.5px solid var(--text)' : '1px solid var(--border-strong)'};text-align:center;font:inherit;font-size:clamp(1rem,4.4vw,1.5rem);padding:0;border-radius:0` });
    el.addEventListener('focus', () => el.select());
    el.addEventListener('input', () => { const m = /[1-9]/.exec(el.value.slice(-1)); setCell(i, m ? +m[0] : 0); cur = [...given]; draw(); if (m && i < 80) cells[i + 1].focus(); });
    el.addEventListener('keydown', (e) => { const mv: Record<string, number> = { ArrowLeft: c ? -1 : 0, ArrowRight: c < 8 ? 1 : 0, ArrowUp: r ? -9 : 0, ArrowDown: r < 8 ? 9 : 0 }; if (e.key in mv) { e.preventDefault(); cells[i + mv[e.key]].focus(); } else if (e.key === 'Backspace' && !el.value && i) cells[i - 1].focus(); });
    el.addEventListener('paste', (e) => { const t = e.clipboardData?.getData('text') ?? ''; if (t.replace(/\s/g, '').length > 1) { e.preventDefault(); load(t); } });
    cells.push(el); board.append(el);
  }
  function draw() {
    const bad = conflicts(cur);
    cells.forEach((el, i) => { const v = cur[i] ? String(cur[i]) : ''; if (el.value !== v) el.value = v; const alt = boxOf(i) % 2; el.style.background = `var(${bad.has(i) ? '--danger-soft' : alt ? '--surface-2' : '--surface'})`; el.style.color = `var(${bad.has(i) ? '--danger' : given[i] ? '--text' : '--accent'})`; el.style.fontWeight = given[i] ? '750' : '500'; });
    stats.update([{ label: 'Numbers given', value: given.filter(Boolean).length }, { label: 'Cells left', value: cur.filter((x) => !x).length }]);
    setChildren(msg, bad.size ? notice('The red numbers repeat in a row, column or box.', 'error') : null);
  }
  function load(t: string) {
    // a drawn grid may use dashes as borders, so try without them first
    const all = [/[^0-9.*_xX]/g, /[^0-9.*_xX\-]/g].map((r) => t.replace(r, '').replace(/[^1-9]/g, '0')), d = all.find((x) => x.length === 81) ?? all[1];
    if (d.length !== 81) return toast(`A puzzle needs 81 characters. This has ${d.length}.`, 'error');
    given = d.split('').map(Number); cur = [...given]; draw();
  }
  function run(hint = false) {
    if (conflicts(cur).size) return draw();
    const res = solve(cur, 2);
    if (res.gaveUp && !res.sol) return setChildren(msg, notice('No solution was found in a reasonable time. Check the numbers you typed, or add more of them.', 'warn'));
    if (!res.sol) return setChildren(msg, notice('This puzzle has no solution. Check the numbers you typed.', 'error'));
    if (hint) {
      const empty = cur.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      if (!empty.length) return toast('The grid is already full');
      let bi = empty[0], bn = 10;
      for (const i of empty) { const s = new Set<number>(); for (let j = 0; j < 81; j++) if (cur[j] && (Math.floor(i / 9) === Math.floor(j / 9) || i % 9 === j % 9 || boxOf(i) === boxOf(j))) s.add(cur[j]); if (9 - s.size < bn) { bn = 9 - s.size; bi = i; } }
      cur[bi] = res.sol[bi]; draw(); cells[bi].focus();
      return setChildren(msg, notice(`Row ${Math.floor(bi / 9) + 1}, column ${(bi % 9) + 1} is ${res.sol[bi]}.${bn === 1 ? ' It is the only number that fits there.' : ''}`));
    }
    cur = res.sol; draw();
    setChildren(msg, notice(res.count > 1 ? 'Solved, but this puzzle has more than one solution. This is one of them.' : res.gaveUp ? 'Solved.' : 'Solved. This is the only solution.', res.count > 1 ? 'warn' : 'success'));
  }
  const paste = input({ placeholder: 'Paste 81 characters, 0 or . for empty', attrs: { 'aria-label': 'Puzzle as text' } });
  root.append(stack(sideLayout(panel('Solve', button('Solve the puzzle', { variant: 'primary', icon: 'wand-sparkles', onClick: () => run() }), button('Show one number', { icon: 'eye', onClick: () => run(true) }), h('div', { class: 'tk-row' }, button('Remove answers', { size: 'sm', icon: 'undo-2', onClick: () => { cur = [...given]; draw(); } }), button('Clear grid', { size: 'sm', icon: 'eraser', onClick: () => { given = Array(81).fill(0); cur = [...given]; draw(); cells[0].focus(); } }), button('Sample', { size: 'sm', variant: 'ghost', onClick: () => load(SAMPLE) })), field('Puzzle as text', paste), h('div', { class: 'tk-row' }, button('Load text', { size: 'sm', onClick: () => load(paste.value) }), copyButton(() => cur.join(''), 'Copy grid')), stats), panel('Grid', board, msg, h('div', { class: 'tk-hint', style: 'text-align:center' }, 'Type the numbers you have. Use the arrow keys to move.')))));
  draw();
};

const LEVEL: Record<string, [string, number]> = { easy: ['Easy', 40], medium: ['Medium', 33], hard: ['Hard', 28], expert: ['Expert', 25] };
const sudokuGen = sheetTool({
  filename: 'sudoku',
  regenerate: 'New puzzles',
  options: [
    { key: 'lv', label: 'Difficulty', type: 'select', default: 'medium', options: [{ value: 'easy', label: 'Easy (about 40 numbers)' }, { value: 'medium', label: 'Medium (about 33)' }, { value: 'hard', label: 'Hard (about 28)' }, { value: 'expert', label: 'Expert (about 25)' }] },
    { key: 'n', label: 'Number of puzzles', type: 'range', min: 1, max: 12, default: 2 }, { key: 'per', label: 'Puzzles per page', type: 'select', default: '2', options: ['1', '2', '4', '6'] }, { key: 'ans', label: 'Add answers', type: 'checkbox', default: true },
  ],
  build: (o, seed) => {
    const list = Array.from({ length: o.n }, (_, i) => ({ no: seed + i, ...makeSudoku(rng(seed + i), LEVEL[o.lv][1]) })), pages: Page[] = [];
    const lay = (per: number, ans: boolean) => {
      const [pc, pr] = ({ 1: [1, 1], 2: [1, 2], 4: [2, 2], 6: [2, 3] } as Record<number, number[]>)[per], cw = (A4.w - 60) / pc, ch = (A4.h - 110) / pr, size = Math.min(cw - 40, ch - 62, 600);
      for (let i = 0; i < list.length; i += per) {
        let s = txt(A4.w / 2, 52, ans ? 'Sudoku answers' : `Sudoku: ${LEVEL[o.lv][0]}`, { size: 24, weight: 700, anchor: 'middle' });
        list.slice(i, i + per).forEach((p, k) => { const x = 30 + (k % pc) * cw + (cw - size) / 2, y = 80 + Math.floor(k / pc) * ch; s += txt(x, y + 14, `Puzzle ${i + k + 1}`, { size: 14, weight: 700 }) + txt(x + size, y + 14, `No. ${p.no}`, { size: 11, fill: '#888', anchor: 'end' }) + sudokuSvg(x, y + 24, size, ans ? p.full : p.puzzle, ans ? p.puzzle : undefined); });
        pages.push(page(s));
      }
    };
    lay(+o.per, false);
    if (o.ans) lay(6, true);
    return { pages, stats: [{ label: 'Puzzles', value: list.length }, { label: 'Numbers given', value: [...new Set(list.map((p) => p.clues))].sort((a, b) => a - b).join(', ') }] };
  },
});

// ---------------------------------------------------------------- maze
const maze = sheetTool({
  filename: 'maze',
  regenerate: 'New maze',
  options: [
    { key: 'title', label: 'Title', type: 'text', default: 'Find the way out' },
    { key: 'w', label: 'Columns', type: 'range', min: 6, max: 60, default: 22 }, { key: 'hh', label: 'Rows', type: 'range', min: 6, max: 75, default: 28 },
    { key: 'kind', label: 'Path style', type: 'select', default: 'long', options: [{ value: 'long', label: 'Long winding paths' }, { value: 'short', label: 'Many short dead ends' }, { value: 'mix', label: 'Mixed' }] },
    { key: 'line', label: 'Wall thickness', type: 'range', min: 1, max: 6, default: 2, unit: 'px' }, { key: 'ans', label: 'Add the solution', type: 'checkbox', default: true },
  ],
  build: (o, seed) => {
    const W = o.w, H = o.hh, N = W * H, R = rng(seed), east = new Uint8Array(N), south = new Uint8Array(N), seen = new Uint8Array(N);
    const nb = (i: number) => { const x = i % W, r: number[] = []; if (x) r.push(i - 1); if (x < W - 1) r.push(i + 1); if (i >= W) r.push(i - W); if (i < N - W) r.push(i + W); return r; };
    const open = (a: number, b: number) => { const m = Math.min(a, b); if (Math.abs(a - b) === 1) east[m] = 1; else south[m] = 1; };
    const act = [R.int(N)]; seen[act[0]] = 1;
    while (act.length) {
      const k = o.kind === 'long' || (o.kind === 'mix' && R.next() < 0.7) ? act.length - 1 : R.int(act.length), i = act[k], f = nb(i).filter((j) => !seen[j]);
      if (!f.length) { act.splice(k, 1); continue; }
      const j = f[R.int(f.length)]; open(i, j); seen[j] = 1; act.push(j);
    }
    const prev = new Int32Array(N).fill(-1), q = [0]; prev[0] = 0;
    for (let a = 0; a < q.length; a++) for (const j of nb(q[a])) { const m = Math.min(q[a], j); if (prev[j] < 0 && (Math.abs(q[a] - j) === 1 ? east[m] : south[m])) { prev[j] = q[a]; q.push(j); } }
    const path = [N - 1]; while (path[path.length - 1] !== 0) path.push(prev[path[path.length - 1]]);
    const c = Math.min((A4.w - 100) / W, (A4.h - 190) / H), x0 = (A4.w - c * W) / 2, y0 = 118;
    let d = '';
    const seg = (x1: number, y1: number, x2: number, y2: number) => (d += `M${(x0 + x1 * c).toFixed(1)} ${(y0 + y1 * c).toFixed(1)}L${(x0 + x2 * c).toFixed(1)} ${(y0 + y2 * c).toFixed(1)}`);
    seg(1, 0, W, 0); seg(0, 0, 0, H); seg(W, 0, W, H); seg(0, H, W - 1, H);
    for (let i = 0; i < N; i++) { const x = i % W, y = Math.floor(i / W); if (x < W - 1 && !east[i]) seg(x + 1, y, x + 1, y + 1); if (y < H - 1 && !south[i]) seg(x, y + 1, x + 1, y + 1); }
    const P = (i: number) => `${(x0 + ((i % W) + 0.5) * c).toFixed(1)} ${(y0 + (Math.floor(i / W) + 0.5) * c).toFixed(1)}`;
    const mk = (ans: boolean) => page(txt(A4.w / 2, 56, (o.title || 'Maze') + (ans ? ' (solution)' : ''), { size: 25, weight: 700, anchor: 'middle' }) + txt(x0, y0 - 12, 'Start ↓', { size: 14, weight: 700 }) + txt(x0 + c * W, y0 + c * H + 24, '↓ Finish', { size: 14, weight: 700, anchor: 'end' }) + txt(A4.w / 2, A4.h - 22, `Maze no. ${seed}`, { size: 11, anchor: 'middle', fill: '#999' })
      + (ans ? `<path d="M${x0 + c / 2} ${y0 - 4}L${path.reverse().map(P).join('L')}L${x0 + (W - 0.5) * c} ${y0 + H * c + 4}" fill="none" stroke="#e4572e" stroke-width="${Math.max(1.5, c * 0.28).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/>` : '') + `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${o.line}" stroke-linecap="round"/>`);
    const len = path.length;
    return { pages: o.ans ? [mk(false), mk(true)] : [mk(false)], stats: [{ label: 'Size', value: `${W} × ${H}` }, { label: 'Squares on the route', value: len }] };
  },
});

// ---------------------------------------------------------------- crossword
interface W { w: string; clue: string }
interface Placed extends W { x: number; y: number; down: boolean; no: number }
function layout(words: W[], R: ReturnType<typeof rng>): { placed: Placed[]; w: number; h: number } {
  let best: Placed[] = [], bs = -Infinity;
  const tries = words.length > 25 ? 25 : 60;
  for (let t = 0; t < tries; t++) {
    const list = R.shuffle(words).sort((a, b) => b.w.length - a.w.length + (R.next() - 0.5) * 3), g = new Map<string, string>(), P: Placed[] = [];
    const at = (x: number, y: number) => g.get(x + ',' + y);
    let x1 = 0, y1 = 0, x2 = 0, y2 = 0;
    const put = (w: W, x: number, y: number, down: boolean) => { [...w.w].forEach((c, i) => g.set(`${x + (down ? 0 : i)},${y + (down ? i : 0)}`, c)); P.push({ ...w, x, y, down, no: 0 }); x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x + (down ? 0 : w.w.length - 1)); y2 = Math.max(y2, y + (down ? w.w.length - 1 : 0)); };
    put(list[0], 0, 0, R.next() < 0.5);
    let rest = list.slice(1), moved = true, cross = 0;
    while (rest.length && moved) {
      moved = false; const next: W[] = [];
      for (const w of rest) {
        let bx: [number, number, boolean, number] | null = null, sc = -Infinity;
        for (const p of P) for (let i = 0; i < p.w.length; i++) for (let j = 0; j < w.w.length; j++) {
          if (p.w[i] !== w.w[j]) continue;
          const down = !p.down, x = down ? p.x + i : p.x - j, y = down ? p.y - j : p.y + i, dx = down ? 0 : 1, dy = down ? 1 : 0, L = w.w.length;
          if (at(x - dx, y - dy) || at(x + dx * L, y + dy * L)) continue;
          let hit = 0, good = true;
          for (let k = 0; k < L && good; k++) { const cx = x + dx * k, cy = y + dy * k, c = at(cx, cy); if (c) { if (c !== w.w[k]) good = false; else hit++; } else if (at(cx + dy, cy + dx) || at(cx - dy, cy - dx)) good = false; }
          if (!good || hit === L) continue;
          const ww = Math.max(x2, x + dx * (L - 1)) - Math.min(x1, x) + 1, hh = Math.max(y2, y + dy * (L - 1)) - Math.min(y1, y) + 1;
          if (Math.max(ww, hh) > 26) continue;
          const s = hit * 12 - Math.max(ww, hh) * 2 - Math.abs(ww - hh) + R.next();
          if (s > sc) { sc = s; bx = [x, y, down, hit]; }
        }
        if (bx) { put(w, bx[0], bx[1], bx[2]); cross += bx[3]; moved = true; } else next.push(w);
      }
      rest = next;
    }
    const ww = x2 - x1 + 1, hh = y2 - y1 + 1, s = P.length * 1000 + cross * 5 - ww * hh * 0.3 - Math.abs(ww - hh);
    if (s > bs) { bs = s; best = P.map((p) => ({ ...p, x: p.x - x1, y: p.y - y1 })); }
  }
  const starts = [...new Map(best.map((p) => [`${p.x},${p.y}`, p])).values()].sort((a, b) => a.y - b.y || a.x - b.x);
  best.forEach((p) => (p.no = starts.findIndex((s) => s.x === p.x && s.y === p.y) + 1));
  return { placed: best, w: Math.max(...best.map((p) => p.x + (p.down ? 1 : p.w.length))), h: Math.max(...best.map((p) => p.y + (p.down ? p.w.length : 1))) };
}
const crossword = sheetTool({
  filename: 'crossword',
  regenerate: 'New layout',
  options: [
    { key: 'title', label: 'Title', type: 'text', default: 'Science crossword' },
    { key: 'words', label: 'Words and clues', hint: 'One per line: word | clue. Letters A to Z, or another alphabet without combining marks.', type: 'textarea', rows: 13, default: 'Gravity | Force that pulls things down\nOxygen | Gas we need to breathe\nMagnet | It attracts iron\nPlanet | Earth is one\nVolcano | Mountain that can erupt\nAtom | Tiny building block of matter\nEnergy | The ability to do work\nLens | Curved glass that bends light\nRoot | Part of a plant under the ground\nSkeleton | All the bones together\nIce | Frozen water\nOrbit | Path around a star or planet' },
    { key: 'bank', label: 'Show a word list as help', type: 'checkbox', default: false }, { key: 'ans', label: 'Add an answer page', type: 'checkbox', default: true },
  ],
  build: (o, seed) => {
    const seen = new Set<string>(), words: W[] = [], src = lines(o.words);
    for (const l of src) { const m = /^(.*?)(?:\s*[|:\t]\s*|\s+[-–]\s+)(.*)$/.exec(l), raw = (m ? m[1] : l).normalize('NFC'), w = raw.toLocaleUpperCase().replace(/[^\p{L}\p{N}]/gu, ''); if (/\p{M}/u.test(raw)) throw new Error(`"${raw}" uses combining marks, which a crossword cell cannot hold. Use words without vowel signs.`); if (w.length < 2 || seen.has(w)) continue; if (w.length > 20) throw new Error(`"${raw}" is longer than 20 letters.`); seen.add(w); words.push({ w, clue: m?.[2].trim() || '(write your own clue)' }); }
    if (words.length < 2) throw new Error('Enter at least two words.');
    if (words.length > 40) throw new Error('Use 40 words or fewer.');
    const { placed, w: gw, h: gh } = layout(words, rng(seed)), left = words.filter((w) => !placed.some((p) => p.w === w.w));
    const draw = (ans: boolean): Page[] => {
      const c = Math.min(674 / gw, 520 / gh, 40), x0 = (A4.w - c * gw) / 2, y0 = ans ? 110 : 134, pages: Page[] = [];
      let s = header(o.title || 'Crossword', A4.w, ans ? 'Answers' : '', !ans);
      const cells = new Map<string, string>(); placed.forEach((p) => [...p.w].forEach((q, i) => cells.set(`${p.x + (p.down ? 0 : i)},${p.y + (p.down ? i : 0)}`, q)));
      cells.forEach((q, k) => { const [x, y] = k.split(',').map(Number); s += rc(x0 + x * c, y0 + y * c, c, c, '#fff', INK, 1.1) + (ans ? txt(x0 + (x + 0.5) * c, y0 + (y + 0.5) * c + c * 0.24, q, { size: c * 0.56, weight: 700, anchor: 'middle' }) : ''); });
      placed.forEach((p) => (s += txt(x0 + p.x * c + 2.5, y0 + p.y * c + c * 0.29, String(p.no), { size: Math.max(6, c * 0.26), fill: '#444' })));
      if (ans) return [page(s)];
      let y = y0 + gh * c + 34; const colW = 325; let col = 0, top = y, low = y;
      const newPage = () => { pages.push(page(s)); s = ''; top = y = low = 60; col = 0; };
      const step = (need: number) => { if (y + need > 1090) { if (col === 0) { col = 1; y = top; } else newPage(); } };
      const items = [false, true].map((d) => ({ t: d ? 'Down' : 'Across', l: placed.filter((p) => p.down === d).sort((a, b) => a.no - b.no) })).filter((x) => x.l.length);
      items.forEach((it, i) => {
        if (i === 1 && col === 0) { col = 1; y = top; }
        step(40); s += txt(60 + col * 350, y, it.t, { size: 16, weight: 700 }); y += 22;
        for (const p of it.l) { const l = wrapText(`${p.no}. ${p.clue} (${p.w.length})`, colW, 13); step(l.length * 17); l.forEach((q, k) => { s += txt(60 + col * 350 + (k ? 16 : 0), y, q, { size: 13 }); y += 17; }); y += 3; low = Math.max(low, y); }
        y += 12;
      });
      if (o.bank) { const l = wrapText('Words: ' + placed.map((p) => p.w).sort().join(', '), 674, 12); if (low + l.length * 16 + 14 > 1100) newPage(); let yy = low + 18; for (const q of l) { s += txt(60, yy, q, { size: 12, fill: '#555' }); yy += 16; } }
      pages.push(page(s));
      return pages;
    };
    return { pages: [...draw(false), ...(o.ans ? draw(true) : [])], stats: [{ label: 'Words placed', value: `${placed.length} of ${words.length}` }, { label: 'Grid', value: `${gw} × ${gh}` }], warn: left.length ? `No shared letter spot for: ${left.map((x) => x.w).join(', ')}. Try "New layout" or change these words.` : undefined };
  },
});

export default { 'sudoku-solver': sudokuSolver, 'sudoku-generator': sudokuGen, 'maze-generator': maze, 'crossword-maker': crossword } as Record<string, ToolMount>;
