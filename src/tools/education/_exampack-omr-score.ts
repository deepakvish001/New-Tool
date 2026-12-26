/** Answer keys, marks and the class list of the OMR tool. No page here. */
import { list, num, one, str } from './_exampack-store';

/** Accepted choices of a question; empty = no key yet, '*' = everybody gets the marks. */
export type KeyItem = number[] | '*';
export interface Marks {
  right: number;
  wrong: number;
  blank: number;
  /** What two filled bubbles count as. */
  double: 'wrong' | 'blank';
}
export interface Entry {
  id: string;
  file: string;
  roll: string;
  name: string;
  set: number;
  /** Code printed on the sheet. */
  code: string;
  o: number;
  /** -1 blank, -2 more than one. */
  picks: number[];
  /** Questions a person should look at. */
  check: number[];
  /** Roll number or set not read with certainty. */
  head: boolean;
}
export interface Test {
  code: string;
  title: string;
  form: Record<string, any>;
  keys: string[];
  marks: Marks;
  names: string;
  entries: Entry[];
}

const LETTER: Record<string, number> = { A: 0, B: 1, C: 2, D: 3, E: 4, 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, क: 0, ख: 1, ग: 2, घ: 3, ङ: 4 };
/** "1 A 2 C", "1-B, 2-D", "3 A/C", "4 *", or only "ACBD..." in order. */
interface Parsed {
  items: KeyItem[];
  got: number;
  bad: string[];
}
// A class list asks for the same few keys hundreds of times.
const parsed = new Map<string, Parsed>();
export function parseKey(text: string, n: number, o: number): Parsed {
  const id = `${n}|${o}|${text}`;
  let x = parsed.get(id);
  if (!x) {
    if (parsed.size > 40) parsed.clear();
    parsed.set(id, (x = readKey(text, n, o)));
  }
  return x;
}
function readKey(text: string, n: number, o: number): Parsed {
  const items: KeyItem[] = Array.from({ length: n }, () => []);
  const bad: string[] = [];
  const t = text.toUpperCase().replace(/[०-९]/g, (c) => String('०१२३४५६७८९'.indexOf(c))).replace(/अ/g, 'A').replace(/ब/g, 'B').replace(/स/g, 'C').replace(/द/g, 'D');
  const C = '[A-Eकखगघङ*]';
  const D = '[A-E1-5कखगघङ*]';
  // "1A2B" has no signs at all, but "12" is a number and not two answers.
  const ONE = `(?:${C}(?![A-Z])|[1-5](?![A-Z0-9]))`;
  const put = (q: number, s: string) => {
    if (q < 1 || q > n) return void bad.push(String(q));
    if (s.includes('*')) return void (items[q - 1] = '*');
    const v = [...new Set(s.split(/[,/]/).map((x) => LETTER[x.trim()]))].filter((x) => x !== undefined);
    if (v.some((x) => x >= o)) return void bad.push(`${q}: ${s.trim()}`);
    items[q - 1] = v;
  };
  // Letters: "12 A" or "12.A" or "Q12) A". Digits need a sign or space between: "12-3".
  const pair = new RegExp(`(\\d{1,3})(?:\\s*[.)\\-:=>]+\\s*|\\s+|(?=${C}))\\(?(${ONE}(?:\\s*[,/]\\s*${ONE}(?![\\w)]*\\s*[.)\\-:=]))*)\\)?`, 'g');
  const letters = /[A-Eकखगघङ*]/.test(t);
  const pairs = [...t.matchAll(pair)];
  const numbered = pairs.length > 0 && (letters ? /\d/.test(t) : /[-.):=>]/.test(t) || t.split('\n').every((l) => !l.trim() || /^\s*\d+\s+\d[\s,;]*$/.test(l)));
  if (numbered) for (const m of pairs) put(Number(m[1]), m[2]);
  else {
    let q = 0;
    for (const c of t.replace(/[\s,;|]/g, '')) {
      if (c === '-' || c === '_' || c === '.') q++;
      else if (new RegExp(D).test(c)) put(++q, c);
      else if (!bad.includes(c)) bad.push(c);
    }
  }
  return { items, got: items.filter((x) => x === '*' || x.length).length, bad };
}
export const keyText = (items: KeyItem[], label: string[]) => items.map((x, i) => (x === '*' ? `${i + 1} *` : x.length ? `${i + 1} ${x.map((j) => label[j]).join('/')}` : '')).filter(Boolean).join('\n');

