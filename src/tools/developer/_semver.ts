/** Semantic Versioning 2.0.0 helpers and npm-style range matching. */
export interface SemVer {
  major: number;
  minor: number;
  patch: number;
  pre: (string | number)[];
  build: string[];
}

const NUM = '0|[1-9]\\d*';
const PRE_ID = `(?:${NUM}|\\d*[a-zA-Z-][0-9a-zA-Z-]*)`;
const STRICT = new RegExp(`^(${NUM})\\.(${NUM})\\.(${NUM})(?:-(${PRE_ID}(?:\\.${PRE_ID})*))?(?:\\+([0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*))?$`);

export function parse(input: string, loose = true): SemVer | null {
  let s = input.trim();
  if (loose) s = s.replace(/^[=v\s]+/i, '');
  const m = STRICT.exec(s);
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    pre: m[4] ? m[4].split('.').map((x) => (/^\d+$/.test(x) ? Number(x) : x)) : [],
    build: m[5] ? m[5].split('.') : [],
  };
}

export function format(v: SemVer, withBuild = true) {
  return `${v.major}.${v.minor}.${v.patch}${v.pre.length ? '-' + v.pre.join('.') : ''}${withBuild && v.build.length ? '+' + v.build.join('.') : ''}`;
}

function cmpId(a: string | number, b: string | number) {
  const an = typeof a === 'number';
  const bn = typeof b === 'number';
  if (an && bn) return a === b ? 0 : (a as number) < (b as number) ? -1 : 1;
  if (an) return -1;
  if (bn) return 1;
  return a === b ? 0 : a < b ? -1 : 1;
}

export function compare(a: SemVer, b: SemVer): -1 | 0 | 1 {
  for (const k of ['major', 'minor', 'patch'] as const) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1;
  if (!a.pre.length && b.pre.length) return 1;
  if (a.pre.length && !b.pre.length) return -1;
  for (let i = 0; i < Math.max(a.pre.length, b.pre.length); i++) {
    if (a.pre[i] === undefined) return -1;
    if (b.pre[i] === undefined) return 1;
    const c = cmpId(a.pre[i], b.pre[i]);
    if (c) return c as -1 | 1;
  }
  return 0;
}

export type Release = 'major' | 'minor' | 'patch' | 'premajor' | 'preminor' | 'prepatch' | 'prerelease';

export function inc(v0: SemVer, rel: Release, id = ''): SemVer {
  const v: SemVer = { ...v0, pre: [...v0.pre], build: [] };
  const preBase = id ? [id, 0] : [0];
  switch (rel) {
    case 'major':
      if (!(v.pre.length && v.minor === 0 && v.patch === 0)) v.major++;
      v.minor = 0;
      v.patch = 0;
      v.pre = [];
      break;
    case 'minor':
      if (!(v.pre.length && v.patch === 0)) v.minor++;
      v.patch = 0;
      v.pre = [];
      break;
    case 'patch':
      if (!v.pre.length) v.patch++;
      v.pre = [];
      break;
    case 'premajor':
      v.major++;
      v.minor = 0;
      v.patch = 0;
      v.pre = preBase;
      break;
    case 'preminor':
      v.minor++;
      v.patch = 0;
      v.pre = preBase;
      break;
    case 'prepatch':
      v.patch++;
      v.pre = preBase;
      break;
    case 'prerelease':
      if (!v.pre.length) {
        v.patch++;
        v.pre = preBase;
      } else if (id && v.pre[0] !== id) v.pre = preBase;
      else {
        let i = v.pre.length;
        while (--i >= 0) {
          if (typeof v.pre[i] === 'number') {
            (v.pre[i] as number)++;
            break;
          }
        }
        if (i < 0) v.pre.push(0);
      }
      break;
  }
  return v;
}

export function diff(a: SemVer, b: SemVer): string | null {
  if (compare(a, b) === 0) return null;
  const [lo, hi] = compare(a, b) < 0 ? [a, b] : [b, a];
  const pre = lo.pre.length || hi.pre.length;
  if (lo.major !== hi.major) return pre && hi.pre.length ? 'premajor' : 'major';
  if (lo.minor !== hi.minor) return pre && hi.pre.length ? 'preminor' : 'minor';
  if (lo.patch !== hi.patch) return pre && hi.pre.length ? 'prepatch' : 'patch';
  return 'prerelease';
}

// ---------------------------------------------------------------------------
// Ranges
// ---------------------------------------------------------------------------
type Op = '<' | '<=' | '>' | '>=' | '=';
export interface Comparator {
  op: Op;
  v: SemVer;
}
const V = (major: number, minor: number, patch: number, pre: (string | number)[] = []): SemVer => ({ major, minor, patch, pre, build: [] });

