/**
 * JSON engine for the JSON tools: a precise parser (line/column errors, optional
 * JSON5-style leniency), a lossless formatter (keeps big numbers and key order),
 * flatten/unflatten, schema and TypeScript generation, structural diff.
 */

export class JsonError extends Error {
  constructor(
    message: string,
    public pos: number,
    public line = 0,
    public col = 0,
  ) {
    super(message);
  }
}

export type Node =
  | { t: 'o'; e: [string, Node][] }
  | { t: 'a'; i: Node[] }
  | { t: 's'; v: string } // string
  | { t: 'n'; raw: string } // number (raw text)
  | { t: 'b'; v: boolean }
  | { t: 'z' }; // null

export function lineCol(text: string, pos: number): { line: number; col: number } {
  let line = 1;
  let last = -1;
  for (let i = 0; i < pos && i < text.length; i++)
    if (text.charCodeAt(i) === 10) {
      line++;
      last = i;
    }
  return { line, col: pos - last };
}

/** Parse JSON text into a lossless AST. lenient: allow comments, trailing commas, single quotes, unquoted keys. */
export function parseAst(text: string, lenient = false): Node {
  let i = 0;
  const n = text.length;
  const fail = (msg: string, at = i): never => {
    const { line, col } = lineCol(text, at);
    throw new JsonError(`${msg} at line ${line}, column ${col}`, at, line, col);
  };
  const desc = (at: number) => (at >= n ? 'end of input' : `'${text[at] === '\n' ? '\\n' : text[at]}'`);
  function ws() {
    for (;;) {
      const c = text.charCodeAt(i);
      if (c === 32 || c === 10 || c === 13 || c === 9 || c === 0xfeff) i++;
      else if (c === 47 && lenient && text.charCodeAt(i + 1) === 47) {
        const e = text.indexOf('\n', i);
        i = e < 0 ? n : e + 1;
      } else if (c === 47 && lenient && text.charCodeAt(i + 1) === 42) {
        const e = text.indexOf('*/', i + 2);
        if (e < 0) fail('Unclosed comment');
        i = e + 2;
      } else if (c === 47 && !lenient && (text.charCodeAt(i + 1) === 47 || text.charCodeAt(i + 1) === 42)) {
        fail('Comments are not allowed in JSON (turn on lenient mode)');
      } else if (c === 0xa0 && lenient) i++;
      else return;
    }
  }
  function str(): string {
    const q = text[i];
    if (q === "'" && !lenient) fail('Strings must use double quotes');
    i++;
    let out = '';
    let seg = i;
    const qc = q.charCodeAt(0);
    for (;;) {
      if (i >= n) fail('Unterminated string', seg - 1);
      const c = text.charCodeAt(i);
      if (c === qc) {
        out += text.slice(seg, i);
        i++;
        return out;
      }
      if (c === 92) {
        out += text.slice(seg, i);
        const e = text[i + 1];
        const map: Record<string, string> = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', "'": "'" };
        if (e === 'u') {
          const hex = text.slice(i + 2, i + 6);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail('Invalid \\u escape', i);
          out += String.fromCharCode(parseInt(hex, 16));
          i += 6;
        } else if (e in map && (e !== "'" || lenient)) {
          out += map[e];
          i += 2;
        } else if (lenient && e === '\n') {
          i += 2;
        } else fail(`Invalid escape \\${e ?? ''}`, i);
        seg = i;
        continue;
      }
      if (c < 32 && !lenient) fail(c === 10 ? 'Line break inside a string' : 'Control character inside a string');
      i++;
    }
  }
  const isDigit = (k: number) => {
    const c = text.charCodeAt(k);
    return c >= 48 && c <= 57;
  };
  function num(): Node {
    const start = i;
    if (lenient && text.charCodeAt(i) === 43) i++;
    if (text.charCodeAt(i) === 45) i++;
    if (lenient && /^(Infinity|NaN)/.test(text.slice(i, i + 8))) fail('Infinity and NaN are not valid JSON values');
    if (lenient && text[i] === '0' && (text[i + 1] === 'x' || text[i + 1] === 'X')) {
      i += 2;
      const s0 = i;
      while (/[0-9a-fA-F]/.test(text[i] ?? '')) i++;
      if (i === s0) fail('Invalid hex number');
      return { t: 'n', raw: String(parseInt(text.slice(s0, i), 16)) };
    }
    const c0 = text.charCodeAt(i);
    if (c0 === 48) {
      i++;
      if (isDigit(i)) fail('Numbers cannot have leading zeros', i - 1);
    } else if (c0 >= 49 && c0 <= 57) while (isDigit(i)) i++;
    else if (!(lenient && c0 === 46)) fail(`Unexpected ${desc(i)}`);
    if (text.charCodeAt(i) === 46) {
      i++;
      if (!isDigit(i) && !lenient) fail('Expected a digit after the decimal point');
      while (isDigit(i)) i++;
    }
    const ce = text.charCodeAt(i);
    if (ce === 101 || ce === 69) {
      i++;
      const cs = text.charCodeAt(i);
      if (cs === 43 || cs === 45) i++;
      if (!isDigit(i)) fail('Expected a digit in the exponent');
      while (isDigit(i)) i++;
    }
    let raw = text.slice(start, i);
    if (lenient && (raw.charCodeAt(0) === 43 || raw.includes('.'))) {
      raw = raw.replace(/^\+/, '').replace(/^(-?)\./, '$10.').replace(/\.(?=$|[eE])/, '');
    }
    return { t: 'n', raw };
  }
  function value(depth: number): Node {
    if (depth > 5000) fail('Nesting is too deep');
    ws();
    const c = text[i];
    if (c === '{') {
      i++;
      const e: [string, Node][] = [];
      ws();
      if (text[i] === '}') {
        i++;
        return { t: 'o', e };
      }
      for (;;) {
        ws();
        let key: string;
        if (text[i] === '"' || (lenient && text[i] === "'")) key = str();
        else if (lenient && /[A-Za-z_$À-\uffff]/.test(text[i] ?? '')) {
          const s = i;
          while (/[A-Za-z0-9_$À-\uffff]/.test(text[i] ?? '')) i++;
          key = text.slice(s, i);
        } else if (text[i] === '}' && lenient && e.length) {
          i++;
          return { t: 'o', e };
        } else if (text[i] === '}') fail('Trailing comma is not allowed in JSON', lastComma);
        else fail(text[i] === "'" ? 'Property names must use double quotes' : /[A-Za-z_$]/.test(text[i] ?? '') ? 'Property names must be in double quotes' : `Expected a property name but found ${desc(i)}`);
        ws();
        if (text[i] !== ':') fail(`Expected ':' after property name but found ${desc(i)}`);
        i++;
        const v = value(depth + 1);
        e.push([key!, v]);
        ws();
        if (text[i] === ',') {
          lastComma = i;
          i++;
          continue;
        }
        if (text[i] === '}') {
          i++;
          return { t: 'o', e };
        }
        fail(`Expected ',' or '}' after property value but found ${desc(i)}`);
      }
    }
    if (c === '[') {
      i++;
      const items: Node[] = [];
      ws();
      if (text[i] === ']') {
        i++;
        return { t: 'a', i: items };
      }
      for (;;) {
        ws();
        if (text[i] === ']') {
          if (lenient && items.length) {
            i++;
            return { t: 'a', i: items };
          }
          fail('Trailing comma is not allowed in JSON', lastComma);
        }
        items.push(value(depth + 1));
        ws();
        if (text[i] === ',') {
          lastComma = i;
          i++;
          continue;
        }
        if (text[i] === ']') {
          i++;
          return { t: 'a', i: items };
        }
        fail(`Expected ',' or ']' after array item but found ${desc(i)}`);
      }
    }
    if (c === '"' || c === "'") return { t: 's', v: str() };
    if (c === '-' || (c >= '0' && c <= '9') || (lenient && (c === '+' || c === '.'))) return num();
    if (text.startsWith('true', i)) {
      i += 4;
      return { t: 'b', v: true };
    }
    if (text.startsWith('false', i)) {
      i += 5;
      return { t: 'b', v: false };
    }
    if (text.startsWith('null', i)) {
      i += 4;
      return { t: 'z' };
    }
    if (i >= n) fail('Unexpected end of input');
    if (text.startsWith('undefined', i)) fail('undefined is not a valid JSON value');
    if (/^(True|False|None)\b/.test(text.slice(i, i + 6))) fail(`${text.slice(i).match(/^\w+/)![0]} is not valid JSON (use true, false or null)`);
    fail(`Unexpected ${desc(i)}`);
    throw 0;
  }
  let lastComma = 0;
  if (!text.trim()) throw new JsonError('Input is empty', 0, 1, 1);
  const root = value(0);
  ws();
  if (i < n) fail(`Unexpected ${desc(i)} after the end of the JSON value`);
  return root;
}