export type Verdict = 'right' | 'wrong' | 'blank' | 'double' | 'free' | 'none';
export function verdict(pick: number, key: KeyItem | undefined): Verdict {
  if (key === '*') return 'free';
  if (!key?.length) return 'none';
  if (pick === -1) return 'blank';
  if (pick === -2) return 'double';
  return key.includes(pick) ? 'right' : 'wrong';
}
export interface Sum {
  right: number;
  wrong: number;
  blank: number;
  double: number;
  score: number;
  max: number;
  percent: number;
}
const r2 = (x: number) => Math.round(x * 1000) / 1000;
export function total(picks: number[], key: KeyItem[], m: Marks): Sum {
  const s = { right: 0, wrong: 0, blank: 0, double: 0 };
  let score = 0;
  let max = 0;
  key.forEach((k, i) => {
    const v = verdict(picks[i] ?? -1, k);
    if (v === 'none') return;
    max += m.right;
    if (v === 'right' || v === 'free') (s.right++, (score += m.right));
    else if (v === 'wrong') (s.wrong++, (score -= m.wrong));
    else if (v === 'blank') (s.blank++, (score += m.blank));
    else (s.double++, (score += m.double === 'wrong' ? -m.wrong : m.blank));
  });
  return { ...s, score: r2(score), max: r2(max), percent: max ? Math.round((score / max) * 10000) / 100 : 0 };
}

/** "12, Asha" or "12<tab>Asha" per line. Leading zeros do not matter. */
export const rollKey = (r: string) => r.trim().replace(/^0+(?=\d)/, '');
export function nameList(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const x of text.split('\n')) {
    const l = x.replace(/^[\s०-९]+/, (d) => d.replace(/[०-९]/g, (c) => String('०१२३४५६७८९'.indexOf(c))));
    const m = /^\s*([0-9A-Za-z/-]*\d)\s*[\t,;. :-]\s*(.+)$/.exec(l);
    if (m) out.set(rollKey(m[1]), m[2].trim());
  }
  return out;
}

const CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => CODE[b % 32]).join('');
export function cleanTest(x: any): Test {
  const m = x?.marks ?? {};
  const seen = new Set<string>();
  return {
    code: /^[0-9A-Z]{4}$/.test(x?.code) ? x.code : newCode(),
    title: str(x?.title, 120),
    form: x?.form && typeof x.form === 'object' && !Array.isArray(x.form) ? { ...x.form } : {},
    keys: [0, 1, 2, 3].map((i) => str(x?.keys?.[i], 8000)),
    marks: { right: num(m.right, 0, 100, 1), wrong: num(m.wrong, 0, 100, 0), blank: num(m.blank, -100, 100, 0), double: one(m.double, ['wrong', 'blank'] as const, 'wrong') },
    names: str(x?.names, 100000),
    entries: list(x?.entries).slice(0, 2000).filter((e) => {
      const id = str(e?.id, 40);
      if (!id || seen.has(id) || !Array.isArray(e.picks)) return false;
      seen.add(id);
      return true;
    }).map((e) => ({
      id: e.id, file: str(e.file, 200), roll: str(e.roll, 20), name: str(e.name, 100), set: num(e.set, -1, 3, -1), code: str(e.code, 4), o: num(e.o, 4, 5, 4),
      picks: e.picks.slice(0, 200).map((p: unknown) => (Number.isInteger(p) && (p as number) >= -2 && (p as number) < 5 ? (p as number) : -1)),
      check: list(e.check).filter((i) => Number.isInteger(i) && i >= 0 && i < 200), head: !!e.head,
    })),
  };
}