interface Partial {
  M: number | null;
  m: number | null;
  p: number | null;
  pre: (string | number)[];
}
function parsePartial(s: string): Partial {
  const t = s.trim().replace(/^[=v]+/i, '');
  if (t === '' || t === '*' || /^[xX]$/.test(t)) return { M: null, m: null, p: null, pre: [] };
  const m = /^(\d+|[xX*])(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(t);
  if (!m) throw new Error(`"${s}" is not a valid version or range part.`);
  const n = (x?: string) => (x === undefined || /^[xX*]$/.test(x) ? null : Number(x));
  const M = n(m[1]);
  const mi = M === null ? null : n(m[2]);
  const p = mi === null ? null : n(m[3]);
  return { M, m: mi, p, pre: m[4] && p !== null ? m[4].split('.').map((x) => (/^\d+$/.test(x) ? Number(x) : x)) : [] };
}

function xrange(p: Partial): Comparator[] {
  if (p.M === null) return [{ op: '>=', v: V(0, 0, 0) }];
  if (p.m === null) return [{ op: '>=', v: V(p.M, 0, 0) }, { op: '<', v: V(p.M + 1, 0, 0, [0]) }];
  if (p.p === null) return [{ op: '>=', v: V(p.M, p.m, 0) }, { op: '<', v: V(p.M, p.m + 1, 0, [0]) }];
  return [{ op: '=', v: V(p.M, p.m, p.p, p.pre) }];
}

function desugar(token: string): Comparator[] {
  let m: RegExpExecArray | null;
  if ((m = /^\^(.*)$/.exec(token))) {
    const p = parsePartial(m[1]);
    if (p.M === null) return [{ op: '>=', v: V(0, 0, 0) }];
    const lo = V(p.M, p.m ?? 0, p.p ?? 0, p.pre);
    let hi: SemVer;
    if (p.M > 0 || p.m === null) hi = V(p.M + 1, 0, 0, [0]);
    else if (p.m > 0 || p.p === null) hi = V(0, p.m + 1, 0, [0]);
    else hi = V(0, 0, p.p + 1, [0]);
    return [{ op: '>=', v: lo }, { op: '<', v: hi }];
  }
  if ((m = /^~>?(.*)$/.exec(token))) {
    const p = parsePartial(m[1]);
    if (p.M === null) return [{ op: '>=', v: V(0, 0, 0) }];
    const lo = V(p.M, p.m ?? 0, p.p ?? 0, p.pre);
    const hi = p.m === null ? V(p.M + 1, 0, 0, [0]) : V(p.M, p.m + 1, 0, [0]);
    return [{ op: '>=', v: lo }, { op: '<', v: hi }];
  }
  if ((m = /^(<=|>=|<|>|=)?\s*(.*)$/.exec(token))) {
    const op = (m[1] ?? '') as Op | '';
    const p = parsePartial(m[2]);
    if (!op || op === '=') return xrange(p);
    if (p.M === null) return op === '<' || op === '>' ? [{ op: '<', v: V(0, 0, 0, [0]) }] : [{ op: '>=', v: V(0, 0, 0) }];
    const full = p.p !== null;
    if (full) return [{ op, v: V(p.M, p.m!, p.p!, p.pre) }];
    if (op === '>') return [{ op: '>=', v: p.m === null ? V(p.M + 1, 0, 0) : V(p.M, p.m + 1, 0) }];
    if (op === '>=') return [{ op: '>=', v: V(p.M, p.m ?? 0, 0) }];
    if (op === '<') return [{ op: '<', v: V(p.M, p.m ?? 0, 0, [0]) }];
    return [{ op: '<', v: p.m === null ? V(p.M + 1, 0, 0, [0]) : V(p.M, p.m + 1, 0, [0]) }];
  }
  throw new Error(`Cannot understand "${token}".`);
}

export function parseRange(range: string): Comparator[][] {
  const sets = range.split('||').map((s) => s.trim());
  return sets.map((set) => {
    const hy = /^(\S+)\s+-\s+(\S+)$/.exec(set);
    if (hy) {
      const a = parsePartial(hy[1]);
      const b = parsePartial(hy[2]);
      const out: Comparator[] = [];
      if (a.M !== null) out.push({ op: '>=', v: V(a.M, a.m ?? 0, a.p ?? 0, a.pre) });
      if (b.M !== null) {
        if (b.p !== null) out.push({ op: '<=', v: V(b.M, b.m!, b.p, b.pre) });
        else if (b.m !== null) out.push({ op: '<', v: V(b.M, b.m + 1, 0, [0]) });
        else out.push({ op: '<', v: V(b.M + 1, 0, 0, [0]) });
      }
      return out.length ? out : [{ op: '>=', v: V(0, 0, 0) }];
    }
    const tokens = set.replace(/(<=|>=|<|>|=|\^|~>?)\s+/g, '$1').split(/\s+/).filter(Boolean);
    if (!tokens.length) return [{ op: '>=', v: V(0, 0, 0) }];
    return tokens.flatMap(desugar);
  });
}

function test(c: Comparator, v: SemVer) {
  const r = compare(v, c.v);
  switch (c.op) {
    case '<':
      return r < 0;
    case '<=':
      return r <= 0;
    case '>':
      return r > 0;
    case '>=':
      return r >= 0;
    default:
      return r === 0;
  }
}

export function satisfies(v: SemVer, sets: Comparator[][], includePrerelease = false): boolean {
  return sets.some((set) => {
    if (!set.every((c) => test(c, v))) return false;
    if (v.pre.length && !includePrerelease) {
      // A prerelease only matches if a comparator in the set has a prerelease on the same [major, minor, patch].
      return set.some((c) => c.v.pre.length > 0 && c.v.major === v.major && c.v.minor === v.minor && c.v.patch === v.patch);
    }
    return true;
  });
}

export function describeSets(sets: Comparator[][]): string {
  return sets.map((set) => set.map((c) => `${c.op}${format(c.v)}`).join(' ')).join(' || ');
}

export function coerce(s: string): SemVer | null {
  const m = /(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(s);
  if (!m) return null;
  return V(Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0));
}
