// JSON Studio: edit, validate, format, explore as a tree, search, query with JSONPath
// and convert to CSV / YAML / XML / TOML / TypeScript / JSON Schema.
import type { ToolMount } from '../types';
import { h, stack, panel, button, select, input, checkbox, notice, setChildren, statGrid, copyText, toast, downloadText, debounce, formatBytes, fmt, readText, tabs, textarea } from '../../lib/ui';
import { codeEditor, errorSnippet, openTextButton, injectCss } from './_kit';
import { parseAst, printAst, astToValue, stats, duplicateKeys, jsonToTs, jsonSchema, SAMPLE_JSON, type JsonError, type Node } from './_json';
import { jsonTree, searchJson, pathString, copyPathButtons } from './_jsontree';
import { jsonToRows, toYaml, toXml, toToml } from './_convert';
import { toCsv } from './_csv';

injectCss(
  'json-studio',
  `
.js-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:14px;align-items:start}
@media (max-width:1000px){.js-wrap{grid-template-columns:minmax(0,1fr)}}
.js-path{font-family:var(--mono);font-size:.8rem;color:var(--text-2);background:var(--surface-2);border:1px solid var(--border);border-radius:8px;padding:6px 10px;overflow:auto;white-space:nowrap;flex:1;min-width:0}
.js-results{display:flex;flex-direction:column;gap:2px;max-height:520px;overflow:auto;border:1px solid var(--border);border-radius:var(--radius)}
.js-res{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;padding:6px 10px;font-size:.82rem;cursor:pointer;border-bottom:1px solid var(--border);background:var(--surface);text-align:left;border-left:0;border-right:0;border-top:0;font-family:inherit;color:var(--text)}
.js-res:hover{background:var(--surface-2)}
.js-res code{font-family:var(--mono);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.js-res span{color:var(--text-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:260px}
.js-ex{display:flex;flex-wrap:wrap;gap:6px}
`,
);

const JP_EXAMPLES = [
  ['$..title', 'Every "title" anywhere'],
  ['$.books[*].author', 'All authors'],
  ['$.books[?(@.price < 1000)]', 'Books under 1000'],
  ['$.books[-1:]', 'Last book'],
  ['$..books.length', 'Number of books'],
  ['$.address.*', 'All address fields'],
];

