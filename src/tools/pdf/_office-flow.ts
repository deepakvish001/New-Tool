/** Turns what stands on a page into paragraphs, lists, tables and pictures in reading order. */
import { area, inside, join, meet, touches, wordBox, type Box, type Fill, type PageData, type Rule, type Word } from './_office-read';
import { cellBox, chunks, lineOf, median, meetsMost, longRules, openTables, ruledTables, ruleOf, stacked, textColumns, toLines, type Cell, type Line, type Table } from './_office-tables';

export interface Run {
  t: string;
  font: string;
  size: number;
  bold: boolean;
  italic: boolean;
  color: string;
  under?: boolean;
  strike?: boolean;
  up?: 'superscript' | 'subscript';
  link?: string;
  shade?: string;
  rtl?: boolean;
}
export interface Para {
  kind: 'p';
  runs: Run[];
  align: 'left' | 'right' | 'center' | 'both';
  /** Left edge of the text, of its first line, and the space on the right, all as page coordinates. */
  left: number;
  first: number;
  right: number;
  y0: number;
  y1: number;
  /** Baselines of the first and the last line. */
  b0: number;
  b1: number;
  size: number;
  /** Distance between lines; 0 when there is only one. */
  pitch: number;
  lines: number;
  before: number;
  heading?: number;
  /** "•" or the parts of a number such as "(3)". */
  mark?: { text: string; style?: string; n?: number; run: Run };
  tabs?: { at: number; right: boolean; dots?: boolean }[];
  shade?: string;
  line?: { w: number; color: string };
}
export interface Pic extends Box {
  kind: 'pic';
  /** in: a place of its own in the text. float: text stands beside it. behind: text stands on it. */
  how: 'in' | 'float' | 'behind';
  /** Reaches into the page margin: it keeps its place on the page and text does not flow around it. */
  loose?: boolean;
  /** Words in the picture are part of it. */
  withText: boolean;
  px: number;
  before: number;
  data?: { bytes: Uint8Array; ext: 'png' | 'jpeg' };
}
export interface TableBlock extends Box {
  kind: 'table';
  t: Table;
  content: Map<Cell, Block[]>;
  before: number;
}
export type Block = Para | Pic | TableBlock;
export interface Column {
  x0: number;
  x1: number;
  blocks: Block[];
}
export interface Part {
  y0: number;
  y1: number;
  cols: Column[];
}
export interface PageFlow {
  data: PageData;
  parts: Part[];
  floats: Pic[];
  scan: boolean;
}

/** Stands for the page number in a header or footer. */
export const PAGE_MARK = '\uE000';
/** Line height of the fonts Word will use, as a part of the size. The Hindi font is taller. */
export const natural = (p: Para) => (p.runs.some((r) => /[\u0900-\u0DFF]/.test(r.t)) ? 1.33 : 1.15);

const luma = (c: string) => 0.3 * parseInt(c.slice(1, 3), 16) + 0.59 * parseInt(c.slice(3, 5), 16) + 0.11 * parseInt(c.slice(5, 7), 16);
/** Hindi fonts from before Unicode: the file holds Latin letters that only look like Hindi. */
export const OLD_HINDI = /kruti|devlys|dev ?lys|chanakya|walkman|shusha|shivaji|aarti|agra|bharatvani|aps-?(c-)?d|shree-?dev|shreelipi|yogesh|marathi-?(kanak|lekhani|sharada|vakra|tirkas)|kundli|narad|naidunia|webdunia|jagran|dv-?tt|dvb?w?-?tt|4c ?gandhi|susha|amar ujala|hemant/i;
export const allRuns = (blocks: Block[], cb: (r: Run, p: Para) => void) => {
  for (const b of blocks)
    if (b.kind === 'p') {
      if (b.mark) cb(b.mark.run, b);
      b.runs.forEach((r) => cb(r, b));
    } else if (b.kind === 'table') for (const l of b.content.values()) allRuns(l, cb);
};

// ---------------------------------------------------------------------------
// Lines to paragraphs
// ---------------------------------------------------------------------------
const BULLET = /^[•●▪■◦○‣⁃∙·➢➤►▶✓✔❖◆♦\uF0B7\uF0A7\uF0D8\uF0FC\uF076\uF0E8§o*–—-]$/;
const NUMBER = /^(\(?)(\d{1,3}|[a-z]|[A-Z]|[ivx]{1,5}|[IVX]{1,5})([.)])$/;
const romans = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi', 'xvii', 'xviii', 'xix', 'xx'];

const runOf = (w: Word, t = w.t): Run => ({ t, font: w.font, size: w.size, bold: w.bold, italic: w.italic, color: w.color || '#000000', under: w.under, strike: w.strike, up: w.up, link: w.link, rtl: w.rtl });
const alike = (a: Run, b: Run) => a.t !== PAGE_MARK && b.t !== PAGE_MARK && a.font === b.font && Math.abs(a.size - b.size) < 0.3 && a.bold === b.bold && a.italic === b.italic && a.color === b.color && a.under === b.under && a.strike === b.strike && a.up === b.up && a.link === b.link && a.shade === b.shade && a.rtl === b.rtl;

