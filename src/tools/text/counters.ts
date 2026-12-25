// Counters and analyzers: text analyzer, character/sentence/paragraph/line counters, reading time,
// word frequency, duplicate words and repeated phrases.
import type { ToolMount } from '../types';
import { tools } from '../../lib/factories';
import { h, stack, panel, button, textarea, statGrid, setChildren, debounce, fmt, readText, table, checkbox, select, input, downloadText, range, notice, type Child } from '../../lib/ui';
import { words, sentences, paragraphs, graphemes, readability, easeLabel, STOP_WORDS, fmtTime, escapeRegExp } from './_text';
import { highlightRanges, meter, injectCss, openTextButton } from '../data/_kit';

injectCss('txt-count', `.tc-hl{font-size:.95rem;line-height:1.7;white-space:pre-wrap;word-break:break-word;max-height:420px;overflow:auto;padding:12px 14px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface-2)}.tc-limits{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}.tc-limit{display:flex;flex-direction:column;gap:5px;font-size:.82rem}.tc-limit b{font-variant-numeric:tabular-nums}`);

const SAMPLE = `Reading is to the mind what exercise is to the body. Good writing is clear, simple and direct. Short sentences help readers understand complex ideas quickly.

Most people skim before they read. Headings, lists and white space make a page easier to scan. Long, winding sentences that pile clause upon clause, qualification upon qualification, tend to lose the reader long before the point arrives.

Write for your reader, not for yourself. Then edit, edit and edit again.`;

/** Generic live text tool: input panel + rendered result. */
function live(o: { sample?: string; rows?: number; placeholder?: string; render: (t: string) => Child[]; extraControls?: Child; title?: string }): ToolMount {
  return (root, ctx) => {
    const ta = textarea({ rows: o.rows ?? 10, placeholder: o.placeholder ?? 'Type or paste your text here…', value: o.sample ?? '' });
    const out = h('div', { class: 'tk-col' });
    // A text box turns Windows line endings into plain ones, so an opened file keeps its own text until it is edited.
    let file: string | null = null;
    const run = () => setChildren(out, ...o.render(file ?? ta.value));
    const set = (t: string, own: string | null = null) => ((ta.value = t), (file = own), run());
    const later = debounce(run, 120);
    ta.addEventListener('input', () => ((file = null), later()));
    const [fi, ob] = openTextButton((t) => set(t, t));
    root.append(
      stack(
        panel(
          { title: o.title ?? 'Your text', actions: [o.sample ? button('Sample', { size: 'sm', variant: 'ghost', onClick: () => set(o.sample!) }) : null, fi, ob, button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => (set(''), ta.focus()) })].filter(Boolean) as HTMLElement[] },
          ta,
          o.extraControls ? h('div', { style: 'margin-top:10px' }, o.extraControls) : null,
        ),
        out,
      ),
    );
    (root as any)._rerun = run;
    if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => set(t, t));
    else run();
  };
}
const utf8 = (t: string) => new TextEncoder().encode(t).length;

