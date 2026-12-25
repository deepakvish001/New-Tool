import { h, stack, panel, sideLayout, button, segmented, select, field, input, textarea, checkbox, notice, setChildren, toast, copyText, downloadBlob, persisted, escapeHtml, readText, dropzone, debounce, divider } from '../../lib/ui';
import type { ToolMount } from '../types';
import { STYLES, LIST_TITLE, MONTHS, EMPTY, cite, inText, plain, sortKey, parseBibtex, type Source, type Style, type Kind, type Run } from './_study-cite';
import { isoDay } from './_study-ui';

const runNodes = (r: Run[]) => r.map((x) => (x.i ? h('i', null, x.t) : x.t));
const runHtml = (r: Run[]) => r.map((x) => (x.i ? `<i>${escapeHtml(x.t)}</i>` : escapeHtml(x.t))).join('');
async function copyRich(html: string, text: string) {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]);
  } catch { await copyText(text); }
  toast('Copied with formatting');
}
const PSTYLE = "font-family:'Times New Roman',serif;font-size:12pt;margin:0 0 0 0.5in;text-indent:-0.5in;";
const listHtml = (items: Run[][], lh: number) => items.map((r) => `<p style="${PSTYLE}line-height:${lh};">${runHtml(r)}</p>`).join('\n');
function docFile(title: string, items: Run[][], lh: number, name: string) {
  const html = `<html xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head><body><p style="font-family:'Times New Roman',serif;font-size:12pt;text-align:center;line-height:${lh}"><b>${escapeHtml(title)}</b></p>${listHtml(items, lh)}</body></html>`;
  downloadBlob(new Blob(['\ufeff' + html], { type: 'application/msword' }), name);
}
const listView = (title: string, items: Run[][], lh: number) => h('div', { style: `font-family:'Times New Roman',Times,serif;font-size:1.02rem;line-height:${lh};color:var(--text);overflow-wrap:anywhere` },
  h('div', { style: 'text-align:center;font-weight:700' }, title), items.map((r) => h('p', { style: 'margin:0 0 0 2em;text-indent:-2em' }, runNodes(r))));

