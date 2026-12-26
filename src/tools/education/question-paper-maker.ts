/** Question paper maker: sections and questions on the left, the finished paper on the right, sets A to D with keys. */
import type { ToolMount } from '../types';
import { h, stack, panel, button, input, textarea, numberInput, field, select, checkbox, segmented, setChildren, notice, toast, loadImage, debounce, downloadZip, copyText, busy, range, sleep } from '../../lib/ui';
import { makePdf, safeName } from '../documents/_docs-studio';
import { group, jump, letters, paperStyle, pictureField, rebuild, result, type Paper as Made } from '../documents/_papers-shell';
import { KINDS, OPT, answerOf, arrange, cleanPaper, newPaper, newQ, newSection, paperMarks, parseQuestions, sectionMarks, uid, type Kind, type Lang, type Paper, type Q, type Section } from './_exampack-qp-core';
import { allText, keyDoc, paperDoc, SETS } from './_exampack-qp-doc';
import { paperWord } from './_exampack-qp-docx';
import { plain } from './_exampack-qp-math';
import { PASTE_SAMPLE, PASTE_SAMPLE_HI, samplePaper } from './_exampack-qp-sample';
import { list, store } from './_exampack-store';

interface Saved {
  papers: Paper[];
  now: string;
}
const KIND: Record<Kind, string> = { mcq: 'Choose the right option', fill: 'Fill in the blank', tf: 'True or false', match: 'Match the columns', short: 'Short answer', long: 'Long answer' };
const css = `
.qp-row{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:6px 10px;border:0;border-radius:var(--radius-sm);background:var(--surface-2);color:var(--text);font:inherit;text-align:left;cursor:pointer}
.qp-row:hover{background:var(--tint-soft)}
.qp-row b{flex:none;min-width:1.7em}
.qp-row span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.qp-row i{flex:none;font-style:normal;color:var(--text-2);font-size:.9rem;font-variant-numeric:tabular-nums}
.qp-row[aria-expanded=true]{background:var(--tint);color:var(--ink);border-radius:var(--radius-sm) var(--radius-sm) 0 0}
.qp-edit{display:flex;flex-direction:column;gap:12px;padding:12px;border-radius:0 0 var(--radius-sm) var(--radius-sm);background:var(--surface-2)}
.qp-list{display:flex;flex-direction:column;gap:6px}
.qp-opt{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:6px;align-items:center}
.qp-opt.two{grid-template-columns:44px minmax(0,1fr) minmax(0,1fr) auto}
.qp-opt.pair{grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto}
.qp-pick{width:44px;height:44px;border:1.5px solid var(--border);border-radius:50%;background:var(--surface);color:var(--text);font:600 1rem/1 var(--font);cursor:pointer}
.qp-pick[aria-pressed=true]{background:var(--success);color:var(--surface);border-color:transparent}
.qp-sym{display:flex;flex-wrap:wrap;gap:4px}
.qp-sym button{min-width:38px;height:38px;padding:0 8px;border:0;border-radius:10px;background:var(--field);color:var(--text);font:600 1rem/1 var(--font);cursor:pointer}
.qp-sym button:hover{background:var(--tint)}
.qp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;align-items:start}
.qp-sum{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-weight:600}
@media (max-width:700px){.qp-sym button{min-width:44px;height:44px}}
@media (max-width:460px){.qp-opt.two{grid-template-columns:44px minmax(0,1fr) auto}.qp-opt.two>:nth-child(3){grid-column:2;grid-row:2}}
`;
const SYM: [string, string, string][] = [
  ['x²', '^', 'Superscript: x^2 or x^{10}'], ['x₂', '_', 'Subscript: H_2O'], ['a/b', '{}/{}', 'Fraction: {1}/{2}'], ['√', '√()', 'Square root: √(x+1)'],
  ...['×', '÷', '±', '≤', '≥', '≠', '≈', '°', 'π', 'θ', 'α', 'β', 'Δ', '∠', '△', '⊥', '∥', '→', '∞', '₹'].map((c) => [c, c, c] as [string, string, string]), ['____', '________', 'Blank'], ['B', '****', 'Bold: **word**'],
];

