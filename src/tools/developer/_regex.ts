/** Regex helpers: a worker-based matcher with a timeout and a token explainer. */

export interface MatchInfo {
  index: number;
  text: string;
  groups: (string | undefined)[];
  named: Record<string, string | undefined> | null;
  spans: ([number, number] | undefined)[] | null;
}
export interface RunResult {
  ok: boolean;
  error?: string;
  matches: MatchInfo[];
  truncated: boolean;
  ms: number;
  replaced?: string;
  split?: string[];
}

const WORKER_SRC = `
const adv = (s, i, uni) => {
  if (uni && i < s.length) { const c = s.charCodeAt(i); if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) return i + 2; }
  return i + 1;
};
self.onmessage = (e) => {
  const { id, src, flags, text, replace, mode, max } = e.data;
  try {
    const uni = flags.includes('u') || flags.includes('v');
    const runFlags = flags.includes('d') ? flags : flags + 'd';
    const re = new RegExp(src, runFlags);
    const matches = [];
    let truncated = false;
    const t0 = performance.now();
    const pack = (m) => ({ index: m.index, text: m[0], groups: Array.from(m).slice(1), named: m.groups ? Object.assign({}, m.groups) : null, spans: m.indices ? Array.from(m.indices) : null });
    if (flags.includes('g')) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        if (matches.length >= max) { truncated = true; break; }
        matches.push(pack(m));
        if (m[0] === '') re.lastIndex = adv(text, re.lastIndex, uni);
      }
    } else {
      const m = re.exec(text);
      if (m) matches.push(pack(m));
    }
    const ms = performance.now() - t0;
    const out = { id, ok: true, matches, truncated, ms };
    if (mode === 'replace') out.replaced = text.replace(new RegExp(src, flags), replace);
    if (mode === 'split') out.split = text.split(new RegExp(src, flags));
    self.postMessage(out);
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.message || err), matches: [], truncated: false, ms: 0 });
  }
};`;

/** Runs regexes in a Web Worker so catastrophic backtracking cannot freeze the page. */
export class RegexRunner {
  private w: Worker | null = null;
  private url: string | null = null;
  private seq = 0;
  private pending = new Map<number, (r: RunResult) => void>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  constructor(private timeoutMs = 2000) {}

  private worker(): Worker | null {
    if (this.w) return this.w;
    try {
      this.url ??= URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
      this.w = new Worker(this.url);
      this.w.onmessage = (e) => {
        const cb = this.pending.get(e.data.id);
        if (cb) {
          this.pending.delete(e.data.id);
          if (this.timer) clearTimeout(this.timer);
          cb(e.data);
        }
      };
      return this.w;
    } catch {
      return null;
    }
  }

  run(src: string, flags: string, text: string, opts: { mode?: 'match' | 'replace' | 'split'; replace?: string; max?: number } = {}): Promise<RunResult> {
    const id = ++this.seq;
    const msg = { id, src, flags, text, replace: opts.replace ?? '', mode: opts.mode ?? 'match', max: opts.max ?? 5000 };
    const w = this.worker();
    if (!w) return Promise.resolve(runInline(msg));
    // Only the latest request matters: drop older ones.
    for (const [k, cb] of this.pending) {
      this.pending.delete(k);
      cb({ ok: false, error: 'superseded', matches: [], truncated: false, ms: 0 });
    }
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      if (this.timer) clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        if (!this.pending.has(id)) return;
        this.pending.delete(id);
        this.w?.terminate();
        this.w = null;
        resolve({ ok: false, error: `Stopped after ${this.timeoutMs / 1000} s: this pattern takes too long on this text (likely catastrophic backtracking, e.g. nested quantifiers like (a+)+).`, matches: [], truncated: false, ms: this.timeoutMs });
      }, this.timeoutMs);
      w.postMessage(msg);
    });
  }

  dispose() {
    this.w?.terminate();
    this.w = null;
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
  }
}

function runInline(msg: { src: string; flags: string; text: string; replace: string; mode: string; max: number }): RunResult {
  try {
    const re = new RegExp(msg.src, msg.flags);
    const matches: MatchInfo[] = [];
    let truncated = false;
    const t0 = performance.now();
    if (msg.flags.includes('g')) {
      let m: RegExpExecArray | null;
      while ((m = re.exec(msg.text))) {
        if (matches.length >= msg.max) {
          truncated = true;
          break;
        }
        matches.push({ index: m.index, text: m[0], groups: [...m].slice(1), named: m.groups ? { ...m.groups } : null, spans: null });
        if (m[0] === '') re.lastIndex++;
      }
    } else {
      const m = re.exec(msg.text);
      if (m) matches.push({ index: m.index, text: m[0], groups: [...m].slice(1), named: m.groups ? { ...m.groups } : null, spans: null });
    }
    const r: RunResult = { ok: true, matches, truncated, ms: performance.now() - t0 };
    if (msg.mode === 'replace') r.replaced = msg.text.replace(new RegExp(msg.src, msg.flags), msg.replace);
    if (msg.mode === 'split') r.split = msg.text.split(new RegExp(msg.src, msg.flags));
    return r;
  } catch (e: any) {
    return { ok: false, error: e?.message ?? String(e), matches: [], truncated: false, ms: 0 };
  }
}

