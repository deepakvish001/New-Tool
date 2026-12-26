/** English grammar, spelling and style with Harper (WebAssembly, in a worker), plus notes on Indian English phrases. */
import {
  h, stack, panel, row, field, select, checkbox, button, notice, badge, setChildren, progressBar, debounce, copyButton, downloadButton,
  downloadText, pickFiles, readText, persisted, toast, input, fmt, icon,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import type { Finding } from './_grammar-worker';
import { findSlips } from './_grammar-india';

type Group = 'spelling' | 'grammar' | 'punctuation' | 'capital' | 'word' | 'style' | 'india';
interface Item extends Finding {
  id: number;
  group: Group;
}

const GROUPS: Record<Group, { label: string; color: string; badge: 'bad' | 'warn' | 'ok' | '' }> = {
  spelling: { label: 'Spelling', color: '#e5484d', badge: 'bad' },
  grammar: { label: 'Grammar', color: '#d9730d', badge: 'warn' },
  punctuation: { label: 'Punctuation', color: '#b08600', badge: 'warn' },
  capital: { label: 'Capital letters', color: '#8e4ec6', badge: '' },
  word: { label: 'Word choice', color: '#0b7fd0', badge: '' },
  style: { label: 'Style', color: '#0c8f6d', badge: 'ok' },
  india: { label: 'Indian English', color: '#7a7f87', badge: '' },
};
const KIND_GROUP: Record<string, Group> = {
  Spelling: 'spelling', Typo: 'spelling', BoundaryError: 'spelling',
  Agreement: 'grammar', Grammar: 'grammar', Nonstandard: 'grammar', WordOrder: 'grammar', Miscellaneous: 'grammar', Repetition: 'grammar',
  Punctuation: 'punctuation', Formatting: 'punctuation',
  Capitalization: 'capital',
  Usage: 'word', WordChoice: 'word', Eggcorn: 'word', Malapropism: 'word', Regionalism: 'word',
  Enhancement: 'style', Readability: 'style', Redundancy: 'style', Style: 'style',
};
/** Short reasons per kind. The page in Hindi shows these, because the engine explains only in English. */
const KIND_NOTE: Record<string, string> = {
  Spelling: 'This word is not in the dictionary.',
  Typo: 'This looks like a typing mistake.',
  BoundaryError: 'One word was split, or two words were joined.',
  Agreement: 'The words do not fit together, for example "he go" in place of "he goes".',
  Grammar: 'The form of a word or the sentence is not right.',
  Nonstandard: 'This is not standard English.',
  WordOrder: 'The words are in the wrong order.',
  Miscellaneous: 'A small word is wrong here, for example "a" in place of "an".',
  Repetition: 'A word is written twice.',
  Punctuation: 'A comma, full stop, apostrophe or other mark is missing or wrong.',
  Formatting: 'The spacing or the marks are not as usual.',
  Capitalization: 'A capital letter is missing or not needed.',
  Usage: 'The word or its little partner word is not used this way.',
  WordChoice: 'Another word fits better here.',
  Eggcorn: 'It sounds alike, but the right phrase is different.',
  Malapropism: 'A similar word with another meaning was used.',
  Regionalism: 'The word belongs to another kind of English than the one you chose.',
  Enhancement: 'It can be said better.',
  Readability: 'It is hard to read. A shorter sentence helps.',
  Redundancy: 'A word says the same thing twice.',
  Style: 'It is correct, but can be said more clearly.',
};

const CSS = `
.gc-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start}
.gc-grid>*{min-width:0}
.gc-scroll{position:relative;max-height:min(58vh,620px);overflow:auto;border:1.5px solid var(--border);border-radius:13px;background:var(--field);overscroll-behavior:contain}
.gc-scroll:focus-within{border-color:var(--cat)}
.gc-text{position:relative;min-height:220px}
.gc-text>*{display:block;box-sizing:border-box;width:100%;margin:0;padding:14px;border:0;font:400 1.02rem/1.65 var(--font);letter-spacing:normal;white-space:pre-wrap;overflow-wrap:break-word;word-break:normal;tab-size:4}
.gc-back{position:absolute;inset:0;color:transparent;pointer-events:none}
.gc-back mark{color:transparent;background:color-mix(in srgb,var(--m) 16%,transparent);box-shadow:inset 0 -2px 0 var(--m);border-radius:3px 3px 0 0}
.gc-back mark.on{background:color-mix(in srgb,var(--m) 38%,transparent)}
.gc-text textarea{position:relative;min-height:220px;background:none;color:var(--text);resize:none;overflow:hidden;outline:none}
.gc-card{display:grid;gap:8px;padding:12px 14px;border-radius:14px;background:var(--card);border:2px solid transparent}
.gc-card.on{border-color:var(--cat)}
.gc-list{display:grid;gap:8px}
.gc-word{flex:1 1 120px;min-width:0;min-height:44px;margin:-8px 0;padding:0;border:0;background:none;color:inherit;font:700 1rem/1.3 var(--font);text-align:left;overflow-wrap:anywhere;cursor:pointer}
.gc-fix{max-width:100%;height:auto!important;min-height:40px;padding-block:6px!important;white-space:normal!important;overflow-wrap:anywhere;line-height:1.25!important}
.gc-chips{display:flex;flex-wrap:wrap;gap:6px}
.gc-chips button{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:4px 13px;border:0;border-radius:12px;background:var(--field);color:var(--text);font:600 .95rem/1.2 var(--font)}
.gc-chips button i{width:9px;height:9px;border-radius:50%}
.gc-chips button[aria-pressed=true]{background:var(--pick);color:var(--pick-ink)}
@media (max-width:700px){.gc-chips button{min-height:44px}.gc-fix{min-height:44px}.gc-scroll{max-height:46vh}}
@media (min-width:1080px){.gc-grid{grid-template-columns:minmax(0,1fr) minmax(320px,390px)}.gc-list{max-height:min(66vh,700px);overflow:auto;overscroll-behavior:contain}}
`;

const SAMPLE = `Dear Sir,

Myself Rahul Sharma, and I am writing regarding the accountant post at your Pune office. I has five years of experience in GST and Tally. In my last job I was handling accounts of more then 40 clients, and I recieved an award for it's accuracy.

I have attached my resume. Kindly go through it and do the needful. I would be happy to discuss about the salary, which is currently 6 lakh per year.

Thanking you,
Rahul`;

const mount: ToolMount = (root, ctx) => {
  const hindi = document.documentElement.lang === 'hi';
  const cleanWords = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string').map((x) => x.trim()).filter((x) => x && x.length < 60 && !/\s/.test(x)))].slice(0, 5000) : []);
  const storedWords = persisted<unknown>('grammar-words', []);
  let myWords = cleanWords(storedWords.get());
  const stored = persisted<any>('grammar-settings', {});
  const s0 = stored.get() && typeof stored.get() === 'object' ? stored.get() : {};
  let dialect = ['0', '1', '2', '3', '4'].includes(String(s0.dialect)) ? String(s0.dialect) : '4';
  let india = s0.india !== false;
  let mode: string = ['auto', 'plain', 'markdown'].includes(s0.mode) ? s0.mode : 'auto';
  const saveSettings = () => stored.set({ dialect, india, mode });

  let found: Finding[] = [];
  let items: Item[] = [];
  let checked = ''; // the text the findings belong to
  let last = ''; // the text at the last input event
  let ignored = new Set<string>();
  let filter: Group | 'all' = 'all';
  let active = -1;
  let shown = 40;
  let nextId = 1;
  let english = true;

  // ---- Editor -------------------------------------------------------------
  const ta = h('textarea', {
    spellcheck: false, lang: 'en', autocomplete: 'off', autocapitalize: 'sentences', maxlength: 200000,
    'aria-label': 'Your English text', placeholder: 'Type or paste your English text here',
  });
  const back = h('div', { class: 'gc-back', 'aria-hidden': 'true', 'data-no-translate': true });
  const scroll = h('div', { class: 'gc-scroll' }, h('div', { class: 'gc-text' }, back, ta));
  function grow() {
    const y = scroll.scrollTop;
    ta.style.height = 'auto';
    ta.style.height = ta.scrollHeight + 'px';
    scroll.scrollTop = y;
  }
  function paint() {
    const text = ta.value;
    const parts: (Node | string)[] = [];
    let at = 0;
    for (const i of visible()) {
      if (i.start < at || i.end > text.length) continue;
      parts.push(text.slice(at, i.start), h('mark', { class: i.id === active ? 'on' : '', style: `--m:${GROUPS[i.group].color}` }, text.slice(i.start, i.end)));
      at = i.end;
    }
    parts.push(text.slice(at) + '\n');
    back.replaceChildren(...parts);
  }
  const visible = () => (filter === 'all' ? items : items.filter((i) => i.group === filter));
  const keyOf = (i: Finding) => i.rule + '|' + i.text.toLowerCase();

  /** Put findings of the engine and of the Indian English part together, without overlaps. */
  function merge() {
    const text = ta.value;
    const all: Item[] = [];
    if (india) for (const s of findSlips(text)) all.push({ ...s, id: 0, kind: 'India', rule: 'india', message: s.note, group: 'india' });
    for (const f of found) all.push({ ...f, id: 0, group: KIND_GROUP[f.kind] ?? 'style' });
    const rank = (i: Item) => (i.group === 'india' ? 0 : i.group === 'style' ? 2 : 1);
    all.sort((a, b) => rank(a) - rank(b) || a.start - b.start);
    const old = new Map(items.map((i) => [i.start + '|' + keyOf(i), i.id]));
    const keep: Item[] = [];
    for (const i of all) {
      if (ignored.has(keyOf(i)) || i.end <= i.start || keep.some((k) => i.start < k.end && i.end > k.start)) continue;
      i.id = old.get(i.start + '|' + keyOf(i)) ?? nextId++;
      keep.push(i);
    }
    items = keep.sort((a, b) => a.start - b.start);
    if (!items.some((i) => i.id === active)) active = -1;
    if (filter !== 'all' && !items.some((i) => i.group === filter)) filter = 'all';
  }

  /** While typing, move the marks along until the new check is there. */
  function follow() {
    const now = ta.value;
    if (now === last) return;
    let a = 0;
    const m = Math.min(now.length, last.length);
    while (a < m && now[a] === last[a]) a++;
    let b = 0;
    while (b < m - a && now[now.length - 1 - b] === last[last.length - 1 - b]) b++;
    const oldEnd = last.length - b;
    const d = now.length - last.length;
    const move = <T extends Finding>(list: T[]) => list.filter((f) => f.end < a || f.start > oldEnd || (f.end === a && /\s/.test(now[a] ?? ' ')) || f.start === oldEnd).map((f) => (f.start >= oldEnd ? { ...f, start: f.start + d, end: f.end + d } : f));
    found = move(found);
    last = now;
    merge();
  }

  function onInput() {
    follow();
    grow();
    paint();
    lists();
    if (ready) checkSoon();
  }
  ta.addEventListener('input', onInput);
  // The text is not saved, so the browser asks before a longer edited text is lost.
  let kept = '';
  const keep = () => void (kept = ta.value);
  ta.addEventListener('copy', keep);
  ta.addEventListener('cut', keep);
  addEventListener('beforeunload', (e) => {
    if (ta.value.length > 300 && ta.value !== kept && ta.value !== SAMPLE) e.preventDefault();
  }, { signal: ctx.signal });
  const pointed = () => {
    if (ta.selectionStart !== ta.selectionEnd) return;
    const p = ta.selectionStart;
    const hit = visible().find((i) => p >= i.start && p <= i.end);
    const id = hit?.id ?? -1;
    if (id === active) return;
    active = id;
    paint();
    lists(true);
  };
  ta.addEventListener('click', pointed);
  ta.addEventListener('keyup', (e) => /^(Arrow|Home|End|Page)/.test(e.key) && pointed());

  /** Change a part of the text so that Undo in the browser still works and the cursor stays where it was. */
  function change(start: number, end: number, text: string) {
    const caret = [ta.selectionStart, ta.selectionEnd].map((p) => (p >= end ? p + text.length - (end - start) : p > start ? start + text.length : p));
    const touch = matchMedia('(pointer: coarse)').matches;
    const y = scroll.scrollTop;
    // On a phone the keyboard must not jump up for a tap on a card.
    if (touch) ta.inputMode = 'none';
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(start, end);
    let ok = false;
    try {
      ok = text ? document.execCommand('insertText', false, text) : document.execCommand('delete');
    } catch {
      ok = false;
    }
    if (!ok) {
      ta.setRangeText(text, start, end, 'end');
      onInput();
    }
    ta.setSelectionRange(caret[0], caret[1]);
    scroll.scrollTop = y;
    if (touch) {
      ta.blur();
      ta.inputMode = 'text';
    }
  }
  function applyMany(list: { item: Item; fix: string }[]) {
    if (!list.length) return;
    const text = ta.value;
    const sorted = [...list].sort((a, b) => a.item.start - b.item.start);
    const first = sorted[0].item.start;
    const [, end] = range(sorted[sorted.length - 1].item, sorted[sorted.length - 1].fix);
    let out = '';
    let at = range(sorted[0].item, sorted[0].fix)[0];
    const begin = Math.min(first, at);
    at = begin;
    for (const { item, fix } of sorted) {
      const [a, b] = range(item, fix);
      if (a < at) continue;
      out += text.slice(at, a) + fix;
      at = b;
    }
    active = -1;
    change(begin, Math.max(end, at), out + text.slice(at, Math.max(end, at)));
  }
  /** Removing a word also removes one space next to it. */
  function range(i: Item, fix: string): [number, number] {
    const t = ta.value;
    if (fix || !/\w/.test(i.text)) return [i.start, i.end];
    if (t[i.start - 1] === ' ' && /[\s.,;:!?]|^$/.test(t[i.end] ?? '')) return [i.start - 1, i.end];
    return [i.start, i.end];
  }

  // ---- Cards --------------------------------------------------------------
  const chips = h('div', { class: 'gc-chips' });
  const listEl = h('div', { class: 'gc-list' });
  const pop = h('div');
  const allBar = h('div');
  const summary = h('div', { class: 'tk-hint', 'aria-live': 'polite' });
  const state = h('div', { 'aria-live': 'polite' });
  const wide = matchMedia('(min-width: 1080px)');

  function why(i: Item) {
    if (i.group === 'india' || i.rule.startsWith('own:')) return h('div', { style: 'color:var(--text-2)' }, i.message);
    const only = i.fixes[0] !== undefined && i.kind === 'Spelling' && i.fixes[0].toLowerCase() === i.text.toLowerCase();
    if (only) return h('div', { style: 'color:var(--text-2)' }, 'A name is written with a capital letter.');
    if (i.kind === 'Spelling') return h('div', { style: 'color:var(--text-2)' }, /^\p{Lu}/u.test(i.text) ? 'This word is not in the dictionary. If it is a name, add it to your words.' : 'This word is not in the dictionary.');
    if (!hindi) return h('div', { style: 'color:var(--text-2)' }, i.message);
    return h(
      'div',
      { style: 'color:var(--text-2)' },
      h('div', null, KIND_NOTE[i.kind] ?? KIND_NOTE.Grammar),
      h('details', { style: 'margin-top:6px' }, h('summary', { style: 'cursor:pointer;min-height:44px;align-content:center' }, 'The reason in English'), h('div', { lang: 'en', 'data-no-translate': true }, i.message)),
    );
  }
  function card(i: Item) {
    const same = i.group === 'india' ? [] : items.filter((x) => x.fixes.length && keyOf(x) === keyOf(i));
    const g = GROUPS[i.group];
    const el = h(
      'div',
      { class: 'gc-card' + (i.id === active ? ' on' : ''), dataset: { id: String(i.id) } },
      h(
        'div',
        { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between' },
        h('button', { type: 'button', 'data-no-translate': true, class: 'gc-word', onClick: () => goTo(i) }, i.text.trim() || '␣'),
        badge(g.label, g.badge),
      ),
      why(i),
      i.fixes.length
        ? h('div', { style: 'display:flex;flex-wrap:wrap;gap:6px' }, i.fixes.slice(0, 4).map((f) =>
            f.trim() ? h('button', { type: 'button', class: 'tk-btn gc-fix', 'data-no-translate': true, onClick: () => applyMany([{ item: i, fix: f }]) }, f.trim()) : h('button', { type: 'button', class: 'tk-btn gc-fix', onClick: () => applyMany([{ item: i, fix: f }]) }, i.text.trim() ? 'Remove it' : 'Fix the space')))
        : null,
      h(
        'div',
        { style: 'display:flex;flex-wrap:wrap;gap:2px;margin-left:-8px' },
        same.length > 1 ? button(`Fix all ${same.length}`, { size: 'sm', variant: 'ghost', icon: 'check', onClick: () => applyMany(same.map((x) => ({ item: x, fix: x.fixes[0] }))) }) : null,
        button('Ignore', { size: 'sm', variant: 'ghost', onClick: () => { ignored.add(keyOf(i)); refresh(); } }),
        i.kind === 'Spelling' ? button('Add to my words', { size: 'sm', variant: 'ghost', icon: 'plus', onClick: () => addWords([i.text]) }) : null,
      ),
    );
    return el;
  }
  function goTo(i: Item) {
    active = i.id;
    paint();
    lists();
    const m = back.querySelector<HTMLElement>('mark.on');
    if (m) scroll.scrollTo({ top: Math.max(0, m.offsetTop - scroll.clientHeight / 3), behavior: 'smooth' });
    if (!wide.matches) scroll.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function lists(toCard = false) {
    const count = (g: Group) => items.filter((i) => i.group === g).length;
    const chip = (id: Group | 'all', label: string, n: number) =>
      h('button', { type: 'button', 'aria-pressed': String(filter === id), onClick: () => { filter = id; shown = 40; active = -1; paint(); lists(); } }, id === 'all' ? null : h('i', { style: `background:${GROUPS[id].color}` }), h('span', null, label), h('span', { style: 'font-variant-numeric:tabular-nums' }, String(n)));
    setChildren(chips, items.length ? [chip('all', 'All', items.length), (Object.keys(GROUPS) as Group[]).filter(count).map((g) => chip(g, GROUPS[g].label, count(g)))] : null);
    const v = visible();
    const words = (ta.value.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;
    setChildren(summary, words ? [h('span', null, `${fmt(words)} words`)] : null);
    const at = v.findIndex((i) => i.id === active);
    if (at >= shown) shown = at + 10;
    // Notes about Indian English are a matter of taste: "fix all" takes them only when they are chosen.
    // An unknown word with a capital letter is often a name. It is changed only by hand.
    const nameLike = (i: Item) => i.kind === 'Spelling' && /^\p{Lu}/u.test(i.text) && i.fixes[0]?.toLowerCase() !== i.text.toLowerCase();
    const fixable = v.filter((i) => i.fixes.length && !nameLike(i) && (filter === 'india' || i.group !== 'india'));
    setChildren(
      allBar,
      fixable.length > 1
        ? h('div', { class: 'tk-col', style: 'gap:6px' }, button(`Fix these ${fixable.length}`, { icon: 'check', onClick: () => applyMany(fixable.map((i) => ({ item: i, fix: i.fixes[0] }))) }), h('span', { class: 'tk-hint' }, 'Takes the first suggestion each time and leaves unknown names alone. Read the text once more afterwards. "Undo" brings it back.'))
        : null,
    );
    setChildren(
      listEl,
      v.slice(0, shown).map(card),
      v.length > shown ? button(`Show ${Math.min(40, v.length - shown)} more`, { onClick: () => { shown += 40; lists(); } }) : null,
      !v.length && ta.value.trim() ? (ready && checked === ta.value ? notice('Nothing to correct was found. The checker does not see every mistake, so read the text once more.', 'info') : null) : null,
    );
    const a = v.find((i) => i.id === active);
    setChildren(pop, a && !wide.matches ? card(a) : null);
    if (toCard && a && wide.matches) {
      const c = listEl.querySelector<HTMLElement>(`[data-id="${a.id}"]`);
      if (c) listEl.scrollTo({ top: c.offsetTop - listEl.offsetTop - 8, behavior: 'smooth' });
    }
    checkBtn.hidden = ready;
    undoBtn.disabled = redoBtn.disabled = !ta.value && !last;
    side.hidden = !items.length && !(ready && checked === ta.value && !!ta.value.trim());
  }
  function refresh() {
    merge();
    paint();
    lists();
  }

  // ---- Engine -------------------------------------------------------------
  let worker: Worker | null = null;
  let ready = false;
  let loading = false;
  let busyId = 0;
  let seq = 0;
  let slow: ReturnType<typeof setTimeout> | undefined;
  const bar = progressBar();
  const barText = h('div', { class: 'tk-hint' }, '');
  const barRow = h('div', { class: 'tk-col', style: 'gap:6px' }, bar, row(barText, button('Cancel', { size: 'sm', variant: 'ghost', icon: 'x', onClick: () => drop() })));
  barRow.hidden = true;

  function drop() {
    worker?.terminate();
    worker = null;
    checkBtn.disabled = false;
    ready = loading = false;
    busyId = 0;
    clearTimeout(slow);
    barRow.hidden = true;
    lists();
  }
  function fail(message: string) {
    console.warn('Grammar checker:', message);
    drop();
    setChildren(
      state,
      h('div', { class: 'tk-col' }, notice(
        /memory|alloc|Aborted|unreachable/i.test(message)
          ? 'The checker ran out of memory on this device. Close other tabs or check a shorter text.'
          : 'The checker could not be loaded. Check your internet connection and try again. The notes on Indian English work without it.',
        'error',
      ), row(button('Try again', { icon: 'refresh-cw', onClick: () => start() }))),
    );
  }
  function start() {
    if (loading) return;
    if (!ta.value.trim()) {
      setChildren(state, notice('Type or paste some text first.', 'warn'));
      return ta.focus();
    }
    setChildren(state);
    if (ready) return check();
    if (typeof WebAssembly === 'undefined' || typeof Worker === 'undefined') return fail('no WebAssembly');
    loading = true;
    barRow.hidden = false;
    bar.set(null);
    barText.textContent = 'Loading the checker…';
    checkBtn.disabled = true;
    worker = new Worker(new URL('./_grammar-worker.ts', import.meta.url), { type: 'module' });
    worker.onerror = (e) => {
      e.preventDefault?.();
      checkBtn.disabled = false;
      fail(e.message || 'worker');
    };
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'load') {
        bar.set(m.done);
        barText.textContent = m.done >= 1 ? 'Starting the checker…' : `Loading the checker: ${Math.round(m.done * 100)}%`;
      } else if (m.type === 'ready') {
        // The kind of English or the own words may have been changed while the engine was loading.
        if (setup() !== asked) return ask();
        ready = true;
        loading = false;
        checkBtn.disabled = false;
        barRow.hidden = true;
        check();
      } else if (m.type === 'done') {
        busyId = 0;
        clearTimeout(slow);
        barRow.hidden = true;
        if (ta.value !== sent) return check(); // the text changed meanwhile
        found = m.findings;
        checked = sent;
        english = m.english;
        merge();
        paint();
        lists();
        sayLanguage();
      } else if (m.type === 'error') {
        checkBtn.disabled = false;
        fail(m.message);
      }
    };
    ask();
  }
  let asked = '';
  const setup = () => JSON.stringify([dialect, myWords]);
  function ask() {
    asked = setup();
    worker?.postMessage({ op: 'setup', dialect: Number(dialect), words: myWords });
  }
  let sent = '';
  function check() {
    if (!ready || !worker || busyId) return;
    sent = ta.value;
    if (!sent.trim()) {
      found = [];
      checked = sent;
      setChildren(state);
      return refresh();
    }
    busyId = ++seq;
    slow = setTimeout(() => {
      bar.set(null);
      barText.textContent = 'Checking…';
      barRow.hidden = false;
    }, 500);
    const md = mode === 'markdown' || (mode === 'auto' && /^#{1,6} \S|^```|\[[^\]\n]+\]\([^)\s]+\)|\*\*\S[^*\n]*\*\*/m.test(sent));
    worker.postMessage({ op: 'lint', id: busyId, text: sent, markdown: md });
  }
  const checkSoon = debounce(check, 450);
  function reconfigure() {
    if (!ready || !worker) return;
    busyId = 0;
    clearTimeout(slow);
    ready = false;
    loading = true;
    ask();
  }
  function sayLanguage() {
    const t = ta.value;
    const letters = (t.match(/\p{L}/gu) ?? []).length;
    const foreign = (t.match(/[^\x00-\x7f\u00c0-\u024f]/gu) ?? []).filter((c) => /\p{L}/u.test(c)).length;
    setChildren(state, letters > 25 && (foreign / letters > 0.3 || !english) ? notice('This does not look like English. The checker knows only English, so the marks will not help for Hindi, Hinglish or other languages.', 'warn') : null);
  }
  ctx.signal.addEventListener('abort', () => worker?.terminate());

  // ---- Own words ----------------------------------------------------------
  const wordsList = h('div', { style: 'display:flex;flex-wrap:wrap;gap:6px', 'data-no-translate': true });
  const wordsTitle = h('summary', { style: 'cursor:pointer;font-weight:600;min-height:44px;display:flex;gap:6px;align-items:center' });
  const wordInput = input({ placeholder: 'New word', attrs: { 'aria-label': 'New word', maxlength: 59 } });
  function drawWords() {
    setChildren(wordsTitle, icon('chevron-down'), h('span', null, `My words: ${myWords.length}`));
    setChildren(wordsList, [...myWords].sort((a, b) => a.localeCompare(b)).slice(0, 300).map((w) =>
      h('button', { type: 'button', class: 'tk-btn sm', style: 'font-weight:500', onClick: () => setWords(myWords.filter((x) => x !== w)) }, w, ' ×')));
  }
  function setWords(list: string[]) {
    myWords = cleanWords(list);
    storedWords.set(myWords);
    drawWords();
    const own = new Set(myWords.map((w) => w.toLowerCase()));
    found = found.filter((f) => f.kind !== 'Spelling' || !own.has(f.text.toLowerCase()));
    refresh();
    reconfigure();
  }
  const addWords = (list: string[]) => {
    const good = cleanWords(list);
    if (!good.length) return toast('Enter one word without spaces', 'error');
    setWords([...myWords, ...good]);
    toast('Added to your words');
  };
  const addOwn = () => {
    addWords([wordInput.value]);
    wordInput.value = '';
  };
  wordInput.addEventListener('keydown', (e) => e.key === 'Enter' && addOwn());
  const wordsBox = h(
    'details',
    null,
    wordsTitle,
    h(
      'div',
      { class: 'tk-col' },
      h('div', { style: 'display:flex;gap:8px' }, wordInput, button('Add', { icon: 'plus', onClick: addOwn })),
      wordsList,
      h('div', { class: 'tk-hint' }, 'These words are never marked. They are kept only in this browser. Tap a word to take it out.'),
      row(
        button('Save a backup', { size: 'sm', icon: 'download', onClick: () => (myWords.length ? downloadText(myWords.join('\n') + '\n', 'my-words.txt') : toast('Nothing to download')) }),
        button('Load a backup', { size: 'sm', icon: 'upload', onClick: async () => {
          const [f] = await pickFiles('.txt,text/plain');
          if (!f) return;
          const list = cleanWords((await readText(f)).split(/[\s,;]+/));
          if (!list.length || list.some((w) => /[\u0000-\u0008\ufffd]/.test(w))) return toast('No words were found in this file', 'error');
          setWords([...myWords, ...list]);
          toast('The words were added');
        } }),
      ),
    ),
  );

  // ---- Page ---------------------------------------------------------------
  const checkBtn = button('Check the text', { variant: 'primary', size: 'lg', icon: 'check', onClick: () => start() });
  const undoBtn = button('Undo', { size: 'sm', variant: 'ghost', icon: 'undo-2', onClick: () => { ta.focus({ preventScroll: true }); document.execCommand('undo'); } });
  const redoBtn = button('Redo', { size: 'sm', variant: 'ghost', icon: 'redo-2', onClick: () => { ta.focus({ preventScroll: true }); document.execCommand('redo'); } });
  function setText(t: string) {
    ta.focus({ preventScroll: true });
    ta.select();
    if (!(t ? document.execCommand('insertText', false, t) : document.execCommand('delete')) || ta.value !== t.replace(/\r\n?/g, '\n')) {
      ta.value = t;
      onInput();
    }
    ta.setSelectionRange(0, 0);
    scroll.scrollTop = 0;
    ignored = new Set();
    refresh();
  }
  async function openFile(f: File) {
    if (f.size > 1_500_000) return setChildren(state, notice('This file is too large. Paste a part of the text instead.', 'error'));
    const t = await readText(f);
    if (/\u0000/.test(t)) return setChildren(state, notice('This is not a plain text file. Open the document and paste its text here.', 'error'));
    setText(t.slice(0, 200000));
  }

  const editor = panel(
    { title: 'Your text', actions: [
      button('Example', { size: 'sm', variant: 'ghost', onClick: () => { setText(SAMPLE); if (matchMedia('(pointer: coarse)').matches) ta.blur(); } }),
      button('Open file', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: async () => { const [f] = await pickFiles('.txt,.md,.markdown,text/plain,text/markdown'); if (f) void openFile(f); } }),
      button('Clear', { size: 'sm', variant: 'ghost', icon: 'x', onClick: () => setText('') }),
    ] },
    scroll,
    pop,
    h('div', { class: 'tk-row', style: 'justify-content:space-between' }, summary, row(undoBtn, redoBtn, copyButton(() => (keep(), ta.value)), downloadButton('Download', () => (keep(), ta.value), 'checked-text.txt'))),
    checkBtn,
    barRow,
    state,
    h('div', { class: 'tk-hint' }, 'English only. Runs on your device: the text is not sent and not saved. The first check loads the checker, about 8 MB, from this site; after that it checks while you type.'),
  );
  const side = panel(null, chips, allBar, listEl);
  const settings = panel(
    'Settings',
    h(
      'div',
      { class: 'tk-grid-2' },
      field('Kind of English', select([
        { value: '4', label: 'Indian' },
        { value: '1', label: 'British' },
        { value: '0', label: 'American' },
        { value: '2', label: 'Australian' },
        { value: '3', label: 'Canadian' },
      ], { value: dialect, onChange: (v) => { dialect = v; saveSettings(); reconfigure(); } }), 'Decides for example between "colour" and "color".'),
      field('Kind of text', select([
        { value: 'auto', label: 'Find out by itself' },
        { value: 'plain', label: 'Email, resume or other plain text' },
        { value: 'markdown', label: 'Markdown' },
      ], { value: mode, onChange: (v) => { mode = v; saveSettings(); if (ready) check(); } }), 'In Markdown, code and link addresses are left out.'),
    ),
    checkbox('Show notes on Indian English, such as "do the needful"', { checked: india, onChange: (v) => { india = v; saveSettings(); refresh(); } }),
    h('div', { class: 'tk-hint' }, 'These phrases are normal in India. The notes help when you write to readers in other countries.'),
    wordsBox,
  );

  root.append(h('style', null, CSS), stack(h('div', { class: 'gc-grid' }, editor, side), settings));
  drawWords();
  lists();
  const ro = new ResizeObserver(() => grow());
  ro.observe(scroll);
  wide.addEventListener('change', () => lists(), { signal: ctx.signal });
  const handed = ctx.handoff.splice(0)[0];
  if (handed) void openFile(handed);
  return () => {
    ro.disconnect();
    worker?.terminate();
  };
};

export default mount;