export function astToValue(node: Node): unknown {
  switch (node.t) {
    case 'o': {
      const o: Record<string, unknown> = {};
      for (const [k, v] of node.e) o[k] = astToValue(v);
      return o;
    }
    case 'a':
      return node.i.map(astToValue);
    case 's':
      return node.v;
    case 'n': {
      const n = Number(node.raw);
      return Math.abs(n) > Number.MAX_SAFE_INTEGER && /^-?\d+$/.test(node.raw) ? BigInt(node.raw) : n;
    }
    case 'b':
      return node.v;
    case 'z':
      return null;
  }
}

/**
 * Parse to a JS value with a precise error. Uses the fast native parser when possible.
 * Whole numbers too long for a JS number come back as BigInt, so write the value with toJson().
 */
export function parseJson(text: string, lenient = false): unknown {
  if (!/(?:^|[\s:,[])-?\d{16,}(?=[\s,\]}]|$)/.test(text))
    try {
      return JSON.parse(text);
    } catch {
      /* fall through: precise error message, or lenient parsing */
    }
  return astToValue(parseAst(text, lenient));
}

/** JSON.stringify that also writes BigInt values, as plain numbers. */
export function toJson(v: unknown, indent = 0): string {
  let big = false;
  const s = JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? ((big = true), `\ue0ff${x}\ue0ff`) : x), indent);
  return big ? s.replace(/"\ue0ff(-?\d+)\ue0ff"/g, '$1') : s;
}