// ---------------------------------------------------------------------------
// Explainer
// ---------------------------------------------------------------------------
export interface ExplainItem {
  token: string;
  desc: string;
  depth: number;
  kind: 'group' | 'class' | 'quant' | 'anchor' | 'escape' | 'literal' | 'alt' | 'other';
}

const ESC: Record<string, string> = {
  d: 'a digit (0-9)',
  D: 'any character that is not a digit',
  w: 'a word character (letter, digit or underscore)',
  W: 'any character that is not a word character',
  s: 'a whitespace character (space, tab, newline…)',
  S: 'any character that is not whitespace',
  b: 'a word boundary',
  B: 'a position that is not a word boundary',
  n: 'a newline',
  r: 'a carriage return',
  t: 'a tab',
  v: 'a vertical tab',
  f: 'a form feed',
  '0': 'a NUL character',
};

function escDesc(tok: string): string {
  const c = tok[1];
  if (ESC[c]) return ESC[c];
  if (/^\\x[0-9a-fA-F]{2}$/.test(tok)) return `the character with code 0x${tok.slice(2)} (${JSON.stringify(String.fromCharCode(parseInt(tok.slice(2), 16)))})`;
  if (/^\\u[0-9a-fA-F]{4}$/.test(tok) || /^\\u\{[0-9a-fA-F]+\}$/.test(tok)) {
    const cp = parseInt(tok.replace(/[\\u{}]/g, ''), 16);
    return `the character U+${cp.toString(16).toUpperCase().padStart(4, '0')} (${String.fromCodePoint(cp)})`;
  }
  if (/^\\[pP]\{/.test(tok)) return `${c === 'P' ? 'any character NOT having' : 'a character having'} the Unicode property ${tok.slice(3, -1)}`;
  if (/^\\c[A-Za-z]$/.test(tok)) return `the control character Ctrl+${tok[2].toUpperCase()}`;
  if (/^\\[1-9]\d*$/.test(tok)) return `the same text as captured by group ${tok.slice(1)} (backreference)`;
  if (/^\\k<.+>$/.test(tok)) return `the same text as captured by the group named "${tok.slice(3, -1)}"`;
  return `the literal character "${tok.slice(1)}"`;
}

function classDesc(body: string): string {
  const neg = body.startsWith('^');
  const inner = neg ? body.slice(1) : body;
  if (neg && inner === '') return 'any character at all, including newlines';
  if (inner === '') return 'nothing (an empty class never matches)';
  const parts: string[] = [];
  let i = 0;
  while (i < inner.length) {
    let tok = inner[i];
    if (tok === '\\') {
      const m = /^\\(?:x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|u\{[0-9a-fA-F]+\}|[pP]\{[^}]+\}|c[A-Za-z]|.)/.exec(inner.slice(i));
      tok = m ? m[0] : '\\';
    }
    i += tok.length;
    if (inner[i] === '-' && i + 1 < inner.length && inner[i + 1] !== ']') {
      let end = inner[i + 1];
      if (end === '\\') {
        const m = /^\\(?:x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|.)/.exec(inner.slice(i + 1));
        end = m ? m[0] : '\\';
      }
      i += 1 + end.length;
      parts.push(`${tok}–${end}`);
    } else if (tok.startsWith('\\') && tok.length > 1) {
      const c = tok[1];
      parts.push(ESC[c] && c !== 'b' ? (ESC[c].replace(/^an? /, '') + 's') : tok.slice(1));
    } else parts.push(tok === ' ' ? 'space' : tok);
  }
  const list = parts.length > 12 ? parts.slice(0, 12).join(', ') + ', …' : parts.join(', ');
  return `${neg ? 'any character EXCEPT' : 'one character from'}: ${list}`;
}

function quantDesc(q: string): string {
  const lazy = q.endsWith('?') && q.length > 1;
  const base = lazy ? q.slice(0, -1) : q;
  let d: string;
  if (base === '*') d = 'zero or more times';
  else if (base === '+') d = 'one or more times';
  else if (base === '?') d = 'optional (zero or one time)';
  else {
    const m = /^\{(\d+)(,)?(\d+)?\}$/.exec(base)!;
    if (!m[2]) d = `exactly ${m[1]} time${m[1] === '1' ? '' : 's'}`;
    else if (!m[3]) d = `${m[1]} or more times`;
    else d = `between ${m[1]} and ${m[3]} times`;
  }
  return `…repeated ${d}${lazy ? ', as few as possible (lazy)' : base === '?' ? '' : ', as many as possible (greedy)'}`;
}

