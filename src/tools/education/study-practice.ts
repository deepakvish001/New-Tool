import { h, stack, panel, sideLayout, button, input, textarea, select, field, checkbox, notice, setChildren, persisted, statGrid, segmented, range, fmt, toast, table } from '../../lib/ui';
import type { ToolContext, ToolMount } from '../types';
import { shuffle } from './_study-sheet';
import { lines } from './_study-ui';

const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
interface Item { q: string; a: number; key?: string }
const BIG = 'font-size:clamp(2.2rem,9vw,3.8rem);font-weight:780;text-align:center;font-variant-numeric:tabular-nums;letter-spacing:-.02em;padding:18px 0';

/** Question drill with a fixed count or a time limit. */
function drill(ctx: ToolContext, o: { next: () => Item | string; limit: () => { count?: number; secs?: number }; setting: () => string; best: string }) {
  const box = h('div', { class: 'tk-col' });
  const best = persisted<Record<string, number>>(o.best, {});
  let timer = 0, t0 = 0, cur: Item | null = null, ok = 0, n = 0, wrong: { q: string; a: number; you: string }[] = [], streak = 0, top = 0, queue: Item[] = [];
  let lim: { count?: number; secs?: number } = {};
  const stop = () => { clearInterval(timer); timer = 0; };
  ctx.signal.addEventListener('abort', stop);
  const clock = h('b', { style: 'font-variant-numeric:tabular-nums' }), score = h('span', { class: 'tk-hint' }), q = h('div', { style: BIG, 'aria-live': 'polite' }), fb = h('div', { style: 'min-height:26px;text-align:center;font-weight:600' });
  const ans = input({ attrs: { inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Your answer', style: 'font-size:1.6rem;text-align:center;max-width:220px;margin:0 auto;display:block' } });
  ans.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
  const full = (x: Item) => (x.q.includes('?') ? x.q.replace('?', String(x.a)) : `${x.q} = ${x.a}`);
  const secs = () => (performance.now() - t0) / 1000;
  const tick = () => { const s = secs(); if (lim.secs) { const l = lim.secs - s; clock.textContent = `${Math.max(0, Math.ceil(l))} s`; if (l <= 0) finish(); } else clock.textContent = `${Math.floor(s)} s`; };
  function ask() {
    const x = queue.length && (n % 4 === 3 || (lim.count && lim.count - n <= queue.length)) ? queue.shift()! : o.next();
    if (typeof x === 'string') { stop(); return setChildren(box, notice(x, 'error')); }
    if (cur && x.q === cur.q && !queue.length) { const y = o.next(); cur = typeof y === 'string' ? x : y; } else cur = x;
    q.textContent = cur.q.includes('?') ? cur.q : `${cur.q} = ?`; ans.value = ''; score.textContent = `${ok} right of ${n}${lim.count ? ` · question ${n + 1} of ${lim.count}` : ''}${streak > 2 ? ` · ${streak} in a row` : ''}`;
  }
  function check() {
    if (!cur || !timer) return;
    const v = ans.value.trim().replace(',', '.').replace('−', '-');
    if (!v || !Number.isFinite(Number(v))) { fb.textContent = 'Type a number'; fb.style.color = 'var(--text-3)'; return; }
    n++;
    if (Math.abs(Number(v) - cur.a) < 1e-9) { ok++; streak++; top = Math.max(top, streak); fb.textContent = 'Right!'; fb.style.color = 'var(--success)'; }
    else { streak = 0; wrong.push({ q: cur.q, a: cur.a, you: v }); queue.push(cur); fb.textContent = full(cur); fb.style.color = 'var(--danger)'; }
    if (lim.count && n >= lim.count) return finish();
    ask(); ans.focus();
  }
  function finish() {
    const s = secs();
    stop();
    const acc = n ? Math.round((ok / n) * 100) : 0, k = `${lim.secs ? `t${lim.secs}` : `c${lim.count}`}|${o.setting()}`, rate = s > 0 ? (ok / s) * 60 : 0;
    const was = best.get()[k] ?? 0, val = Math.round(rate * 10) / 10;
    if (val > was) best.set({ ...best.get(), [k]: val });
    setChildren(box, panel('Result', statGrid([{ label: 'Right answers', value: `${ok} / ${n}`, big: true }, { label: 'Accuracy', value: acc + '%' }, { label: 'Right per minute', value: fmt(val, 1), hint: val > was && ok ? 'New best for this setting' : `Best: ${fmt(was, 1)}` }, { label: 'Longest streak', value: top }]),
      wrong.length ? table(['Practise these', 'Right answer', 'You typed'], wrong.map((w) => [w.q, String(w.a), w.you])) : n ? notice('No mistakes. Well done!', 'success') : null,
      h('div', null, button('Play again', { variant: 'primary', icon: 'refresh-cw', onClick: start }))));
  }
  function start() {
    stop(); lim = o.limit(); ok = n = streak = top = 0; wrong = []; queue = []; cur = null; fb.textContent = '';
    setChildren(box, panel(null, h('div', { class: 'tk-row', style: 'justify-content:space-between' }, score, clock), q, ans, fb, h('div', { class: 'tk-row', style: 'justify-content:center' }, button('Check', { variant: 'primary', onClick: check }), button('Finish', { variant: 'ghost', onClick: finish }))));
    t0 = performance.now(); timer = window.setInterval(tick, 200); tick(); ask(); ans.focus({ preventScroll: true });
  }
  const idle = () => { stop(); setChildren(box, panel(null, h('div', { style: BIG }, 'Ready?'), h('p', { style: 'text-align:center;color:var(--text-2)' }, 'Type each answer and press Enter. Missed questions come back later.'), h('div', { style: 'text-align:center' }, button('Start', { variant: 'primary', size: 'lg', icon: 'play', onClick: start })))); };
  idle();
  return { box, idle, stop };
}
const LIMITS = [{ value: 'c10', label: '10 questions' }, { value: 'c20', label: '20 questions' }, { value: 'c50', label: '50 questions' }, { value: 't60', label: '1 minute' }, { value: 't120', label: '2 minutes' }];
const limit = (v: string) => (v[0] === 't' ? { secs: Number(v.slice(1)) } : { count: Number(v.slice(1)) });

const multiplication: ToolMount = (root, ctx) => {
  const on = new Set([2, 3, 4, 5, 6, 7, 8, 9]);
  let upto = 10, lim = 'c20', kind = 'mul';
  const d = drill(ctx, { best: 'study-mult-best', limit: () => limit(lim), setting: () => `${kind}|${upto}|${[...on].sort((a, b) => a - b).join(',')}`, next: () => {
    const l = [...on]; if (!l.length) return 'Choose at least one table.';
    const a = l[rnd(0, l.length - 1)], b = rnd(1, upto), k = kind === 'mix' ? ['mul', 'div', 'gap'][rnd(0, 2)] : kind;
    if (k === 'div') return { q: `${a * b} ÷ ${a}`, a: b };
    if (k === 'gap') return { q: `${a} × ? = ${a * b}`, a: b };
    return { q: Math.random() < 0.5 ? `${a} × ${b}` : `${b} × ${a}`, a: a * b };
  } });
  const chart = h('div');
  const drawChart = () => { const cols = [...on].sort((a, b) => a - b); setChildren(chart, cols.length ? h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px' }, cols.map((c) => h('div', { style: 'border:1px solid var(--border);border-radius:var(--radius);padding:10px 12px;background:var(--surface)' }, h('b', { style: 'color:var(--accent)' }, `Table of ${c}`), Array.from({ length: upto }, (_, i) => h('div', { style: 'font-variant-numeric:tabular-nums;font-size:.92rem' }, `${c} × ${i + 1} = ${c * (i + 1)}`))))) : null); };
  const reset = () => { d.idle(); drawChart(); };
  root.append(stack(sideLayout(panel('Practice', field('Tables', h('div', { style: 'display:grid;grid-template-columns:repeat(5,1fr);gap:6px' }, Array.from({ length: 20 }, (_, i) => i + 1).map((n) => { const b = button(String(n), { size: 'sm', variant: on.has(n) ? 'primary' : 'secondary', attrs: { 'aria-pressed': String(on.has(n)) }, onClick: () => { if (on.has(n)) on.delete(n); else on.add(n); b.classList.toggle('primary', on.has(n)); b.setAttribute('aria-pressed', String(on.has(n))); reset(); } }); return b; }))),
    field('Multiply up to', select(['10', '12', '15', '20'], { value: '10', onChange: (v) => { upto = Number(v); reset(); } })),
    field('Questions', select([{ value: 'mul', label: 'Multiply' }, { value: 'div', label: 'Divide' }, { value: 'gap', label: 'Missing number' }, { value: 'mix', label: 'Mixed' }], { value: kind, onChange: (v) => { kind = v; reset(); } })), field('Length', select(LIMITS, { value: lim, onChange: (v) => { lim = v; reset(); } }))), d.box), panel('Tables to learn', chart)));
  drawChart();
  return d.stop;
};

const mental: ToolMount = (root, ctx) => {
  const ops = new Set(['+', '−', '×', '÷']);
  let level = 'm', lim = 't60';
  const d = drill(ctx, { best: 'study-mental-best', limit: () => limit(lim), setting: () => `${level}|${[...ops].sort().join('')}`, next: () => {
    const l = [...ops]; if (!l.length) return 'Choose at least one operation.';
    const op = l[rnd(0, l.length - 1)], L = level === 'e' ? 0 : level === 'm' ? 1 : 2;
    const [lo, hi] = [[1, 20], [10, 99], [100, 999]][L];
    if (op === '+') { const a = rnd(lo, hi), b = rnd(lo, hi); return { q: `${a} + ${b}`, a: a + b }; }
    if (op === '−') { const a = rnd(lo, hi), b = rnd(lo, hi); return { q: `${Math.max(a, b)} − ${Math.min(a, b)}`, a: Math.abs(a - b) }; }
    const [x, y] = [[rnd(2, 9), rnd(2, 9)], [rnd(3, 12), rnd(11, 30)], [rnd(12, 40), rnd(12, 60)]][L];
    if (op === '×') return { q: `${x} × ${y}`, a: x * y };
    if (op === '÷') return { q: `${x * y} ÷ ${x}`, a: y };
    const p = [[10, 50][rnd(0, 1)], [5, 10, 15, 20, 25, 50][rnd(0, 5)], [5, 12, 15, 35, 45, 65][rnd(0, 5)]][L], base = p % 5 ? rnd(2, 20) * 50 : p % 10 ? rnd(2, 40) * 20 : rnd(2, 40) * 10;
    return { q: `${p}% of ${base}`, a: (p * base) / 100 };
  } });
  root.append(stack(sideLayout(panel('Practice', field('Level', segmented([{ value: 'e', label: 'Easy' }, { value: 'm', label: 'Medium' }, { value: 'h', label: 'Hard' }], { value: level, onChange: (v) => { level = v; d.idle(); } })),
    field('Operations', h('div', { class: 'tk-col', style: 'gap:8px' }, [['+', 'Add'], ['−', 'Subtract'], ['×', 'Multiply'], ['÷', 'Divide'], ['%', 'Percentages']].map(([v, l]) => checkbox(l, { checked: ops.has(v), onChange: (c) => { if (c) ops.add(v); else ops.delete(v); d.idle(); } })))), field('Length', select(LIMITS, { value: lim, onChange: (v) => { lim = v; d.idle(); } })), h('div', { class: 'tk-hint' }, 'For adding and subtracting, easy uses numbers up to 20, medium up to 99 and hard up to 999.')), d.box)));
  return d.stop;
};

const PASSAGES = [
  { t: 'How bees find flowers', x: `A honeybee leaving the hive in the morning does not wander at random. Often she already knows where to go, because another bee has told her. When a worker finds a good patch of flowers, she returns home and performs what is called the waggle dance on the honeycomb. She runs in a straight line while shaking her body, circles back, and runs the line again. The angle of the line shows the direction of the flowers compared with the sun. The length of the run shows how far away they are.

The other bees stand close in the dark hive and follow the dancer with their antennae. After a few rounds they fly out to look for the same patch. They also pick up the scent of the flowers from the dancer, which helps them when they are near the right place.

The sun moves across the sky during the day, and the bees allow for this. A bee that dances for a long time slowly changes the angle of her dance to match. Scientist Karl von Frisch spent many years working out what the dance means, and he shared a Nobel Prize in 1973 for his work. His careful tests showed that even a small insect can pass on detailed news about the world outside.`, q: [
    { q: 'What does the angle of the dance show?', o: ['The direction of the flowers', 'The colour of the flowers', 'The number of bees needed'], a: 0 }, { q: 'How do bees follow the dance in the dark hive?', o: ['With their eyes', 'With their antennae', 'By listening to the queen'], a: 1 }, { q: 'What did Karl von Frisch receive in 1973?', o: ['A new hive', 'A school named after him', 'A share of a Nobel Prize'], a: 2 }] },
  { t: 'The lighthouse keeper', x: `Mira had looked after the lighthouse for eleven years, and in all that time the lamp had never gone out. Every evening she climbed the one hundred and forty steps with a flask of tea and a cloth to clean the glass. The people in the village below said they could set their clocks by her light.

One night in November a storm cut the power. The backup engine coughed twice and stopped. Mira stood in the dark room and listened to the wind. Then, far out on the water, she saw a small green light rising and falling. It was a fishing boat, and it was heading for the rocks.

She did not waste time on the engine. She ran down to the kitchen, took every candle and oil lamp she owned, and carried them up in a laundry basket. She set them in a ring in front of the great mirror, which had been built long before electric lamps. The light was weak, but the mirror gathered it and threw it out to sea.

For a long minute nothing changed. Then the green light turned slowly to the left and moved away from the rocks. In the morning a fisherman knocked on her door. He did not say much. He gave her a box of new candles, and she put them on the shelf beside the lamp.`, q: [
    { q: 'Why did the lamp stop working?', o: ['Mira forgot to light it', 'A storm cut the power', 'The mirror broke'], a: 1 }, { q: 'What did Mira use to make light?', o: ['Candles and oil lamps', 'A torch from the boat', 'A fire on the beach'], a: 0 }, { q: 'What did the fisherman give her?', o: ['A flask of tea', 'A laundry basket', 'A box of new candles'], a: 2 }] },
];
const reading: ToolMount = (root, ctx) => {
  let pick = '0', own = '', timer = 0, t0 = 0;
  const box = h('div', { class: 'tk-col' });
  const stop = () => { clearInterval(timer); };
  ctx.signal.addEventListener('abort', stop);
  const hist = persisted<number[]>('study-reading-wpm', []);
  const count = (s: string) => (typeof Intl !== 'undefined' && 'Segmenter' in Intl ? [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(s)].filter((x) => x.isWordLike).length : s.split(/\s+/).filter(Boolean).length);
  const text = () => (pick === 'own' ? own.trim() : PASSAGES[+pick].x);
  const ownTa = textarea({ rows: 6, placeholder: 'Paste at least 50 words', onInput: (v) => { own = v; } });
  const ownF = field('Your text', ownTa);
  ownF.style.display = 'none';
  function idle() { stop(); setChildren(box, panel(null, h('div', { style: 'text-align:center;padding:24px 0' }, h('p', { style: 'color:var(--text-2);margin-bottom:16px' }, 'The text appears when you press Start. Read at your normal pace, then press "I finished".'), button('Start reading', { variant: 'primary', size: 'lg', icon: 'play', onClick: go })))); }
  function go() {
    const t = text(), n = count(t);
    if (n < 50) return toast('Paste at least 50 words first', 'error');
    const clock = h('b', { style: 'font-variant-numeric:tabular-nums' }, '0 s');
    t0 = performance.now(); stop(); timer = window.setInterval(() => (clock.textContent = `${Math.floor((performance.now() - t0) / 1000)} s`), 250);
    const done = () => { const s = (performance.now() - t0) / 1000; stop(); result(n, s); };
    setChildren(box, panel({ title: pick === 'own' ? 'Your text' : PASSAGES[+pick].t, actions: [clock] }, h('div', { style: 'font-size:1.12rem;line-height:1.75;max-width:70ch;white-space:pre-wrap;overflow-wrap:anywhere' }, t), h('div', null, button('I finished', { variant: 'primary', size: 'lg', icon: 'check', onClick: done }))));
  }
  function result(n: number, s: number) {
    const wpm = Math.round((n / s) * 60), real = wpm <= 1200;
    if (real) hist.set([...hist.get(), wpm].slice(-20));
    const band = wpm < 150 ? 'Slow and careful' : wpm < 200 ? 'A little below average' : wpm <= 300 ? 'Typical adult range' : wpm <= 450 ? 'Fast' : 'Very fast, close to skimming';
    const qs = pick === 'own' ? [] : PASSAGES[+pick].q, picks = qs.map(() => -1), qb = h('div', { class: 'tk-col' });
    const drawQ = (chk = false) => setChildren(qb, qs.map((q, i) => h('fieldset', { style: 'border:1px solid var(--border);border-radius:var(--radius);padding:12px 16px' }, h('legend', { style: 'font-weight:650;padding:0 6px' }, q.q), q.o.map((o, k) => { const r = h('input', { type: 'radio', name: 'study-rq' + i, checked: picks[i] === k, disabled: chk }); r.addEventListener('change', () => (picks[i] = k)); return h('label', { style: `display:flex;gap:8px;padding:5px 0;color:var(${chk && k === q.a ? '--success' : chk && picks[i] === k ? '--danger' : '--text'});${chk && k === q.a ? 'font-weight:700' : ''}` }, r, o); }))),
      chk ? (() => { const g = qs.filter((q, i) => picks[i] === q.a).length; return notice(`You understood ${g} of ${qs.length}. Effective speed: ${Math.round((wpm * g) / qs.length)} words per minute.`, g === qs.length ? 'success' : 'info'); })() : h('div', null, button('Check answers', { onClick: () => drawQ(true) })));
    if (qs.length) drawQ();
    const past = hist.get();
    setChildren(box, panel('Your reading speed', statGrid([{ label: 'Words per minute', value: fmt(wpm), big: true, hint: band }, { label: 'Words read', value: n }, { label: 'Time', value: `${fmt(s, 1)} s` }, { label: 'A 300-page book', value: `${fmt((300 * 275) / wpm / 60, 1)} h`, hint: 'At 275 words a page' }]),
      real ? null : notice('That is faster than anyone can read this text. It was not saved.', 'warn'), past.length > 1 ? h('div', { class: 'tk-hint' }, `Your last tests: ${past.slice(-8).join(', ')}`) : null, h('div', null, button('Read again', { icon: 'refresh-cw', onClick: idle }))), qs.length ? panel('Did you take it in?', qb) : null);
  }
  root.append(stack(panel('Text', field('Choose a text', select([...PASSAGES.map((p, i) => ({ value: String(i), label: `${p.t} (${count(p.x)} words, with questions)` })), { value: 'own', label: 'My own text' }], { value: '0', onChange: (v) => { pick = v; ownF.style.display = v === 'own' ? '' : 'none'; idle(); } })), ownF), box));
  idle();
  return stop;
};

const spelling: ToolMount = (root, ctx) => {
  const store = persisted('study-spelling', { words: 'necessary\nseparate\nbecause\nbeautiful\nrhythm\nneighbour\ndefinitely\nTuesday', lang: 'en-GB', rate: 0.8 });
  const st = { ...store.get() };
  const box = h('div', { class: 'tk-col' }), syn: SpeechSynthesis | undefined = window.speechSynthesis;
  const LANGS = [{ value: 'en-GB', label: 'English (UK)' }, { value: 'en-US', label: 'English (US)' }, { value: 'en-IN', label: 'English (India)' }, { value: 'hi-IN', label: 'Hindi' }, { value: 'fr-FR', label: 'French' }, { value: 'es-ES', label: 'Spanish' }, { value: 'de-DE', label: 'German' }];
  let q: string[] = [], hint = '', n = 0, right = 0, wrong: [string, string][] = [];
  ctx.signal.addEventListener('abort', () => syn?.cancel());
  const voices = () => syn?.getVoices() ?? [];
  const canSay = () => !!syn && voices().some((x) => x.lang.slice(0, 2).toLowerCase() === st.lang.slice(0, 2));
  function say(w: string, rate = st.rate) { if (!syn) return; syn.cancel(); const u = new SpeechSynthesisUtterance(w); u.lang = st.lang; u.rate = rate; const v = voices().find((x) => x.lang.replace('_', '-') === st.lang) ?? voices().find((x) => x.lang.startsWith(st.lang.slice(0, 2))); if (v) u.voice = v; syn.speak(u); }
  // word|clue is accepted: the clue is shown while spelling
  const parse = () => lines(st.words).map((l) => { const [w, ...c] = l.split('|'); return { w: w.trim(), c: c.join('|').trim() }; }).filter((x) => x.w);
  function start() { const l = parse(); if (!l.length) return toast('Add some words first', 'error'); q = shuffle(l.map((x) => x.w)); n = q.length; right = 0; wrong = []; ask(); }
  function ask() {
    syn?.cancel();
    if (!q.length) return setChildren(box, panel('Result', statGrid([{ label: 'Spelled right', value: `${right} / ${n}`, big: true }, { label: 'Score', value: Math.round((right / n) * 100) + '%' }]), wrong.length ? table(['Word', 'You typed'], wrong.map((w) => [w[0], w[1] || '(skipped)'])) : notice('Every word is right!', 'success'),
      h('div', { class: 'tk-row' }, button('Practise all again', { variant: 'primary', icon: 'refresh-cw', onClick: start }), wrong.length ? button('Only my mistakes', { onClick: () => { q = shuffle(wrong.map((w) => w[0])); n = q.length; right = 0; wrong = []; ask(); } }) : null)));
    const w = q[0], clue = parse().find((x) => x.w === w)?.c ?? '';
    hint = '';
    const flash = h('div', { style: 'font-size:2rem;font-weight:700;text-align:center;min-height:48px;letter-spacing:.04em', 'aria-live': 'polite' });
    const show = () => { flash.textContent = w; setTimeout(() => { if (flash.textContent === w) flash.textContent = hint; }, 1800); };
    const ans = input({ placeholder: 'Type the word', attrs: { autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Your spelling', style: 'font-size:1.4rem;text-align:center' } });
    ans.spellcheck = false;
    const check = (skip = false) => {
      const v = ans.value.trim(); if (!v && !skip) return ans.focus();
      const good = !skip && v.normalize('NFC').toLocaleLowerCase() === w.normalize('NFC').toLocaleLowerCase();
      if (good) right++; else wrong.push([w, v]);
      q.shift(); ans.disabled = true;
      const nx = button(q.length ? 'Next word' : 'See result', { variant: 'primary', icon: 'arrow-right', onClick: ask });
      setChildren(ctl, nx); setChildren(res, notice(good ? `Right: ${w}` : `The word is "${w}".`, good ? 'success' : 'error')); nx.focus();
    };
    ans.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); check(); } });
    const ctl = h('div', { class: 'tk-row', style: 'justify-content:center' }, button('Check', { variant: 'primary', icon: 'check', onClick: () => check() }), button('First letter', { variant: 'ghost', onClick: () => { const c = [...w]; hint = c[0] + ' _'.repeat(c.length - 1); flash.textContent = hint; } }), button('Skip', { variant: 'ghost', onClick: () => check(true) })), res = h('div');
    setChildren(box, panel(`Word ${n - q.length + 1} of ${n}`, h('div', { class: 'tk-row', style: 'justify-content:center' }, syn ? [button('Hear it', { icon: 'volume-2', size: 'lg', onClick: () => say(w) }), button('Slower', { onClick: () => say(w, 0.5) })] : null, button('Show for 2 seconds', { icon: 'eye', variant: 'ghost', onClick: show })), clue ? h('div', { style: 'text-align:center;color:var(--text-2)' }, `Clue: ${clue}`) : null, flash, ans, ctl, res));
    if (canSay()) say(w); else show();
    ans.focus({ preventScroll: true });
  }
  const upd = () => store.set(st);
  root.append(stack(sideLayout(panel('Your word list', field('Words, one per line', textarea({ rows: 11, value: st.words, onInput: (v) => { st.words = v; upd(); } }), 'Add a clue after a bar: their | belongs to them'), field('Voice', select(LANGS, { value: st.lang, onChange: (v) => { st.lang = v; upd(); } })), field('Speed', range({ min: 0.4, max: 1.2, step: 0.1, value: st.rate, onInput: (v) => { st.rate = v; upd(); } })), button('Start practice', { variant: 'primary', icon: 'play', onClick: start })), box)));
  setChildren(box, panel(null, h('p', { style: 'text-align:center;color:var(--text-2);padding:30px 0' }, 'Press "Start practice". You hear each word and type it.')), syn ? null : notice('This browser cannot speak, so each word is shown for two seconds instead.', 'warn'));
  voices();
};

export default { 'multiplication-practice': multiplication, 'mental-math-practice': mental, 'reading-speed-test': reading, 'spelling-practice': spelling } as Record<string, ToolMount>;
