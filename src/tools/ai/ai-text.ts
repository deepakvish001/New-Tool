/** AI tools for text: translate, summarise, sentiment, own-label classification, names, questions. */
import {
  h,
  stack,
  panel,
  row,
  field,
  select,
  segmented,
  checkbox,
  input,
  textarea,
  button,
  notice,
  statGrid,
  setChildren,
  outputArea,
  copyButton,
  downloadButton,
  table,
  badge,
  toast,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { createAi, passages, scoreBar, sentences, toCsv, type ModelSpec } from './_ai-runtime';
import { keySentences } from './_ai-words';

const firstOf = (r: any) => (Array.isArray(r) ? r[0] : r);

// ---------------------------------------------------------------------------
// Translator
// ---------------------------------------------------------------------------
const LANG: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  ru: 'Russian',
  ar: 'Arabic',
  zh: 'Chinese (Simplified)',
  id: 'Indonesian',
};
const opus = (a: string, b: string): ModelSpec => ({
  task: 'translation',
  id: `Xenova/opus-mt-${a}-${b}`,
  name: `OPUS-MT ${LANG[a]} to ${LANG[b]}`,
  dtype: 'q8',
  mb: 117,
});

/** These models sometimes get stuck and repeat a phrase. Keep it once unless the source repeats too. */
function dropRepeats(source: string, out: string): string {
  const rep = /(\S.{1,60}?)(?:[\s,，、]*\1){2,}/gu;
  if (source.match(rep)) return out;
  return out.replace(rep, (all, unit) => (/\p{L}/u.test(unit) ? unit : all)).trim();
}

const translator: ToolMount = (root, ctx) => {
  let from = 'en';
  let to = 'hi';
  const steps = (): ModelSpec[] => (from === to ? [] : from === 'en' || to === 'en' ? [opus(from, to)] : [opus(from, 'en'), opus('en', to)]);
  const ai = createAi(ctx, { models: steps, keeps: 'your text' });
  const opts = Object.entries(LANG).map(([value, label]) => ({ value, label }));
  const pivot = h('div', { class: 'tk-hint' });
  const update = () => {
    const via = from !== 'en' && to !== 'en' && from !== to;
    const notes = [
      via ? `${LANG[from]} to ${LANG[to]} goes through English, so two models are used and small details can shift.` : '',
      to === 'hi' ? 'The model for translating into Hindi is weaker than the others: longer sentences often come out wrong, so read the result before you use it.' : '',
    ].filter(Boolean);
    pivot.hidden = !notes.length;
    pivot.textContent = notes.join(' ');
    src.dir = from === 'ar' ? 'rtl' : 'auto';
    out.textarea.dir = to === 'ar' ? 'rtl' : 'auto';
    ai.refresh();
  };
  const fromSel = select(opts, { value: from, onChange: (v) => ((from = v), update()) });
  const toSel = select(opts, { value: to, onChange: (v) => ((to = v), update()) });
  const src = textarea({
    rows: 10,
    value: 'Good morning!\nThe meeting is at five o\'clock tomorrow.\nI want to buy a new phone.',
    placeholder: 'Type or paste text to translate',
    attrs: { 'aria-label': 'Text to translate' },
  });
  const out = outputArea({ title: 'Translation', rows: 10, filename: 'translation.txt', placeholder: 'The translation appears here' });
  const swap = button('Swap', {
    icon: 'arrow-left-right',
    onClick: () => {
      if (ai.running) return;
      [from, to] = [to, from];
      fromSel.value = from;
      toSel.value = to;
      if (out.get()) {
        src.value = out.get();
        out.set('');
      }
      update();
    },
  });
  const runBtn = button('Translate', { variant: 'primary', size: 'lg', icon: 'globe', onClick: () => go() });

  function go() {
    const text = src.value;
    if (!text.trim()) return toast('Type some text first', 'error');
    if (from === to) return toast('Choose two different languages', 'error');
    if (text.length > 50000) return toast('Please translate at most 50,000 characters at a time', 'error');
    const chain = steps();
    void ai.job(runBtn, async () => {
      out.set('');
      let lines = text.replace(/\r/g, '').split('\n');
      for (const [si, spec] of chain.entries()) {
        const target = si === chain.length - 1 ? to : 'en';
        const work = lines.map((l) => (l.trim() ? passagesPerSentence(l) : []));
        const total = work.reduce((n, w) => n + w.length, 0);
        let n = 0;
        const done: string[] = [];
        for (const parts of work) {
          const res: string[] = [];
          for (const p of parts) {
            // Sentences go one at a time: padding in batches makes these models repeat themselves.
            const r = firstOf(await ai.run(spec, [p], { options: { max_new_tokens: Math.min(480, Math.ceil(p.length * 1.2) + 30) } }));
            res.push(dropRepeats(p, String(r.translation_text ?? '').trim()));
            n++;
            ai.progress((si + n / total) / chain.length, `Sentence ${n} of ${total}` + (chain.length > 1 ? ` (step ${si + 1} of 2)` : ''));
            if (si === chain.length - 1) out.set([...done, res.join(target === 'zh' ? '' : ' ')].join('\n'));
          }
          done.push(res.join(target === 'zh' ? '' : ' '));
        }
        lines = done;
      }
      out.set(lines.join('\n'));
    });
  }
  root.append(
    stack(
      panel(null, h('div', { class: 'tk-options' }, field('From', fromSel), swap, field('To', toSel)), pivot),
      ai.el,
      h('div', { class: 'tk-grid-2' }, panel('Text', src), out.el),
      row(runBtn),
      h('div', { class: 'tk-hint' }, 'Models: OPUS-MT by the Language Technology Research Group at the University of Helsinki (Apache 2.0 / CC BY 4.0). Machine translation can be wrong: have legal, medical or official text checked by a person.'),
    ),
  );
  update();
};
/** One sentence per item; very long sentences are cut at a space. */
const passagesPerSentence = (line: string) => sentences(line).flatMap((s) => passages(s, 450));

