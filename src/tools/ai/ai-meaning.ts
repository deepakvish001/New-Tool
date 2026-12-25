/** Tools built on sentence embeddings: search by meaning, similarity and keywords. */
import {
  h,
  stack,
  panel,
  row,
  field,
  select,
  segmented,
  input,
  textarea,
  range,
  button,
  notice,
  statGrid,
  setChildren,
  copyButton,
  downloadButton,
  pickFiles,
  readText,
  table,
  toast,
  debounce,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { createAi, passages, scoreBar, sentences, toCsv, type AiRunner, type ModelSpec } from './_ai-runtime';
import { keyPhrases, wordsOf, type Phrase } from './_ai-words';

const MODELS: Record<string, ModelSpec> = {
  multi: { task: 'feature-extraction', id: 'Xenova/paraphrase-multilingual-MiniLM-L12-v2', name: 'Multilingual MiniLM L12', dtype: 'q8', mb: 135 },
  en: { task: 'feature-extraction', id: 'Xenova/all-MiniLM-L6-v2', name: 'MiniLM L6', dtype: 'q8', mb: 24 },
};
const MODEL_OPTIONS = [
  { value: 'en', label: 'English (24 MB)' },
  { value: 'multi', label: 'Hindi and 50+ languages (135 MB)' },
];

/** Embeds texts with a cache, so a second search over the same lines is instant. */
function embedder(ai: AiRunner) {
  const cache = new Map<string, Float32Array>();
  return async (model: string, texts: string[], label = 'Reading'): Promise<Float32Array[]> => {
    const key = (t: string) => model + '\u0000' + t;
    const todo = [...new Set(texts)].filter((t) => !cache.has(key(t)));
    // Similar lengths together keeps padding (and time) low.
    todo.sort((a, b) => a.length - b.length);
    const size = 16;
    for (let i = 0; i < todo.length; i += size) {
      const part = todo.slice(i, i + size);
      const r = await ai.run(MODELS[model], [part], { options: { pooling: 'mean', normalize: true } });
      const d = r.dims[r.dims.length - 1];
      part.forEach((t, k) => cache.set(key(t), r.data.slice(k * d, (k + 1) * d)));
      ai.progress(Math.min(1, (i + size) / todo.length), `${label} ${Math.min(todo.length, i + size)} of ${todo.length}`);
    }
    return texts.map((t) => cache.get(key(t))!);
  };
}
const dot = (a: Float32Array, b: Float32Array) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};
const centre = (list: Float32Array[]) => {
  const c = new Float32Array(list[0].length);
  for (const v of list) for (let i = 0; i < c.length; i++) c[i] += v[i];
  const n = Math.sqrt(dot(c, c)) || 1;
  return c.map((x) => x / n);
};

