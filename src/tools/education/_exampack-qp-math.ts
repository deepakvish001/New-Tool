/**
 * Plain typing for school maths: x^2, H_2O, {a+b}/{c} or 3//4, √(x+1), **bold**. Parsing, measuring and drawing.
 */
import { PT, deva, tw, type Font, type Surf, type Txt } from '../documents/_docs-draw';

export type Node =
  | { k: 't'; s: string; b?: boolean; v?: 'sup' | 'sub' }
  | { k: 'frac'; a: Node[]; d: Node[]; b?: boolean }
  | { k: 'root'; a: Node[]; b?: boolean };

/** Not "+-" (5+-3 is a sum with a minus number), and "!=" only between spaces (5!=120 is a factorial). A \ before a sign keeps it. */
const SWAP: [RegExp, string][] = [[/\\?<->/g, '↔'], [/\\?->/g, '→'], [/\\?<=/g, '≤'], [/\\?>=/g, '≥'], [/ != /g, ' ≠ ']];
const WORD = '[0-9A-Za-z०-९πθαβγλμΔ.]';
const SIMPLE = new RegExp(`^(?:[-+]?${WORD}+)`);

/** Text between a bracket at i and its partner, or null. */
function inside(s: string, i: number): { t: string; end: number } | null {
  const open = s[i];
  const close = { '{': '}', '(': ')' }[open];
  if (!close) return null;
  let n = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '\\') j++;
    else if (s[j] === open) n++;
    else if (s[j] === close && !--n) return { t: s.slice(i + 1, j), end: j + 1 };
  }
  return null;
}
export function parseRich(src: string, bold = false, depth = 0): Node[] {
  const s = SWAP.reduce((x, [r, y]) => x.replace(r, (m) => (m[0] === '\\' ? m.slice(1) : y)), src);
  const out: Node[] = [];
  let buf = '';
  let b = bold;
  const flush = () => {
    if (buf) out.push({ k: 't', s: buf, b: b || undefined });
    buf = '';
  };
  const sub = (t: string) => (depth > 3 ? [{ k: 't', s: t, b } as Node] : parseRich(t, b, depth + 1));
  for (let i = 0; i < s.length; ) {
    const c = s[i];
    if (c === '\\' && i + 1 < s.length && /[\\^_{}*/√]/.test(s[i + 1])) {
      buf += s[i + 1];
      i += 2;
      continue;
    }
    if (c === '*' && s[i + 1] === '*') {
      flush();
      b = !b;
      i += 2;
      continue;
    }
    // {a}/{b} and {a}//{b}
    if (c === '{') {
      const a = inside(s, i);
      if (a) {
        const m = /^\s*\/{1,2}\s*/.exec(s.slice(a.end));
        const d = m && inside(s, a.end + m[0].length);
        if (d) {
          flush();
          out.push({ k: 'frac', a: sub(a.t), d: sub(d.t), b: b || undefined });
          i = d.end;
          continue;
        }
      }
    }
    // 3//4 or x//y, but not http://
    if (c === '/' && s[i + 1] === '/' && buf && !/:$/.test(buf)) {
      const left = new RegExp(`${WORD}+$`).exec(buf) ?? /\([^()]+\)$/.exec(buf);
      const br = inside(s, i + 2);
      const right = br ?? (() => {
        const m = SIMPLE.exec(s.slice(i + 2));
        return m ? { t: m[0].replace(/\.$/, ''), end: i + 2 + m[0].replace(/\.$/, '').length } : null;
      })();
      if (left && right) {
        buf = buf.slice(0, -left[0].length);
        flush();
        out.push({ k: 'frac', a: sub(left[0].replace(/^\((.+)\)$/, '$1')), d: sub(right.t), b: b || undefined });
        i = right.end;
        continue;
      }
    }
    const root = c === '√' ? 1 : /^sqrt(?=[({])/i.test(s.slice(i)) && !/[a-z]$/i.test(buf) ? 4 : 0;
    if (root) {
      const a = inside(s, i + root);
      if (a) {
        flush();
        out.push({ k: 'root', a: sub(a.t), b: b || undefined });
        i = a.end;
        continue;
      }
      const m = new RegExp(`^${WORD}+`).exec(s.slice(i + root));
      if (m && root === 1) {
        flush();
        out.push({ k: 'root', a: sub(m[0]), b: b || undefined });
        i += 1 + m[0].length;
        continue;
      }
    }
    if ((c === '^' && i > 0) || (c === '_' && /[0-9A-Za-z)\]}०-९]$/.test(buf || (out.length ? 'x' : '')))) {
      const br = s[i + 1] === '{' || (c === '^' && s[i + 1] === '(') ? inside(s, i + 1) : null;
      const m = br ? null : (c === '^' ? /^(?:st|nd|rd|th)\b|^[-+−]?(?:[0-9०-९]+|[A-Za-z](?![a-z]))|^[°*]/ : /^(?:[0-9०-९]+|[A-Za-z](?![A-Za-z_]))/).exec(s.slice(i + 1));
      // Ions: Ca^2+, SO_4^2-, Na^+. The sign is a charge only after a chemical sign and at the end of the word.
      const ion = c === '^' && !br ? /^\d?[-+−](?=$|[\s,.;:)}\]→])/.exec(s.slice(i + 1)) : null;
      if (ion && (/(?:^|[^a-z])[A-Z][a-z]?$|[\])]$/.test(buf) || (!buf && out.length && (out[out.length - 1] as { v?: string }).v === 'sub'))) {
        flush();
        out.push({ k: 't', s: ion[0].replace('-', '−'), v: 'sup', b: b || undefined });
        i += 1 + ion[0].length;
        continue;
      }
      if (br || m) {
        flush();
        out.push({ k: 't', s: (br ? br.t : m![0]).replace(/[{}]/g, '').replace(/-/g, '−'), v: c === '^' ? 'sup' : 'sub', b: b || undefined });
        i = br ? br.end : i + 1 + m![0].length;
        continue;
      }
    }
    buf += c;
    i++;
  }
  flush();
  return out;
}
/** The same text for the key and for searching: 3/4, x^2. */
export const plain = (src: string): string => {
  const go = (n: Node[]): string => n.map((x) => (x.k === 't' ? (x.v === 'sup' ? '^' + x.s : x.s) : x.k === 'frac' ? `${wrapped(go(x.a))}/${wrapped(go(x.d))}` : `√(${go(x.a)})`)).join('');
  const wrapped = (t: string) => (/^[\wπθ०-९.]+$/.test(t) ? t : `(${t})`);
  return go(parseRich(src));
};