export interface FormatOpts {
  indent?: number | string; // 0 => minified
  sortKeys?: boolean | 'desc';
  /** Keep short arrays of scalars on one line. */
  compactArrays?: boolean;
  escapeUnicode?: boolean;
  /** Trailing newline. */
  eol?: boolean;
}

const encStr = (s: string, esc: boolean) => {
  const j = JSON.stringify(s);
  return esc ? j.replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) : j;
};

export function sortAst(node: Node, desc = false): Node {
  if (node.t === 'o') {
    const e = node.e.map(([k, v]) => [k, sortAst(v, desc)] as [string, Node]);
    e.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0) * (desc ? -1 : 1));
    return { t: 'o', e };
  }
  if (node.t === 'a') return { t: 'a', i: node.i.map((x) => sortAst(x, desc)) };
  return node;
}

export function printAst(node: Node, o: FormatOpts = {}): string {
  const ind = o.indent === undefined ? 2 : o.indent;
  const unit = typeof ind === 'number' ? ' '.repeat(ind) : ind;
  const min = unit === '';
  const esc = !!o.escapeUnicode;
  const out: string[] = [];
  const scalar = (x: Node): string | null =>
    x.t === 's' ? encStr(x.v, esc) : x.t === 'n' ? x.raw : x.t === 'b' ? String(x.v) : x.t === 'z' ? 'null' : null;
  function pr(x: Node, pad: string) {
    const s = scalar(x);
    if (s !== null) return void out.push(s);
    if (x.t === 'a') {
      if (!x.i.length) return void out.push('[]');
      if (min) {
        out.push('[');
        x.i.forEach((v, k) => {
          if (k) out.push(',');
          pr(v, pad);
        });
        return void out.push(']');
      }
      if (o.compactArrays && x.i.every((v) => v.t !== 'o' && v.t !== 'a')) {
        const line = '[' + x.i.map((v) => scalar(v)).join(', ') + ']';
        if (line.length + pad.length <= 100) return void out.push(line);
      }
      const p2 = pad + unit;
      out.push('[\n');
      x.i.forEach((v, k) => {
        out.push(p2);
        pr(v, p2);
        out.push(k < x.i.length - 1 ? ',\n' : '\n');
      });
      return void out.push(pad + ']');
    }
    if (x.t === 'o') {
      if (!x.e.length) return void out.push('{}');
      if (min) {
        out.push('{');
        x.e.forEach(([k, v], idx) => {
          if (idx) out.push(',');
          out.push(encStr(k, esc), ':');
          pr(v, pad);
        });
        return void out.push('}');
      }
      const p2 = pad + unit;
      out.push('{\n');
      x.e.forEach(([k, v], idx) => {
        out.push(p2, encStr(k, esc), ': ');
        pr(v, p2);
        out.push(idx < x.e.length - 1 ? ',\n' : '\n');
      });
      return void out.push(pad + '}');
    }
  }
  pr(o.sortKeys ? sortAst(node, o.sortKeys === 'desc') : node, '');
  return out.join('') + (o.eol ? '\n' : '');
}