// ---------------------------------------------------------------------------
// Semantic search
// ---------------------------------------------------------------------------
const semanticSearch: ToolMount = (root, ctx) => {
  let model = 'en';
  let unit = 'lines';
  const ai = createAi(ctx, { models: () => [MODELS[model]], keeps: 'your text' });
  const embed = embedder(ai);
  const src = textarea({
    rows: 11,
    value: [
      'How do I change my delivery address?',
      'The app closes by itself when I open the camera.',
      'I want my money back for the damaged lamp.',
      'Can I pay with UPI or a debit card?',
      'My parcel shows delivered but I never received it.',
      'Please cancel my subscription from next month.',
      'The phone gets hot while charging.',
      'Do you have this shirt in a larger size?',
      'I forgot my password and the reset email never comes.',
    ].join('\n'),
    attrs: { 'aria-label': 'Lines to search' },
  });
  const q = input({ value: 'refund for a broken item', placeholder: 'Describe what you are looking for', attrs: { 'aria-label': 'Search' } });
  const out = h('div', { class: 'tk-col' });
  const runBtn = button('Search', { variant: 'primary', size: 'lg', icon: 'search', onClick: () => go() });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !runBtn.disabled) go();
  });
  const open = button('Open a text or CSV file', {
    size: 'sm',
    icon: 'folder-open',
    onClick: async () => {
      const [f] = await pickFiles('.txt,.csv,.md,.tsv,.log,text/*');
      if (!f) return;
      if (f.size > 5e6) return toast('Please use a file smaller than 5 MB', 'error');
      src.value = await readText(f);
    },
  });

  function go() {
    const query = q.value.trim();
    const all = unit === 'lines' ? src.value.split(/\r?\n/).map((s) => s.trim()) : passages(src.value, 500, 0);
    const items = [...new Set(all.filter(Boolean))];
    if (!query) return toast('Type what you are looking for', 'error');
    if (!items.length) return toast('Paste the lines to search first', 'error');
    if (items.length > 10000) return toast('Use at most 10,000 lines at a time', 'error');
    void ai.job(runBtn, async () => {
      const vecs = await embed(model, items, 'Reading line');
      const [qv] = await embed(model, [query], 'Reading the search');
      const res = items.map((text, i) => ({ text, line: all.indexOf(text) + 1, score: dot(qv, vecs[i]) })).sort((a, b) => b.score - a.score);
      const top = res.slice(0, 25);
      setChildren(
        out,
        res[0].score < 0.25 ? notice('Nothing here is really close to your search. These are the nearest lines.', 'warn') : null,
        panel(
          {
            title: `Closest matches (${top.length} of ${res.length})`,
            actions: [copyButton(() => top.map((r) => r.text).join('\n')), downloadButton('CSV', () => toCsv([['rank', 'position', 'match', 'text'], ...res.map((r, i) => [i + 1, r.line, r.score.toFixed(4), r.text])]), 'search-results.csv', 'text/csv')],
          },
          top.map((r) => scoreBar([r.text, ' ', h('span', { class: 'tk-hint' }, `(${unit === 'lines' ? 'line' : 'passage'} ${r.line})`)], r.score)),
        ),
      );
    });
  }
  root.append(
    stack(
      panel(
        null,
        h(
          'div',
          { class: 'tk-options' },
          field('Language', select(MODEL_OPTIONS, { value: model, onChange: (v) => ((model = v), ai.refresh()) })),
          field('Search in', segmented([{ value: 'lines', label: 'Lines' }, { value: 'passages', label: 'Passages of a document' }], { value: unit, onChange: (v) => (unit = v) })),
        ),
      ),
      ai.el,
      panel({ title: 'Text to search', actions: [open] }, src),
      panel(null, field('Search by meaning', q, 'Use your own words. The matching line does not need to contain them.'), row(runBtn)),
      out,
    ),
  );
};

