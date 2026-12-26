/** Question papers: the data, the sets with mixed order, sums of marks, and pasted text turned into questions. */
import { rng } from '../documents/_docs-draw';
import { list, num, one, str } from './_exampack-store';

export type Kind = 'mcq' | 'fill' | 'tf' | 'match' | 'short' | 'long';
export const KINDS: Kind[] = ['mcq', 'fill', 'tf', 'match', 'short', 'long'];
export type Lang = 'en' | 'hi' | 'both';
export interface Q {
  id: string;
  k: Kind;
  t: string;
  /** Second language, only used when the paper has both. */
  t2: string;
  marks: number;
  opts: string[];
  opts2: string[];
  /** Options side by side: 0 = automatic. */
  cols: 0 | 1 | 2 | 4;
  /** MCQ: number of the right option as text; true or false: T / F; otherwise words. */
  ans: string;
  /** Match the columns: the right pairs. The paper prints the second column in mixed order. */
  left: string[];
  right: string[];
  or: string;
  or2: string;
  img: string;
  /** Width of the picture in percent of the column. */
  iw: number;
  /** Ruled lines for the answer. */
  lines: number;
}
export interface Section {
  id: string;
  title: string;
  note: string;
  /** Questions to answer, 0 = all. */
  any: number;
  qs: Q[];
}
export interface Paper {
  id: string;
  school: string;
  logo: string;
  exam: string;
  cls: string;
  subject: string;
  time: string;
  date: string;
  /** 0 = not given. */
  max: number;
  lang: Lang;
  rules: string;
  secs: Section[];
  paper: 'a4' | 'letter' | 'legal';
  cols: 1 | 2;
  z: number;
  font: 'sans' | 'serif';
  opt: 'a' | 'A' | '1' | 'k';
  num: 'all' | 'sec';
  rollBox: boolean;
  sets: number;
  mixQ: boolean;
  mixO: boolean;
}
export const uid = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e8).toString(36)}`;
export const newQ = (k: Kind, marks = k === 'long' ? 5 : k === 'short' ? 2 : k === 'match' ? 5 : 1): Q => ({
  id: uid(), k, t: '', t2: '', marks, opts: k === 'mcq' ? ['', '', '', ''] : [], opts2: [], cols: 0, ans: '', left: k === 'match' ? ['', '', '', ''] : [], right: k === 'match' ? ['', '', '', ''] : [], or: '', or2: '', img: '', iw: 50, lines: 0,
});
export const newSection = (title: string): Section => ({ id: uid(), title, note: '', any: 0, qs: [] });
export const newPaper = (lang: Lang = 'en'): Paper => ({
  id: uid(), school: '', logo: '', exam: '', cls: '', subject: '', time: '', date: '', max: 0, lang, rules: '', secs: [newSection(lang === 'hi' ? 'खण्ड अ' : 'Section A')],
  paper: 'a4', cols: 1, z: 11, font: 'serif', opt: 'a', num: 'all', rollBox: true, sets: 1, mixQ: true, mixO: true,
});
const strs = (v: unknown, n: number) => list(v).slice(0, n).map((x) => str(x, 2000));
export function cleanPaper(x: any): Paper {
  const d = newPaper(one(x?.lang, ['en', 'hi', 'both'] as const, 'en'));
  const seen = new Set<string>();
  const id = (v: unknown) => {
    const s = str(v, 40);
    const ok = s && !seen.has(s) ? s : uid();
    seen.add(ok);
    return ok;
  };
  const secs = list(x?.secs).slice(0, 30).map((s): Section => ({
    id: id(s?.id), title: str(s?.title, 200), note: str(s?.note, 1000), any: Math.round(num(s?.any, 0, 200, 0)),
    qs: list(s?.qs).slice(0, 300).filter((q) => KINDS.includes(q?.k)).map((q): Q => ({
      id: id(q.id), k: q.k, t: str(q.t, 6000), t2: str(q.t2, 6000), marks: num(q.marks, 0, 1000, 1), opts: strs(q.opts, 6), opts2: strs(q.opts2, 6), cols: one(q.cols, [0, 1, 2, 4] as const, 0), ans: str(q.ans, 3000),
      left: strs(q.left, 15), right: strs(q.right, 15), or: str(q.or, 6000), or2: str(q.or2, 6000), img: /^data:image\//.test(q.img) ? q.img : '', iw: num(q.iw, 10, 100, 50), lines: Math.round(num(q.lines, 0, 40, 0)),
    })),
  }));
  return {
    ...d, id: id(x?.id), school: str(x?.school, 200), logo: /^data:image\//.test(x?.logo) ? x.logo : '', exam: str(x?.exam, 200), cls: str(x?.cls, 80), subject: str(x?.subject, 120), time: str(x?.time, 80), date: str(x?.date, 60), max: num(x?.max, 0, 10000, 0),
    rules: str(x?.rules, 5000), secs: secs.length ? secs : d.secs, paper: one(x?.paper, ['a4', 'letter', 'legal'] as const, 'a4'), cols: one(x?.cols, [1, 2] as const, 1), z: num(x?.z, 8, 16, 11), font: one(x?.font, ['sans', 'serif'] as const, 'serif'),
    opt: one(x?.opt, ['a', 'A', '1', 'k'] as const, 'a'), num: one(x?.num, ['all', 'sec'] as const, 'all'), rollBox: x?.rollBox !== false, sets: Math.round(num(x?.sets, 1, 4, 1)), mixQ: x?.mixQ !== false, mixO: x?.mixO !== false,
  };
}

// ---------------------------------------------------------------------------
// Marks
// ---------------------------------------------------------------------------
const r2 = (n: number) => Math.round(n * 100) / 100;
export function sectionMarks(s: Section): { sum: number; same: number | null; count: number } {
  const count = s.any && s.any < s.qs.length ? s.any : s.qs.length;
  const same = s.qs.length && s.qs.every((q) => q.marks === s.qs[0].marks) ? s.qs[0].marks : null;
  // "Attempt any": when marks differ, the best paid questions are the most a pupil can get.
  const m = s.qs.map((q) => q.marks).sort((a, b) => b - a).slice(0, count);
  return { sum: r2(m.reduce((a, b) => a + b, 0)), same, count };
}
export const paperMarks = (p: Paper) => r2(p.secs.reduce((n, s) => n + sectionMarks(s).sum, 0));

// ---------------------------------------------------------------------------
// Sets
// ---------------------------------------------------------------------------
export interface Item {
  q: Q;
  n: number;
  /** Order in which the options are printed. */
  opts: number[];
  /** Order in which the second column is printed. */
  right: number[];
}
export interface Arranged {
  s: Section;
  items: Item[];
}
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
function shuffled(n: number, seed: number): number[] {
  const r = rng(seed);
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** Never the order it came in, when there is another one. */
function mixed(n: number, seed: number): number[] {
  for (let k = 0; k < 20; k++) {
    const a = shuffled(n, seed + k * 977);
    if (n < 2 || a.some((x, i) => x !== i)) return a;
  }
  return shuffled(n, seed);
}
/** Options such as "both (a) and (b)" name other options, so the order must stay. */
const NAMES = /\bboth\b|\(?\b[a-dA-D]\)?\s*(?:and|&|or|और|तथा|व)\s*\(?[a-dA-D]\b|\b[1-4]\s*(?:and|&|और|तथा)\s*[1-4]\b|\((?:[a-dA-D]|[कखगघ])\)|(?:^|\s)[कखगघअबसद]\)?\s*(?:और|तथा|एवं|व|या)\s*\(?[कखगघअबसद](?=$|[\s),।])/;
const LAST = /(?:all|none|any|neither) (?:of|the)|of the(?:se| above)|उपर्युक्त|उपरोक्त|इनमें से|इनमे से|ये सभी|सभी$|कोई नहीं|^(?:none|neither|all|both|दोनों)[.।]?$/i;
export function optionOrder(opts: string[], seed: number): number[] {
  const same = opts.map((_, i) => i);
  if (opts.some((o) => NAMES.test(o))) return same;
  const free = same.filter((i) => !LAST.test(opts[i]));
  const mix = mixed(free.length, seed).map((i) => free[i]);
  let k = 0;
  return same.map((i) => (free.includes(i) ? mix[k++] : i));
}
/** Set 0 keeps the order of the teacher; the second column of "match" is always mixed. */
export function arrange(p: Paper, set: number): Arranged[] {
  let n = 0;
  return p.secs.map((s, si) => {
    let order = s.qs.map((_, i) => i);
    if (set && p.mixQ) {
      // Only questions of one kind that stand together change places.
      const out: number[] = [];
      for (let i = 0; i < order.length; ) {
        let j = i;
        while (j < order.length && s.qs[j].k === s.qs[i].k && s.qs[j].marks === s.qs[i].marks) j++;
        out.push(...mixed(j - i, hash(s.id) + set * 7919 + si).map((x) => x + i));
        i = j;
      }
      order = out;
    }
    if (p.num === 'sec') n = 0;
    return {
      s,
      items: order.map((i) => {
        const q = s.qs[i];
        const seed = hash(q.id) + set * 104729;
        return { q, n: ++n, opts: set && p.mixO ? optionOrder(q.opts, seed) : q.opts.map((_, j) => j), right: q.k === 'match' ? mixed(q.right.length, seed + 13) : [] };
      }),
    };
  });
}
export const OPT: Record<Paper['opt'], string[]> = { a: ['a', 'b', 'c', 'd', 'e', 'f'], A: ['A', 'B', 'C', 'D', 'E', 'F'], 1: ['1', '2', '3', '4', '5', '6'], k: ['क', 'ख', 'ग', 'घ', 'ङ', 'च'] };
export const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv'];
/** The answer of one printed question; '' when none was given. */
export function answerOf(p: Paper, it: Item): string {
  const { q } = it;
  if (q.k === 'mcq') {
    const i = q.ans === '' ? -1 : it.opts.indexOf(Number(q.ans));
    return i < 0 ? '' : OPT[p.opt][i];
  }
  if (q.k === 'tf') {
    const say = { en: ['True', 'False'], hi: ['सत्य', 'असत्य'], both: ['True / सत्य', 'False / असत्य'] }[p.lang];
    return q.ans === 'T' ? say[0] : q.ans === 'F' ? say[1] : '';
  }
  if (q.k === 'match') return q.left.map((l, i) => (l.trim() || q.right[i]?.trim() ? `${ROMAN[i]}-${OPT[p.opt === '1' ? 'a' : p.opt][it.right.indexOf(i)] ?? it.right.indexOf(i) + 1}` : '')).filter(Boolean).join(', ');
  return q.ans.trim();
}

// ---------------------------------------------------------------------------
// Pasted text
// ---------------------------------------------------------------------------
const NUMS: Record<string, string> = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
const OPTL = '(?:[a-eA-E]|[1-4]|[कखगघङ]|[अबसद]|i{1,3}|iv)';
const toIndex = (s: string): number => {
  const x = s.trim();
  for (const set of ['abcde', '12345', 'कखगघङ', 'अबसद']) {
    const i = set.indexOf(x.toLowerCase());
    if (i >= 0 && x.length === 1) return i;
  }
  return ['i', 'ii', 'iii', 'iv'].indexOf(x.toLowerCase());
};
export function parseQuestions(text: string): { secs: { title: string; qs: Q[] }[]; count: number } {
  const secs: { title: string; qs: Q[] }[] = [{ title: '', qs: [] }];
  let q: Q | null = null;
  let where: 'q' | 'opt' | 'or' | 'ans' = 'q';
  let pairs = false;
  const done = () => {
    if (!q) return;
    q.t = q.t.trim();
    q.or = q.or.trim();
    // Marks at the end: [2], (2 marks), (2 अंक)
    const m = /\s*(?:\[\s*(\d+(?:\.\d+)?)\s*(?:marks?|m|अंक)?\s*\]|\(\s*(\d+(?:\.\d+)?)\s*(?:marks?|m|अंक)\s*\))\s*$/i;
    for (const k of ['t', 'or'] as const) {
      const hit = m.exec(q[k]);
      if (hit) (q.marks = Number(hit[1] ?? hit[2])), (q[k] = q[k].slice(0, hit.index).trim());
    }
    // "What is pH? (2)"
    const bare = /([?.।])\s*\((\d{1,2})\)$/.exec(q.t);
    if (bare && q.marks === 1 && Number(bare[2])) (q.marks = Number(bare[2])), (q.t = q.t.slice(0, bare.index + 1));
    const marked = q.marks !== 1;
    const tf = /\s*[([]?\s*(?:true\s*(?:\/|or)\s*false|t\s*\/\s*f|सत्य\s*(?:\/|या)\s*असत्य|सही\s*(?:\/|या)\s*गलत)\s*[)\]]?\s*[.?।]?\s*$/i;
    q.opts = q.opts.map((o) => o.trim());
    if (q.left.length >= 2) q.k = 'match';
    else if (q.opts.length >= 2) q.k = 'mcq';
    else if (/^(t|f|true|false|सत्य|असत्य|सही|गलत)\.?$/i.test(q.ans.trim()) || tf.test(q.t)) {
      q.k = 'tf';
      q.t = q.t.replace(tf, '').trim();
      const a = q.ans.trim().toLowerCase();
      q.ans = /^(t|true|सत्य|सही)/.test(a) ? 'T' : /^(f|false|असत्य|गलत)/.test(a) ? 'F' : '';
    } else if (/_{2,}|\.{5,}|…{2,}/.test(q.t)) q.k = 'fill';
    else q.k = marked && q.marks >= 4 ? 'long' : 'short';
    if (q.k === 'mcq') {
      q.ans = q.ans.trim().replace(/^(?:options?|विकल्प)\s*[-:]?\s*/i, '');
      const a = q.ans.trim().replace(/^[([]|[)\].]+$/g, '');
      let i = toIndex(a);
      if (i < 0) i = toIndex(/^[([]?([^\s)\].]+)[)\].]/.exec(q.ans.trim())?.[1] ?? '');
      if (i < 0) i = q.opts.findIndex((o) => o.toLowerCase() === q!.ans.trim().toLowerCase());
      q.ans = i >= 0 && i < q.opts.length ? String(i) : '';
    } else if (q.k !== 'tf') q.ans = q.ans.trim();
    if (!marked && q.k === 'short') q.marks = 2;
    if (!marked && q.k === 'match') q.marks = q.left.length;
    if (q.t || q.opts.length || q.left.length) secs[secs.length - 1].qs.push(q);
    q = null;
    pairs = false;
  };
  const start = (t: string) => {
    done();
    q = newQ('short', 1);
    q.t = t;
    q.opts = [];
    where = 'q';
  };
  const optSplit = new RegExp(`(?:^|\\s+)(?:\\((${OPTL})\\)|(${OPTL})[).])\\s*`, 'g');
  /** "(a) x (b) y": the pieces, or null when the line has no options in order. */
  const options = (line: string, from: number): { head: string; opts: string[] } | null => {
    const hits = [...line.matchAll(optSplit)].map((m) => ({ i: m.index!, end: m.index! + m[0].length, n: toIndex(m[1] ?? m[2]) }));
    let want = from;
    const use: typeof hits = [];
    for (const x of hits) if (x.n === want) (use.push(x), want++);
    if (!use.length || (from === 0 && use[0].n !== 0)) return null;
    return { head: line.slice(0, use[0].i).trim(), opts: use.map((x, k) => line.slice(x.end, use[k + 1]?.i ?? line.length).trim()) };
  };
  const HEAD = /^(?:(?:q(?:uestion|ues)?\s*\.?\s*(?:no\.?)?\s*|प्रश्न\s*(?:संख्या)?\s*|प्र\.?\s*)(\d{1,3})(?:\s*[.):\-–]\s*|\s+)|(\d{1,3})\s*[.):\-–]\s*)(.*)$/i;
  // "... d) 6 Answer: B" or "(Ans: b)" at the end of a line is a line of its own.
  const rows = text.replace(/\r/g, '').split('\n').flatMap((l) => {
    const m = /^(.*\S)\s*[\s([](?:Ans|ANS|Answer|ANSWER|Correct [Aa]nswer|Key|उत्तर|सही उत्तर)\s*[.:=\-–]+\s*(\S.*?)[)\]]?\s*$/.exec(l);
    return m && !/(?:^|\s)(?:the|सही)$/i.test(m[1]) ? [m[1], `Ans: ${m[2]}`] : [l];
  });
  const digits = (l: string) => l.replace(/[०-९]/g, (c) => NUMS[c]);
  const numbered = rows.some((l) => HEAD.test(digits(l.trim())));
  for (const raw of rows) {
    const line = raw.replace(/\u00a0/g, ' ').trim();
    if (!line) continue;
    const plainNum = digits(line);
    const sec = /^(?:section|part|खण्ड|खंड|भाग)\s*[-–:]?\s*(?:[A-Za-z0-9अ-ह]{1,3})\b.{0,80}$/i.test(line) || /^(?:खण्ड|खंड|भाग)[\s-–]+[अ-ह]\s*(?:$|[:(-])/.test(line);
    if (sec && !/[?।]$/.test(line)) {
      done();
      if (secs[secs.length - 1].qs.length || secs[secs.length - 1].title) secs.push({ title: line, qs: [] });
      else secs[secs.length - 1].title = line;
      continue;
    }
    const ans = /^(?:ans(?:wer)?|correct answer|key|उत्तर|सही उत्तर|उ)\s*[.:=\-–)]+\s*(.*)$/i.exec(line) ?? /^(?:ans(?:wer)?|उत्तर)\s+(\(?[a-f1-6कखगघ]\)?|true|false|t|सत्य|असत्य|सही|गलत)\s*$/i.exec(line);
    if (ans && q) {
      (q as Q).ans = ans[1];
      where = 'ans';
      continue;
    }
    if (/^[([]?\s*(?:or|अथवा)\s*[)\]]?$/i.test(line) && q) {
      where = 'or';
      continue;
    }
    const hit = HEAD.exec(plainNum);
    const head = hit && [hit[0], hit[1] ?? hit[2], hit[3]];
    const cur = q as Q | null;
    // "1. Delhi - Red Fort" lines under a "match" question are pairs, not new questions.
    const isMatch = cur && /match|मिलान|सुमेलित|मिलाइए|जोड़े/i.test(cur.t);
    const pair = cur && isMatch ? /^(?:\(?(?:\d{1,2}|[a-hA-H]|[कखगघङअबसद])[.)]\s*)?(.+?)\s*(?:\t+|\s[-–—=:|]+\s|\s{3,})\s*(?:\(?(?:\d{1,2}|[a-hA-H]|[कखगघङअबसद])[.)]\s*)?(.+)$/.exec(raw.trim()) : null;
    if (pair && cur && (pairs || !head || Number(head[1]) === cur.left.length + 1)) {
      if (!/^column|^स्तम्भ|^स्तंभ|^कॉलम/i.test(line)) {
        cur.left.push(pair[1].trim());
        cur.right.push(pair[2].trim());
      }
      pairs = true;
      continue;
    }
    if (head) {
      const whole = line.slice(line.length - head[2].length);
      const o = options(whole, 0);
      // "Define (a) force and (b) work" is one question, not two options.
      if (o && o.opts.length >= 3) {
        start(o.head);
        (q as Q | null)!.opts = o.opts;
        where = 'opt';
      } else start(whole);
      continue;
    }
    if (cur) {
      const o = options(line, cur.opts.length);
      if (o && (o.opts.length >= 2 || !o.head) && where !== 'ans') {
        if (o.head) cur.t += (cur.t ? '\n' : '') + o.head;
        cur.opts.push(...o.opts);
        where = 'opt';
        continue;
      }
      // Without any numbers every finished sentence is a question.
      if (!numbered && where !== 'or' && (where === 'ans' || cur.opts.length || /[?।.!]$/.test(cur.t))) {
        start(line);
        continue;
      }
      if (where === 'or') cur.or += (cur.or ? '\n' : '') + line;
      else if (where === 'opt' && cur.opts.length) cur.opts[cur.opts.length - 1] += ' ' + line;
      else if (where === 'ans') cur.ans += '\n' + line;
      else cur.t += '\n' + line;
      continue;
    }
    start(line);
  }
  done();
  const out = secs.filter((s) => s.qs.length);
  return { secs: out, count: out.reduce((n, s) => n + s.qs.length, 0) };
}
