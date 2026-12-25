// Regex tester: live highlighting, match & group table, replace, token explanation, code snippets.
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  input,
  select,
  button,
  tabs,
  notice,
  setChildren,
  copyButton,
  debounce,
  table,
  textarea,
  badge,
  persisted,
  field,
  type Child,
} from '../../lib/ui';
import { ensureStyles, injectStyle, editorKeys } from './_dev';
import { RegexRunner, explainRegex, FLAG_INFO, type RunResult } from './_regex';
import { PATTERNS, REGEX_CATEGORIES } from './_regex-data';

export const HL_CSS = `.dv-hl{position:relative;border:1px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface)}
.dv-hl:focus-within{border-color:var(--accent);box-shadow:var(--ring)}
.dv-hl-back,.dv-hl-ta{font-family:var(--mono);font-size:14px;line-height:1.7;padding:12px 14px;white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal;letter-spacing:0;tab-size:4;margin:0;border:0;box-sizing:border-box;font-variant-ligatures:none}
.dv-hl-back{position:absolute;inset:0;color:transparent;pointer-events:none;overflow:hidden;border-radius:inherit}
.dv-hl-ta{position:relative;display:block;width:100%;min-height:170px;background:transparent;color:var(--text);resize:none;outline:none;overflow:hidden;caret-color:var(--text)}
.dv-hl-back mark{color:transparent;background:color-mix(in srgb,var(--accent) 30%,transparent);border-radius:3px;box-shadow:0 0 0 1px color-mix(in srgb,var(--accent) 45%,transparent)}
.dv-hl-back mark.alt{background:color-mix(in srgb,#0ea5e9 30%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,#0ea5e9 50%,transparent)}
.dv-hl-back mark.zero{display:inline-block;width:2px;height:1.2em;vertical-align:text-bottom;margin-right:-2px;background:var(--danger);box-shadow:none}
/* iPhones zoom the page when a smaller text box is tapped. Layers that must line up change together. */
@supports (-webkit-touch-callout:none){.dv-hl-back,.dv-hl-ta{font-size:16px !important}}
.dv-re-row{display:flex;align-items:center;gap:0;border:1px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface);padding:0 10px}
.dv-re-row:focus-within{border-color:var(--accent);box-shadow:var(--ring)}
.dv-re-row .slash{font-family:var(--mono);font-size:18px;color:var(--text-3);-webkit-user-select:none;user-select:none}
.dv-re-row input{border:0!important;box-shadow:none!important;background:transparent!important;font-family:var(--mono);font-size:16px;padding:11px 6px;flex:1;min-width:0;outline:none;color:var(--text)}
.dv-re-row .fl{font-family:var(--mono);font-size:16px;color:var(--accent);min-width:1ch}
.dv-flags{display:flex;flex-wrap:wrap;gap:6px}
.dv-flags .dv-chip{font-family:var(--mono)}
.dv-explain{display:flex;flex-direction:column;gap:2px}
.dv-explain .it{display:flex;gap:10px;align-items:baseline;padding:4px 0;border-bottom:1px dashed var(--border)}
.dv-explain .it:last-child{border-bottom:0}
.dv-explain code{font-family:var(--mono);font-size:12.5px;background:var(--surface-3);padding:1px 6px;border-radius:5px;white-space:pre-wrap;word-break:break-all;flex:0 0 auto;max-width:45%}
.dv-explain .it.group code{background:var(--accent-soft);color:var(--accent)}
.dv-explain .it.quant code{background:var(--warning-soft);color:var(--warning)}
.dv-explain .it.anchor code,.dv-explain .it.escape code{background:var(--info-soft);color:var(--info)}
.dv-explain .it.class code{background:var(--success-soft);color:var(--success)}
.dv-explain .d{font-size:13.5px;color:var(--text-2)}`;

/** Text editor with a highlight layer underneath. */
export function highlightEditor(initial: string, onInput: () => void) {
  const back = h('div', { class: 'dv-hl-back', 'aria-hidden': 'true' });
  const ta = h('textarea', { class: 'dv-hl-ta', spellcheck: false, 'aria-label': 'Test string' });
  ta.value = initial;
  const wrap = h('div', { class: 'dv-hl' }, back, ta);
  const fit = () => {
    ta.style.height = 'auto';
    ta.style.height = Math.max(170, ta.scrollHeight) + 'px';
  };
  ta.addEventListener('input', () => {
    fit();
    onInput();
  });
  new ResizeObserver(() => fit()).observe(wrap);
  function paint(ranges: { start: number; end: number }[]) {
    const text = ta.value;
    const nodes: Child[] = [];
    let pos = 0;
    let n = 0;
    for (const r of ranges) {
      if (r.start < pos) continue;
      if (r.start > pos) nodes.push(text.slice(pos, r.start));
      if (r.end === r.start) nodes.push(h('mark', { class: 'zero' }));
      else nodes.push(h('mark', { class: n % 2 ? 'alt' : '' }, text.slice(r.start, r.end)));
      n++;
      pos = r.end;
      if (nodes.length > 20000) break;
    }
    nodes.push(text.slice(pos) + '\u200b');
    setChildren(back, nodes);
  }
  requestAnimationFrame(fit);
  return { el: wrap, ta, paint, fit };
}

