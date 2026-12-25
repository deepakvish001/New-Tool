// Diff checker: side-by-side or unified line diff with word/character highlights and ignore options.
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  textarea,
  segmented,
  checkbox,
  button,
  notice,
  setChildren,
  statGrid,
  debounce,
  downloadButton,
  readText,
  copyButton,
  type Child,
} from '../../lib/ui';
import { diffArrays, diffWordsWithSpace, diffChars, createTwoFilesPatch } from 'diff';
import { ensureStyles, injectStyle } from './_dev';

interface Line {
  text: string;
  no: number;
}
type Row =
  | { t: 'same'; l: Line; r: Line }
  | { t: 'chg'; l: Line; r: Line }
  | { t: 'del'; l: Line }
  | { t: 'add'; r: Line }
  | { t: 'skip'; n: number; id: number };

const SAMPLE_A = `function greet(name) {
  // Say hello to the user
  const message = "Hello, " + name + "!";
  console.log(message);
  return message;
}

const users = ["Asha", "Ben", "Chen"];
users.forEach(greet);
export default greet;`;
const SAMPLE_B = `function greet(name, greeting = "Hello") {
  // Say hello to the user
  const message = \`\${greeting}, \${name}!\`;
  console.log(message);
  return message;
}

const users = ["Asha", "Ben", "Chen", "Dara"];
users.forEach((u) => greet(u));

export default greet;`;