// ---------------------------------------------------------------------------
// Summariser
// ---------------------------------------------------------------------------
const SAMPLE_ARTICLE = `The Indian Railways network is one of the largest in the world, with more than 68,000 kilometres of route and over 7,000 stations. Every day it carries more than 20 million passengers, which is close to the population of Australia. The first passenger train in the country ran between Bombay and Thane in April 1853, covering 34 kilometres with 400 people on board. After independence the many regional and princely railways were merged into a single national system. Electrification has been a priority in the last decade, and almost all broad gauge routes now have overhead wires, which has cut diesel use sharply. New semi-high-speed trains have shortened travel between large cities, while suburban services remain the backbone of daily life in Mumbai, Kolkata and Chennai. Freight pays most of the bills: coal, cement, iron ore and food grain together bring in roughly two thirds of the revenue, and this income keeps passenger fares low.`;

const summarizer: ToolMount = (root, ctx) => {
  const MODELS: Record<string, ModelSpec & { chunk: number }> = {
    small: { task: 'summarization', id: 'onnx-community/text_summarization-ONNX', name: 'T5 Small (fine-tuned for summaries)', dtype: 'q8', mb: 80, chunk: 1700 },
    bart: { task: 'summarization', id: 'Xenova/distilbart-cnn-6-6', name: 'DistilBART CNN', dtype: 'q8', mb: 287, chunk: 3300 },
  };
  let mode = 'quick';
  const ai = createAi(ctx, { models: () => (MODELS[mode] ? [MODELS[mode]] : []), keeps: 'your text' });
  const src = textarea({ rows: 12, value: SAMPLE_ARTICLE, placeholder: 'Paste an article, report or email', attrs: { 'aria-label': 'Text to summarise' }, onInput: () => mode === 'quick' && quick() });
  const length = select(
    [
      { value: 'short', label: 'Short' },
      { value: 'medium', label: 'Medium' },
      { value: 'long', label: 'Long' },
    ],
    { value: 'medium', onChange: () => mode === 'quick' && quick() },
  );
  const bullets = checkbox('Bullet points', { onChange: () => render() });
  const out = outputArea({ title: 'Summary', rows: 8, filename: 'summary.txt' });
  const stats = statGrid();
  const runBtn = button('Summarise with AI', { variant: 'primary', size: 'lg', icon: 'sparkles', onClick: () => go() });
  let result: string[] = [];
  const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

  function render() {
    out.set(result.length ? (bullets.input.checked ? result.map((s) => '- ' + s).join('\n') : result.join(' ')) : '');
    const a = words(src.value);
    const b = words(result.join(' '));
    stats.update([
      { label: 'Original', value: a + ' words' },
      { label: 'Summary', value: b + ' words' },
      { label: 'Shorter by', value: a && b ? Math.max(0, Math.round((1 - b / a) * 100)) + '%' : '—' },
    ]);
  }
  function quick() {
    const n = { short: 2, medium: 4, long: 7 }[length.value as 'short'] ?? 4;
    result = keySentences(src.value.slice(0, 200000), n);
    render();
  }
  function sync() {
    ai.el.hidden = mode === 'quick';
    runBtn.hidden = mode === 'quick';
    ai.refresh();
    if (mode === 'quick') quick();
  }
  function go() {
    const spec = MODELS[mode];
    const text = src.value.replace(/\s+/g, ' ').trim();
    if (words(text) < 25) return toast('Paste at least a few sentences', 'error');
    if (text.length > 120000) return toast('Please use at most 120,000 characters at a time', 'error');
    void ai.job(runBtn, async () => {
      result = [];
      render();
      const parts = passages(text, spec.chunk);
      const max = { short: 45, medium: 90, long: 160 }[length.value as 'short'] ?? 90;
      const acc: string[] = [];
      for (const [i, p] of parts.entries()) {
        const cap = Math.max(24, Math.min(max, Math.ceil(words(p) * 0.9)));
        const r = firstOf(await ai.run(spec, [p], { options: { max_new_tokens: cap, no_repeat_ngram_size: 3 } }));
        for (const s of sentences(String(r.summary_text ?? '').replace(/\s+([.,;:!?])/g, '$1').trim())) {
          // The token limit can cut the last sentence: keep it only when it is the sole one.
          const complete = /[.!?।]["')\]]?$/.test(s);
          if (!complete && acc.length) continue;
          const norm = s.toLowerCase();
          if (!acc.some((x) => x.toLowerCase() === norm)) acc.push(s.charAt(0).toUpperCase() + s.slice(1));
        }
        result = [...acc];
        render();
        ai.progress((i + 1) / parts.length, `Part ${i + 1} of ${parts.length}`);
      }
      if (!acc.length) throw new Error('The model returned no summary for this text. Try the quick mode.');
    });
  }
  root.append(
    stack(
      panel(
        null,
        h(
          'div',
          { class: 'tk-options' },
          field(
            'Method',
            select(
              [
                { value: 'quick', label: 'Key sentences (instant, no download)' },
                { value: 'small', label: 'AI rewrite, small model (80 MB, English)' },
                { value: 'bart', label: 'AI rewrite, better model (287 MB, English)' },
              ],
              { value: mode, onChange: (v) => ((mode = v), sync()) },
            ),
          ),
          field('Length', length),
          bullets,
        ),
      ),
      ai.el,
      h('div', { class: 'tk-grid-2' }, panel('Text', src), h('div', { class: 'tk-col' }, out.el, stats)),
      row(runBtn),
      h('div', { class: 'tk-hint' }, 'Long texts are summarised part by part. AI summaries can leave out or change facts, so check names and numbers against the original.'),
    ),
  );
  sync();
};

// ---------------------------------------------------------------------------
// Sentiment
// ---------------------------------------------------------------------------
const sentiment: ToolMount = (root, ctx) => {
  const MODELS: Record<string, ModelSpec> = {
    multi: { task: 'text-classification', id: 'Xenova/distilbert-base-multilingual-cased-sentiments-student', name: 'DistilBERT Multilingual Sentiment', dtype: 'q8', mb: 139 },
    en: { task: 'text-classification', id: 'Xenova/distilbert-base-uncased-finetuned-sst-2-english', name: 'DistilBERT SST-2', dtype: 'q8', mb: 68 },
  };
  let model = 'multi';
  const ai = createAi(ctx, { models: () => [MODELS[model]], keeps: 'your text' });
  const src = textarea({
    rows: 9,
    value: 'The delivery was quick and the packing was excellent.\nThe battery dies in two hours. Very disappointed.\nThe parcel came on Tuesday.\nयह फोन बहुत अच्छा है, पैसे वसूल!',
    attrs: { 'aria-label': 'Reviews or comments' },
  });
  let split = 'lines';
  const out = h('div', { class: 'tk-col' });
  const runBtn = button('Analyse', { variant: 'primary', size: 'lg', icon: 'sparkles', onClick: () => go() });
  const KIND: Record<string, ['ok' | 'bad' | 'warn', string]> = { positive: ['ok', 'Positive'], negative: ['bad', 'Negative'], neutral: ['warn', 'Neutral'] };

  function go() {
    const items = (split === 'lines' ? src.value.split(/\n+/).map((s) => s.trim()).filter(Boolean) : split === 'sentences' ? sentences(src.value) : passages(src.value, 1200)).slice(0, 2000);
    if (!items.length) return toast('Paste some text first', 'error');
    void ai.job(runBtn, async () => {
      const res: { text: string; label: string; score: number; scores: Record<string, number> }[] = [];
      for (const [i, t] of items.entries()) {
        let r = await ai.run(MODELS[model], [t], { options: { top_k: null } });
        if (Array.isArray(r?.[0])) r = r[0];
        const scores: Record<string, number> = {};
        for (const x of r) scores[String(x.label).toLowerCase()] = x.score;
        const [label, score] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
        res.push({ text: t, label, score, scores });
        ai.progress((i + 1) / items.length, `${i + 1} of ${items.length}`);
      }
      const count = (l: string) => res.filter((r) => r.label === l).length;
      const mood = res.reduce((s, r) => s + (r.scores.positive ?? 0) - (r.scores.negative ?? 0), 0) / res.length;
      setChildren(
        out,
        statGrid([
          { label: 'Overall mood', value: mood > 0.2 ? 'Positive' : mood < -0.2 ? 'Negative' : 'Mixed or neutral', big: true, hint: `Score ${mood >= 0 ? '+' : ''}${mood.toFixed(2)} on a scale of -1 to +1` },
          { label: 'Positive', value: count('positive') },
          model === 'multi' ? { label: 'Neutral', value: count('neutral') } : { label: 'Texts', value: res.length },
          { label: 'Negative', value: count('negative') },
        ]),
        row(
          downloadButton('CSV', () => toCsv([['text', 'sentiment', 'confidence', 'positive', 'neutral', 'negative'], ...res.map((r) => [r.text, r.label, ...[r.score, r.scores.positive, r.scores.neutral, r.scores.negative].map((v) => (v === undefined ? '' : v.toFixed(4)))])]), 'sentiment.csv', 'text/csv'),
        ),
        table(
          ['Text', 'Sentiment', 'Confidence'],
          res.map((r) => [r.text, badge((KIND[r.label] ?? ['', r.label])[1], (KIND[r.label] ?? ['' as any])[0]), Math.round(r.score * 100) + '%']),
        ),
        res.some((r) => r.score < 0.6) ? h('div', { class: 'tk-hint' }, 'A confidence below 60% means the model is close to guessing. Read those lines yourself.') : null,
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
          field('Language', select([{ value: 'multi', label: 'Hindi, English and others (139 MB)' }, { value: 'en', label: 'English only, no neutral (68 MB)' }], { value: model, onChange: (v) => ((model = v), ai.refresh()) })),
          field('Rate each', segmented([{ value: 'lines', label: 'Line' }, { value: 'sentences', label: 'Sentence' }, { value: 'all', label: 'Whole text' }], { value: split, onChange: (v) => (split = v) })),
        ),
      ),
      ai.el,
      panel('Reviews, comments or messages', src),
      row(runBtn),
      out,
    ),
  );
};

// ---------------------------------------------------------------------------
// Zero-shot classifier
// ---------------------------------------------------------------------------
const textClassifier: ToolMount = (root, ctx) => {
  const MODEL: ModelSpec = { task: 'zero-shot-classification', id: 'Xenova/nli-deberta-v3-xsmall', name: 'DeBERTa v3 XSmall NLI', dtype: 'q8', mb: 96 };
  const ai = createAi(ctx, { models: () => [MODEL], keeps: 'your text' });
  const src = textarea({
    rows: 8,
    value: 'My parcel is three days late and nobody answers the phone.\nI was charged twice for the same order.\nHow do I reset my password?\nThank you, the new update works perfectly!',
    attrs: { 'aria-label': 'Texts to sort' },
  });
  const labels = input({ value: 'delivery problem, payment problem, account help, praise', attrs: { 'aria-label': 'Labels' } });
  const template = input({ value: 'This text is about {}.', attrs: { 'aria-label': 'Sentence pattern' } });
  const multi = checkbox('A text can have several labels');
  const perLine = checkbox('Treat every line as a separate text', { checked: true });
  const out = h('div', { class: 'tk-col' });
  const runBtn = button('Sort into labels', { variant: 'primary', size: 'lg', icon: 'sparkles', onClick: () => go() });

  function go() {
    const labs = [...new Set(labels.value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean))];
    const items = (perLine.input.checked ? src.value.split(/\n+/) : [src.value]).map((s) => s.trim()).filter(Boolean);
    if (labs.length < 2) return toast('Enter at least two labels, separated by commas', 'error');
    if (labs.length > 20) return toast('Use at most 20 labels', 'error');
    if (!items.length) return toast('Paste some text first', 'error');
    if (items.length > 500) return toast('Use at most 500 lines at a time', 'error');
    const tpl = template.value.includes('{}') ? template.value : 'This text is about {}.';
    void ai.job(runBtn, async () => {
      const res: { text: string; labels: string[]; scores: number[] }[] = [];
      for (const [i, t] of items.entries()) {
        const r = firstOf(await ai.run(MODEL, [t.slice(0, 2000), labs], { options: { multi_label: multi.input.checked, hypothesis_template: tpl } }));
        res.push({ text: t, labels: r.labels, scores: r.scores });
        ai.progress((i + 1) / items.length, `${i + 1} of ${items.length}`);
      }
      const pick = (r: (typeof res)[number]) => (multi.input.checked ? r.labels.filter((_, i) => r.scores[i] >= 0.5) : [r.labels[0]]);
      setChildren(
        out,
        res.length > 1 ? statGrid(labs.map((l) => ({ label: l, value: res.filter((r) => pick(r).includes(l)).length }))) : null,
        row(downloadButton('CSV', () => toCsv([['text', 'label', ...labs], ...res.map((r) => [r.text, pick(r).join('; '), ...labs.map((l) => r.scores[r.labels.indexOf(l)].toFixed(4))])]), 'labelled-text.csv', 'text/csv')),
        res.slice(0, 100).map((r) =>
          panel(null, h('div', { style: 'overflow-wrap:anywhere;font-weight:600' }, r.text.length > 300 ? r.text.slice(0, 300) + '…' : r.text), r.labels.slice(0, 5).map((l, i) => scoreBar(l, r.scores[i]))),
        ),
        res.length > 100 ? notice(`Showing the first 100 of ${res.length}. The CSV has all of them.`, 'info') : null,
      );
    });
  }
  root.append(
    stack(
      ai.el,
      panel(
        null,
        field('Your labels (separated by commas)', labels, 'Short, clear phrases work best. No training is needed.'),
        field('Texts', src),
        h('div', { class: 'tk-options' }, perLine, multi),
        h('details', null, h('summary', { style: 'cursor:pointer' }, 'Sentence pattern'), field('Pattern', template, '{} is replaced by each label. For moods try "The writer feels {}." The model works best in English.')),
      ),
      row(runBtn),
      out,
    ),
  );
};