/** Format JSON text losslessly. Throws JsonError with position on invalid input. */
export function formatJson(text: string, o: FormatOpts & { lenient?: boolean } = {}): string {
  return printAst(parseAst(text, o.lenient), o);
}

export function stats(node: Node) {
  let objects = 0,
    arrays = 0,
    keys = 0,
    strings = 0,
    numbers = 0,
    bools = 0,
    nulls = 0,
    depth = 0;
  const walk = (x: Node, d: number) => {
    if (d > depth) depth = d;
    if (x.t === 'o') {
      objects++;
      keys += x.e.length;
      x.e.forEach(([, v]) => walk(v, d + 1));
    } else if (x.t === 'a') {
      arrays++;
      x.i.forEach((v) => walk(v, d + 1));
    } else if (x.t === 's') strings++;
    else if (x.t === 'n') numbers++;
    else if (x.t === 'b') bools++;
    else nulls++;
  };
  walk(node, 0);
  return { objects, arrays, keys, strings, numbers, bools, nulls, depth };
}

/** Find duplicate keys (JSON.parse silently keeps the last one). */
export function duplicateKeys(node: Node, path = '$', out: string[] = []): string[] {
  if (node.t === 'o') {
    const seen = new Set<string>();
    for (const [k, v] of node.e) {
      if (seen.has(k)) out.push(`${path}.${k}`);
      seen.add(k);
      duplicateKeys(v, `${path}.${k}`, out);
    }
  } else if (node.t === 'a') node.i.forEach((v, i) => duplicateKeys(v, `${path}[${i}]`, out));
  return out;
}

// --- paths ----------------------------------------------------------------------
const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
export const pathKey = (base: string, k: string | number) =>
  typeof k === 'number' ? `${base}[${k}]` : IDENT.test(k) ? `${base}.${k}` : `${base}[${JSON.stringify(k)}]`;

export const typeOf = (v: unknown): string => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v === 'bigint' ? 'number' : typeof v);

// --- flatten ----------------------------------------------------------------------
export function flatten(v: unknown, o: { sep?: string; arrays?: 'index' | 'bracket' | 'keep'; maxDepth?: number } = {}): Record<string, unknown> {
  const sep = o.sep ?? '.';
  const out: Record<string, unknown> = {};
  const walk = (x: unknown, prefix: string, depth: number) => {
    const isArr = Array.isArray(x);
    if (x !== null && typeof x === 'object' && !(isArr && o.arrays === 'keep') && depth < (o.maxDepth ?? Infinity)) {
      const entries = isArr ? (x as unknown[]).map((v, i) => [i, v] as const) : Object.entries(x as object);
      if (!entries.length) {
        if (prefix) out[prefix] = isArr ? [] : {};
        return;
      }
      for (const [k, val] of entries) {
        const key = isArr && o.arrays === 'bracket' ? `${prefix}[${k}]` : prefix ? `${prefix}${sep}${k}` : String(k);
        walk(val, key, depth + 1);
      }
    } else out[prefix] = x;
  };
  walk(v, '', 0);
  return out;
}