const mount: ToolMount = (root, ctx) => {
  const ed = codeEditor({ rows: 26, placeholder: 'Paste or type JSON…', onInput: debounce(() => update(), 300) });
  const lenient = checkbox('Lenient (comments, trailing commas)', { onChange: () => update() });
  const status = h('div');
  let ast: Node | null = null;
  let value: unknown = undefined;

  // --- right side panes
  let selPath: (string | number)[] | null = null;
  let selValue: unknown;
  const pathBox = h('div', { class: 'js-path' }, 'Click a node to see its path');
  const tree = jsonTree({
    depth: 2,
    onSelect: (p, v) => {
      selPath = p;
      selValue = v;
      pathBox.textContent = pathString(p);
    },
  });
  const treePane = h(
    'div',
    { class: 'tk-col' },
    h('div', { class: 'tk-row' }, button('Expand all', { size: 'sm', onClick: () => tree.expandAll(10) }), button('Collapse', { size: 'sm', onClick: () => tree.collapseAll() })),
    tree,
    h('div', { class: 'tk-row' }, pathBox, ...copyPathButtons(() => selPath, () => selValue)),
  );

  const sInput = input({ placeholder: 'Search keys and values…', attrs: { type: 'search' } });
  const sKeys = checkbox('Keys', { checked: true, onChange: () => doSearch() });
  const sVals = checkbox('Values', { checked: true, onChange: () => doSearch() });
  const sCase = checkbox('Match case', { onChange: () => doSearch() });
  const sInfo = h('div', { class: 'tk-hint' });
  const sResults = h('div', { class: 'js-results' });
  sInput.addEventListener('input', debounce(() => doSearch(), 200));
  const searchPane = h('div', { class: 'tk-col' }, sInput, h('div', { class: 'tk-row' }, sKeys, sVals, sCase), sInfo, sResults);
  function doSearch() {
    const q = sInput.value;
    if (!q || value === undefined) {
      sInfo.textContent = value === undefined ? 'Enter valid JSON first.' : 'Type to search.';
      return setChildren(sResults);
    }
    const res = searchJson(value, q, { keys: sKeys.input.checked, values: sVals.input.checked, caseSensitive: sCase.input.checked, max: 1000 });
    sInfo.textContent = `${res.length >= 1000 ? '1000+' : res.length} match${res.length === 1 ? '' : 'es'} · click one to show it in the tree`;
    setChildren(
      sResults,
      res.map((r) =>
        h(
          'button',
          {
            type: 'button',
            class: 'js-res',
            onClick: () => {
              showPane('tree');
              tree.reveal(r.path);
            },
          },
          h('code', null, pathString(r.path)),
          h('span', null, r.where === 'key' ? 'key' : r.text),
        ),
      ),
    );
  }

  const qInput = input({ value: '$..title', mono: true, placeholder: 'JSONPath, e.g. $.store.book[*].author' });
  const qOut = textarea({ rows: 14, mono: true, readonly: true });
  const qInfo = h('div', { class: 'tk-hint' });
  qInput.addEventListener('input', debounce(() => runQuery(), 250));
  const queryPane = h(
    'div',
    { class: 'tk-col' },
    qInput,
    h('div', { class: 'js-ex' }, JP_EXAMPLES.map(([q, d]) => button(q, { size: 'sm', variant: 'ghost', title: d, onClick: () => ((qInput.value = q), runQuery()) }))),
    qInfo,
    qOut,
    h('div', { class: 'tk-row' }, button('Copy result', { size: 'sm', icon: 'copy', onClick: () => copyText(qOut.value).then(() => toast('Copied')) })),
  );
  async function runQuery() {
    if (value === undefined) return void (qInfo.textContent = 'Enter valid JSON first.');
    const q = qInput.value.trim();
    if (!q) return;
    try {
      const { JSONPath } = await import('jsonpath-plus');
      const res = JSONPath({ path: q, json: value as any, wrap: true, eval: 'safe' }) as unknown[];
      qInfo.textContent = `${res.length} result${res.length === 1 ? '' : 's'}`;
      qOut.value = JSON.stringify(res, null, 2);
    } catch (e: any) {
      qInfo.textContent = 'Query error: ' + e.message;
      qOut.value = '';
    }
  }

  const cTarget = select(
    [
      { value: 'csv', label: 'CSV' },
      { value: 'tsv', label: 'TSV' },
      { value: 'yaml', label: 'YAML' },
      { value: 'xml', label: 'XML' },
      { value: 'toml', label: 'TOML' },
      { value: 'ts', label: 'TypeScript interfaces' },
      { value: 'schema', label: 'JSON Schema' },
    ],
    { value: 'csv', onChange: () => runConvert() },
  );
  const cOut = textarea({ rows: 18, mono: true, readonly: true, wrap: false });
  const cErr = h('div');
  const EXT: Record<string, string> = { csv: 'csv', tsv: 'tsv', yaml: 'yaml', xml: 'xml', toml: 'toml', ts: 'ts', schema: 'schema.json' };
  const convertPane = h(
    'div',
    { class: 'tk-col' },
    h('div', { class: 'tk-row' }, h('span', { class: 'tk-label' }, 'Convert to'), cTarget, button('Copy', { size: 'sm', icon: 'copy', onClick: () => copyText(cOut.value).then(() => toast('Copied')) }), button('Download', { size: 'sm', icon: 'download', onClick: () => cOut.value && downloadText(cOut.value, `data.${EXT[cTarget.value]}`) })),
    cErr,
    cOut,
  );
  async function runConvert() {
    setChildren(cErr);
    if (value === undefined) return void (cOut.value = '');
    try {
      const t = cTarget.value;
      if (t === 'csv' || t === 'tsv') {
        const tb = jsonToRows(value, { flatten: true });
        cOut.value = toCsv(tb, { delimiter: t === 'tsv' ? '\t' : ',' });
      } else if (t === 'yaml') cOut.value = await toYaml(value);
      else if (t === 'xml') cOut.value = await toXml(value);
      else if (t === 'toml') cOut.value = await toToml(value);
      else if (t === 'ts') cOut.value = jsonToTs(value, { root: 'Root' });
      else cOut.value = JSON.stringify(jsonSchema(value, { formats: true, required: true }), null, 2);
    } catch (e: any) {
      cOut.value = '';
      setChildren(cErr, notice(e.message, 'warn'));
    }
  }

  const infoGrid = statGrid();
  const infoExtra = h('div');
  const infoPane = h('div', { class: 'tk-col' }, infoGrid, infoExtra);

  const panes: Record<string, HTMLElement> = { tree: treePane, search: searchPane, query: queryPane, convert: convertPane, info: infoPane };
  const tabBar = tabs(
    [
      { id: 'tree', label: 'Tree' },
      { id: 'search', label: 'Search' },
      { id: 'query', label: 'JSONPath' },
      { id: 'convert', label: 'Convert' },
      { id: 'info', label: 'Stats' },
    ],
    { onChange: (id) => showPane(id) },
  );
  const dirty: Record<string, boolean> = {};
  function showPane(id: string) {
    tabBar.value = id;
    for (const [k, el] of Object.entries(panes)) el.hidden = k !== id;
    if (dirty[id]) refreshPane(id);
  }
  function refreshPane(id: string) {
    dirty[id] = false;
    if (id === 'tree') value === undefined ? tree.replaceChildren(h('div', { class: 'dt-empty' }, 'Valid JSON appears here as a tree.')) : tree.setValue(value);
    if (id === 'search') doSearch();
    if (id === 'query') runQuery();
    if (id === 'convert') runConvert();
  }

  function update() {
    const text = ed.value;
    ed.markError(null);
    if (!text.trim()) {
      ast = null;
      value = undefined;
      setChildren(status, notice('Paste JSON on the left, open a file, or load the sample.', 'info'));
      markAll();
      return;
    }
    try {
      ast = parseAst(text, lenient.input.checked);
      value = astToValue(ast);
      const s = stats(ast);
      const dups = duplicateKeys(ast);
      setChildren(status, notice(`Valid JSON · ${formatBytes(new Blob([text]).size)} · ${fmt(s.keys)} keys · depth ${s.depth}`, 'success'), dups.length ? notice(`Duplicate keys: ${dups.slice(0, 4).join(', ')}${dups.length > 4 ? '…' : ''}`, 'warn') : null);
      infoGrid.update([
        { label: 'Size', value: formatBytes(new Blob([text]).size) },
        { label: 'Root type', value: Array.isArray(value) ? `array (${(value as unknown[]).length} items)` : value === null ? 'null' : typeof value },
        { label: 'Max depth', value: s.depth },
        { label: 'Objects', value: fmt(s.objects) },
        { label: 'Arrays', value: fmt(s.arrays) },
        { label: 'Keys', value: fmt(s.keys) },
        { label: 'Strings', value: fmt(s.strings) },
        { label: 'Numbers', value: fmt(s.numbers) },
        { label: 'Booleans', value: fmt(s.bools) },
        { label: 'Nulls', value: fmt(s.nulls) },
      ]);
      setChildren(infoExtra, dups.length ? notice(`Duplicate keys (JSON.parse keeps the last one): ${dups.join(', ')}`, 'warn') : null);
    } catch (e: any) {
      ast = null;
      value = undefined;
      const je = e as JsonError;
      if (je.line) ed.markError(je.line);
      setChildren(
        status,
        notice(
          h('div', null, h('strong', null, 'Invalid JSON: '), e.message, je.line ? h('pre', { class: 'dt-err-pos' }, errorSnippet(text, je.line, je.col)) : null, je.pos !== undefined ? h('div', { style: 'margin-top:6px' }, button('Go to error', { size: 'sm', onClick: () => ed.goTo(je.pos) })) : null),
          'error',
        ),
      );
    }
    markAll();
  }
  function markAll() {
    for (const k of Object.keys(panes)) dirty[k] = true;
    refreshPane(tabBar.value);
  }

  function transform(fn: (n: Node) => string) {
    try {
      const a = parseAst(ed.value, true);
      ed.set(fn(a));
      update();
    } catch (e: any) {
      toast(e.message, 'error', 4000);
    }
  }
  const [fi, openBtn] = openTextButton((t) => (ed.set(t), update()), '.json,.json5,.geojson,.txt,application/json');
  const left = panel(
    {
      title: 'JSON',
      actions: [
        button('Sample', { size: 'sm', variant: 'ghost', onClick: () => (ed.set(SAMPLE_JSON), update()) }),
        fi,
        openBtn,
        button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => (ed.set(''), update()) }),
      ],
    },
    h(
      'div',
      { class: 'tk-col' },
      h(
        'div',
        { class: 'tk-row' },
        button('Format', { size: 'sm', variant: 'primary', icon: 'braces', onClick: () => transform((a) => printAst(a, { indent: 2 })) }),
        button('Minify', { size: 'sm', icon: 'minimize', onClick: () => transform((a) => printAst(a, { indent: 0 })) }),
        button('Sort keys', { size: 'sm', icon: 'arrow-up-down', onClick: () => transform((a) => printAst(a, { indent: 2, sortKeys: true })) }),
        button('Copy', { size: 'sm', icon: 'copy', onClick: () => copyText(ed.value).then(() => toast('Copied')) }),
        button('Save', { size: 'sm', icon: 'download', onClick: () => downloadText(ed.value, 'data.json', 'application/json') }),
      ),
      ed.el,
      lenient,
      status,
    ),
  );
  const right = panel(null, h('div', { class: 'tk-col' }, tabBar, ...Object.values(panes)));
  root.append(stack(h('div', { class: 'js-wrap' }, left, right)));
  showPane('tree');
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => (ed.set(t), update()));
  else {
    ed.set(SAMPLE_JSON);
    update();
  }
};
export default mount;
