import { h, stack, panel, sideLayout, button, input, textarea, field, tabs, notice, setChildren, toast, persisted, readText, dropzone, downloadText, badge, statGrid, checkbox, debounce } from '../../lib/ui';
import type { ToolMount } from '../types';
import { rowsEditor, parseCsv, csvCell } from './_study-ui';
import { shuffle, page, txt, ln, rc, wrapText, header, sheetView, A4, type Page } from './_study-sheet';

interface Card { f: string; b: string; box: number }
interface Deck { name: string; cards: Card[] }
const DEMO: Deck = { name: 'Sample: capitals', cards: [['Capital of Japan', 'Tokyo'], ['Capital of Australia', 'Canberra'], ['Capital of Canada', 'Ottawa'], ['Capital of Brazil', 'Brasília'], ['Capital of Kenya', 'Nairobi']].map(([f, b]) => ({ f, b, box: 0 })) };

const flashcards: ToolMount = (root, ctx) => {
  const store = persisted<Deck[]>('study-flashcards', [DEMO]);
  const raw = store.get();
  let decks: Deck[] = Array.isArray(raw) && raw.length ? raw.filter((d) => d && Array.isArray(d.cards)) : [structuredClone(DEMO)];
  if (!decks.length) decks = [structuredClone(DEMO)];
  let cur = 0, mode = 'study';
  const save = () => store.set(decks);
  const main = h('div', { class: 'tk-col' }), deckBar = h('div', { class: 'tk-row' });
  let queue: Card[] = [], flipped = false, right = 0, seen = 0, reverse = false;
  const deck = () => decks[cur];
  const tabBar = tabs([{ id: 'study', label: 'Study' }, { id: 'edit', label: 'Edit cards' }, { id: 'import', label: 'Import / export' }], { onChange: (id) => { mode = id; if (id === 'study') start(); else draw(); } });

  function drawDecks() {
    const sel = h('select', { class: 'tk-select', 'aria-label': 'Deck', style: 'max-width:260px' }, decks.map((d, i) => h('option', { value: String(i) }, `${d.name} (${d.cards.length})`)));
    sel.value = String(cur);
    sel.addEventListener('change', () => { cur = Number(sel.value); start(); });
    setChildren(deckBar, sel,
      button('New deck', { icon: 'plus', size: 'sm', onClick: () => { const n = prompt('Deck name', 'My deck')?.trim(); if (!n) return; decks.push({ name: n.slice(0, 80), cards: [] }); cur = decks.length - 1; save(); mode = tabBar.value = 'edit'; drawDecks(); draw(); } }),
      button('Delete deck', { icon: 'trash', size: 'sm', variant: 'ghost', onClick: () => { if (!confirm(`Delete "${deck().name}"?`)) return; decks.splice(cur, 1); if (!decks.length) decks.push({ name: 'My deck', cards: [] }); cur = 0; save(); start(); } }));
  }
  function start(only?: Card[]) {
    const cards = only ?? [...deck().cards].filter((c) => c.f || c.b);
    queue = shuffle(cards).sort((a, b) => a.box - b.box);
    flipped = false; right = 0; seen = 0;
    drawDecks(); draw();
  }
  function answer(good: boolean) {
    if (!queue.length || !flipped) return;
    const c = queue.shift()!;
    seen++;
    if (good) { right++; c.box = Math.min(3, c.box + 1); } else { c.box = 0; queue.splice(Math.min(3, queue.length), 0, c); }
    save(); flipped = false; draw();
  }
  const flip = () => { flipped = !flipped; draw(); };
  function draw() {
    if (mode === 'edit') {
      const ed = rowsEditor([{ key: 'f', label: 'Front', width: '150px' }, { key: 'b', label: 'Back', width: '150px' }], (deck().cards.length ? deck().cards : [{ f: '', b: '', box: 0 }]).map((c) => ({ f: c.f, b: c.b, box: String(c.box) })), (rows) => { deck().cards = rows.filter((r) => r.f || r.b).map((r) => ({ f: r.f ?? '', b: r.b ?? '', box: Number(r.box) || 0 })); save(); drawDecks(); }, { add: 'Add card' });
      return setChildren(main, panel('Cards', field('Deck name', input({ value: deck().name, onInput: (v) => { deck().name = v.slice(0, 80) || 'My deck'; save(); drawDecks(); } })), ed.el));
    }
    if (mode === 'import') {
      const ta = textarea({ rows: 7, placeholder: 'question, answer\nquestion, answer' });
      const add = (t: string) => {
        // undo the ' that the CSV export puts before = + - @
        const rows = parseCsv(t).map((r) => r.map((x) => x.replace(/^'(?=[=+\-@])/, ''))).filter((r) => r.length > 1 && (r[0].trim() || r[1].trim()));
        if (rows.length && /^(front|question|term)$/i.test(rows[0][0].trim())) rows.shift();
        if (!rows.length) return toast('No cards found. Use two columns: front, back.', 'error');
        deck().cards.push(...rows.map((r) => ({ f: r[0].trim(), b: r[1].trim(), box: 0 }))); save(); drawDecks(); toast(`${rows.length} cards added`); ta.value = '';
      };
      return setChildren(main, panel('Import cards', dropzone({ accept: '.csv,.tsv,.txt,text/csv', compact: true, label: 'Open a CSV file', hint: 'First column is the front, second is the back', onFiles: async (f) => { try { add(await readText(f[0])); } catch { toast('Could not read this file', 'error'); } } }), ta, h('div', null, button('Add these cards', { variant: 'primary', icon: 'plus', onClick: () => add(ta.value) }))),
        panel('Export', h('div', { class: 'tk-row' }, button('Download CSV', { icon: 'download', onClick: () => deck().cards.length ? downloadText('front,back\n' + deck().cards.map((c) => [c.f, c.b].map(csvCell).join(',')).join('\n') + '\n', 'flashcards.csv', 'text/csv;charset=utf-8') : toast('This deck is empty') }))), 
        sheets.el);
    }
    if (!deck().cards.length) return setChildren(main, notice('This deck is empty. Add cards in "Edit cards" or import a CSV file.'));
    if (!queue.length) return setChildren(main, panel('Round finished', statGrid([{ label: 'Cards known', value: right, big: true }, { label: 'Answers given', value: seen }, { label: 'Accuracy', value: seen ? Math.round((right / seen) * 100) + '%' : '—' }]), h('div', { class: 'tk-row' }, button('Study again', { variant: 'primary', icon: 'refresh-cw', onClick: () => start() }), button('Reset progress', { variant: 'ghost', onClick: () => { deck().cards.forEach((c) => (c.box = 0)); save(); start(); } }))));
    const c = queue[0], side = flipped !== reverse ? c.b : c.f;
    const card = h('button', { type: 'button', 'aria-label': 'Flip card', onClick: flip, style: `width:100%;min-height:260px;padding:28px;border-radius:var(--radius-lg);border:1px solid var(--border-strong);background:var(${flipped ? '--accent-soft' : '--surface'});color:var(--text);font:inherit;font-size:clamp(1.2rem,4vw,1.9rem);font-weight:650;cursor:pointer;white-space:pre-wrap;overflow-wrap:anywhere;box-shadow:var(--shadow)` }, side || '(empty)');
    setChildren(main, h('div', { class: 'tk-row', style: 'justify-content:space-between' }, h('span', { class: 'tk-hint' }, `${queue.length} left`), badge(['New or missed', 'Seen once', 'Getting there', 'Known'][c.box] ?? 'New', c.box > 1 ? 'ok' : '')), card,
      h('div', { class: 'tk-row', style: 'justify-content:center' }, flipped ? [button('Again', { icon: 'x', variant: 'danger', onClick: () => answer(false) }), button('I knew it', { icon: 'check', variant: 'primary', onClick: () => answer(true) })] : button('Show answer', { variant: 'primary', onClick: flip })),
      h('div', { class: 'tk-row', style: 'justify-content:space-between' }, h('span', { class: 'tk-hint' }, 'Space flips the card, 1 = again, 2 = knew it'), checkbox('Show the back first', { checked: reverse, onChange: (v) => { reverse = v; flipped = false; draw(); } })));
  }
  const sheets = { get el() {
    const v = sheetView(() => 'flashcards', 'Printable cards');
    const cards = deck().cards, pages: Page[] = [];
    for (let i = 0; i < cards.length; i += 8) {
      let s = '';
      cards.slice(i, i + 8).forEach((c, k) => {
        const x = 47 + (k % 2) * 350, y = 40 + Math.floor(k / 2) * 260;
        s += rc(x, y, 350, 260, 'none', '#999', 1) + ln(x + 175, y, x + 175, y + 260, '#ccc', 1, '4 4');
        for (const [t, cx] of [[c.f, x + 87], [c.b, x + 262]] as const) { let z = 16, l = wrapText(t, 150, z, 600); while (l.length * z * 1.35 > 236 && z > 7) l = wrapText(t, 150, --z, 600); l.forEach((q, n) => (s += txt(cx, y + 130 + z * 0.35 + (n - (l.length - 1) / 2) * z * 1.35, q, { size: z, weight: 600, anchor: 'middle' }))); }
      });
      pages.push(page(s + txt(A4.w / 2, 1105, 'Cut along the solid lines and fold on the dotted line.', { size: 11, anchor: 'middle', fill: '#888' })));
    }
    v.set(pages);
    return v.el;
  } };
  document.addEventListener('keydown', (e) => {
    if (mode !== 'study' || !queue.length || (e.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable]')) return;
    if (e.key === ' ' && !(e.target as HTMLElement)?.closest?.('button,a,summary')) { e.preventDefault(); flip(); } else if (e.key === '1') answer(false); else if (e.key === '2') answer(true);
  }, { signal: ctx.signal });
  root.append(stack(deckBar, tabBar, main));
  start();
};

interface Q { q: string; o: string[]; a: number }
const QUIZ = `What is the largest planet in our solar system?
A) Earth
*B) Jupiter
C) Saturn
D) Mars

Which gas do plants take in for photosynthesis?
A) Oxygen
B) Nitrogen
*C) Carbon dioxide
D) Hydrogen

What is 7 × 8?
A) 54
*B) 56
C) 64
D) 48`;
function parseQuiz(t: string): Q[] {
  const out: Q[] = [];
  t.replace(/\r/g, '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).forEach((b, i) => {
    const l = b.split('\n').map((x) => x.trim()).filter(Boolean), o: string[] = [], q: string[] = [];
    let a = -1, key = '';
    for (const x of l) {
      const an = /^(?:ans(?:wer)?)\s*[:\-]\s*\(?([A-H])\b/i.exec(x);
      const m = /^(\*?)\s*\(?([A-Ha-h])(?:[):]\s*|\.\s+)(\*?)\s*(.+)$/.exec(x);
      if (an) key = an[1].toUpperCase();
      else if (m && q.length) { if (m[1] || m[3]) a = o.length; o.push(m[4]); }
      else if (/^\*/.test(x) && q.length) { a = o.length; o.push(x.slice(1).trim()); }
      else if (/^[-•]\s/.test(x) && q.length) o.push(x.slice(1).trim());
      else q.push(x);
    }
    if (key) a = key.charCodeAt(0) - 65;
    const name = `Question ${i + 1}`;
    if (!q.length) throw new Error(`${name} has no question text.`);
    if (o.length < 2) throw new Error(`${name} needs at least two options, like "A) Paris".`);
    if (o.length > 8) throw new Error(`${name} has more than eight options.`);
    if (a < 0 || a >= o.length) throw new Error(`${name} has no right answer. Put a * before the right option.`);
    out.push({ q: q.join(' ').replace(/^(q\s*)?\d+[.)](\s+|(?=\D))/i, ''), o, a });
  });
  if (!out.length) throw new Error('Type at least one question.');
  return out;
}
const quiz: ToolMount = (root) => {
  const store = persisted('study-quiz', { title: 'General knowledge quiz', text: QUIZ });
  let st = { ...store.get() };
  let mode = 'play', qs: Q[] = [], order: Q[] = [], picks: number[] = [], done = false, mix = false;
  const view = sheetView(() => 'quiz', 'Printable quiz and answer key');
  const main = h('div', { class: 'tk-col' }), err = h('div');
  const ta = textarea({ rows: 20, value: st.text, onInput: (v) => { st.text = v; store.set(st); later(); } });
  const title = input({ value: st.title, onInput: (v) => { st.title = v; store.set(st); later(); } });
  const bar = tabs([{ id: 'play', label: 'Take the quiz' }, { id: 'print', label: 'Print' }], { onChange: (v) => { mode = v; draw(); } });
  const LET = 'ABCDEFGH';
  function build() {
    try { qs = parseQuiz(st.text); setChildren(err); } catch (e: any) { qs = []; setChildren(err, notice(e.message, 'error')); }
    restart();
  }
  const later = debounce(build, 300);
  function restart() {
    order = (mix ? shuffle(qs) : qs).map((q) => { if (!mix) return q; const idx = shuffle(q.o.map((_, i) => i)); return { q: q.q, o: idx.map((i) => q.o[i]), a: idx.indexOf(q.a) }; });
    picks = order.map(() => -1); done = false; draw();
  }
  function pages(): Page[] {
    if (!order.length) return [];
    const out: Page[] = [];
    let s = header(st.title || 'Quiz', A4.w, `${order.length} questions`), y = 156;
    const flush = () => { out.push(page(s)); s = ''; y = 60; };
    order.forEach((q, i) => {
      const ql = wrapText(`${i + 1}. ${q.q}`, 670, 15, 700), ol = q.o.map((o, k) => wrapText(`${LET[k]})  ${o}`, 630, 14));
      const hh = ql.length * 20 + ol.flat().length * 21 + 22;
      if (y + hh > 1080 && y > 160) flush();
      for (const l of ql) { s += txt(60, y, l, { size: 15, weight: 700 }); y += 20; }
      y += 3;
      for (const o of ol) o.forEach((l, k) => { if (!k) s += `<circle cx="86" cy="${y - 5}" r="6" fill="none" stroke="#555"/>`; s += txt(102, y, l, { size: 14 }); y += 21; });
      y += 19;
    });
    flush();
    s = txt(A4.w / 2, 62, 'Answer key: ' + (st.title || 'Quiz'), { size: 22, weight: 700, anchor: 'middle' }); y = 110;
    order.forEach((q, i) => { const l = wrapText(`${i + 1}. ${LET[q.a]})  ${q.o[q.a]}`, 660, 14); if (y + l.length * 22 > 1080) flush(); for (const x of l) { s += txt(60, y, x, { size: 14 }); y += 22; } });
    out.push(page(s));
    return out;
  }
  function draw() {
    if (mode === 'print') { setChildren(main, view.el); view.set(pages()); return; }
    if (!order.length) return setChildren(main);
    const score = order.filter((q, i) => picks[i] === q.a).length;
    setChildren(main, done ? panel('Your score', statGrid([{ label: 'Score', value: `${score} / ${order.length}`, big: true }, { label: 'Percentage', value: Math.round((score / order.length) * 100) + '%' }, { label: 'Not answered', value: picks.filter((p) => p < 0).length }])) : null,
      order.map((q, i) => panel(`${i + 1}. ${q.q}`, q.o.map((o, k) => {
        const good = done && k === q.a, bad = done && picks[i] === k && k !== q.a;
        const r = h('input', { type: 'radio', name: 'study-q' + i, checked: picks[i] === k, disabled: done });
        r.addEventListener('change', () => { picks[i] = k; });
        return h('label', { style: `display:flex;gap:10px;align-items:center;padding:9px 12px;border-radius:var(--radius-sm);cursor:${done ? 'default' : 'pointer'};border:1px solid var(${good ? '--success' : bad ? '--danger' : '--border'});background:var(${good ? '--success-soft' : bad ? '--danger-soft' : '--surface'})` }, r, h('span', { style: 'flex:1' }, `${LET[k]}) ${o}`), good ? badge('Right answer', 'ok') : bad ? badge('Your answer', 'bad') : null);
      }))),
      h('div', { class: 'tk-row' }, done ? button('Try again', { variant: 'primary', icon: 'refresh-cw', onClick: restart }) : button('Check my answers', { variant: 'primary', icon: 'check', onClick: () => { done = true; draw(); root.scrollIntoView({ block: 'start' }); } })));
  }
  root.append(stack(sideLayout(h('div', { class: 'tk-col' }, panel('Questions', field('Quiz title', title), field('Questions', ta, 'Leave an empty line between questions. Put * before the right option.'), checkbox('Shuffle questions and options', { onChange: (v) => { mix = v; restart(); } }), h('div', null, button('Load sample', { size: 'sm', variant: 'ghost', onClick: () => { ta.value = st.text = QUIZ; store.set(st); build(); } })))), h('div', { class: 'tk-col' }, err, bar, main))));
  build();
};
export default { 'flashcards-maker': flashcards, 'quiz-maker': quiz } as Record<string, ToolMount>;