// --- text analyzer -------------------------------------------------------------------
const analyzer = live({
  sample: SAMPLE,
  render: (t) => {
    const ws = words(t);
    const r = readability(t);
    const ss = sentences(t);
    const lens = ss.map((s) => words(s).length);
    const longest = ss.map((s, i) => ({ s, n: lens[i] })).sort((a, b) => b.n - a.n).slice(0, 3);
    const freq = new Map<string, number>();
    for (const w of ws) {
      const k = w.toLowerCase();
      if (!STOP_WORDS.has(k) && k.length > 2) freq.set(k, (freq.get(k) ?? 0) + 1);
    }
    const top = [...freq].sort((a, b) => b[1] - a[1]).slice(0, 12);
    const unique = new Set(ws.map((w) => w.toLowerCase())).size;
    const lexical = ws.length ? ws.filter((w) => !STOP_WORDS.has(w.toLowerCase())).length / ws.length : 0;
    const longWords = [...new Set(ws.filter((w) => w.length >= 12).map((w) => w.toLowerCase()))].slice(0, 10);
    if (!t.trim()) return [notice('Type or paste text to analyze it.', 'info')];
    return [
      statGrid([
        { label: 'Words', value: fmt(ws.length), big: true },
        { label: 'Characters', value: fmt(graphemes(t)) },
        { label: 'Sentences', value: fmt(ss.length) },
        { label: 'Paragraphs', value: fmt(paragraphs(t).length) },
        { label: 'Unique words', value: fmt(unique) },
        { label: 'Avg. word length', value: ws.length ? fmt(r.chars / ws.length, 1) + ' chars' : '—' },
        { label: 'Avg. sentence length', value: ss.length ? fmt(ws.length / ss.length, 1) + ' words' : '—' },
        { label: 'Reading time', value: fmtTime(ws.length / 238) },
        { label: 'Speaking time', value: fmtTime(ws.length / 130) },
        { label: 'Lexical density', value: fmt(lexical * 100, 1) + '%' },
      ]),
      panel(
        'Readability',
        table(
          ['Score', 'Value', 'Meaning'],
          [
            ['Flesch reading ease', fmt(r.fleschEase, 1), easeLabel(r.fleschEase)],
            ['Flesch–Kincaid grade', fmt(Math.max(0, r.fkGrade), 1), 'US school grade'],
            ['Gunning fog index', fmt(r.gunningFog, 1), 'Years of education'],
            ['SMOG index', fmt(r.smog, 1), 'Years of education'],
            ['Coleman–Liau index', fmt(r.colemanLiau, 1), 'US grade'],
            ['Automated readability', fmt(r.ari, 1), 'US grade'],
          ],
        ),
        h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Readability formulas are designed for English text.'),
      ),
      top.length ? panel('Most used words (excluding common words)', h('div', { class: 'tk-row' }, top.map(([w, n]) => h('span', { class: 'tk-badge' }, `${w} · ${n}`)))) : null,
      longest.length ? panel('Longest sentences', table(['Words', 'Sentence'], longest.map((x) => [x.n, x.s.length > 220 ? x.s.slice(0, 220) + '…' : x.s]))) : null,
      longWords.length ? panel('Long words (12+ letters)', h('div', { class: 'tk-row' }, longWords.map((w) => h('span', { class: 'tk-badge' }, w)))) : null,
    ];
  },
});

