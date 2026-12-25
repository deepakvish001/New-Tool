// Text Diff (side by side, inline and unified patch with word/character highlights) and Markdown Diff.
import type { ToolMount } from '../types';
import { tools } from '../../lib/factories';
import { h, stack, panel, button, segmented, checkbox, select, setChildren, statGrid, debounce, fmt, copyText, toast, downloadText, notice, textarea, grid2, tabs } from '../../lib/ui';
import { injectCss, openTextButton } from '../data/_kit';
import { renderMarkdown } from './_md';

injectCss(
  'text-diff',
  `
.td-opts{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center}
.td-opts .tk-select{width:auto;min-width:200px}
.td-view{border:1px solid var(--border);border-radius:var(--radius);overflow:auto;max-height:70vh;background:var(--surface)}
.td-table{border-collapse:collapse;width:100%;font-family:var(--mono);font-size:.82rem;line-height:1.55;table-layout:fixed}
.td-table td{padding:0 8px;vertical-align:top;white-space:pre-wrap;word-break:break-word}
.td-table td.ln{width:48px;text-align:right;color:var(--text-3);-webkit-user-select:none;user-select:none;background:var(--surface-2);border-right:1px solid var(--border);font-size:.74rem;padding-top:1px}
.td-table td.sg{width:18px;text-align:center;-webkit-user-select:none;user-select:none;color:var(--text-3)}
.td-table tr.del td.tx,.td-table td.tx.del{background:color-mix(in srgb,var(--danger) 11%,transparent)}
.td-table tr.add td.tx,.td-table td.tx.add{background:color-mix(in srgb,var(--success) 12%,transparent)}
.td-table tr.del td.sg{color:var(--danger)}
.td-table tr.add td.sg{color:var(--success)}
.td-table td.tx.empty{background:repeating-linear-gradient(135deg,var(--surface-2) 0 6px,transparent 6px 12px)}
.td-table td.mid{border-left:1px solid var(--border)}
.td-table del{background:color-mix(in srgb,var(--danger) 30%,transparent);text-decoration:none;border-radius:3px}
.td-table ins{background:color-mix(in srgb,var(--success) 32%,transparent);text-decoration:none;border-radius:3px}
.td-table tr.gap td{background:var(--surface-2);color:var(--text-3);text-align:center;cursor:pointer;font-family:var(--font);font-size:.78rem;padding:3px}
.td-table tr.gap td:hover{color:var(--accent)}
.td-patch{font-family:var(--mono);font-size:.82rem;white-space:pre;margin:0;padding:10px 12px;line-height:1.5}
.td-patch .a{color:var(--success)}.td-patch .d{color:var(--danger)}.td-patch .hh{color:var(--accent)}
.td-same{padding:28px;text-align:center;color:var(--success);font-weight:600}
.mdd-block{position:relative;padding:6px 12px 6px 16px;border-left:4px solid transparent;margin:4px 0;border-radius:6px}
.mdd-block.add{border-left-color:var(--success);background:color-mix(in srgb,var(--success) 8%,transparent)}
.mdd-block.del{border-left-color:var(--danger);background:color-mix(in srgb,var(--danger) 8%,transparent);opacity:.85}
.mdd-block.del>*{text-decoration:line-through;text-decoration-color:color-mix(in srgb,var(--danger) 60%,transparent)}
.mdd-tag{position:absolute;right:8px;top:6px;font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em}
.mdd-block.add .mdd-tag{color:var(--success)}.mdd-block.del .mdd-tag{color:var(--danger)}
`,
);

type Row = { t: 'same' | 'del' | 'add' | 'chg'; a?: string; b?: string; an?: number; bn?: number };
export interface DiffOpts {
  ignoreCase?: boolean;
  ignoreWs?: boolean;
  ignoreBlank?: boolean;
}

