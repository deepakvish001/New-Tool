// Smaller JSON tools sharing the JSON engine in _json.ts.
import type { ToolMount } from '../types';
import { textTool, tools } from '../../lib/factories';
import { h, stack, panel, button, input, select, checkbox, notice, setChildren, statGrid, copyText, toast, downloadText, debounce, formatBytes, fmt, readText, grid2, table, textarea } from '../../lib/ui';
import { codeEditor, errorSnippet, openTextButton, injectCss } from './_kit';
import { parseAst, printAst, astToValue, parseJson, stats, duplicateKeys, flatten, unflatten, jsonToTs, jsonSchema, diffJson, canonical, preview, SAMPLE_JSON, type JsonError } from './_json';
import { jsonTree, pathString, copyPathButtons } from './_jsontree';

injectCss(
  'json-tools',
  `
.jd-list{display:flex;flex-direction:column;border:1px solid var(--border);border-radius:var(--radius);overflow:auto;max-height:560px}
.jd-row{display:grid;grid-template-columns:90px minmax(0,1.2fr) minmax(0,1fr) minmax(0,1fr);gap:10px;padding:7px 12px;border-bottom:1px solid var(--border);font-size:.83rem;align-items:baseline}
.jd-row:last-child{border-bottom:0}
.jd-row code{font-family:var(--mono);font-size:.8rem;overflow-wrap:anywhere}
.jd-row .a{color:var(--danger);font-family:var(--mono);font-size:.8rem;overflow-wrap:anywhere}
.jd-row .b{color:var(--success);font-family:var(--mono);font-size:.8rem;overflow-wrap:anywhere}
.jd-head{font-weight:650;color:var(--text-3);font-size:.75rem;background:var(--surface-2);position:sticky;top:0}
@media (max-width:700px){.jd-row{grid-template-columns:1fr}}
`,
);

const SAMPLE_FLAT = `{
  "user.name": "Asha Rao",
  "user.email": "asha@example.com",
  "user.address.city": "Pune",
  "user.address.pin": "411001",
  "roles.0": "admin",
  "roles.1": "editor",
  "active": true
}`;

function jsonInputError(e: any, _text: string): Error {
  return new Error('Invalid JSON: ' + (e as JsonError).message);
}
function parseOrThrow(text: string, lenient = true): unknown {
  if (!text.trim()) throw new Error('Paste some JSON first.');
  try {
    return parseJson(text, lenient);
  } catch (e: any) {
    throw jsonInputError(e, text);
  }
}

// --- Validator ---------------------------------------------------------------------
const validator: ToolMount = (root, ctx) => {
  const ed = codeEditor({ rows: 22, placeholder: 'Paste JSON to validate…', onInput: debounce(() => run(), 200) });
  const strictChk = checkbox('Strict (RFC 8259)', { checked: true, onChange: () => run() });
  const status = h('div', { class: 'tk-col' });
  const st = statGrid();
  function run() {
    const text = ed.value;
    ed.markError(null);
    if (!text.trim()) {
      setChildren(status, notice('Paste or open JSON to check it.', 'info'));
      st.update([]);
      return;
    }
    try {
      const ast = parseAst(text, !strictChk.input.checked);
      const s = stats(ast);
      const dups = duplicateKeys(ast);
      setChildren(
        status,
        notice(h('div', null, h('strong', null, 'Valid JSON ✓'), ` · ${formatBytes(new Blob([text]).size)}`), 'success'),
        dups.length ? notice(`Warning: duplicate keys ${dups.slice(0, 6).join(', ')}${dups.length > 6 ? '…' : ''}. JSON.parse keeps only the last value.`, 'warn') : null,
      );
      st.update([
        { label: 'Root type', value: ast.t === 'o' ? 'object' : ast.t === 'a' ? 'array' : 'value' },
        { label: 'Keys', value: fmt(s.keys) },
        { label: 'Objects', value: fmt(s.objects) },
        { label: 'Arrays', value: fmt(s.arrays) },
        { label: 'Max depth', value: s.depth },
        { label: 'Lines', value: fmt(text.split('\n').length) },
      ]);
    } catch (e: any) {
      const je = e as JsonError;
      if (je.line) ed.markError(je.line);
      let lenientOk = false;
      if (strictChk.input.checked)
        try {
          parseAst(text, true);
          lenientOk = true;
        } catch {
          /* */
        }
      setChildren(
        status,
        notice(
          h(
            'div',
            null,
            h('strong', null, 'Invalid JSON ✗ '),
            h('div', null, e.message),
            je.line ? h('pre', { class: 'dt-err-pos' }, errorSnippet(text, je.line, je.col)) : null,
            h(
              'div',
              { class: 'tk-row', style: 'margin-top:8px' },
              je.pos !== undefined ? button('Go to error', { size: 'sm', onClick: () => ed.goTo(je.pos) }) : null,
              lenientOk ? button('Fix it (convert to strict JSON)', { size: 'sm', variant: 'primary', icon: 'wand-sparkles', onClick: () => (ed.set(printAst(parseAst(text, true), { indent: 2 })), run()) }) : null,
            ),
          ),
          'error',
        ),
      );
      st.update([]);
    }
  }
  const [fi, ob] = openTextButton((t) => (ed.set(t), run()), '.json,.txt,application/json');
  root.append(
    stack(
      panel({ title: 'JSON', actions: [button('Sample (with errors)', { size: 'sm', variant: 'ghost', onClick: () => (ed.set(`{\n  "name": "Sample",\n  'tags': ["a", "b",],\n  // a comment\n  "count": 012\n}`), run()) }), fi, ob] }, ed.el, h('div', { class: 'tk-row', style: 'margin-top:8px' }, strictChk)),
      status,
      st,
    ),
  );
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => (ed.set(t), run()));
  else {
    ed.set('{\n  "name": "ToolNest",\n  "tools": 118,\n  "free": true,\n  "tags": ["json", "csv", "text"]\n}');
    run();
  }
};