const mount: ToolMount = (root) => {
  ensureStyles();
  injectStyle(
    'dv-diff',
    `.dv-diff-wrap{border:1px solid var(--border);border-radius:var(--radius-sm);overflow:auto;max-height:75vh;background:var(--surface)}
.dv-diff{width:100%;border-collapse:collapse;table-layout:fixed;font-family:var(--mono);font-size:12.5px;line-height:1.6;font-variant-ligatures:none}
.dv-diff td{vertical-align:top;padding:0 8px;white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal}
.dv-diff td.ln{width:3.6em;text-align:right;color:var(--text-3);-webkit-user-select:none;user-select:none;padding:0 6px;background:var(--surface-2)}
.dv-diff td.sg{width:1.4em;-webkit-user-select:none;user-select:none;color:var(--text-3);padding:0 2px;text-align:center}
.dv-diff td.del,.dv-diff td.sg.del{background:color-mix(in srgb,var(--danger) 11%,transparent)}
.dv-diff td.add,.dv-diff td.sg.add{background:color-mix(in srgb,var(--success) 12%,transparent)}
.dv-diff td.ln.del{background:color-mix(in srgb,var(--danger) 18%,var(--surface-2));color:var(--danger)}
.dv-diff td.ln.add{background:color-mix(in srgb,var(--success) 18%,var(--surface-2));color:var(--success)}
.dv-diff td.none{background:repeating-linear-gradient(135deg,var(--surface-2) 0 6px,var(--surface) 6px 12px)}
.dv-diff ins{background:color-mix(in srgb,var(--success) 34%,transparent);text-decoration:none;border-radius:2px}
.dv-diff del{background:color-mix(in srgb,var(--danger) 30%,transparent);text-decoration:none;border-radius:2px}
.dv-diff tr.skip td{background:var(--accent-soft);color:var(--accent);text-align:center;cursor:pointer;font-family:var(--font);font-size:12.5px;padding:3px}
.dv-diff tr.skip td:hover{text-decoration:underline}
.dv-diff td.mid{width:1px;background:var(--border);padding:0}
.dv-diff-in textarea{min-height:220px}`,
  );

  const left = textarea({ rows: 12, mono: true, placeholder: 'Paste the original text', value: SAMPLE_A, wrap: false });
  const right = textarea({ rows: 12, mono: true, placeholder: 'Paste the changed text', value: SAMPLE_B, wrap: false });
  const narrow = window.innerWidth < 760;
  const view = segmented(
    [
      { value: 'split', label: 'Side by side' },
      { value: 'unified', label: 'Unified' },
    ],
    { value: narrow ? 'unified' : 'split', onChange: () => render() },
  );
  const gran = segmented(
    [
      { value: 'word', label: 'Words' },
      { value: 'char', label: 'Characters' },
      { value: 'none', label: 'Lines only' },
    ],
    { value: 'word', onChange: () => render() },
  );
  const ignWs = checkbox('Ignore whitespace', { onChange: () => compute() });
  const ignCase = checkbox('Ignore case', { onChange: () => compute() });
  const ignBlank = checkbox('Ignore blank lines', { onChange: () => compute() });
  const onlyChanges = checkbox('Collapse unchanged lines', { checked: true, onChange: () => render() });
  const live = checkbox('Live', { checked: true });
  const stats = statGrid();
  const out = h('div');
  const err = h('div');
  let rows: Row[] = [];
  const expanded = new Set<number>();

  function fileButton(ta: HTMLTextAreaElement) {
    const fi = h('input', { type: 'file', style: 'display:none' });
    fi.addEventListener('change', async () => {
      const f = fi.files?.[0];
      if (f) {
        ta.value = await readText(f);
        compute();
      }
      fi.value = '';
    });
    return [fi, button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fi.click() })];
  }

  function norm(s: string) {
    let t = s;
    if (ignWs.input.checked) t = t.replace(/\s+/g, ' ').trim();
    if (ignCase.input.checked) t = t.toLowerCase();
    return t;
  }

  function compute() {
    setChildren(err);
    expanded.clear();
    const a = left.value.replace(/\r\n?/g, '\n');
    const b = right.value.replace(/\r\n?/g, '\n');
    const toLines = (s: string): Line[] => {
      if (s === '') return [];
      const arr = s.split('\n');
      if (arr.length > 1 && arr[arr.length - 1] === '') arr.pop();
      return arr.map((text, i) => ({ text, no: i + 1 }));
    };
    let la = toLines(a);
    let lb = toLines(b);
    if (ignBlank.input.checked) {
      la = la.filter((l) => l.text.trim() !== '');
      lb = lb.filter((l) => l.text.trim() !== '');
    }
    const t0 = performance.now();
    const changes = (diffArrays as any)(la, lb, { comparator: (x: Line, y: Line) => norm(x.text) === norm(y.text), timeout: 8000 }) as { added: boolean; removed: boolean; count: number }[] | undefined;
    if (!changes) {
      setChildren(err, notice('These texts are too different to compare quickly. Try smaller inputs.', 'warn'));
      return;
    }
    const res: Row[] = [];
    let i = 0;
    let j = 0;
    for (let k = 0; k < changes.length; k++) {
      const c = changes[k];
      if (!c.added && !c.removed) {
        for (let n = 0; n < c.count; n++) res.push({ t: 'same', l: la[i++], r: lb[j++] });
      } else if (c.removed) {
        const next = changes[k + 1];
        const dels = la.slice(i, i + c.count);
        i += c.count;
        if (next && next.added) {
          const adds = lb.slice(j, j + next.count);
          j += next.count;
          k++;
          const m = Math.max(dels.length, adds.length);
          for (let n = 0; n < m; n++) {
            if (dels[n] && adds[n]) res.push({ t: 'chg', l: dels[n], r: adds[n] });
            else if (dels[n]) res.push({ t: 'del', l: dels[n] });
            else res.push({ t: 'add', r: adds[n] });
          }
        } else dels.forEach((l) => res.push({ t: 'del', l }));
      } else {
        lb.slice(j, j + c.count).forEach((r) => res.push({ t: 'add', r }));
        j += c.count;
      }
    }
    rows = res;
    const same = res.filter((r) => r.t === 'same').length;
    const chg = res.filter((r) => r.t === 'chg').length;
    const del = res.filter((r) => r.t === 'del').length + chg;
    const add = res.filter((r) => r.t === 'add').length + chg;
    const sim = la.length + lb.length ? (2 * same) / (la.length + lb.length) : 1;
    stats.update([
      { label: 'Added lines', value: `+${add}` },
      { label: 'Removed lines', value: `−${del}` },
      { label: 'Unchanged lines', value: same },
      { label: 'Similarity', value: `${Math.round(sim * 1000) / 10}%` },
      { label: 'Compared in', value: `${Math.max(1, Math.round(performance.now() - t0))} ms` },
    ]);
    render();
  }

  function inline(a: string, b: string): [Child[], Child[]] {
    if (gran.value === 'none') return [[a], [b]];
    const parts = gran.value === 'char' ? diffChars(a, b, { ignoreCase: ignCase.input.checked }) : diffWordsWithSpace(a, b, { ignoreCase: ignCase.input.checked });
    const L: Child[] = [];
    const R: Child[] = [];
    for (const p of parts) {
      if (p.added) R.push(h('ins', null, p.value));
      else if (p.removed) L.push(h('del', null, p.value));
      else {
        L.push(p.value);
        R.push(p.value);
      }
    }
    return [L, R];
  }

  function collapsed(): Row[] {
    if (!onlyChanges.input.checked) return rows;
    const CTX = 3;
    const keep = rows.map((r) => r.t !== 'same');
    const near = rows.map((_, idx) => {
      for (let d = -CTX; d <= CTX; d++) if (keep[idx + d]) return true;
      return false;
    });
    const outRows: Row[] = [];
    let run: Row[] = [];
    let runId = 0;
    const flush = () => {
      if (!run.length) return;
      const id = runId++;
      if (run.length > 1 && !expanded.has(id)) outRows.push({ t: 'skip', n: run.length, id });
      else outRows.push(...run);
      run = [];
    };
    rows.forEach((r, idx) => {
      if (near[idx]) {
        flush();
        outRows.push(r);
      } else run.push(r);
    });
    flush();
    return outRows;
  }

  function render() {
    const list = collapsed();
    if (!rows.length) {
      setChildren(out, h('div', { class: 'tk-hint' }, 'Both texts are empty.'));
      return;
    }
    if (!rows.some((r) => r.t !== 'same')) {
      setChildren(out, notice(ignWs.input.checked || ignCase.input.checked || ignBlank.input.checked ? 'No differences (with the selected ignore options).' : 'The two texts are identical.', 'success'));
      return;
    }
    const split = view.value === 'split';
    const trs: HTMLElement[] = [];
    const skipRow = (r: Extract<Row, { t: 'skip' }>) =>
      h('tr', { class: 'skip', onClick: () => { expanded.add(r.id); render(); } }, h('td', { colspan: split ? 7 : 4 }, `⋯ Show ${r.n} unchanged lines`));
    for (const r of list.slice(0, 20000)) {
      if (r.t === 'skip') {
        trs.push(skipRow(r));
        continue;
      }
      if (split) {
        if (r.t === 'same')
          trs.push(h('tr', null, h('td', { class: 'ln' }, r.l.no), h('td', { class: 'sg' }), h('td', null, r.l.text), h('td', { class: 'mid' }), h('td', { class: 'ln' }, r.r.no), h('td', { class: 'sg' }), h('td', null, r.r.text)));
        else if (r.t === 'chg') {
          const [L, R] = inline(r.l.text, r.r.text);
          trs.push(h('tr', null, h('td', { class: 'ln del' }, r.l.no), h('td', { class: 'sg del' }, '−'), h('td', { class: 'del' }, L), h('td', { class: 'mid' }), h('td', { class: 'ln add' }, r.r.no), h('td', { class: 'sg add' }, '+'), h('td', { class: 'add' }, R)));
        } else if (r.t === 'del')
          trs.push(h('tr', null, h('td', { class: 'ln del' }, r.l.no), h('td', { class: 'sg del' }, '−'), h('td', { class: 'del' }, r.l.text), h('td', { class: 'mid' }), h('td', { class: 'ln none' }), h('td', { class: 'sg none' }), h('td', { class: 'none' })));
        else
          trs.push(h('tr', null, h('td', { class: 'ln none' }), h('td', { class: 'sg none' }), h('td', { class: 'none' }), h('td', { class: 'mid' }), h('td', { class: 'ln add' }, r.r.no), h('td', { class: 'sg add' }, '+'), h('td', { class: 'add' }, r.r.text)));
      } else {
        if (r.t === 'same') trs.push(h('tr', null, h('td', { class: 'ln' }, r.l.no), h('td', { class: 'ln' }, r.r.no), h('td', { class: 'sg' }), h('td', null, r.l.text)));
        else if (r.t === 'chg') {
          const [L, R] = inline(r.l.text, r.r.text);
          trs.push(h('tr', null, h('td', { class: 'ln del' }, r.l.no), h('td', { class: 'ln del' }), h('td', { class: 'sg del' }, '−'), h('td', { class: 'del' }, L)));
          trs.push(h('tr', null, h('td', { class: 'ln add' }), h('td', { class: 'ln add' }, r.r.no), h('td', { class: 'sg add' }, '+'), h('td', { class: 'add' }, R)));
        } else if (r.t === 'del') trs.push(h('tr', null, h('td', { class: 'ln del' }, r.l.no), h('td', { class: 'ln del' }), h('td', { class: 'sg del' }, '−'), h('td', { class: 'del' }, r.l.text)));
        else trs.push(h('tr', null, h('td', { class: 'ln add' }), h('td', { class: 'ln add' }, r.r.no), h('td', { class: 'sg add' }, '+'), h('td', { class: 'add' }, r.r.text)));
      }
    }
    const colgroup = split
      ? h('colgroup', null, h('col', { style: 'width:3.6em' }), h('col', { style: 'width:1.4em' }), h('col'), h('col', { style: 'width:1px' }), h('col', { style: 'width:3.6em' }), h('col', { style: 'width:1.4em' }), h('col'))
      : h('colgroup', null, h('col', { style: 'width:3.6em' }), h('col', { style: 'width:3.6em' }), h('col', { style: 'width:1.4em' }), h('col'));
    setChildren(out, h('div', { class: 'dv-diff-wrap' }, h('table', { class: 'dv-diff' }, colgroup, h('tbody', null, trs))), list.length > 20000 ? notice('Showing the first 20,000 rows.', 'info') : null);
  }

  const patch = () => createTwoFilesPatch('original.txt', 'changed.txt', left.value, right.value, '', '', { context: 3 });
  const go = debounce(() => {
    if (live.input.checked) compute();
  }, 250);
  left.addEventListener('input', go);
  right.addEventListener('input', go);

  root.append(
    stack(
      h(
        'div',
        { class: 'tk-grid-2 dv-diff-in' },
        panel({ title: 'Original', actions: [...fileButton(left), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => { left.value = ''; compute(); } })] }, left),
        panel({ title: 'Changed', actions: [...fileButton(right), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => { right.value = ''; compute(); } })] }, right),
      ),
      panel(
        null,
        h(
          'div',
          { class: 'dv-flex', style: 'gap:14px' },
          button('Compare', { variant: 'primary', icon: 'play', onClick: () => compute() }),
          button('Swap', { icon: 'arrow-left-right', onClick: () => { const t = left.value; left.value = right.value; right.value = t; compute(); } }),
          button('Sample', { variant: 'ghost', onClick: () => { left.value = SAMPLE_A; right.value = SAMPLE_B; compute(); } }),
          view,
          gran,
        ),
        h('div', { class: 'dv-flex', style: 'gap:18px;margin-top:12px' }, ignWs, ignCase, ignBlank, onlyChanges, live),
      ),
      err,
      stats,
      panel({ title: 'Differences', actions: [copyButton(patch, 'Copy patch'), downloadButton('Download .patch', patch, 'changes.patch', 'text/x-diff')] }, out),
    ),
  );
  compute();
};

export default mount;
