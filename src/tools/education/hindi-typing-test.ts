/** Typing test in the way of the Indian exams: Hindi with Remington Gail, InScript or Kruti Dev keys, and English. */
import type { ToolMount } from '../types';
import { h, stack, panel, button, field, select, segmented, checkbox, numberInput, textarea, setChildren, notice, toast, statGrid, table, debounce, fmt } from '../../lib/ui';
import { compare, wordsOf } from './_exampack-compare';
import { ENGLISH } from './_exampack-passages-en';
import { HINDI } from './_exampack-passages-hi';
import { board, clock, graph, kinds, review, typeStyle, type Board } from './_exampack-type-ui';
import { keysFor, norm, typer, type LayoutId, type Typer } from './_exampack-type-keys';
import { list, num, one, store, str } from './_exampack-store';

type Lang = 'hi' | 'en';
interface Entry {
  at: number;
  lang: Lang;
  layout: LayoutId;
  min: number;
  gross: number;
  net: number;
  wpm: number;
  err: number;
  full: number;
  half: number;
}
interface Saved {
  exam: string;
  lang: Lang;
  layout: LayoutId;
  pass: string;
  own: string;
  minutes: number;
  goal: number;
  back: boolean;
  light: boolean;
  keys: boolean;
  log: Entry[];
}
/** Usual values: minutes, Hindi and English speed. The notice of the exam decides, so all of them can be changed. */
const EXAMS: Record<string, { label: string; min: number; hi: number; en: number; layout?: LayoutId }> = {
  own: { label: 'My own settings', min: 5, hi: 25, en: 30 },
  ssc: { label: 'SSC CHSL', min: 10, hi: 30, en: 35 },
  cpct: { label: 'CPCT (Madhya Pradesh)', min: 15, hi: 20, en: 30 },
  upp: { label: 'UP Police computer operator', min: 15, hi: 25, en: 30, layout: 'inscript' },
  court: { label: 'High court and district court', min: 10, hi: 25, en: 30 },
  clerk: { label: 'Clerk and junior assistant', min: 10, hi: 25, en: 30 },
};
const touch = () => matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;

