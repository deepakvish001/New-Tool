/** Question papers on pages: the same drawing for the preview, the picture and the PDF. Millimetres. */
import type { Doc } from '../documents/_docs-studio';
import type { Surf, Txt } from '../documents/_docs-draw';
import { richLines, richWidth, type Line, type Look } from './_exampack-qp-math';
import { OPT, ROMAN, answerOf, arrange, paperMarks, sectionMarks, type Arranged, type Item, type Paper, type Q } from './_exampack-qp-core';

export const PAGE: Record<Paper['paper'], [number, number]> = { a4: [210, 297], letter: [215.9, 279.4], legal: [215.9, 355.6] };
export const SETS = ['A', 'B', 'C', 'D'];
type W = Record<'time' | 'max' | 'or' | 'cls' | 'subject' | 'date' | 'roll' | 'set' | 'rules' | 'tf' | 'colA' | 'colB' | 'any' | 'key' | 'page' | 'attempt', string>;
const EN: W = { time: 'Time', max: 'Maximum marks', or: 'OR', cls: 'Class', subject: 'Subject', date: 'Date', roll: 'Roll number', set: 'Set', rules: 'General instructions', tf: 'True / False', colA: 'Column A', colB: 'Column B', any: 'Answer any # questions.', key: 'Answer key', page: 'Page # of #', attempt: '' };
const HI: W = { time: 'समय', max: 'पूर्णांक', or: 'अथवा', cls: 'कक्षा', subject: 'विषय', date: 'दिनांक', roll: 'अनुक्रमांक', set: 'सेट', rules: 'सामान्य निर्देश', tf: 'सत्य / असत्य', colA: 'स्तम्भ अ', colB: 'स्तम्भ ब', any: 'किन्हीं # प्रश्नों के उत्तर दीजिए।', key: 'उत्तर कुंजी', page: 'पृष्ठ # / #', attempt: '' };
export const words = (p: Paper): W => (p.lang === 'hi' ? HI : p.lang === 'en' ? EN : (Object.fromEntries(Object.keys(EN).map((k) => [k, k === 'page' ? HI.page : `${EN[k as keyof W]}${EN[k as keyof W] ? ' / ' : ''}${HI[k as keyof W]}`])) as W));
export const secNote = (p: Paper, a: Arranged): string => {
  const own = a.s.note.trim();
  const m = sectionMarks(a.s);
  const w = words(p);
  return [own, a.s.any && a.s.any < a.s.qs.length && !own ? w.any.replace(/#/g, String(m.count)) : ''].filter(Boolean).join(' ');
};
/** "5 × 2 = 10", or only the sum when the marks differ. */
export const secSum = (a: Arranged): string => {
  const m = sectionMarks(a.s);
  return !m.sum ? '' : m.same !== null && m.count > 1 ? `${m.count} × ${m.same} = ${m.sum}` : String(m.sum);
};
/** Both languages of a text, for a paper in both. */
export const both = (p: Paper, a: string, b: string) => (p.lang === 'both' && b.trim() ? (a.trim() ? `${a.trim()}\n${b.trim()}` : b.trim()) : a.trim());
export const optText = (p: Paper, q: Q, i: number) => {
  const a = (q.opts[i] ?? '').trim();
  const b = p.lang === 'both' ? (q.opts2[i] ?? '').trim() : '';
  return b && b !== a ? (a ? `${a} / ${b}` : b) : a;
};
const INK = '#141418';

interface Block {
  h: number;
  d?: (s: Surf, x: number, y: number) => void;
  /** Stay with the next block. */
  keep?: boolean;
  gap?: boolean;
  /** Section heads and pictures may ask for room below. */
}
export type Imgs = Map<string, HTMLImageElement>;

function lineBlocks(L: Line[], x0: number, al: 'l' | 'c' = 'l', w = 0): Block[] {
  return L.map((l, i) => ({ h: l.h, keep: i < L.length - 1 && (i === 0 || i === L.length - 2), d: (s, x, y) => l.d(s, al === 'c' ? x + x0 + (w - l.w) / 2 : x + x0, y) }));
}

function questionBlocks(p: Paper, it: Item, w: number, look: Look, imgs: Imgs): Block[] {
  const { q } = it;
  const o: Txt = { f: look.f, z: look.z, c: INK };
  const W0 = words(p);
  const numW = Math.max(7, richWidth('88. ', look) + 0.6);
  const mark = q.marks ? `[${q.marks}]` : '';
  const markW = Math.max(9, richWidth('[10]', look) + 3);
  const tw1 = w - numW - markW;
  const out: Block[] = [];
  let text = both(p, q.t, q.t2);
  if (q.k === 'tf') text = `${text} (${W0.tf})`;
  const lines = richLines(text || ' ', tw1, look);
  const first = lineBlocks(lines, numW);
  const f0 = first[0].d!;
  first[0] = { ...first[0], d: (s, x, y) => {
    const b = y + lines[0].base;
    s.text(`${it.n}.`, x + numW - 1.8, b, { ...o, al: 'r' });
    if (mark) s.text(mark, x + w, b, { ...o, al: 'r' });
    f0(s, x, y);
  } };
  out.push(...first);
  const im = q.img ? imgs.get(q.img) : undefined;
  if (im) {
    const iw = Math.min(tw1, (tw1 * q.iw) / 100);
    const ih = Math.min(120, (iw * im.naturalHeight) / im.naturalWidth);
    out[out.length - 1].keep = true;
    out.push({ h: ih + 2.5, d: (s, x, y) => s.img(im, x + numW, y + 1, iw, ih, { fit: 'contain', al: 'l' }) });
  }
  if (q.k === 'mcq') {
    const names = OPT[p.opt];
    const L = look;
    const lab = (k: number) => `(${names[k]})`;
    const lw = Math.max(...it.opts.map((_, k) => richWidth(lab(k), L))) + 1.6;
    const aw = w - numW;
    const texts = it.opts.map((i) => optText(p, q, i));
    const widest = Math.max(...texts.map((t) => richWidth(t, L)));
    const fit = (n: number) => lw + widest <= aw / n - 2;
    const cols = q.cols || (it.opts.length <= 4 && fit(4) ? 4 : fit(2) ? 2 : 1);
    const cw = aw / cols;
    for (let r = 0; r < Math.ceil(texts.length / cols); r++) {
      const cells = texts.slice(r * cols, (r + 1) * cols).map((t, k) => ({ k: r * cols + k, L: richLines(t || ' ', cw - lw - 2, L) }));
      const h = Math.max(...cells.map((c) => c.L.reduce((s, l) => s + l.h, 0)));
      out[out.length - 1].keep = true;
      out.push({ h, d: (s, x, y) => cells.forEach((c, k) => {
        const cx = x + numW + k * cw;
        const top = Math.max(...cells.map((e) => e.L[0].base));
        let yy = y + top - c.L[0].base;
        s.text(lab(c.k), cx, y + top, o);
        for (const l of c.L) {
          l.d(s, cx + lw, yy);
          yy += l.h;
        }
      }) });
    }
  } else if (q.k === 'match') {
    const names = OPT[p.opt === '1' ? 'a' : p.opt];
    const aw = w - numW;
    const cw = aw / 2 - 3;
    const rows = Math.max(q.left.length, q.right.length);
    const head = richLines(W0.colA, cw, look, true)[0];
    const head2 = richLines(W0.colB, cw, look, true)[0];
    out[out.length - 1].keep = true;
    out.push({ h: head.h, keep: true, d: (s, x, y) => {
      head.d(s, x + numW, y);
      head2.d(s, x + numW + aw / 2, y);
    } });
    for (let r = 0; r < rows; r++) {
      const l = q.left[r]?.trim() ?? '';
      const rr = q.right[it.right[r]]?.trim() ?? '';
      const A = richLines(l || ' ', cw - 8, look);
      const B = richLines(rr || ' ', cw - 8, look);
      const h = Math.max(A.reduce((s, x) => s + x.h, 0), B.reduce((s, x) => s + x.h, 0));
      out.push({ h, keep: r < rows - 1, d: (s, x, y) => {
        for (const [part, tag, cx, has] of [[A, `(${ROMAN[r]})`, x + numW, l], [B, `(${names[r] ?? r + 1})`, x + numW + aw / 2, rr]] as const) {
          if (!has) continue;
          s.text(tag, cx, y + part[0].base, o);
          let yy = y;
          for (const z of part) {
            z.d(s, cx + 8, yy);
            yy += z.h;
          }
        }
      } });
    }
  }
  if (q.or.trim() || (p.lang === 'both' && q.or2.trim())) {
    out[out.length - 1].keep = true;
    out.push({ ...lineBlocks(richLines(W0.or, tw1, look, true), numW, 'c', tw1)[0], keep: true });
    out.push(...lineBlocks(richLines(both(p, q.or, q.or2), tw1, look), numW));
  }
  for (let i = 0; i < q.lines; i++) out.push({ h: 8.5, d: (s, x, y) => s.line(x + numW, y + 7.6, x + w, y + 7.6, '#9a9aa2', 0.18) });
  return out;
}

/** Blocks into columns and pages. */
function place(blocks: Block[], tops: (frame: number) => number, bottom: number): { b: Block; y: number }[][] {
  const frames: { b: Block; y: number }[][] = [[]];
  let y = tops(0);
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const now = frames[frames.length - 1];
    if (b.gap && !now.length) continue;
    let need = b.h;
    for (let j = i; blocks[j]?.keep && blocks[j + 1]; j++) need += blocks[j + 1].h;
    if (need > (bottom - tops(2)) * 0.8) need = b.h;
    if (y + need > bottom + 0.01 && now.length) {
      frames.push([]);
      y = tops(frames.length - 1);
      if (b.gap) continue;
    }
    frames[frames.length - 1].push({ b, y });
    y += b.h;
  }
  return frames;
}

const lookOf = (p: Paper, k = 1): Look => ({ z: p.z * k, f: p.font, c: INK, lh: p.lang === 'en' ? 1.32 : 1.5 });
/** School, test, class, time and marks. Returns the height. */
function drawHead(p: Paper, set: number, w: number, logo: HTMLImageElement | undefined, title?: string): { h: number; d: (s: Surf, x: number, y: number) => void } {
  const W0 = words(p);
  const acts: ((s: Surf, x: number, y: number) => void)[] = [];
  let y = 0;
  const f = p.font;
  const lw = logo ? 20 : 0;
  const mid = (t: string, z: number, b: boolean, lh: number) => {
    if (!t.trim()) return;
    y += z * 0.3528 * lh;
    const at = y;
    acts.push((s, x, yy) => s.text(t.trim(), x + w / 2, yy + at, { f, z, b, c: INK, al: 'c', max: w - 2 * Math.max(lw, p.sets > 1 || title ? 24 : 0) - 2 }));
    y += z * 0.3528 * 0.35;
  };
  mid(p.school, 17, true, 1.05);
  mid(p.exam, 12.5, true, 1.1);
  if (title) mid(title, 12, true, 1.1);
  if (logo) {
    acts.push((s, x, yy) => s.img(logo, x, yy, 18, 18, { fit: 'contain', al: 'l' }));
    y = Math.max(y, 18.5);
  }
  if (p.sets > 1) acts.push((s, x, yy) => {
    s.rect(x + w - 20, yy + 0.5, 20, 8.5, { stroke: INK, lw: 0.35 });
    s.text(`${W0.set.split(' / ')[0]} ${SETS[set]}`, x + w - 10, yy + 6.2, { f, z: 12, b: true, c: INK, al: 'c', max: 18 });
  });
  y += 2;
  const row = (l: string, r: string, m = '') => {
    if (!l && !r && !m) return;
    y += 5.6;
    const at = y;
    const o: Txt = { f, z: 11, b: true, c: INK };
    acts.push((s, x, yy) => {
      if (l) s.text(l, x, yy + at, { ...o, max: w * (m ? 0.32 : 0.49) });
      if (m) s.text(m, x + w / 2, yy + at, { ...o, al: 'c', max: w * 0.32 });
      if (r) s.text(r, x + w, yy + at, { ...o, al: 'r', max: w * (m ? 0.32 : 0.49) });
    });
  };
  const pair = (k: string, v: string) => (v.trim() ? `${k}: ${v.trim()}` : '');
  row(pair(W0.cls, p.cls), pair(W0.subject, p.subject));
  if (!title) row(pair(W0.time, p.time), pair(W0.max, p.max ? String(p.max) : String(paperMarks(p) || '')), pair(W0.date, p.date));
  if (p.rollBox && !title) {
    y += 7.5;
    const at = y;
    acts.push((s, x, yy) => {
      const lw2 = s.text(`${W0.roll}:`, x, yy + at, { f, z: 11, c: INK });
      for (let i = 0; i < 8; i++) s.rect(x + lw2 + 2 + i * 6, yy + at - 4.6, 6, 6, { stroke: INK, lw: 0.2 });
    });
    y += 1.6;
  }
  y += 2.5;
  const at = y;
  acts.push((s, x, yy) => s.line(x, yy + at, x + w, yy + at, INK, 0.4));
  y += 2;
  return { h: y, d: (s, x, yy) => acts.forEach((a) => a(s, x, yy)) };
}

const COLGAP = 8;
export interface Built {
  doc: Doc;
  text: string;
}
export function paperDoc(p: Paper, set: number, imgs: Imgs, file: string): Doc {
  const [W, H] = PAGE[p.paper];
  const m = 16;
  const w = W - 2 * m;
  const look = lookOf(p);
  const W0 = words(p);
  const cols = p.cols;
  const cw = cols === 2 ? (w - COLGAP) / 2 : w;
  const head = drawHead(p, set, w, p.logo ? imgs.get(p.logo) : undefined);
  // Instructions over the full width.
  const small = { ...look, z: look.z * 0.95 };
  const rules = p.rules.trim() ? [...richLines(W0.rules, w, small, true), ...p.rules.trim().split('\n').flatMap((r, i, all) => {
    const n = all.length > 1 && !/^\s*(?:\d|[०-९]|\(|•|-)/.test(r) ? `${i + 1}. ` : '';
    return richLines(n + r.trim(), w, small);
  })] : [];
  const rulesH = rules.reduce((s, l) => s + l.h, 0) + (rules.length ? 3 : 0);
  const blocks: Block[] = [];
  for (const a of arrange(p, set)) {
    if (!a.items.length) continue;
    const sum = secSum(a);
    if (a.s.title.trim() || sum) {
      const L = richLines(a.s.title.trim() || ' ', cw - (sum ? 44 : 0), { ...look, z: look.z * 1.1 }, true);
      blocks.push({ h: 3, gap: true });
      const bl = lineBlocks(L, 0);
      const h = L.reduce((s, l) => s + l.h, 0);
      // A single block, so the title never leaves its sum.
      blocks.push({ h, keep: true, d: (s, x, y) => {
        let yy = y;
        bl.forEach((b, i) => {
          const l = L[i];
          l.d(s, x + (cw - l.w) / 2, yy);
          yy += b.h;
        });
        if (sum) s.text(`(${sum})`, x + cw, y + L[0].base, { f: look.f, z: look.z, b: true, c: INK, al: 'r' });
      } }, { h: 1.2, gap: true, keep: true });
    }
    const note = secNote(p, a);
    if (note) blocks.push(...lineBlocks(richLines(note, cw, small), 0).map((b) => ({ ...b, keep: true })), { h: 1, gap: true, keep: true });
    a.items.forEach((it) => {
      blocks.push(...questionBlocks(p, it, cw, look, imgs), { h: 2.2, gap: true });
    });
  }
  if (!blocks.length) throw new Error('Add a question to see the paper.');
  const top0 = m + head.h + rulesH;
  const bottom = H - m - 6;
  const frames = place(blocks, (f) => (f < cols ? top0 : m), bottom);
  const pages = Math.ceil(frames.length / cols);
  return {
    w: W, h: H, file,
    pages: Array.from({ length: pages }, (_, pg) => (s: Surf) => {
      if (!pg) {
        head.d(s, m, m);
        let y = m + head.h;
        for (const l of rules) {
          l.d(s, m, y);
          y += l.h;
        }
      }
      for (let c = 0; c < cols; c++) for (const { b, y } of frames[pg * cols + c] ?? []) b.d?.(s, m + c * (cw + COLGAP), y);
      if (cols === 2 && frames[pg * cols + 1]?.length) s.line(W / 2, pg ? m : top0, W / 2, H - m - 4, '#9a9aa2', 0.18);
      s.text(`${pg + 1} / ${pages}`, W / 2, H - 9, { f: look.f, z: 9, c: INK, al: 'c' });
      if (p.sets > 1) s.text(`${W0.set.split(' / ')[0]} ${SETS[set]}`, m, H - 9, { f: look.f, z: 9, c: INK });
    }),
  };
}

/** One page or more per set with the answers. */
export function keyDoc(p: Paper, imgs: Imgs, file: string): Doc {
  const [W, H] = PAGE[p.paper];
  const m = 16;
  const w = W - 2 * m;
  const look = lookOf(p);
  const W0 = words(p);
  const out: ((s: Surf) => void)[] = [];
  for (let set = 0; set < p.sets; set++) {
    const head = drawHead(p, set, w, p.logo ? imgs.get(p.logo) : undefined, W0.key);
    const blocks: Block[] = [];
    for (const a of arrange(p, set)) {
      if (!a.items.length) continue;
      if (a.s.title.trim()) blocks.push({ h: 2, gap: true }, ...lineBlocks(richLines(a.s.title, w, look, true), 0).map((b) => ({ ...b, keep: true })));
      // Short answers side by side, long ones over the full width.
      const items = a.items.map((it) => ({ it, t: answerOf(p, it) || '-' }));
      const short = items.every((x) => richWidth(x.t, look) < w / 5 - 13 && !x.t.includes('\n'));
      const cols = short ? 5 : 1;
      const cw = w / cols;
      for (let r = 0; r < items.length; r += cols) {
        const cells = items.slice(r, r + cols).map((x) => ({ n: x.it.n, L: richLines(x.t, cw - 13, look) }));
        if (cols > 1) blocks.push({ h: Math.max(...cells.map((c) => c.L[0].h)) + 0.6, d: (s, x, y) => cells.forEach((c, k) => {
          s.text(`${c.n}.`, x + k * cw + 9, y + c.L[0].base, { f: look.f, z: look.z, c: INK, al: 'r' });
          c.L[0].d(s, x + k * cw + 11, y);
        }) });
        else for (const c of cells) c.L.forEach((l, i) => blocks.push({ h: l.h + (i === c.L.length - 1 ? 0.8 : 0), d: (s, x, y) => {
          if (!i) s.text(`${c.n}.`, x + 9, y + l.base, { f: look.f, z: look.z, c: INK, al: 'r' });
          l.d(s, x + 11, y);
        } }));
      }
    }
    if (!blocks.length) throw new Error('Add a question to see the paper.');
    const frames = place(blocks, (f) => (f ? m : m + head.h), H - m - 6);
    frames.forEach((fr, i) => out.push((s) => {
      if (!i) head.d(s, m, m);
      for (const { b, y } of fr) b.d?.(s, m, y);
      s.text(`${W0.key.split(' / ')[0]}${p.sets > 1 ? `, ${W0.set.split(' / ')[0]} ${SETS[set]}` : ''}`, W / 2, H - 9, { f: look.f, z: 9, c: INK, al: 'c' });
    }));
  }
  return { w: W, h: H, file, pages: out };
}
/** Everything as text, to look for Hindi letters. */
export const allText = (p: Paper) => [p.school, p.exam, p.cls, p.subject, p.rules, ...p.secs.flatMap((s) => [s.title, s.note, ...s.qs.flatMap((q) => [q.t, q.or, ...q.opts, ...q.left, ...q.right])])].join(' ') + (p.lang === 'en' ? '' : 'हिन्दी');