// --- character counter ----------------------------------------------------------------
const LIMITS: [string, number][] = [
  ['X / Twitter post', 280],
  ['SMS (1 message)', 160],
  ['Meta description', 160],
  ['Page title (SEO)', 60],
  ['Instagram caption', 2200],
  ['LinkedIn post', 3000],
  ['YouTube title', 100],
  ['Facebook post (best)', 80],
];
const charCounter = live({
  sample: 'Hello, world! Héllo 👋🏽 नमस्ते — 2 emoji & Unicode count correctly.',
  rows: 8,
  render: (t) => {
    const graph = graphemes(t);
    const cps = [...t].length;
    const noSpace = [...t.replace(/\s/g, '')].length;
    const letters = (t.match(/\p{L}/gu) ?? []).length;
    const digits = (t.match(/\p{N}/gu) ?? []).length;
    const spaces = (t.match(/\s/gu) ?? []).length;
    const punct = (t.match(/\p{P}/gu) ?? []).length;
    const emoji = (t.match(/\p{Extended_Pictographic}/gu) ?? []).length;
    const gsm = /^[A-Za-z0-9 \r\n@£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ!"#¤%&'()*+,\-./:;<=>?¡ÄÖÑÜ§¿äöñüà^{}\\[~\]|€]*$/.test(t);
    const smsParts = gsm ? (graph <= 160 ? 1 : Math.ceil(graph / 153)) : t.length <= 70 ? 1 : Math.ceil(t.length / 67);
    return [
      statGrid([
        { label: 'Characters', value: fmt(graph), big: true, hint: cps !== graph ? `${fmt(cps)} code points` : undefined },
        { label: 'Without spaces', value: fmt(noSpace) },
        { label: 'Letters', value: fmt(letters) },
        { label: 'Digits', value: fmt(digits) },
        { label: 'Spaces & breaks', value: fmt(spaces) },
        { label: 'Punctuation', value: fmt(punct) },
        { label: 'Emoji', value: fmt(emoji) },
        { label: 'Words', value: fmt(words(t).length) },
        { label: 'Lines', value: fmt(t ? t.split('\n').length : 0) },
        { label: 'UTF-8 bytes', value: fmt(utf8(t)) },
        { label: 'UTF-16 units', value: fmt(t.length), hint: 'JavaScript string length' },
        { label: 'SMS segments', value: t ? `${smsParts} (${gsm ? 'GSM-7' : 'Unicode'})` : '0' },
      ]),
      panel(
        'Limits',
        h(
          'div',
          { class: 'tc-limits' },
          LIMITS.map(([name, lim]) => {
            const n = graph;
            const kind = n > lim ? 'bad' : n > lim * 0.9 ? 'warn' : '';
            return h('div', { class: 'tc-limit' }, h('div', { class: 'tk-row between' }, h('span', null, name), h('b', { style: n > lim ? 'color:var(--danger)' : '' }, `${fmt(n)} / ${fmt(lim)}`)), meter(n / lim, kind as any));
          }),
        ),
      ),
    ];
  },
});

// --- reading time ------------------------------------------------------------------------
const readingTime: ToolMount = (root, ctx) => {
  let wpm = 238;
  const label = h('span', { class: 'tk-val' }, '238 wpm');
  const r = range({ min: 100, max: 500, step: 2, value: 238, onInput: (v) => ((wpm = v), (label.textContent = `${v} wpm`), (root as any)._rerun?.()) });
  const presets = h(
    'div',
    { class: 'tk-row' },
    [['Slow', 180], ['Average', 238], ['Fast', 300], ['Skimming', 450]].map(([l, v]) => button(`${l} (${v})`, { size: 'sm', variant: 'ghost', onClick: () => ((r.value = String(v)), r.dispatchEvent(new Event('input'))) })),
  );
  const mount = live({
    sample: SAMPLE,
    extraControls: h('div', { class: 'tk-col', style: 'gap:6px' }, h('label', { class: 'tk-label' }, h('span', null, 'Reading speed'), label), r, presets),
    render: (t) => {
      const ws = words(t).length;
      const imgs = (t.match(/!\[[^\]]*\]\([^)]*\)|<img\b/gi) ?? []).length;
      let extraSec = 0;
      for (let k = 0; k < imgs; k++) extraSec += Math.max(3, 12 - k);
      const extra = extraSec / 60;
      return [
        statGrid([
          { label: 'Reading time', value: fmtTime(ws / wpm + extra), big: true, hint: imgs ? `includes ${imgs} image(s)` : undefined },
          { label: 'Words', value: fmt(ws) },
          { label: 'Speaking time (130 wpm)', value: fmtTime(ws / 130) },
          { label: 'Slow reader (180 wpm)', value: fmtTime(ws / 180) },
          { label: 'Fast reader (300 wpm)', value: fmtTime(ws / 300) },
          { label: 'Characters', value: fmt(graphemes(t)) },
        ]),
        h('div', { class: 'tk-hint' }, 'Average adult silent reading speed is about 238 words per minute for non-fiction. Technical text is slower.'),
      ];
    },
  });
  return mount(root, ctx);
};