// ---------------------------------------------------------------------------
// Similarity
// ---------------------------------------------------------------------------
const textSimilarity: ToolMount = (root, ctx) => {
  let model = 'en';
  const ai = createAi(ctx, { models: () => [MODELS[model]], keeps: 'your text' });
  const embed = embedder(ai);
  const a = textarea({ rows: 9, value: 'The meeting was moved to Monday because the manager is travelling. Please send your reports before the weekend.', attrs: { 'aria-label': 'First text' } });
  const b = textarea({ rows: 9, value: 'Since our boss is away on a trip, we will meet on Monday instead. Lunch will be served after the session.', attrs: { 'aria-label': 'Second text' } });
  const out = h('div', { class: 'tk-col' });
  const runBtn = button('Compare', { variant: 'primary', size: 'lg', icon: 'arrow-left-right', onClick: () => go() });

  function go() {
    const ta = a.value.trim();
    const tb = b.value.trim();
    if (!ta || !tb) return toast('Fill in both texts', 'error');
    if (ta.length + tb.length > 100000) return toast('Please use at most 100,000 characters in total', 'error');
    void ai.job(runBtn, async () => {
      const sa = ta.split(/\n+/).flatMap(sentences);
      const sb = tb.split(/\n+/).flatMap(sentences);
      const va = await embed(model, sa, 'Reading sentence');
      const vb = await embed(model, sb, 'Reading sentence');
      const pa = await embed(model, passages(ta, 700), 'Reading part');
      const pb = await embed(model, passages(tb, 700), 'Reading part');
      const score = Math.max(0, Math.min(1, dot(centre(pa), centre(pb))));
      const wa = new Set(wordsOf(ta.toLowerCase()));
      const wb = new Set(wordsOf(tb.toLowerCase()));
      const both = [...wa].filter((w) => wb.has(w)).length;
      const overlap = both / (wa.size + wb.size - both || 1);
      const match = (from: Float32Array[], to: Float32Array[]) =>
        from.map((v) => {
          let best = 0;
          let s = -1;
          to.forEach((w, i) => {
            const d = dot(v, w);
            if (d > s) {
              s = d;
              best = i;
            }
          });
          return { best, s: Math.max(0, s) };
        });
      const ab = match(va, vb);
      const ba = match(vb, va);
      const verdict = score > 0.85 ? 'Almost the same meaning' : score > 0.65 ? 'Very similar' : score > 0.4 ? 'Related topic' : score > 0.2 ? 'Loosely related' : 'Different topics';
      const onlyList = (title: string, list: string[]) =>
        list.length ? panel(title, h('ul', { style: 'margin:0;padding-left:20px' }, list.slice(0, 50).map((s) => h('li', null, s)))) : null;
      setChildren(
        out,
        statGrid([
          { label: 'Similarity in meaning', value: Math.round(score * 100) + '%', big: true, hint: verdict },
          { label: 'Shared words', value: Math.round(overlap * 100) + '%', hint: 'Different words, same idea gives a low number here' },
        ]),
        panel(
          { title: 'Closest sentences', actions: [downloadButton('CSV', () => toCsv([['first text', 'closest in second text', 'similarity'], ...sa.map((s, i) => [s, sb[ab[i].best], ab[i].s.toFixed(4)])]), 'text-similarity.csv', 'text/csv')] },
          table(['First text', 'Closest in the second text', 'Match'], sa.slice(0, 300).map((s, i) => [s, sb[ab[i].best], Math.round(ab[i].s * 100) + '%'])),
        ),
        onlyList('Only in the first text', sa.filter((_, i) => ab[i].s < 0.45)),
        onlyList('Only in the second text', sb.filter((_, i) => ba[i].s < 0.45)),
        h('div', { class: 'tk-hint' }, 'This measures meaning, not copying. A high score does not prove plagiarism, and opposite statements about the same topic can still score high.'),
      );
    });
  }
  root.append(
    stack(
      panel(null, field('Language', select(MODEL_OPTIONS, { value: model, onChange: (v) => ((model = v), ai.refresh()) }), 'The larger model can also compare a text with its translation.')),
      ai.el,
      h('div', { class: 'tk-grid-2' }, panel('First text', a), panel('Second text', b)),
      row(runBtn),
      out,
    ),
  );
};

