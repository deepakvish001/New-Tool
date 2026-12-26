/** Draws the attendance register of a month on A4 landscape. */
import type { Doc } from './_docs-studio';
import { safeName } from './_docs-studio';
import { PT, on, shade, tint, tw, type Surf } from './_docs-draw';
import { daysIn, monthName, weekday, type Profile, type School, type Student } from './_school-core';
import { closed, markAt, pct, sum, type AttRules, type Code, type MonthBook } from './_school-att';

export interface RegStyle {
  lang: 'en' | 'hi';
  colour: string;
  /** With the marks, or empty for writing by hand. */
  filled: boolean;
  /** Extra empty lines at the end. */
  extra: number;
  /** Lines on a page. */
  rows: number;
}
const W: Record<string, [string, string]> = {
  title: ['Attendance register', 'उपस्थिति पंजिका'], cls: ['Class', 'कक्षा'], roll: ['Roll', 'रोल'], name: ['Name', 'नाम'], present: ['Present', 'उपस्थित'], teacher: ['Class teacher', 'कक्षा अध्यापक'], head: ['Principal', 'प्रधानाचार्य'], days: ['Days', 'दिन'],
  key: ['P = present, A = absent, L = leave, ½ = half day', 'उ = उपस्थित, अ = अनुपस्थित, छु = छुट्टी, ½ = आधा दिन'], open: ['School days', 'स्कूल के दिन'], sheet: ['Page', 'पेज'], session: ['Session', 'सत्र'],
};
const LETTER: Record<'en' | 'hi', Record<Code, string>> = { en: { P: 'P', A: 'A', L: 'L', F: '½', H: '', '.': '' }, hi: { P: 'उ', A: 'अ', L: 'छु', F: '½', H: '', '.': '' } };
const WD = { en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], hi: ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'] };
const LINE = '#8e8e99';
export const heading = (r: AttRules, book: MonthBook, month: string) => Array.from({ length: daysIn(month) }, (_, i) => !closed(r, book, month, i + 1)).filter(Boolean).length;