export function unflatten(obj: Record<string, unknown>, o: { sep?: string; arrays?: boolean } = {}): unknown {
  const sep = o.sep ?? '.';
  const root: any = {};
  for (const [key, val] of Object.entries(obj)) {
    const parts: string[] = [];
    for (const seg of sep ? key.split(sep) : [key]) {
      const m = seg.match(/^([^[\]]*)((\[\d+\])+)$/);
      if (m) {
        if (m[1]) parts.push(m[1]);
        for (const b of m[2].match(/\d+/g)!) parts.push(b);
      } else parts.push(seg);
    }
    let cur = root;
    parts.forEach((p, i) => {
      const last = i === parts.length - 1;
      if (last) cur[p] = val;
      else {
        const nextIsIndex = o.arrays !== false && /^\d+$/.test(parts[i + 1]);
        if (cur[p] === undefined || typeof cur[p] !== 'object' || cur[p] === null) cur[p] = nextIsIndex ? [] : {};
        cur = cur[p];
      }
    });
  }
  // Convert array-like objects created before index detection
  return root;
}

// --- TypeScript generation ----------------------------------------------------
export interface TsOpts {
  root?: string;
  style?: 'interface' | 'type';
  export?: boolean;
  optionalNull?: boolean;
  readonly?: boolean;
  semicolons?: boolean;
}
export function jsonToTs(value: unknown, o: TsOpts = {}): string {
  const decls: string[] = [];
  const used = new Map<string, number>();
  const sigs = new Map<string, string>();
  const pascal = (s: string) => {
    const p = s
      .replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
      .replace(/^[a-z]/, (c) => c.toUpperCase())
      .replace(/^(\d)/, '_$1');
    return p || 'Item';
  };
  const singular = (s: string) => (/ies$/i.test(s) ? s.replace(/ies$/i, 'y') : /(ss|us)$/i.test(s) ? s : s.replace(/s$/i, ''));
  const uniqueName = (base: string) => {
    const n = used.get(base) ?? 0;
    used.set(base, n + 1);
    return n ? `${base}${n + 1}` : base;
  };
  const semi = o.semicolons === false ? '' : ';';
  const ro = o.readonly ? 'readonly ' : '';
  const keyStr = (k: string) => (IDENT.test(k) ? k : JSON.stringify(k));

  function typeFor(vals: unknown[], name: string): string {
    const types = new Set<string>();
    const objs: Record<string, unknown>[] = [];
    const arrs: unknown[][] = [];
    for (const v of vals) {
      if (v === null) types.add('null');
      else if (Array.isArray(v)) arrs.push(v);
      else if (typeof v === 'object') objs.push(v as Record<string, unknown>);
      else types.add(typeof v === 'bigint' ? 'number' : typeof v);
    }
    if (objs.length) types.add(objType(objs, name));
    if (arrs.length) {
      const items = arrs.flat();
      const inner = items.length ? typeFor(items, singular(name)) : 'unknown';
      types.add(/[|&]/.test(inner) ? `(${inner})[]` : `${inner}[]`);
    }
    if (!types.size) return 'unknown';
    const list = [...types];
    return list.sort((a, b) => (a === 'null' ? 1 : b === 'null' ? -1 : 0)).join(' | ');
  }
  function objType(objs: Record<string, unknown>[], name: string): string {
    const keys: string[] = [];
    const seen = new Set<string>();
    for (const ob of objs)
      for (const k of Object.keys(ob))
        if (!seen.has(k)) {
          seen.add(k);
          keys.push(k);
        }
    const lines = keys.map((k) => {
      const present = objs.filter((ob) => k in ob);
      const optional = present.length < objs.length || (o.optionalNull && present.every((ob) => ob[k] === null));
      const t = typeFor(
        present.map((ob) => ob[k]),
        pascal(k),
      );
      return `  ${ro}${keyStr(k)}${optional ? '?' : ''}: ${t}${semi}`;
    });
    const body = lines.join('\n');
    const sig = body;
    if (sigs.has(sig)) return sigs.get(sig)!;
    const tn = uniqueName(pascal(name));
    sigs.set(sig, tn);
    const ex = o.export !== false ? 'export ' : '';
    decls.push(o.style === 'type' ? `${ex}type ${tn} = {\n${body}\n}${semi}` : `${ex}interface ${tn} {\n${body}\n}`);
    return tn;
  }
  const rootName = pascal(o.root || 'Root');
  const ex = o.export !== false ? 'export ' : '';
  if (Array.isArray(value)) {
    const inner = value.length ? typeFor(value, rootName) : 'unknown';
    decls.push(`${ex}type ${rootName}List = ${/[|&]/.test(inner) ? `(${inner})` : inner}[]${semi}`);
  } else {
    const t = typeFor([value], rootName);
    if (t !== rootName) decls.push(`${ex}type ${rootName} = ${t}${semi}`);
  }
  return decls.join('\n\n') + '\n';
}

