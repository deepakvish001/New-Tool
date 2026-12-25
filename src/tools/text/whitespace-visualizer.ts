// Whitespace Visualizer: make spaces, tabs, line endings and invisible characters visible, then clean them.
import type { ToolMount } from '../types';
import { h, stack, panel, button, textarea, checkbox, select, debounce, setChildren, table, copyText, toast, downloadText, readText, fmt } from '../../lib/ui';
import { injectCss, openTextButton } from '../data/_kit';
import { joinerNeeded } from './_text';

injectCss(
  'ws-vis',
  `
.wv{font-family:var(--mono);font-size:.88rem;line-height:1.7;white-space:pre-wrap;word-break:break-all;max-height:460px;overflow:auto;padding:12px 14px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface)}
.wv .sp{color:color-mix(in srgb,var(--text-3) 70%,transparent)}
.wv .tb{color:var(--info)}
.wv .nl{color:color-mix(in srgb,var(--text-3) 70%,transparent)}
.wv .cr{color:var(--warning)}
.wv .odd{background:color-mix(in srgb,var(--warning) 28%,transparent);color:var(--warning);border-radius:3px;font-size:.72rem;padding:0 3px;margin:0 1px;font-weight:700}
.wv .zw{background:color-mix(in srgb,var(--danger) 22%,transparent);color:var(--danger);border-radius:3px;font-size:.7rem;padding:0 3px;margin:0 1px;font-weight:700}
.wv .trail{background:color-mix(in srgb,var(--danger) 16%,transparent)}
.wv-legend{display:flex;flex-wrap:wrap;gap:14px;font-size:.78rem;color:var(--text-3)}
.wv-legend code{font-family:var(--mono);color:var(--text-2)}
`,
);

const NAMES: Record<number, string> = {
  0x09: 'Tab',
  0x20: 'Space',
  0x0a: 'Line feed (LF)',
  0x0d: 'Carriage return (CR)',
  0xa0: 'No-break space',
  0x1680: 'Ogham space',
  0x2000: 'En quad',
  0x2001: 'Em quad',
  0x2002: 'En space',
  0x2003: 'Em space',
  0x2004: 'Three-per-em space',
  0x2005: 'Four-per-em space',
  0x2006: 'Six-per-em space',
  0x2007: 'Figure space',
  0x2008: 'Punctuation space',
  0x2009: 'Thin space',
  0x200a: 'Hair space',
  0x200b: 'Zero width space',
  0x200c: 'Zero width non-joiner',
  0x200d: 'Zero width joiner',
  0x200e: 'Left-to-right mark',
  0x200f: 'Right-to-left mark',
  0x2028: 'Line separator',
  0x2029: 'Paragraph separator',
  0x202f: 'Narrow no-break space',
  0x205f: 'Medium math space',
  0x2060: 'Word joiner',
  0x3000: 'Ideographic space',
  0xfeff: 'Byte order mark / ZWNBSP',
  0x00ad: 'Soft hyphen',
  0x0b: 'Vertical tab',
  0x0c: 'Form feed',
  0x3164: 'Hangul filler',
  0x2800: 'Braille blank',
};
const ZW = new Set([0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x2060, 0xfeff, 0x00ad]);
const SAMPLE = 'Indented with\ttab and  two spaces   \r\nNo-break\u00a0space and zero\u200bwidth here.\nTrailing spaces →   \n\u3000Ideographic space at start';