export interface Look {
  z: number;
  f: Font;
  c: string;
  lh: number;
}
/** A piece that is drawn as one; `t` pieces next to each other are joined. */
interface Piece {
  w: number;
  up: number;
  down: number;
  t?: string;
  o?: Txt;
  dy?: number;
  d?: (s: Surf, x: number, y: number) => void;
}
const em = (z: number) => z * PT;
function pieces(nodes: Node[], L: Look): Piece[][] {
  // Groups that may not be broken; a null marks a space.
  const groups: Piece[][] = [[]];
  const last = () => groups[groups.length - 1];
  for (const n of nodes) {
    if (n.k === 't') {
      const z = n.v ? L.z * 0.68 : L.z;
      const o: Txt = { f: L.f, z, c: L.c, b: n.b };
      const dy = n.v === 'sup' ? -em(L.z) * 0.36 : n.v === 'sub' ? em(L.z) * 0.14 : 0;
      n.s.split(/( +)/).forEach((w) => {
        if (!w) return;
        if (/^ +$/.test(w)) return void groups.push([]);
        const hi = deva.test(w);
        last().push({ w: tw(w, o), up: em(z) * (hi ? 0.98 : 0.76) - dy, down: em(z) * (hi ? 0.34 : 0.22) + dy, t: w, o, dy });
      });
    } else if (n.k === 'frac') {
      const l2 = { ...L, z: L.z * 0.84 };
      const a = flat(n.a, l2);
      const d = flat(n.d, l2);
      const w = Math.max(a.w, d.w) + em(L.z) * 0.24;
      const axis = em(L.z) * 0.27;
      const gap = em(L.z) * 0.12;
      const up = axis + gap + a.down + a.up;
      const down = d.up + d.down + gap - axis;
      last().push({ w: w + em(L.z) * 0.12, up, down, d: (s, x, y) => {
        x += em(L.z) * 0.06;
        s.line(x, y - axis, x + w, y - axis, L.c, em(L.z) * 0.055);
        a.d(s, x + (w - a.w) / 2, y - axis - gap - a.down);
        d.d(s, x + (w - d.w) / 2, y - axis + gap + d.up);
      } });
    } else {
      const a = flat(n.a, L);
      const h = em(L.z) * 0.12;
      const lead = em(L.z) * 0.62;
      last().push({ w: lead + a.w + h, up: a.up + h * 1.6, down: a.down, d: (s, x, y) => {
        const top = y - a.up - h;
        const lw = em(L.z) * 0.055;
        s.path([['M', x + lead * 0.08, y - em(L.z) * 0.28], ['L', x + lead * 0.3, y - em(L.z) * 0.36], ['L', x + lead * 0.58, y + a.down * 0.8], ['L', x + lead * 0.94, top], ['L', x + lead + a.w + h * 0.8, top]], { stroke: L.c, lw });
        a.d(s, x + lead, y);
      } });
    }
  }
  return groups;
}
/** Everything on one line. */
function flat(nodes: Node[], L: Look): { w: number; up: number; down: number; d: (s: Surf, x: number, y: number) => void } {
  const g = pieces(nodes, L);
  const line = { g: g.filter((x) => x.length), sp: tw(' ', { f: L.f, z: L.z }) };
  const all = line.g.flat();
  return {
    w: line.g.reduce((s, x) => s + x.reduce((q, p) => q + p.w, 0), 0) + Math.max(0, line.g.length - 1) * line.sp,
    up: Math.max(em(L.z) * 0.72, ...all.map((p) => p.up)), down: Math.max(em(L.z) * 0.05, ...all.map((p) => p.down)),
    d: (s, x, y) => void drawLine(s, line.g, line.sp, x, y),
  };
}
function drawLine(s: Surf, g: Piece[][], sp: number, x: number, y: number) {
  // Words of one style are drawn together: fewer pictures for Hindi, natural spaces for the rest.
  let run: { t: string; o: Txt; x: number; dy: number } | null = null;
  const flush = () => {
    if (run) s.text(run.t, run.x, y + run.dy, run.o);
    run = null;
  };
  g.forEach((group, i) => {
    if (i) x += sp;
    group.forEach((p, j) => {
      if (p.d) {
        flush();
        p.d(s, x, y);
      } else {
        const same = run && !p.dy && !run.dy && !run.o.b === !p.o!.b && run.o.z === p.o!.z;
        if (same) run!.t += (i && !j ? ' ' : '') + p.t;
        else {
          flush();
          run = { t: p.t!, o: p.o!, x, dy: p.dy ?? 0 };
        }
      }
      x += p.w;
    });
  });
  flush();
}
export interface Line {
  h: number;
  /** Distance from the top of the line to the baseline. */
  base: number;
  w: number;
  d: (s: Surf, x: number, y: number) => void;
}
/** Break into lines of width w. y of `d` is the top of the line. */
export function richLines(text: string, w: number, L: Look, bold = false): Line[] {
  const out: Line[] = [];
  const sp = tw(' ', { f: L.f, z: L.z });
  const min = em(L.z) * L.lh;
  for (const raw of String(text ?? '').replace(/\r/g, '').split('\n')) {
    let row: Piece[][] = [];
    let used = 0;
    const push = () => {
      const all = row.flat();
      const up = Math.max(0, ...all.map((p) => p.up));
      const down = Math.max(0, ...all.map((p) => p.down));
      const free = Math.max(0, min - em(L.z));
      const base = Math.max(min * 0.76, up + free * 0.45);
      const h = Math.max(min, base + down + free * 0.3);
      const g = row;
      out.push({ h, base, w: used, d: (s, x, y) => drawLine(s, g, sp, x, y + base) });
      row = [];
      used = 0;
    };
    for (const g0 of pieces(parseRich(raw.trim(), bold), L)) {
      if (!g0.length) continue;
      let g = g0;
      let gw = g.reduce((s, p) => s + p.w, 0);
      if (row.length && used + sp + gw > w) push();
      // One very long word (a link, a chain of letters) is cut.
      while (gw > w && g.length === 1 && g[0].t && [...g[0].t].length > 1) {
        const p = g[0];
        const ch = [...p.t!];
        let n = ch.length - 1;
        while (n > 1 && tw(ch.slice(0, n).join(''), p.o) > w) n--;
        row = [[{ ...p, t: ch.slice(0, n).join(''), w: tw(ch.slice(0, n).join(''), p.o) }]];
        used = row[0][0].w;
        push();
        const rest = ch.slice(n).join('');
        g = [{ ...p, t: rest, w: tw(rest, p.o) }];
        gw = g[0].w;
      }
      used += (row.length ? sp : 0) + gw;
      row.push(g);
    }
    push();
  }
  while (out.length > 1 && !out[out.length - 1].w) out.pop();
  return out;
}
export const richWidth = (t: string, L: Look) => flat(parseRich(t.replace(/\n/g, ' ')), L).w;
