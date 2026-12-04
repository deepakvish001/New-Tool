// JSON Formatter: beautify / minify with exact error locations, lossless numbers,
// key sorting, JSON5-style repair and a tree preview.
import type { ToolMount } from '../types';
import { h, stack, panel, button, select, checkbox, notice, setChildren, statGrid, copyText, toast, downloadText, debounce, formatBytes, fmt, persisted, grid2, readText } from '../../lib/ui';
import { codeEditor, errorSnippet, openTextButton, injectCss } from './_kit';
import { parseAst, printAst, astToValue, stats, duplicateKeys, JsonError, SAMPLE_JSON, type Node } from './_json';
import { jsonTree } from './_jsontree';
import { tabbed } from './_csv';

injectCss('json-fmt', `.jf-status{display:flex;gap:10px;align-items:flex-start}.jf-status .tk-notice{flex:1}`);

const mount: ToolMount = (root, ctx) => {
  const pref = persisted('json-formatter', { indent: '2', sort: 'none', compact: false, escape: false, lenient: false });
  const p = pref.get();
  const indentSel = select(
    [
      { value: '2', label: '2 spaces' },
      { value: '3', label: '3 spaces' },
      { value: '4', label: '4 spaces' },
      { value: 'tab', label: 'Tabs' },
      { value: '0', label: 'Minified (one line)' },
    ],
    { value: p.indent, onChange: () => run() },
  );
  const sortSel = select(
    [
      { value: 'none', label: 'Keep original order' },
      { value: 'asc', label: 'Sort keys A → Z' },
      { value: 'desc', label: 'Sort keys Z → A' },
    ],
    { value: p.sort, onChange: () => run() },
  );
  const compact = checkbox('Keep short arrays on one line', { checked: p.compact, onChange: () => run() });
  const escape = checkbox('Escape non-ASCII (\\uXXXX)', { checked: p.escape, onChange: () => run() });
  const lenient = checkbox('Allow comments, trailing commas, single quotes (JSON5)', { checked: p.lenient, onChange: () => run() });
  const field = (l: string, c: HTMLElement) => h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, l), c);

  const inEd = codeEditor({ rows: 20, placeholder: 'Paste JSON here…', onInput: debounce(() => run(), 250) });
  const outEd = codeEditor({ rows: 20, readonly: true, placeholder: 'Formatted JSON appears here' });
  const status = h('div', { class: 'jf-status' });
  const st = statGrid();
  const tree = jsonTree({ depth: 2 });
  let lastOut = '';
  let lastAst: Node | null = null;

  function indentValue() {
    const v = indentSel.value;
    return v === 'tab' ? '\t' : Number(v);
  }

  function run() {
    pref.set({ indent: indentSel.value, sort: sortSel.value, compact: compact.input.checked, escape: escape.input.checked, lenient: lenient.input.checked });
    const text = inEd.value;
    inEd.markError(null);
    if (!text.trim()) {
      outEd.set('');
      lastOut = '';
      setChildren(status, notice('Paste or open some JSON to format it.', 'info'));
      st.update([]);
      return;
    }
    let ast: Node;
    try {
      ast = parseAst(text, lenient.input.checked);
    } catch (e: any) {
      outEd.set('');
      lastOut = '';
      lastAst = null;
      const je = e as JsonError;
      if (je.line) inEd.markError(je.line);
      let repairable = false;
      if (!lenient.input.checked) {
        try {
          parseAst(text, true);
          repairable = true;
        } catch {
          /* not repairable */
        }
      }
      setChildren(
        status,
        notice(
          h(
            'div',
            null,
            h('strong', null, 'Invalid JSON: '),
            e.message,
            je.line ? h('pre', { class: 'dt-err-pos' }, errorSnippet(text, je.line, je.col)) : null,
            h(
              'div',
              { class: 'tk-row', style: 'margin-top:8px' },
              je.pos !== undefined ? button('Go to error', { size: 'sm', onClick: () => inEd.goTo(je.pos) }) : null,
              repairable ? button('Repair automatically', { size: 'sm', variant: 'primary', icon: 'wand-sparkles', onClick: () => repair() }) : null,
            ),
          ),
          'error',
        ),
      );
      st.update([{ label: 'Input size', value: formatBytes(new Blob([text]).size) }]);
      return;
    }
    lastAst = ast;
    const out = printAst(ast, { indent: indentValue(), sortKeys: sortSel.value === 'none' ? false : sortSel.value === 'desc' ? 'desc' : true, compactArrays: compact.input.checked, escapeUnicode: escape.input.checked });
    lastOut = out;
    // Very large outputs make the browser's text box slow: show a preview and keep the full text for copy/download.
    const PREVIEW = 1_000_000;
    if (out.length > PREVIEW) {
      const cut = out.lastIndexOf('\n', PREVIEW);
      outEd.set(out.slice(0, cut > 0 ? cut : PREVIEW) + '\n… (preview truncated: use Copy or Download for the full result)');
    } else outEd.set(out);
    const s = stats(ast);
    const dups = duplicateKeys(ast);
    setChildren(
      status,
      notice(h('div', null, h('strong', null, 'Valid JSON. '), `${fmt(s.keys)} keys, ${fmt(s.objects)} objects, ${fmt(s.arrays)} arrays, nesting depth ${s.depth}.`, out.length > 1_000_000 ? ' The output is large, so only the beginning is shown; Copy and Download include everything.' : ''), 'success'),
      dups.length ? notice(`Duplicate keys found (only the last value is kept by most parsers): ${dups.slice(0, 5).join(', ')}${dups.length > 5 ? '…' : ''}`, 'warn') : null,
    );
    const inSize = new Blob([text]).size;
    const outSize = new Blob([out]).size;
    st.update([
      { label: 'Input size', value: formatBytes(inSize) },
      { label: 'Output size', value: formatBytes(outSize), hint: inSize ? `${outSize <= inSize ? '−' : '+'}${fmt(Math.abs(100 - (outSize / inSize) * 100), 1)}%` : undefined },
      { label: 'Lines', value: fmt(out.split('\n').length) },
      { label: 'Strings / numbers', value: `${fmt(s.strings)} / ${fmt(s.numbers)}` },
    ]);
    if (!treePane.el.hidden || treeDirty) treeDirty = true;
    if (view.tabs.value === 'tree') renderTree();
  }
  let treeDirty = true;
  function renderTree() {
    if (!lastAst) return tree.replaceChildren(h('div', { class: 'dt-empty' }, 'Valid JSON is shown here as a tree.'));
    tree.setValue(astToValue(lastAst));
    treeDirty = false;
  }
  function repair() {
    try {
      const ast = parseAst(inEd.value, true);
      inEd.set(printAst(ast, { indent: indentValue() || 2 }));
      run();
      toast('Repaired: comments, trailing commas and quotes were fixed');
    } catch (e: any) {
      toast(e.message, 'error');
    }
  }

  const [fi, openBtn] = openTextButton((t) => (inEd.set(t), run()), '.json,.json5,.geojson,.txt,application/json');
  const inPanel = panel(
    {
      title: 'Input',
      actions: [
        button('Sample', { size: 'sm', variant: 'ghost', onClick: () => (inEd.set(SAMPLE_JSON), run()) }),
        fi,
        openBtn,
        button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => (inEd.set(''), run()) }),
      ],
    },
    inEd.el,
  );
  const outPane = { id: 'text', label: 'Formatted', el: outEd.el };
  const treePane = { id: 'tree', label: 'Tree', el: h('div', { class: 'tk-col' }, h('div', { class: 'tk-row' }, button('Expand all', { size: 'sm', onClick: () => tree.expandAll(8) }), button('Collapse', { size: 'sm', onClick: () => tree.collapseAll() })), tree) };
  const view = tabbed([outPane, treePane]);
  view.tabs.addEventListener('click', () => view.tabs.value === 'tree' && treeDirty && renderTree());
  const outPanel = panel(
    {
      title: 'Output',
      actions: [
        button('', { size: 'sm', variant: 'ghost', icon: 'arrow-left-right', title: 'Use output as input', onClick: () => lastOut && (inEd.set(lastOut), run()) }),
        button('Copy', { size: 'sm', icon: 'copy', onClick: async () => (lastOut ? (await copyText(lastOut), toast('Copied')) : toast('Nothing to copy')) }),
        button('Download', { size: 'sm', icon: 'download', onClick: () => (lastOut ? downloadText(lastOut, 'formatted.json', 'application/json') : toast('Nothing to download')) }),
      ],
    },
    view.el,
  );
  root.append(
    stack(
      panel(
        'Options',
        h('div', { class: 'tk-options' }, field('Indentation', indentSel), field('Key order', sortSel), h('div', { class: 'tk-field is-check' }, compact), h('div', { class: 'tk-field is-check' }, escape), h('div', { class: 'tk-field is-check' }, lenient)),
        h('div', { class: 'tk-row', style: 'margin-top:10px' }, button('Format', { variant: 'primary', icon: 'braces', onClick: () => (indentSel.value === '0' && (indentSel.value = '2'), run()) }), button('Minify', { icon: 'minimize', onClick: () => ((indentSel.value = '0'), run()) })),
      ),
      status,
      grid2(inPanel, outPanel),
      st,
    ),
  );
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => (inEd.set(t), run()));
  else {
    inEd.set(SAMPLE_JSON.replace(/\n\s*/g, ' '));
    run();
  }
};
export default mount;
