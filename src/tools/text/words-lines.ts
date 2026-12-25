/** Line, list and column tools plus simple "remove X" cleaners. */
import { textTool, tools } from '../../lib/factories';
import {
  h, stack, panel, grid2, row, col, button, textarea, table, statGrid, notice, copyButton, downloadButton, downloadZip, setChildren, debounce, toast, fmt,
} from '../../lib/ui';
import { renderOptions, type OptionSpec } from '../../lib/options';
import type { ToolMount } from '../types';
import { linesOf, graphemesOf, randInt, checkTool, sentenceSpans } from './_words-ui';

const plural = (n: number, w: string) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`;
/** Let people type \n and \t in separator fields. */
const unescapeSep = (s: string) => s.replace(/\\([nt\\])/g, (_m, c) => (c === 'n' ? '\n' : c === 't' ? '\t' : '\\'));
const intOr = (v: number, d: number, min = 1, max = 1e6) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d);
const lineStats = (i: string, o: string) => [
  { label: 'Lines in', value: i ? linesOf(i).length : 0 },
  { label: 'Lines out', value: o ? linesOf(o).length : 0 },
];
const charStats = (i: string, o: string) => {
  const a = [...i].length;
  const b = [...o].length;
  return [
    { label: 'Characters before', value: fmt(a) },
    { label: 'Characters after', value: fmt(b) },
    { label: 'Difference', value: fmt(b - a) },
  ];
};
const tidy = (s: string) => s.replace(/[ \t]{2,}/g, ' ').replace(/ +([,.;:!?])/g, '$1').replace(/^[ \t]+|[ \t]+$/gm, '');

// ---------------------------------------------------------------- columns
type Delim = 'auto' | 'tab' | 'comma' | 'semicolon' | 'pipe' | 'space' | 'spaces' | 'custom';
const DELIMS = [
  { value: 'auto', label: 'Detect automatically' },
  { value: 'tab', label: 'Tab (copied from a spreadsheet)' },
  { value: 'comma', label: 'Comma' },
  { value: 'semicolon', label: 'Semicolon' },
  { value: 'pipe', label: 'Pipe |' },
  { value: 'space', label: 'Any space' },
  { value: 'spaces', label: '2 or more spaces' },
  { value: 'custom', label: 'Custom' },
];
function pickDelim(lines: string[]): Delim {
  const c = (re: RegExp) => lines.filter((l) => re.test(l)).length / Math.max(1, lines.length);
  if (c(/\t/) > 0.5) return 'tab';
  for (const [d, re] of [['pipe', /\|/], ['semicolon', /;/], ['comma', /,/], ['spaces', / {2,}/]] as [Delim, RegExp][]) if (c(re) > 0.5) return d;
  return 'space';
}
function splitQuoted(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    if (q) {
      if (line[i] === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else q = false;
      } else cur += line[i];
    } else if (line[i] === '"' && !cur.trim()) { q = true; cur = ''; }
    else if (line.startsWith(sep, i)) { out.push(cur.trim()); cur = ''; i += sep.length - 1; }
    else cur += line[i];
  }
  out.push(cur.trim());
  return out;
}
function toRows(text: string, delim: Delim, custom: string): string[][] {
  let lines = linesOf(text).filter((l) => l.trim());
  const d = delim === 'auto' ? pickDelim(lines) : delim;
  if (d === 'custom' && !custom) throw new Error('Enter the custom separator.');
  // Drop the |---|---| line of a Markdown table.
  if (d === 'pipe') lines = lines.filter((l) => !/^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l));
  const rows = lines.map((l) => {
    if (d === 'space') return l.trim().split(/\s+/);
    if (d === 'spaces') return l.trim().split(/ {2,}|\t+/);
    if (d === 'pipe') return splitQuoted(l.trim().replace(/^\||\|$/g, ''), '|');
    return splitQuoted(l, d === 'tab' ? '\t' : d === 'comma' ? ',' : d === 'semicolon' ? ';' : unescapeSep(custom));
  });
  const n = rows.reduce((m, r) => Math.max(m, r.length), 0);
  return rows.map((r) => [...r, ...Array(n - r.length).fill('')]);
}
const csvCell = (c: string) => (/[",\n]/.test(c) || /^\s|\s$/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
const DELIM_OPTS: OptionSpec[] = [
  { key: 'delim', label: 'Columns are separated by', type: 'select', options: DELIMS },
  { key: 'custom', label: 'Custom separator', type: 'text', default: ' - ', mono: true, width: 'sm', showIf: (v) => v.delim === 'custom' },
];

const BULLET_RE = /^(\s*)(?:[-*+]\s+\[[ xX]\]\s+|[-*+•◦▪▫‣⁃●○■□➤➜→✓✔✅☐☑★]\s+|\(?(?:\d{1,4}|[a-zA-Z]|[ivxlcdmIVXLCDM]{1,6})[.)]\s+)/u;
/** Remove old bullets and numbers. Letter markers go only when they really run a, b or i, ii, so "J. Smith" stays whole. */
function bulletStripper(lines: string[]): (l: string) => string {
  const marks = lines.map((l) => /^\s*\(?([a-zA-Z]{1,6})[.)]\s/.exec(l)?.[1].toLowerCase()).filter((x): x is string => !!x);
  const run = (a: string, b: string) => marks[0] === a && (marks.length < 2 || marks.slice(1).some((m) => m === b));
  const letterList = run('a', 'b') || run('i', 'ii');
  return (l) => (!letterList && /^\s*\(?[a-zA-Z]{1,6}[.)]\s/.test(l) ? l : l.replace(BULLET_RE, '$1'));
}

function roman(n: number): string {
  if (n < 1 || n > 3999) return String(n);
  const t: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let r = '';
  for (const [v, s] of t) while (n >= v) { r += s; n -= v; }
  return r;
}
function letters(n: number): string {
  let r = '';
  for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) r = String.fromCharCode(97 + ((x - 1) % 26)) + r;
  return r || String(n);
}

// ---------------------------------------------------------------- wrap
function wrapText(s: string, width: number, breakLong: boolean, indent: string, hanging: string): string {
  const out: string[] = [];
  let cur = indent;
  let has = false;
  const len = (x: string) => graphemesOf(x).length;
  for (let w of s.split(/\s+/).filter(Boolean)) {
    if (has && len(cur) + 1 + len(w) > width) {
      out.push(cur);
      cur = hanging;
      has = false;
    }
    while (breakLong && len(cur) + len(w) > width) {
      const g = graphemesOf(w);
      const room = Math.max(1, width - len(cur));
      out.push(cur + g.slice(0, room).join(''));
      w = g.slice(room).join('');
      cur = hanging;
      if (!w) break;
    }
    if (!w) continue;
    cur += (has ? ' ' : '') + w;
    has = true;
  }
  if (has) out.push(cur);
  return out.join('\n');
}

// ---------------------------------------------------------------- truncate
function truncate(s: string, o: any): string {
  const n = intOr(o.n, 100, 0);
  const end = String(o.end ?? '');
  if (o.unit === 'words') {
    const w = s.match(/\S+\s*/g) ?? [];
    if (w.length <= n) return s;
    if (o.where === 'start') return end + w.slice(w.length - n).join('');
    if (o.where === 'middle') return w.slice(0, Math.ceil(n / 2)).join('').trimEnd() + end + (n > 1 ? w.slice(w.length - Math.floor(n / 2)).join('') : '');
    return w.slice(0, n).join('').trimEnd().replace(/[,;:\-–]+$/, '') + end;
  }
  if (o.unit === 'sentences') {
    const sp = sentenceSpans(s);
    if (sp.length <= n || n < 1) return n < 1 ? '' : s;
    return s.slice(sp[0].start, sp[n - 1].end);
  }
  const g = graphemesOf(s);
  if (g.length <= n) return s;
  const e = graphemesOf(end);
  if (o.count && e.length > n) return g.slice(0, n).join('');
  const room = Math.max(0, o.count ? n - e.length : n);
  if (o.where === 'start') return end + g.slice(g.length - room).join('');
  if (o.where === 'middle') return g.slice(0, Math.ceil(room / 2)).join('') + end + (room > 1 ? g.slice(g.length - Math.floor(room / 2)).join('') : '');
  let cut = g.slice(0, room).join('');
  if (o.whole && /\S/.test(g[room] ?? ' ') && /\s/.test(cut.trim())) cut = cut.replace(/\S+$/, '');
  return cut.trimEnd().replace(o.whole ? /[,;:\-–]+$/ : /(?!)/, '') + end;
}

// ---------------------------------------------------------------- accents
const SPECIAL: Record<string, string> = { ß: 'ss', ẞ: 'SS', æ: 'ae', Æ: 'AE', œ: 'oe', Œ: 'OE', ø: 'o', Ø: 'O', đ: 'd', Đ: 'D', ð: 'd', Ð: 'D', þ: 'th', Þ: 'Th', ł: 'l', Ł: 'L', ı: 'i', ħ: 'h', Ħ: 'H', ŧ: 't', Ŧ: 'T', ŋ: 'n', Ŋ: 'N' };
function removeAccents(s: string, o: any): string {
  let t = s.normalize('NFC');
  if (o.german) t = t.replace(/[äöü]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue' })[c]!).replace(/[ÄÖÜ]/g, (c, i: number, all: string) => ({ Ä: 'A', Ö: 'O', Ü: 'U' })[c]! + (/^\p{Lu}/u.test(all.slice(i + 1, i + 2)) || /\p{Lu}$/u.test(all.slice(Math.max(0, i - 1), i)) ? 'E' : 'e'));
  t = t.normalize('NFD');
  t = o.all ? t.replace(/[\u0300-\u036f]+/g, '') : t.replace(/(\p{Script=Latin})[\u0300-\u036f]+/gu, '$1');
  t = t.normalize('NFC');
  return o.special ? t.replace(/[ßẞæÆœŒøØđĐðÐþÞłŁıħĦŧŦŋŊ]/g, (c) => SPECIAL[c]) : t;
}

// ---------------------------------------------------------------- emoji
const EMOJI_RE = /[0-9#*]\uFE0F?\u20E3|\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?[\u{E0020}-\u{E007F}]*(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|\p{Emoji_Modifier}/gu;
const TEXT_SYMBOL = /^[©®™ℹ‼⁉〰〽㊗㊙↔-↪⤴⤵]$/u;

// ---------------------------------------------------------------- numbers
const NUM_MODES: Record<string, (s: string) => string> = {
  digits: (s) => s.replace(/\p{Nd}+/gu, ''),
  whole: (s) => NUM_MODES.lead(s).replace(/(?<![\p{L}\p{N}_])[-+−]?\p{Nd}+(?:[.,:/–−-]\p{Nd}+)*%?(?![\p{L}\p{N}_])/gu, ''),
  words: (s) => s.replace(/[^\s]*\p{Nd}[^\s]*/gu, ''),
  lead: (s) => s.replace(/^[ \t]*\(?\p{Nd}+(?:\.\p{Nd}+)*(?:[.):\-][ \t]+|\t+)/gmu, ''),
};

// ---------------------------------------------------------------- split text
function splitParts(s: string, o: any): string[] {
  const n = intOr(o.n, 1);
  let parts: string[] = [];
  if (o.by === 'sep' || o.by === 'regex') {
    if (!o.sep) throw new Error('Enter a separator.');
    if (o.by === 'sep') parts = s.split(unescapeSep(o.sep));
    else {
      let re: RegExp;
      try {
        re = new RegExp(o.sep, 'u');
      } catch (e: any) {
        throw new Error('That pattern is not a valid regular expression: ' + e.message);
      }
      parts = s.split(re).map((x) => x ?? '');
    }
  } else if (o.by === 'chars') {
    const g = graphemesOf(s);
    if (!o.whole) for (let i = 0; i < g.length; i += n) parts.push(g.slice(i, i + n).join(''));
    else {
      let cur = '';
      for (const w of s.match(/\S+\s*|\s+/g) ?? []) {
        if (cur && [...(cur + w).trimEnd()].length > n) { parts.push(cur); cur = ''; }
        let rest = [...w];
        while (rest.length > n && [...w.trimEnd()].length > n) { parts.push(rest.slice(0, n).join('')); rest = rest.slice(n); }
        cur += rest.join('');
      }
      if (cur) parts.push(cur);
    }
  } else if (o.by === 'words') {
    const w = s.match(/\S+\s*/g) ?? [];
    for (let i = 0; i < w.length; i += n) parts.push(w.slice(i, i + n).join(''));
  } else if (o.by === 'lines') {
    const l = linesOf(s);
    for (let i = 0; i < l.length; i += n) parts.push(l.slice(i, i + n).join('\n'));
  } else if (o.by === 'equal') {
    const g = graphemesOf(s);
    const k = Math.min(n, Math.max(1, g.length));
    for (let i = 0; i < k; i++) parts.push(g.slice(Math.round((i * g.length) / k), Math.round(((i + 1) * g.length) / k)).join(''));
  }
  return parts.map((p) => (o.trim ? p.trim() : p)).filter((p) => !o.trim || p);
}

// ---------------------------------------------------------------- names
const SUFFIX = /^(?:jr|sr|ii|iii|iv|v|phd|ph\.d|md|m\.d|esq|dds|cpa|mba)\.?$/i;
const TITLE = /^(?:mr|mrs|ms|miss|dr|prof|sir|rev|shri|smt|er|adv)\.?$/i;
const PARTICLE = /^(?:van|von|der|den|de|del|della|di|da|dos|du|la|le|bin|ibn|al|el|ter|ten|st\.?)$/i;
interface Name { raw: string; first: string; last: string; suffix: string; title: string }
function parseName(raw: string, particles: boolean): Name {
  const t = raw.trim().replace(/\s+/g, ' ');
  let title = '';
  let suffix = '';
  const comma = t.split(/\s*,\s*/).filter(Boolean);
  if (comma.length > 1 && !SUFFIX.test(comma[1])) {
    const w = comma.slice(1).join(' ').split(' ');
    if (w.length > 1 && TITLE.test(w[0])) title = w.shift()!;
    while (w.length > 1 && SUFFIX.test(w[w.length - 1])) suffix = w.pop() + (suffix ? ' ' + suffix : '');
    return { raw: t, first: w.join(' '), last: comma[0], suffix, title };
  }
  const w = comma.join(' ').split(' ');
  if (w.length > 1 && TITLE.test(w[0])) title = w.shift()!;
  while (w.length > 1 && SUFFIX.test(w[w.length - 1])) suffix = w.pop() + (suffix ? ' ' + suffix : '');
  if (w.length === 1) return { raw: t, first: '', last: w[0], suffix, title };
  let i = w.length - 1;
  if (particles) while (i > 1 && PARTICLE.test(w[i - 1])) i--;
  return { raw: t, first: w.slice(0, i).join(' '), last: w.slice(i).join(' '), suffix, title };
}

// ---------------------------------------------------------------- compare lists
const compareLists: ToolMount = (root) => {
  const mk = (value: string) => textarea({ rows: 9, value, placeholder: 'One item per line', onInput: () => later() });
  const a = mk('apple\nbanana\ncherry\ngrapes\nmango');
  const b = mk('banana\nCherry\norange\nmango\npapaya');
  const stats = statGrid();
  const box = h('div', { class: 'tk-col' });
  const opts = renderOptions(
    [
      { key: 'ci', label: 'Ignore upper/lower case', type: 'checkbox', default: true },
      { key: 'trim', label: 'Trim spaces', type: 'checkbox', default: true },
      { key: 'comma', label: 'Also split items at commas', type: 'checkbox' },
      { key: 'sort', label: 'Sort results A–Z', type: 'checkbox' },
    ],
    () => update(),
  );
  const items = (t: string) => {
    const o = opts.values;
    const m = new Map<string, string>();
    let total = 0;
    for (const raw of o.comma ? t.split(/[\n,]/) : linesOf(t)) {
      const v = o.trim ? raw.trim().replace(/\s+/g, ' ') : raw.replace(/\r$/, '');
      if (!v.trim()) continue;
      total++;
      const k = o.ci ? v.toLowerCase() : v;
      if (!m.has(k)) m.set(k, v);
    }
    return { m, total };
  };
  const result = (title: string, list: string[], file: string) => {
    if (opts.values.sort) list.sort((x, y) => x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' }));
    const text = list.join('\n');
    return panel({ title: `${title} (${list.length})`, actions: [copyButton(() => text), downloadButton('', () => text, file)] }, textarea({ rows: 7, readonly: true, value: text, placeholder: 'Nothing here' }));
  };
  function update() {
    const A = items(a.value);
    const B = items(b.value);
    const common = [...A.m].filter(([k]) => B.m.has(k)).map(([, v]) => v);
    const onlyA = [...A.m].filter(([k]) => !B.m.has(k)).map(([, v]) => v);
    const onlyB = [...B.m].filter(([k]) => !A.m.has(k)).map(([, v]) => v);
    const union = [...A.m.values(), ...onlyB];
    stats.update([
      { label: 'In both lists', value: common.length, big: true },
      { label: 'List A', value: A.total, hint: `${A.total - A.m.size} duplicate(s)` },
      { label: 'List B', value: B.total, hint: `${B.total - B.m.size} duplicate(s)` },
      { label: 'Overlap', value: union.length ? `${fmt((common.length / union.length) * 100, 1)}%` : '—' },
    ]);
    setChildren(
      box,
      grid2(result('In both', common, 'in-both.txt'), result('All unique items', union, 'all-unique.txt')),
      grid2(result('Only in list A', onlyA, 'only-in-a.txt'), result('Only in list B', onlyB, 'only-in-b.txt')),
    );
  }
  const later = debounce(update, 120);
  const swap = button('Swap A and B', { size: 'sm', variant: 'ghost', icon: 'arrow-left-right', onClick: () => { const t = a.value; a.value = b.value; b.value = t; update(); } });
  root.append(stack(grid2(panel('List A', a), panel({ title: 'List B', actions: [swap] }, b)), panel('Options', opts.el), stats, box));
  update();
};

// ---------------------------------------------------------------- random line
const randomLine: ToolMount = (root, ctx) => {
  const inp = textarea({ rows: 10, value: 'Aarav\nDiya\nKabir\nMeera\nRohan\nSara\nVivaan\nZoya', placeholder: 'One item per line', onInput: () => refresh() });
  if (ctx.handoff.length) ctx.handoff.splice(0)[0].text().then((t) => { inp.value = t; refresh(); });
  const opts = renderOptions(
    [
      { key: 'count', label: 'How many to pick', type: 'number', default: 1, min: 1, step: 1, width: 'sm' },
      { key: 'repeat', label: 'Allow the same line twice', type: 'checkbox' },
      { key: 'unique', label: 'Ignore duplicate lines', type: 'checkbox', default: true },
      { key: 'remove', label: 'Remove picked lines from the list', type: 'checkbox' },
    ],
    () => refresh(),
  );
  const box = h('div', { class: 'tk-col' });
  const hist = h('div', { class: 'tk-hint', style: 'white-space:pre-wrap' });
  const info = h('span', { class: 'tk-hint' });
  const history: string[] = [];
  let last = '';
  const pool = () => {
    const l = linesOf(inp.value).map((x) => x.trim()).filter(Boolean);
    return opts.values.unique ? [...new Set(l)] : l;
  };
  const refresh = () => (info.textContent = plural(pool().length, 'line') + ' in the draw');
  function pick() {
    const list = pool();
    const n = opts.values.count;
    if (!list.length) return setChildren(box, notice('Add at least one line first.', 'warn'));
    if (!Number.isFinite(n) || n < 1) return setChildren(box, notice('Enter how many lines to pick (1 or more).', 'warn'));
    const k = Math.min(10000, Math.floor(n));
    if (!opts.values.repeat && k > list.length) return setChildren(box, notice(`There are only ${list.length} lines. Pick fewer, or allow repeats.`, 'warn'));
    const out: string[] = [];
    if (opts.values.repeat) for (let i = 0; i < k; i++) out.push(list[randInt(list.length)]);
    else {
      const p = list.slice();
      for (let i = 0; i < k; i++) out.push(p.splice(randInt(p.length), 1)[0]);
    }
    last = out.join('\n');
    history.unshift(`${new Date().toLocaleTimeString()}  ${out.join(', ')}`);
    history.length = Math.min(history.length, 10);
    setChildren(
      box,
      k === 1
        ? h('div', { class: 'tk-big-result', style: 'overflow-wrap:anywhere' }, out[0])
        : h('ol', { style: 'margin:0;padding-left:28px;font-size:17px;line-height:1.8;overflow-wrap:anywhere;max-height:360px;overflow:auto' }, out.map((x) => h('li', null, x))),
    );
    hist.textContent = history.length > 1 ? 'Earlier picks:\n' + history.slice(1).join('\n') : '';
    if (opts.values.remove) {
      const left = out.slice();
      inp.value = linesOf(inp.value)
        .filter((l) => {
          const i = left.indexOf(l.trim());
          if (i < 0) return true;
          if (!opts.values.unique) left.splice(i, 1);
          return false;
        })
        .join('\n');
      refresh();
    }
  }
  root.append(
    stack(
      grid2(
        panel('Your list', inp, info),
        col(panel('Options', opts.el, row(button('Pick', { variant: 'primary', icon: 'dice-5', size: 'lg', onClick: pick }))), panel({ title: 'Picked', actions: [copyButton(() => last)] }, box, hist)),
      ),
    ),
  );
  refresh();
  pick();
};

// ---------------------------------------------------------------- merge texts line by line
const mergeLines: ToolMount = (root) => {
  const later = debounce(() => run(), 100);
  const make = (v: string) => textarea({ rows: 7, value: v, placeholder: 'One item per line', onInput: later });
  const areas = [make('Mumbai\nDelhi\nChennai'), make('Maharashtra\nDelhi\nTamil Nadu')];
  const holder = h('div', { class: 'tk-grid-2' });
  const out = textarea({ rows: 8, readonly: true });
  const stats = statGrid();
  const opts = renderOptions(
    [
      { key: 'mode', label: 'Merge', type: 'select', options: [{ value: 'side', label: 'Side by side (A1 + B1)' }, { value: 'alt', label: 'Alternate lines (A1, B1, A2, B2)' }, { value: 'append', label: 'One after another' }, { value: 'cross', label: 'Every combination (A × B)' }] },
      { key: 'sep', label: 'Between them (\\t = tab)', type: 'text', default: ', ', mono: true, width: 'sm', showIf: (v) => v.mode === 'side' || v.mode === 'cross' },
      { key: 'pre', label: 'Before each line', type: 'text', width: 'sm', mono: true },
      { key: 'post', label: 'After each line', type: 'text', width: 'sm', mono: true },
      { key: 'uneven', label: 'If a list is shorter', type: 'select', options: [{ value: 'blank', label: 'Leave it blank' }, { value: 'repeat', label: 'Repeat it from the start' }, { value: 'stop', label: 'Stop at the shortest' }], showIf: (v) => v.mode === 'side' },
    ],
    () => run(),
  );
  function draw() {
    setChildren(
      holder,
      areas.map((t, i) =>
        panel({ title: `Text ${'ABCDEF'[i]}`, actions: areas.length > 2 ? [button('', { icon: 'x', size: 'sm', variant: 'ghost', title: 'Remove this text', onClick: () => { areas.splice(i, 1); draw(); run(); } })] : [] }, t),
      ),
    );
  }
  function run() {
    const o = opts.values;
    const lists = areas.map((t) => (t.value ? linesOf(t.value.replace(/\n+$/, '')) : []));
    const sep = unescapeSep(o.sep);
    const max = Math.max(...lists.map((l) => l.length));
    const min = Math.min(...lists.map((l) => l.length));
    let r: string[] = [];
    if (o.mode === 'append') r = lists.flat();
    else if (o.mode === 'alt') for (let i = 0; i < max; i++) for (const l of lists) { if (i < l.length) r.push(l[i]); }
    else if (o.mode === 'cross') {
      const total = lists.reduce((p, l) => p * Math.max(1, l.length), 1);
      if (total > 200000) { out.value = ''; stats.update([{ label: 'Too many combinations', value: fmt(total), hint: 'Limit: 200,000' }]); return; }
      r = lists.filter((l) => l.length).reduce<string[]>((acc, l) => (acc.length ? acc.flatMap((x) => l.map((y) => x + sep + y)) : l), []);
    } else for (let i = 0; i < (o.uneven === 'stop' ? min : max); i++) r.push(lists.map((l) => l[i] ?? (o.uneven === 'repeat' && l.length ? l[i % l.length] : '')).join(sep));
    out.value = r.map((x) => unescapeSep(o.pre) + x + unescapeSep(o.post)).join('\n');
    stats.update([...lists.map((l, i) => ({ label: `Text ${'ABCDEF'[i]}`, value: plural(l.length, 'line') })), { label: 'Result', value: plural(r.length, 'line') }]);
  }
  draw();
  root.append(
    stack(
      holder,
      row(button('Add another text', { icon: 'plus', onClick: () => { if (areas.length >= 6) return toast('Up to 6 texts'); areas.push(make('')); draw(); run(); } })),
      panel('Options', opts.el),
      panel({ title: 'Merged', actions: [copyButton(() => out.value), downloadButton('Download', () => out.value, 'merged-lines.txt')] }, out, stats),
    ),
  );
  run();
};

export default tools({
  'text-to-columns': textTool({
    initial: 'Asha Rao, Pune, 411001\nRavi Kumar, Delhi, 110001\nMeera Iyer, Chennai, 600001',
    mono: true,
    options: [
      ...DELIM_OPTS,
      { key: 'out', label: 'Output', type: 'select', options: [{ value: 'tsv', label: 'Spreadsheet (paste into Excel / Sheets)' }, { value: 'csv', label: 'CSV' }, { value: 'aligned', label: 'Aligned plain text' }, { value: 'md', label: 'Markdown table' }] },
      { key: 'head', label: 'First row is a header', type: 'checkbox' },
    ],
    transform: (s, o) => {
      if (!s.trim()) return '';
      const rows = toRows(s, o.delim, o.custom);
      if (o.out === 'csv') return rows.map((r) => r.map(csvCell).join(',')).join('\n');
      if (o.out === 'tsv') return rows.map((r) => r.map((c) => c.replace(/\t/g, ' ')).join('\t')).join('\n');
      const w = rows[0].map((_, i) => Math.max(3, ...rows.map((r) => [...r[i]].length)));
      const pad = (c: string, i: number) => c + ' '.repeat(Math.max(0, w[i] - [...c].length));
      if (o.out === 'aligned') {
        const l = rows.map((r) => r.map(pad).join('  ').trimEnd());
        if (o.head) l.splice(1, 0, w.map((n) => '-'.repeat(n)).join('  '));
        return l.join('\n');
      }
      const md = rows.map((r) => `| ${r.map((c, i) => pad(c.replace(/\|/g, '\\|'), i)).join(' | ')} |`);
      const rule = `| ${w.map((n) => '-'.repeat(n)).join(' | ')} |`;
      return o.head ? [md[0], rule, ...md.slice(1)].join('\n') : [`| ${w.map((n, i) => `Column ${i + 1}`.padEnd(n)).join(' | ')} |`, rule, ...md].join('\n');
    },
    downloadName: (o) => (o.out === 'csv' ? 'columns.csv' : o.out === 'md' ? 'table.md' : o.out === 'tsv' ? 'columns.tsv' : 'columns.txt'),
    extra: (_o, o, inp) => {
      if (!inp.trim()) return null;
      try {
        const rows = toRows(inp, o.delim, o.custom);
        const head = o.head ? rows[0] : rows[0].map((_, i) => `Column ${i + 1}`);
        return table(head, o.head ? rows.slice(1) : rows, { maxRows: 200 });
      } catch {
        return null;
      }
    },
  }),
  'columns-to-text': textTool({
    initial: 'Asha\tRao\tPune\nRavi\tKumar\tDelhi\nMeera\tIyer\tChennai',
    mono: true,
    placeholder: 'Paste cells copied from Excel or Google Sheets',
    options: [
      ...DELIM_OPTS,
      { key: 'mode', label: 'Combine using', type: 'segmented', options: [{ value: 'sep', label: 'Separator' }, { value: 'tpl', label: 'Template' }, { value: 'one', label: 'One long list' }] },
      { key: 'sep', label: 'Separator (\\n = new line)', type: 'text', default: ' ', mono: true, width: 'sm', showIf: (v) => v.mode === 'sep' },
      { key: 'tpl', label: 'Template', type: 'text', default: '{1} {2} lives in {3}', width: 'lg', hint: '{1} is the first column, {2} the second…', showIf: (v) => v.mode === 'tpl' },
      { key: 'skip', label: 'Skip empty cells', type: 'checkbox', default: true },
    ],
    transform: (s, o) => {
      if (!s.trim()) return '';
      const rows = toRows(s, o.delim, o.custom);
      const keep = (r: string[]) => (o.skip ? r.filter((c) => c) : r);
      if (o.mode === 'one') return rows[0].map((_, i) => keep(rows.map((r) => r[i])).join('\n')).join('\n');
      if (o.mode === 'tpl') return rows.map((r) => String(o.tpl).replace(/\{(\d+)\}/g, (_m, n) => r[Number(n) - 1] ?? '')).join('\n');
      return rows.map((r) => keep(r).join(unescapeSep(o.sep))).join('\n');
    },
    stats: lineStats,
    downloadName: 'combined.txt',
  }),
  'comma-separator': textTool({
    initial: 'apple\nbanana\ncherry\nbanana',
    swap: true,
    options: [
      { key: 'mode', label: 'Direction', type: 'segmented', options: [{ value: 'join', label: 'Lines → list' }, { value: 'split', label: 'List → lines' }] },
      { key: 'sep', label: 'Separator', type: 'select', options: [{ value: ', ', label: 'Comma + space' }, { value: ',', label: 'Comma' }, { value: '; ', label: 'Semicolon' }, { value: ' | ', label: 'Pipe' }, { value: ' ', label: 'Space' }, { value: ',\n', label: 'Comma + new line' }, { value: 'custom', label: 'Custom' }] },
      { key: 'custom', label: 'Custom separator', type: 'text', default: ' / ', width: 'sm', mono: true, showIf: (v) => v.sep === 'custom' },
      { key: 'quote', label: 'Quotes', type: 'select', options: [{ value: '', label: 'None' }, { value: "'", label: "'single'" }, { value: '"', label: '"double"' }, { value: '`', label: '`backtick`' }], showIf: (v) => v.mode === 'join' },
      { key: 'wrap', label: 'Wrap the list in', type: 'select', options: [{ value: '', label: 'Nothing' }, { value: '()', label: '( ) for SQL IN' }, { value: '[]', label: '[ ] array' }, { value: '{}', label: '{ }' }], showIf: (v) => v.mode === 'join' },
      { key: 'and', label: 'Write "and" before the last item', type: 'checkbox', showIf: (v) => v.mode === 'join' },
      { key: 'dedupe', label: 'Remove duplicates', type: 'checkbox' },
    ],
    transform: (s, o) => {
      const sep = o.sep === 'custom' ? unescapeSep(o.custom) : o.sep;
      let list: string[];
      if (o.mode === 'split') {
        const d = sep.trim() || sep;
        if (!d) throw new Error('Enter a separator.');
        const t = s.trim();
        // Remove one pair of brackets around the whole list, but not in "(a), (b)".
        const body = /^(?:\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\})$/.test(t) ? t.slice(1, -1) : t;
        list = linesOf(body)
          .flatMap((l) => (d === '\n' ? [l] : splitQuoted(l, d)))
          .map((x) => x.trim().replace(/^'(.*)'$/, (_m, y: string) => y.replace(/''/g, "'")).replace(/^`(.*)`$/, '$1'));
      } else list = linesOf(s).map((l) => l.trim().replace(/,$/, ''));
      list = list.filter(Boolean);
      if (o.dedupe) list = [...new Set(list)];
      if (o.mode === 'split') return list.join('\n');
      const q = o.quote;
      const items = q ? list.map((x) => q + (q === "'" ? x.replace(/'/g, "''") : q === '"' ? x.replace(/(["\\])/g, '\\$1') : x) + q) : list;
      const body = o.and && items.length > 1 ? items.slice(0, -1).join(sep) + ' and ' + items[items.length - 1] : items.join(sep);
      return o.wrap ? o.wrap[0] + body + o.wrap[1] : body;
    },
    stats: (i, out, o) => [o.mode === 'join' ? { label: 'Items in', value: linesOf(i).filter((x) => x.trim()).length } : { label: 'Items', value: out ? linesOf(out).length : 0 }],
    downloadName: 'list.txt',
  }),
  'list-to-numbered': textTool({
    initial: 'Preheat the oven\nMix the dry ingredients\nAdd milk and eggs\n\nBake for 30 minutes',
    options: [
      { key: 'style', label: 'Style', type: 'select', options: [{ value: '1.', label: '1. 2. 3.' }, { value: '1)', label: '1) 2) 3)' }, { value: '(1)', label: '(1) (2) (3)' }, { value: '01.', label: '01. 02. 03.' }, { value: 'a.', label: 'a. b. c.' }, { value: 'A.', label: 'A. B. C.' }, { value: 'i.', label: 'i. ii. iii.' }, { value: 'I.', label: 'I. II. III.' }, { value: '#1', label: '#1 #2 #3' }, { value: 'Step 1:', label: 'Step 1: Step 2:' }] },
      { key: 'start', label: 'Start at', type: 'number', default: 1, min: 1, step: 1, width: 'sm' },
      { key: 'step', label: 'Count by', type: 'number', default: 1, min: 1, step: 1, width: 'sm' },
      { key: 'strip', label: 'Replace existing bullets or numbers', type: 'checkbox', default: true },
      { key: 'blank', label: 'Remove empty lines', type: 'checkbox', default: false },
    ],
    transform: (s, o) => {
      let l = linesOf(s);
      if (o.blank) l = l.filter((x) => x.trim());
      const start = intOr(o.start, 1);
      const step = intOr(o.step, 1);
      const count = l.filter((x) => x.trim()).length;
      const width = Math.max(2, String(start + (count - 1) * step).length);
      const strip = bulletStripper(l);
      let n = start - step;
      return l
        .map((x) => {
          if (!x.trim()) return '';
          n += step;
          const body = (o.strip ? strip(x) : x).trim();
          const label = o.style === '01.' ? String(n).padStart(width, '0') + '.' : String(o.style).replace(/1|a|A|i|I/, (k: string) => (k === '1' ? String(n) : k === 'a' ? letters(n) : k === 'A' ? letters(n).toUpperCase() : k === 'i' ? roman(n).toLowerCase() : roman(n)));
          return `${label} ${body}`;
        })
        .join('\n');
    },
    stats: (_i, o) => [{ label: 'Items numbered', value: linesOf(o).filter((x) => x.trim()).length }],
    downloadName: 'numbered-list.txt',
  }),
  'bullet-list-generator': textTool({
    initial: 'Milk\nBread\n  Whole wheat\nEggs\nTea',
    options: [
      { key: 'b', label: 'Bullet', type: 'select', options: [...'•-*◦▪■●○➤→✓✔★☐♦'].map((c) => ({ value: c, label: c })).concat([{ value: '✅', label: '✅' }, { value: '👉', label: '👉' }, { value: '- [ ]', label: '- [ ] Markdown task' }, { value: 'custom', label: 'Custom' }]) },
      { key: 'custom', label: 'Custom bullet', type: 'text', default: '»', width: 'sm', showIf: (v) => v.b === 'custom' },
      { key: 'split', label: 'Make items from', type: 'select', options: [{ value: 'lines', label: 'Each line' }, { value: 'commas', label: 'Commas' }, { value: 'sentences', label: 'Sentences' }] },
      { key: 'strip', label: 'Replace existing bullets', type: 'checkbox', default: true },
      { key: 'indent', label: 'Keep indentation (sub-items)', type: 'checkbox', default: true },
      { key: 'gap', label: 'Blank line between items', type: 'checkbox' },
      { key: 'cap', label: 'Capitalize each item', type: 'checkbox' },
    ],
    transform: (s, o) => {
      const b = o.b === 'custom' ? o.custom : o.b;
      let l = o.split === 'commas' ? s.split(/[,\n]/).map((x) => x.trim()) : o.split === 'sentences' ? sentenceSpans(s).map((x) => x.text.replace(/\s+/g, ' ')) : linesOf(s);
      l = l.filter((x) => x.trim());
      const strip = bulletStripper(l);
      return l
        .map((x) => {
          const t = o.strip ? strip(x) : x;
          let body = t.trim();
          if (o.cap) body = body.charAt(0).toUpperCase() + body.slice(1);
          return (o.indent ? /^\s*/.exec(x)![0] : '') + b + ' ' + body;
        })
        .join(o.gap ? '\n\n' : '\n');
    },
    stats: (_i, o) => [{ label: 'Bullets', value: linesOf(o).filter((x) => x.trim()).length }],
    downloadName: 'bullets.txt',
  }),
  'add-prefix-suffix': textTool({
    initial: 'photo-one\nphoto-two\nphoto-three',
    options: [
      { key: 'mode', label: 'Action', type: 'segmented', options: [{ value: 'add', label: 'Add' }, { value: 'remove', label: 'Remove' }] },
      { key: 'pre', label: 'Prefix (start)', type: 'text', default: '{n}_', mono: true },
      { key: 'post', label: 'Suffix (end)', type: 'text', default: '.jpg', mono: true, hint: '{n} inserts the line number. \\t is a tab.' },
      { key: 'by', label: 'Apply to', type: 'select', options: [{ value: 'line', label: 'Each line' }, { value: 'word', label: 'Each word' }] },
      { key: 'skip', label: 'Skip empty lines', type: 'checkbox', default: true },
    ],
    transform: (s, o) => {
      const pre = unescapeSep(o.pre);
      const post = unescapeSep(o.post);
      let n = 0;
      const fix = (x: string) => {
        if (o.skip && !x.trim()) return x;
        n++;
        const p = pre.replace(/\{n\}/g, String(n));
        const q = post.replace(/\{n\}/g, String(n));
        if (o.mode === 'add') return p + x + q;
        let t = x;
        if (p && t.startsWith(p)) t = t.slice(p.length);
        if (q && t.endsWith(q)) t = t.slice(0, -q.length);
        return t;
      };
      return o.by === 'word' ? s.replace(/\S+/g, fix) : linesOf(s).map(fix).join('\n');
    },
    stats: lineStats,
    downloadName: 'lines.txt',
  }),
  'text-wrap': textTool({
    initial: 'Long lines are hard to read in plain-text emails, commit messages and code comments. This tool breaks them at a fixed width without cutting words in half.\n\nSeparate paragraphs stay separate.',
    mono: true,
    options: [
      { key: 'width', label: 'Characters per line', type: 'range', min: 20, max: 160, default: 60 },
      { key: 'mode', label: 'Existing line breaks', type: 'select', options: [{ value: 'para', label: 'Re-flow, keep paragraphs' }, { value: 'keep', label: 'Keep every line break' }] },
      { key: 'breakLong', label: 'Break words longer than the line', type: 'checkbox' },
      { key: 'indent', label: 'First line indent', type: 'number', default: 0, min: 0, max: 20, width: 'sm' },
      { key: 'hang', label: 'Other lines indent', type: 'number', default: 0, min: 0, max: 20, width: 'sm' },
      { key: 'prefix', label: 'Start each line with', type: 'text', default: '', placeholder: 'e.g. "> " or "// "', mono: true, width: 'sm' },
    ],
    transform: (s, o) => {
      const pre = o.prefix ?? '';
      const width = Math.max(1, o.width - [...pre].length);
      const ind = ' '.repeat(Math.min(intOr(o.indent, 0, 0, 20), width - 1));
      const hang = ' '.repeat(Math.min(intOr(o.hang, 0, 0, 20), width - 1));
      const t = s.replace(/\r\n?/g, '\n');
      const blocks = o.mode === 'keep' ? t.split('\n') : t.split(/\n[ \t]*\n/);
      const r = blocks.map((b) => wrapText(b, width, o.breakLong, ind, hang)).join(o.mode === 'keep' ? '\n' : '\n\n');
      return pre ? r.split('\n').map((l) => (pre + l).trimEnd()).join('\n') : r;
    },
    stats: (_i, o) => [
      { label: 'Lines', value: o ? linesOf(o).length : 0 },
      { label: 'Longest line', value: Math.max(0, ...linesOf(o).map((l) => graphemesOf(l).length)) },
    ],
    downloadName: 'wrapped.txt',
  }),
  'text-truncate': textTool({
    initial: 'Shorten a long product description, page title or social post to an exact length without cutting a word in half.\nEach line can be shortened on its own.',
    options: [
      { key: 'n', label: 'Maximum length', type: 'number', default: 60, min: 0, step: 1, width: 'sm' },
      { key: 'unit', label: 'Count in', type: 'segmented', options: [{ value: 'chars', label: 'Characters' }, { value: 'words', label: 'Words' }, { value: 'sentences', label: 'Sentences' }] },
      { key: 'where', label: 'Cut from the', type: 'select', options: [{ value: 'end', label: 'End' }, { value: 'middle', label: 'Middle' }, { value: 'start', label: 'Start' }], showIf: (v) => v.unit !== 'sentences' },
      { key: 'end', label: 'Add', type: 'text', default: '…', width: 'sm', showIf: (v) => v.unit !== 'sentences' },
      { key: 'whole', label: 'Do not cut words', type: 'checkbox', default: true, showIf: (v) => v.unit === 'chars' && v.where === 'end' },
      { key: 'count', label: 'Include the added text in the length', type: 'checkbox', default: true, showIf: (v) => v.unit === 'chars' },
      { key: 'per', label: 'Shorten each line separately', type: 'checkbox', default: true },
    ],
    transform: (s, o) => (o.per ? linesOf(s).map((l) => truncate(l, o)).join('\n') : truncate(s, o)),
    stats: charStats,
    downloadName: 'shortened.txt',
  }),
  'remove-accents': textTool({
    initial: 'Crème brûlée, São Paulo, Łódź, Straße, Ærø, naïve façade',
    options: [
      { key: 'special', label: 'Convert letters such as ß, æ, ø, ł', type: 'checkbox', default: true },
      { key: 'german', label: 'German style (ä → ae, ö → oe, ü → ue)', type: 'checkbox' },
      { key: 'all', label: 'Also Greek, Cyrillic and other alphabets', type: 'checkbox' },
    ],
    transform: removeAccents,
    stats: (i, o) => {
      const left = [...new Set([...o].filter((c) => c.charCodeAt(0) > 127))];
      return [{ label: 'Accented letters found', value: [...i.normalize('NFC')].filter((c) => /[\u0300-\u036f]/.test(c.normalize('NFD')) || SPECIAL[c]).length }, { label: 'Non-ASCII characters left', value: left.length ? left.slice(0, 12).join(' ') : 'None' }];
    },
    downloadName: 'no-accents.txt',
  }),
  'remove-punctuation': textTool({
    initial: 'Hello, world! It\'s a well-known fact (isn\'t it?) that "quotes", commas & dots add up... $5 + $10 = $15.',
    options: [
      { key: 'with', label: 'Replace with', type: 'segmented', options: [{ value: '', label: 'Nothing' }, { value: ' ', label: 'Space' }] },
      { key: 'apos', label: "Keep apostrophes in words (it's)", type: 'checkbox', default: true },
      { key: 'hyph', label: 'Keep hyphens in words (well-known)', type: 'checkbox', default: true },
      { key: 'dec', label: 'Keep points and commas in numbers (3.14)', type: 'checkbox', default: true },
      { key: 'sym', label: 'Remove symbols too ($ + = < >)', type: 'checkbox' },
      { key: 'keep', label: 'Always keep', type: 'text', placeholder: 'e.g. . ? @', mono: true, width: 'sm' },
      { key: 'tidy', label: 'Clean up extra spaces', type: 'checkbox', default: true },
    ],
    transform: (s, o) => {
      const keep = new Set([...String(o.keep ?? '')].filter((c) => c.trim()));
      const isWord = (c?: string) => !!c && /[\p{L}\p{N}\p{M}]/u.test(c);
      const ch = [...s];
      const r = ch
        .map((c, i) => {
          if (!(o.sym ? /[\p{P}\p{S}]/u : /\p{P}/u).test(c) || keep.has(c)) return c;
          const mid = isWord(ch[i - 1]) && isWord(ch[i + 1]);
          if (o.apos && mid && /['’]/.test(c)) return c;
          if (o.hyph && mid && /[-‐‑]/.test(c)) return c;
          if (o.dec && /[.,]/.test(c) && /\d/.test(ch[i - 1] ?? '') && /\d/.test(ch[i + 1] ?? '')) return c;
          return o.with;
        })
        .join('');
      return o.tidy ? r.replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+|[ \t]+$/gm, '') : r;
    },
    stats: charStats,
    downloadName: 'no-punctuation.txt',
  }),
  'remove-numbers': textTool({
    initial: '1. Order #4521 has 3 items for 1,299.50 rupees\n2. Room B12 on floor 4 is free',
    options: [
      { key: 'mode', label: 'Remove', type: 'select', options: [{ value: 'whole', label: 'Whole numbers only (keeps B12)' }, { value: 'digits', label: 'Every digit' }, { value: 'words', label: 'Any word that contains a digit' }, { value: 'lead', label: 'Only numbering at the start of lines' }] },
      { key: 'tidy', label: 'Clean up extra spaces', type: 'checkbox', default: true },
    ],
    transform: (s, o) => {
      const r = NUM_MODES[o.mode](s);
      return o.tidy ? tidy(r) : r;
    },
    stats: charStats,
    downloadName: 'no-numbers.txt',
  }),
  'remove-emojis': textTool({
    initial: 'Great job team! 🎉🎉 See you at 5️⃣ pm 👩‍💻 in 🇮🇳 India ❤️ © 2026',
    options: [
      { key: 'rep', label: 'Replace each emoji with', type: 'text', default: '', placeholder: 'nothing', width: 'sm' },
      { key: 'sym', label: 'Keep text symbols (© ® ™ ↔)', type: 'checkbox', default: true },
      { key: 'tidy', label: 'Clean up extra spaces', type: 'checkbox', default: true },
    ],
    transform: (s, o) => {
      const r = s.replace(EMOJI_RE, (m) => (o.sym && TEXT_SYMBOL.test(m) ? m : (o.rep ?? ''))).replace(/(?<=^|\s)\uFE0F/g, '');
      return o.tidy ? tidy(r) : r;
    },
    stats: (i, _out, o) => [{ label: 'Emojis removed', value: (i.match(EMOJI_RE) ?? []).filter((m) => !(o.sym && TEXT_SYMBOL.test(m))).length, big: true }],
    downloadName: 'no-emojis.txt',
  }),
  'remove-line-breaks': textTool({
    initial: 'Text copied from a PDF often has a line\nbreak at the end of every line, and some-\ntimes even hyphen-\nated words.\n\nThis is a second paragraph\nthat should stay separate.',
    options: [
      { key: 'para', label: 'Keep paragraphs', type: 'checkbox', default: true },
      { key: 'hyph', label: 'Join words split by a hyphen', type: 'checkbox', default: true },
      { key: 'rep', label: 'Replace breaks with', type: 'select', options: [{ value: ' ', label: 'Space' }, { value: '', label: 'Nothing' }, { value: ', ', label: 'Comma' }, { value: 'custom', label: 'Custom' }] },
      { key: 'custom', label: 'Custom', type: 'text', default: ' | ', width: 'sm', mono: true, showIf: (v) => v.rep === 'custom' },
    ],
    transform: (s, o) => {
      const rep = o.rep === 'custom' ? o.custom : o.rep;
      let t = s.replace(/\r\n?|[\u2028\u0085\v\f]/g, '\n').replace(/\u2029/g, '\n\n');
      if (o.hyph) t = t.replace(/(\p{L})[-\u00ad]\n[ \t]*(\p{Ll})/gu, '$1$2');
      const join = (b: string) => b.split('\n').map((l) => l.trim()).filter(Boolean).join(rep);
      return o.para ? t.split(/\n[ \t]*\n+/).map(join).filter(Boolean).join('\n\n') : join(t);
    },
    stats: lineStats,
    downloadName: 'no-line-breaks.txt',
  }),
  'split-text': checkTool({
    sample: 'red, green, blue, yellow, purple, orange',
    options: [
      { key: 'by', label: 'Split by', type: 'select', options: [{ value: 'sep', label: 'Separator' }, { value: 'chars', label: 'Number of characters' }, { value: 'words', label: 'Number of words' }, { value: 'lines', label: 'Number of lines' }, { value: 'equal', label: 'Equal parts' }, { value: 'regex', label: 'Regular expression' }] },
      { key: 'sep', label: 'Separator (\\n = new line, \\t = tab)', type: 'text', default: ',', mono: true, width: 'sm', showIf: (v) => v.by === 'sep' || v.by === 'regex' },
      { key: 'n', label: 'Size / number of parts', type: 'number', default: 20, min: 1, step: 1, width: 'sm', showIf: (v) => v.by !== 'sep' && v.by !== 'regex' },
      { key: 'whole', label: 'Do not cut words', type: 'checkbox', default: true, showIf: (v) => v.by === 'chars' },
      { key: 'trim', label: 'Trim parts and drop empty ones', type: 'checkbox', default: true },
    ],
    outputLabel: 'Parts',
    render: (s, o) => {
      const parts = splitParts(s.replace(/\r\n?/g, '\n'), o);
      const pad = String(parts.length).length;
      const shown = parts.slice(0, 200);
      return [
        row(
          h('strong', null, plural(parts.length, 'part')),
          copyButton(() => parts.join('\n'), 'Copy all (one per line)'),
          downloadButton('Text file', () => parts.join('\n\n'), 'split-text.txt'),
          button('ZIP of parts', {
            size: 'sm',
            icon: 'file-archive',
            onClick: () => {
              if (parts.length > 5000) return toast('Too many parts for a ZIP (limit 5,000)', 'error');
              void downloadZip(parts.map((p, i) => ({ name: `part-${String(i + 1).padStart(pad, '0')}.txt`, data: p })), 'split-text.zip');
            },
          }),
        ),
        h(
          'div',
          { class: 'tk-col', style: 'gap:8px;max-height:520px;overflow:auto' },
          shown.map((p, i) =>
            h(
              'div',
              { style: 'display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border:1px solid var(--border);border-radius:var(--radius)' },
              h('span', { style: 'color:var(--text-3);font-variant-numeric:tabular-nums;min-width:26px' }, i + 1),
              h('div', { style: 'flex:1;min-width:0;white-space:pre-wrap;overflow-wrap:anywhere' }, p, h('div', { class: 'tk-hint' }, plural(graphemesOf(p).length, 'character'))),
              copyButton(() => p, ''),
            ),
          ),
          parts.length > 200 ? h('div', { class: 'tk-hint' }, `Showing the first 200 of ${fmt(parts.length)} parts. Downloads contain all of them.`) : null,
        ),
      ];
    },
  }),
  'merge-text-lines': mergeLines,
  'join-lines-pairs': textTool({
    initial: 'Name\nAsha\nCity\nPune\nPhone\n98200 00000',
    options: [
      { key: 'n', label: 'Join every', type: 'number', default: 2, min: 2, step: 1, width: 'sm', hint: 'lines into one' },
      { key: 'sep', label: 'Join with (\\t = tab)', type: 'text', default: ': ', mono: true, width: 'sm' },
      { key: 'blank', label: 'Ignore empty lines', type: 'checkbox', default: true },
      { key: 'trim', label: 'Trim spaces', type: 'checkbox', default: true },
    ],
    transform: (s, o) => {
      if (!Number.isFinite(o.n) || o.n < 1) throw new Error('Enter how many lines to join (2 or more).');
      let l = linesOf(s);
      if (o.trim) l = l.map((x) => x.trim());
      if (o.blank) l = l.filter((x) => x.trim());
      const n = Math.floor(o.n);
      const out: string[] = [];
      for (let i = 0; i < l.length; i += n) out.push(l.slice(i, i + n).join(unescapeSep(o.sep)));
      return out.join('\n');
    },
    stats: lineStats,
    downloadName: 'joined-lines.txt',
  }),
  'compare-lists': compareLists,
  'random-line-picker': randomLine,
  'alphabetize-names': textTool({
    initial: 'Ravi Kumar\nDr. Asha Rao\nLudwig van Beethoven\nMartin Luther King Jr.\nIyer, Meera\nZoya Khan\nAditya Kumar',
    placeholder: 'One name per line',
    options: [
      { key: 'by', label: 'Sort by', type: 'segmented', options: [{ value: 'last', label: 'Last name' }, { value: 'first', label: 'First name' }] },
      { key: 'fmt', label: 'Write names as', type: 'select', options: [{ value: 'same', label: 'As entered' }, { value: 'fl', label: 'First Last' }, { value: 'lf', label: 'Last, First' }, { value: 'LF', label: 'LAST, First' }] },
      { key: 'particles', label: 'Keep "van", "de", "bin" with the last name', type: 'checkbox', default: true },
      { key: 'title', label: 'Drop titles (Dr., Mr.)', type: 'checkbox', showIf: (v) => v.fmt !== 'same' },
      { key: 'desc', label: 'Z to A', type: 'checkbox' },
      { key: 'dedupe', label: 'Remove duplicates', type: 'checkbox' },
      { key: 'letters', label: 'Add letter headings', type: 'checkbox' },
    ],
    transform: (s, o) => {
      let names = linesOf(s).filter((l) => l.trim()).map((l) => parseName(l, o.particles));
      if (o.dedupe) {
        const seen = new Set<string>();
        names = names.filter((n) => { const k = `${n.first}|${n.last}|${n.suffix}`.toLowerCase(); return seen.has(k) ? false : (seen.add(k), true); });
      }
      const c = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });
      const key = (n: Name) => (o.by === 'last' ? [n.last, n.first] : [n.first || n.last, n.last]);
      names.sort((a, b) => { const x = key(a); const y = key(b); return (c.compare(x[0], y[0]) || c.compare(x[1], y[1])) * (o.desc ? -1 : 1); });
      let head = '';
      return names
        .flatMap((n) => {
          const t = !o.title && n.title ? n.title : '';
          const suf = n.suffix ? ' ' + n.suffix : '';
          const text =
            o.fmt === 'same' ? n.raw
            : o.fmt === 'fl' ? [t, n.first, n.last].filter(Boolean).join(' ') + suf
            : (o.fmt === 'LF' ? n.last.toUpperCase() : n.last) + (n.first || t || suf ? ', ' + [t, n.first].filter(Boolean).join(' ') + suf : '');
          const L = (key(n)[0][0] ?? '').normalize('NFD')[0]?.toUpperCase() ?? '';
          if (!o.letters || L === head) return [text];
          const r = [...(head ? [''] : []), L, text];
          head = L;
          return r;
        })
        .join('\n');
    },
    stats: (i) => [{ label: 'Names', value: linesOf(i).filter((l) => l.trim()).length }],
    downloadName: 'names-sorted.txt',
  }),
});
