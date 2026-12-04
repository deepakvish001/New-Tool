// HTML table generator: editable grid -> HTML (+ CSS), with CSV/TSV paste import and live preview.
import type { ToolMount } from '../types';
import { h, stack, panel, button, textarea, setChildren, debounce, copyButton, downloadButton, escapeHtml, toast } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { ensureStyles, injectStyle } from './_dev';

function parseDelimited(text: string): string[][] {
  const t = text.replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  const delim = t.includes('\t') ? '\t' : (t.split('\n')[0].match(/;/g)?.length ?? 0) > (t.split('\n')[0].match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"' && t[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"' && cell === '') q = true;
    else if (c === delim) {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  row.push(cell);
  rows.push(row);
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => [...r, ...Array(w - r.length).fill('')]);
}

const mount: ToolMount = (root) => {
  ensureStyles();
  injectStyle(
    'dv-tbl',
    `.dv-grid-wrap{overflow:auto;border:1px solid var(--border);border-radius:var(--radius-sm)}
.dv-grid{border-collapse:collapse;min-width:100%}
.dv-grid td{border:1px solid var(--border);padding:0;min-width:110px}
.dv-grid td input{width:100%;border:0;background:transparent;padding:7px 9px;font:inherit;font-size:13.5px;color:var(--text);outline:none}
.dv-grid td input:focus{background:var(--accent-soft)}
.dv-grid tr.hd input{font-weight:700}
.dv-grid td.rh input{font-weight:700}
.dv-grid .ctl{border:0;min-width:0;width:30px;text-align:center}
.dv-tbl-prev{width:100%;height:320px;border:1px solid var(--border);border-radius:var(--radius-sm);background:#fff}`,
  );
  let cells: string[][] = [
    ['Plan', 'Price / month', 'Users', 'Support'],
    ['Free', '₹0', '1', 'Community'],
    ['Pro', '₹499', '5', 'Email'],
    ['Business', '₹1,999', 'Unlimited', '24×7 phone'],
  ];
  const opts = renderOptions(
    [
      { key: 'caption', label: 'Caption', type: 'text', default: 'Pricing plans', width: 'full' },
      { key: 'header', label: 'First row is a header', type: 'checkbox', default: true },
      { key: 'rowHeader', label: 'First column is a header', type: 'checkbox' },
      { key: 'theme', label: 'Style', type: 'select', options: [{ value: 'striped', label: 'Striped rows' }, { value: 'bordered', label: 'All borders' }, { value: 'clean', label: 'Clean lines' }, { value: 'minimal', label: 'Minimal' }], default: 'striped' },
      { key: 'output', label: 'Output', type: 'select', options: [{ value: 'style', label: 'HTML + <style> block' }, { value: 'inline', label: 'HTML with inline styles (emails)' }, { value: 'plain', label: 'HTML only' }], default: 'style' },
      { key: 'accent', label: 'Header colour', type: 'color', default: '#4f46e5' },
      { key: 'border', label: 'Border colour', type: 'color', default: '#e5e7eb' },
      { key: 'align', label: 'Text align', type: 'segmented', options: ['left', 'center', 'right'], default: 'left' },
      { key: 'padding', label: 'Cell padding', type: 'range', min: 2, max: 24, default: 10, unit: 'px' },
      { key: 'font', label: 'Font size', type: 'range', min: 11, max: 22, default: 15, unit: 'px' },
      { key: 'full', label: 'Full width', type: 'checkbox', default: true },
      { key: 'responsive', label: 'Scrollable on small screens', type: 'checkbox', default: true },
      { key: 'cls', label: 'CSS class', type: 'text', default: 'data-table', mono: true },
    ],
    () => updateSoon(),
    { stack: true },
  );
  const gridBox = h('div', { class: 'dv-grid-wrap' });
  const code = textarea({ rows: 14, mono: true, readonly: true });
  const prev = h('iframe', { class: 'dv-tbl-prev', sandbox: '', title: 'Table preview' }) as HTMLIFrameElement;
  const pasteBox = textarea({ rows: 5, mono: true, placeholder: 'Paste rows copied from Excel, Google Sheets or a CSV file' });
  let html = '';

  function renderGrid() {
    const o = opts.values;
    const t = h('table', { class: 'dv-grid' });
    cells.forEach((row, r) => {
      const tr = h('tr', { class: r === 0 && o.header ? 'hd' : '' });
      row.forEach((val, c) => {
        const inp = h('input', { value: val, 'aria-label': `Row ${r + 1} column ${c + 1}` });
        inp.value = val;
        inp.addEventListener('input', () => {
          cells[r][c] = inp.value;
          updateSoon();
        });
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (r === cells.length - 1) addRow();
            (gridBox.querySelector(`input[aria-label="Row ${r + 2} column ${c + 1}"]`) as HTMLInputElement | null)?.focus();
          }
        });
        tr.append(h('td', { class: c === 0 && o.rowHeader ? 'rh' : '' }, inp));
      });
      tr.append(h('td', { class: 'ctl' }, button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Delete row', onClick: () => { if (cells.length > 1) { cells.splice(r, 1); renderGrid(); update(); } } })));
      t.append(tr);
    });
    t.append(h('tr', null, cells[0].map((_, c) => h('td', { class: 'ctl', style: 'width:auto' }, button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Delete column', onClick: () => { if (cells[0].length > 1) { cells.forEach((row) => row.splice(c, 1)); renderGrid(); update(); } } }))), h('td', { class: 'ctl' })));
    setChildren(gridBox, t);
  }
  function addRow() {
    cells.push(Array(cells[0].length).fill(''));
    renderGrid();
    update();
  }
  function addCol() {
    cells.forEach((row, i) => row.push(i === 0 ? `Column ${row.length + 1}` : ''));
    renderGrid();
    update();
  }

  function build() {
    const o = opts.values;
    const cls = String(o.cls || '').trim().replace(/[^\w-]/g, '') || 'data-table';
    const pad = `${o.padding}px ${Math.round(o.padding * 1.3)}px`;
    const css: Record<string, string> = {
      table: `border-collapse:collapse;${o.full ? 'width:100%;' : ''}font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:${o.font}px;color:#111827`,
      caption: 'caption-side:top;text-align:left;font-weight:600;padding:0 0 8px;color:#374151',
      th: `background:${o.accent};color:#ffffff;font-weight:600;text-align:${o.align};padding:${pad};${o.theme === 'bordered' ? `border:1px solid ${o.border}` : ''}`,
      td: `padding:${pad};text-align:${o.align};${o.theme === 'bordered' ? `border:1px solid ${o.border}` : o.theme === 'minimal' ? '' : `border-bottom:1px solid ${o.border}`}`,
      rowth: `background:#f9fafb;color:#111827;text-align:left;padding:${pad};font-weight:600;${o.theme === 'bordered' ? `border:1px solid ${o.border}` : `border-bottom:1px solid ${o.border}`}`,
      stripe: 'background:#f9fafb',
    };
    if (o.theme === 'minimal') css.th = `background:transparent;color:#111827;font-weight:600;text-align:${o.align};padding:${pad};border-bottom:2px solid ${o.accent}`;
    const inline = o.output === 'inline';
    const st = (k: string) => (inline && css[k] ? ` style="${escapeHtml(css[k])}"` : '');
    const esc = (s: string) => escapeHtml(s).replace(/\n/g, '<br>');
    const lines: string[] = [];
    const bodyRows = o.header ? cells.slice(1) : cells;
    lines.push(`<table class="${cls}"${st('table')}>`);
    if (o.caption) lines.push(`  <caption${st('caption')}>${esc(o.caption)}</caption>`);
    if (o.header) {
      lines.push('  <thead>', '    <tr>');
      for (const c of cells[0]) lines.push(`      <th scope="col"${st('th')}>${esc(c)}</th>`);
      lines.push('    </tr>', '  </thead>');
    }
    lines.push('  <tbody>');
    bodyRows.forEach((row, ri) => {
      const stripe = inline && o.theme === 'striped' && ri % 2 === 1 ? ` style="${css.stripe}"` : '';
      lines.push(`    <tr${stripe}>`);
      row.forEach((c, ci) => {
        if (ci === 0 && o.rowHeader) lines.push(`      <th scope="row"${st('rowth')}>${esc(c)}</th>`);
        else lines.push(`      <td${st('td')}>${esc(c)}</td>`);
      });
      lines.push('    </tr>');
    });
    lines.push('  </tbody>', '</table>');
    let tableHtml = lines.join('\n');
    if (o.responsive) tableHtml = `<div class="${cls}-wrap"${inline ? ' style="overflow-x:auto"' : ''}>\n${tableHtml.split('\n').map((l) => '  ' + l).join('\n')}\n</div>`;
    let styleBlock = '';
    if (o.output === 'style') {
      styleBlock = [
        '<style>',
        o.responsive ? `.${cls}-wrap { overflow-x: auto; }` : '',
        `.${cls} { ${css.table.replace(/;/g, '; ')} }`,
        `.${cls} caption { ${css.caption.replace(/;/g, '; ')} }`,
        `.${cls} thead th { ${css.th.replace(/;/g, '; ')} }`,
        `.${cls} td { ${css.td.replace(/;/g, '; ')} }`,
        `.${cls} tbody th { ${css.rowth.replace(/;/g, '; ')} }`,
        o.theme === 'striped' ? `.${cls} tbody tr:nth-child(even) { ${css.stripe} }` : '',
        `.${cls} tbody tr:hover { background: #eef2ff; }`,
        '</style>',
      ].filter(Boolean).join('\n');
    }
    html = (styleBlock ? styleBlock + '\n\n' : '') + tableHtml + '\n';
    code.value = html;
    prev.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:16px;background:#fff}</style></head><body>${html}</body></html>`;
  }
  function update() {
    build();
  }
  const updateSoon = debounce(() => {
    renderGridIfNeeded();
    build();
  }, 120);
  let lastHeader = opts.values.header;
  let lastRowHeader = opts.values.rowHeader;
  function renderGridIfNeeded() {
    if (opts.values.header !== lastHeader || opts.values.rowHeader !== lastRowHeader) {
      lastHeader = opts.values.header;
      lastRowHeader = opts.values.rowHeader;
      renderGrid();
    }
  }

  root.append(
    stack(
      panel(
        { title: 'Table data', actions: [button('Row', { size: 'sm', icon: 'plus', onClick: addRow }), button('Column', { size: 'sm', icon: 'plus', onClick: addCol }), button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { cells = [['Header 1', 'Header 2', 'Header 3'], ['', '', ''], ['', '', '']]; renderGrid(); update(); } })] },
        gridBox,
        h('details', { class: 'dv-details', style: 'margin-top:12px' }, h('summary', null, 'Import from spreadsheet or CSV'), pasteBox, h('div', { style: 'margin-top:8px' }, button('Import', { size: 'sm', variant: 'primary', icon: 'arrow-down', onClick: () => {
          if (!pasteBox.value.trim()) return toast('Paste some rows first', 'error');
          cells = parseDelimited(pasteBox.value);
          renderGrid();
          update();
          toast(`Imported ${cells.length} rows`);
        } }))),
        h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, 'Press Enter in a cell to move down (a new row is added at the end).'),
      ),
      h(
        'div',
        { class: 'tk-side' },
        panel('Style', opts.el),
        h('div', { class: 'tk-col' }, panel('Preview', prev), panel({ title: 'HTML', actions: [copyButton(() => html), downloadButton('Download', () => `<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>Table</title>\n</head>\n<body>\n${html}</body>\n</html>\n`, 'table.html', 'text/html')] }, code)),
      ),
    ),
  );
  renderGrid();
  build();
};

export default mount;