function jsLiteral(src: string, flags: string) {
  return `/${src.replace(/(^|[^\\])\//g, '$1\\/')}/${flags}`;
}

function codeSnippets(src: string, flags: string): [string, string][] {
  const lit = jsLiteral(src, flags);
  const pyFlags = [flags.includes('i') && 're.IGNORECASE', flags.includes('m') && 're.MULTILINE', flags.includes('s') && 're.DOTALL'].filter(Boolean).join(' | ');
  const pySrc = src.replace(/\(\?<([A-Za-z_]\w*)>/g, '(?P<$1>').replace(/\\k<([A-Za-z_]\w*)>/g, '(?P=$1)');
  const javaStr = JSON.stringify(src);
  const phpDelim = '~';
  const phpFlags = flags.replace(/[gdyv]/g, '') + (flags.includes('u') ? '' : '');
  return [
    ['JavaScript', `const re = ${lit};\n${flags.includes('g') ? 'const matches = [...text.matchAll(re)];' : 'const match = text.match(re);'}`],
    ['Python', `import re\npattern = re.compile(r${JSON.stringify(pySrc).replace(/\\\\/g, '\\')}${pyFlags ? ', ' + pyFlags : ''})\n${flags.includes('g') ? 'matches = pattern.findall(text)' : 'match = pattern.search(text)'}`],
    ['PHP', `preg_match${flags.includes('g') ? '_all' : ''}('${phpDelim}${src.replace(/~/g, '\\~').replace(/'/g, "\\'")}${phpDelim}${phpFlags}', $text, $matches);`],
    ['Java', `Pattern p = Pattern.compile(${javaStr}${flags.includes('i') || flags.includes('m') || flags.includes('s') ? ', ' + [flags.includes('i') && 'Pattern.CASE_INSENSITIVE', flags.includes('m') && 'Pattern.MULTILINE', flags.includes('s') && 'Pattern.DOTALL'].filter(Boolean).join(' | ') : ''});\nMatcher m = p.matcher(text);`],
    ['Go', `re := regexp.MustCompile(\`${flags.match(/[ims]/g) ? '(?' + flags.match(/[ims]/g)!.join('') + ')' : ''}${src}\`)\nmatches := re.FindAllString(text, -1) // RE2: no lookarounds or backreferences`],
  ];
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles();
  injectStyle('dv-regex', HL_CSS);
  const store = persisted('regex-tester', {
    src: '(?<user>[\\w.+-]+)@(?<domain>[\\w-]+(?:\\.[\\w-]+)+)',
    flags: 'gi',
    text: 'Contact us at hello@tuloza.dev or sales@example.co.in.\nInvalid: john@ and @nobody.com\nSupport: Support.Team+help@Example.org',
    repl: '$<user> [at] $<domain>',
  });
  let state = { ...store.get() };
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.has('re')) {
    state = { ...state, src: hash.get('re') ?? '', flags: hash.get('flags') ?? '', text: hash.get('text') ?? state.text };
    history.replaceState(null, '', location.pathname);
  }

  const runner = new RegexRunner(2000);
  ctx.signal.addEventListener('abort', () => runner.dispose());

  const srcIn = h('input', { type: 'text', spellcheck: false, 'aria-label': 'Regular expression', placeholder: 'Type a pattern, e.g. \\d{3}-\\d{4}', autocomplete: 'off' });
  srcIn.value = state.src;
  const flagShow = h('span', { class: 'fl' });
  const flagBtns = new Map<string, HTMLButtonElement>();
  const flagsBox = h('div', { class: 'dv-flags' });
  let flags = state.flags;
  for (const [f, info] of FLAG_INFO) {
    const b = h('button', { type: 'button', class: 'dv-chip', title: info, 'aria-pressed': 'false', onClick: () => toggleFlag(f) }, h('strong', null, f), h('span', { class: 'dv-count', style: 'font-family:var(--font)' }, info.split(':')[0]));
    flagBtns.set(f, b);
    flagsBox.append(b);
  }
  function toggleFlag(f: string) {
    if (flags.includes(f)) flags = flags.replace(f, '');
    else {
      flags += f;
      if (f === 'u') flags = flags.replace('v', '');
      if (f === 'v') flags = flags.replace('u', '');
    }
    flags = 'dgimsuvy'.split('').filter((x) => flags.includes(x)).join('');
    syncFlags();
    schedule();
  }
  function syncFlags() {
    flagShow.textContent = flags;
    for (const [f, b] of flagBtns) b.setAttribute('aria-pressed', String(flags.includes(f)));
  }

  const loadSel = select(
    [{ value: '', label: 'Load a common pattern…' }, ...REGEX_CATEGORIES.flatMap((c) => PATTERNS.filter((p) => p.cat === c).map((p) => ({ value: p.id, label: p.name, group: c })))],
    {
      value: '',
      onChange: (id) => {
        const p = PATTERNS.find((x) => x.id === id);
        loadSel.value = '';
        if (!p) return;
        srcIn.value = p.pattern;
        const anchored = p.pattern.startsWith('^') && !p.flags.includes('g');
        flags = anchored ? p.flags.replace('g', '') + 'gm' : p.flags.includes('g') ? p.flags : p.flags + 'g';
        flags = 'dgimsuvy'.split('').filter((x) => flags.includes(x)).join('');
        editor.ta.value = [...p.match, ...p.nomatch].join('\n');
        editor.fit();
        syncFlags();
        schedule();
      },
    },
  );

  loadSel.style.width = 'auto';
  loadSel.style.maxWidth = '240px';
  const err = h('div');
  const summary = h('div', { class: 'dv-flex' });
  const editor = highlightEditor(state.text, () => schedule());
  const details = h('div');
  const replIn = input({ mono: true, value: state.repl, placeholder: 'Replacement, e.g. $1 or $<name>', onInput: () => schedule() });
  const replOut = textarea({ rows: 8, readonly: true, mono: true });
  const explainBox = h('div', { class: 'dv-explain' });
  const codeBox = h('div', { class: 'tk-col' });

  let last: RunResult | null = null;
  let seq = 0;
  async function run() {
    const my = ++seq;
    const src = srcIn.value;
    const text = editor.ta.value;
    store.set({ src, flags, text: text.length < 20000 ? text : state.text, repl: replIn.value });
    renderExplain(src);
    renderCode(src);
    if (!src) {
      setChildren(err);
      editor.paint([]);
      setChildren(summary, h('span', { class: 'tk-hint' }, 'Enter a pattern to start matching.'));
      setChildren(details);
      replOut.value = text;
      return;
    }
    const r = await runner.run(src, flags, text, { mode: 'replace', replace: replIn.value, max: 5000 });
    if (my !== seq || r.error === 'superseded') return;
    last = r;
    if (!r.ok) {
      setChildren(err, notice(r.error ?? 'Invalid pattern', 'error'));
      editor.paint([]);
      setChildren(summary, badge('Error', 'bad'));
      setChildren(details);
      replOut.value = '';
      return;
    }
    setChildren(err);
    editor.paint(r.matches.map((m) => ({ start: m.index, end: m.index + m.text.length })));
    const groupCount = r.matches[0]?.groups.length ?? 0;
    setChildren(
      summary,
      badge(r.matches.length ? `${r.matches.length}${r.truncated ? '+' : ''} match${r.matches.length === 1 ? '' : 'es'}` : 'No match', r.matches.length ? 'ok' : 'warn'),
      groupCount ? badge(`${groupCount} group${groupCount === 1 ? '' : 's'}`) : null,
      h('span', { class: 'tk-hint' }, `${r.ms < 1 ? '<1' : Math.round(r.ms)} ms`),
      !flags.includes('g') && r.matches.length ? h('span', { class: 'tk-hint' }, 'Only the first match is shown. Turn on the g flag to find all.') : null,
    );
    renderDetails(r);
    replOut.value = r.replaced ?? '';
  }
  const schedule = debounce(() => void run(), 90);

  function renderDetails(r: RunResult) {
    if (!r.matches.length) return setChildren(details, h('div', { class: 'tk-hint' }, 'No matches in the test string.'));
    const names = r.matches[0].named ? Object.keys(r.matches[0].named) : [];
    const nGroups = r.matches[0].groups.length;
    const headers = ['#', 'Match', 'Position', ...Array.from({ length: nGroups }, (_, i) => {
      const nm = names.length ? findName(r, i) : null;
      return nm ? `Group ${i + 1} (${nm})` : `Group ${i + 1}`;
    })];
    const show = (v: string | undefined) => (v === undefined ? h('span', { class: 'dv-muted' }, 'undefined') : h('code', { style: 'white-space:pre-wrap;word-break:break-all' }, v === '' ? '""' : v));
    const rows = r.matches.slice(0, 500).map((m, i) => [String(i + 1), show(m.text), `${m.index}–${m.index + m.text.length}`, ...m.groups.map(show)]);
    setChildren(details, table(headers, rows), r.matches.length > 500 ? h('div', { class: 'tk-hint' }, `Showing 500 of ${r.matches.length} matches.`) : null);
  }
  function findName(r: RunResult, idx: number): string | null {
    // Map group index to name using the indices/values of the first match.
    const m = r.matches[0];
    if (!m.named) return null;
    const src = srcIn.value;
    let n = 0;
    const re = /\\.|\[(?:\\.|[^\]])*\]|\((\?<([A-Za-z_$][\w$]*)>|\?)?/g;
    let mm: RegExpExecArray | null;
    while ((mm = re.exec(src))) {
      if (mm[0].startsWith('(')) {
        if (mm[1] === '?') continue;
        if (n === idx) return mm[2] ?? null;
        n++;
      }
    }
    return null;
  }

  function renderExplain(src: string) {
    if (!src) return setChildren(explainBox, h('div', { class: 'tk-hint' }, 'The explanation of each token appears here.'));
    const items = explainRegex(src, flags);
    setChildren(
      explainBox,
      items.slice(0, 400).map((it) =>
        h('div', { class: `it ${it.kind}`, style: `padding-left:${it.depth * 18}px` }, h('code', null, it.token), h('span', { class: 'd' }, it.desc)),
      ),
      flags ? h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Flags: ' + flags.split('').map((f) => FLAG_INFO.find(([k]) => k === f)?.[1] ?? f).join('; ')) : null,
    );
  }
  function renderCode(src: string) {
    setChildren(
      codeBox,
      codeSnippets(src, flags).map(([lang, code]) =>
        h('div', { class: 'tk-col', style: 'gap:6px' }, h('div', { class: 'dv-flex', style: 'justify-content:space-between' }, h('strong', null, lang), copyButton(() => code)), h('pre', { class: 'tk-code' }, code)),
      ),
      h('p', { class: 'tk-hint', style: 'margin:0' }, 'Regex flavours differ: lookbehind, named groups and \\p{…} are not available everywhere. Test in your target language.'),
    );
  }

  const cheat = table(
    ['Token', 'Meaning'],
    [
      ['.', 'Any character except newline'],
      ['\\d \\w \\s', 'Digit, word character, whitespace (uppercase = negated)'],
      ['[abc] [^abc] [a-z]', 'Character class, negated class, range'],
      ['^ $', 'Start / end of text (or line with m)'],
      ['\\b', 'Word boundary'],
      ['* + ?', '0 or more, 1 or more, optional'],
      ['{n} {n,} {n,m}', 'Exactly n, n or more, between n and m'],
      ['*? +? ??', 'Lazy versions (match as little as possible)'],
      ['(…) (?:…)', 'Capturing / non-capturing group'],
      ['(?<name>…)', 'Named group (use $<name> in replacements)'],
      ['a|b', 'Alternation: a or b'],
      ['(?=…) (?!…)', 'Lookahead / negative lookahead'],
      ['(?<=…) (?<!…)', 'Lookbehind / negative lookbehind'],
      ['\\1 \\k<name>', 'Backreference to a group'],
      ['\\p{L} \\p{N}', 'Unicode letter / number (needs u flag)'],
      ['$1 $<name> $& $$', 'Replacement: group, named group, whole match, literal $'],
    ].map(([a, b]) => [h('code', null, a), b]),
  );

  const views: Record<string, HTMLElement> = {
    matches: details,
    replace: h('div', { class: 'tk-col' }, field('Replace with', replIn, 'Use $1, $2… for groups, $<name> for named groups, $& for the whole match. Without the g flag only the first match is replaced.'), h('div', { class: 'dv-flex', style: 'justify-content:space-between' }, h('strong', null, 'Result'), copyButton(() => replOut.value)), replOut),
    explain: explainBox,
    code: codeBox,
    cheat,
  };
  const viewBox = h('div');
  const tabBar = tabs(
    [
      { id: 'matches', label: 'Match details' },
      { id: 'replace', label: 'Replace' },
      { id: 'explain', label: 'Explanation' },
      { id: 'code', label: 'Code' },
      { id: 'cheat', label: 'Cheat sheet' },
    ],
    { value: 'matches', onChange: (id) => setChildren(viewBox, views[id]) },
  );
  setChildren(viewBox, views.matches);

  srcIn.addEventListener('input', () => schedule());
  editorKeys(editor.ta);
  root.append(
    stack(
      panel(
        { title: 'Regular expression', actions: [loadSel, copyButton(() => jsLiteral(srcIn.value, flags), 'Copy /re/')] },
        h('div', { class: 'dv-re-row' }, h('span', { class: 'slash' }, '/'), srcIn, h('span', { class: 'slash' }, '/'), flagShow),
        h('div', { style: 'margin-top:10px' }, flagsBox),
        err,
      ),
      panel({ title: 'Test string', actions: [summary] }, editor.el),
      panel(null, tabBar, h('div', { style: 'margin-top:12px' }, viewBox)),
    ),
  );
  syncFlags();
  void run();
};

export default mount;
