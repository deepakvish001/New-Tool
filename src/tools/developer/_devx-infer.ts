// Infer a small type model from sample JSON, then name every object type.
export type Kind = 'any' | 'bool' | 'int' | 'long' | 'float' | 'string' | 'date' | 'datetime' | 'array' | 'object';
export interface Ty {
  k: Kind;
  nullable?: boolean;
  of?: Ty;
  fields?: Fld[];
  /** Set by nameTypes for objects. */
  name?: string;
}
export interface Fld {
  key: string;
  t: Ty;
  optional: boolean;
}
export interface Cls {
  name: string;
  fields: Fld[];
}

export function infer(v: unknown, depth = 0): Ty {
  if (depth > 60) throw new Error('This JSON is nested too deeply (more than 60 levels).');
  if (v === null || v === undefined) return { k: 'any', nullable: true };
  if (typeof v === 'boolean') return { k: 'bool' };
  if (typeof v === 'number') return { k: !Number.isInteger(v) || Math.abs(v) >= 2 ** 63 ? 'float' : Math.abs(v) > 2147483647 ? 'long' : 'int' };
  if (typeof v === 'string') {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(v)) return { k: 'datetime' };
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return { k: 'date' };
    return { k: 'string' };
  }
  if (Array.isArray(v)) {
    let el: Ty | null = null;
    for (const x of v) el = el ? merge(el, infer(x, depth + 1)) : infer(x, depth + 1);
    return { k: 'array', of: el ?? { k: 'any' } };
  }
  return { k: 'object', fields: Object.entries(v as object).map(([key, x]) => ({ key, t: infer(x, depth + 1), optional: false })) };
}

const isNum = (k: Kind) => k === 'int' || k === 'long' || k === 'float';
const isStr = (k: Kind) => k === 'string' || k === 'date' || k === 'datetime';

export function merge(a: Ty, b: Ty): Ty {
  const nullable = !!(a.nullable || b.nullable);
  // A bare null (nullable any) takes the type of the other side.
  if (a.k === 'any' && a.nullable) return { ...b, nullable: true };
  if (b.k === 'any' && b.nullable) return { ...a, nullable: true };
  if (a.k === 'array' && b.k === 'array') {
    const ea = a.of!;
    const eb = b.of!;
    const empty = (t: Ty) => t.k === 'any' && !t.nullable;
    return { k: 'array', of: empty(ea) ? eb : empty(eb) ? ea : merge(ea, eb), nullable };
  }
  if (a.k === 'object' && b.k === 'object') {
    const mb = new Map(b.fields!.map((f) => [f.key, f]));
    const seen = new Set<string>();
    const fields: Fld[] = a.fields!.map((fa) => {
      seen.add(fa.key);
      const fb = mb.get(fa.key);
      return fb ? { key: fa.key, t: merge(fa.t, fb.t), optional: fa.optional || fb.optional } : { ...fa, optional: true };
    });
    for (const fb of b.fields!) if (!seen.has(fb.key)) fields.push({ ...fb, optional: true });
    return { k: 'object', fields, nullable };
  }
  if (a.k === b.k) return { k: a.k, nullable };
  if (isNum(a.k) && isNum(b.k)) return { k: a.k === 'float' || b.k === 'float' ? 'float' : 'long', nullable };
  if (isStr(a.k) && isStr(b.k)) return { k: 'string', nullable };
  return { k: 'any', nullable };
}

