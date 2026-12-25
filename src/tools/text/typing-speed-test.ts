// Typing Speed Test: timed passages or common words, live WPM & accuracy, personal best.
import type { ToolMount } from '../types';
import { h, stack, panel, button, segmented, statGrid, textarea, setChildren, persisted, fmt, notice } from '../../lib/ui';
import { injectCss } from '../data/_kit';

injectCss(
  'typing',
  `
.ty-box{position:relative;font-family:var(--mono);font-size:1.32rem;line-height:2.1rem;height:calc(2.1rem * 3 + 24px);overflow:hidden;padding:12px 16px;border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--surface);cursor:text;-webkit-user-select:none;user-select:none;word-break:break-word;white-space:pre-wrap}
.ty-box.focus{border-color:var(--accent);box-shadow:var(--ring)}
.ty-box .c{color:var(--text-3);transition:color .05s}
.ty-box .c.ok{color:var(--text)}
.ty-box .c.bad{color:var(--danger);background:color-mix(in srgb,var(--danger) 16%,transparent);border-radius:3px}
.ty-box .c.cur{box-shadow:inset 2px 0 0 var(--accent);animation:ty-blink 1s steps(1) infinite}
@keyframes ty-blink{50%{box-shadow:inset 2px 0 0 transparent}}
.ty-inner{position:relative}
.ty-hidden{position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;resize:none;border:0;font-size:16px;z-index:2;cursor:text}
.ty-over{position:absolute;inset:0;display:grid;place-items:center;background:color-mix(in srgb,var(--surface) 70%,transparent);backdrop-filter:blur(2px);font-family:var(--font);font-size:1rem;color:var(--text-2);z-index:3;pointer-events:none}
.ty-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}
.ty-time{font-size:2rem;font-weight:750;font-variant-numeric:tabular-nums;color:var(--accent);min-width:80px;text-align:right}
.ty-spark{width:100%;height:90px}
`,
);

const PASSAGES = [
  'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs. How vexingly quick daft zebras jump! Sphinx of black quartz, judge my vow.',
  'Technology is best when it brings people together. Every great tool starts with a simple idea and a lot of patient work. Keep your files on your own device and you never have to wonder where they went.',
  'Monsoon clouds rolled over the hills as the train pulled into the small station. Vendors called out the names of hot snacks, and children pressed their faces to the windows to watch the rain fall on the green fields.',
  'Practice does not make perfect; practice makes progress. Type a little every day, keep your eyes on the screen, and let your fingers learn where the keys are. Speed will come after accuracy.',
  'A good spreadsheet tells a story. Each row is a moment, each column a question, and every chart is an answer waiting to be found. Clean data is the foundation of every confident decision.',
  'The library was quiet except for the soft turning of pages. Sunlight slanted through tall windows, catching dust in the air like tiny stars, while readers lost themselves in worlds far away from the busy street outside.',
  'Writing clear code is a kindness to your future self. Name things carefully, keep functions small, and leave the campsite cleaner than you found it. Tests are notes that explain what the code should do.',
  'On weekends the market fills with color: baskets of mangoes, bundles of fresh coriander, and stacks of bright cloth. Bargaining is part of the fun, and nobody leaves without a cup of sweet, milky tea.',
];
const COMMON = 'the be to of and a in that have it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us'.split(' ');

