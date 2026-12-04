// Semantic version calculator (compare, bump, range check, sort) and parser.
import { tools } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, stack, panel, input, textarea, tabs, notice, setChildren, debounce, field, table, badge, checkbox, copyButton, segmented } from '../../lib/ui';
import { ensureStyles, copyRows } from './_dev';
import * as S from './_semver';

const calculator: ToolMount = (root) => {
  ensureStyles();
  // Compare
  const a = input({ mono: true, value: '1.4.2', attrs: { 'aria-label': 'Version A' } });
  const b = input({ mono: true, value: '1.10.0-beta.2', attrs: { 'aria-label': 'Version B' } });
  const cmpOut = h('div');
  function doCompare() {
    const va = S.parse(a.value);
    const vb = S.parse(b.value);
    if (!va || !vb) return setChildren(cmpOut, notice(`${!va ? `"${a.value}"` : `"${b.value}"`} is not a valid semantic version (MAJOR.MINOR.PATCH).`, 'error'));
    const c = S.compare(va, vb);
    const sym = c < 0 ? '<' : c > 0 ? '>' : '=';
    const d = S.diff(va, vb);
    setChildren(
      cmpOut,
      h('div', { class: 'dv-hero', style: 'font-size:clamp(22px,4vw,34px)' }, `${S.format(va)} ${sym} ${S.format(vb)}`),
      h('p', { class: 'dv-sub' }, c === 0 ? 'The versions have equal precedence (build metadata is ignored).' : `${c < 0 ? S.format(vb) : S.format(va)} is newer. The difference is a ${d} change.`),
      table(['', 'Major', 'Minor', 'Patch', 'Pre-release', 'Build'], [va, vb].map((v, i) => [i ? 'B' : 'A', v.major, v.minor, v.patch, v.pre.join('.') || '—', v.build.join('.') || '—'])),
    );
  }
  a.addEventListener('input', debounce(doCompare, 80));
  b.addEventListener('input', debounce(doCompare, 80));
  const compareView = h('div', { class: 'tk-col' }, h('div', { class: 'tk-grid-2' }, field('Version A', a), field('Version B', b)), cmpOut);

  // Bump
  const bv = input({ mono: true, value: '2.3.1', attrs: { 'aria-label': 'Version to bump' } });
  const preid = input({ mono: true, value: 'beta', placeholder: 'alpha, beta, rc…' });
  const bumpOut = h('div');
  function doBump() {
    const v = S.parse(bv.value);
    if (!v) return setChildren(bumpOut, notice('Enter a valid version like 1.2.3 or 2.0.0-rc.1.', 'error'));
    const rels: [S.Release, string][] = [
      ['major', 'Breaking changes'],
      ['minor', 'New backwards-compatible features'],
      ['patch', 'Backwards-compatible bug fixes'],
      ['premajor', 'Pre-release of the next major'],
      ['preminor', 'Pre-release of the next minor'],
      ['prepatch', 'Pre-release of the next patch'],
      ['prerelease', 'Next pre-release'],
    ];
    setChildren(bumpOut, copyRows(rels.map(([r, d]) => [`${r}`, S.format(S.inc(v, r, preid.value.trim())), d])), h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, 'Same rules as npm version / semver.inc: bumping a pre-release to its release drops the pre-release tag.'));
  }
  bv.addEventListener('input', debounce(doBump, 80));
  preid.addEventListener('input', debounce(doBump, 80));
  const bumpView = h('div', { class: 'tk-col' }, h('div', { class: 'tk-grid-2' }, field('Current version', bv), field('Pre-release identifier', preid)), bumpOut);

  // Range
  const range = input({ mono: true, value: '^1.2.0 || ~2.0.3', attrs: { 'aria-label': 'Range' } });
  const versions = textarea({ rows: 8, mono: true, value: '1.1.9\n1.2.0\n1.9.4\n2.0.0\n2.0.5\n2.1.0\n1.3.0-beta.1' });
  const incPre = checkbox('Include pre-releases', { onChange: () => doRange() });
  const rangeOut = h('div', { class: 'tk-col' });
  function doRange() {
    let sets: S.Comparator[][];
    try {
      sets = S.parseRange(range.value);
    } catch (e: any) {
      return setChildren(rangeOut, notice(e.message, 'error'));
    }
    const list = versions.value.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);
    const rows = list.map((x) => {
      const v = S.parse(x);
      if (!v) return { x, v, ok: null as boolean | null };
      return { x, v, ok: S.satisfies(v, sets, incPre.input.checked) };
    });
    const matching = rows.filter((r) => r.ok && r.v).map((r) => r.v!).sort(S.compare);
    setChildren(
      rangeOut,
      copyRows([
        ['Means', S.describeSets(sets)],
        ['Highest match', matching.length ? S.format(matching[matching.length - 1]) : '—'],
        ['Lowest match', matching.length ? S.format(matching[0]) : '—'],
      ]),
      table(['Version', 'Satisfies?'], rows.map((r) => [h('code', null, r.x), r.ok === null ? badge('Invalid version', 'warn') : r.ok ? badge('Yes', 'ok') : badge('No', 'bad')])),
    );
  }
  range.addEventListener('input', debounce(doRange, 80));
  versions.addEventListener('input', debounce(doRange, 120));
  const rangeView = h(
    'div',
    { class: 'tk-col' },
    field('npm range', range, 'Supports ^, ~, x-ranges (1.x, 1.2.*), comparators (>=, <), hyphen ranges (1.2 - 2.3) and || alternatives.'),
    h('div', { class: 'tk-grid-2' }, field('Versions to check (one per line)', versions), rangeOut),
    incPre,
  );

  // Sort
  const sortIn = textarea({ rows: 10, mono: true, value: '1.10.0\n1.2.0\n1.2.0-rc.1\n1.2.0-alpha\n0.9.12\n2.0.0\n1.2.0-beta.11\n1.2.0-beta.2\nv1.0.0' });
  const order = segmented([{ value: 'asc', label: 'Oldest first' }, { value: 'desc', label: 'Newest first' }], { value: 'asc', onChange: () => doSort() });
  const sortOut = textarea({ rows: 10, mono: true, readonly: true });
  const sortNote = h('div');
  function doSort() {
    const items = sortIn.value.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);
    const valid = items.map((x) => ({ x, v: S.parse(x) })).filter((r) => r.v);
    const invalid = items.filter((x) => !S.parse(x));
    valid.sort((p, q) => S.compare(p.v!, q.v!) * (order.value === 'asc' ? 1 : -1));
    sortOut.value = valid.map((r) => r.x).join('\n');
    setChildren(sortNote, invalid.length ? notice(`Skipped invalid: ${invalid.join(', ')}`, 'warn') : null);
  }
  sortIn.addEventListener('input', debounce(doSort, 100));
  const sortView = h('div', { class: 'tk-col' }, order, h('div', { class: 'tk-grid-2' }, sortIn, h('div', { class: 'tk-col' }, sortOut, h('div', { class: 'dv-flex' }, copyButton(() => sortOut.value)))), sortNote);

  const views: Record<string, HTMLElement> = { compare: compareView, bump: bumpView, range: rangeView, sort: sortView };
  const box = h('div', { style: 'margin-top:14px' }, compareView);
  const bar = tabs(
    [
      { id: 'compare', label: 'Compare' },
      { id: 'bump', label: 'Bump' },
      { id: 'range', label: 'Range check' },
      { id: 'sort', label: 'Sort' },
    ],
    { value: 'compare', onChange: (id) => setChildren(box, views[id]) },
  );
  root.append(stack(panel(null, bar, box)));
  doCompare();
  doBump();
  doRange();
  doSort();
};