export async function lineRows(a: string, b: string, o: DiffOpts): Promise<Row[] | null> {
  const { diffArrays } = await import('diff');
  const split = (s: string) => (s === '' ? [] : s.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n'));
  let A = split(a);
  let B = split(b);
  const an = A.map((_, i) => i + 1);
  const bn = B.map((_, i) => i + 1);
  let aIdx = an;
  let bIdx = bn;
  if (o.ignoreBlank) {
    aIdx = an.filter((_, i) => A[i].trim() !== '');
    bIdx = bn.filter((_, i) => B[i].trim() !== '');
    A = aIdx.map((n) => split(a)[n - 1]);
    B = bIdx.map((n) => split(b)[n - 1]);
  }
  const norm = (l: string) => {
    let x = o.ignoreWs ? l.trim().replace(/\s+/g, ' ') : l;
    if (o.ignoreCase) x = x.toLowerCase();
    return x;
  };
  const chunks = diffArrays(A, B, { comparator: (x: string, y: string) => norm(x) === norm(y), timeout: 8000 } as any) as unknown as { value: string[]; count?: number; added?: boolean; removed?: boolean }[] | undefined;
  if (!chunks) return null;
  const rows: Row[] = [];
  let i = 0;
  let j = 0;
  for (let k = 0; k < chunks.length; k++) {
    const c = chunks[k];
    const n = c.count ?? c.value.length;
    if (!c.added && !c.removed) {
      for (let x = 0; x < n; x++) rows.push({ t: 'same', a: A[i + x], b: B[j + x], an: aIdx[i + x], bn: bIdx[j + x] });
      i += n;
      j += n;
    } else if (c.removed) {
      const next = chunks[k + 1];
      const addN = next?.added ? (next.count ?? next.value.length) : 0;
      const pair = Math.min(n, addN);
      for (let x = 0; x < pair; x++) rows.push({ t: 'chg', a: A[i + x], b: B[j + x], an: aIdx[i + x], bn: bIdx[j + x] });
      for (let x = pair; x < n; x++) rows.push({ t: 'del', a: A[i + x], an: aIdx[i + x] });
      for (let x = pair; x < addN; x++) rows.push({ t: 'add', b: B[j + x], bn: bIdx[j + x] });
      i += n;
      j += addN;
      if (addN) k++;
    } else {
      for (let x = 0; x < n; x++) rows.push({ t: 'add', b: B[j + x], bn: bIdx[j + x] });
      j += n;
    }
  }
  return rows;
}

async function intra(a: string, b: string, mode: string, ignoreCase: boolean): Promise<[Node, Node]> {
  const fa = document.createDocumentFragment();
  const fb = document.createDocumentFragment();
  if (mode === 'none' || a.length + b.length > 20000) {
    fa.append(a);
    fb.append(b);
    return [fa, fb];
  }
  const d = await import('diff');
  const parts = (mode === 'chars' ? d.diffChars(a, b, { ignoreCase }) : d.diffWordsWithSpace(a, b, { ignoreCase } as any)) ?? [];
  for (const p of parts) {
    if (p.added) fb.append(h('ins', null, p.value));
    else if (p.removed) fa.append(h('del', null, p.value));
    else {
      fa.append(p.value);
      fb.append(p.value);
    }
  }
  return [fa, fb];
}

export interface RenderOpts {
  view: 'split' | 'inline';
  hl: string;
  context: number; // -1 = all
  ignoreCase: boolean;
}
const MAX_ROWS = 30000;
export async function renderRows(rows: Row[], o: RenderOpts): Promise<HTMLElement> {
  if (!rows.some((r) => r.t !== 'same')) return h('div', { class: 'td-same' }, '✓ The two texts are identical' + (rows.length ? '' : ' (both empty)'));
  const tbody = h('tbody');
  const table = h('table', { class: 'td-table' }, o.view === 'split' ? h('colgroup', null, h('col', { style: 'width:48px' }), h('col'), h('col', { style: 'width:48px' }), h('col')) : h('colgroup', null, h('col', { style: 'width:48px' }), h('col', { style: 'width:48px' }), h('col', { style: 'width:18px' }), h('col')), tbody);
  // which rows are visible with context
  const show = new Uint8Array(rows.length);
  if (o.context < 0) show.fill(1);
  else
    rows.forEach((r, i) => {
      if (r.t !== 'same') for (let k = Math.max(0, i - o.context); k <= Math.min(rows.length - 1, i + o.context); k++) show[k] = 1;
    });
  const td = (cls: string, ...c: (Node | string)[]) => h('td', { class: cls }, ...c);
  let count = 0;
  const appendRow = async (r: Row, target: HTMLElement | DocumentFragment) => {
    if (o.view === 'split') {
      if (r.t === 'chg') {
        const [x, y] = await intra(r.a!, r.b!, o.hl, o.ignoreCase);
        target.append(h('tr', { class: 'chg' }, td('ln', String(r.an)), td('tx del', x), td('ln mid', String(r.bn)), td('tx add', y)));
      } else if (r.t === 'del') target.append(h('tr', { class: 'del' }, td('ln', String(r.an)), td('tx del', r.a!), td('ln mid', ''), td('tx empty')));
      else if (r.t === 'add') target.append(h('tr', { class: 'add' }, td('ln', ''), td('tx empty'), td('ln mid', String(r.bn)), td('tx add', r.b!)));
      else target.append(h('tr', null, td('ln', String(r.an)), td('tx', r.a!), td('ln mid', String(r.bn)), td('tx', r.b!)));
    } else {
      if (r.t === 'chg') {
        const [x, y] = await intra(r.a!, r.b!, o.hl, o.ignoreCase);
        target.append(h('tr', { class: 'del' }, td('ln', String(r.an)), td('ln', ''), td('sg', '−'), td('tx', x)), h('tr', { class: 'add' }, td('ln', ''), td('ln', String(r.bn)), td('sg', '+'), td('tx', y)));
      } else if (r.t === 'del') target.append(h('tr', { class: 'del' }, td('ln', String(r.an)), td('ln', ''), td('sg', '−'), td('tx', r.a!)));
      else if (r.t === 'add') target.append(h('tr', { class: 'add' }, td('ln', ''), td('ln', String(r.bn)), td('sg', '+'), td('tx', r.b!)));
      else target.append(h('tr', null, td('ln', String(r.an)), td('ln', String(r.bn)), td('sg', ''), td('tx', r.a!)));
    }
  };
  for (let i = 0; i < rows.length && count < MAX_ROWS; ) {
    if (show[i]) {
      await appendRow(rows[i], tbody);
      count++;
      i++;
      continue;
    }
    let j = i;
    while (j < rows.length && !show[j]) j++;
    const hidden = rows.slice(i, j);
    const gap = h('tr', { class: 'gap', title: 'Show these lines' }, h('td', { colspan: 4 }, `⋯ ${hidden.length} unchanged line${hidden.length === 1 ? '' : 's'} (click to show)`));
    gap.addEventListener('click', async () => {
      const frag = document.createDocumentFragment();
      for (const r of hidden) await appendRow(r, frag);
      gap.replaceWith(frag);
    });
    tbody.append(gap);
    i = j;
  }
  const wrap = h('div', { class: 'td-view' }, table);
  if (count >= MAX_ROWS) wrap.append(h('div', { class: 'tk-hint', style: 'padding:8px' }, `Showing the first ${fmt(MAX_ROWS)} rows. Download the patch to see everything.`));
  return wrap;
}

function patchView(patch: string) {
  const pre = h('pre', { class: 'td-patch' });
  for (const l of patch.split('\n')) {
    const cls = l.startsWith('+') && !l.startsWith('+++') ? 'a' : l.startsWith('-') && !l.startsWith('---') ? 'd' : l.startsWith('@@') ? 'hh' : '';
    pre.append(cls ? h('span', { class: cls }, l) : l, '\n');
  }
  return h('div', { class: 'td-view' }, pre);
}

const SAMPLE_A = `Tuloza release checklist
1. Update the version number
2. Run the test suite
3. Build the production bundle
4. Write release notes
5. Publish to the CDN

Contact: team@example.com`;
const SAMPLE_B = `Tuloza release checklist
1. Update the version number in package.json
2. Run the full test suite
3. Build the production bundle
4. Publish to the CDN
5. Announce the release

Contact: release-team@example.com`;

const textDiff: ToolMount = (root) => {
  const a = textarea({ rows: 14, mono: true, value: SAMPLE_A, wrap: false, placeholder: 'Original text' });
  const b = textarea({ rows: 14, mono: true, value: SAMPLE_B, wrap: false, placeholder: 'Changed text' });
  const view = segmented(
    [
      { value: 'split', label: 'Side by side' },
      { value: 'inline', label: 'Inline' },
      { value: 'patch', label: 'Unified patch' },
    ],
    { value: window.innerWidth < 800 ? 'inline' : 'split', onChange: () => run() },
  );
  const hl = select(
    [
      { value: 'words', label: 'Highlight changed words' },
      { value: 'chars', label: 'Highlight changed characters' },
      { value: 'none', label: 'No highlights' },
    ],
    { value: 'words', onChange: () => run() },
  );
  const ctxSel = select(
    [
      { value: '-1', label: 'Show all lines' },
      { value: '3', label: '3 lines of context' },
      { value: '10', label: '10 lines of context' },
      { value: '0', label: 'Only changes' },
    ],
    { value: '-1', onChange: () => run() },
  );
  const ic = checkbox('Ignore case', { onChange: () => run() });
  const iw = checkbox('Ignore whitespace', { onChange: () => run() });
  const ib = checkbox('Ignore blank lines', { onChange: () => run() });
  const st = statGrid();
  const out = h('div');
  let patch = '';
  let seq = 0;
  async function run() {
    const my = ++seq;
    const o = { ignoreCase: ic.input.checked, ignoreWs: iw.input.checked, ignoreBlank: ib.input.checked };
    const rows = await lineRows(a.value, b.value, o);
    if (my !== seq) return;
    if (!rows) return setChildren(out, notice('These texts are too different to compare quickly. Try smaller inputs.', 'warn'));
    const add = rows.filter((r) => r.t === 'add').length;
    const del = rows.filter((r) => r.t === 'del').length;
    const chg = rows.filter((r) => r.t === 'chg').length;
    const same = rows.filter((r) => r.t === 'same').length;
    const total = rows.length + chg;
    st.update([
      { label: 'Added lines', value: fmt(add), hint: 'only in the changed text' },
      { label: 'Removed lines', value: fmt(del), hint: 'only in the original' },
      { label: 'Modified lines', value: fmt(chg) },
      { label: 'Unchanged lines', value: fmt(same) },
      { label: 'Similarity', value: total ? `${fmt((same * 2 * 100) / Math.max(1, same * 2 + add + del + chg * 2), 1)}%` : '100%' },
    ]);
    const d = await import('diff');
    patch = (d.createTwoFilesPatch('original.txt', 'changed.txt', a.value, b.value, '', '', { context: 3, ignoreWhitespace: o.ignoreWs } as any) as string | undefined) ?? '';
    if (my !== seq) return;
    if (view.value === 'patch') setChildren(out, add + del + chg ? patchView(patch) : h('div', { class: 'td-same' }, '✓ The two texts are identical'));
    else setChildren(out, await renderRows(rows, { view: view.value as any, hl: hl.value, context: Number(ctxSel.value), ignoreCase: o.ignoreCase }));
  }
  const rerun = debounce(run, 250);
  a.addEventListener('input', rerun);
  b.addEventListener('input', rerun);
  const [fa, oa] = openTextButton((t) => ((a.value = t), run()));
  const [fb, ob] = openTextButton((t) => ((b.value = t), run()));
  root.append(
    stack(
      grid2(
        panel({ title: 'Original', actions: [fa, oa, button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => ((a.value = ''), run()) })] }, a),
        panel({ title: 'Changed', actions: [fb, ob, button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => ((b.value = ''), run()) })] }, b),
      ),
      panel(
        null,
        h(
          'div',
          { class: 'td-opts' },
          view,
          hl,
          ctxSel,
          ic,
          iw,
          ib,
          h('span', { style: 'flex:1' }),
          button('Swap', { size: 'sm', icon: 'arrow-left-right', onClick: () => { const t = a.value; a.value = b.value; b.value = t; run(); } }),
          button('Copy patch', { size: 'sm', icon: 'copy', onClick: () => copyText(patch).then(() => toast('Patch copied')) }),
          button('Download .diff', { size: 'sm', icon: 'download', onClick: () => downloadText(patch, 'changes.diff', 'text/x-diff') }),
        ),
      ),
      st,
      out,
    ),
  );
  run();
};