export function explainRegex(src: string, flags: string): ExplainItem[] {
  const out: ExplainItem[] = [];
  let depth = 0;
  let groupNo = 0;
  let i = 0;
  let lit = '';
  const flushLit = () => {
    if (!lit) return;
    out.push({ token: lit, desc: lit.length === 1 ? `the character "${lit}"` : `the text "${lit}"`, depth, kind: 'literal' });
    lit = '';
  };
  while (i < src.length) {
    const c = src[i];
    const rest = src.slice(i);
    let m: RegExpExecArray | null;
    // Quantifier
    if ((m = /^(?:\*|\+|\?|\{\d+(?:,\d*)?\})\??/.exec(rest)) && (out.length || lit)) {
      // Apply to the last literal character only.
      if (lit.length > 1) {
        const last = [...lit].pop()!;
        lit = lit.slice(0, -last.length);
        flushLit();
        lit = last;
      }
      flushLit();
      out.push({ token: m[0], desc: quantDesc(m[0]), depth, kind: 'quant' });
      i += m[0].length;
      continue;
    }
    if (c === '\\') {
      m = /^\\(?:x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|u\{[0-9a-fA-F]+\}|[pP]\{[^}]+\}|c[A-Za-z]|k<[^>]+>|[1-9]\d*|.)/s.exec(rest);
      const tok = m ? m[0] : '\\';
      const d = escDesc(tok);
      if (d.startsWith('the literal character')) {
        lit += tok.slice(1);
      } else {
        flushLit();
        out.push({ token: tok, desc: d, depth, kind: 'escape' });
      }
      i += tok.length;
      continue;
    }
    if (c === '[') {
      flushLit();
      let j = i + 1;
      if (src[j] === '^') j++;
      while (j < src.length && src[j] !== ']') j += src[j] === '\\' ? 2 : 1;
      const tok = src.slice(i, j + 1);
      out.push({ token: tok, desc: classDesc(src.slice(i + 1, j)), depth, kind: 'class' });
      i = j + 1;
      continue;
    }
    if (c === '(') {
      flushLit();
      let tok = '(';
      let desc: string;
      if ((m = /^\(\?<([A-Za-z_$][\w$]*)>/.exec(rest))) {
        groupNo++;
        tok = m[0];
        desc = `start of capturing group #${groupNo} named "${m[1]}"`;
      } else if (rest.startsWith('(?:')) {
        tok = '(?:';
        desc = 'start of a non-capturing group';
      } else if (rest.startsWith('(?=')) {
        tok = '(?=';
        desc = 'lookahead: followed by… (not consumed)';
      } else if (rest.startsWith('(?!')) {
        tok = '(?!';
        desc = 'negative lookahead: NOT followed by…';
      } else if (rest.startsWith('(?<=')) {
        tok = '(?<=';
        desc = 'lookbehind: preceded by…';
      } else if (rest.startsWith('(?<!')) {
        tok = '(?<!';
        desc = 'negative lookbehind: NOT preceded by…';
      } else if ((m = /^\(\?[imsx-]+:/.exec(rest))) {
        tok = m[0];
        desc = `group with inline flags ${m[0].slice(2, -1)}`;
      } else {
        groupNo++;
        desc = `start of capturing group #${groupNo}`;
      }
      out.push({ token: tok, desc, depth, kind: 'group' });
      depth++;
      i += tok.length;
      continue;
    }
    if (c === ')') {
      flushLit();
      depth = Math.max(0, depth - 1);
      out.push({ token: ')', desc: 'end of group', depth, kind: 'group' });
      i++;
      continue;
    }
    if (c === '|') {
      flushLit();
      out.push({ token: '|', desc: 'OR: alternatively match what follows', depth, kind: 'alt' });
      i++;
      continue;
    }
    if (c === '^') {
      flushLit();
      out.push({ token: '^', desc: flags.includes('m') ? 'start of a line' : 'start of the text', depth, kind: 'anchor' });
      i++;
      continue;
    }
    if (c === '$') {
      flushLit();
      out.push({ token: '$', desc: flags.includes('m') ? 'end of a line' : 'end of the text', depth, kind: 'anchor' });
      i++;
      continue;
    }
    if (c === '.') {
      flushLit();
      out.push({ token: '.', desc: flags.includes('s') ? 'any character, including newlines' : 'any character except a newline', depth, kind: 'other' });
      i++;
      continue;
    }
    lit += c;
    i++;
  }
  flushLit();
  return out;
}

export const FLAG_INFO: [string, string][] = [
  ['g', 'global: find all matches, not just the first'],
  ['i', 'ignore case'],
  ['m', 'multiline: ^ and $ match at line breaks'],
  ['s', 'dotAll: . also matches newlines'],
  ['u', 'unicode: full Unicode, \\p{…} classes'],
  ['v', 'unicodeSets: u plus set operations in classes'],
  ['y', 'sticky: match only at lastIndex'],
  ['d', 'indices: report start/end of groups'],
];
