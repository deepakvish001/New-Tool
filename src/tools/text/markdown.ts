// Markdown tools: preview, Markdown → HTML, HTML → Markdown, table of contents, formatter, table generator.
import type { ToolMount } from '../types';
import { textTool, tools } from '../../lib/factories';
import { h, stack, panel, button, textarea, debounce, setChildren, readText, grid2, checkbox, copyText, toast, downloadText } from '../../lib/ui';
import { renderMarkdown, highlightIn, htmlDocument, slugAnchor, SAMPLE_MD } from './_md';
import { injectCss, openTextButton } from '../data/_kit';
import { parseCsv } from '../data/_csv';

injectCss(
  'md-tools',
  `
.mdp-prev{border:1.5px solid transparent;border-radius:var(--radius);padding:14px 18px;max-height:640px;overflow:auto;background:var(--card)}
.mtg{overflow:auto;border:1px solid var(--border);border-radius:var(--radius)}
.mtg table{border-collapse:collapse;min-width:100%}
.mtg td,.mtg th{border:1px solid var(--border);padding:0;min-width:110px}
.mtg th{background:var(--surface-2)}
.mtg input{width:100%;border:0;background:transparent;color:var(--text);font:inherit;font-size:.92rem;padding:7px 9px;outline:none}
.mtg input:focus{background:var(--accent-soft)}
.mtg th input{font-weight:650}
.mtg .al{display:flex;gap:2px;padding:3px;justify-content:center;background:var(--surface-2)}
.mtg .al button{border:0;background:transparent;color:var(--text-3);font-size:.86rem;padding:2px 6px;border-radius:5px;cursor:pointer;font-weight:700}
@media (max-width:700px){.mtg .al button{min-width:36px;min-height:40px}.mtg input{min-height:42px}}
.mtg .al button[aria-pressed=true]{background:var(--accent-soft);color:var(--ink)}
`,
);

// --- preview -------------------------------------------------------------------------------
const preview: ToolMount = (root, ctx) => {
  const ta = textarea({ rows: 22, mono: true, value: SAMPLE_MD });
  const prev = h('div', { class: 'mdp-prev md-body' });
  const breaks = checkbox('Line breaks as <br>', { onChange: () => run() });
  let seq = 0;
  async function run() {
    const my = ++seq;
    const html = await renderMarkdown(ta.value, { breaks: breaks.input.checked });
    if (my !== seq) return;
    prev.innerHTML = html; // sanitized by DOMPurify
    highlightIn(prev);
  }
  ta.addEventListener('input', debounce(run, 120));
  const [fi, ob] = openTextButton((t) => ((ta.value = t), run()), '.md,.markdown,.txt');
  root.append(
    stack(
      grid2(
        panel({ title: 'Markdown', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((ta.value = SAMPLE_MD), run()) }), fi, ob, button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => ((ta.value = ''), run()) })] }, ta, h('div', { style: 'margin-top:8px' }, breaks)),
        panel('Preview', prev),
      ),
    ),
  );
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => ((ta.value = t), run()));
  run();
};

