// Find & Replace: plain text or regular expressions, case and whole-word options, live highlighted matches.
import type { ToolMount } from '../types';
import { h, stack, panel, button, textarea, input, checkbox, debounce, setChildren, notice, statGrid, copyText, toast, downloadText, readText, fmt, grid2 } from '../../lib/ui';
import { highlightRanges, injectCss, openTextButton } from '../data/_kit';
import { escapeRegExp } from './_text';

injectCss('find-replace', `.fr-prev{font-size:.92rem;line-height:1.65;white-space:pre-wrap;word-break:break-word;max-height:420px;overflow:auto;padding:12px 14px;border:1.5px solid transparent;border-radius:var(--radius);background:var(--surface-2);font-family:var(--mono)}.fr-fields{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media (max-width:700px){.fr-fields{grid-template-columns:1fr}}`);

const SAMPLE = `Order #1042 shipped to Asha Rao on 2025-03-14.
Order #1043 shipped to Liam Smith on 2025-03-15.
Order #1044 is pending; contact support@example.com.
Dates use YYYY-MM-DD format.`;

export function buildRegex(find: string, o: { regex: boolean; caseSensitive: boolean; whole: boolean; escapes: boolean; multiline: boolean }): RegExp {
  let src = o.regex ? find : escapeRegExp(o.escapes ? unescape(find) : find);
  if (o.whole) src = `(?<![\\p{L}\\p{N}\\p{M}_])(?:${src})(?![\\p{L}\\p{N}\\p{M}_])`;
  const flags = 'g' + (o.caseSensitive ? '' : 'i') + (o.multiline ? 'm' : '');
  try {
    return new RegExp(src, flags + 'u');
  } catch (e) {
    if (o.whole) throw e;
    return new RegExp(src, flags); // some patterns are only valid without the u flag
  }
}
function unescape(s: string) {
  return s.replace(/\\(n|t|r|\\)/g, (_, c) => (c === 'n' ? '\n' : c === 't' ? '\t' : c === 'r' ? '\r' : '\\'));
}

const mount: ToolMount = (root, ctx) => {
  const text = textarea({ rows: 10, value: SAMPLE });
  const find = input({ value: '(\\d{4})-(\\d{2})-(\\d{2})', mono: true, placeholder: 'Find…' });
  const repl = input({ value: '$3/$2/$1', mono: true, placeholder: 'Replace with…' });
  const rx = checkbox('Regular expression', { checked: true, onChange: () => run() });
  const cs = checkbox('Match case', { onChange: () => run() });
  const whole = checkbox('Whole words', { onChange: () => run() });
  const ml = checkbox('^ $ match each line', { checked: true, onChange: () => run() });
  const esc = checkbox('Understand \\n and \\t', { checked: true, onChange: () => run() });
  const first = checkbox('Replace first match only', { onChange: () => run() });
  const prev = h('div', { class: 'fr-prev' });
  const out = textarea({ rows: 10, readonly: true });
  const err = h('div');
  const st = statGrid();
  function run() {
    setChildren(err);
    const t = text.value;
    if (!find.value) {
      setChildren(prev, t);
      out.value = t;
      st.update([{ label: 'Matches', value: 0 }]);
      return;
    }
    let re: RegExp;
    try {
      re = buildRegex(find.value, { regex: rx.input.checked, caseSensitive: cs.input.checked, whole: whole.input.checked, escapes: esc.input.checked, multiline: ml.input.checked });
    } catch (e: any) {
      setChildren(err, notice('Invalid regular expression: ' + e.message, 'error'));
      return;
    }
    const ranges: [number, number][] = [];
    let lines = new Set<number>();
    for (const m of t.matchAll(re)) {
      if (m[0] === '' && ranges.length > 100000) break;
      ranges.push([m.index!, m.index! + m[0].length]);
      if (ranges.length > 200000) break;
    }
    if (ranges.length < 50000) {
      let line = 1;
      let pos = 0;
      for (const [a] of ranges) {
        while (pos < a) if (t.charCodeAt(pos++) === 10) line++;
        lines.add(line);
      }
    } else lines = new Set();
    const replacement = rx.input.checked ? (esc.input.checked ? unescape(repl.value) : repl.value) : esc.input.checked ? unescape(repl.value) : repl.value;
    let result: string;
    if (first.input.checked) {
      const once = new RegExp(re.source, re.flags.replace('g', ''));
      result = rx.input.checked ? t.replace(once, replacement) : t.replace(once, () => replacement);
    } else result = rx.input.checked ? t.replace(re, replacement) : t.replace(re, () => replacement);
    out.value = result;
    setChildren(prev, highlightRanges(t, ranges.filter(([a, b]) => b > a)));
    st.update([
      { label: 'Matches', value: fmt(ranges.length), big: false },
      { label: 'Lines with matches', value: fmt(lines.size) },
      { label: 'Replaced', value: fmt(first.input.checked ? Math.min(1, ranges.length) : ranges.length) },
      { label: 'Length change', value: `${result.length - t.length >= 0 ? '+' : ''}${fmt(result.length - t.length)} chars` },
    ]);
  }
  const rerun = debounce(run, 150);
  [text, find, repl].forEach((el) => el.addEventListener('input', rerun));
  const [fi, ob] = openTextButton((t) => ((text.value = t), run()));
  const fld = (l: string, c: HTMLElement) => h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, l), c);
  root.append(
    stack(
      panel(
        { title: 'Find and replace', actions: [button('Swap', { size: 'sm', variant: 'ghost', icon: 'arrow-left-right', title: 'Swap find and replace', onClick: () => { const x = find.value; find.value = repl.value; repl.value = x; run(); } })] },
        h('div', { class: 'fr-fields' }, fld('Find', find), fld('Replace with', repl)),
        h('div', { class: 'tk-row', style: 'margin-top:10px;gap:4px 16px' }, rx, cs, whole, ml, esc, first),
        h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Regex replacements can use $1, $2… for groups, $& for the whole match and $<name> for named groups.'),
        err,
      ),
      grid2(
        panel({ title: 'Text', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((text.value = SAMPLE), run()) }), fi, ob] }, text),
        panel('Matches', prev),
      ),
      st,
      panel(
        {
          title: 'Result',
          actions: [
            button('Use as input', { size: 'sm', variant: 'ghost', icon: 'arrow-up', onClick: () => ((text.value = out.value), run()) }),
            button('Copy', { size: 'sm', icon: 'copy', onClick: () => copyText(out.value).then(() => toast('Copied')) }),
            button('Download', { size: 'sm', icon: 'download', onClick: () => downloadText(out.value, 'replaced.txt') }),
          ],
        },
        out,
      ),
    ),
  );
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => ((text.value = t), run()));
  run();
};
export default mount;
