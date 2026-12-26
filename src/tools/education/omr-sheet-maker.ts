/** OMR answer sheets: print them, then check photos or scans of the filled ones. */
import type { ToolMount } from '../types';
import { defaultsOf, renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import { h, stack, panel, button, input, textarea, numberInput, field, select, segmented, tabs, setChildren, notice, toast, dropzone, loadImage, imageToCanvas, canvasToBlob, createCanvas, progressBar, pickFiles, readBytes, statGrid, downloadBlob, debounce, sleep, fmt } from '../../lib/ui';
import { safeName } from '../documents/_docs-studio';
import { deva } from '../documents/_docs-draw';
import { group, jump, paperStyle, pictureField, rebuild, result, type Paper } from '../documents/_papers-shell';
import { LABELS, SETS, answerTop, bestCols, fits, maxQuestions, place, sheetDoc, SIZE, type Cfg, type Look } from './_exampack-omr-layout';
import { readSheet, SheetError, straighten, toGray, type Read, type Row } from './_exampack-omr-read';
import { cleanTest, keyText, nameList, parseKey, rollKey, total, verdict, type Entry, type KeyItem, type Test } from './_exampack-omr-score';
import { list, store } from './_exampack-store';

interface Saved {
  tests: Test[];
  now: string;
}
const HI = () => document.documentElement.lang.startsWith('hi');
const css = `
.ox [hidden]{display:none!important}
.ox-view{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:12px;align-items:start}
.ox-pic{background:var(--surface-2);border-radius:var(--radius);padding:8px;overflow:auto;max-height:80vh}
.ox-pic canvas{display:block;width:100%;height:auto;cursor:pointer;touch-action:manipulation}
.ox-pic.big canvas{width:220%;max-width:none}
.ox-key{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:4px;font-size:.92rem;max-height:220px;overflow:auto}
.ox-key span{padding:3px 8px;border-radius:8px;background:var(--surface-2);font-variant-numeric:tabular-nums}
.ox-key span.no{color:var(--text-3)}
.ox-q{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:var(--radius-sm);background:var(--surface-2)}
.ox-q b{min-width:2.4em}
.ox-q button{min-width:44px;height:44px;border:1.5px solid var(--border);border-radius:99px;background:var(--surface);color:var(--text);font:600 1rem/1 var(--font);cursor:pointer;padding:0 10px}
.ox-q button[aria-pressed=true]{background:var(--pick);color:var(--pick-ink);border-color:transparent}
.ox-list{display:flex;flex-direction:column;gap:6px;max-height:420px;overflow:auto}
.ox-legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:.9rem;color:var(--text-2)}
.ox-legend i{display:inline-block;width:13px;height:13px;border-radius:50%;border:3px solid;margin-right:5px;vertical-align:-2px}
.ox-num{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}
.ox tr.now td{background:var(--tint-soft)}
@media (max-width:860px){.ox-view{grid-template-columns:minmax(0,1fr)}.ox .tk-btn.sm{min-height:44px}}
`;
const FORM = (hi: boolean): OptionSpec[] => [
  { key: 'n', label: 'Questions (10 to 200)', type: 'number', min: 10, max: 200, step: 1, default: 50 },
  { key: 'o', label: 'Choices per question', type: 'segmented', options: ['4', '5'], default: '4' },
  { key: 'lab', label: 'Written in the bubbles', type: 'segmented', options: [{ value: '0', label: 'A B C D' }, { value: '1', label: '1 2 3 4' }, { value: '2', label: 'क ख ग घ' }], default: '0' },
  { key: 'per', label: 'Sheets on one A4 page', type: 'segmented', options: ['1', '2', '4'], default: '1' },
  { key: 'cols', label: 'Columns of questions', type: 'select', options: [{ value: '0', label: 'Automatic' }, '1', '2', '3', '4', '5', '6'], default: '0' },
  { key: 'roll', label: 'Digits of the roll number', type: 'select', options: [{ value: '0', label: 'No roll number' }, ...Array.from({ length: 11 }, (_, i) => String(i + 2))], default: '6' },
  { key: 'sets', label: 'Booklet sets', type: 'select', options: [{ value: '0', label: 'No sets' }, { value: '2', label: 'A and B' }, { value: '3', label: 'A, B, C' }, { value: '4', label: 'A, B, C, D' }], default: '4' },
  { key: 'ink', label: 'Colour of the rings', type: 'select', options: [{ value: '#111111', label: 'Black' }, { value: '#c2417c', label: 'Pink' }, { value: '#c0392b', label: 'Red' }, { value: '#2458b0', label: 'Blue' }, { value: '#1d7a4f', label: 'Green' }], default: '#111111' },
];
const HEAD = (hi: boolean): OptionSpec[] => [
  { key: 'school', label: 'School or coaching', type: 'text', width: 'full', default: hi ? 'आदर्श विद्या मंदिर, लखनऊ' : 'Sunrise Public School, Lucknow' },
  { key: 'exam', label: 'Name of the test', type: 'text', width: 'full', default: hi ? 'कक्षा 10 विज्ञान, इकाई परीक्षा' : 'Class 10 Science, Unit Test 1' },
  { key: 'fields', label: 'Boxes to fill in, one per line', type: 'textarea', rows: 5, width: 'full', default: hi ? 'नाम\nकक्षा\nविषय\nदिनांक\nछात्र के हस्ताक्षर\nनिरीक्षक के हस्ताक्षर' : 'Name\nClass\nSubject\nDate\nSignature of student\nSignature of invigilator' },
  { key: 'note', label: 'Instructions on the sheet', type: 'textarea', rows: 3, width: 'full', default: '' },
];

const mount: ToolMount = async (root, ctx) => {
  paperStyle();
  document.head.append(h('style', null, css));
  const hi = HI();
  const sample = (): Test => cleanTest({ marks: { right: 4, wrong: 1, blank: 0, double: 'wrong' } });
  const db = store<Saved>('omr', (raw) => {
    const seen = new Set<string>();
    const tests = list(raw?.tests).slice(0, 60).map(cleanTest).filter((t) => !seen.has(t.code) && seen.add(t.code));
    if (!tests.length) tests.push(sample());
    return { tests, now: tests.some((t) => t.code === raw?.now) ? raw.now : tests[0].code };
  });
  const test = () => db.value.tests.find((t) => t.code === db.value.now) ?? db.value.tests[0];
  const storeWarn = h('div');
  const saveNow = () => {
    const ok = db.save();
    setChildren(storeWarn, !ok && notice('This browser did not save the change. Private windows and full storage do that. Save a backup file now.', 'error'));
  };
  const save = debounce(saveNow, 300);
  addEventListener('pagehide', () => db.save(), { signal: ctx.signal });

  const specs = FORM(hi);
  const heads = HEAD(hi);
  const form = (): OptionValues => {
    const t = test();
    const d = { ...defaultsOf(specs), ...defaultsOf(heads), logo: '' };
    for (const k of Object.keys(d) as (keyof typeof d)[]) {
      const v = t.form[k as string];
      const spec = specs.find((x) => x.key === k);
      const allowed = spec && 'options' in spec ? spec.options.map((x) => (typeof x === 'string' ? x : x.value)) : null;
      if (v === undefined || v === null || typeof v !== typeof d[k] || (allowed && !allowed.includes(v))) t.form[k as string] = d[k];
    }
    return t.form;
  };
  let logo: HTMLImageElement | undefined;
  let logoSrc = '';

  const autoNote = (m: Test['marks'], native: boolean) => {
    const x = (v: number) => fmt(v, 2);
    return native
      ? `नीले या काले बॉल पेन से सिर्फ़ एक गोला पूरा भरें। सही उत्तर: +${x(m.right)}।${m.wrong ? ` गलत उत्तर: ${x(m.wrong)} अंक कटेगा।` : ' गलत उत्तर पर अंक नहीं कटेगा।'}`
      : `Fill one bubble completely with a blue or black ball pen. Right answer: +${x(m.right)}.${m.wrong ? ` Wrong answer: ${x(m.wrong)} is cut.` : ' No marks are cut for a wrong answer.'}`;
  };
  const native = () => deva.test(form().exam + form().school + form().fields);
  const look = (): Look => {
    const f = form();
    const t = native();
    return {
      school: f.school, exam: f.exam, fields: String(f.fields).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 14),
      note: f.note.trim() || autoNote(test().marks, t), logo, ink: /^#[0-9a-f]{6}$/i.test(f.ink) ? f.ink : '#111111',
      words: t ? { roll: 'अनुक्रमांक', set: 'सेट', fill: '' } : { roll: 'Roll number', set: 'Set', fill: '' },
    };
  };
  const config = (): Cfg => {
    const f = form();
    const n = Math.round(Number(f.n));
    if (!(n >= 10 && n <= 200)) throw new Error('Enter 10 to 200 questions.');
    const base = { per: Number(f.per) as 1 | 2 | 4, n, o: Number(f.o), roll: Number(f.roll), sets: Number(f.sets), lab: Number(f.lab) as 0 | 1 | 2, code: test().code };
    const L = look();
    const hy = answerTop(base, L);
    const cols = Number(f.cols) || bestCols({ ...base, hy }) || 0;
    if (base.roll && place0(base) < 34) throw new Error('The roll number takes too much room on this sheet. Use fewer digits or fewer sheets on a page.');
    if (!cols || !fits({ ...base, hy, cols })) {
      const m = maxQuestions({ ...base, hy });
      throw new Error(cols && m >= n ? 'This number of columns does not fit. Choose "Automatic".' : `Up to ${m} questions fit on this sheet. Use fewer sheets on a page, a shorter roll number or fewer boxes.`);
    }
    return { ...base, hy, cols };
  };
  /** Width left for the boxes beside the roll number. */
  const place0 = (b: { per: number; roll: number; sets: number }) => SIZE[b.per][0] - { 1: 20, 2: 16, 4: 14 }[b.per as 1 | 2 | 4] - b.roll * { 1: 5.4, 2: 5, 4: 4.7 }[b.per as 1 | 2 | 4] - (b.sets ? 10 : 0);

  // =========================================================================
  // First tab: the sheet
  // =========================================================================
  const make = (): Paper => {
    const c = config();
    const L = look();
    const warn: string[] = [];
    if (L.ink !== '#111111') warn.push('Coloured rings look lighter in a photo. Print one sheet and test it before you print for the class.');
    return { doc: sheetDoc(c, L, safeName(`omr-sheet-${c.n}-questions-${c.code}`)), text: L.school + L.exam + L.fields.join('') + L.note, warn };
  };
  const out = result(ctx.signal, make);
  const formBox = h('div', { class: 'pp-form' });
  const changed = () => {
    save();
    out.soon();
  };
  const testBar = h('div', { class: 'tk-panel' });
  const paintTests = () => {
    const t = test();
    setChildren(testBar,
      h('div', { class: 'tk-row', style: 'align-items:flex-end' },
        h('div', { style: 'flex:1 1 220px;min-width:0' }, field('Test', select(db.value.tests.map((x) => ({ value: x.code, label: `${x.form.exam || x.title || '?'} (${x.code})` })), { value: t.code, onChange: (v) => {
          db.value.now = v;
          open();
        }, attrs: { 'data-no-translate': '' } }))),
        button('New test', { icon: 'plus', onClick: () => {
          if (db.value.tests.length >= 60) return toast('This list is full.');
          const old = test();
          const n = cleanTest({ marks: { ...old.marks }, form: { ...old.form }, names: old.names });
          db.value.tests.unshift(n);
          db.value.now = n.code;
          open();
          toast('New test with the same settings. It has its own code, key and class list.', 'info', 4000);
        } }),
        button('Delete test', { icon: 'trash', variant: 'ghost', onClick: () => {
          if (!confirm('Delete this test with its answer key and class list?')) return;
          db.value.tests = db.value.tests.filter((x) => x.code !== t.code);
          if (!db.value.tests.length) db.value.tests.push(sample());
          db.value.now = db.value.tests[0].code;
          open();
        } })));
  };
  async function loadLogo() {
    const src = form().logo;
    if (src === logoSrc) return;
    logoSrc = src;
    logo = src ? await loadImage(src).catch(() => undefined) : undefined;
  }
  function fill() {
    const f = form();
    const keep = (vals: OptionValues, key: string) => {
      f[key] = vals[key];
      if (key === 'exam') paintTests();
      changed();
    };
    const m = test().marks;
    const mark = (key: 'right' | 'wrong', label: string) => field(label, numberInput({ value: m[key], min: 0, max: 100, step: 'any', onInput: (v) => {
      const x = Number(v);
      if (v === '' || !(x >= 0 && x <= 100)) return;
      m[key] = x;
      changed();
    } }));
    setChildren(formBox,
      panel('Questions', renderOptions(specs, keep, { initial: f }).el, jump()),
      group('Words on the sheet', false, renderOptions(heads.slice(0, 3), keep, { initial: f }).el, field('Logo (optional)', pictureField(f.logo, (url, img) => {
        f.logo = logoSrc = url;
        logo = img;
        changed();
      }))),
      group('Marks and instructions', false, h('div', { class: 'ox-num' }, mark('right', 'Marks for a right answer'), mark('wrong', 'Marks cut for a wrong answer')),
        renderOptions(heads.slice(3), keep, { initial: f }).el, h('div', { class: 'tk-hint' }, 'Leave the instructions empty to print the usual sentence with these marks.')),
      h('div', { class: 'tk-row' }, db.buttons({ file: 'omr-tests-backup.json', confirmText: 'Replace all tests in this browser with the backup?', onOpen: open })),
      notice('Print at "Actual size" or 100%. The four black corner squares and the small code must be printed completely, because the second tab needs them to read the sheet.'));
  }

  // =========================================================================
  // Second tab: checking
  // =========================================================================
  const pics = new Map<string, Blob>();
  const keyBox = h('div', { class: 'tk-panel' });
  const listBox = h('div', { class: 'tk-panel' });
  const viewBox = h('div');
  const problems = h('div', { class: 'tk-col', style: 'gap:8px' });
  let keySet = 0;
  let openId = '';
  const lab = () => LABELS[Number(form().lab)] ?? LABELS[0];
  const count = () => Math.min(200, Math.max(10, Math.round(Number(form().n)) || 10));
  const key = (set: number): KeyItem[] => parseKey(test().keys[Number(form().sets) ? Math.max(0, set) : 0], count(), Number(form().o)).items;
  const nameOf = (e: Entry, names = nameList(test().names)) => e.name || names.get(rollKey(e.roll)) || '';
  const needsSet = (e: Entry) => Number(form().sets) > 0 && e.set < 0;
  const open1 = (e: Entry) => e.check.length + (e.head || needsSet(e) ? 1 : 0);

  // A long class list is not worked out again for every letter of the key.
  const later = debounce(() => {
    paintList();
    void paintView();
  }, 350);
  function paintKey() {
    const t = test();
    const sets = Number(form().sets);
    if (keySet >= Math.max(1, sets)) keySet = 0;
    const info = h('div');
    const grid = h('div', { class: 'ox-key', 'data-no-translate': '' });
    const show = () => {
      const p = parseKey(t.keys[keySet], count(), Number(form().o));
      setChildren(info,
        notice(p.got === count() ? `Key complete: ${p.got} answers.` : `${p.got} of ${count()} answers in the key. Questions without a key are not counted.`, p.got === count() ? 'success' : p.got ? 'warn' : 'info'),
        p.bad.length ? h('div', { style: 'margin-top:8px' }, notice(`Not understood: ${p.bad.slice(0, 8).join(', ')}`, 'warn')) : null);
      setChildren(grid, p.items.map((x, i) => h('span', { class: x === '*' || x.length ? '' : 'no' }, `${i + 1} ${x === '*' ? '*' : x.map((j) => lab()[j]).join('/') || '?'}`)));
    };
    const ta = textarea({ rows: 5, mono: true, value: t.keys[keySet], placeholder: '1 A\n2 C\n3 B', onInput: (v) => {
      t.keys[keySet] = v;
      show();
      save();
      later();
    }, attrs: { 'aria-label': 'Answer key' } });
    show();
    const m = t.marks;
    const markField = (k: 'right' | 'wrong' | 'blank', label: string) => field(label, numberInput({ value: m[k], min: k === 'blank' ? -100 : 0, max: 100, step: 'any', onInput: (v) => {
      const x = Number(v);
      if (v === '' || !Number.isFinite(x) || Math.abs(x) > 100) return;
      m[k] = x;
      save();
      paintList();
      paintView();
    } }));
    setChildren(keyBox,
      h('div', { class: 'tk-panel-title' }, h('span', null, '1. Answer key')),
      sets ? field('Key of set', segmented(SETS.slice(0, sets), { value: SETS[keySet], onChange: (v) => {
        keySet = SETS.indexOf(v);
        paintKey();
      } })) : null,
      field('Answers', ta, 'One per line such as "1 A", or only the letters in order: ACBD. Two right answers: "5 A/C". Marks for everybody: "7 *".'),
      h('div', { class: 'tk-row' }, button('Use a filled sheet as the key', { icon: 'scan-text', size: 'sm', onClick: keyFromSheet })),
      info, grid,
      h('div', { class: 'ox-num' }, markField('right', 'Marks for a right answer'), markField('wrong', 'Marks cut for a wrong answer'), markField('blank', 'Marks for a blank answer'),
        field('Two bubbles filled', select([{ value: 'wrong', label: 'Counts as wrong' }, { value: 'blank', label: 'Counts as blank' }], { value: m.double, onChange: (v) => {
          m.double = v as 'wrong' | 'blank';
          save();
          paintList();
          paintView();
        } }))));
  }

  // ---- reading files
  const bar = progressBar();
  const barText = h('div', { class: 'tk-hint' });
  let run = 0;
  const working = h('div', { class: 'tk-row', hidden: true }, h('div', { style: 'flex:1;min-width:140px' }, bar, barText), button('Stop', { size: 'sm', onClick: () => void run++ }));
  type Job = { name: string; get: () => Promise<HTMLCanvasElement> };
  async function jobsOf(f: File): Promise<Job[]> {
    if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
      const { openPdfjs, renderPage } = await import('../pdf/_pdfjs');
      const doc = await openPdfjs(await readBytes(f));
      return Array.from({ length: doc.numPages }, (_, i) => ({ name: `${f.name}, ${i + 1}`, get: async () => renderPage(await doc.getPage(i + 1), { fit: { w: 2400, h: 2400 } }) }));
    }
    return [{ name: f.name, get: async () => {
      const img = await loadImage(f);
      const k = Math.min(1, 2800 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = imageToCanvas(img, Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k));
      URL.revokeObjectURL(img.src);
      return c;
    } }];
  }
  async function scan(c: HTMLCanvasElement): Promise<{ read: Read; pic: Blob }> {
    const g = c.getContext('2d', { willReadFrequently: true })!;
    const data = g.getImageData(0, 0, c.width, c.height);
    c.width = c.height = 0;
    const mod: any = await import('jsqr');
    const jsqr = mod.default?.default ?? mod.default ?? mod;
    let back: Cfg | null = null;
    try {
      back = config();
    } catch {
      /* the first tab has a problem of its own */
    }
    const read = readSheet(toGray(data.data, data.width, data.height), (d, w, hh) => jsqr(d, w, hh, { inversionAttempts: 'dontInvert' })?.data ?? null, back);
    await sleep(0);
    const k = { 1: 6, 2: 8, 4: 10 }[read.cfg.per];
    const flat = straighten(data, read.H, read.cfg.per, k);
    const o = createCanvas(flat.width, flat.height);
    o.getContext('2d')!.putImageData(flat, 0, 0);
    const pic = await canvasToBlob(o, 'image/jpeg', 0.82);
    o.width = o.height = 0;
    return { read, pic };
  }
  const digits = (r: Row[]) => (r.every((x) => x.pick < 0 && x.sure) ? '' : r.map((x) => (x.pick < 0 ? '?' : String(x.pick))).join(''));
  const seenCfg = new Map<string, Cfg>();
  /** Files that wait. New ones join the queue, so photos can be added while others are read. */
  const queue: File[] = [];
  let reading = false;
  async function handle(files: File[]) {
    queue.push(...files);
    if (reading) return;
    reading = true;
    const my = ++run;
    // The sheets belong to the test that was open when they were added.
    const t = test();
    const live = () => my === run && !ctx.signal.aborted;
    setChildren(problems);
    // The same message for many sheets is shown once, with the names of the files.
    const told = new Map<string, HTMLElement>();
    const tell = (name: string, text: string, kind: 'warn' | 'error') => {
      const names = told.get(text);
      if (names) return void (names.textContent += `, ${name}`);
      const b = h('b', { 'data-no-translate': '' }, name);
      told.set(text, b);
      problems.append(notice(h('span', null, h('span', null, text), ' ', b), kind));
    };
    working.hidden = false;
    bar.set(null);
    barText.textContent = 'Opening the files';
    let done = 0;
    let last = '';
    while (queue.length && live()) {
      const f = queue.shift()!;
      let jobs: Job[] = [];
      try {
        jobs = await jobsOf(f);
      } catch (e: any) {
        tell(f.name, e?.name === 'Error' || e?.wrong !== undefined ? e.message : 'This file could not be opened.', 'error');
      }
      for (const [i, j] of jobs.entries()) {
        if (!live()) break;
        const all = done + jobs.length - i + queue.length;
        bar.set(done / all);
        barText.textContent = `Reading sheet ${done + 1} of ${all}`;
        await sleep(10);
        try {
          const { read, pic } = await scan(await j.get());
          if (!live()) break;
          last = take(t, j.name, read, pic, (s) => tell(j.name, s, 'warn'));
        } catch (e: any) {
          tell(j.name, e instanceof SheetError ? e.message : 'This picture could not be read.', 'error');
        }
        done++;
      }
    }
    queue.length = 0;
    reading = false;
    working.hidden = true;
    if (last && t === test()) {
      openId = last;
      paintList();
      void paintView();
    }
  }
  /** Put one read sheet on the class list. */
  function take(t: Test, file: string, read: Read, pic: Blob, say: (text: string) => void): string {
    const id = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
    const e: Entry = {
      id, file, roll: digits(read.roll), name: '', set: read.set && read.set.pick >= 0 ? read.set.pick : -1, code: read.cfg.code, o: read.cfg.o,
      picks: read.rows.map((r) => r.pick), check: read.rows.flatMap((r, i) => (r.sure ? [] : [i])),
      head: read.roll.some((r) => !r.sure || r.pick < 0) || (!!read.set && !read.set.sure),
    };
    read.warn.forEach(say);
    if (read.cfg.code !== t.code) say(`This sheet has the code ${read.cfg.code}, but the test chosen above has ${t.code}. Check that the answer key belongs to it.`);
    const n = Math.round(Number(t.form.n));
    if (read.cfg.n !== n) say(`This sheet has ${read.cfg.n} questions, the key has ${n}.`);
    // Letters that were ringed or only touched look empty, so an almost empty sheet is worth a look.
    if (e.picks.filter((x) => x === -1).length > e.picks.length / 2) say('More than half of the answers were read as blank. Compare the picture before you accept the score.');
    if (e.roll && !e.roll.includes('?') && t.entries.some((x) => rollKey(x.roll) === rollKey(e.roll))) say(`Roll number ${e.roll} is already in the list. Both are kept.`);
    t.entries.push(e);
    pics.set(id, pic);
    seenCfg.set(id, read.cfg);
    saveNow();
    if (t === test()) paintList();
    return id;
  }
  async function keyFromSheet() {
    const [f] = await pickFiles('image/*,.pdf,application/pdf');
    if (!f) return;
    setChildren(problems);
    try {
      const [job] = await jobsOf(f);
      const { read } = await scan(await job.get());
      const t = test();
      const text = keyText(Array.from({ length: Math.min(count(), read.rows.length) }, (_, i) => {
        const r = read.rows[i];
        return r.pick >= 0 && r.sure ? [r.pick] : r.pick === -2 ? r.f.flatMap((x, j) => (x >= 0.55 ? [j] : [])) : [];
      }), lab());
      const unsure = read.rows.filter((r) => !r.sure || r.pick === -1).length;
      t.keys[keySet] = text;
      save();
      paintKey();
      paintList();
      paintView();
      problems.append(notice(unsure ? `The key was read. ${unsure} questions were blank or not clear: type them in.` : 'The key was read. Look over it once before you use it.', unsure ? 'warn' : 'success'));
    } catch (e: any) {
      problems.append(notice(e?.message ?? 'This picture could not be read.', 'error'));
    }
    problems.scrollIntoView({ block: 'center' });
  }

  // ---- the class
  const signed = (x: number) => fmt(x, 2);
  function paintList() {
    const t = test();
    const names = nameList(t.names);
    const rows = t.entries.map((e) => ({ e, s: total(e.picks, key(e.set), t.marks), n: nameOf(e, names) }));
    const order = [...rows].sort((a, b) => b.s.score - a.s.score);
    const rank = new Map(rows.map((r) => [r.e.id, 1 + order.filter((x) => x.s.score > r.s.score).length]));
    const todo = t.entries.reduce((n, e) => n + (open1(e) ? 1 : 0), 0);
    const avg = rows.length ? rows.reduce((n, r) => n + r.s.score, 0) / rows.length : 0;
    const namesTa = textarea({ rows: 4, value: t.names, placeholder: hi ? '1, आशा वर्मा\n2, इमरान खान' : '1, Asha Verma\n2, Imran Khan', attrs: { 'aria-label': 'Names of the class' } });
    namesTa.addEventListener('change', () => {
      t.names = namesTa.value;
      save();
      paintList();
      paintView();
    });
    const noKey = Number(form().sets) ? SETS.filter((_, i) => t.entries.some((e) => e.set === i) && !parseKey(t.keys[i], count(), Number(form().o)).got) : [];
    setChildren(listBox,
      h('div', { class: 'tk-panel-title' }, h('span', null, '3. Class list'), rows.length ? h('div', { class: 'tk-row' },
        button('Excel file', { icon: 'download', size: 'sm', variant: 'primary', onClick: excel }),
        button('Empty the list', { icon: 'trash', size: 'sm', variant: 'ghost', onClick: () => {
          if (!confirm('Remove all results of this test?')) return;
          t.entries.forEach((e) => pics.delete(e.id));
          t.entries = [];
          openId = '';
          save();
          paintList();
          paintView();
        } })) : null),
      rows.length ? [
        todo ? notice(`Sheets with something to check: ${todo}. Their score can change.`, 'warn') : null,
        noKey.length ? notice(`There is no answer key yet for set ${noKey.join(', ')}, so these sheets have no score.`, 'warn') : null,
        statGrid([{ label: 'Sheets', value: rows.length }, { label: 'Average score', value: fmt(avg, 2) }, { label: 'Highest', value: signed(order[0].s.score) }, { label: 'Lowest', value: signed(order[order.length - 1].s.score) }]),
        h('div', { class: 'tk-table-wrap' }, h('table', { class: 'tk-table' },
          h('thead', null, h('tr', null, ['', 'Roll', 'Name', 'Set', 'Score', 'Percent', 'Rank', 'Right', 'Wrong', 'Blank', 'Double', 'To check'].map((x) => h('th', null, x)))),
          h('tbody', null, rows.map(({ e, s, n }) => h('tr', { class: e.id === openId ? 'now' : '' },
            h('td', null, button('Open', { size: 'sm', onClick: () => {
              openId = e.id;
              paintList();
              paintView();
              viewBox.scrollIntoView({ block: 'start' });
            } })),
            h('td', { 'data-no-translate': '' }, e.roll || '?'), h('td', { 'data-no-translate': '' }, n), h('td', null, e.set >= 0 && Number(form().sets) ? SETS[e.set] : ''),
            h('td', { class: 'num' }, h('b', null, `${signed(s.score)} / ${signed(s.max)}`)), h('td', { class: 'num' }, `${fmt(s.percent, 2)}%`), h('td', { class: 'num' }, String(rank.get(e.id))),
            [s.right, s.wrong, s.blank, s.double].map((x) => h('td', { class: 'num' }, String(x))),
            h('td', null, open1(e) ? h('span', { class: 'tk-badge warn' }, `${open1(e)}`) : h('span', { class: 'tk-badge ok' }, 'Done')),
          )))))
      ] : h('div', { class: 'tk-hint' }, 'The results of the sheets you add appear here, with score, percent and rank.'),
      h('details', { open: undefined }, h('summary', { style: 'cursor:pointer;font-weight:600;min-height:44px;align-content:center' }, 'Names of the class (optional)'),
        field('Roll number and name, one per line', namesTa, 'Copy two columns from Excel and paste them here. The name is then found by the roll number.')));
  }

  // ---- one sheet
  let shown = '';
  let base: ImageBitmap | HTMLImageElement | null = null;
  const canvas = h('canvas', { role: 'img', 'aria-label': 'The checked sheet. Tap a bubble to correct the reading.' });
  const picBox = h('div', { class: 'ox-pic' }, canvas);
  const cfgOf = (e: Entry) => seenCfg.get(e.id);
  function touch(e: Entry, i: number, pick: number) {
    e.picks[i] = pick;
    e.check = e.check.filter((x) => x !== i);
    save();
    paintList();
    paintView();
  }
  canvas.addEventListener('click', (ev) => {
    const e = test().entries.find((x) => x.id === openId);
    const c = e && cfgOf(e);
    if (!e || !c) return;
    const p = place(c);
    const b = canvas.getBoundingClientRect();
    const x = ((ev.clientX - b.left) / b.width) * p.w;
    const y = ((ev.clientY - b.top) / b.height) * p.h;
    let best = { d: 3.2, i: -1, j: -1 };
    p.q.forEach((row, i) => row.forEach((s, j) => {
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < best.d) best = { d, i, j };
    }));
    if (best.i >= 0) touch(e, best.i, e.picks[best.i] === best.j ? -1 : best.j);
  });
  async function paintView() {
    const t = test();
    const e = t.entries.find((x) => x.id === openId);
    if (!e) {
      shown = '';
      return setChildren(viewBox);
    }
    const blob = pics.get(e.id);
    const c = cfgOf(e);
    if (blob && shown !== e.id) {
      base = await loadImage(blob);
      shown = e.id;
    }
    const k = key(e.set);
    const s = total(e.picks, k, t.marks);
    const L = lab();
    if (blob && c && base) draw(e, c, k);
    const n = Math.min(e.picks.length, Math.max(count(), 1));
    const row = (i: number) => h('div', { class: 'ox-q' }, h('b', null, String(i + 1)),
      Array.from({ length: e.o }, (_, j) => h('button', { type: 'button', 'aria-pressed': String(e.picks[i] === j), onClick: () => touch(e, i, j) }, L[j])),
      h('button', { type: 'button', 'aria-pressed': String(e.picks[i] === -1 && !e.check.includes(i)), onClick: () => touch(e, i, -1) }, 'Blank'),
      h('button', { type: 'button', 'aria-pressed': String(e.picks[i] === -2), onClick: () => touch(e, i, -2) }, 'Two'));
    const wrong = Array.from({ length: n }, (_, i) => i).filter((i) => ['wrong', 'double'].includes(verdict(e.picks[i], k[i])) && !e.check.includes(i));
    const roll = input({ value: e.roll, onChange: (v) => {
      e.roll = v.trim();
      e.head = e.roll.includes('?');
      save();
      paintList();
      paintView();
    }, attrs: { inputmode: 'numeric' } });
    const name = input({ value: nameOf(e), onChange: (v) => {
      e.name = v.trim();
      save();
      paintList();
    } });
    const sets = Number(form().sets);
    const scroll = picBox.scrollTop;
    setChildren(viewBox, panel({ title: 'Checked sheet', actions: [button('Close', { size: 'sm', variant: 'ghost', icon: 'x', onClick: () => {
      openId = '';
      paintList();
      paintView();
    } })] },
      h('div', { class: 'ox-view' },
        blob && c ? h('div', { class: 'tk-col' },
          h('div', { class: 'ox-legend' }, h('span', null, h('i', { style: 'border-color:#0b8a4f' }), 'right'), h('span', null, h('i', { style: 'border-color:#d1242f' }), 'wrong or double'), h('span', null, h('i', { style: 'border-color:#2458b0;border-style:dashed' }), 'right answer'), h('span', null, h('i', { style: 'border-color:#d98200;border-radius:3px' }), 'please check')),
          picBox,
          h('div', { class: 'tk-row' }, button('Larger or smaller', { icon: 'zoom-in', size: 'sm', onClick: () => picBox.classList.toggle('big') }),
            button('Save picture', { icon: 'download', size: 'sm', onClick: async () => downloadBlob(await canvasToBlob(canvas, 'image/jpeg', 0.88), safeName(`omr-${e.roll || e.id}`) + '.jpg') })),
          h('div', { class: 'tk-hint' }, 'Tap a bubble in the picture to correct the reading.'))
          : notice('The picture is kept only until this page is closed. The answers below can still be corrected.'),
        h('div', { class: 'tk-col' },
          statGrid([{ label: 'Score', value: `${signed(s.score)} / ${signed(s.max)}`, big: true }, { label: 'Right', value: s.right }, { label: 'Wrong', value: s.wrong }, { label: 'Blank', value: s.blank }, { label: 'Double', value: s.double }]),
          e.head || needsSet(e) ? notice('Check the roll number and the set. They were not read with certainty.', 'warn') : null,
          field('Roll number', roll), field('Name', name),
          sets ? field('Set', segmented(SETS.slice(0, sets), { value: e.set >= 0 ? SETS[e.set] : '', onChange: (v) => {
            e.set = SETS.indexOf(v);
            e.head = e.roll.includes('?');
            save();
            paintList();
            paintView();
          } })) : null,
          e.head ? button('Roll number and set are right', { icon: 'check', size: 'sm', onClick: () => {
            e.head = false;
            save();
            paintList();
            paintView();
          } }) : null,
          e.check.length ? h('div', { class: 'tk-col' }, notice(`Answers that are not clear: ${e.check.length}. Choose what the pupil meant.`, 'warn'), h('div', { class: 'ox-list' }, e.check.map(row)),
            button('The readings shown are right', { icon: 'check', size: 'sm', onClick: () => {
              e.check = [];
              save();
              paintList();
              paintView();
            } })) : null,
          h('details', null, h('summary', { style: 'cursor:pointer;font-weight:600;min-height:44px;align-content:center' }, `Wrong and double answers (${wrong.length})`), h('div', { class: 'ox-list' }, wrong.map(row))),
          h('details', null, h('summary', { style: 'cursor:pointer;font-weight:600;min-height:44px;align-content:center' }, 'All answers'), h('div', { class: 'ox-list' }, Array.from({ length: n }, (_, i) => row(i)))),
          button('Remove this sheet', { icon: 'trash', size: 'sm', variant: 'ghost', onClick: () => {
            t.entries = t.entries.filter((x) => x.id !== e.id);
            pics.delete(e.id);
            openId = '';
            save();
            paintList();
            paintView();
          } })))));
    picBox.scrollTop = scroll;
  }
  function draw(e: Entry, c: Cfg, k: KeyItem[]) {
    const im = base as HTMLImageElement;
    canvas.width = im.naturalWidth;
    canvas.height = im.naturalHeight;
    const g = canvas.getContext('2d')!;
    g.drawImage(im, 0, 0);
    const p = place(c);
    const u = canvas.width / p.w;
    const ring = (x: number, y: number, r: number, col: string, dash = false) => {
      g.beginPath();
      g.arc(x * u, y * u, r * u, 0, 7);
      g.strokeStyle = col;
      g.lineWidth = 0.55 * u;
      g.setLineDash(dash ? [0.9 * u, 0.7 * u] : []);
      g.stroke();
      g.setLineDash([]);
    };
    p.q.forEach((row, i) => {
      const v = verdict(e.picks[i], k[i]);
      const y = row[0].y;
      if (e.check.includes(i)) {
        g.strokeStyle = '#d98200';
        g.lineWidth = 0.5 * u;
        g.strokeRect((row[0].x - p.r - 0.8) * u, (y - p.rowH / 2 + 0.2) * u, (row[row.length - 1].x - row[0].x + 2 * p.r + 1.6) * u, (p.rowH - 0.4) * u);
      }
      if (e.picks[i] >= 0) ring(row[e.picks[i]].x, y, p.r + 0.2, v === 'right' || v === 'free' ? '#0b8a4f' : v === 'wrong' ? '#d1242f' : '#555555');
      if ((v === 'wrong' || v === 'blank' || v === 'double') && k[i] !== '*') for (const j of k[i] as number[]) row[j] && ring(row[j].x, y, p.r + 0.2, '#2458b0', true);
      const col = p.cols.find((x) => i >= x.from && i < x.to)!;
      const sign = e.check.includes(i) ? '?' : { right: '✓', free: '✓', wrong: '✗', double: '✗', blank: '–', none: '' }[v];
      g.font = `700 ${3.1 * u}px sans-serif`;
      g.textAlign = 'left';
      g.fillStyle = sign === '?' ? '#b36b00' : sign === '✓' ? '#0b8a4f' : sign === '–' ? '#555555' : '#d1242f';
      g.fillText(sign, (col.x + col.num - 7.9) * u, (y + 1.1) * u);
    });
    p.roll.forEach((col, d) => {
      const v = Number(e.roll[d]);
      if (e.roll.length === p.roll.length && Number.isInteger(v)) ring(col[v].x, col[v].y, p.r2 + 0.2, '#555555');
    });
    if (p.set[e.set]) ring(p.set[e.set].x, p.set[e.set].y, p.r2 + 0.2, '#555555');
  }

  async function excel() {
    const t = test();
    const X = await import('xlsx');
    const names = nameList(t.names);
    const L = lab();
    const n = count();
    const rows = t.entries.map((e) => ({ e, s: total(e.picks, key(e.set), t.marks) }));
    const say = (p: number) => (p === -1 ? '' : p === -2 ? '*' : L[p] ?? '');
    const roll = (r: string) => (/^\d{1,15}$/.test(r) && !/^0/.test(r) ? Number(r) : r);
    const T = hi
      ? { h: ['रोल नंबर', 'नाम', 'सेट', 'अंक', 'पूर्णांक', 'प्रतिशत', 'रैंक', 'सही', 'गलत', 'खाली', 'दो गोले', 'जाँचना बाकी', 'फ़ाइल'], s: ['नतीजे', 'उत्तर', 'सवाल'], q: ['सेट', 'सवाल', 'सही उत्तर', 'सही', 'गलत', 'खाली', 'दो गोले', 'सही %'] }
      : { h: ['Roll number', 'Name', 'Set', 'Score', 'Maximum', 'Percent', 'Rank', 'Right', 'Wrong', 'Blank', 'Double', 'To check', 'File'], s: ['Results', 'Answers', 'Questions'], q: ['Set', 'Question', 'Key', 'Right', 'Wrong', 'Blank', 'Double', 'Right %'] };
    const sets = Number(form().sets);
    const wb = X.utils.book_new();
    const put = (data: any[][], name: string, widths: number[]) => {
      const ws = X.utils.aoa_to_sheet(data);
      ws['!cols'] = widths.map((w) => ({ wch: w }));
      X.utils.book_append_sheet(wb, ws, name);
    };
    put([T.h, ...rows.map(({ e, s }) => [roll(e.roll), nameOf(e, names), sets && e.set >= 0 ? SETS[e.set] : '', s.score, s.max, s.percent, 1 + rows.filter((x) => x.s.score > s.score).length, s.right, s.wrong, s.blank, s.double, open1(e), e.file])], T.s[0], [14, 24, 6, 8, 9, 9, 7, 7, 7, 7, 8, 12, 28]);
    put([[T.h[0], T.h[1], T.h[2], ...Array.from({ length: n }, (_, i) => i + 1)], ...rows.map(({ e }) => [roll(e.roll), nameOf(e, names), sets && e.set >= 0 ? SETS[e.set] : '', ...Array.from({ length: n }, (_, i) => say(e.picks[i] ?? -1))])], T.s[1], [14, 24, 6, ...Array(n).fill(4)]);
    const q: any[][] = [T.q];
    for (let k = 0; k < Math.max(1, sets); k++) {
      const mine = t.entries.filter((e) => !sets || e.set === k);
      if (!mine.length) continue;
      key(k).forEach((x, i) => {
        const v = mine.map((e) => verdict(e.picks[i] ?? -1, x));
        const c = (w: string) => v.filter((y) => y === w).length;
        q.push([sets ? SETS[k] : '', i + 1, x === '*' ? '*' : x.map((j) => L[j]).join('/'), c('right') + c('free'), c('wrong'), c('blank'), c('double'), Math.round(((c('right') + c('free')) / mine.length) * 1000) / 10]);
      });
    }
    put(q, T.s[2], [6, 10, 10, 8, 8, 8, 8, 9]);
    const bytes = X.write(wb, { type: 'array', bookType: 'xlsx' });
    downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), safeName(`omr-results-${form().exam || t.code}`) + '.xlsx');
  }

  // =========================================================================
  const drop = dropzone({ accept: 'image/*,.pdf,application/pdf', multiple: true, label: 'Add photos or scans of the filled sheets', hint: 'JPG, PNG, HEIC or a PDF from a scanner. One sheet in each picture. Files stay on your device.', onFiles: (f) => {
    tab.value = 'check';
    flip('check');
    void handle(f);
  }, ctx });
  const makeTab = h('div', { class: 'pp' }, formBox, out.el);
  const checkTab = h('div', { class: 'tk-col ox', hidden: true, style: 'gap:12px' }, keyBox,
    panel('2. Filled sheets', drop, working, problems, h('div', { class: 'tk-hint' }, 'Hold the phone straight above the sheet. All four black corner squares must be in the picture, without a hand or a hard shadow on them.')), viewBox, listBox);
  const flip = (id: string) => {
    makeTab.hidden = id !== 'make';
    makeTab.style.display = id === 'make' ? '' : 'none';
    checkTab.hidden = id !== 'check';
    checkTab.style.display = id === 'check' ? '' : 'none';
    if (id === 'check') {
      paintKey();
      paintList();
      void paintView();
    } else {
      rebuild(formBox, fill);
      out.soon();
    }
  };
  const tab = tabs([{ id: 'make', label: 'Make the sheet' }, { id: 'check', label: 'Check filled sheets' }], { value: 'make', onChange: flip });
  function open() {
    openId = '';
    form();
    save();
    paintTests();
    void loadLogo().then(() => out.soon());
    flip(tab.value);
  }
  root.append(h('div', { class: 'ox' }, stack(tab, testBar, storeWarn, makeTab, checkTab)));
  form();
  await loadLogo();
  paintTests();
  if (tab.value === 'make') fill();
  await out.draw();
  return () => {
    run++;
    db.save();
  };
};
export default mount;