// --- Naming ----------------------------------------------------------------------
export function words(s: string): string[] {
  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
}
const cap = (w: string) => w[0].toUpperCase() + w.slice(1).toLowerCase();
export const pascal = (s: string) => {
  const r = words(s).map(cap).join('') || 'Field';
  return /^\d/.test(r) ? 'N' + r : r;
};
export const camel = (s: string) => {
  const r = words(s).map((w, i) => (i ? cap(w) : w.toLowerCase())).join('') || 'field';
  return /^\d/.test(r) ? 'n' + r : r;
};
export const snake = (s: string) => {
  const r = words(s).map((w) => w.toLowerCase()).join('_') || 'field';
  return /^\d/.test(r) ? 'n' + r : r;
};
export function singular(s: string): string {
  if (/(ss|us|is|news|series|species|data|gps|sms|dns|css|cms|aws|https|lens)$/i.test(s)) return s;
  if (/(movies|cookies|zombies|selfies|brownies|genies|calories|ties|pies|lies)$/i.test(s) && !/(properties|parties|entities|cities|duties|counties|activities|[a-z]ities|supplies|replies|companies)$/i.test(s)) return s.slice(0, -1);
  if (/ies$/i.test(s) && s.length > 4) return s.slice(0, -3) + 'y';
  if (/(aches|niches|axes)$/i.test(s) && !/(coaches|peaches|teaches|reaches|beaches|taxes)$/i.test(s)) return s.slice(0, -1);
  if (/(sses|xes|zzes|ches|shes|[tnrp]uses|\bbuses|aliases|biases|canvases|atlases|lenses)$/i.test(s)) return s.slice(0, -2);
  if (/s$/i.test(s) && s.length > 2) return s.slice(0, -1);
  return s;
}
export function pluralize(s: string): string {
  if (/[^aeiou]y$/i.test(s)) return s.slice(0, -1) + 'ies';
  if (/(s|x|z|ch|sh)$/i.test(s)) return s + 'es';
  return s + 's';
}

/** Make a set of field identifiers unique (a, a2, a3...). */
export function uniqueNames(fields: Fld[], fn: (key: string) => string): string[] {
  const used = new Set<string>();
  return fields.map((f) => {
    const base = fn(f.key);
    let n = base;
    for (let i = 2; used.has(n); i++) n = base + i;
    used.add(n);
    return n;
  });
}

const sig = (t: Ty): string =>
  (t.nullable ? '?' : '') + (t.k === 'array' ? `[${sig(t.of!)}]` : t.k === 'object' ? `{${t.fields!.map((f) => JSON.stringify(f.key) + (f.optional ? '?' : '') + sig(f.t)).join(',')}}` : t.k);

/** Give each object type a unique name. Root first. Identical shapes are shared unless share=false. */
export function nameTypes(root: Ty, rootName: string, o: { share?: boolean; reserved?: string[] } = {}): Cls[] {
  const out: Cls[] = [];
  const used = new Set((o.reserved ?? []).map((x) => x.toLowerCase()));
  const shapes = new Map<string, string>();
  const visit = (t: Ty, hint: string, parent: string) => {
    if (t.k === 'array') return visit(t.of!, singular(hint), parent);
    if (t.k !== 'object') return;
    const shape = sig({ ...t, nullable: false });
    const known = o.share === false ? undefined : shapes.get(shape);
    if (known) {
      t.name = known;
      return;
    }
    let name = pascal(hint);
    if (used.has(name.toLowerCase()) && parent) name = parent + name;
    for (let i = 2, b = name; used.has(name.toLowerCase()); i++) name = b + i;
    used.add(name.toLowerCase());
    shapes.set(shape, name);
    t.name = name;
    out.push({ name, fields: t.fields! });
    for (const f of t.fields!) visit(f.t, f.key, name);
  };
  visit(root, rootName, '');
  return out;
}

export interface Model {
  classes: Cls[];
  root: Ty;
  /** True when the JSON root is an array of the first class. */
  isList: boolean;
}
export function modelOf(value: unknown, rootName: string, o?: { share?: boolean; reserved?: string[] }): Model {
  let t = infer(value);
  const isList = t.k === 'array';
  while (t.k === 'array') t = t.of!;
  if (t.k !== 'object') throw new Error('Paste a JSON object, or an array of objects, so there are fields to turn into types.');
  return { classes: nameTypes(t, rootName || 'Root', o), root: t, isList };
}