const mount: ToolMount = (root, ctx) => {
  const ta = textarea({ rows: 8, mono: true, value: SAMPLE, wrap: false });
  const view = h('div', { class: 'wv', 'aria-label': 'Visualized text' });
  const counts = h('div');
  const trail = checkbox('Highlight trailing whitespace', { checked: true, onChange: () => run() });
  // cleaning
  const cTabs = select([{ value: 'keep', label: 'Keep tabs' }, { value: '2', label: 'Tabs → 2 spaces' }, { value: '4', label: 'Tabs → 4 spaces' }], { value: 'keep', onChange: () => run() });
  const cEol = select([{ value: 'keep', label: 'Keep line endings' }, { value: 'lf', label: 'Unix (LF)' }, { value: 'crlf', label: 'Windows (CRLF)' }], { value: 'lf', onChange: () => run() });
  const cTrail = checkbox('Remove trailing whitespace', { checked: true, onChange: () => run() });
  const cZw = checkbox('Remove zero-width characters', { checked: true, onChange: () => run() });
  const cOdd = checkbox('Unusual spaces → normal space', { checked: true, onChange: () => run() });
  const out = textarea({ rows: 6, mono: true, readonly: true });
  // A text box turns Windows line endings into plain ones, so the original text and the result are kept here.
  let source: string | null = SAMPLE;
  let cleaned = '';
  const set = (t: string) => ((ta.value = t), (source = t), run());
  function run() {
    const t = source ?? ta.value;
    const frag = document.createDocumentFragment();
    const c = new Map<number, number>();
    const lines = t.split('\n');
    lines.forEach((line, li) => {
      const trailStart = trail.input.checked ? line.replace(/[\s\u200b\ufeff]+$/u, '').length : line.length;
      let i = 0;
      for (const ch of line) {
        const code = ch.codePointAt(0)!;
        const isTrail = i >= trailStart;
        let node: Node;
        if (code === 0x20) node = h('span', { class: 'sp' }, '·');
        else if (code === 0x09) node = h('span', { class: 'tb' }, '→\t');
        else if (code === 0x0d) node = h('span', { class: 'cr' }, '␍');
        else if (ZW.has(code)) node = h('span', { class: 'zw', title: NAMES[code] }, (NAMES[code] ?? '').split(' ').map((w) => w[0]).join('').toUpperCase());
        else if (NAMES[code] && code !== 0x0a) node = h('span', { class: 'odd', title: NAMES[code] }, '␣');
        else node = document.createTextNode(ch);
        if (NAMES[code]) c.set(code, (c.get(code) ?? 0) + 1);
        frag.append(isTrail && NAMES[code] ? h('span', { class: 'trail' }, node) : node);
        i += ch.length;
      }
      if (li < lines.length - 1) {
        frag.append(h('span', { class: 'nl' }, '¶'), '\n');
        c.set(0x0a, (c.get(0x0a) ?? 0) + 1);
      }
    });
    setChildren(view, frag);
    setChildren(counts, c.size ? table(['Character', 'Code', 'Count'], [...c].sort((a, b) => b[1] - a[1]).map(([k, n]) => [NAMES[k] ?? '?', 'U+' + k.toString(16).toUpperCase().padStart(4, '0'), fmt(n)])) : h('div', { class: 'tk-hint' }, 'No whitespace found.'));
    // clean
    let r = t;
    if (cZw.input.checked) r = r.replace(/[\u200b\u200e\u200f\u2060\ufeff\u00ad]/g, '').replace(/[\u200c\u200d]/g, (c, i, all) => (joinerNeeded(all, i) ? c : ''));
    if (cOdd.input.checked) r = r.replace(/[\u00a0 \u2000-\u200a\u202f\u205f\u3000\u3164\u2800]/g, ' ');
    if (cTabs.value !== 'keep') r = r.replace(/\t/g, ' '.repeat(Number(cTabs.value)));
    r = r.replace(/\r\n?/g, '\n');
    if (cTrail.input.checked) r = r.replace(/[ \t]+$/gm, '');
    if (cEol.value === 'crlf' || (cEol.value === 'keep' && /\r\n/.test(t))) r = r.replace(/\n/g, '\r\n');
    cleaned = r;
    out.value = r;
  }
  const later = debounce(run, 120);
  ta.addEventListener('input', () => ((source = null), later()));
  const [fi, ob] = openTextButton(set);
  root.append(
    stack(
      panel({ title: 'Text', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => set(SAMPLE) }), fi, ob, button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => set('') })] }, ta),
      panel(
        { title: 'Visualized', actions: [trail] },
        view,
        h('div', { class: 'wv-legend', style: 'margin-top:8px' }, h('span', null, h('code', null, '·'), ' space'), h('span', null, h('code', null, '→'), ' tab'), h('span', null, h('code', null, '¶'), ' line break'), h('span', null, h('code', null, '␍'), ' carriage return'), h('span', null, h('code', null, '␣'), ' unusual space'), h('span', null, h('code', null, 'ZWS'), ' zero-width')),
      ),
      panel('Whitespace characters found', counts),
      panel(
        { title: 'Cleaned text', actions: [button('Copy', { size: 'sm', icon: 'copy', onClick: () => copyText(cleaned).then(() => toast('Copied')) }), button('Download', { size: 'sm', icon: 'download', onClick: () => downloadText(cleaned, 'cleaned.txt') })] },
        h('div', { class: 'tk-options', style: 'margin-bottom:10px' }, h('div', { class: 'tk-field' }, cTabs), h('div', { class: 'tk-field' }, cEol), h('div', { class: 'tk-field is-check' }, cTrail), h('div', { class: 'tk-field is-check' }, cZw), h('div', { class: 'tk-field is-check' }, cOdd)),
        out,
      ),
    ),
  );
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then(set);
  run();
};
export default mount;