// --- sentence / paragraph / line counters ----------------------------------------------------
const sentenceCounter = live({
  sample: SAMPLE,
  render: (t) => {
    const ss = sentences(t);
    const r = readability(t);
    const lens = ss.map((s) => words(s).length);
    const avg = lens.length ? lens.reduce((a, b) => a + b, 0) / lens.length : 0;
    const long = ss.filter((_, i) => lens[i] > 25);
    return [
      statGrid([
        { label: 'Sentences', value: fmt(ss.length), big: true },
        { label: 'Words', value: fmt(r.words) },
        { label: 'Avg. words per sentence', value: fmt(avg, 1) },
        { label: 'Longest sentence', value: lens.length ? `${Math.max(...lens)} words` : '—' },
        { label: 'Shortest sentence', value: lens.length ? `${Math.min(...lens)} words` : '—' },
        { label: 'Questions', value: fmt(ss.filter((s) => /\?\s*$/.test(s)).length) },
        { label: 'Exclamations', value: fmt(ss.filter((s) => /!\s*$/.test(s)).length) },
        { label: 'Long sentences (25+ words)', value: fmt(long.length) },
        { label: 'Flesch reading ease', value: t.trim() ? fmt(r.fleschEase, 1) : '—', hint: t.trim() ? easeLabel(r.fleschEase) : undefined },
        { label: 'Grade level (F–K)', value: t.trim() ? fmt(Math.max(0, r.fkGrade), 1) : '—' },
      ]),
      ss.length ? panel('Sentences', table(['#', 'Words', 'Sentence'], ss.slice(0, 500).map((s, i) => [i + 1, lens[i], s]))) : null,
    ];
  },
});
const paragraphCounter = live({
  sample: SAMPLE,
  render: (t) => {
    const ps = paragraphs(t);
    const lens = ps.map((p) => words(p).length);
    return [
      statGrid([
        { label: 'Paragraphs', value: fmt(ps.length), big: true },
        { label: 'Words', value: fmt(words(t).length) },
        { label: 'Sentences', value: fmt(sentences(t).length) },
        { label: 'Avg. words per paragraph', value: ps.length ? fmt(lens.reduce((a, b) => a + b, 0) / ps.length, 1) : '—' },
        { label: 'Longest paragraph', value: lens.length ? `${Math.max(...lens)} words` : '—' },
        { label: 'Single-line paragraphs', value: fmt(ps.filter((p) => !p.trim().includes('\n')).length) },
      ]),
      ps.length ? panel('Paragraphs', table(['#', 'Words', 'Sentences', 'Starts with'], ps.slice(0, 300).map((p, i) => [i + 1, lens[i], sentences(p).length, p.trim().slice(0, 90) + (p.trim().length > 90 ? '…' : '')]))) : null,
    ];
  },
});
const lineCounter = live({
  sample: 'alpha\nbeta\n\ngamma   \n  delta\nalpha\n',
  render: (t) => {
    const ls = t ? t.split(/\r\n|\r|\n/) : [];
    const nonEmpty = ls.filter((l) => l.trim());
    const lens = ls.map((l) => [...l].length);
    return [
      statGrid([
        { label: 'Lines', value: fmt(ls.length), big: true },
        { label: 'Non-empty lines', value: fmt(nonEmpty.length) },
        { label: 'Empty lines', value: fmt(ls.length - nonEmpty.length) },
        { label: 'Unique lines', value: fmt(new Set(nonEmpty.map((l) => l.trim())).size) },
        { label: 'Longest line', value: lens.length ? `${fmt(Math.max(...lens))} chars (line ${lens.indexOf(Math.max(...lens)) + 1})` : '—' },
        { label: 'Avg. line length', value: nonEmpty.length ? fmt(nonEmpty.reduce((a, l) => a + [...l].length, 0) / nonEmpty.length, 1) : '—' },
        { label: 'Lines with trailing spaces', value: fmt(ls.filter((l) => /[ \t]+$/.test(l)).length) },
        { label: 'Line endings', value: /\r\n/.test(t) ? (/[^\r]\n/.test(t) ? 'Mixed' : 'Windows (CRLF)') : t.includes('\n') ? 'Unix (LF)' : '—' },
      ]),
    ];
  },
});