// ---------------------------------------------------------------------------
// Named entities
// ---------------------------------------------------------------------------
type Ent = { type: string; text: string; start: number; end: number; score: number };
const TYPES: Record<string, { label: string; plural: string; color: string }> = {
  PER: { label: 'Person', plural: 'People', color: '#2563eb' },
  LOC: { label: 'Place', plural: 'Places', color: '#16a34a' },
  ORG: { label: 'Organisation', plural: 'Organisations', color: '#d97706' },
  MISC: { label: 'Other', plural: 'Other names', color: '#9333ea' },
};

const nameExtractor: ToolMount = (root, ctx) => {
  const MODEL: ModelSpec = { task: 'token-classification', id: 'Xenova/bert-base-NER', name: 'BERT Base NER', dtype: 'q8', mb: 110 };
  const ai = createAi(ctx, { models: () => [MODEL], keeps: 'your text' });
  const src = textarea({
    rows: 9,
    value: 'Priya Raghunathan joined Tata Consultancy Services in Bengaluru after finishing her degree at the University of Oxford. She will present the project with Rahul Mehta at the World Economic Forum in Davos.',
    attrs: { 'aria-label': 'Text with names' },
  });
  const out = h('div', { class: 'tk-col' });
  const runBtn = button('Find names', { variant: 'primary', size: 'lg', icon: 'search', onClick: () => go() });

  /** Locate a decoded entity in the text, ignoring spacing added by the tokenizer. */
  function locate(text: string, word: string, from: number): [number, number] | null {
    const chars = [...word.replace(/[\s\-‐‑–'’.]+/g, '')].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!chars.length) return null;
    // The tokenizer drops hyphens and changes spacing. Prefer a match at the start of a word, so
    // that "US" is not found inside "BUS".
    const body = chars.join("[\\s\\-‐‑–'’.]*");
    for (const lead of ['(?<![\\p{L}\\p{M}\\p{N}])', '']) {
      const re = new RegExp(lead + body, 'gu');
      re.lastIndex = from;
      const m = re.exec(text);
      if (m) return [m.index, m.index + m[0].length];
    }
    return null;
  }

  function go() {
    const text = src.value;
    if (!text.trim()) return toast('Paste some text first', 'error');
    if (text.length > 200000) return toast('Please use at most 200,000 characters at a time', 'error');
    void ai.job(runBtn, async () => {
      const parts = text.split(/\n+/).filter((l) => l.trim()).flatMap((l) => passages(l, 900));
      const ents: Ent[] = [];
      let cursor = 0;
      for (const [i, p] of parts.entries()) {
        const raw: any[] = await ai.run(MODEL, [p], { options: { aggregation_strategy: 'simple' } });
        const merged: { g: string; w: string; s: number; n: number }[] = [];
        for (const e of raw) {
          const g = String(e.entity_group ?? e.entity ?? '').replace(/^[BI]-/, '');
          const last = merged[merged.length - 1];
          if (String(e.word).startsWith('##')) {
            // A continued word piece: glue it to the previous name.
            if (last) {
              last.w += e.word.slice(2);
              last.s += e.score;
              last.n++;
            }
            continue;
          }
          merged.push({ g, w: e.word, s: e.score, n: 1 });
        }
        for (const m of merged) {
          const at = locate(text, m.w, cursor);
          if (!at || !TYPES[m.g] || m.s / m.n < 0.6) continue;
          let [a, b] = at;
          // Grow to whole words.
          while (a > 0 && /[\p{L}\p{M}\p{N}]/u.test(text[a - 1])) a--;
          while (b < text.length && /[\p{L}\p{M}\p{N}]/u.test(text[b])) b++;
          const prev = ents[ents.length - 1];
          if (prev && a < prev.end) continue;
          if (prev && prev.type === m.g && /^[ '-]?$/.test(text.slice(prev.end, a)) && m.g === 'PER') {
            prev.end = b;
            prev.text = text.slice(prev.start, b);
          } else ents.push({ type: m.g, text: text.slice(a, b), start: a, end: b, score: m.s / m.n });
          cursor = b;
        }
        ai.progress((i + 1) / parts.length, `Part ${i + 1} of ${parts.length}`);
      }
      show(text, ents);
    });
  }

  function show(text: string, ents: Ent[]) {
    if (!ents.length) return setChildren(out, notice('No names were found. The model is trained on English text with normal capital letters.', 'warn'));
    const groups = Object.keys(TYPES).map((t) => {
      const m = new Map<string, number>();
      ents.filter((e) => e.type === t).forEach((e) => m.set(e.text.replace(/\s+/g, ' '), (m.get(e.text.replace(/\s+/g, ' ')) ?? 0) + 1));
      return { t, list: [...m].sort((a, b) => b[1] - a[1]) };
    });
    const marked: (Node | string)[] = [];
    let p = 0;
    let anon = '';
    const ids = new Map<string, string>();
    const next: Record<string, number> = {};
    for (const e of ents) {
      const c = TYPES[e.type].color;
      marked.push(text.slice(p, e.start), h('mark', { title: TYPES[e.type].label, style: `background:color-mix(in srgb, ${c} 22%, transparent);color:inherit;border-bottom:2px solid ${c};border-radius:4px;padding:0 3px` }, e.text));
      const key = e.type + '|' + e.text.toLowerCase();
      if (!ids.has(key)) ids.set(key, `[${TYPES[e.type].label.toUpperCase()} ${(next[e.type] = (next[e.type] ?? 0) + 1)}]`);
      anon += text.slice(p, e.start) + ids.get(key);
      p = e.end;
    }
    marked.push(text.slice(p));
    anon += text.slice(p);
    const hidden = outputArea({ title: 'Text with names replaced', rows: 7, filename: 'names-replaced.txt' });
    hidden.set(anon);
    setChildren(
      out,
      row(
        Object.values(TYPES).map((t) => h('span', { style: 'display:inline-flex;gap:6px;align-items:center;font-size:.85rem' }, h('span', { style: `width:10px;height:10px;border-radius:3px;background:${t.color}` }), t.label)),
        downloadButton('CSV', () => toCsv([['name', 'type', 'times'], ...groups.flatMap((g) => g.list.map(([n, c]) => [n, TYPES[g.t].label, c]))]), 'names.csv', 'text/csv'),
      ),
      panel('Highlighted text', h('div', { style: 'white-space:pre-wrap;line-height:1.8;overflow-wrap:anywhere' }, marked)),
      h(
        'div',
        { class: 'tk-grid-2' },
        groups
          .filter((g) => g.list.length)
          .map((g) => panel({ title: `${TYPES[g.t].plural} (${g.list.length})`, actions: [copyButton(() => g.list.map((x) => x[0]).join('\n'))] }, h('div', { class: 'tk-row' }, g.list.map(([n, c]) => badge(c > 1 ? `${n} × ${c}` : n))))),
      ),
      hidden.el,
      h('div', { class: 'tk-hint' }, 'Automatic detection misses some names. Read the text again before you share it as anonymous.'),
    );
  }
  root.append(stack(ai.el, panel('Text (English)', src), row(runBtn), out));
};

// ---------------------------------------------------------------------------
// Question answering
// ---------------------------------------------------------------------------
const questionAnswer: ToolMount = (root, ctx) => {
  const MODEL: ModelSpec = { task: 'question-answering', id: 'Xenova/distilbert-base-cased-distilled-squad', name: 'DistilBERT SQuAD', dtype: 'q8', mb: 66 };
  const ai = createAi(ctx, { models: () => [MODEL], keeps: 'your text' });
  const src = textarea({ rows: 11, value: SAMPLE_ARTICLE, placeholder: 'Paste the document here', attrs: { 'aria-label': 'Document' } });
  const q = input({ value: 'When did the first passenger train run?', placeholder: 'Ask a question', attrs: { 'aria-label': 'Question' } });
  const runBtn = button('Find the answer', { variant: 'primary', size: 'lg', icon: 'search', onClick: () => go() });
  const out = h('div', { class: 'tk-col' });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !runBtn.disabled) go();
  });

  function go() {
    const text = src.value.replace(/\s+/g, ' ').trim();
    const question = q.value.trim();
    if (!text) return toast('Paste a document first', 'error');
    if (!question) return toast('Type a question first', 'error');
    if (text.length > 200000) return toast('Please use at most 200,000 characters at a time', 'error');
    void ai.job(runBtn, async () => {
      const parts = passages(text, 1300, 300);
      const found: { answer: string; score: number; ctx: string }[] = [];
      for (const [i, p] of parts.entries()) {
        const r = await ai.run(MODEL, [question.slice(0, 300), p], { options: { top_k: 3 } });
        for (const a of Array.isArray(r) ? r.flat() : [r]) if (a?.answer?.trim()) found.push({ answer: a.answer.trim(), score: a.score, ctx: p });
        ai.progress((i + 1) / parts.length, `Reading part ${i + 1} of ${parts.length}`);
      }
      found.sort((a, b) => b.score - a.score);
      const best: typeof found = [];
      for (const f of found) {
        const k = f.answer.toLowerCase();
        if (best.length < 3 && !best.some((b) => b.answer.toLowerCase().includes(k) || k.includes(b.answer.toLowerCase()))) best.push(f);
      }
      if (!best.length) return setChildren(out, notice('No answer was found in this text.', 'warn'));
      setChildren(
        out,
        best[0].score < 0.15 ? notice('The model is not sure. The text may not contain the answer.', 'warn') : null,
        best
          .filter((b, i) => i === 0 || b.score > 0.05)
          .map((b, i) => {
            const at = b.ctx.indexOf(b.answer);
            const a = Math.max(0, at - 160);
            const z = Math.min(b.ctx.length, at + b.answer.length + 160);
            return panel(
              { title: i ? 'Other possible answer' : 'Answer', actions: [copyButton(() => b.answer)] },
              h('div', { style: `font-weight:700;overflow-wrap:anywhere;font-size:${i ? '1.05rem' : '1.4rem'}` }, b.answer),
              at >= 0
                ? h('div', { style: 'color:var(--text-2);line-height:1.6' }, a ? '…' : '', b.ctx.slice(a, at), h('mark', { style: 'background:color-mix(in srgb, var(--accent) 25%, transparent);color:inherit;border-radius:3px' }, b.answer), b.ctx.slice(at + b.answer.length, z), z < b.ctx.length ? '…' : '')
                : null,
              scoreBar('Confidence', b.score),
            );
          }),
      );
    });
  }
  root.append(
    stack(
      ai.el,
      panel('Document (English)', src),
      panel(null, field('Question', q, 'Ask for a fact that is written in the text: who, when, where, how many.'), row(runBtn)),
      out,
    ),
  );
};

export default {
  'ai-translator': translator,
  'ai-text-summarizer': summarizer,
  'ai-sentiment-analyzer': sentiment,
  'ai-text-classifier': textClassifier,
  'ai-name-extractor': nameExtractor,
  'ai-question-answer': questionAnswer,
} as Record<string, ToolMount>;