// --- Viewer ------------------------------------------------------------------------
const viewer: ToolMount = (root, ctx) => {
  const ed = codeEditor({ rows: 14, placeholder: 'Paste JSON…', onInput: debounce(() => run(), 300) });
  const err = h('div');
  let selPath: (string | number)[] | null = null;
  let selValue: unknown;
  const pathBox = h('div', { class: 'tk-input tk-mono', style: 'display:flex;align-items:center;overflow:auto;white-space:nowrap;flex:1' }, 'Click a node to see its path');
  const tree = jsonTree({
    depth: 2,
    onSelect: (p, v) => {
      selPath = p;
      selValue = v;
      pathBox.textContent = pathString(p);
    },
  });
  function run() {
    setChildren(err);
    if (!ed.value.trim()) return tree.replaceChildren(h('div', { class: 'dt-empty' }, 'Paste JSON above to explore it.'));
    try {
      tree.setValue(parseJson(ed.value, true));
    } catch (e: any) {
      setChildren(err, notice(e.message, 'error'));
    }
  }
  const [fi, ob] = openTextButton((t) => (ed.set(t), run()), '.json,.txt,application/json');
  root.append(
    stack(
      panel({ title: 'JSON input', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => (ed.set(SAMPLE_JSON), run()) }), fi, ob, button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => (ed.set(''), run()) })] }, ed.el, err),
      panel(
        { title: 'Tree', actions: [button('Expand all', { size: 'sm', onClick: () => tree.expandAll(10) }), button('Collapse', { size: 'sm', onClick: () => tree.collapseAll() })] },
        tree,
        h('div', { class: 'tk-row', style: 'margin-top:10px' }, pathBox, ...copyPathButtons(() => selPath, () => selValue)),
      ),
    ),
  );
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => (ed.set(t), run()));
  else {
    ed.set(SAMPLE_JSON);
    run();
  }
};