// --- word frequency ------------------------------------------------------------------------------
const wordFreq: ToolMount = (root, ctx) => {
  const stop = checkbox('Ignore common words (the, and, of…)', { checked: true, onChange: () => rerun() });
  const ci = checkbox('Ignore case', { checked: true, onChange: () => rerun() });
  const nums = checkbox('Include numbers', { checked: false, onChange: () => rerun() });
  const gram = select([{ value: '1', label: 'Single words' }, { value: '2', label: 'Two-word phrases' }, { value: '3', label: 'Three-word phrases' }], { value: '1', onChange: () => rerun() });
  const minLen = input({ type: 'number', value: '2', attrs: { min: 1, style: 'max-width:90px' }, onInput: () => rerun() });
  let lastCsv = '';
  const rerun = () => (root as any)._rerun?.();
  const mount = live({
    sample: SAMPLE,
    extraControls: h('div', { class: 'tk-options' }, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Count'), gram), h('div', { class: 'tk-field w-sm' }, h('span', { class: 'tk-label' }, 'Min. length'), minLen), h('div', { class: 'tk-field is-check' }, stop), h('div', { class: 'tk-field is-check' }, ci), h('div', { class: 'tk-field is-check' }, nums)),
    render: (t) => {
      let ws = words(t);
      if (!nums.input.checked) ws = ws.filter((w) => /\p{L}/u.test(w));
      const norm = (w: string) => (ci.input.checked ? w.toLowerCase() : w);
      const n = Number(gram.value);
      const min = Math.max(1, Number(minLen.value) || 1);
      const counts = new Map<string, number>();
      let total = 0;
      for (let i = 0; i + n <= ws.length; i++) {
        const g = ws.slice(i, i + n).map(norm);
        if (stop.input.checked && (n === 1 ? STOP_WORDS.has(g[0].toLowerCase()) : STOP_WORDS.has(g[0].toLowerCase()) || STOP_WORDS.has(g[n - 1].toLowerCase()))) continue;
        if (g.some((w) => [...w].length < min)) continue;
        const k = g.join(' ');
        counts.set(k, (counts.get(k) ?? 0) + 1);
        total++;
      }
      const rows = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      lastCsv = ['rank,term,count,percent', ...rows.map(([w, c], i) => `${i + 1},"${w.replace(/"/g, '""')}",${c},${((c / Math.max(1, total)) * 100).toFixed(2)}`)].join('\n');
      if (!rows.length) return [notice('No words to count yet.', 'info')];
      const max = rows[0][1];
      return [
        statGrid([
          { label: 'Total words', value: fmt(words(t).length) },
          { label: n === 1 ? 'Distinct words' : 'Distinct phrases', value: fmt(rows.length) },
          { label: 'Most frequent', value: `${rows[0][0]} (${rows[0][1]})` },
        ]),
        panel(
          { title: 'Frequency', actions: [button('Download CSV', { size: 'sm', icon: 'download', onClick: () => downloadText(lastCsv, 'word-frequency.csv', 'text/csv') })] },
          table(['#', n === 1 ? 'Word' : 'Phrase', 'Count', '%', ''], rows.slice(0, 500).map(([w, c], i) => [i + 1, w, c, `${fmt((c / Math.max(1, total)) * 100, 2)}%`, h('div', { style: 'width:140px' }, meter(c / max))])),
        ),
      ];
    },
  });
  return mount(root, ctx);
};

// --- duplicate words ------------------------------------------------------------------------------
// The same word two or more times in a row: "the the", "very very very".
const DOUBLED = /\b([\p{L}\p{N}'’]+)(?:\s+\1)+\b/giu;
const dupWords: ToolMount = (root, ctx) => {
  const minCount = input({ type: 'number', value: '2', attrs: { min: 2, style: 'max-width:90px' }, onInput: () => (root as any)._rerun?.() });
  const stop = checkbox('Ignore common words', { checked: true, onChange: () => (root as any)._rerun?.() });
  const mount = live({
    sample: 'The the report was was ready. The team reviewed the report and the team approved the report quickly, very very quickly.',
    extraControls: h('div', { class: 'tk-options' }, h('div', { class: 'tk-field w-sm' }, h('span', { class: 'tk-label' }, 'Show words used at least'), minCount), h('div', { class: 'tk-field is-check' }, stop)),
    render: (t) => {
      const doubles: [number, number][] = [];
      const examples: string[] = [];
      for (const m of t.matchAll(DOUBLED)) {
        doubles.push([m.index!, m.index! + m[0].length]);
        examples.push(m[0].replace(/\s+/g, ' '));
      }
      const counts = new Map<string, number>();
      for (const w of words(t)) {
        const k = w.toLowerCase();
        if (stop.input.checked && STOP_WORDS.has(k)) continue;
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
      const min = Math.max(2, Number(minCount.value) || 2);
      const rep = [...counts].filter(([, n]) => n >= min).sort((a, b) => b[1] - a[1]);
      const fixed = t.replace(DOUBLED, '$1');
      return [
        statGrid([
          { label: 'Doubled words ("the the")', value: fmt(doubles.length), big: true },
          { label: 'Words used ' + min + '+ times', value: fmt(rep.length) },
        ]),
        panel(
          { title: 'Doubled words highlighted', actions: doubles.length ? [button('Copy fixed text', { size: 'sm', icon: 'copy', onClick: () => navigator.clipboard?.writeText(fixed) })] : [] },
          doubles.length ? h('div', { class: 'tc-hl' }, highlightRanges(t, doubles)) : notice('No accidentally doubled words found.', 'success'),
        ),
        rep.length ? panel('Repeated words', table(['Word', 'Times'], rep.slice(0, 300).map(([w, n]) => [w, n]))) : null,
      ];
    },
  });
  return mount(root, ctx);
};

// --- repeated phrases ----------------------------------------------------------------------------
const repeatedPhrases: ToolMount = (root, ctx) => {
  const minN = select(['2', '3', '4', '5'].map((v) => ({ value: v, label: `${v} words` })), { value: '3', onChange: () => (root as any)._rerun?.() });
  const maxN = select(['3', '4', '5', '6', '8', '10'].map((v) => ({ value: v, label: `${v} words` })), { value: '6', onChange: () => (root as any)._rerun?.() });
  const mount = live({
    sample: `At the end of the day, we need to focus on the customer. At the end of the day, the customer decides. We need to focus on the customer experience, because at the end of the day the customer experience is what matters.`,
    extraControls: h('div', { class: 'tk-options' }, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Shortest phrase'), minN), h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Longest phrase'), maxN)),
    render: (t) => {
      const ws = words(t).map((w) => w.toLowerCase());
      const lo = Number(minN.value);
      const hi = Math.max(lo, Number(maxN.value));
      const found = new Map<string, number>();
      for (let n = hi; n >= lo; n--) {
        const c = new Map<string, number>();
        for (let i = 0; i + n <= ws.length; i++) {
          const k = ws.slice(i, i + n).join(' ');
          c.set(k, (c.get(k) ?? 0) + 1);
        }
        for (const [k, v] of c) {
          if (v < 2) continue;
          if (STOP_WORDS.has(k.split(' ')[0]) && STOP_WORDS.has(k.split(' ').at(-1)!) && n <= 3) continue;
          // skip sub-phrases of an already found longer phrase with the same count
          if ([...found].some(([p, cnt]) => cnt === v && p.includes(k))) continue;
          found.set(k, v);
        }
      }
      const rows = [...found].sort((a, b) => b[1] * b[0].split(' ').length - a[1] * a[0].split(' ').length);
      if (!rows.length) return [notice(t.trim() ? 'No repeated phrases found.' : 'Paste some text to find repeated phrases.', t.trim() ? 'success' : 'info')];
      const ranges: [number, number][] = [];
      const top = rows.slice(0, 5).map(([p]) => p);
      for (const p of top) {
        const re = new RegExp(p.split(' ').map(escapeRegExp).join('[\\s\\p{P}]+'), 'giu');
        for (const m of t.matchAll(re)) ranges.push([m.index!, m.index! + m[0].length]);
      }
      ranges.sort((a, b) => a[0] - b[0]);
      const merged: [number, number][] = [];
      for (const r of ranges) if (!merged.length || r[0] > merged[merged.length - 1][1]) merged.push([...r]);
      return [
        statGrid([{ label: 'Repeated phrases', value: fmt(rows.length), big: true }]),
        panel('Phrases', table(['Phrase', 'Words', 'Times'], rows.slice(0, 300).map(([p, n]) => [p, p.split(' ').length, n]))),
        panel('Top 5 phrases highlighted', h('div', { class: 'tc-hl' }, highlightRanges(t, merged))),
      ];
    },
  });
  return mount(root, ctx);
};

export default tools({
  'text-analyzer': analyzer,
  'character-counter': charCounter,
  'reading-time': readingTime,
  'sentence-counter': sentenceCounter,
  'paragraph-counter': paragraphCounter,
  'line-counter': lineCounter,
  'word-frequency': wordFreq,
  'duplicate-word-finder': dupWords,
  'repeated-phrase-finder': repeatedPhrases,
});

