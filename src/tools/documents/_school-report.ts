/** Draws report cards (one A4 page for each student) and the result list of a class. */
import type { Doc } from './_docs-studio';
import { safeName } from './_docs-studio';
import { PT, on, shade, tint, wordFit, wrap, type Surf, type Txt } from './_docs-draw';
import { noPhoto, onGround, photo, sampleFace } from './_school-draw';
import { className, showDate, type Profile, type School } from './_school-core';
import { classOf, held, type Book, type Mark, type Result } from './_school-marks';

export type Lang = 'en' | 'hi' | 'both';
export interface ReportStyle {
  look: string;
  lang: Lang;
  colour: string;
  photo: boolean;
  scale: boolean;
  parent: boolean;
  note: boolean;
  teacher: string;
  next: string;
  pass: string;
  comp: string;
  fail: string;
  issued: string;
}
const W: Record<string, [string, string]> = {
  title: ['Report card', 'प्रगति पत्र'], list: ['Result list', 'परीक्षाफल सूची'], session: ['Session', 'सत्र'], name: ['Name', 'नाम'], cls: ['Class', 'कक्षा'], roll: ['Roll no.', 'रोल नं.'], adm: ['Admission no.', 'प्रवेश सं.'], father: ["Father's name", 'पिता का नाम'], mother: ["Mother's name", 'माता का नाम'], dob: ['Date of birth', 'जन्म तिथि'],
  code: ['School no.', 'स्कूल सं.'], subject: ['Subject', 'विषय'], max: ['Highest marks', 'पूर्णांक'], min: ['Pass marks', 'न्यूनतम'], got: ['Marks', 'प्राप्तांक'], total: ['Total', 'कुल'], grade: ['Grade', 'ग्रेड'], pct: ['Percent', 'प्रतिशत'], result: ['Result', 'परिणाम'], rank: ['Rank in class', 'कक्षा में स्थान'], att: ['Attendance', 'उपस्थिति'],
  of: ['of', 'में से'], days: ['days', 'दिन'], other: ['Other areas', 'अन्य क्षेत्र'], remark: ['Remark', 'टिप्पणी'], scale: ['Grades', 'ग्रेड'], teacher: ['Class teacher', 'कक्षा अध्यापक'], head: ['Principal', 'प्रधानाचार्य'], parent: ['Parent', 'अभिभावक'], photo: ['Photo', 'फ़ोटो'], date: ['Date', 'दिनांक'],
  pass: ['Passed', 'उत्तीर्ण'], comp: ['Compartment', 'पूरक परीक्षा'], fail: ['Not passed', 'अनुत्तीर्ण'], missing: ['Marks missing', 'अंक अधूरे'], none: ['No marks', 'अंक नहीं'], up: ['Promoted to class', 'अगली कक्षा'],
  extra: ['not counted in the total', 'कुल में शामिल नहीं'], grace: ['with # grace marks', '# कृपांक सहित'], absent: ['AB = absent', 'AB = अनुपस्थित'], exempt: ['EX = exempt', 'EX = छूट'],
  note: ['Issued by the school for its own exams. This is not a marksheet of a board.', 'यह स्कूल की अपनी परीक्षा का परिणाम है। यह किसी बोर्ड की अंकसूची नहीं है।'],
};
export const say = (k: string, lang: Lang) => (lang === 'en' ? W[k][0] : lang === 'hi' ? W[k][1] : W[k][0] === W[k][1] ? W[k][0] : `${W[k][0]} / ${W[k][1]}`);
const INK = '#1b1b21';
const GREY = '#5c5c67';
const LINE = '#a3a3ad';
const show = (m: Mark) => (m === null ? '' : String(m));
const fix = (n: number) => String(+n.toFixed(2));
export const outcome = (r: Result, st: ReportStyle): string => {
  const own = r.state === 'pass' ? st.pass : r.state === 'comp' ? st.comp : r.state === 'fail' ? st.fail : '';
  return own.trim() || say(r.state, st.lang);
};