// --- JSONPath tester -----------------------------------------------------------------
const jsonPath: ToolMount = (root, ctx) => {
  const ed = codeEditor({ rows: 18, value: SAMPLE_JSON, onInput: debounce(() => run(), 300) });
  const q = input({ value: '$.books[?(@.price < 1000)].title', mono: true, placeholder: '$.store.book[*].author' });
  const mode = select(
    [
      { value: 'value', label: 'Values' },
      { value: 'path', label: 'Paths' },
      { value: 'both', label: 'Paths and values' },
    ],
    { value: 'value', onChange: () => run() },
  );
  const out = textarea({ rows: 18, mono: true, readonly: true });
  const info = h('div');
  q.addEventListener('input', debounce(() => run(), 200));
  const examples: [string, string][] = [
    ['$', 'Whole document'],
    ['$.store', 'Child "store"'],
    ['$.books[0]', 'First book'],
    ['$.books[*].title', 'All titles'],
    ['$..author', 'All authors, any depth'],
    ['$.books[?(@.inStock)]', 'Books in stock'],
    ['$.books[?(@.price > 500)].title', 'Titles with price > 500'],
    ['$.books[0:2]', 'Slice: first two'],
    ['$.books[-1:]', 'Last book'],
    ['$..*', 'Everything'],
  ];
  async function run() {
    let json: unknown;
    try {
      json = parseJson(ed.value, true);
    } catch (e: any) {
      setChildren(info, notice('JSON error: ' + e.message, 'error'));
      out.value = '';
      return;
    }
    const path = q.value.trim();
    if (!path) return;
    try {
      const { JSONPath } = await import('jsonpath-plus');
      const res = JSONPath({ path, json: json as any, resultType: 'all', wrap: true, eval: 'safe' }) as { value: unknown; path: string }[];
      setChildren(info, notice(`${res.length} match${res.length === 1 ? '' : 'es'}`, res.length ? 'success' : 'info'));
      const m = mode.value;
      out.value = JSON.stringify(
        m === 'value' ? res.map((r) => r.value) : m === 'path' ? res.map((r) => r.path) : res.map((r) => ({ path: r.path, value: r.value })),
        null,
        2,
      );
    } catch (e: any) {
      setChildren(info, notice('Expression error: ' + e.message, 'error'));
      out.value = '';
    }
  }
  root.append(
    stack(
      panel('JSONPath expression', h('div', { class: 'tk-col' }, h('div', { class: 'tk-row' }, h('div', { style: 'flex:1;min-width:240px' }, q), mode), h('div', { class: 'tk-row' }, examples.map(([e, d]) => button(e, { size: 'sm', variant: 'ghost', title: d, onClick: () => ((q.value = e), run()) }))), info)),
      grid2(
        panel({ title: 'JSON', actions: [...openTextButton((t) => (ed.set(t), run()), '.json,.txt')] }, ed.el),
        panel({ title: 'Result', actions: [button('Copy', { size: 'sm', icon: 'copy', onClick: () => copyText(out.value).then(() => toast('Copied')) }), button('Download', { size: 'sm', icon: 'download', onClick: () => downloadText(out.value, 'jsonpath-result.json', 'application/json') })] }, out),
      ),
    ),
  );
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => (ed.set(t), run()));
  else run();
};

// --- JSON diff -----------------------------------------------------------------------
const SAMPLE_A = `{
  "name": "ToolNest",
  "version": "1.4.0",
  "license": "MIT",
  "features": ["csv", "json", "pdf"],
  "limits": { "maxFileMB": 100, "workers": 4 },
  "beta": false
}`;
const SAMPLE_B = `{
  "version": "1.5.0",
  "name": "ToolNest",
  "features": ["csv", "json", "pdf", "images"],
  "limits": { "maxFileMB": 250, "workers": 4, "gpu": true },
  "beta": "no",
  "homepage": "https://example.com"
}`;
const jsonDiffTool: ToolMount = (root) => {
  const a = codeEditor({ rows: 16, value: SAMPLE_A, onInput: debounce(() => run(), 300) });
  const b = codeEditor({ rows: 16, value: SAMPLE_B, onInput: debounce(() => run(), 300) });
  const ignoreCase = checkbox('Ignore case in strings', { onChange: () => run() });
  const tol = input({ type: 'number', value: '', placeholder: '0', attrs: { step: 'any', min: 0, style: 'width:110px' } });
  tol.addEventListener('input', debounce(() => run(), 300));
  const out = h('div', { class: 'tk-col' });
  const st = statGrid();
  let lastReport = '';
  function run() {
    let va: unknown, vb: unknown;
    try {
      va = parseJson(a.value, true);
    } catch (e: any) {
      return setChildren(out, notice('Left JSON: ' + e.message, 'error'));
    }
    try {
      vb = parseJson(b.value, true);
    } catch (e: any) {
      return setChildren(out, notice('Right JSON: ' + e.message, 'error'));
    }
    const changes = diffJson(va, vb, { ignoreCase: ignoreCase.input.checked, tolerance: Number(tol.value) || 0 });
    const count = (k: string) => changes.filter((c) => c.kind === k).length;
    st.update([
      { label: 'Differences', value: changes.length, big: false },
      { label: 'Added', value: count('added') },
      { label: 'Removed', value: count('removed') },
      { label: 'Changed', value: count('changed') + count('type') },
    ]);
    lastReport = changes.map((c) => `${c.kind.toUpperCase().padEnd(8)} ${c.path}${c.kind === 'added' ? ' = ' + preview(c.b, 200) : c.kind === 'removed' ? ' (was ' + preview(c.a, 200) + ')' : ': ' + preview(c.a, 200) + ' → ' + preview(c.b, 200)}`).join('\n');
    if (!changes.length) return setChildren(out, notice('The two JSON documents are equivalent (key order ignored).', 'success'));
    const label = { added: 'Added', removed: 'Removed', changed: 'Changed', type: 'Type changed' } as const;
    setChildren(
      out,
      h(
        'div',
        { class: 'jd-list' },
        h('div', { class: 'jd-row jd-head' }, h('div', null, 'Change'), h('div', null, 'Path'), h('div', null, 'Left'), h('div', null, 'Right')),
        changes.slice(0, 3000).map((c) =>
          h(
            'div',
            { class: 'jd-row' },
            h('div', null, h('span', { class: 'tk-badge ' + (c.kind === 'added' ? 'ok' : c.kind === 'removed' ? 'bad' : 'warn') }, label[c.kind])),
            h('code', null, c.path),
            h('div', { class: 'a' }, c.kind === 'added' ? '' : preview(c.a, 300)),
            h('div', { class: 'b' }, c.kind === 'removed' ? '' : preview(c.b, 300)),
          ),
        ),
      ),
    );
  }
  root.append(
    stack(
      grid2(
        panel({ title: 'Original (left)', actions: [...openTextButton((t) => (a.set(t), run()), '.json,.txt')] }, a.el),
        panel({ title: 'Changed (right)', actions: [...openTextButton((t) => (b.set(t), run()), '.json,.txt')] }, b.el),
      ),
      panel(
        {
          title: 'Differences',
          actions: [
            button('Swap', { size: 'sm', icon: 'arrow-left-right', onClick: () => { const t = a.value; a.set(b.value); b.set(t); run(); } }),
            button('Copy report', { size: 'sm', icon: 'copy', onClick: () => copyText(lastReport).then(() => toast('Copied')) }),
            button('Canonicalize both', { size: 'sm', title: 'Sort keys and format both sides', onClick: () => { try { a.set(JSON.stringify(canonical(parseJson(a.value, true)), null, 2)); b.set(JSON.stringify(canonical(parseJson(b.value, true)), null, 2)); run(); } catch (e: any) { toast(e.message, 'error'); } } }),
          ],
        },
        h('div', { class: 'tk-row' }, ignoreCase, h('span', { class: 'tk-hint' }, 'Number tolerance'), tol),
        st,
        out,
      ),
    ),
  );
  run();
};