const mount: ToolMount = (root) => {
  const best = persisted('typing-best', { wpm: 0, acc: 0, at: '' });
  let duration = 60;
  let mode = 'passage';
  let target = '';
  let started = 0;
  let ended = false;
  let timer = 0;
  let errors = 0;
  let typedTotal = 0;
  let samples: number[] = [];
  let lastLen = 0;
  const spans: HTMLSpanElement[] = [];
  const inner = h('div', { class: 'ty-inner' });
  const over = h('div', { class: 'ty-over' }, 'Click here (or just start typing) to begin');
  const ta = textarea({ attrs: { class: 'ty-hidden', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Type the text shown' } }) as HTMLTextAreaElement;
  ta.className = 'ty-hidden';
  const box = h('div', { class: 'ty-box' }, inner, ta, over);
  const time = h('div', { class: 'ty-time' }, '60');
  const live = statGrid();
  const result = h('div');
  const bestBox = h('div', { class: 'tk-hint' });

  function pickText() {
    if (mode === 'passage') {
      const start = Math.floor(Math.random() * PASSAGES.length);
      const parts: string[] = [];
      for (let i = 0; parts.join(' ').length < 1500; i++) parts.push(PASSAGES[(start + i) % PASSAGES.length]);
      return parts.join(' ');
    }
    return Array.from({ length: 300 }, () => COMMON[Math.floor(Math.random() * COMMON.length)]).join(' ');
  }
  function reset() {
    clearInterval(timer);
    target = pickText();
    started = 0;
    ended = false;
    errors = 0;
    typedTotal = 0;
    samples = [];
    lastLen = 0;
    ta.value = '';
    ta.disabled = false;
    spans.length = 0;
    const frag = document.createDocumentFragment();
    for (const ch of target) {
      const s = document.createElement('span');
      s.className = 'c';
      s.textContent = ch;
      spans.push(s);
      frag.append(s);
    }
    inner.replaceChildren(frag);
    inner.style.transform = '';
    spans[0]?.classList.add('cur');
    time.textContent = String(duration);
    over.hidden = false;
    over.textContent = 'Click here (or just start typing) to begin';
    setChildren(result);
    updateLive();
    showBest();
  }
  function showBest() {
    const b = best.get();
    bestBox.textContent = b.wpm ? `Your best: ${b.wpm} WPM at ${b.acc}% accuracy (${b.at})` : 'No personal best yet.';
  }
  function stats() {
    const typed = ta.value;
    let correct = 0;
    for (let i = 0; i < typed.length; i++) if (typed[i] === target[i]) correct++;
    const mins = started ? Math.max(1 / 60, (Math.min(Date.now(), started + duration * 1000) - started) / 60000) : 1;
    const gross = typed.length / 5 / mins;
    const net = correct / 5 / mins;
    const acc = typedTotal ? Math.max(0, ((typedTotal - errors) / typedTotal) * 100) : 100;
    return { gross, net, acc, correct, typed: typed.length, mins };
  }
  function updateLive() {
    const s = stats();
    live.update([
      { label: 'Speed', value: started ? `${Math.round(s.net)} WPM` : '—' },
      { label: 'Accuracy', value: started ? `${fmt(s.acc, 1)}%` : '—' },
      { label: 'Characters', value: `${s.correct}/${s.typed}` },
      { label: 'Errors', value: errors },
    ]);
  }
  function onInput() {
    if (ended) return;
    if (!started) {
      started = Date.now();
      over.hidden = true;
      timer = window.setInterval(tick, 200);
    }
    let v = ta.value;
    if (v.length > target.length) v = ta.value = v.slice(0, target.length);
    if (v.length > lastLen) {
      for (let i = lastLen; i < v.length; i++) {
        typedTotal++;
        if (v[i] !== target[i]) errors++;
      }
    }
    const from = Math.max(0, Math.min(lastLen, v.length) - 1);
    const to = Math.max(lastLen, v.length) + 1;
    for (let i = from; i < Math.min(to, spans.length); i++) {
      const s = spans[i];
      s.className = 'c' + (i < v.length ? (v[i] === target[i] ? ' ok' : ' bad') : '') + (i === v.length ? ' cur' : '');
    }
    lastLen = v.length;
    const cur = spans[v.length];
    if (cur) {
      const lineH = cur.offsetHeight || 34;
      const y = cur.offsetTop;
      const shift = Math.max(0, y - lineH);
      inner.style.transform = `translateY(${-shift}px)`;
    }
    updateLive();
    if (v.length >= target.length) finish();
  }
  function tick() {
    const left = Math.max(0, duration - (Date.now() - started) / 1000);
    time.textContent = String(Math.ceil(left));
    const elapsed = Math.floor((Date.now() - started) / 1000);
    if (elapsed > samples.length && elapsed <= duration) samples.push(Math.round(stats().net));
    if (left <= 0) finish();
  }
  function finish() {
    if (ended) return;
    ended = true;
    clearInterval(timer);
    ta.disabled = true;
    const s = stats();
    const wpm = Math.round(s.net);
    const acc = Math.round(s.acc * 10) / 10;
    const b = best.get();
    const isBest = wpm > b.wpm && s.typed >= 20;
    if (isBest) best.set({ wpm, acc, at: new Date().toLocaleDateString() });
    showBest();
    over.hidden = false;
    over.textContent = 'Done! Press Restart or Esc to try again';
    const canvas = h('canvas', { class: 'ty-spark' }) as HTMLCanvasElement;
    setChildren(
      result,
      panel(
        'Result',
        isBest ? notice(`New personal best: ${wpm} WPM!`, 'success') : null,
        statGrid([
          { label: 'Words per minute', value: wpm, big: true, hint: `raw ${Math.round(s.gross)} WPM including mistakes` },
          { label: 'Accuracy', value: `${fmt(acc, 1)}%` },
          { label: 'Correct characters', value: s.correct },
          { label: 'Mistakes', value: errors },
          { label: 'Time', value: `${fmt(s.mins * 60, 0)} s` },
        ]),
        samples.length > 2 ? h('div', { style: 'margin-top:12px' }, h('div', { class: 'tk-hint' }, 'Speed over time'), canvas) : null,
      ),
    );
    if (samples.length > 2) requestAnimationFrame(() => drawSpark(canvas, samples));
  }
  function drawSpark(c: HTMLCanvasElement, data: number[]) {
    const w = c.clientWidth || 600;
    const hh = 90;
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = w * dpr;
    c.height = hh * dpr;
    const g = c.getContext('2d')!;
    g.scale(dpr, dpr);
    const max = Math.max(10, ...data) * 1.1;
    const cs = getComputedStyle(document.documentElement);
    g.strokeStyle = cs.getPropertyValue('--accent').trim() || '#6d5efc';
    g.lineWidth = 2;
    g.beginPath();
    data.forEach((v, i) => {
      const x = (i / (data.length - 1)) * (w - 4) + 2;
      const y = hh - 4 - (v / max) * (hh - 8);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.stroke();
  }
  ta.addEventListener('input', onInput);
  ta.addEventListener('focus', () => box.classList.add('focus'));
  ta.addEventListener('blur', () => box.classList.remove('focus'));
  ta.addEventListener('paste', (e) => e.preventDefault());
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      reset();
      ta.focus();
    }
  });
  box.addEventListener('click', () => ta.focus());
  const durSel = segmented(['15', '30', '60', '120'].map((v) => ({ value: v, label: `${v} s` })), { value: '60', onChange: (v) => ((duration = Number(v)), reset()) });
  const modeSel = segmented(
    [
      { value: 'passage', label: 'Passages' },
      { value: 'words', label: 'Common words' },
    ],
    { value: 'passage', onChange: (v) => ((mode = v), reset()) },
  );
  root.append(
    stack(
      panel(null, h('div', { class: 'ty-bar' }, h('div', { class: 'tk-row' }, modeSel, durSel, button('Restart', { icon: 'rotate-ccw', onClick: () => (reset(), ta.focus()) })), time)),
      box,
      live,
      bestBox,
      result,
      h('div', { class: 'tk-hint' }, 'WPM counts five characters as one word and only counts correctly typed characters. Press Esc to restart. Pasting is disabled.'),
    ),
  );
  reset();
  return () => clearInterval(timer);
};
export default mount;