// --- Markdown diff ---------------------------------------------------------------------------------
function mdBlocks(md: string): string[] {
  const out: string[] = [];
  let cur: string[] = [];
  let fence: string | null = null;
  for (const l of md.replace(/\r\n?/g, '\n').split('\n')) {
    const f = l.match(/^\s{0,3}(```|~~~)/);
    if (fence) {
      cur.push(l);
      if (f && l.trim().startsWith(fence)) {
        fence = null;
        out.push(cur.join('\n'));
        cur = [];
      }
      continue;
    }
    if (f) {
      if (cur.length) out.push(cur.join('\n'));
      cur = [l];
      fence = f[1];
      continue;
    }
    if (!l.trim()) {
      if (cur.length) out.push(cur.join('\n'));
      cur = [];
    } else if (/^\s{0,3}#{1,6}\s/.test(l)) {
      if (cur.length) out.push(cur.join('\n'));
      out.push(l);
      cur = [];
    } else cur.push(l);
  }
  if (cur.length) out.push(cur.join('\n'));
  return out;
}
const MD_A = `# Getting started\n\nInstall the package and run the setup wizard.\n\n## Requirements\n\n- Node 18 or newer\n- 2 GB of free disk space\n\n## Usage\n\nRun \`tuloza start\` to open the dashboard.`;
const MD_B = `# Getting started\n\nInstall the package, then run the setup wizard.\n\n## Requirements\n\n- Node 20 or newer\n- 2 GB of free disk space\n- A modern browser\n\n## Usage\n\nRun \`tuloza start\` to open the dashboard.\n\n> Tip: everything runs locally.`;

const markdownDiff: ToolMount = (root) => {
  const a = textarea({ rows: 14, mono: true, value: MD_A });
  const b = textarea({ rows: 14, mono: true, value: MD_B });
  const out = h('div');
  const st = statGrid();
  let mode = 'rendered';
  const bar = tabs(
    [
      { id: 'rendered', label: 'Rendered changes' },
      { id: 'source', label: 'Source changes' },
    ],
    { onChange: (id) => ((mode = id), run()) },
  );
  let seq = 0;
  async function run() {
    const my = ++seq;
    const A = mdBlocks(a.value);
    const B = mdBlocks(b.value);
    const { diffArrays } = await import('diff');
    const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
    const chunks = ((diffArrays(A, B, { comparator: (x: string, y: string) => norm(x) === norm(y) } as any) ?? []) as unknown) as { value: string[]; added?: boolean; removed?: boolean }[];
    let added = 0,
      removed = 0,
      same = 0;
    for (const c of chunks) (c.added ? (added += c.value.length) : c.removed ? (removed += c.value.length) : (same += c.value.length));
    st.update([
      { label: 'Blocks added', value: added },
      { label: 'Blocks removed', value: removed },
      { label: 'Blocks unchanged', value: same },
    ]);
    if (mode === 'source') {
      const rows = await lineRows(a.value, b.value, {});
      if (my !== seq) return;
      return setChildren(out, rows ? await renderRows(rows, { view: 'split', hl: 'words', context: -1, ignoreCase: false }) : notice('Too different to compare.', 'warn'));
    }
    const frag = h('div', { class: 'md-body', style: 'padding:8px 4px' });
    let ai = 0;
    let bi = 0;
    for (const c of chunks) {
      const n = c.value.length;
      if (c.removed) {
        for (let k = 0; k < n; k++) frag.append(await block(A[ai + k], 'del'));
        ai += n;
      } else if (c.added) {
        for (let k = 0; k < n; k++) frag.append(await block(B[bi + k], 'add'));
        bi += n;
      } else {
        for (let k = 0; k < n; k++) frag.append(await block(B[bi + k], ''));
        ai += n;
        bi += n;
      }
    }
    if (my !== seq) return;
    setChildren(out, added + removed ? h('div', { class: 'td-view', style: 'padding:6px' }, frag) : h('div', { class: 'td-same' }, '✓ No differences in content'));
  }
  async function block(md: string, kind: '' | 'add' | 'del') {
    const el = h('div', { class: 'mdd-block ' + kind });
    const inner = h('div');
    inner.innerHTML = await renderMarkdown(md); // sanitized by DOMPurify
    el.append(...inner.childNodes);
    if (kind) el.append(h('span', { class: 'mdd-tag' }, kind === 'add' ? 'added' : 'removed'));
    return el;
  }
  const rerun = debounce(run, 300);
  a.addEventListener('input', rerun);
  b.addEventListener('input', rerun);
  root.append(
    stack(
      grid2(panel({ title: 'Original Markdown', actions: [...openTextButton((t) => ((a.value = t), run()), '.md,.markdown,.txt')] }, a), panel({ title: 'Changed Markdown', actions: [...openTextButton((t) => ((b.value = t), run()), '.md,.markdown,.txt')] }, b)),
      st,
      panel(null, h('div', { class: 'tk-col' }, bar, out)),
    ),
  );
  run();
};

export default tools({ 'text-diff': textDiff, 'markdown-diff': markdownDiff });
