// HTTP status code reference with search and class filters.
import type { ToolMount } from '../types';
import { h, stack, panel, input, setChildren, debounce, badge, copyText, toast } from '../../lib/ui';
import { ensureStyles, injectStyle, chip } from './_dev';
import { STATUS } from './_status-data';

const CLASSES: [string, string, string][] = [
  ['1', '1xx Informational', 'The request was received; processing continues.'],
  ['2', '2xx Success', 'The request was received, understood and accepted.'],
  ['3', '3xx Redirection', 'Further action is needed to complete the request.'],
  ['4', '4xx Client error', 'The request has a problem on the client side.'],
  ['5', '5xx Server error', 'The server failed to fulfil a valid request.'],
];

const mount: ToolMount = (root) => {
  ensureStyles();
  injectStyle(
    'dv-status-ref',
    `.dv-sc{display:grid;grid-template-columns:64px 1fr;gap:12px;align-items:start}
.dv-sc .code{font-family:var(--mono);font-size:22px;font-weight:700;line-height:1.1;cursor:pointer}
.dv-sc .code.c1{color:var(--text-3)}.dv-sc .code.c2{color:var(--success)}.dv-sc .code.c3{color:var(--info)}.dv-sc .code.c4{color:var(--warning)}.dv-sc .code.c5{color:var(--danger)}
.dv-sc h4{margin:0 0 2px;font-size:15px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dv-sc p{margin:2px 0;font-size:13.5px;color:var(--text-2);line-height:1.5}
.dv-sc .tip{font-size:12.5px;color:var(--text-3)}`,
  );
  let cls = 'all';
  let showUnofficial = true;
  const search = input({ placeholder: 'Search by code or words, e.g. 404, redirect, rate limit…', attrs: { type: 'search', 'aria-label': 'Search status codes' } });
  const chips = h('div', { class: 'dv-flex' });
  const list = h('div', { class: 'tk-col' });
  const count = h('span', { class: 'tk-hint' });

  function renderChips() {
    setChildren(
      chips,
      chip('All', cls === 'all', () => { cls = 'all'; renderChips(); render(); }, STATUS.length),
      ...CLASSES.map(([k, label]) => chip(label, cls === k, () => { cls = k; renderChips(); render(); }, STATUS.filter((s) => String(s.code)[0] === k).length)),
      chip('Unofficial codes', showUnofficial, () => { showUnofficial = !showUnofficial; renderChips(); render(); }),
    );
  }

  function render() {
    const q = search.value.trim().toLowerCase();
    const items = STATUS.filter((s) => (cls === 'all' || String(s.code)[0] === cls) && (showUnofficial || !s.unofficial) && (!q || String(s.code).startsWith(q) || `${s.name} ${s.desc} ${s.tip ?? ''} ${s.spec}`.toLowerCase().includes(q))).sort((a, b) => a.code - b.code);
    count.textContent = `${items.length} code${items.length === 1 ? '' : 's'}`;
    const groups = CLASSES.map(([k, label, desc]) => ({ k, label, desc, items: items.filter((s) => String(s.code)[0] === k) })).filter((g) => g.items.length);
    setChildren(
      list,
      groups.length
        ? groups.map((g) =>
            panel(
              { title: g.label, actions: [h('span', { class: 'tk-hint' }, g.desc)] },
              h(
                'div',
                { class: 'dv-cards' },
                g.items.map((s) =>
                  h(
                    'div',
                    { class: 'dv-card dv-sc', id: `status-${s.code}` },
                    h('div', { class: `code c${g.k}`, title: 'Copy code', onClick: async () => { await copyText(String(s.code)); toast(`${s.code} copied`); } }, String(s.code)),
                    h(
                      'div',
                      null,
                      h('h4', null, s.name, s.unofficial ? badge(s.spec, 'warn') : h('span', { class: 'dv-tag' }, s.spec)),
                      h('p', null, s.desc),
                      s.tip ? h('p', { class: 'tip' }, s.tip) : null,
                    ),
                  ),
                ),
              ),
            ),
          )
        : [h('div', { class: 'tk-hint' }, 'No status codes match your search.')],
    );
  }
  search.addEventListener('input', debounce(render, 60));
  root.append(stack(panel({ title: 'Find a status code', actions: [count] }, search, h('div', { style: 'margin-top:12px' }, chips)), list));
  renderChips();
  render();
};

export default mount;