export function reportDoc(list: Result[], b: Book, all: Result[], f: Profile, school: School, st: ReportStyle, demo: boolean): Doc {
  const [PW, PH] = [210, 297];
  const c = st.colour;
  const word = on(c) === '#ffffff' ? c : shade(c, 0.5);
  const t = (k: string) => say(k, st.lang);
  const M = 12;
  const w = PW - 2 * M;
  const parts = b.parts.length;
  const running = held(b, all.map((r) => r.s));
  const same = b.parts.map((_, j) => {
    const v = new Set(b.subjects.filter((s) => s.max[j] !== null).map((s) => s.max[j]));
    return v.size === 1 ? [...v][0]! : 0;
  });
  const totalOf = (s: { max: (number | null)[] }) => s.max.reduce((a: number, m, j) => a + (running[j] ? (m ?? 0) : 0), 0);

  const sameTotal = b.subjects.length && b.subjects.every((z) => totalOf(z) === totalOf(b.subjects[0])) ? totalOf(b.subjects[0]) : 0;

  const page = (r: Result, idx: number) => (s: Surf) => {
    const p = r.s;
    const paint = (S: Surf | null, k: number): number => {
      const tx = (v: string, x: number, y: number, e: Txt, ground?: string) => {
        if (!S || !v) return;
        const q = { c: INK, ...e, z: (e.z ?? 10) * k };
        if (ground && ground !== '#ffffff') onGround(S, v, x, y, q, ground);
        else S.text(v, x, y, q);
      };
      const band = st.look === 'band';
      let y: number;
      // ---- school
      const adr = [f.address.replace(/\s*\n\s*/g, ', '), f.phone, f.web].filter((x) => x.trim()).join(', ');
      const lh = 21 * k;
      const top = band ? 0 : 12;
      const hh = 34 * k;
      const ground = band ? c : '#ffffff';
      const ink = band ? on(c) : word;
      if (band) S?.rect(-1, -1, PW + 2, hh + 1, { fill: c });
      if (st.look === 'frame') S?.rect(6, 6, PW - 12, PH - 12, { stroke: c, lw: 0.7 }), S?.rect(7.4, 7.4, PW - 14.8, PH - 14.8, { stroke: c, lw: 0.2 });
      if (school.logo) {
        if (band) S?.rect(M - 1, (hh - lh) / 2 - 1, lh + 2, lh + 2, { fill: '#ffffff', r: 2 });
        S?.img(school.logo, M, band ? (hh - lh) / 2 : top, lh, lh, { fit: 'contain' });
      }
      const room = w - (school.logo ? 2 * (lh + 4) : 0);
      const nl = wrap(f.name, room, { b: true, z: 20 * k }).length > 1 ? wrap(f.name, room, { b: true, z: 16 * k }) : [f.name];
      const nz = nl.length > 1 || f.name !== nl[0] ? 16 : 20;
      const al = wrap(adr, room, { z: 9.5 * k }).slice(0, 2);
      y = top + (band ? 2 : 0) + (hh - top * 0 - (nl.slice(0, 2).length * nz * PT * 1.22 + al.length * 4.6 + (f.code.trim() ? 4.4 : 0) + 8.5) * k) / 2;
      if (!band) y = top;
      nl.slice(0, 2).forEach((l) => ((y += nz * PT * 1.22 * k), tx(l, PW / 2, y - 1 * k, { b: true, z: nz, al: 'c', c: ink, max: room }, ground)));
      al.forEach((l) => ((y += 4.6 * k), tx(l, PW / 2, y, { z: 9.5, al: 'c', c: band ? ink : GREY }, ground)));
      if (f.code.trim()) (y += 4.4 * k), tx(`${t('code')}: ${f.code.trim()}`, PW / 2, y, { z: 9, al: 'c', c: band ? ink : GREY, max: room }, ground);
      const head = `${b.title.trim() || t('title')}${f.session.trim() ? `, ${t('session')} ${f.session.trim()}` : ''}`;
      if (band) {
        y += 7.2 * k;
        tx(head, PW / 2, y, { b: true, z: 13, al: 'c', c: ink, max: room }, ground);
        y = hh + 5 * k;
      } else {
        y = Math.max(y, school.logo ? top + lh : 0) + 3.5 * k;
        S?.rect(M, y, w, 8.4 * k, st.look === 'frame' ? { fill: tint(c, 0.86), stroke: c, lw: 0.25 } : { fill: tint(c, 0.88), r: 1.6 });
        tx(head, PW / 2, y + 5.9 * k, { b: true, z: 13, al: 'c', c: shade(word, 0.1), max: w - 6 });
        y += 12.4 * k;
      }
      // ---- student
      const info = ([['name', p.name], ['cls', className(p)], ['roll', p.roll], ['adm', p.adm], ['father', p.father], ['mother', p.mother], ['dob', showDate(p.dob)]] as [string, string][]).filter((x) => x[1].trim());
      const ph = st.photo ? { w: 23 * k, h: 28 * k } : null;
      const iw = w - (ph ? ph.w + 5 : 0);
      const half = Math.ceil(info.length / 2);
      const rh = 6.6 * k;
      const lab = (st.lang === 'both' ? 0.5 : 0.36) * (iw / 2);
      info.forEach(([a, v], i) => {
        const x = M + (i < half ? 0 : iw / 2);
        const yy = y + (i % half) * rh + 4.6 * k;
        tx(t(a), x, yy, { z: 9.2, c: GREY, max: lab - 2 });
        tx(v, x + lab, yy, { z: 10.5, b: true, max: iw / 2 - lab - 3 });
        S?.line(x + lab, yy + 1.4 * k, x + iw / 2 - 3, yy + 1.4 * k, '#d9d9e0', 0.15);
      });
      if (ph && S) {
        const im = school.image(p) ?? (demo ? sampleFace([0, 1, 2, 0, 3, 2, 1, 0][idx % 8]) : undefined);
        if (im) photo(S, im, p.crop, M + w - ph.w, y, ph.w, ph.h, 1);
        else noPhoto(S, M + w - ph.w, y, ph.w, ph.h, t('photo'), c);
      }
      y += Math.max(half * rh, ph?.h ?? 0) + 4 * k;

      // ---- marks
      const single = parts === 1;
      const sw = w * (single ? 0.4 : parts > 6 ? 0.23 : parts > 3 ? 0.28 : 0.34);
      const heads = single ? [t('max'), t('min'), b.parts[0], t('grade')] : [...b.parts, t('total'), t('grade')];
      const cw = (w - sw) / heads.length;
      const hz = 9.2;
      // A long word gets smaller letters rather than being split.
      const zs = [t('subject'), ...heads].map((x, i) => wordFit(x, (i ? cw : sw) - 2.2, { b: true, z: hz * k }) / k);
      const wrapped = [t('subject'), ...heads].map((x, i) => wrap(x, (i ? cw : sw) - 2, { b: true, z: zs[i] * k }).slice(0, 3));
      const tops = single ? [] : [...same, sameTotal, 0];
      const headH = (Math.max(...wrapped.map((l) => l.length)) * 4.1 + (tops.some(Boolean) ? 4 : 0) + 3) * k;
      const y0 = y;
      const hg = st.look === 'light' ? '#ffffff' : band ? c : tint(c, 0.82);
      const hi = band ? on(c) : INK;
      S?.rect(M, y, w, headH, { fill: hg });
      const cx = (i: number) => M + sw + cw * i + cw / 2;
      wrapped.forEach((l, i) => l.forEach((x, n) => tx(x, i ? cx(i - 1) : M + 2.5, y + (4.6 + n * 4.1) * k, { b: true, z: zs[i], al: i ? 'c' : 'l', c: hi, max: (i ? cw : sw) - 1.5 }, hg)));
      tops.forEach((m, i) => m && tx(`(${m})`, cx(i), y + headH - 1.8 * k, { z: 8.4, al: 'c', c: hi }, hg));
      y += headH;
      const row = 7.4 * k;
      b.subjects.forEach((x, i) => {
        const q = r.rows[i];
        const yy = y + 5.1 * k;
        if (i % 2 && st.look !== 'light') S?.rect(M, y, w, row, { fill: '#f7f7fa' });
        tx(x.name + (x.extra ? ' *' : ''), M + 2.5, yy, { z: 10.2, max: sw - 4 });
        const bad = q.failed && !x.extra;
        const mark = (m: Mark, j: number) => {
          if (x.max[j] === null) return '–';
          return show(m) + (typeof m === 'number' && !same[j] && !single ? `/${x.max[j]}` : '');
        };
        const grade = { z: 10.2, b: true, al: 'c' as const, max: cw - 1 };
        if (single) {
          tx(String(x.max[0] ?? '–'), cx(0), yy, { z: 10.2, al: 'c' });
          tx(x.max[0] ? String(passMark(b, x.max[0])) : '–', cx(1), yy, { z: 10.2, al: 'c' });
          tx(mark(q.cells[0], 0) + (q.grace ? ` +${q.grace}` : ''), cx(2), yy, { z: 10.2, b: true, al: 'c', c: bad ? '#a11d1d' : INK });
          tx(q.grade, cx(3), yy, grade);
        } else {
          q.cells.forEach((m, j) => tx(mark(m, j), cx(j), yy, { z: 10.2, al: 'c', max: cw - 1 }));
          tx(q.max ? `${fix(b.rules.graceAdd ? q.got - q.grace : q.got)}${q.grace ? ` +${q.grace}` : ''}${q.max === sameTotal ? '' : `/${q.max}`}` : '', cx(parts), yy, { z: 10.2, b: true, al: 'c', max: cw - 1, c: bad ? '#a11d1d' : INK });
          tx(q.grade, cx(parts + 1), yy, grade);
        }
        y += row;
        S?.line(M, y, M + w, y, st.look === 'light' ? '#dedee5' : LINE, st.look === 'light' ? 0.2 : 0.15);
      });
      // Total line
      S?.rect(M, y, w, row, { fill: tint(c, 0.88) });
      tx(t('total'), M + 2.5, y + 5.1 * k, { b: true, z: 10.5, max: sw - 4 });
      if (r.max) {
        if (single) tx(fix(r.max), cx(0), y + 5.1 * k, { b: true, z: 10.5, al: 'c' }), tx(fix(r.got), cx(2), y + 5.1 * k, { b: true, z: 10.5, al: 'c' });
        else tx(`${fix(r.got)} / ${fix(r.max)}`, cx(parts) - (parts > 3 ? cw * 0.4 : 0), y + 5.1 * k, { b: true, z: 10.5, al: 'c' });
        tx(r.grade?.grade ?? '', cx(heads.length - 1), y + 5.1 * k, { b: true, z: 10.5, al: 'c' });
      }
      y += row;
      if (st.look !== 'light') {
        S?.rect(M, y0, w, y - y0, { stroke: LINE, lw: 0.3 });
        for (let i = 0; i < heads.length; i++) S?.line(M + sw + cw * i, y0, M + sw + cw * i, y - row, LINE, 0.15);
      } else S?.line(M, y0 + headH, M + w, y0 + headH, c, 0.5);
      const foot = [b.subjects.some((x) => x.extra) && `* ${t('extra')}`, r.rows.some((q) => q.cells.includes('AB')) && t('absent'), r.rows.some((q) => q.cells.includes('EX')) && t('exempt')].filter(Boolean).join(', ');
      if (foot) tx(foot, M, y + 4.2 * k, { z: 8, c: GREY, max: w }), (y += 4.8 * k);
      y += 4.5 * k;

      // ---- result
      const boxes: [string, string][] = [];
      if (r.max) boxes.push([t('total'), `${fix(r.got)} / ${fix(r.max)}`], [t('pct'), `${r.pct.toFixed(2)} %`]);
      if (r.grade) boxes.push([t('grade'), r.grade.grade + (r.grade.word ? `, ${r.grade.word}` : '')]);
      if (r.rank) boxes.push([t('rank'), String(r.rank)]);
      const days = b.present[p.id];
      if (days !== undefined && b.days) boxes.push([t('att'), `${fix(days)} / ${fix(b.days)} (${Math.round((days * 100) / b.days)}%)`]);
      if (boxes.length) {
        const bw = (w - (boxes.length - 1) * 2.5) / boxes.length;
        const bh = 14.5 * k;
        boxes.forEach(([a, v], i) => {
          const x = M + i * (bw + 2.5);
          S?.rect(x, y, bw, bh, st.look === 'light' ? { fill: '#f5f5f8', r: 1.5 } : { stroke: tint(c, 0.4), lw: 0.3, r: 1.5 });
          tx(a, x + bw / 2, y + 5.2 * k, { z: 8.6, c: GREY, al: 'c', max: bw - 3 });
          tx(v, x + bw / 2, y + 11.2 * k, { z: 11.5, b: true, al: 'c', max: bw - 3 });
        });
        y += bh + 3.5 * k;
      }
      const res = outcome(r, st) + (r.state === 'pass' && st.next.trim() ? `. ${t('up')} ${st.next.trim()}` : '') + (r.state === 'comp' ? `: ${r.failed.join(', ')}` : '') + (r.grace ? ` (${t('grace').replace(/#/g, String(r.grace))})` : '');
      S?.rect(M, y, w, 9.4 * k, { fill: st.look === 'light' ? '#f5f5f8' : tint(c, 0.86), r: 1.5 });
      tx(`${t('result')}: ${res}`, M + 3, y + 6.3 * k, { b: true, z: 11.5, max: w - 6 });
      y += 13 * k;

      // ---- other areas and grades
      const areas = b.areas.map((a, i) => [a, b.areaGrades[p.id]?.[i] ?? ''] as [string, string]).filter((a) => a[0].trim());
      if (areas.length) {
        tx(t('other'), M, y + 3.6 * k, { b: true, z: 9.8, c: word });
        y += 5.4 * k;
        const n = Math.min(3, areas.length);
        const aw = w / n;
        areas.forEach(([a, g], i) => {
          const x = M + (i % n) * aw;
          const yy = y + Math.floor(i / n) * 7 * k;
          S?.rect(x, yy, aw, 7 * k, { stroke: LINE, lw: 0.2 });
          tx(a, x + 2, yy + 4.8 * k, { z: 9.4, max: aw - 20 });
          tx(g, x + aw - 2, yy + 4.8 * k, { z: 9.8, b: true, al: 'r', max: 16 });
        });
        y += Math.ceil(areas.length / n) * 7 * k + 4 * k;
      }
      const remark = b.remarks[p.id]?.trim();
      const rl = remark ? wrap(remark, w - 30 * k, { z: 10 * k }).slice(0, 3) : [''];
      tx(`${t('remark')}:`, M, y + 4 * k, { b: true, z: 9.8, c: word, max: 34 * k });
      rl.forEach((l, i) => {
        const x = M + (st.lang === 'both' ? 36 : 22) * k;
        tx(l, x, y + (4 + i * 5.4) * k, { z: 10, max: M + w - x });
        S?.line(x, y + (5.4 + i * 5.4) * k, M + w, y + (5.4 + i * 5.4) * k, '#c9c9d1', 0.15);
      });
      y += (rl.length * 5.4 + 4) * k;
      if (st.scale && b.scale.length) {
        const sc = [...b.scale].sort((a, z) => z.from - a.from);
        const gw = w / sc.length;
        sc.forEach((g, i) => {
          const hiP = i ? sc[i - 1].from - 1 : 100;
          S?.rect(M + i * gw, y, gw, 10 * k, { stroke: '#cfcfd7', lw: 0.15 });
          tx(g.grade, M + (i + 0.5) * gw, y + 4 * k, { z: 8.8, b: true, al: 'c', max: gw - 1 });
          tx(b.rules.round ? `${g.from}–${hiP}%` : i ? `≥ ${g.from}%`.replace('≥', st.lang === 'hi' ? '' : 'from').trim() : `${g.from}%+`, M + (i + 0.5) * gw, y + 8.2 * k, { z: 7.6, al: 'c', c: GREY, max: gw - 1 });
        });
        y += 13 * k;
      }
      return y;
    };
    // Signatures stand at the foot of the page.
    const foot = PH - (st.look === 'frame' ? 13 : 10);
    const limit = foot - 27;
    // A short table is printed a little larger, a long one smaller.
    let k = 1.14;
    while (paint(null, k) > limit && k > 0.5) k -= 0.02;
    paint(s, k);
    const names = [st.teacher.trim() || t('teacher'), ...(st.parent ? [t('parent')] : []), f.head.trim() || t('head')];
    const n = names.length;
    const sw = 50;
    const sy = foot - (st.note ? 10 : 5);
    names.forEach((x, i) => {
      const x0 = n === 1 ? M + w - sw : M + (i * (w - sw)) / (n - 1);
      if (i === n - 1 && school.sign) s.img(school.sign, x0 + 5, sy - 14, sw - 10, 12.5, { fit: 'contain' });
      s.line(x0, sy, x0 + sw, sy, GREY, 0.25);
      s.text(x, x0 + sw / 2, sy + 4.4, { z: 9.2, al: 'c', c: GREY, max: sw });
    });
    if (st.issued.trim()) s.text(`${t('date')}: ${showDate(st.issued)}`, M, sy - 16, { z: 9.2, c: GREY });
    if (st.note) s.text(t('note'), PW / 2, foot - 0.5, { z: 7.6, al: 'c', c: '#74747f', max: w });
  };
  const file = safeName(`report card ${list.length === 1 ? list[0].s.name : classOf(b) || (list[0] ? className(list[0].s) : '')}`, 'report-card');
  return { w: PW, h: PH, file, names: list.map((r, i) => safeName([r.s.roll, r.s.name].filter(Boolean).join(' '), `student-${i + 1}`)), pages: list.map(page) };
}
/** Lowest whole number of marks that passes. */
export function passMark(b: Book, max: number): number {
  for (let m = 0; m <= max; m++) if ((b.rules.round ? Math.floor((m * 100) / max + 0.5 + 1e-9) : (m * 100) / max + 1e-9) >= b.rules.pass) return m;
  return max;
}