/** Words of the whole file, to decide whether "exam-" + "ple" lost a hyphen or only a line. */
export class Lexicon {
  private seen = new Set<string>();
  add(words: Word[]) {
    for (const w of words) this.seen.add(w.t.toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''));
  }
  glued(a: string, b: string): boolean {
    const l = a.toLowerCase().replace(/^[^\p{L}]+/u, '');
    const r = b.toLowerCase().replace(/[^\p{L}-]+$/u, '');
    if (this.seen.has(l + r)) return false;
    return !this.seen.has(l.slice(0, -1) + r) && (/^(non|self|well|co|ex|semi|anti|pre|post|half|all|e|x)-$/.test(l) || l.slice(0, -1).includes('-'));
  }
}

export interface ParaOpts {
  /** Edges for finding centred and right-aligned text. */
  l: number;
  r: number;
  /** Where lines wrap. */
  edge: number;
  lex: Lexicon;
  cell?: boolean;
  /** Lines of this column break in the middle of words, so they join without a space. */
  broken?: boolean;
  align?: Para['align'];
}

const firstWidth = (l: Line) => {
  const w = [...l.words];
  let x = w[0].x1;
  for (let i = 1; i < w.length && w[i].glue; i++) x = w[i].x1;
  return Math.abs(x - w[0].x0);
};

/** The number at the end of a line of dots, as in a table of contents: which words are dots, and where the number is. */
function dotted(l: Line): { words: Word[]; at: number } | null {
  if (l.words[0].rtl) return null;
  const words: Word[] = [];
  let at = -1;
  let dots = 0;
  for (const w of l.words) {
    const m = /^(.*?)([.…·]*)([^.…·]*)$/.exec(w.t)!;
    const more = m[2].replace(/…/g, '...').length;
    const pure = !m[1] && !m[3];
    if (at >= 0 && more > 3) return null;
    if (at < 0 && (pure || more > 3)) {
      const each = (w.x1 - w.x0) / w.t.length;
      if (m[1]) dots = 0;
      dots += more;
      if (m[1]) words.push({ ...w, t: m[1], x1: w.x0 + each * m[1].length });
      if (pure) words.push(w);
      if (m[3]) {
        if (dots < 4) return null;
        at = words.length;
        words.push({ ...w, t: m[3], x0: w.x1 - each * m[3].length, glue: false });
      }
      continue;
    }
    if (at < 0 && dots >= 4) at = words.length;
    else if (at < 0) dots = 0;
    words.push(w);
  }
  if (at < 1 || !/^[\divxlcIVXLC\u0966-\u096F -]{1,9}$/.test(words.slice(at).map((w) => w.t).join(' '))) return null;
  const text = words.slice(0, at);
  while (text.length && /^[.…·]+$/.test(text[text.length - 1].t)) text.pop();
  return text.length ? { words: [...text, ...words.slice(at)], at: text.length } : null;
}
const MONO = /courier|mono|consol/i;
const typed = (l: Line) => l.words.every((w) => MONO.test(w.font));