const mount: ToolMount = async (root, ctx) => {
  paperStyle();
  document.head.append(h('style', null, css));
  const hi = document.documentElement.lang.startsWith('hi');
  const db = store<Saved>('question-papers', (raw) => {
    const seen = new Set<string>();
    const papers = list(raw?.papers).slice(0, 100).map(cleanPaper).filter((p) => !seen.has(p.id) && seen.add(p.id));
    if (!papers.length) papers.push(samplePaper(hi));
    return { papers, now: papers.some((p) => p.id === raw?.now) ? raw.now : papers[0].id };
  });
  const paper = () => db.value.papers.find((p) => p.id === db.value.now) ?? db.value.papers[0];
  const warnBox = h('div');
  const saveNow = () => {
    const ok = db.save();
    setChildren(warnBox, !ok && notice('This browser did not save the change, often because pictures fill the storage. Save a backup file now, or use smaller pictures.', 'error'));
  };
  const save = debounce(saveNow, 400);
  addEventListener('pagehide', () => db.save(), { signal: ctx.signal });

  const imgs = new Map<string, HTMLImageElement>();
  const loadImgs = async () => {
    const p = paper();
    const want = [p.logo, ...p.secs.flatMap((s) => s.qs.map((q) => q.img))].filter((u) => u && !imgs.has(u));
    await Promise.all(want.map(async (u) => {
      const im = await loadImage(u).catch(() => null);
      if (im) imgs.set(u, im);
    }));
  };

  // ---- the result
  let view = '0';
  const fileOf = (p: Paper, v: string) => safeName([p.cls && `class ${p.cls}`, p.subject || 'question paper', v === 'key' ? 'answer key' : p.sets > 1 ? `set ${SETS[Number(v)]}` : ''].filter(Boolean).join(' '), 'question-paper');
  const docOf = (p: Paper, v: string) => (v === 'key' ? keyDoc(p, imgs, fileOf(p, v)) : paperDoc(p, Number(v), imgs, fileOf(p, v)));
  const make = (): Made => {
    const p = paper();
    const sum = paperMarks(p);
    const warn: string[] = [];
    if (p.max && sum !== p.max) warn.push(`The marks of the questions add up to ${sum}, but the paper says ${p.max}.`);
    const empty = arrange(p, 0).flatMap((a) => a.items).filter((it) => !it.q.t.trim() && !it.q.t2.trim()).map((it) => it.n);
    if (empty.length) warn.push(`Questions without text: ${empty.slice(0, 12).join(', ')}`);
    const few = arrange(p, 0).flatMap((a) => a.items).filter((it) => it.q.k === 'mcq' && it.q.opts.some((o) => !o.trim())).map((it) => it.n);
    if (few.length) warn.push(`Questions with an empty option: ${few.slice(0, 12).join(', ')}`);
    if (view === 'key') {
      const none = arrange(p, 0).flatMap((a) => a.items).filter((it) => !answerOf(p, it)).map((it) => it.n);
      if (none.length) warn.push(`No answer given yet for questions: ${none.slice(0, 20).join(', ')}`);
    }
    return { doc: docOf(p, view), text: allText(p), word: () => paperWord(p, view === 'key' ? -1 : Number(view)), warn };
  };
  const out = result(ctx.signal, make, { word: true });
  const viewBox = h('div', { class: 'tk-col', style: 'gap:8px' });
  out.el.prepend(viewBox, warnBox);
  const paintView = () => {
    const p = paper();
    const items = [...SETS.slice(0, p.sets).map((s, i) => ({ value: String(i), label: p.sets > 1 ? `Set ${s}` : 'Question paper' })), { value: 'key', label: 'Answer key' }];
    if (!items.some((i) => i.value === view)) view = '0';
    setChildren(viewBox, segmented(items, { value: view, onChange: (v) => {
      view = v;
      void out.draw();
    } }));
  };
  const soon = () => void loadImgs().then(() => out.soon());

  // ---- the form
  const form = h('div', { class: 'pp-form' });
  let openQ = '';
  let last: HTMLTextAreaElement | HTMLInputElement | null = null;
  form.addEventListener('focusin', (e) => {
    const t = e.target as HTMLElement;
    if (t.matches('textarea[data-rich],input[data-rich]')) last = t as HTMLTextAreaElement;
  });
  const sumBox = h('div');
  const paintSum = () => {
    const p = paper();
    const sum = paperMarks(p);
    const n = p.secs.reduce((a, s) => a + s.qs.length, 0);
    setChildren(sumBox, h('div', { class: 'qp-sum' }, h('span', null, `${n} questions`), h('span', null, `Total of all questions: ${sum} marks`)),
      p.max && p.max !== sum ? h('div', { style: 'margin-top:8px' }, notice(`The marks of the questions add up to ${sum}, but the paper says ${p.max}.`, 'warn'), h('div', { style: 'margin-top:8px' }, button('Use this total', { size: 'sm', onClick: () => {
        p.max = sum;
        build();
        changed();
      } }))) : null);
  };
  const changed = () => {
    save();
    paintSum();
    soon();
  };
  const rich = (value: string, on: (v: string) => void, o: { rows?: number; ph?: string; one?: boolean; label?: string } = {}) => {
    const el = o.one ? input({ value, placeholder: o.ph, onInput: (v) => (on(v), changed()) }) : textarea({ value, rows: o.rows ?? 2, placeholder: o.ph, onInput: (v) => (on(v), changed()) });
    el.dataset.rich = '';
    if (o.label) el.setAttribute('aria-label', o.label);
    return el;
  };
  const text = (label: string, value: string, on: (v: string) => void, o: { ph?: string; hint?: string } = {}) => field(label, input({ value, placeholder: o.ph, onInput: (v) => (on(v), changed()) }), o.hint);
  const number = (label: string, value: number, on: (v: number) => void, o: { max?: number; step?: string; hint?: string } = {}) => field(label, numberInput({ value: value || (label.startsWith('Marks') ? value : ''), min: 0, max: o.max ?? 1000, step: o.step ?? '1', onInput: (v) => {
    const n = v === '' ? 0 : Number(v);
    if (Number.isFinite(n) && n >= 0 && n <= (o.max ?? 1000)) (on(n), changed());
  } }), o.hint);

  function symbols() {
    return h('div', { class: 'qp-sym', 'data-no-translate': '' }, SYM.map(([label, put, title]) => h('button', { type: 'button', title, 'aria-label': title, onMousedown: (e: Event) => e.preventDefault(), onClick: () => {
      if (!last?.isConnected) return toast('Click into a question first.');
      const a = last.selectionStart ?? last.value.length;
      const b = last.selectionEnd ?? a;
      const chosen = last.value.slice(a, b);
      const t = put === '{}/{}' ? `{${chosen}}/{}` : put === '√()' ? `√(${chosen})` : put === '****' ? `**${chosen}**` : put;
      last.setRangeText(t, a, b, 'end');
      const pos = put === '{}/{}' ? (chosen ? a + t.length - 1 : a + 1) : (put === '√()' || put === '****') && !chosen ? a + 2 : a + t.length;
      last.setSelectionRange(pos, pos);
      last.focus();
      last.dispatchEvent(new Event('input', { bubbles: true }));
    } }, label)));
  }
  function editor(p: Paper, s: Section, q: Q): HTMLElement {
    const two = p.lang === 'both';
    const names = OPT[p.opt];
    const box = h('div', { class: 'qp-edit' });
    const redo = () => box.replaceWith(editor(p, s, q));
    const opts = () => h('div', { class: 'tk-col', style: 'gap:6px' }, h('div', { class: 'tk-label' }, 'Options'), h('div', { class: 'tk-hint' }, 'Press the letter of the right answer.'),
      q.opts.map((o, i) => h('div', { class: 'qp-opt' + (two ? ' two' : '') },
        h('button', { type: 'button', class: 'qp-pick', 'aria-pressed': String(q.ans === String(i)), 'aria-label': `Right answer: ${names[i]}`, 'data-no-translate': '', onClick: () => {
          q.ans = q.ans === String(i) ? '' : String(i);
          redo();
          changed();
        } }, names[i]),
        rich(o, (v) => (q.opts[i] = v), { one: true, label: `Option ${i + 1}` }), two && rich(q.opts2[i] ?? '', (v) => {
          while (q.opts2.length < q.opts.length) q.opts2.push('');
          q.opts2[i] = v;
        }, { one: true, ph: 'हिन्दी', label: `Option ${i + 1} in Hindi` }),
        button('', { icon: 'x', size: 'sm', variant: 'ghost', title: 'Remove', disabled: q.opts.length <= 2, onClick: () => {
          q.opts.splice(i, 1);
          q.opts2.splice(i, 1);
          q.ans = q.ans === String(i) ? '' : Number(q.ans) > i ? String(Number(q.ans) - 1) : q.ans;
          redo();
          changed();
        } }))),
      h('div', { class: 'tk-row' }, q.opts.length < 6 && button('Add option', { icon: 'plus', size: 'sm', onClick: () => (q.opts.push(''), redo(), changed()) }),
        h('div', { style: 'min-width:190px' }, select([{ value: '0', label: 'Side by side: automatic' }, { value: '1', label: 'One below the other' }, { value: '2', label: 'Two in a row' }, { value: '4', label: 'Four in a row' }], { value: String(q.cols), attrs: { 'aria-label': 'Options in a row' }, onChange: (v) => ((q.cols = Number(v) as Q['cols']), changed()) }))));
    const match = () => h('div', { class: 'tk-col', style: 'gap:6px' }, h('div', { class: 'tk-label' }, 'Right pairs'), h('div', { class: 'tk-hint' }, 'Write what belongs together in one row. The paper prints the second column in mixed order.'),
      q.left.map((l, i) => h('div', { class: 'qp-opt pair' }, rich(l, (v) => (q.left[i] = v), { one: true, label: `Column A, row ${i + 1}` }), rich(q.right[i] ?? '', (v) => (q.right[i] = v), { one: true, label: `Column B, row ${i + 1}` }),
        button('', { icon: 'x', size: 'sm', variant: 'ghost', title: 'Remove', disabled: q.left.length <= 2, onClick: () => (q.left.splice(i, 1), q.right.splice(i, 1), redo(), changed()) }))),
      h('div', null, q.left.length < 15 && button('Add pair', { icon: 'plus', size: 'sm', onClick: () => (q.left.push(''), q.right.push(''), redo(), changed()) })));
    const i = s.qs.indexOf(q);
    const move = (d: number) => {
      s.qs.splice(i + d, 0, s.qs.splice(i, 1)[0]);
      paintSections();
      changed();
    };
    setChildren(box,
      field('Question', rich(q.t, (v) => {
        q.t = v;
        const el = document.getElementById('qp-' + q.id);
        if (el) el.textContent = plain(v).replace(/\s+/g, ' ') || '...';
      }, { rows: 3, ph: q.k === 'fill' ? (p.lang === 'hi' ? 'सबसे बड़ा ग्रह ________ है।' : 'The largest planet is ________.') : undefined })),
      two && field('The same in Hindi', rich(q.t2, (v) => (q.t2 = v), { rows: 2 })),
      symbols(),
      q.k === 'mcq' ? opts() : q.k === 'match' ? match() : q.k === 'tf'
        ? field('Right answer', segmented([{ value: 'T', label: 'True' }, { value: 'F', label: 'False' }], { value: q.ans, onChange: (v) => ((q.ans = v), changed()) }))
        : field('Answer for the key (optional)', rich(q.ans, (v) => (q.ans = v), { rows: 2 })),
      h('div', { class: 'qp-grid' }, number('Marks', q.marks, (v) => {
        q.marks = v;
        const el = document.getElementById('qpm-' + q.id);
        if (el) el.textContent = `[${v}]`;
      }, { step: '0.5' }),
      field('Kind', select(KINDS.map((k) => ({ value: k, label: KIND[k] })), { value: q.k, onChange: (v) => {
        const n = newQ(v as Kind);
        q.k = v as Kind;
        if (v === 'mcq' && q.opts.length < 2) q.opts = n.opts;
        if (v === 'match' && q.left.length < 2) (q.left = n.left), (q.right = n.right);
        if (v === 'mcq' && !/^\d$/.test(q.ans)) q.ans = '';
        if (v === 'tf' && !/^[TF]$/.test(q.ans)) q.ans = '';
        redo();
        changed();
      } })),
      q.k === 'short' || q.k === 'long' ? number('Ruled lines for the answer', q.lines, (v) => (q.lines = Math.round(v)), { max: 40 }) : null),
      h('details', { open: q.or || q.or2 || q.img ? true : undefined }, h('summary', { style: 'cursor:pointer;font-weight:600;min-height:44px;align-content:center' }, 'Or-choice and picture'),
        h('div', { class: 'tk-col', style: 'gap:12px' },
          field('Or this question', rich(q.or, (v) => (q.or = v), { rows: 2 }), 'Printed below with "OR". It has the same marks.'),
          two && field('The same in Hindi', rich(q.or2, (v) => (q.or2 = v), { rows: 2 })),
          field('Picture', pictureField(q.img, (url, img) => {
            q.img = url;
            if (img) imgs.set(url, img);
            changed();
          })),
          field('Width of the picture', range({ min: 10, max: 100, step: 5, value: q.iw, onInput: (v) => ((q.iw = v), changed()) })))),
      h('div', { class: 'tk-row' },
        button('', { icon: 'arrow-up', size: 'sm', title: 'Move up', disabled: i < 1, onClick: () => move(-1) }),
        button('', { icon: 'arrow-down', size: 'sm', title: 'Move down', disabled: i >= s.qs.length - 1, onClick: () => move(1) }),
        p.secs.length > 1 && h('div', { style: 'min-width:170px' }, select([{ value: '', label: 'Move to a section' }, ...p.secs.filter((x) => x !== s).map((x) => ({ value: x.id, label: x.title || '?' }))], { value: '', attrs: { 'aria-label': 'Move to a section' }, onChange: (v) => {
          const to = p.secs.find((x) => x.id === v);
          if (!to) return;
          s.qs = s.qs.filter((x) => x !== q);
          to.qs.push(q);
          paintSections();
          changed();
        } })),
        button('Copy', { icon: 'copy', size: 'sm', onClick: () => {
          const c = { ...structuredClone(q), id: uid() };
          s.qs.splice(i + 1, 0, c);
          openQ = c.id;
          paintSections();
          changed();
        } }),
        button('Delete', { icon: 'trash', size: 'sm', variant: 'ghost', onClick: () => {
          s.qs = s.qs.filter((x) => x !== q);
          openQ = '';
          paintSections();
          changed();
        } })));
    return box;
  }
  const secBox = h('div', { class: 'tk-col', style: 'gap:12px' });
  let addKind: Kind = 'mcq';
  function paintSections() {
    const p = paper();
    const num = new Map(arrange(p, 0).flatMap((a) => a.items).map((it) => [it.q.id, it.n]));
    setChildren(secBox, p.secs.map((s, si) => {
      const m = sectionMarks(s);
      return panel({ title: s.title || `Section ${si + 1}`, actions: [
        si > 0 && button('', { icon: 'arrow-up', size: 'sm', variant: 'ghost', title: 'Move section up', onClick: () => (p.secs.splice(si - 1, 0, p.secs.splice(si, 1)[0]), paintSections(), changed()) }),
        p.secs.length > 1 && button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: 'Delete section', onClick: () => {
          if (s.qs.length && !confirm('Delete this section with its questions?')) return;
          p.secs.splice(si, 1);
          paintSections();
          changed();
        } }),
      ].filter(Boolean) as HTMLElement[] },
      h('details', { open: s.qs.length ? undefined : true }, h('summary', { style: 'cursor:pointer;font-weight:600;min-height:44px;align-content:center' }, 'Title and rules of the section'),
        h('div', { class: 'tk-col', style: 'gap:12px' }, text('Title', s.title, (v) => (s.title = v)), text('Note under the title (optional)', s.note, (v) => (s.note = v)),
          number('Answer only this many (empty = all)', s.any, (v) => (s.any = Math.round(v)), { max: 200, hint: 'For "answer any 5 of 7". Only these marks are counted.' }))),
      h('div', { class: 'qp-list' }, s.qs.map((q) => h('div', null,
        h('button', { type: 'button', class: 'qp-row', 'aria-expanded': String(openQ === q.id), onClick: () => {
          openQ = openQ === q.id ? '' : q.id;
          paintSections();
        } }, h('b', null, `${num.get(q.id)}.`), h('span', { id: 'qp-' + q.id, 'data-no-translate': '' }, plain(q.t || q.t2).replace(/\s+/g, ' ') || '...'), h('i', { id: 'qpm-' + q.id }, `[${q.marks}]`)),
        openQ === q.id ? editor(p, s, q) : null))),
      h('div', { class: 'tk-row' }, h('div', { style: 'flex:1 1 180px;min-width:0' }, select(KINDS.map((k) => ({ value: k, label: KIND[k] })), { value: addKind, attrs: { 'aria-label': 'Kind of question' }, onChange: (v) => (addKind = v as Kind) })),
        button('Add question', { icon: 'plus', onClick: () => {
          const same = [...s.qs].reverse().find((q) => q.k === addKind);
          const q = newQ(addKind, same?.marks);
          s.qs.push(q);
          openQ = q.id;
          paintSections();
          changed();
          setTimeout(() => (document.getElementById('qp-' + q.id)?.closest('div')?.querySelector('textarea') as HTMLElement | null)?.focus());
        } })),
      h('div', { class: 'tk-hint' }, `${m.count} questions count here, ${m.sum} marks`));
    }), h('div', null, button('Add section', { icon: 'plus', onClick: () => {
      const n = p.secs.length;
      p.secs.push(newSection(p.lang === 'hi' ? `खण्ड ${'अबसदय'[n] ?? n + 1}` : `Section ${String.fromCharCode(65 + (n % 26))}`));
      paintSections();
      changed();
    } })));
  }

  function build() {
    rebuild(form, fill);
  }
  function fill() {
    const p = paper();
    const paste = textarea({ rows: 7, placeholder: hi ? PASTE_SAMPLE_HI : PASTE_SAMPLE, attrs: { 'aria-label': 'Paste your questions' } });
    const pasteMsg = h('div');
    const switchTo = (id: string) => {
      db.value.now = id;
      openQ = '';
      view = '0';
      build();
      paintView();
      changed();
    };
    setChildren(form,
      panel('Your papers',
        field('Paper', select(db.value.papers.map((x) => ({ value: x.id, label: [x.cls, x.subject, x.exam].filter(Boolean).join(', ') || x.school || 'Untitled' })), { value: p.id, onChange: switchTo, attrs: { 'data-no-translate': '' } })),
        h('div', { class: 'tk-row' },
          button('New paper', { icon: 'plus', size: 'sm', onClick: () => {
            if (db.value.papers.length >= 100) return toast('This list is full.');
            const n = { ...newPaper(p.lang), school: p.school, logo: p.logo, paper: p.paper, font: p.font, z: p.z, opt: p.opt };
            db.value.papers.unshift(n);
            switchTo(n.id);
          } }),
          button('Copy paper', { icon: 'copy', size: 'sm', onClick: () => {
            if (db.value.papers.length >= 100) return toast('This list is full.');
            const n = { ...structuredClone(p), id: uid(), exam: `${p.exam} (2)` };
            db.value.papers.unshift(n);
            switchTo(n.id);
          } }),
          button('Sample', { icon: 'sparkles', size: 'sm', onClick: () => {
            const n = samplePaper(hi);
            db.value.papers.unshift(n);
            switchTo(n.id);
          } }),
          button('Delete', { icon: 'trash', size: 'sm', variant: 'ghost', onClick: () => {
            if (!confirm('Delete this paper?')) return;
            db.value.papers = db.value.papers.filter((x) => x.id !== p.id);
            if (!db.value.papers.length) db.value.papers.push(newPaper(p.lang));
            switchTo(db.value.papers[0].id);
          } })),
        h('div', { class: 'tk-row' }, db.buttons({ file: 'question-papers-backup.json', confirmText: 'Replace all papers in this browser with the backup?', onOpen: () => switchTo(db.value.now) })),
        jump()),
      group('Top of the paper', false,
        text('School or coaching', p.school, (v) => (p.school = v)), text('Name of the exam', p.exam, (v) => (p.exam = v)),
        h('div', { class: 'qp-grid' }, text('Class', p.cls, (v) => (p.cls = v)), text('Subject', p.subject, (v) => (p.subject = v)), text('Time', p.time, (v) => (p.time = v), { ph: hi ? '3 घंटे' : '3 hours' }),
          number('Maximum marks', p.max, (v) => (p.max = v), { max: 10000, hint: 'Empty: the total of the questions is printed.' }), text('Date (optional)', p.date, (v) => (p.date = v))),
        field('Language of the paper', segmented([{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }, { value: 'both', label: 'Both' }], { value: p.lang, onChange: (v) => {
          p.lang = v as Lang;
          paintSections();
          changed();
        } }), 'Sets the printed words such as Time and Marks. With "Both", every question gets a second box for Hindi.'),
        field('General instructions, one per line', textarea({ rows: 4, value: p.rules, onInput: (v) => ((p.rules = v), changed()) })),
        checkbox('Boxes for the roll number', { checked: p.rollBox, onChange: (v) => ((p.rollBox = v), changed()) }),
        field('Logo (optional)', pictureField(p.logo, (url, img) => {
          p.logo = url;
          if (img) imgs.set(url, img);
          changed();
        }))),
      group('Paste questions', true, h('div', { class: 'tk-hint' }, 'Numbered questions with options (a) to (d), answers after "Ans:", marks in [ ] and lines such as "Section A" are understood.'), paste, pasteMsg,
        h('div', { class: 'tk-row' }, button('Turn into questions', { icon: 'wand-sparkles', variant: 'primary', onClick: () => {
          const r = parseQuestions(paste.value);
          if (!r.count) return setChildren(pasteMsg, notice('No questions were found. Start each question on a new line with a number, such as "1. ...".', 'error'));
          for (const s of r.secs) {
            const lastSec = p.secs[p.secs.length - 1];
            if (!s.title) lastSec.qs.push(...s.qs);
            else if (!lastSec.qs.length) (lastSec.title = s.title), lastSec.qs.push(...s.qs);
            else p.secs.push({ ...newSection(s.title), qs: s.qs });
          }
          paste.value = '';
          paintSections();
          changed();
          setChildren(pasteMsg, notice(`${r.count} questions added at the end. Look over them, because pasted text is not always clear.`, 'success'));
        } }), button('Show a sample', { size: 'sm', onClick: () => (paste.value = hi ? PASTE_SAMPLE_HI : PASTE_SAMPLE) }))),
      h('div', { class: 'tk-panel' }, sumBox), secBox,
      group('Sets and answer key', false,
        field('Number of sets', segmented([{ value: '1', label: 'One' }, { value: '2', label: 'A, B' }, { value: '3', label: 'A to C' }, { value: '4', label: 'A to D' }], { value: String(p.sets), onChange: (v) => {
          p.sets = Number(v);
          paintView();
          changed();
        } }), 'Set A keeps your order. The other sets are mixed, and each has its own key.'),
        checkbox('Mix the order of the questions in a section', { checked: p.mixQ, onChange: (v) => ((p.mixQ = v), changed()) }),
        checkbox('Mix the order of the options', { checked: p.mixO, onChange: (v) => ((p.mixO = v), changed()) }),
        h('div', { class: 'tk-hint' }, 'Options such as "all of these" stay at their place, and options that name others, such as "both a and b", are not mixed.'),
        h('div', { class: 'tk-row' }, zipBtn, button('Copy the key for the OMR tool', { icon: 'copy', size: 'sm', onClick: async () => {
          const set = view === 'key' ? 0 : Number(view);
          const t = arrange(p, set).flatMap((a) => a.items).filter((it) => it.q.k === 'mcq' && it.q.ans !== '').map((it) => `${it.n} ${'ABCDEF'[it.opts.indexOf(Number(it.q.ans))]}`).join('\n');
          if (!t) return toast('There are no answers of the kind "Choose the right option" yet.', 'error', 4000);
          await copyText(t);
          toast(`Key of set ${SETS[set]} copied. Paste it in the OMR Sheet Checker.`, 'info', 4000);
        } }))),
      group('Look and page', true,
        h('div', { class: 'qp-grid' },
          field('Paper size', select([{ value: 'a4', label: 'A4' }, { value: 'legal', label: 'Legal' }, { value: 'letter', label: 'US Letter' }], { value: p.paper, onChange: (v) => ((p.paper = v as Paper['paper']), changed()) })),
          field('Columns', segmented([{ value: '1', label: 'One' }, { value: '2', label: 'Two' }], { value: String(p.cols), onChange: (v) => ((p.cols = Number(v) as 1 | 2), changed()) })),
          field('Text size', select(['8', '9', '9.5', '10', '10.5', '11', '11.5', '12', '13', '14', '16'], { value: String(p.z), onChange: (v) => ((p.z = Number(v)), changed()) })),
          field('Letters', select([{ value: 'serif', label: 'Book style' }, { value: 'sans', label: 'Plain' }], { value: p.font, onChange: (v) => ((p.font = v as Paper['font']), changed()) })),
          field('Options are named', select([{ value: 'a', label: '(a) (b) (c) (d)' }, { value: 'A', label: '(A) (B) (C) (D)' }, { value: '1', label: '(1) (2) (3) (4)' }, { value: 'k', label: '(क) (ख) (ग) (घ)' }], { value: p.opt, onChange: (v) => {
            p.opt = v as Paper['opt'];
            paintSections();
            changed();
          } })),
          field('Question numbers', select([{ value: 'all', label: 'Through the whole paper' }, { value: 'sec', label: 'From 1 in each section' }], { value: p.num, onChange: (v) => {
            p.num = v as Paper['num'];
            paintSections();
            changed();
          } })))));
    paintSections();
    paintSum();
  }
  const zipBtn = button('All sets and keys (ZIP)', { icon: 'file-archive', size: 'sm' });
  zipBtn.addEventListener('click', () => busy(zipBtn, async () => {
    try {
      await loadImgs();
      await letters(false);
      const p = paper();
      const files: { name: string; data: Blob }[] = [];
      for (const v of [...SETS.slice(0, p.sets).map((_, i) => String(i)), 'key']) {
        await sleep(0);
        const d = docOf(p, v);
        files.push({ name: `${d.file}.pdf`, data: makePdf(d) }, { name: `${d.file}.docx`, data: await paperWord(p, v === 'key' ? -1 : Number(v)) });
      }
      await downloadZip(files, safeName(`${p.subject || 'question paper'} all sets`) + '.zip');
    } catch (e: any) {
      toast(e?.message ?? 'The file could not be made.', 'error', 4000);
    }
  }));

  root.append(stack(h('div', { class: 'pp' }, form, out.el)));
  fill();
  paintView();
  await loadImgs();
  await out.draw();
  return () => void db.save();
};
export default mount;