// --- JSON Schema --------------------------------------------------------------
export function jsonSchema(value: unknown, o: { draft?: '2020-12' | '07'; required?: boolean; formats?: boolean; examples?: boolean; additional?: boolean; title?: string } = {}): Record<string, unknown> {
  const fmtOf = (s: string): string | undefined => {
    if (!o.formats) return;
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(s)) return 'date-time';
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return 'date';
    if (/^\d{2}:\d{2}(:\d{2})?$/.test(s)) return 'time';
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return 'email';
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return 'uuid';
    if (/^https?:\/\/\S+$/i.test(s)) return 'uri';
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(s)) return 'ipv4';
  };
  function schemaFor(vals: unknown[]): Record<string, unknown> {
    const groups = new Map<string, unknown[]>();
    for (const v of vals) {
      let t = typeOf(v);
      if (t === 'number' && (typeof v === 'bigint' || Number.isInteger(v))) t = 'integer';
      if (!groups.has(t)) groups.set(t, []);
      groups.get(t)!.push(v);
    }
    if (groups.has('integer') && groups.has('number')) {
      groups.get('number')!.push(...groups.get('integer')!);
      groups.delete('integer');
    }
    const parts = [...groups.entries()].map(([t, vs]) => one(t, vs));
    if (!parts.length) return {};
    if (parts.length === 1) return parts[0];
    if (parts.every((p) => Object.keys(p).length === 1)) return { type: parts.map((p) => p.type) };
    return { anyOf: parts };
  }
  function one(t: string, vs: unknown[]): Record<string, unknown> {
    if (t === 'object') {
      const objs = vs as Record<string, unknown>[];
      const keys: string[] = [];
      const seen = new Set<string>();
      for (const ob of objs) for (const k of Object.keys(ob)) if (!seen.has(k)) (seen.add(k), keys.push(k));
      const props: Record<string, unknown> = {};
      for (const k of keys) props[k] = schemaFor(objs.filter((ob) => k in ob).map((ob) => ob[k]));
      const s: Record<string, unknown> = { type: 'object', properties: props };
      if (o.required !== false) {
        const req = keys.filter((k) => objs.every((ob) => k in ob));
        if (req.length) s.required = req;
      }
      if (o.additional === false) s.additionalProperties = false;
      return s;
    }
    if (t === 'array') {
      const items = (vs as unknown[][]).flat();
      return items.length ? { type: 'array', items: schemaFor(items) } : { type: 'array' };
    }
    const s: Record<string, unknown> = { type: t };
    if (t === 'string') {
      const fm = vs.map((v) => fmtOf(v as string));
      if (fm[0] && fm.every((f) => f === fm[0])) s.format = fm[0];
    }
    if (o.examples && t !== 'null' && t !== 'boolean') s.examples = [...new Set(vs.map((v) => toJson(v)))].slice(0, 3).map((v) => parseJson(v));
    return s;
  }
  const body = schemaFor([value]);
  return {
    $schema: o.draft === '07' ? 'http://json-schema.org/draft-07/schema#' : 'https://json-schema.org/draft/2020-12/schema',
    ...(o.title ? { title: o.title } : {}),
    ...body,
  };
}