export function paragraphs(lines: Line[], o: ParaOpts): Para[] {
  const out: Para[] = [];
  const steps = new Map<number, number[]>();
  lines.forEach((l, i) => {
    const p = lines[i - 1];
    if (p && Math.abs(p.size - l.size) < 0.6) steps.set(Math.round(l.size), [...(steps.get(Math.round(l.size)) ?? []), l.y - p.y]);
  });
  const usual = (size: number) => {
    const s = (steps.get(Math.round(size)) ?? []).filter((d) => d > size * 0.8 && d < size * 2.6).sort((a, b) => a - b);
    return s.length ? s[Math.floor(s.length * 0.3)] : size * 1.3;
  };
  const bold = (l: Line) => l.words.every((w) => w.bold);
  const markOf = (l: Line): { n: number; text: string; bullet: boolean } | null => {
    if (l.words[0].rtl) return null;
    const a = l.words[0];
    const next = l.words[1];
    if (!next) return null;
    const bullet = BULLET.test(a.t) && (!/^[o*–—§-]$/.test(a.t) || next.x0 - a.x1 > l.size * 0.45 || a.t === '*');
    if (bullet) return { n: 1, text: a.t, bullet: true };
    if (NUMBER.test(a.t) && !next.glue) return { n: 1, text: a.t, bullet: false };
    // "1" and "." can be two pieces.
    if (next.glue && l.words[2] && !l.words[2].glue && NUMBER.test(a.t + next.t)) return { n: 2, text: a.t + next.t, bullet: false };
    return null;
  };
  // Is this line one of several that wrap at the same place?
  const edgeAt = (i: number): number => {
    const l = lines[i];
    const near: Line[] = [l];
    for (const d of [-1, 1])
      for (let k = i + d; lines[k] && near.length < 14 && Math.abs(lines[k].size - l.size) < 0.6 && Math.abs(lines[k].y - lines[k - d].y) < usual(l.size) * 1.35 + 1; k += d) near.push(lines[k]);
    if (near.length < 4 || near.reduce((n, q) => n + q.words.length, 0) < near.length * 3) return o.edge;
    const m = Math.max(...near.map((n) => n.x1));
    return near.filter((n) => m - n.x1 < l.size * 4).length >= Math.max(3, near.length * 0.5) ? Math.min(m, o.edge) : o.edge;
  };
  const middle = (l: Line) => Math.abs((l.x0 + l.x1) / 2 - (o.l + o.r) / 2) < Math.max(2.5, (o.r - o.l) * 0.012) && l.x0 - o.l > l.size * 1.2 && o.r - l.x1 > l.size * 1.2;

  // Lines that mostly end early are lines on purpose (a poem, a list, an address), also the few long ones.
  const early = lines.map((l, i) => (lines[i + 1] ? edgeAt(i) - l.x1 > firstWidth(lines[i + 1]) + l.size * 0.45 : false));
  const onPurpose = (i: number) => {
    const from = Math.max(0, i - 8);
    const near = early.slice(from, i + 8).filter((_, k) => Math.abs(lines[from + k].size - lines[i].size) < 0.6);
    return near.length > 5 && near.filter(Boolean).length > near.length * 0.58;
  };

  const groups: { ls: Line[]; mark: ReturnType<typeof markOf> }[] = [];
  lines.forEach((l, i) => {
    const g = groups[groups.length - 1];
    const p = lines[i - 1];
    const m = markOf(l);
    let cut = !g;
    if (g && p) {
      const step = l.y - p.y;
      const pitch = g.ls.length > 1 ? (p.y - g.ls[0].y) / (g.ls.length - 1) : usual(l.size);
      const both = middle(l) && middle(p);
      const flush = !both && Math.abs(p.x1 - l.x1) < 1.5 && o.r - p.x1 < 3 && Math.abs(p.x0 - l.x0) > l.size * 1.5 && Math.min(p.x0, l.x0) - o.l > (o.r - o.l) * 0.2;
      // Lines of a program stand alone; a typed letter reaches the margin.
      const edge = typed(p) && typed(l) ? o.edge : edgeAt(i - 1);
      const room = both || flush ? o.r - o.l - (p.x1 - p.x0) : p.words[0].rtl ? p.x0 - o.l : edge - p.x1;
      // A line that nearly fills its width and stops in the middle of a sentence goes on.
      const full = (p.x1 - g.ls[0].x0) / Math.max(1, edge - g.ls[0].x0);
      const ends = /[.:;!?।]["'”’)]*$/.test(p.words[p.words.length - 1].t);
      const goesOn = !both && !flush && !ends && p.words.length > 3 && (/^\p{Ll}/u.test(l.words[0].t) && !OLD_HINDI.test(l.words[0].font) ? full > 0.8 : /^[\u0900-\u0DFF]/.test(l.words[0].t) && full > 0.93);
      const margin = g.ls.length > 1 ? g.ls[1].x0 : g.mark ? g.ls[0].words[g.mark.n].x0 : null;
      cut =
        !!m ||
        (!o.cell && !!dotted(p)) ||
        (!o.cell && !goesOn && (stacked(p, l) || onPurpose(i - 1))) ||
        Math.abs(l.size - p.size) > 0.12 * Math.max(l.size, p.size) ||
        step > Math.max(pitch * 1.28, pitch + 1.2) ||
        step < 0 ||
        (room > firstWidth(l) + l.size * 0.45 && !goesOn) ||
        (bold(p) && !bold(l) && g.ls.every(bold) && !(o.cell && p.words.length < 2)) ||
        (!bold(p) && bold(l) && !g.ls.some(bold) && l.words.length > 2) ||
        both !== (middle(l) && middle(g.ls[0])) ||
        chunks(p, 2.4).length > 1 ||
        chunks(l, 2.4).length > (m ? 2 : 1) ||
        (!both && margin !== null && !l.words[0].rtl && l.x0 - margin > l.size * 0.8 && Math.abs(l.x1 - p.x1) > l.size * 0.3 + (g.ls.length < 2 ? 0 : 1e9)) ||
        (!both && margin !== null && !l.words[0].rtl && l.x0 - margin > l.size * 0.8 && g.ls.length > 1) ||
        (!both && !l.words[0].rtl && Math.abs(l.x0 - p.x0) > l.size * 5 && !(g.mark && g.ls.length === 1));
    }
    if (cut) groups.push({ ls: [l], mark: m });
    else g.ls.push(l);
  });

  for (const { ls, mark } of groups) {
    const one = ls.length === 1;
    const start = mark?.n ?? 0;
    const runs: Run[] = [];
    const put = (r: Run, space: string) => {
      const e = runs[runs.length - 1];
      if (e && alike(e, r)) e.t += space + r.t;
      else {
        if (space && e) {
          // The space goes to the plainer side, so that underlining does not run on.
          if (e.under || e.link || e.t === PAGE_MARK) r.t = space + r.t;
          else e.t += space;
        }
        runs.push(r);
      }
    };
    let tabs: Para['tabs'];
    ls.forEach((l, i) => {
      const toc = one && !o.cell ? dotted({ ...l, words: l.words.slice(start) }) : null;
      const ws = toc ? toc.words : i ? l.words : l.words.slice(start);
      let end = -1;
      ws.forEach((w, k) => {
        let sp = '';
        if (k) {
          sp = w.glue ? '' : ' ';
          if (toc && k === toc.at) {
            sp = '\t';
            (tabs ??= []).push({ at: ws[ws.length - 1].x1, right: true, dots: true });
          } else if (one && !w.rtl && !toc && w.x0 - end > l.size * 2.4) {
            sp = '\t';
            const rest = ws.slice(k);
            const stop = rest.findIndex((q, z) => z && q.x0 - rest[z - 1].x1 > l.size * 2.4);
            const x1 = (stop < 0 ? rest[rest.length - 1] : rest[stop - 1]).x1;
            const right = stop < 0 && o.r - x1 < l.size * 1.5;
            (tabs ??= []).push({ at: right ? Math.max(x1, o.r - 0.5) : w.x0, right });
          }
        } else if (i) {
          const prev = ls[i - 1].words[ls[i - 1].words.length - 1];
          const e = runs[runs.length - 1];
          sp = ' ';
          if (/\p{L}[-\u2010]$/u.test(prev.t) && /^\p{Ll}/u.test(w.t)) {
            sp = '';
            if (!o.lex.glued(prev.t, w.t)) e.t = e.t.replace(/[-\u2010]$/, '');
          } else if (o.broken) sp = '';
          else if (o.cell && /[-/@_]$/.test(prev.t) && prev.t.length > 3 && /^\w/.test(w.t)) sp = '';
          else if (o.cell && prev.t.length >= 10 && /[\d/_]/.test(prev.t) && /^\w/.test(w.t) && !(/\d$/.test(prev.t) && /^[A-Za-z]/.test(w.t)) && o.edge - prev.x1 < prev.size * 0.55) sp = '';
        }
        end = w.x1;
        put(runOf(w), sp);
      });
    });
    // Alignment
    const body = ls[start && one ? 0 : Math.min(1, ls.length - 1)];
    const x0 = Math.min(...ls.map((l) => l.x0));
    const x1 = Math.max(...ls.map((l) => l.x1));
    let align: Para['align'] = 'left';
    if (o.align) align = o.align;
    else if (!mark && !tabs) {
      const mids = ls.map((l) => (l.x0 + l.x1) / 2);
      if (ls.every(middle)) align = 'center';
      else if (one && x0 - o.l > (o.r - o.l) * (o.cell ? 0.12 : 0.3) && o.r - x1 < (o.cell ? Math.min((x0 - o.l) * 0.7, 14) : 3)) align = 'right';
      else if (!one && ls.every((l) => o.r - l.x1 < 3) && Math.max(...ls.map((l) => l.x0)) - x0 > ls[0].size * 2 && x0 - o.l > (o.r - o.l) * 0.2) align = 'right';
      else if (ls.length > 2 && Math.max(...mids) - Math.min(...mids) < 2 && Math.max(...ls.map((l) => l.x0)) - x0 > 4) align = 'center';
    }
    if (align === 'left' && ls.length > 2 && ls.slice(0, -1).every((l) => x1 - l.x1 < 1.6) && ls.slice(1, -1).every((l) => l.words.length > 2)) align = 'both';
    if (align === 'left' && ls.length === 2 && !o.cell && Math.abs(o.edge - ls[0].x1) < 1.2 && ls[0].words.length > 5) align = 'both';
    const left = mark ? ls[0].words[start].x0 : align === 'center' || align === 'right' ? o.l : body.x0;
    const p: Para = {
      kind: 'p',
      runs,
      align,
      left,
      first: mark || align === 'center' || align === 'right' ? left : ls[0].x0,
      right: align === 'left' || align === 'center' ? o.r : x1,
      y0: ls[0].y0,
      y1: ls[ls.length - 1].y1,
      b0: ls[0].y,
      b1: ls[ls.length - 1].y,
      size: ls[0].size,
      pitch: one ? 0 : (ls[ls.length - 1].y - ls[0].y) / (ls.length - 1),
      lines: ls.length,
      before: 0,
      tabs,
    };
    if (mark) {
      const run = runOf(ls[0].words[0], mark.text);
      p.first = ls[0].words[0].x0;
      p.mark = { text: mark.text, run };
      const n = mark.bullet ? null : NUMBER.exec(mark.text);
      if (n) p.mark.style = (n[1] ? '(' : '') + '%' + n[3];
    }
    out.push(p);
  }
  numbers(out);
  return out;
}

/** Numbered lines that count up are a list. A number that stands alone stays text. */
function numbers(ps: Para[]) {
  const plain = (p: Para) => {
    const m = p.mark!;
    p.runs = [{ ...m.run, t: m.text + (p.left - p.first > p.size * 2.4 || p.lines > 1 ? '\t' : ' ') }, ...p.runs];
    if (p.lines > 1 || p.left - p.first > p.size * 2.4) p.tabs = [{ at: p.left, right: false }];
    else p.left = p.first;
    p.mark = undefined;
  };
  const value = (s: string): [string, number][] => {
    const c = s.replace(/[().]/g, '');
    if (/^\d+$/.test(c)) return [['decimal', Number(c)]];
    const out: [string, number][] = [];
    const low = c === c.toLowerCase();
    const r = romans.indexOf(c.toLowerCase());
    if (r > 0) out.push([low ? 'lowerRoman' : 'upperRoman', r]);
    if (c.length === 1) out.push([low ? 'lowerLetter' : 'upperLetter', c.toLowerCase().charCodeAt(0) - 96]);
    return out;
  };
  const items = ps.filter((p) => p.mark?.style);
  const done = new Set<Para>();
  for (const p of items) {
    if (done.has(p)) continue;
    for (const [fmt, v] of value(p.mark!.text)) {
      const run = [p];
      let want = v + 1;
      for (const q of items.slice(items.indexOf(p) + 1)) {
        if (done.has(q) || q.mark!.style !== p.mark!.style || Math.abs(q.first - p.first) > p.size * 1.5) continue;
        if (value(q.mark!.text).some(([f, n]) => f === fmt && n === want)) (run.push(q), want++);
        else break;
      }
      // Only an unbroken list: what stands between two items is another list, not other text.
      const span = ps.slice(ps.indexOf(run[0]), ps.indexOf(run[run.length - 1]) + 1);
      if (run.length < 2 || span.some((q) => !q.mark)) continue;
      const id = v;
      run.forEach((q, i) => {
        q.mark!.n = id + i;
        q.mark!.style = `${fmt}|${q.mark!.style}`;
        done.add(q);
      });
      break;
    }
    if (!done.has(p)) plain(p);
  }
}

// ---------------------------------------------------------------------------
// Pictures
// ---------------------------------------------------------------------------
function cluster<T extends Box>(list: T[], d: number): { b: Box; parts: T[] }[] {
  const out: { b: Box; parts: T[] }[] = [];
  for (const i of list) {
    let g = { b: { x0: i.x0, y0: i.y0, x1: i.x1, y1: i.y1 } as Box, parts: [i] };
    for (;;) {
      const k = out.findIndex((o) => touches(o.b, g.b, d));
      if (k < 0) break;
      g = { b: join(out[k].b, g.b), parts: [...out[k].parts, ...g.parts] };
      out.splice(k, 1);
    }
    out.push(g);
  }
  return out;
}

function pictures(p: PageData, words: Word[], tables: Table[], hor: Rule[], ver: Rule[]): { pics: Pic[]; words: Word[] } {
  const page: Box = { x0: 0, y0: 0, x1: p.w, y1: p.h };
  const pics: Pic[] = [];
  const pic = (b: Box, px: number, how: Pic['how'], withText: boolean) => pics.push({ kind: 'pic', ...meet(b, page), px, how, withText, before: 0 });
  const has = (b: Box) => words.filter((w) => inside(b, (w.x0 + w.x1) / 2, w.y - w.size * 0.3));
  // Slices of one picture touch each other.
  const images = cluster(p.images, 0.8);
  for (const g of images) {
    if (g.b.x1 - g.b.x0 < 5 || g.b.y1 - g.b.y0 < 5) continue;
    const px = Math.max(...g.parts.map((i) => (i.px / Math.max(1, i.x1 - i.x0)) * (g.b.x1 - g.b.x0)));
    pic(g.b, px, has(g.b).length ? 'behind' : 'in', false);
  }
  const all = [...p.words];
  const box = (f: Fill) => f.color !== '#ffffff' && f.x1 - f.x0 > 3 && f.y1 - f.y0 > 3 && area(f) < 0.6 * area(page) && !tables.some((t) => touches(t, f, -1)) && !all.some((w) => touches(wordBox(w), f, -0.5)) && !p.images.some((i) => touches(i, f, -1)) && !p.stamps.some((i) => touches(i, f, -1));
  const loose: Box[] = [
    ...p.drawings.filter((d) => !images.some((i) => meetsMost(d, i.b)) && !p.stamps.some((i) => touches(i, d))),
    ...p.fills.filter(box),
  ];
  const lines: Box[] = [...ver.filter((r) => r.to - r.from < p.h * 0.6).map((r) => ({ x0: r.at, x1: r.at, y0: r.from, y1: r.to })), ...hor.filter((r) => r.to - r.from < p.w * 0.62).map((r) => ({ x0: r.from, x1: r.to, y0: r.at, y1: r.at }))].filter((l) => loose.some((q) => touches(l, q, 2)));
  let kept = words;
  for (const b of p.stamps) {
    pic(b, 0, 'in', true);
    kept = kept.filter((q) => !inside(b, (q.x0 + q.x1) / 2, q.y - q.size * 0.3));
  }
  for (const g of cluster([...loose, ...lines], 9)) {
    // The words along the edge of a chart belong to it.
    if (g.parts.length > 4)
      for (const l of toLines(kept.filter((q) => touches(wordBox(q), g.b, 14) && !inside(g.b, (q.x0 + q.x1) / 2, q.y - q.size * 0.3)))) {
        const c = chunks(l);
        if (l.x0 > g.b.x0 - 30 && l.x1 < g.b.x1 + 30 && (l.words.length === 1 || (c.length > 1 && c.every((q) => q.length < 4)))) g.b = join(g.b, { x0: l.x0, x1: l.x1, y0: l.y0 - 1, y1: l.y1 + 1 });
      }
    const w = g.b.x1 - g.b.x0;
    const h = g.b.y1 - g.b.y0;
    if (w < 6 && h < 6) continue;
    if (w > p.w * 0.6 && h < 14) continue; // an ornament line
    const over = kept.filter((q) => inside(g.b, (q.x0 + q.x1) / 2, q.y - q.size * 0.3));
    if (over.length) {
      const ls = toLines(over);
      const text = over.length > 60 || ls.filter((l) => l.words.length > 6).length > 2 || g.parts.length < 3;
      if (!text) kept = kept.filter((q) => !over.includes(q));
      pic({ x0: g.b.x0 - 0.8, y0: g.b.y0 - 0.8, x1: g.b.x1 + 0.8, y1: g.b.y1 + 0.8 }, 0, text ? 'behind' : 'in', !text);
    } else pic({ x0: g.b.x0 - 0.8, y0: g.b.y0 - 0.8, x1: g.b.x1 + 0.8, y1: g.b.y1 + 0.8 }, 0, 'in', false);
  }
  return { pics, words: kept };
}

// ---------------------------------------------------------------------------
// A page
// ---------------------------------------------------------------------------
interface Ctx {
  p: PageData;
  hor: Rule[];
  lex: Lexicon;
  floats: Pic[];
}
type Item = Pic | { kind: 'frame'; t: Table; x0: number; x1: number; y0: number; y1: number };

export function flowPage(p: PageData, lex: Lexicon): PageFlow {
  const scan = !p.words.length;
  if (scan) return { data: p, parts: [], floats: [], scan: !p.blank };
  const { tables: found, rest, hor, ver } = ruledTables(p);
  let words = rest;
  // A frame around most of the page only decorates it.
  let tables = found.filter((t) => {
    const single = t.cells.length === 1;
    const cell = t.cells[0];
    if (!single || (area(t) < 0.4 * p.w * p.h && cell.lines.length)) return true;
    words = [...words, ...cell.lines.flatMap((l) => l.words)];
    return false;
  });
  const pic = pictures(p, words, tables, hor, ver);
  words = pic.words;
  const ctx: Ctx = { p, hor, lex, floats: [] };
  const seq: Item[] = [...tables.map((t) => ({ kind: 'frame' as const, t, x0: t.x0, x1: t.x1, y0: t.y0, y1: t.y1 })), ...pic.pics.filter((q) => q.how !== 'behind')];
  ctx.floats.push(...pic.pics.filter((q) => q.how === 'behind'));
  // What lies in a cell belongs to the cell.
  const top: Item[] = [];
  const inCell = new Map<Cell, Item[]>();
  for (const it of seq) {
    const x = (it.x0 + it.x1) / 2;
    const y = (it.y0 + it.y1) / 2;
    const host = tables.filter((t) => (it.kind !== 'frame' || it.t !== t) && area(t) > area(it) && inside(t, x, y)).sort((a, b) => area(a) - area(b))[0];
    const cell = host?.cells.find((c) => inside(cellBox(host, c), x, y));
    if (cell) inCell.set(cell, [...(inCell.get(cell) ?? []), it]);
    else top.push(it);
  }
  const l = Math.min(...words.map((w) => w.x0), ...top.map((t) => t.x0));
  const r = Math.max(...words.map((w) => w.x1), ...top.map((t) => t.x1));
  const parts = flow(words, top, { l, r: l < p.w * 0.3 ? Math.max(r, p.w - l) : r }, ctx, inCell, 0);
  return { data: p, parts, floats: ctx.floats, scan };
}

function flow(words: Word[], items: Item[], f: { l: number; r: number }, ctx: Ctx, inCell: Map<Cell, Item[]>, depth: number): Part[] {
  const split = depth < 4 ? textColumns(words, [...items, ...longRules(ctx.hor, ctx.p.w)]) : null;
  if (split) {
    const mid = (y: number) => (y < split.y0 ? 0 : y > split.y1 ? 2 : 1);
    const zone = (k: number) => [words.filter((w) => mid(w.y - w.size * 0.3) === k), items.filter((i) => mid((i.y0 + i.y1) / 2) === k)] as const;
    const [wm, im] = zone(1);
    const side = (left: boolean) => {
      const ws = wm.filter((w) => (w.x0 + w.x1) / 2 < split.x === left);
      const is = im.filter((i) => (i.x0 + i.x1) / 2 < split.x === left);
      const e = { l: Math.min(...ws.map((w) => w.x0), ...is.map((i) => i.x0)), r: Math.max(...ws.map((w) => w.x1), ...is.map((i) => i.x1)) };
      return flow(ws, is, e, ctx, inCell, depth + 1);
    };
    const cols: Column[] = [];
    for (const s of [side(true), side(false)]) {
      if (s.length === 1) cols.push(...s[0].cols);
      else cols.push({ x0: Math.min(...s.flatMap((q) => q.cols.map((c) => c.x0))), x1: Math.max(...s.flatMap((q) => q.cols.map((c) => c.x1))), blocks: s.flatMap((q) => q.cols.flatMap((c) => c.blocks)) });
    }
    const [wa, ia] = zone(0);
    const [wb, ib] = zone(2);
    return [...(wa.length || ia.length ? flow(wa, ia, f, ctx, inCell, depth + 1) : []), { y0: split.y0, y1: split.y1, cols }, ...(wb.length || ib.length ? flow(wb, ib, f, ctx, inCell, depth + 1) : [])];
  }
  const blocks = compose(words, items, f, ctx, inCell, true);
  const ys = [...words.map((w) => w.y), ...items.map((i) => i.y1)];
  return blocks.length ? [{ y0: Math.min(...words.map((w) => w.y - w.size), ...items.map((i) => i.y0)), y1: Math.max(...ys), cols: [{ x0: f.l, x1: f.r, blocks }] }] : [];
}

function compose(words: Word[], items: Item[], f: { l: number; r: number }, ctx: Ctx, inCell: Map<Cell, Item[]>, open: boolean, cell?: { edge: number; align?: Para['align'] }): Block[] {
  const lines = words.length ? toLines(words) : [];
  const { tables, rest } = open ? openTables(lines, ctx.hor, ctx.p.fills) : { tables: [], rest: lines };
  type Entry = { y: number; line?: Line; item?: Item; table?: Table; rule?: Rule };
  const list: Entry[] = rest.map((line) => ({ y: line.y - line.size * 0.4, line }));
  for (const t of tables) list.push({ y: t.y0, table: t });
  for (const i of items) {
    const beside = lines.filter((l) => l.y - l.size * 0.4 > i.y0 && l.y - l.size * 0.4 < i.y1);
    if (i.kind === 'pic' && !cell && (beside.length || i.y1 > ctx.p.h - 22 || i.y0 < 3)) {
      i.how = 'float';
      i.loose = !beside.length;
      ctx.floats.push(i);
    } else list.push({ y: beside.length ? beside[beside.length - 1].y + 0.1 : i.y0, item: i });
  }
  if (!cell)
    for (const r of ctx.hor)
      if (!items.some((i) => i.kind === 'pic' && touches(i, { x0: r.from, x1: r.to, y0: r.at, y1: r.at })) && r.to - r.from > (f.r - f.l) * 0.35 && r.from > f.l - 8 && r.to < f.r + 8 && !tables.some((t) => ruleOf(r, t)) && words.length && r.at > lines[0].y - 40 && r.at < lines[lines.length - 1].y + 40) list.push({ y: r.at, rule: r });
  list.sort((a, b) => a.y - b.y);
  let edge = cell?.edge ?? Math.max(f.l, ...rest.filter((l) => l.words.length > 3).map((l) => l.x1));
  // Text that never comes near the right margin does not wrap there.
  if (!cell && edge < f.l + (f.r - f.l) * 0.75) edge = f.r;
  const out: Block[] = [];
  let run: Line[] = [];
  const flush = () => {
    if (run.length) out.push(...paragraphs(run, { l: f.l, r: f.r, edge, lex: ctx.lex, cell: !!cell, align: cell?.align }).map((p) => shaded(p, ctx)));
    run = [];
  };
  for (const e of list) {
    if (e.line) run.push(e.line);
    else {
      flush();
      const last = out[out.length - 1];
      if (e.rule) {
        const line = { w: e.rule.w, color: e.rule.color };
        if (last?.kind === 'p' && !last.line && e.rule.at - last.y1 < last.size * 0.9 && e.rule.at > last.b1) (last.line = line), (last.y1 = e.rule.at);
        else out.push({ kind: 'p', runs: [], align: 'left', left: f.l, first: f.l, right: f.r, y0: e.rule.at - 2, y1: e.rule.at, b0: e.rule.at, b1: e.rule.at, size: 2, pitch: 0, lines: 1, before: 0, line });
      } else if (e.table) out.push(tableBlock(e.table, ctx, inCell));
      else if (e.item!.kind === 'pic') out.push(e.item as Pic);
      else out.push(tableBlock((e.item as any).t, ctx, inCell));
    }
  }
  flush();
  // Space above each block
  let prev: Block | null = null;
  for (const b of out) {
    const top = b.kind === 'p' && b.runs.length ? b.b0 - b.size * 0.92 : b.y0;
    if (prev) b.before = prev.kind === 'p' && prev.runs.length && b.kind === 'p' && b.runs.length ? b.b0 - prev.b1 - (b.pitch || b.size * (natural(b) + 0.02)) : top - (prev.kind === 'p' && prev.runs.length && !prev.line ? prev.b1 + prev.size * 0.25 : prev.y1);
    b.before = Math.max(0, Math.min(300, b.before));
    prev = b;
  }
  return out;
}

/** Colour behind a paragraph, and text colours that would vanish on white paper. */
function shaded(p: Para, ctx: Ctx): Para {
  const mid = { x: 0, y: p.b0 - p.size * 0.3 };
  const x0 = p.first;
  const fill = [...ctx.p.fills].reverse().find((f) => mid.y > f.y0 && mid.y < f.y1 && x0 + 2 >= f.x0 - 1 && x0 <= f.x1 && area(f) < 0.7 * ctx.p.w * ctx.p.h);
  if (fill && fill.color !== '#ffffff') {
    if (fill.x1 - fill.x0 > (p.right - p.left) * 0.6 || p.align === 'center') p.shade = fill.color;
    else for (const r of p.runs) r.shade = fill.color;
  }
  if (!p.shade) for (const r of [...p.runs, ...(p.mark ? [p.mark.run] : [])]) if (!r.shade && luma(r.color) > 215) r.color = '#333333';
  return p;
}

function tableBlock(t: Table, ctx: Ctx, inCell: Map<Cell, Item[]>): TableBlock {
  const content = new Map<Cell, Block[]>();
  const page = ctx.p.w * ctx.p.h;
  // Text of a column without rulings lines up on one side.
  const sides = t.xs.slice(1).map((_, c): { align?: Para['align']; edge: number } => {
    const ls = t.cells.filter((e) => e.c === c && e.cs === 1).flatMap((e) => e.lines);
    if (ls.length < 2) return { edge: t.xs[c + 1] - 1 };
    const spread = (v: number[]) => {
      const m = median(v);
      return median(v.map((x) => Math.abs(x - m)));
    };
    const s = [spread(ls.map((l) => l.x0)), spread(ls.map((l) => l.x1)), spread(ls.map((l) => (l.x0 + l.x1) / 2))];
    const best = Math.min(...s);
    return { edge: Math.max(...ls.map((l) => l.x1)), align: s[0] <= best + 0.3 ? 'left' : s[1] <= best + 0.3 ? 'right' : 'center' };
  });
  for (const c of t.cells) {
    const b = cellBox(t, c);
    const items = inCell.get(c) ?? [];
    const words = c.lines.flatMap((l) => l.words);
    if (!words.length && !items.length) {
      content.set(c, []);
      continue;
    }
    const big = t.cells.length === 1 || area(b) > page * 0.12;
    const s = c.cs === 1 && !t.ruled ? sides[c.c] : { edge: b.x1 - 4, align: undefined };
    const pad = t.ruled ? 1 : 0;
    content.set(c, compose(words, items, { l: b.x0 + pad, r: b.x1 - pad }, ctx, inCell, big, { edge: s.edge, align: s.align }).map((q) => (q.kind === 'p' ? cellColors(q, c) : q)));
  }
  return { kind: 'table', t, content, x0: t.x0, x1: t.x1, y0: t.y0, y1: t.y1, before: 0 };
}
function cellColors(p: Para, c: Cell): Para {
  p.shade = undefined;
  const dark = c.fill && luma(c.fill) < 170;
  for (const r of p.runs) {
    if (r.shade === c.fill) r.shade = undefined;
    if (!dark && !r.shade && luma(r.color) > 215) r.color = '#333333';
  }
  return p;
}

/** Text of a cell for a spreadsheet: wrapped lines are joined, real new lines stay. */
export function cellText(t: Table, c: Cell, lex: Lexicon, edges: number[], broken = false): string {
  if (!c.lines.length) return '';
  const b = cellBox(t, c);
  const ps = paragraphs(c.lines, { l: b.x0, r: b.x1, edge: t.ruled ? b.x1 - 4 : (edges[c.c + c.cs - 1] ?? b.x1), lex, cell: true, broken });
  return ps.map((p) => (p.mark ? p.mark.text + ' ' : '') + p.runs.map((r) => r.t).join('')).join(t.ruled ? '\n' : ' ').replace(/[ \t]+/g, ' ').trim();
}

/** Headings, judged over the whole file. */
export function findHeadings(pages: PageFlow[]) {
  const top: Para[] = pages.flatMap((p) => p.parts.flatMap((q) => q.cols.flatMap((c) => c.blocks))).filter((b): b is Para => b.kind === 'p' && !!b.runs.length);
  const len = (p: Para) => p.runs.reduce((n, r) => n + r.t.length, 0);
  const total = top.reduce((n, p) => n + len(p), 0);
  const sizes = new Map<number, number>();
  const key = (s: number) => Math.round(s * 2) / 2;
  for (const p of top) sizes.set(key(p.size), (sizes.get(key(p.size)) ?? 0) + len(p));
  const body = [...sizes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 11;
  const big = [...sizes].filter(([s, n]) => s >= body * 1.13 && (n < total * 0.15 || total < 1200)).map(([s]) => s).sort((a, b) => b - a);
  const level = new Map<number, number>();
  big.forEach((s, i) => level.set(s, Math.min(3, i + 1)));
  const boldBody = top.filter((p) => p.runs.every((r) => r.bold)).reduce((n, p) => n + len(p), 0) > total * 0.4;
  for (const p of top) {
    const n = len(p);
    if (p.lines > 3 || n > 220 || (p.mark && !p.mark.style)) continue;
    const text = p.runs.map((r) => r.t).join('');
    if (level.has(key(p.size)) && /[\p{L}]{2}/u.test(text)) p.heading = level.get(key(p.size));
    else if (!boldBody && p.lines === 1 && n < 90 && !p.tabs && !p.mark && p.align !== 'right' && p.size >= body * 0.95 && p.runs.every((r) => r.bold || !r.t.trim()) && !/[.,;:।]$/.test(text.trim()) && /\p{L}{3}/u.test(text)) p.heading = Math.min(3, big.length + 1);
  }
  return body;
}
export { lineOf };
