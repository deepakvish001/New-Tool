// Regex library: searchable ready-made patterns with examples and a live test box.
import type { ToolMount } from '../types';
import { h, stack, panel, input, textarea, button, setChildren, debounce, badge, copyText, toast, notice } from '../../lib/ui';
import { ensureStyles, injectStyle, chip } from './_dev';
import { PATTERNS, REGEX_CATEGORIES, type RegexPattern } from './_regex-data';

const testerLink = (p: RegexPattern, text: string) => {
  const anchored = p.pattern.startsWith('^') && !p.flags.includes('g');
  const flags = anchored ? p.flags + 'gm' : p.flags.includes('g') ? p.flags : p.flags + 'g';
  const q = new URLSearchParams({ re: p.pattern, flags: 'dgimsuvy'.split('').filter((f) => flags.includes(f)).join(''), text });
  return `/tools/regex-tester/#${q.toString()}`;
};

const mount: ToolMount = (root) => {
  ensureStyles();
  injectStyle(
    'dv-relib',
    `.dv-re-card{display:flex;flex-direction:column;gap:8px}
.dv-re-card pre{margin:0;font-family:var(--mono);font-size:12.5px;line-height:1.5;background:var(--surface-2);border:1px solid var(--border);border-radius:8px;padding:8px 10px;white-space:pre-wrap;word-break:break-all;max-height:140px;overflow:auto}
.dv-re-ex{display:flex;flex-wrap:wrap;gap:4px}
.dv-re-ex span{max-width:100%;overflow-wrap:anywhere;font-family:var(--mono);font-size:11.5px;padding:1px 7px;border-radius:6px}
.dv-re-ex .y{background:var(--success-soft);color:var(--success)}
.dv-re-ex .n{background:var(--danger-soft);color:var(--danger);text-decoration:line-through;text-decoration-thickness:1px}
.dv-re-lines{display:flex;flex-direction:column;gap:3px;font-family:var(--mono);font-size:13px}
.dv-re-lines div{display:flex;gap:8px;align-items:baseline}
.dv-re-lines .ic{width:16px;flex:0 0 16px;font-weight:700}`,
  );
  let cat = 'All';
  let current: RegexPattern = PATTERNS[0];
  const search = input({ placeholder: 'Search patterns: email, date, PAN, IPv6…', attrs: { 'aria-label': 'Search patterns', type: 'search' } });
  const chips = h('div', { class: 'dv-flex' });
  const grid = h('div', { class: 'dv-cards' });
  const count = h('span', { class: 'tk-hint' });

  // Tester
  const selName = h('strong');
  const selPattern = h('pre', { class: 'dv-pre dv-box', style: 'max-height:120px;overflow:auto' });
  const testIn = textarea({ rows: 6, mono: true, placeholder: 'Type test strings, one per line' });
  const testOut = h('div', { class: 'dv-re-lines' });
  const openLink = h('a', { class: 'tk-btn sm', href: '#' }, 'Open in Regex Tester');
  function runTest() {
    const p = current;
    let re: RegExp;
    try {
      re = new RegExp(p.pattern, p.flags.replace('g', ''));
    } catch (e: any) {
      setChildren(testOut, notice(`This browser cannot run this pattern: ${e.message}`, 'warn'));
      return;
    }
    const lines = testIn.value.split('\n');
    const anchored = p.pattern.startsWith('^') && !p.flags.includes('g');
    setChildren(
      testOut,
      lines.slice(0, 300).map((l) => {
        if (!l) return h('div', null, h('span', { class: 'ic' }, ''), h('span', null, ''));
        if (anchored) {
          const ok = re.test(l);
          return h('div', null, h('span', { class: 'ic ' + (ok ? 'dv-ok' : 'dv-bad') }, ok ? '✓' : '✗'), h('span', null, l));
        }
        const g = new RegExp(p.pattern, p.flags.includes('g') ? p.flags : p.flags + 'g');
        const parts: (string | HTMLElement)[] = [];
        let pos = 0;
        let found = 0;
        for (const m of l.matchAll(g)) {
          if (m[0] === '') continue;
          parts.push(l.slice(pos, m.index), h('mark', { class: 'dv-mark' }, m[0]));
          pos = m.index! + m[0].length;
          found++;
        }
        parts.push(l.slice(pos));
        return h('div', null, h('span', { class: 'ic ' + (found ? 'dv-ok' : 'dv-bad') }, found ? '✓' : '✗'), h('span', null, parts));
      }),
    );
    openLink.setAttribute('href', testerLink(p, testIn.value));
  }
  testIn.addEventListener('input', debounce(runTest, 80));

  function select(p: RegexPattern, scroll = false) {
    current = p;
    selName.textContent = p.name;
    selPattern.textContent = `/${p.pattern}/${p.flags}`;
    testIn.value = [...p.match, ...p.nomatch].join('\n');
    runTest();
    if (scroll) testerPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderChips() {
    const cats = ['All', ...REGEX_CATEGORIES];
    setChildren(
      chips,
      cats.map((c) =>
        chip(c, c === cat, () => {
          cat = c;
          renderChips();
          renderGrid();
        }, c === 'All' ? PATTERNS.length : PATTERNS.filter((p) => p.cat === c).length),
      ),
    );
  }

  function renderGrid() {
    const q = search.value.trim().toLowerCase();
    const list = PATTERNS.filter((p) => (cat === 'All' || p.cat === cat) && (!q || `${p.name} ${p.desc} ${p.cat} ${p.id}`.toLowerCase().includes(q)));
    count.textContent = `${list.length} pattern${list.length === 1 ? '' : 's'}`;
    setChildren(
      grid,
      list.length
        ? list.map((p) =>
            h(
              'div',
              { class: 'dv-card dv-re-card' },
              h('div', { class: 'dv-flex', style: 'justify-content:space-between' }, h('h4', { style: 'margin:0' }, p.name), badge(p.cat)),
              h('p', { style: 'margin:0' }, p.desc),
              h('pre', null, `/${p.pattern}/${p.flags}`),
              h('div', { class: 'dv-re-ex' }, p.match.map((m) => h('span', { class: 'y', title: 'Matches' }, m)), p.nomatch.map((m) => h('span', { class: 'n', title: 'Does not match' }, m))),
              p.note ? h('div', { class: 'tk-hint' }, p.note) : null,
              h(
                'div',
                { class: 'dv-flex' },
                button('Copy', { size: 'sm', icon: 'copy', onClick: async () => { await copyText(p.pattern); toast('Pattern copied'); } }),
                button('Copy as /…/', { size: 'sm', variant: 'ghost', onClick: async () => { await copyText(`/${p.pattern.replace(/(^|[^\\])\//g, '$1\\/')}/${p.flags}`); toast('Copied'); } }),
                button('Test', { size: 'sm', variant: 'primary', icon: 'play', onClick: () => select(p, true) }),
              ),
            ),
          )
        : [h('div', { class: 'tk-hint' }, 'No patterns match your search.')],
    );
  }

  search.addEventListener('input', debounce(renderGrid, 80));
  const testerPanel = panel(
    { title: 'Try a pattern', actions: [openLink] },
    h('div', { class: 'dv-flex', style: 'margin-bottom:6px' }, selName),
    selPattern,
    h('div', { class: 'tk-grid-2', style: 'margin-top:10px' }, testIn, h('div', { class: 'dv-box', style: 'min-height:140px' }, testOut)),
    h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Validation patterns (^…$) are checked line by line; search patterns highlight what they find.'),
  );
  root.append(
    stack(
      testerPanel,
      panel({ title: 'Patterns', actions: [count] }, search, h('div', { style: 'margin:12px 0' }, chips), grid),
    ),
  );
  renderChips();
  renderGrid();
  select(PATTERNS[0]);
};

export default mount;