const parser: ToolMount = (root) => {
  ensureStyles();
  const inp = textarea({ rows: 6, mono: true, value: '2.4.1-rc.3+build.2026.12.04\nv1.0.0\n1.2\n01.2.3\n3.0.0-alpha.beta' });
  const out = h('div', { class: 'tk-col' });
  function run() {
    const lines = inp.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 500);
    if (!lines.length) return setChildren(out, h('div', { class: 'tk-hint' }, 'Enter one or more versions, one per line.'));
    const first = S.parse(lines[0]);
    const rows = lines.map((x) => {
      const strict = S.parse(x, false);
      const v = S.parse(x);
      if (!v) {
        const c = S.coerce(x);
        return [h('code', null, x), badge('Invalid', 'bad'), '—', '—', '—', '—', '—', c ? h('span', { class: 'tk-hint' }, `Did you mean ${S.format(c)}?`) : '—'];
      }
      return [h('code', null, x), strict ? badge('Valid', 'ok') : badge('Valid (loose)', 'warn'), v.major, v.minor, v.patch, v.pre.join('.') || '—', v.build.join('.') || '—', h('code', null, S.format(v))];
    });
    setChildren(
      out,
      first
        ? panel(
            `Details for ${lines[0]}`,
            copyRows([
              ['Major', String(first.major), 'Incompatible API changes'],
              ['Minor', String(first.minor), 'Backwards-compatible features'],
              ['Patch', String(first.patch), 'Backwards-compatible fixes'],
              ['Pre-release', first.pre.join('.'), first.pre.length ? 'Lower precedence than the release' : undefined],
              ['Build metadata', first.build.join('.'), first.build.length ? 'Ignored when comparing versions' : undefined],
              ['Normalised', S.format(first)],
              ['Is stable', first.pre.length || first.major === 0 ? 'No' : 'Yes', first.major === 0 ? '0.x versions may change at any time' : undefined],
            ]),
          )
        : null,
      panel('All versions', table(['Input', 'Status', 'Major', 'Minor', 'Patch', 'Pre-release', 'Build', 'Normalised'], rows)),
    );
  }
  inp.addEventListener('input', debounce(run, 100));
  root.append(stack(panel('Versions', inp, h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Strict SemVer 2.0.0. A leading "v" is accepted (loose).')), out));
  run();
};

export default tools({
  'semver-calculator': calculator,
  'semver-parser': parser,
});