// --- HTML -> Markdown (turndown) ---------------------------------------------------------------
async function htmlToMd(html: string, o: Record<string, any>): Promise<string> {
  const { default: TurndownService } = await import('turndown');
  const td = new TurndownService({
    headingStyle: o.heading,
    bulletListMarker: o.bullet,
    codeBlockStyle: o.code,
    emDelimiter: o.em,
    strongDelimiter: '**',
    hr: '---',
  });
  td.remove(['script', 'style', 'noscript', 'iframe', 'object', 'embed'] as any);
  td.addRule('strike', { filter: ['del', 's', 'strike'] as any, replacement: (c) => `~~${c}~~` });
  td.addRule('taskItem', {
    filter: (n) => n.nodeName === 'INPUT' && (n as HTMLInputElement).type === 'checkbox',
    replacement: (_c, n) => ((n as HTMLInputElement).checked ? '[x] ' : '[ ] '),
  });
  td.addRule('table', {
    filter: 'table',
    replacement: (_c, node) => {
      const rows = [...(node as HTMLTableElement).rows].map((r) => [...r.cells].map((c) => td.turndown(c.innerHTML).replace(/\n+/g, ' ').replace(/\|/g, '\\|').trim()));
      if (!rows.length) return '';
      const width = Math.max(...rows.map((r) => r.length));
      const pad = (r: string[]) => Array.from({ length: width }, (_, i) => r[i] ?? '');
      const head = pad(rows[0]);
      return '\n\n' + ['| ' + head.join(' | ') + ' |', '| ' + head.map(() => '---').join(' | ') + ' |', ...rows.slice(1).map((r) => '| ' + pad(r).join(' | ') + ' |')].join('\n') + '\n\n';
    },
  });
  if (!o.images) td.addRule('noImg', { filter: 'img', replacement: () => '' });
  return td.turndown(html).replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

// --- TOC ----------------------------------------------------------------------------------------
function headingsOf(md: string) {
  const out: { level: number; text: string; line: number }[] = [];
  const lines = md.split('\n');
  let fence: string | null = null;
  lines.forEach((l, i) => {
    const f = l.match(/^\s{0,3}(```|~~~)/);
    if (f) {
      if (!fence) fence = f[1];
      else if (l.trim().startsWith(fence)) fence = null;
      return;
    }
    if (fence) return;
    const m = l.match(/^\s{0,3}(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/);
    if (m) out.push({ level: m[1].length, text: m[2], line: i });
    else if (i > 0 && /^\s{0,3}(=+|-+)\s*$/.test(l) && lines[i - 1].trim() && !/^\s*([-*+]|\d+\.)\s/.test(lines[i - 1]) && !/^\s{0,3}#/.test(lines[i - 1]) && !/^\s*$/.test(lines[i - 1]) && !/^\s*-+\s*$/.test(lines[i - 1]))
      out.push({ level: l.trim()[0] === '=' ? 1 : 2, text: lines[i - 1].trim(), line: i - 1 });
  });
  return out;
}
// An underscore inside a word, as in snake_case, is not emphasis and stays.
const plainHeading = (t: string) =>
  t.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/(?<![\p{L}\p{N}_])(_+)(?=\S)(.+?)\1(?![\p{L}\p{N}_])/gu, '$2').replace(/[*`~]/g, '').trim();
function toc(md: string, o: Record<string, any>) {
  const hs = headingsOf(md).filter((x) => x.level >= Number(o.min) && x.level <= Number(o.max));
  if (!hs.length) return '';
  const base = Math.min(...hs.map((x) => x.level));
  const used = new Map<string, number>();
  const counters: number[] = [];
  const lines = hs.map((x) => {
    const text = plainHeading(x.text);
    let id = slugAnchor(text);
    const n = used.get(id) ?? 0;
    used.set(id, n + 1);
    if (n) id = `${id}-${n}`;
    const depth = x.level - base;
    counters[depth] = (counters[depth] ?? 0) + 1;
    counters.length = depth + 1;
    const marker = o.style === 'numbered' ? `${counters[depth]}.` : o.style;
    const indent = ' '.repeat(depth * (o.style === 'numbered' ? 3 : Number(o.indent)));
    return `${indent}${marker} ${o.links ? `[${text}](#${id})` : text}`;
  });
  return (o.title ? `## ${o.title}\n\n` : '') + lines.join('\n');
}

// --- formatter ---------------------------------------------------------------------------------
function formatMd(md: string, o: Record<string, any>): string {
  const src = md.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let fence: string | null = null;
  let olCounter: number[] = [];
  let tableBuf: string[] = [];
  const flushTable = () => {
    if (!tableBuf.length) return;
    if (o.tables && tableBuf.length >= 2 && /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/.test(tableBuf[1])) {
      const rows = tableBuf.map((r) => r.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim()));
      const width = Math.max(...rows.map((r) => r.length));
      const aligns = rows[1].map((c) => (c.startsWith(':') && c.endsWith(':') ? 'c' : c.endsWith(':') ? 'r' : c.startsWith(':') ? 'l' : ''));
      const w = Array.from({ length: width }, (_, j) => Math.max(3, ...rows.filter((_, i) => i !== 1).map((r) => [...(r[j] ?? '')].length)));
      const cell = (s: string, j: number) => {
        const pad = w[j] - [...s].length;
        return aligns[j] === 'r' ? ' '.repeat(pad) + s : aligns[j] === 'c' ? ' '.repeat(Math.floor(pad / 2)) + s + ' '.repeat(Math.ceil(pad / 2)) : s + ' '.repeat(pad);
      };
      rows.forEach((r, i) => {
        if (i === 1) out.push('| ' + w.map((x, j) => (aligns[j] === 'c' ? ':' + '-'.repeat(x - 2) + ':' : aligns[j] === 'r' ? '-'.repeat(x - 1) + ':' : aligns[j] === 'l' ? ':' + '-'.repeat(x - 1) : '-'.repeat(x))).join(' | ') + ' |');
        else out.push('| ' + w.map((_, j) => cell(r[j] ?? '', j)).join(' | ') + ' |');
      });
    } else out.push(...tableBuf);
    tableBuf = [];
  };
  const pushBlank = () => {
    if (out.length && out[out.length - 1] !== '') out.push('');
  };
  for (let i = 0; i < src.length; i++) {
    // Tabs become spaces, but code keeps its own.
    const spaced = src[i].replace(/\t/g, '    ');
    let l = fence ? src[i] : spaced;
    const f = spaced.match(/^\s{0,3}(```+|~~~+)/);
    if (fence) {
      out.push(l);
      if (f && l.trim().startsWith(fence)) fence = null;
      continue;
    }
    if (f) {
      flushTable();
      pushBlank();
      fence = f[1];
      out.push(l.trimEnd());
      continue;
    }
    if (o.trailing) l = l.replace(/[ \t]+$/, (m) => (m.length >= 2 && o.keepBreaks ? '  ' : ''));
    if (/^\s*\|.*\|\s*$/.test(l)) {
      tableBuf.push(l);
      continue;
    }
    flushTable();
    // setext headings -> ATX
    const next = src[i + 1] ?? '';
    if (o.atx && l.trim() && /^\s{0,3}(=+|-+)\s*$/.test(next) && !/^\s*([-*+]|\d+\.)\s/.test(l) && !/^\s*#/.test(l) && !(/^-+$/.test(next.trim()) && !l.trim())) {
      pushBlank();
      out.push(`${next.trim()[0] === '=' ? '#' : '##'} ${l.trim()}`);
      out.push('');
      i++;
      continue;
    }
    const hm = l.match(/^\s{0,3}(#{1,6})\s*(.*?)(?:\s+#+)?\s*$/);
    if (hm && (hm[2] || /^#{1,6}\s*$/.test(l.trim()))) {
      pushBlank();
      out.push(`${hm[1]} ${hm[2]}`.trimEnd());
      out.push('');
      olCounter = [];
      continue;
    }
    const lm = l.match(/^(\s*)([-*+])(\s+)(.*)$/);
    if (lm && !/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) {
      out.push(`${lm[1]}${o.bullet}${' '}${lm[4]}`);
      continue;
    }
    const om = l.match(/^(\s*)(\d+)[.)](\s+)(.*)$/);
    if (om) {
      const depth = Math.floor(om[1].length / 2);
      olCounter.length = depth + 1;
      olCounter[depth] = o.renumber ? (olCounter[depth] ?? 0) + 1 : Number(om[2]);
      out.push(`${om[1]}${olCounter[depth]}. ${om[4]}`);
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) {
      pushBlank();
      out.push('---');
      out.push('');
      continue;
    }
    if (!l.trim()) {
      olCounter = [];
      if (out.length && out[out.length - 1] === '') continue;
      out.push('');
      continue;
    }
    if (o.emphasis) l = l.replace(/(^|[^\w_])__([^_\n]+?)__(?![\w_])/g, '$1**$2**');
    out.push(l);
  }
  flushTable();
  while (out.length && out[0] === '') out.shift();
  while (out.length && out[out.length - 1] === '') out.pop();
  return out.join('\n') + '\n';
}

// --- table generator ------------------------------------------------------------------------
const tableGen: ToolMount = (root) => {
  let data: string[][] = [
    ['Tool', 'Category', 'Price'],
    ['CSV Studio', 'Data', 'Free'],
    ['Text Diff', 'Text', 'Free'],
  ];
  let align: string[] = ['l', 'c', 'r'];
  const grid = h('div', { class: 'mtg' });
  const out = textarea({ rows: 10, mono: true, readonly: true });
  const compact = checkbox('Compact (no padding)', { onChange: () => gen() });
  const paste = textarea({ rows: 4, mono: true, placeholder: 'Paste CSV, TSV or a spreadsheet selection here, then click Import' });
  function gen() {
    const width = Math.max(...data.map((r) => r.length));
    const rows = data.map((r) => Array.from({ length: width }, (_, j) => (r[j] ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')));
    const w = Array.from({ length: width }, (_, j) => (compact.input.checked ? 3 : Math.max(3, ...rows.map((r) => [...r[j]].length))));
    const cell = (s: string, j: number) => {
      if (compact.input.checked) return s;
      const pad = w[j] - [...s].length;
      return align[j] === 'r' ? ' '.repeat(pad) + s : align[j] === 'c' ? ' '.repeat(Math.floor(pad / 2)) + s + ' '.repeat(Math.ceil(pad / 2)) : s + ' '.repeat(pad);
    };
    const sepRow = w.map((x, j) => (align[j] === 'c' ? ':' + '-'.repeat(Math.max(1, x - 2)) + ':' : align[j] === 'r' ? '-'.repeat(Math.max(2, x - 1)) + ':' : align[j] === 'l' ? ':' + '-'.repeat(Math.max(2, x - 1)) : '-'.repeat(x)));
    out.value = ['| ' + rows[0].map(cell).join(' | ') + ' |', '| ' + sepRow.join(' | ') + ' |', ...rows.slice(1).map((r) => '| ' + r.map(cell).join(' | ') + ' |')].join('\n');
  }
  function render() {
    const width = Math.max(...data.map((r) => r.length));
    while (align.length < width) align.push('l');
    align = align.slice(0, width);
    const alignRow = h(
      'tr',
      null,
      Array.from({ length: width }, (_, j) =>
        h(
          'td',
          null,
          h(
            'div',
            { class: 'al' },
            [['l', 'Left'], ['c', 'Center'], ['r', 'Right']].map(([v, t]) => h('button', { type: 'button', title: `Align ${t.toLowerCase()}`, 'aria-pressed': String(align[j] === v), onClick: () => ((align[j] = v), render(), gen()) }, t[0])),
            h('button', { type: 'button', title: 'Delete column', onClick: () => (width > 1 ? ((data = data.map((r) => r.filter((_, k) => k !== j))), align.splice(j, 1), render(), gen()) : null) }, '✕'),
          ),
        ),
      ),
    );
    const rows = data.map((r, i) =>
      h(
        'tr',
        null,
        Array.from({ length: width }, (_, j) => {
          const inp = h('input', { value: r[j] ?? '', 'aria-label': `Row ${i + 1} column ${j + 1}` }) as HTMLInputElement;
          inp.addEventListener('input', () => {
            data[i][j] = inp.value;
            gen();
          });
          inp.addEventListener('paste', (e) => {
            const t = e.clipboardData?.getData('text') ?? '';
            if (!t.includes('\t') && !t.includes('\n')) return;
            e.preventDefault();
            const block = parseCsv(t, { header: false, delimiter: t.includes('\t') ? '\t' : 'auto' }).rows;
            block.forEach((br, bi) => br.forEach((c, bj) => {
              while (data.length <= i + bi) data.push([]);
              data[i + bi][j + bj] = c;
            }));
            render();
            gen();
          });
          return h(i === 0 ? 'th' : 'td', null, inp);
        }),
        h('td', { style: 'min-width:0;width:34px' }, i ? button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Delete row', onClick: () => (data.splice(i, 1), render(), gen()) }) : null),
      ),
    );
    setChildren(grid, h('table', null, h('tbody', null, alignRow, ...rows)));
  }
  render();
  gen();
  root.append(
    stack(
      panel(
        {
          title: 'Table',
          actions: [
            button('Add row', { size: 'sm', icon: 'plus', onClick: () => (data.push(Array(Math.max(...data.map((r) => r.length))).fill('')), render(), gen()) }),
            button('Add column', { size: 'sm', icon: 'plus', onClick: () => (data.forEach((r, i) => r.push(i ? '' : `Column ${r.length + 1}`)), render(), gen()) }),
            button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => ((data = [['Column 1', 'Column 2'], ['', '']]), (align = ['l', 'l']), render(), gen()) }),
          ],
        },
        grid,
        h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Tip: paste a block copied from Excel or Google Sheets into any cell to fill several cells at once. The first row is the header.'),
      ),
      panel(
        { title: 'Import data', actions: [button('Import', { size: 'sm', variant: 'primary', onClick: () => { if (!paste.value.trim()) return toast('Paste some data first', 'error'); const t = parseCsv(paste.value, { header: false }); data = t.rows.map((r) => r.slice()); align = []; render(); gen(); toast(`Imported ${data.length} rows`); } })] },
        paste,
      ),
      panel({ title: 'Markdown', actions: [compact, button('Copy', { size: 'sm', icon: 'copy', onClick: () => copyText(out.value).then(() => toast('Copied')) }), button('Download', { size: 'sm', icon: 'download', onClick: () => downloadText(out.value, 'table.md', 'text/markdown') })] }, out),
    ),
  );
};

export default tools({
  'markdown-preview': preview,
  'markdown-to-html': textTool({
    options: [
      { key: 'full', label: 'Complete HTML page', type: 'checkbox', default: false },
      { key: 'breaks', label: 'Line breaks as <br>', type: 'checkbox', default: false },
      { key: 'ids', label: 'Heading anchors (id)', type: 'checkbox', default: true },
    ],
    transform: async (s, o) => {
      if (!s.trim()) return '';
      const body = (await renderMarkdown(s, { breaks: o.breaks, ids: o.ids })).trim();
      return o.full ? htmlDocument(body, s.match(/^#\s+(.+)$/m)?.[1] ?? 'Document') : body;
    },
    sample: SAMPLE_MD,
    mono: true,
    downloadName: (o) => (o.full ? 'document.html' : 'snippet.html'),
    downloadMime: 'text/html;charset=utf-8',
    inputLabel: 'Markdown',
    outputLabel: 'HTML (sanitized)',
    extra: (out, o) => {
      if (!out) return null;
      const body = o.full ? (out.match(/<article class="md-body">([\s\S]*)<\/article>/)?.[1] ?? '') : out;
      const prev = h('div', { class: 'mdp-prev md-body', style: 'margin-top:12px' });
      prev.innerHTML = body; // output of renderMarkdown, already sanitized by DOMPurify
      return h('div', null, h('div', { class: 'tk-label', style: 'margin-top:12px' }, 'Preview'), prev);
    },
  }),
  'html-to-markdown': textTool({
    options: [
      { key: 'heading', label: 'Headings', type: 'select', options: [{ value: 'atx', label: '# ATX' }, { value: 'setext', label: 'Underlined (setext)' }], default: 'atx' },
      { key: 'bullet', label: 'Bullet', type: 'select', options: ['-', '*', '+'], default: '-' },
      { key: 'code', label: 'Code blocks', type: 'select', options: [{ value: 'fenced', label: 'Fenced ```' }, { value: 'indented', label: 'Indented' }], default: 'fenced' },
      { key: 'em', label: 'Italic', type: 'select', options: [{ value: '*', label: '*italic*' }, { value: '_', label: '_italic_' }], default: '*' },
      { key: 'images', label: 'Keep images', type: 'checkbox', default: true },
    ],
    transform: (s, o) => (s.trim() ? htmlToMd(s, o) : ''),
    sample: `<h1>Release notes</h1>\n<p>Version <strong>2.0</strong> is <em>out</em>. Read the <a href="https://example.com/blog">announcement</a>.</p>\n<h2>What's new</h2>\n<ul>\n  <li>Faster CSV parsing</li>\n  <li><del>Old importer</del> removed</li>\n</ul>\n<table><tr><th>Feature</th><th>Status</th></tr><tr><td>Charts</td><td>Done</td></tr><tr><td>Export</td><td>Beta</td></tr></table>\n<pre><code>npm install tuloza</code></pre>\n<blockquote>Everything runs locally.</blockquote>`,
    mono: true,
    swap: true,
    downloadName: 'converted.md',
    inputLabel: 'HTML',
    outputLabel: 'Markdown',
  }),
  'markdown-toc': textTool({
    options: [
      { key: 'min', label: 'From level', type: 'select', options: ['1', '2', '3', '4', '5', '6'].map((v) => ({ value: v, label: `H${v}` })), default: '2' },
      { key: 'max', label: 'To level', type: 'select', options: ['1', '2', '3', '4', '5', '6'].map((v) => ({ value: v, label: `H${v}` })), default: '4' },
      { key: 'style', label: 'List style', type: 'select', options: [{ value: '-', label: '- bullets' }, { value: '*', label: '* bullets' }, { value: 'numbered', label: '1. numbered' }], default: '-' },
      { key: 'indent', label: 'Indent', type: 'select', options: [{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }], default: '2' },
      { key: 'links', label: 'Link to headings', type: 'checkbox', default: true },
      { key: 'title', label: 'Title', type: 'text', default: 'Table of contents', width: 'md' },
      { key: 'insert', label: 'Output the whole document with the TOC inserted', type: 'checkbox', default: false },
    ],
    transform: (s, o) => {
      const t = toc(s, o);
      if (!o.insert) return t || (s.trim() ? 'No headings found in the selected levels.' : '');
      if (/<!--\s*toc\s*-->/i.test(s)) return s.replace(/<!--\s*toc\s*-->[\s\S]*?(<!--\s*\/toc\s*-->|$)/i, (m) => `<!-- toc -->\n${t}\n<!-- /toc -->${m.match(/<!--\s*\/toc\s*-->/i) ? '' : ''}`);
      const lines = s.split('\n');
      const h1 = lines.findIndex((l) => /^#\s/.test(l));
      lines.splice(h1 >= 0 ? h1 + 1 : 0, 0, '', '<!-- toc -->', t, '<!-- /toc -->', '');
      return lines.join('\n').replace(/\n{3,}/g, '\n\n');
    },
    sample: SAMPLE_MD,
    mono: true,
    downloadName: 'toc.md',
  }),
  'markdown-formatter': textTool({
    options: [
      { key: 'bullet', label: 'Bullet marker', type: 'select', options: ['-', '*', '+'], default: '-' },
      { key: 'atx', label: 'Convert underlined headings to #', type: 'checkbox', default: true },
      { key: 'renumber', label: 'Renumber ordered lists', type: 'checkbox', default: true },
      { key: 'tables', label: 'Align tables', type: 'checkbox', default: true },
      { key: 'trailing', label: 'Remove trailing spaces', type: 'checkbox', default: true },
      { key: 'keepBreaks', label: 'Keep two-space line breaks', type: 'checkbox', default: true },
      { key: 'emphasis', label: '__bold__ → **bold**', type: 'checkbox', default: true },
    ],
    transform: (s, o) => (s.trim() ? formatMd(s, o) : ''),
    sample: `Project Title\n=============\n\nSome intro text.   \n\n\n\nFeatures\n--------\n* first\n+ second\n    * nested\n1. one\n1. two\n1. three\n\n|Name|Role|\n|:--|--:|\n|Asha|Admin|\n|Liam Smith|Editor|\n#No space heading\n__important__ note\n\n\n\n\`\`\`\n*  code is   untouched  \n\`\`\``,
    mono: true,
    swap: true,
    downloadName: 'formatted.md',
  }),
  'markdown-table-generator': tableGen,
});