const generator: ToolMount = (root) => {
  const saved = persisted<Source[]>('study-citations', []);
  const store = persisted<Style>('study-cite-style', 'apa');
  let style = store.get();
  if (!STYLES.some((s) => s.value === style)) style = 'apa';
  let list: Source[] = Array.isArray(saved.get()) ? saved.get().map((x) => ({ ...EMPTY, ...x })) : [];
  const SAMPLES: Record<Exclude<Kind, 'chapter'>, Partial<Source>> = {
    book: { authors: 'Daniel Kahneman', title: 'Thinking, fast and slow', year: '2011', publisher: 'Farrar, Straus and Giroux', place: 'New York' },
    web: { authors: '{World Health Organization}', title: 'Healthy diet', container: 'World Health Organization', year: '2026', month: '1', day: '26', url: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet', accessed: isoDay(new Date()) },
    journal: { authors: 'Maya L. Torres\nIan Cho', title: 'An example article title', container: 'Journal of Example Studies', year: '2019', volume: '12', issue: '3', pages: '45-67' },
  };
  const s: Source = { ...EMPTY, ...SAMPLES.book };
  const form = h('div', { class: 'tk-col' }), out = h('div', { class: 'tk-col' }), listBox = h('div', { class: 'tk-col' });
  const kindSeg = segmented([{ value: 'book', label: 'Book' }, { value: 'web', label: 'Website' }, { value: 'journal', label: 'Journal' }], { value: 'book', onChange: (k) => { load({ ...EMPTY, ...SAMPLES[k as 'book'], kind: k as Kind }); } });
  const styleSeg = segmented(STYLES, { value: style, onChange: (v) => { style = v as Style; store.set(style); show(); drawList(); } });
  function load(x: Source) { Object.assign(s, x); kindSeg.value = s.kind; drawForm(); show(); }
  function drawForm() {
    const f = (k: keyof Source, label: string, ph = '', type = 'text') => field(label, input({ type, value: s[k], placeholder: ph, onInput: (v) => { (s as any)[k] = v; show(); } }));
    const two = (...c: HTMLElement[]) => h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:12px' }, c);
    const month = field('Month', select([{ value: '', label: '—' }, ...MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))], { value: s.month, onChange: (v) => { s.month = v; show(); } }));
    const au = textarea({ rows: 3, value: s.authors, placeholder: 'Jane Smith\nLee, Min Jun', onInput: (v) => { s.authors = v; show(); } });
    au.style.minHeight = '0';
    const author = field('Authors, one per line', au, 'For an organisation, use {curly brackets}.');
    const title = f('title', s.kind === 'book' ? 'Book title' : s.kind === 'web' ? 'Page title' : 'Article title');
    const parts = s.kind === 'book'
      ? [author, title, two(f('year', 'Year', '2024'), f('edition', 'Edition', '2')), two(f('publisher', 'Publisher'), f('place', 'City')), two(f('doi', 'DOI (optional)'), f('url', 'URL (optional)'))]
      : s.kind === 'web'
        ? [author, title, f('container', 'Website name'), two(f('year', 'Year'), month, f('day', 'Day')), f('url', 'URL', 'https://'), f('accessed', 'Date you opened it', '', 'date')]
        : [author, title, f('container', 'Journal name'), two(f('year', 'Year'), f('volume', 'Volume'), f('issue', 'Issue')), two(f('pages', 'Pages', '45-67'), f('doi', 'DOI', '10.1000/xyz')), f('url', 'URL (if no DOI)')];
    setChildren(form, parts, h('div', { class: 'tk-row' }, button('Clear form', { variant: 'ghost', size: 'sm', icon: 'eraser', onClick: () => load({ ...EMPTY, kind: s.kind }) })));
  }
  function show() {
    if (!s.title.trim()) return setChildren(out, panel('Citation', notice('Enter a title to see the citation.')));
    const r = cite(s, style), it = inText(s, style);
    const miss = [!s.authors.trim() && 'author', !s.year.trim() && 'year', s.kind === 'book' && !s.publisher.trim() && 'publisher', s.kind !== 'book' && !s.container.trim() && (s.kind === 'web' ? 'website name' : 'journal name'), s.kind === 'web' && !s.url.trim() && 'URL'].filter(Boolean);
    setChildren(out, panel({ title: 'Citation', actions: [button('Copy', { icon: 'copy', size: 'sm', variant: 'primary', onClick: () => copyRich(listHtml([r], 1.5), plain(r)) })] },
      h('p', { style: "font-family:'Times New Roman',Times,serif;font-size:1.1rem;line-height:1.6;margin:0 0 0 2em;text-indent:-2em;overflow-wrap:anywhere" }, runNodes(r)),
      divider(),
      h('div', { class: 'tk-row', style: 'justify-content:space-between' }, h('div', null, h('div', { class: 'tk-hint' }, style === 'chicago' ? 'Shortened footnote' : 'In-text citation'), h('div', null, it)), button('Copy', { icon: 'copy', size: 'sm', onClick: async () => { await copyText(it); toast('Copied'); } })),
      style === 'mla' || style === 'chicago' ? (s.kind === 'web' ? null : h('div', { class: 'tk-hint' }, 'Replace 12 with the page you quote.')) : null,
      miss.length ? notice(`Missing: ${miss.join(', ')}. The citation follows the no-data rule where the style has one.`, 'warn') : null,
      h('div', null, button('Add to my list', { icon: 'plus', variant: 'primary', onClick: () => { list.push({ ...s }); saved.set(list); drawList(); toast('Added to your list'); } }))));
  }
  function drawList() {
    const items = list.map((x) => ({ x, r: cite(x, style) })).sort((a, b) => sortKey(plain(a.r)).localeCompare(sortKey(plain(b.r))));
    const runs = items.map((i) => i.r), t = LIST_TITLE[style];
    setChildren(listBox, panel({ title: `${t} (${list.length})`, actions: list.length ? [
      button('Copy all', { icon: 'copy', size: 'sm', onClick: () => copyRich(listHtml(runs, 2), runs.map(plain).join('\n')) }),
      button('Word', { icon: 'download', size: 'sm', title: 'Download a Word document', onClick: () => docFile(t, runs, 2, `${t.toLowerCase().replace(/\s+/g, '-')}-${style}.doc`) }),
      button('Clear', { icon: 'trash', size: 'sm', variant: 'ghost', onClick: () => { if (confirm('Remove every saved citation?')) { list = []; saved.set(list); drawList(); } } }),
    ] : [] }, list.length ? items.map(({ x, r }) => h('div', { style: 'display:flex;gap:8px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--border)' },
      h('div', { style: "flex:1;min-width:0;font-family:'Times New Roman',Times,serif;overflow-wrap:anywhere" }, runNodes(r)),
      button('', { icon: 'pen', size: 'sm', variant: 'ghost', title: 'Load into the form', onClick: () => load({ ...x }) }),
      button('', { icon: 'x', size: 'sm', variant: 'ghost', title: 'Remove', onClick: () => { list = list.filter((y) => y !== x); saved.set(list); drawList(); } })))
      : h('div', { class: 'tk-hint' }, 'Sources you add are sorted from A to Z and stay in this browser.')));
  }
  root.append(stack(panel(null, h('div', { class: 'tk-row', style: 'justify-content:space-between' }, styleSeg, kindSeg)), sideLayout(panel('Source details', form), h('div', { class: 'tk-col' }, out, listBox))));
  drawForm(); show(); drawList();
};