const mount: ToolMount = (root, ctx) => {
  typeStyle();
  const db = store<Saved>('typing-test', (x) => ({
    exam: one(x?.exam, Object.keys(EXAMS), 'own'), lang: one(x?.lang, ['hi', 'en'] as const, 'hi'), layout: one(x?.layout, ['gail', 'inscript', 'kruti', 'system'] as const, touch() ? 'system' : 'gail'),
    pass: str(x?.pass, 20, 'h1'), own: str(x?.own, 60000), minutes: num(x?.minutes, 1, 15, 5), goal: num(x?.goal, 1, 200, 25), back: x?.back !== false, light: x?.light !== false, keys: x?.keys !== false,
    log: list(x?.log).slice(-500).filter((e) => Number.isFinite(e?.at) && Number.isFinite(e?.net)).map((e): Entry => ({ at: e.at, lang: one(e.lang, ['hi', 'en'] as const, 'hi'), layout: one(e.layout, ['gail', 'inscript', 'kruti', 'system'] as const, 'system'), min: num(e.min, 0, 15, 1), gross: num(e.gross, 0, 500, 0), net: num(e.net, 0, 500, 0), wpm: num(e.wpm, 0, 500, 0), err: num(e.err, 0, 1000, 0), full: num(e.full, 0, 9999, 0), half: num(e.half, 0, 9999, 0) })),
  }));
  const s = () => db.value;
  const save = debounce(() => db.save(), 300);
  const passages = () => (s().lang === 'hi' ? HINDI : ENGLISH);
  const layout = (): LayoutId => (s().lang === 'en' ? 'system' : s().layout);

  /** The chosen passage, followed by the next ones when the time is long. */
  const target = (): string => {
    const v = s();
    if (v.pass === 'own') {
      const t = norm(v.own).replace(/\s+/g, ' ').trim();
      // This keyboard has the visarga but no colon; on paper they look the same.
      return layout() === 'gail' ? t.replace(/([\u0900-\u097f]):/g, '$1ः') : t;
    }
    const all = passages();
    const i = Math.max(0, all.findIndex((p) => p.id === v.pass));
    const need = v.minutes * Math.max(45, v.goal * 1.6);
    const out: string[] = [];
    let n = 0;
    for (let k = 0; k < all.length && n < need; k++) {
      const t = all[(i + k) % all.length].text;
      out.push(t);
      n += t.split(' ').length;
    }
    return norm(out.join(' '));
  };

  // ---- parts
  const setup = h('div', { class: 'tk-panel' });
  const text = h('div', { class: 'xt-text', 'data-no-translate': '', tabIndex: 0, role: 'group', 'aria-label': 'Passage to type' });
  const ta = textarea({ rows: 6, attrs: { class: 'tk-textarea xt-in', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Type the passage here', 'data-gramm': 'false' } });
  ta.className = 'tk-textarea xt-in';
  ta.spellcheck = false;
  const time = h('div', { class: 'xt-clock', role: 'timer', 'aria-label': 'Time left' });
  const live = h('div', { class: 'tk-hint' });
  const cannot = h('div');
  const kbBox = h('div');
  const out = h('div', { class: 'tk-col', style: 'gap:12px' });
  const logBox = h('div');
  const stopBtn = button('Finish now', { icon: 'check', onClick: () => finish() });
  const againBtn = button('Start again', { icon: 'rotate-ccw', onClick: () => {
    reset();
    ta.focus();
  } });

  let ref: string[] = [];
  let spans: HTMLElement[] = [];
  let t: Typer | null = null;
  let kb: Board | null = null;
  let started = 0;
  let over = false;
  let timer = 0;
  let before = '';
  let marked = -1;

  function reset() {
    clearInterval(timer);
    started = 0;
    over = false;
    marked = -1;
    const v = s();
    const T = target();
    ref = T ? T.split(' ') : [];
    text.lang = v.lang;
    text.scrollTop = 0;
    spans = ref.map((w) => h('span', null, w));
    setChildren(text, spans.length ? spans.flatMap((x) => [x, ' ']) : '');
    ta.value = '';
    before = '';
    ta.readOnly = !ref.length;
    ta.lang = v.lang;
    t?.destroy();
    kb?.destroy();
    kb = null;
    t = typer(ta, layout(), { back: () => s().back && !over, change });
    // The keyboard of the phone would cover the one on the page and types other letters.
    ta.inputMode = layout() !== 'system' && touch() ? 'none' : 'text';
    ta.placeholder = !ref.length ? 'Paste your own passage above first.' : layout() === 'system' && v.lang === 'hi' ? 'Type here with the Hindi keyboard of your phone or computer. The clock starts with the first key.' : 'The clock starts with the first key.';
    const shown = v.keys && !(layout() === 'system' && v.lang === 'hi') && !(layout() === 'system' && touch());
    if (shown) {
      kb = board(layout(), { press: (c) => {
        if (layout() === 'system') {
          ta.setRangeText(c, ta.selectionStart, ta.selectionEnd, 'end');
          change();
        } else t!.press(c);
      }, back: () => t!.back() });
    }
    // On a phone the passage, the box and the keys have to fit on one screen.
    ta.rows = kb && innerWidth < 700 ? 3 : 6;
    setChildren(kbBox, kb && panel('Keyboard', kb.el, v.light ? h('div', { class: 'tk-hint' }, 'The coloured key comes next.') : h('div', { class: 'tk-hint' }, 'Switch on "Show the current word" to see the next key.')));
    time.textContent = clock(v.minutes * 60);
    live.textContent = '';
    stopBtn.disabled = true;
    setChildren(out);
    const no = v.pass === 'own' && layout() !== 'system' ? [...new Set(ref.filter((w) => keysFor(layout(), w) === null))] : [];
    setChildren(cannot, no.length ? notice(h('span', null, h('span', null, 'These words have signs that this keyboard does not have, so they can not be typed right:'), ' ', h('b', { 'data-no-translate': '' }, no.slice(0, 12).join(', '))), 'warn') : null);
    follow();
  }

  /** Where the typist is, also after a word was left out or typed twice. */
  function where(): { pos: number; bad: Set<number>; part: string } {
    const typed = norm(ta.value);
    const words = typed.split(/\s+/);
    const part = words.pop() ?? '';
    const bad = new Set<number>();
    let pos = 0;
    for (const w of words) {
      if (!w) continue;
      if (ref[pos] === w) pos++;
      else if (pos && ref[pos - 1] === w) continue;
      else {
        const skip = [1, 2, 3].find((k) => ref[pos + k] === w);
        if (skip) {
          for (let k = 0; k < skip; k++) bad.add(pos + k);
          pos += skip + 1;
        } else bad.add(pos++);
      }
    }
    return { pos, bad, part };
  }
  function follow() {
    if (!s().light) return kb?.next(null);
    const { pos, bad, part } = where();
    for (let i = Math.max(0, Math.min(marked, pos) - 5); i <= Math.max(marked, pos) + 4 && i < spans.length; i++) spans[i].className = i === pos ? 'now' : i < pos ? (bad.has(i) ? 'bad' : 'ok') : '';
    marked = pos;
    const el = spans[pos];
    if (el) {
      const y = el.offsetTop - text.offsetTop;
      const top = el.offsetParent === text ? el.offsetTop : y;
      if (top < text.scrollTop + 4 || top > text.scrollTop + text.clientHeight - el.offsetHeight * 2.4) text.scrollTop = Math.max(0, top - el.offsetHeight * 0.9);
    }
    if (!kb || !el) return kb?.next(null);
    const want = keysFor(layout(), ref[pos]);
    const have = layout() === 'system' ? part : t!.word();
    if (want === null) return kb.next(null);
    if (!want.startsWith(have)) return kb.next(part === ref[pos] ? ' ' : s().back ? 'back' : null);
    kb.next(want[have.length] ?? ' ');
  }
  function change() {
    if (over) return;
    if (!started && ta.value) {
      started = performance.now();
      stopBtn.disabled = false;
      timer = window.setInterval(tick, 200);
    }
    before = ta.value;
    follow();
    tick();
    // The passage is complete: nothing more to type.
    const { pos } = where();
    if (pos >= ref.length && ref.length) finish();
    else if (pos === ref.length - 1 && norm(ta.value).trimEnd().endsWith(' ' + ref[pos])) finish();
  }
  const used = () => (started ? Math.min(s().minutes * 60, (performance.now() - started) / 1000) : 0);
  function tick() {
    if (!started || over) return;
    const u = used();
    time.textContent = clock(s().minutes * 60 - u);
    if (u >= s().minutes * 60) finish();
  }
  /** Key strokes that this text needs on the chosen keyboard, spaces included. */
  const strokes = (typed: string) => {
    const w = wordsOf(typed);
    return w.reduce((n, x) => n + (keysFor(layout(), x)?.length ?? [...x].length), 0) + Math.max(0, w.length - 1);
  };
  function finish() {
    if (over || !started) return;
    const sec = used();
    over = true;
    clearInterval(timer);
    ta.readOnly = true;
    stopBtn.disabled = true;
    kb?.next(null);
    const v = s();
    const typed = ta.value;
    const min = Math.max(1 / 60, sec / 60);
    const c = compare(ref.join(' '), typed, true);
    if (!c.typed) {
      setChildren(out, notice('Nothing was typed. Press "Start again" and type the passage.', 'warn'));
      return;
    }
    const keys = strokes(c.cut ? typed.trimEnd().slice(0, -c.cut.length) : typed);
    const gross = keys / 5 / min;
    const net = Math.max(0, (keys / 5 - c.sum) / min);
    const err = (c.sum / c.typed) * 100;
    const wpm = c.typed / min;
    const right = c.right / min;
    // A few words are no test.
    if (c.typed >= 10) {
      v.log.push({ at: Date.now(), lang: v.lang, layout: layout(), min: Math.round(min * 100) / 100, gross, net, wpm, err, full: c.full, half: c.half });
      v.log = v.log.slice(-500);
      if (!db.save()) toast('This browser did not save the result.', 'error', 4000);
    }
    const ok = net >= v.goal;
    setChildren(out,
      panel('Result',
        notice(ok ? `Goal reached: ${fmt(net, 1)} of ${fmt(v.goal, 0)} words a minute.` : `Goal not reached yet: ${fmt(net, 1)} of ${fmt(v.goal, 0)} words a minute.`, ok ? 'success' : 'info'),
        statGrid([
          { label: 'Net speed', value: `${fmt(net, 1)} wpm`, big: true, hint: 'mistakes taken off' },
          { label: 'Gross speed', value: `${fmt(gross, 1)} wpm`, hint: '5 key strokes are one word' },
          { label: 'Mistakes', value: `${fmt(err, 1)}%`, hint: `${c.full} full, ${c.half} half` },
          { label: 'By real words', value: `${fmt(right, 1)} wpm`, hint: `${c.right} right of ${c.typed} typed words` },
          { label: 'Key strokes', value: keys, hint: `${fmt((keys / min) * 60, 0)} in an hour` },
          { label: 'Time', value: clock(sec), hint: v.back && t!.backs ? `${t!.backs} times backspace` : undefined },
        ]),
        h('div', { class: 'tk-hint' }, `Net speed = (${keys} ÷ 5 − ${c.full} full mistakes − ${c.half} half mistakes ÷ 2) ÷ ${fmt(min, 2)} minutes`),
        c.cut ? h('div', { class: 'tk-hint' }, 'The last word was cut off by the clock and is not counted.') : null),
      panel('Your mistakes', c.sum ? [kinds(c), review(c, v.lang)] : notice('No mistakes.', 'success')));
    paintLog();
    out.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  ta.addEventListener('input', () => {
    if (over) return;
    // Phone keyboards do not ask before they delete, so a finished word is put back here.
    if (!s().back && ta.value.length < before.length && !ta.value.startsWith(before.slice(0, before.lastIndexOf(' ') + 1))) {
      ta.value = before;
      ta.setSelectionRange(before.length, before.length);
      return;
    }
    change();
  });
  ta.addEventListener('beforeinput', (e) => {
    if (!s().back && /^delete/.test(e.inputType) && e.cancelable) e.preventDefault();
  });
  for (const ev of ['paste', 'drop'] as const) ta.addEventListener(ev, (e) => {
    e.preventDefault();
    toast('Pasting is switched off in the test.');
  });
  for (const ev of ['copy', 'contextmenu'] as const) text.addEventListener(ev, (e) => e.preventDefault());

  // ---- settings
  function paintSetup() {
    const v = s();
    const busyNow = () => started && !over && !confirm('Stop this test and change the settings?');
    const set = (fn: () => void, again = true) => {
      if (busyNow()) return paintSetup();
      fn();
      save();
      if (again) paintSetup();
      reset();
    };
    const own = () => {
      v.exam = 'own';
    };
    const ownTa = textarea({ rows: 5, value: v.own, placeholder: 'Paste or type your own passage here', attrs: { 'aria-label': 'Your own passage' } });
    ownTa.addEventListener('change', () => set(() => (v.own = ownTa.value.slice(0, 60000)), false));
    setChildren(setup,
      h('div', { class: 'tk-grid-2' },
        field('Exam', select(Object.entries(EXAMS).map(([value, e]) => ({ value, label: e.label })), { value: v.exam, onChange: (x) => set(() => {
          v.exam = x;
          const e = EXAMS[x];
          if (x !== 'own') {
            v.minutes = e.min;
            v.goal = e[v.lang];
            if (e.layout && !touch()) v.layout = e.layout;
          }
        }) })),
        field('Language', segmented([{ value: 'hi', label: 'हिन्दी' }, { value: 'en', label: 'English' }], { value: v.lang, onChange: (x) => set(() => {
          v.lang = x as Lang;
          v.goal = EXAMS[v.exam][v.lang];
          if (v.pass !== 'own') v.pass = passages()[0].id;
        }) })),
        v.lang === 'hi' ? field('Keyboard', select([{ value: 'gail', label: 'Remington Gail (Mangal font)' }, { value: 'inscript', label: 'InScript (Mangal font)' }, { value: 'kruti', label: 'Kruti Dev keys (Remington typewriter)' }, { value: 'system', label: 'Keyboard of my phone or computer' }], { value: v.layout, onChange: (x) => set(() => (v.layout = x as LayoutId)) }),
          v.layout === 'system' ? 'Switch your device to Hindi first. Every Hindi sign counts as one key stroke.' : 'Nothing to install: your English keyboard types Hindi inside the box.') : null,
        field('Passage', select([...passages().map((p, i) => ({ value: p.id, label: `${i + 1}. ${p.title}` })), { value: 'own', label: 'My own passage' }], { value: v.pass, onChange: (x) => set(() => (v.pass = x)) }), v.pass === 'own' ? undefined : 'For a longer test the next passages follow.'),
        field('Minutes', select(Array.from({ length: 15 }, (_, i) => String(i + 1)), { value: String(v.minutes), onChange: (x) => set(() => {
          v.minutes = Number(x);
          own();
        }) })),
        field('Speed to reach (words a minute)', numberInput({ value: v.goal, min: 1, max: 200, step: 1, onChange: (x) => {
          const n = Number(x);
          if (n >= 1 && n <= 200) set(() => {
            v.goal = n;
            own();
          });
        } }))),
      v.pass === 'own' ? field('Your own passage', ownTa, 'At least 10 words. It is kept only in this browser.') : null,
      h('div', { class: 'tk-row', style: 'gap:6px 18px' },
        checkbox('Backspace allowed', { checked: v.back, onChange: (x) => set(() => (v.back = x)) }),
        checkbox('Show the current word', { checked: v.light, onChange: (x) => set(() => (v.light = x)) }),
        v.layout === 'system' && v.lang === 'hi' ? null : checkbox('Show the keyboard', { checked: v.keys, onChange: (x) => set(() => (v.keys = x)) })),
      v.exam === 'own' ? null : notice('Minutes and speed are values that these exams have often used. They differ by post and year, so set what the notice of your exam says.'));
  }

  // ---- history
  function paintLog() {
    const v = s();
    const mine = v.log.filter((e) => e.lang === v.lang);
    const NAME: Record<LayoutId, string> = { gail: 'Remington Gail', inscript: 'InScript', kruti: 'Kruti Dev', system: 'Own keyboard' };
    const day = (at: number) => new Date(at).toLocaleString(document.documentElement.lang.startsWith('hi') ? 'hi-IN' : 'en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    setChildren(logBox, panel('Your tests',
      mine.length ? [
        h('div', { class: 'tk-hint' }, 'Net speed of the last tests. The dashed line is your goal.'),
        graph(mine.map((e) => ({ at: e.at, v: e.net, e: e.err })), v.goal, 'Net speed of the last tests'),
        table(['Day', 'Keyboard', 'Minutes', 'Net speed', 'Gross speed', 'Mistakes'], [...mine].reverse().slice(0, 30).map((e) => [h('span', { 'data-no-translate': '' }, day(e.at)), NAME[e.layout], fmt(e.min, 1), fmt(e.net, 1), fmt(e.gross, 1), `${fmt(e.err, 1)}%`])),
      ] : h('div', { class: 'tk-hint' }, 'Finished tests with at least 10 words appear here.'),
      h('div', { class: 'tk-row' }, db.buttons({ file: 'typing-test-backup.json', confirmText: 'Replace your tests and settings with the backup?', onOpen: () => {
        paintSetup();
        paintLog();
        reset();
      } }), v.log.length ? button('Delete all tests', { icon: 'trash', size: 'sm', variant: 'ghost', onClick: () => {
        if (!confirm('Delete all saved tests?')) return;
        v.log = [];
        db.save();
        paintLog();
      } }) : null)));
  }

  const rules = h('details', { class: 'tk-panel' }, h('summary', { style: 'cursor:pointer;font-weight:600;min-height:44px;align-content:center' }, 'How the mistakes are counted'),
    h('div', { class: 'tk-col', style: 'gap:10px' },
      table(['Full mistake', 'Half mistake'], [['A word left out', 'A space missing or too many'], ['A word added or typed twice', 'Comma, full stop or danda wrong'], ['Another word instead of the right one', 'Capital letter wrong (English)'], ['A spelling mistake, also one matra', 'Two words in changed order']]),
      h('div', null, 'These are the common rules. Some exams count every wrong word as one mistake, allow a few percent without a cut, or take off more. The notice of your exam decides.')));

  root.append(h('div', { class: 'xt' }, stack(setup,
    h('div', { class: 'tk-panel' }, h('div', { class: 'xt-top' }, time, h('div', { class: 'tk-row' }, againBtn, stopBtn), live), cannot, text, ta), kbBox, out, logBox, rules)));
  paintSetup();
  paintLog();
  reset();
  addEventListener('pagehide', () => db.save(), { signal: ctx.signal });
  return () => {
    clearInterval(timer);
    t?.destroy();
    kb?.destroy();
    db.save();
  };
};
export default mount;