// ---------------------------------------------------------------------------
// Keywords
// ---------------------------------------------------------------------------
const keywordExtractor: ToolMount = (root, ctx) => {
  let model = 'en';
  let maxWords = 3;
  let count = 15;
  let ranked: (Phrase & { ai?: boolean })[] | null = null;
  const ai = createAi(ctx, { models: () => [MODELS[model]], keeps: 'your text' });
  const embed = embedder(ai);
  const src = textarea({
    rows: 11,
    value:
      'Rooftop solar panels turn sunlight into electricity for the home. A typical family needs a three kilowatt system, which covers about 300 square feet of roof. Net metering lets the household send extra electricity to the grid and lowers the monthly bill. The government subsidy pays part of the installation cost, and most solar panels carry a performance warranty of 25 years. Before installation, check the roof for shade, because shade on one panel can reduce the output of the whole solar system.',
    attrs: { 'aria-label': 'Text' },
    onInput: debounce(() => {
      ranked = null;
      show();
    }, 200),
  });
  const out = h('div', { class: 'tk-col' });
  const countLabel = h('span', { class: 'tk-val' }, '15');
  const countR = range({ min: 5, max: 50, value: count, onInput: (v) => ((count = v), (countLabel.textContent = String(v)), show()) });
  countR.setAttribute('aria-label', 'Number of keywords');
  const runBtn = button('Improve ranking with AI', { variant: 'primary', size: 'lg', icon: 'sparkles', onClick: () => go() });

  function show() {
    const list = (ranked ?? keyPhrases(src.value.slice(0, 200000), maxWords)).slice(0, count);
    // The AI pass picks varied phrases first; show the chosen ones from strongest to weakest.
    if (ranked) list.sort((a, b) => b.score - a.score);
    if (!list.length) return setChildren(out, notice('Paste some text to see its keywords.', 'info'));
    const tag = (s: string) => '#' + wordsOf(s).map((w) => w.charAt(0).toUpperCase() + w.slice(1).replace(/['’.-]/g, '')).join('');
    setChildren(
      out,
      panel(
        {
          title: ranked ? 'Keywords, ranked by meaning' : 'Keywords, ranked by frequency',
          actions: [
            copyButton(() => list.map((k) => k.text).join(', '), 'Copy list'),
            copyButton(() => list.map((k) => tag(k.text)).join(' '), 'Copy hashtags'),
            downloadButton('CSV', () => toCsv([['keyword', 'times', 'score'], ...list.map((k) => [k.text, k.count, k.score.toFixed(3)])]), 'keywords.csv', 'text/csv'),
          ],
        },
        h('div', { class: 'tk-grid-2' }, list.map((k) => scoreBar([k.text, ' ', h('span', { class: 'tk-hint' }, `× ${k.count}`)], k.score))),
      ),
    );
  }

  function go() {
    const text = src.value.trim();
    if (wordsOf(text).length < 10) return toast('Paste at least a few sentences', 'error');
    void ai.job(runBtn, async () => {
      const cands = keyPhrases(text.slice(0, 200000), maxWords).slice(0, 120);
      if (!cands.length) throw new Error('No key phrases were found in this text.');
      const doc = centre(await embed(model, passages(text, 700).slice(0, 60), 'Reading part'));
      const vecs = await embed(model, cands.map((c) => c.text), 'Checking phrase');
      const rel = vecs.map((v) => dot(doc, v));
      const lo = Math.min(...rel);
      const hi = Math.max(...rel);
      const base = cands.map((c, i) => 0.75 * ((rel[i] - lo) / (hi - lo || 1)) + 0.25 * c.score);
      // Maximal marginal relevance: relevant to the text, but not a repeat of a chosen phrase.
      const left = cands.map((_, i) => i);
      const picked: number[] = [];
      while (left.length && picked.length < 50) {
        let bi = 0;
        let bs = -Infinity;
        left.forEach((i, k) => {
          const rep = picked.reduce((m, p) => Math.max(m, dot(vecs[i], vecs[p])), 0);
          const s = 0.7 * base[i] - 0.3 * rep;
          if (s > bs) {
            bs = s;
            bi = k;
          }
        });
        picked.push(left.splice(bi, 1)[0]);
      }
      ranked = picked.map((i) => ({ ...cands[i], score: base[i] }));
      show();
    });
  }
  root.append(
    stack(
      panel('Text', src),
      panel(
        null,
        h(
          'div',
          { class: 'tk-options' },
          field('Longest phrase', select([{ value: '1', label: 'Single words' }, { value: '2', label: '2 words' }, { value: '3', label: '3 words' }, { value: '4', label: '4 words' }], { value: '3', onChange: (v) => { maxWords = Number(v); ranked = null; show(); } })),
          h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'How many ', countLabel), countR),
          field('AI language', select(MODEL_OPTIONS, { value: model, onChange: (v) => ((model = v), ai.refresh()) })),
        ),
      ),
      out,
      h('div', { class: 'tk-hint' }, 'The list above needs no download. The AI button compares every phrase with the meaning of the whole text.'),
      ai.el,
      row(runBtn),
    ),
  );
  show();
};

export default {
  'ai-semantic-search': semanticSearch,
  'ai-text-similarity': textSimilarity,
  'ai-keyword-extractor': keywordExtractor,
} as Record<string, ToolMount>;