// --- Structural diff ------------------------------------------------------------
export interface Change {
  kind: 'added' | 'removed' | 'changed' | 'type';
  path: string;
  a?: unknown;
  b?: unknown;
}
export function diffJson(a: unknown, b: unknown, o: { arrayByIndex?: boolean; ignoreCase?: boolean; tolerance?: number } = {}): Change[] {
  const out: Change[] = [];
  const same = (x: unknown, y: unknown) => {
    if (typeOf(x) === 'number' && typeOf(y) === 'number' && o.tolerance) return Math.abs(Number(x) - Number(y)) <= o.tolerance;
    if (typeof x === 'string' && typeof y === 'string' && o.ignoreCase) return x.toLowerCase() === y.toLowerCase();
    return x === y;
  };
  const walk = (x: unknown, y: unknown, path: string) => {
    const tx = typeOf(x);
    const ty = typeOf(y);
    if (tx !== ty) return void out.push({ kind: 'type', path, a: x, b: y });
    if (tx === 'object') {
      const xo = x as Record<string, unknown>;
      const yo = y as Record<string, unknown>;
      for (const k of Object.keys(xo)) {
        if (!(k in yo)) out.push({ kind: 'removed', path: pathKey(path, k), a: xo[k] });
        else walk(xo[k], yo[k], pathKey(path, k));
      }
      for (const k of Object.keys(yo)) if (!(k in xo)) out.push({ kind: 'added', path: pathKey(path, k), b: yo[k] });
      return;
    }
    if (tx === 'array') {
      const xa = x as unknown[];
      const ya = y as unknown[];
      const n = Math.max(xa.length, ya.length);
      for (let i = 0; i < n; i++) {
        if (i >= xa.length) out.push({ kind: 'added', path: pathKey(path, i), b: ya[i] });
        else if (i >= ya.length) out.push({ kind: 'removed', path: pathKey(path, i), a: xa[i] });
        else walk(xa[i], ya[i], pathKey(path, i));
      }
      return;
    }
    if (!same(x, y)) out.push({ kind: 'changed', path, a: x, b: y });
  };
  walk(a, b, '$');
  return out;
}

/** Deep-sort object keys (for canonical comparisons). */
export function canonical(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === 'object') {
    const o: Record<string, unknown> = {};
    for (const k of Object.keys(v as object).sort()) o[k] = canonical((v as any)[k]);
    return o;
  }
  return v;
}

export const preview = (v: unknown, max = 80) => {
  const s = v === undefined ? 'undefined' : toJson(v);
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
};

export const SAMPLE_JSON = `{
  "store": "Tuloza Books",
  "open": true,
  "rating": 4.7,
  "address": { "city": "Bengaluru", "pin": "560001", "geo": { "lat": 12.9716, "lng": 77.5946 } },
  "tags": ["books", "stationery", "gifts"],
  "books": [
    { "id": 1, "title": "The Pragmatic Programmer", "author": "Hunt & Thomas", "price": 1250.5, "inStock": true, "published": "1999-10-20" },
    { "id": 2, "title": "Clean Code", "author": "Robert C. Martin", "price": 899, "inStock": false, "published": "2008-08-01" },
    { "id": 3, "title": "Godaan", "author": "Munshi Premchand", "price": 199, "inStock": true, "published": "1936-01-01", "language": "Hindi" }
  ],
  "manager": null
}`;