/** Text with *italic* or _italic_ marks into runs. */
function parseRuns(s: string): Run[] {
  return s.split(/(\*[^*\n]+\*|(?<![\w/])_[^_\n]+_(?!\w))/).filter(Boolean).map((p) => (/^(\*[^*]+\*|_[^_]+_)$/.test(p) ? { t: p.slice(1, -1), i: true } : { t: p }));
}
const SAMPLE = `Smith, J. (2020). *Learning to learn*. Example Press.
Adams, R., & Brown, T. (2018). Memory and sleep. *Journal of Study Skills*, *4*(2), 11–29.
The history of notebooks. (2015). *Paper Review*, *9*(1), 3–8.
Adams, R., & Brown, T. (2018). Memory and sleep. *Journal of Study Skills*, *4*(2), 11–29.`;
const formatter: ToolMount = (root, ctx) => {
  let style: Style = 'apa';
  const ta = textarea({ rows: 14, value: SAMPLE, placeholder: 'One reference per line, or BibTeX', onInput: () => later() });
  const st = field('Citation style for BibTeX', select(STYLES, { value: 'apa', onChange: (v) => { style = v as Style; title.value = LIST_TITLE[style]; run(); } }));
  const title = input({ value: 'References', onInput: () => run() });
  const sort = checkbox('Sort A to Z', { checked: true, onChange: () => run() }), dd = checkbox('Remove duplicates', { checked: true, onChange: () => run() }), nums = checkbox('Number the list', { onChange: () => run() });
  const lh = select([{ value: '1.2', label: 'Single' }, { value: '1.5', label: '1.5 lines' }, { value: '2', label: 'Double' }], { value: '2', onChange: () => run() });
  const out = h('div', { class: 'tk-col' });
  function run() {
    const t = ta.value.trim(), bib = /@\w+\s*\{/.test(t);
    st.style.display = bib ? '' : 'none';
    let items: Run[][];
    if (bib) {
      const src = parseBibtex(t).filter((x) => x.title);
      if (!src.length) return setChildren(out, notice('No complete BibTeX entry found. Check that each entry has a title.', 'error'));
      items = src.map((x) => cite(x, style));
    } else items = t.split(/\n/).map((l) => l.trim().replace(/^(\[\d{1,3}\]|\d{1,3}[.)]\s|[•\-]\s)\s*/, '')).filter(Boolean).map(parseRuns);
    if (!items.length) return setChildren(out, notice('Paste your references, one per line.'));
    const before = items.length;
    if (dd.input.checked) { const seen = new Set<string>(); items = items.filter((r) => { const k = plain(r).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); return seen.has(k) ? false : (seen.add(k), true); }); }
    if (sort.input.checked) items = [...items].sort((a, b) => sortKey(plain(a)).localeCompare(sortKey(plain(b)), undefined, { sensitivity: 'base' }));
    if (nums.input.checked) items = items.map((r, i) => [{ t: `${i + 1}. ` }, ...r]);
    const L = Number(lh.value), head = title.value.trim() || 'References';
    setChildren(out, panel({ title: `${items.length} ${items.length === 1 ? 'reference' : 'references'}`, actions: [
      button('Copy', { icon: 'copy', size: 'sm', variant: 'primary', onClick: () => copyRich(listHtml(items, L), items.map(plain).join('\n')) }),
      button('Word', { icon: 'download', size: 'sm', title: 'Download a Word document', onClick: () => docFile(head, items, L, 'bibliography.doc') }),
      button('Text', { icon: 'download', size: 'sm', title: 'Download plain text', onClick: () => downloadBlob(new Blob([head + '\n\n' + items.map(plain).join('\n') + '\n'], { type: 'text/plain;charset=utf-8' }), 'bibliography.txt') }),
    ] }, before > items.length ? notice(`${before - items.length} ${before - items.length === 1 ? 'duplicate' : 'duplicates'} removed.`, 'success') : null, listView(head, items, L)));
  }
  const later = debounce(run, 200);
  root.append(stack(dropzone({ accept: '.bib,.txt,text/plain', compact: true, ctx, label: 'Open a .bib or .txt file', onFiles: async (f) => { try { ta.value = await readText(f[0]); run(); } catch { toast('Could not read this file', 'error'); } } }),
    sideLayout(h('div', { class: 'tk-col' }, panel('Your references', ta, h('div', { class: 'tk-hint' }, 'Put *stars* around words that should be italic.')), panel('Format', st, field('Heading', title), field('Line spacing', lh), sort, dd, nums)), out)));
  run();
};

export default { 'citation-generator': generator, 'bibliography-formatter': formatter } as Record<string, ToolMount>;