export function registerDoc(list: Student[], cls: string, month: string, b: MonthBook, r: AttRules, f: Profile, school: School, st: RegStyle): Doc {
  const [PW, PH] = [297, 210];
  const M = 8;
  const w = PW - 2 * M;
  const t = (k: string) => W[k][st.lang === 'hi' ? 1 : 0];
  const c = st.colour;
  const word = on(c) === '#ffffff' ? c : shade(c, 0.5);
  const n = daysIn(month);
  const lines: (Student | null)[] = [...list, ...Array.from({ length: st.extra }, () => null)];
  const per = Math.max(10, st.rows);
  const total = Math.max(1, Math.ceil(lines.length / per));
  const top = 25;
  const headH = 10;
  const footH = 14;
  const last = 5.6;
  const row = (PH - M - footH - top - headH - last) / per;
  const roll = 10;
  const sums = 9;
  const nameW = 47;
  const dw = (w - roll - nameW - 4 * sums) / n;
  const x0 = M + roll + nameW;
  const why = Array.from({ length: n }, (_, i) => closed(r, b, month, i + 1));

  const pages = Array.from({ length: total }, (_, p) => (s: Surf) => {
    const mine = lines.slice(p * per, (p + 1) * per);
    // ---- head
    let hx = M;
    if (school.logo) s.img(school.logo, M, 6, 15, 15, { fit: 'contain' }), (hx += 18);
    s.text(f.name, hx, 12.4, { b: true, z: 15, c: word, max: 150 });
    s.text(f.address.replace(/\s*\n\s*/g, ', '), hx, 17.6, { z: 8.6, c: '#5c5c67', max: 150 });
    s.text(t('title'), PW - M, 11.4, { b: true, z: 13, al: 'r', max: 100 });
    s.text([cls && `${t('cls')} ${cls}`, monthName(month, st.lang === 'hi'), f.session.trim() && `${t('session')} ${f.session.trim()}`].filter(Boolean).join(', '), PW - M, 17.6, { b: true, z: 10.5, al: 'r', max: 116 });
    let y = top;
    s.rect(M, y, w, headH, { fill: tint(c, 0.84) });
    s.text(t('roll'), M + roll / 2, y + 6.2, { b: true, z: 8.4, al: 'c', max: roll - 1 });
    s.text(t('name'), M + roll + 1.6, y + 6.2, { b: true, z: 9.4 });
    const h = mine.length * row;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * dw;
      if (why[i]) s.rect(x, y, dw, headH + h + (p === total - 1 ? last : 0), { fill: '#e9e9ee' });
      s.text(String(i + 1), x + dw / 2, y + 4.4, { b: true, z: 8.6, al: 'c' });
      s.text(WD[st.lang][weekday(month, i + 1)], x + dw / 2, y + 8.4, { z: 6.6, al: 'c', c: '#4a4a55', max: dw - 0.4 });
    }
    const L = LETTER[st.lang];
    [L.P, L.A, L.L, '%'].forEach((x, i) => s.text(x, x0 + n * dw + (i + 0.5) * sums, y + 6.2, { b: true, z: 9.4, al: 'c' }));
    y += headH;
    // ---- lines
    const z = Math.min(9.4, (row / PT) * 0.66);
    mine.forEach((q, j) => {
      const yy = y + j * row;
      const base = yy + row / 2 + z * PT * 0.36;
      if (q) {
        s.text(q.roll, M + roll / 2, base, { z, al: 'c', max: roll - 1 });
        s.text(q.name, M + roll + 1.6, base, { z, max: nameW - 2.4 });
        if (st.filled) {
          for (let i = 0; i < n; i++) {
            const m = markAt(b, q.id, i + 1);
            if (!why[i] && L[m]) s.text(L[m], x0 + (i + 0.5) * dw, base, { z: z * 0.96, al: 'c', b: m === 'A', c: m === 'A' ? '#b01e1e' : m === 'P' ? '#1b1b21' : '#7a4a00', max: dw - 0.4 });
          }
          const v = sum(r, b, month, q.id);
          const pc = pct(v);
          if (v.p + v.a + v.l + v.f) {
            // Half days are in the first number as 0.5.
            const low = pc < r.low;
            [String(v.got), String(v.a + v.f / 2), String(v.l), Number.isFinite(pc) ? String(Math.floor(pc + 1e-9)) : ''].forEach((x, i) => {
              if (i === 3 && low) s.rect(x0 + n * dw + 3 * sums, yy, sums, row, { fill: '#fbdcdc' });
              s.text(x, x0 + n * dw + (i + 0.5) * sums, base, { z: z * 0.96, al: 'c', b: i === 3, max: sums - 0.8, c: i === 3 && low ? '#b01e1e' : '#1b1b21' });
            });
          }
        }
      }
    });
    const y2 = y + h;
    // The sum of the whole class stands on the last page.
    const end = p === total - 1 ? last : 0;
    if (end) s.text(t('present'), M + roll + 1.6, y2 + 4, { b: true, z: 8.6 });
    if (st.filled && end)
      for (let i = 0; i < n; i++) {
        if (why[i]) continue;
        const k = list.reduce((a, q) => a + (markAt(b, q.id, i + 1) === 'P' ? 1 : markAt(b, q.id, i + 1) === 'F' ? 0.5 : 0), 0);
        if (list.some((q) => markAt(b, q.id, i + 1) !== '.')) s.text(String(k), x0 + (i + 0.5) * dw, y2 + 4, { z: 7.6, b: true, al: 'c', max: dw - 0.3 });
      }
    // ---- lines of the table
    const bottom = y2 + end;
    for (let j = 0; j <= mine.length; j++) s.line(M, y + j * row, M + w, y + j * row, LINE, j % 5 ? 0.12 : 0.28);
    for (let i = 0; i <= n; i++) s.line(x0 + i * dw, top, x0 + i * dw, bottom, LINE, 0.12);
    for (let i = 1; i < 4; i++) s.line(x0 + n * dw + i * sums, top, x0 + n * dw + i * sums, bottom, LINE, 0.12);
    s.line(M + roll, top, M + roll, bottom, LINE, 0.12);
    s.rect(M, top, w, bottom - top, { stroke: '#55555f', lw: 0.35 });
    // Names of holidays run upwards in their column.
    why.forEach((q, i) => {
      if (q && q !== '-' && h > 25) {
        const len = Math.min(h - 6, tw(q, { z: 8 })) + 1.6;
        s.rect(x0 + (i + 0.5) * dw - 1.9, y + h - 2.2 - len, 3.8, len, { fill: '#e9e9ee' });
        s.text(q, x0 + (i + 0.5) * dw + 1.1, y + h - 3, { z: 8, ang: 90, c: '#5c5c67', max: h - 6 });
      }
    });
    // ---- foot
    s.text(`${t('open')}: ${heading(r, b, month)}`, M, PH - 9.4, { z: 8.4 });
    s.text(t('key'), M, PH - 5.4, { z: 7.8, c: '#5c5c67' });
    [t('teacher'), f.head.trim() || t('head')].forEach((x, i) => {
      const sx = PW - M - 118 + i * 62;
      s.line(sx, PH - 9.4, sx + 50, PH - 9.4, '#5c5c67', 0.2);
      s.text(x, sx + 25, PH - 5.6, { z: 8.2, al: 'c', c: '#5c5c67', max: 50 });
    });
    if (total > 1) s.text(`${t('sheet')} ${p + 1} / ${total}`, PW / 2, PH - 5.4, { z: 8, al: 'c', c: '#5c5c67' });
  });
  return { w: PW, h: PH, file: safeName(`attendance ${cls} ${month}`, 'attendance'), pages };
}
/** Name and marks of a month for Excel. */
export function registerRows(list: Student[], month: string, b: MonthBook, r: AttRules): (string | number)[][] {
  const n = daysIn(month);
  const show: Record<Code, string> = { P: 'P', A: 'A', L: 'L', F: 'HD', H: 'H', '.': '' };
  const days = Array.from({ length: n }, (_, i) => i + 1);
  return [
    ['Roll no', 'Name', ...days, 'Present', 'Absent', 'Leave', 'Half days', 'Days counted', 'Percent'],
    ...list.map((s) => {
      const v = sum(r, b, month, s.id);
      return [s.roll, s.name, ...days.map((d) => {
        const c = closed(r, b, month, d);
        return c ? (c === '-' ? (weekday(month, d) === 0 ? 'Sun' : 'Off') : c) : show[markAt(b, s.id, d)];
      }), v.p, v.a, v.l, v.f, v.of, v.of ? Math.round(pct(v) * 100) / 100 : ''];
    }),
    ['', 'Present', ...days.map((d) => (closed(r, b, month, d) ? '' : list.reduce((a, s) => a + (markAt(b, s.id, d) === 'P' ? 1 : markAt(b, s.id, d) === 'F' ? 0.5 : 0), 0))), '', '', '', '', '', ''],
  ];
}