export default tools({
  'json-validator': validator,
  'json-viewer': viewer,
  'json-path': jsonPath,
  'json-diff': jsonDiffTool,
  'json-minifier': textTool({
    transform: (s) => {
      if (!s.trim()) return '';
      try {
        return printAst(parseAst(s, true), { indent: 0 });
      } catch (e) {
        throw jsonInputError(e, s);
      }
    },
    mono: true,
    sample: SAMPLE_JSON,
    swap: true,
    downloadName: 'minified.json',
    downloadMime: 'application/json',
    placeholder: 'Paste formatted JSON…',
    stats: (i, o) => {
      const a = new Blob([i]).size;
      const b = new Blob([o]).size;
      return o ? [{ label: 'Before', value: formatBytes(a) }, { label: 'After', value: formatBytes(b) }, { label: 'Saved', value: a ? `${fmt(100 - (b / a) * 100, 1)}%` : '—' }] : [];
    },
  }),
  'json-sort-keys': textTool({
    options: [
      { key: 'order', label: 'Order', type: 'segmented', options: [{ value: 'asc', label: 'A → Z' }, { value: 'desc', label: 'Z → A' }], default: 'asc' },
      { key: 'indent', label: 'Indent', type: 'select', options: [{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'tab', label: 'Tabs' }, { value: '0', label: 'Minified' }], default: '2' },
    ],
    transform: (s, o) => {
      if (!s.trim()) return '';
      try {
        return printAst(parseAst(s, true), { indent: o.indent === 'tab' ? '\t' : Number(o.indent), sortKeys: o.order === 'desc' ? 'desc' : true });
      } catch (e) {
        throw jsonInputError(e, s);
      }
    },
    mono: true,
    sample: SAMPLE_JSON,
    swap: true,
    downloadName: 'sorted.json',
  }),
  'json-flatten': textTool({
    options: [
      { key: 'sep', label: 'Separator', type: 'select', options: [{ value: '.', label: 'Dot  a.b.c' }, { value: '_', label: 'Underscore  a_b_c' }, { value: '/', label: 'Slash  a/b/c' }, { value: '__', label: 'Double underscore' }], default: '.' },
      { key: 'arrays', label: 'Arrays', type: 'select', options: [{ value: 'index', label: 'Index keys  tags.0' }, { value: 'bracket', label: 'Brackets  tags[0]' }, { value: 'keep', label: 'Keep arrays as values' }], default: 'index' },
    ],
    transform: (s, o) => {
      if (!s.trim()) return '';
      return JSON.stringify(flatten(parseOrThrow(s), { sep: o.sep, arrays: o.arrays }), null, 2);
    },
    mono: true,
    sample: SAMPLE_JSON,
    swap: true,
    downloadName: 'flattened.json',
  }),
  'json-unflatten': textTool({
    options: [
      { key: 'sep', label: 'Separator', type: 'select', options: [{ value: '.', label: 'Dot  a.b.c' }, { value: '_', label: 'Underscore  a_b_c' }, { value: '/', label: 'Slash  a/b/c' }, { value: '__', label: 'Double underscore' }], default: '.' },
      { key: 'arrays', label: 'Numeric keys become arrays', type: 'checkbox', default: true },
    ],
    transform: (s, o) => {
      if (!s.trim()) return '';
      const v = parseOrThrow(s);
      if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Input must be a flat JSON object like {"a.b": 1}.');
      return JSON.stringify(unflatten(v as Record<string, unknown>, { sep: o.sep, arrays: o.arrays }), null, 2);
    },
    mono: true,
    sample: SAMPLE_FLAT,
    swap: true,
    downloadName: 'unflattened.json',
  }),
  'json-escape': textTool({
    options: [
      { key: 'quotes', label: 'Wrap in double quotes', type: 'checkbox', default: false },
      { key: 'ascii', label: 'Escape non-ASCII as \\uXXXX', type: 'checkbox', default: false },
    ],
    transform: (s, o) => {
      let j = JSON.stringify(s);
      if (o.ascii) j = j.replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
      return o.quotes ? j : j.slice(1, -1);
    },
    mono: true,
    sample: 'He said "hello"\nPath: C:\\Users\\asha\tTab — and émoji 🎉',
    swap: true,
    inputLabel: 'Text',
    outputLabel: 'JSON string',
    placeholder: 'Type text with quotes, backslashes, newlines…',
  }),
  'json-unescape': textTool({
    transform: (s) => {
      const t = s.trim();
      if (!t) return '';
      const lit = /^".*"$/s.test(t) ? t : `"${t.replace(/(^|[^\\])"/g, '$1\\"')}"`;
      try {
        const v = JSON.parse(lit);
        return typeof v === 'string' ? v : JSON.stringify(v);
      } catch {
        try {
          return JSON.parse(`"${t.replace(/\n/g, '\\n')}"`);
        } catch (e: any) {
          throw new Error('This is not a valid JSON string literal: ' + e.message);
        }
      }
    },
    mono: true,
    sample: '"He said \\"hello\\"\\nPath: C:\\\\Users\\\\asha\\tTab \\u2014 done"',
    swap: true,
    inputLabel: 'JSON string (with or without quotes)',
    outputLabel: 'Plain text',
  }),
  'json-to-typescript': textTool({
    options: [
      { key: 'root', label: 'Root type name', type: 'text', default: 'Root', width: 'sm' },
      { key: 'style', label: 'Declare as', type: 'segmented', options: [{ value: 'interface', label: 'interface' }, { value: 'type', label: 'type' }], default: 'interface' },
      { key: 'export', label: 'export', type: 'checkbox', default: true },
      { key: 'optionalNull', label: 'null-only fields optional', type: 'checkbox', default: false },
      { key: 'readonly', label: 'readonly', type: 'checkbox', default: false },
    ],
    transform: (s, o) => (s.trim() ? jsonToTs(parseOrThrow(s), { root: o.root || 'Root', style: o.style, export: o.export, optionalNull: o.optionalNull, readonly: o.readonly }) : ''),
    mono: true,
    sample: SAMPLE_JSON,
    downloadName: 'types.ts',
    outputLabel: 'TypeScript',
  }),
  'json-schema': textTool({
    options: [
      { key: 'draft', label: 'Draft', type: 'select', options: [{ value: '2020-12', label: '2020-12' }, { value: '07', label: 'Draft 7' }], default: '2020-12' },
      { key: 'required', label: 'Mark fields required', type: 'checkbox', default: true },
      { key: 'formats', label: 'Detect formats (email, date…)', type: 'checkbox', default: true },
      { key: 'examples', label: 'Include examples', type: 'checkbox', default: false },
      { key: 'strict', label: 'No additional properties', type: 'checkbox', default: false },
    ],
    transform: (s, o) =>
      s.trim() ? JSON.stringify(jsonSchema(parseOrThrow(s), { draft: o.draft, required: o.required, formats: o.formats, examples: o.examples, additional: !o.strict }), null, 2) : '',
    mono: true,
    sample: SAMPLE_JSON,
    downloadName: 'schema.json',
    outputLabel: 'JSON Schema',
  }),
});