/** One line for each student, for the office. */
export function listDoc(all: Result[], b: Book, f: Profile, st: ReportStyle): Doc {
  const [PW, PH] = [297, 210];
  const M = 10;
  const w = PW - 2 * M;
  const t = (k: string) => say(k, st.lang);
  const c = st.colour;
  const cls = classOf(b) || (all[0] ? className(all[0].s) : '');
  const cols = b.subjects.length;
  const fixed = { roll: 12, name: 44, total: 22, pct: 15, grade: 13, result: 30, rank: 13 };
  const cw = Math.min(26, (w - Object.values(fixed).reduce((a, x) => a + x, 0)) / Math.max(1, cols));
  const row = 5.6;
  const per = Math.floor((PH - 2 * M - 34) / row);
  const pages = Array.from({ length: Math.max(1, Math.ceil(all.length / per)) }, (_, n) => (s: Surf) => {
    s.text(f.name, PW / 2, M + 6, { b: true, z: 15, al: 'c', max: w });
    s.text([t('list'), b.title, cls && `${t('cls')} ${cls}`, f.session].filter((x) => x.trim()).join(', '), PW / 2, M + 12.4, { z: 10.5, al: 'c', c: GREY, max: w });
    let y = M + 16;
    const hh = 12;
    s.rect(M, y, w, hh, { fill: tint(c, 0.85) });
    const xs: [string, number, 'l' | 'c'][] = [[t('roll'), fixed.roll, 'c'], [t('name'), fixed.name, 'l'], ...b.subjects.map((x) => [`${x.name}${x.extra ? ' *' : ''}`, cw, 'c'] as [string, number, 'c']), [t('total'), fixed.total, 'c'], [t('pct'), fixed.pct, 'c'], [t('grade'), fixed.grade, 'c'], [t('result'), fixed.result, 'l'], [t('rank'), fixed.rank, 'c']];
    const used = xs.reduce((a, x) => a + x[1], 0);
    xs[1][1] += w - used;
    const at: number[] = [];
    xs.reduce((a, x) => (at.push(a), a + x[1]), M);
    xs.forEach(([v, cwid, al], i) => {
      const l = wrap(v, cwid - 1.5, { b: true, z: 7.8 }).slice(0, 3);
      l.forEach((q, j) => s.text(q, al === 'c' ? at[i] + cwid / 2 : at[i] + 1.5, y + hh / 2 + 1 + (j - (l.length - 1) / 2) * 3.4, { b: true, z: 7.8, al, max: cwid - 1 }));
    });
    const y0 = y;
    y += hh;
    for (const r of all.slice(n * per, (n + 1) * per)) {
      const cells = [r.s.roll, r.s.name, ...r.rows.map((q) => (q.cells.every((m) => m === 'AB' || m === null) && q.cells.includes('AB') ? 'AB' : q.max ? `${fix(q.got)} ${q.grade}` : '')), r.max ? `${fix(r.got)}/${fix(r.max)}` : '', r.max ? r.pct.toFixed(2) : '', r.grade?.grade ?? '', outcome(r, st), r.rank ? String(r.rank) : ''];
      cells.forEach((v, i) => v && s.text(v, xs[i][2] === 'c' ? at[i] + xs[i][1] / 2 : at[i] + 1.5, y + 4, { z: 8.4, al: xs[i][2], max: xs[i][1] - 1.6, b: i === 1, c: i > 1 && i < 2 + cols && r.rows[i - 2].failed ? '#a11d1d' : INK }));
      y += row;
      s.line(M, y, M + w, y, '#cfcfd7', 0.15);
    }
    s.rect(M, y0, w, y - y0, { stroke: LINE, lw: 0.25 });
    at.slice(1).forEach((x) => s.line(x, y0, x, y, '#cfcfd7', 0.15));
    s.text(`${n + 1} / ${Math.max(1, Math.ceil(all.length / per))}`, PW - M, PH - 5, { z: 8, al: 'r', c: GREY });
  });
  return { w: PW, h: PH, file: safeName(`result list ${cls}`, 'result-list'), pages };
}
