// JSON Schema validator (draft-07 subset) and OpenAPI viewer.
import { h, stack, grid2, panel, textarea, button, notice, table, setChildren, debounce, statGrid, badge, select, input, field, row, readText, copyButton, downloadButton, dropzone, codeBlock } from '../../lib/ui';
import type { ToolMount } from '../types';
import { fromYaml } from '../data/_convert';
import { parseJson } from './_devx-ui';

// --- Validator --------------------------------------------------------------------------
interface Err {
  path: string;
  keyword: string;
  msg: string;
}
const typeOf = (v: unknown) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
const isType = (v: unknown, t: string) => (t === 'integer' ? typeof v === 'number' && Number.isInteger(v) : t === typeOf(v));
const show = (v: unknown) => {
  const s = JSON.stringify(v) ?? String(v);
  return s.length > 60 ? s.slice(0, 57) + '...' : s;
};
function equal(a: any, b: any): boolean {
  if (a === b) return true;
  if (typeOf(a) !== typeOf(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => equal(x, b[i]));
  if (a && typeof a === 'object') {
    const ka = Object.keys(a);
    return ka.length === Object.keys(b).length && ka.every((k) => Object.hasOwn(b, k) && equal(a[k], b[k]));
  }
  return false;
}
const ipv4 = /^((25[0-5]|2[0-4]\d|1?\d?\d)(\.(?!$)|$)){4}$/;
const validDate = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
};
const validTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d:([0-5]\d|60)(\.\d+)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/i.test(s);
const canUrl = (s: string) => {
  try {
    new URL(s);
    return true;
  } catch {
    return false;
  }
};
const FORMATS: Record<string, (s: string) => boolean> = {
  email: (s) => /^[^\s@]+@[^\s@]+$/.test(s) && !/\.\./.test(s),
  date: validDate,
  time: validTime,
  'date-time': (s) => /^.{10}[Tt ]/.test(s) && validDate(s.slice(0, 10)) && validTime(s.slice(11)),
  uri: (s) => /^[a-z][a-z0-9+.-]*:/i.test(s) && !/\s/.test(s) && canUrl(s),
  'uri-reference': (s) => !/\s/.test(s),
  uuid: (s) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s),
  ipv4: (s) => ipv4.test(s),
  ipv6: (s) => /^[0-9a-f:.]+$/i.test(s) && s.includes(':') && canUrl(`http://[${s}]/`),
  hostname: (s) => s.length <= 253 && s.split('.').every((l) => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(l)),
  regex: (s) => {
    try {
      new RegExp(s, 'u');
      return true;
    } catch {
      return false;
    }
  },
  'json-pointer': (s) => s === '' || /^(\/([^~/]|~[01])*)+$/.test(s),
};
const KNOWN = new Set('$schema $id $ref $defs $comment $anchor definitions title description default examples type enum const multipleOf maximum exclusiveMaximum minimum exclusiveMinimum maxLength minLength pattern format items additionalItems prefixItems contains minContains maxContains maxItems minItems uniqueItems properties patternProperties additionalProperties required propertyNames maxProperties minProperties dependencies dependentRequired dependentSchemas allOf anyOf oneOf not if then else readOnly writeOnly deprecated contentEncoding contentMediaType contentSchema'.split(' '));

export function pointer(root: any, ref: string): any {
  let cur = root;
  for (const raw of ref.replace(/^#?\/?/, '').split('/')) {
    if (raw === '') continue;
    let key = raw;
    try {
      key = decodeURIComponent(raw);
    } catch {
      /* keep the raw text */
    }
    key = key.replace(/~1/g, '/').replace(/~0/g, '~');
    if (cur === null || typeof cur !== 'object' || !Object.hasOwn(cur, key)) return undefined;
    cur = cur[key];
  }
  return cur;
}

function validate(rootSchema: any, data: unknown, checkFormat: boolean): { errors: Err[]; unknown: string[] } {
  const unknown = new Set<string>();
  const ids = new Map<string, any>();
  const index = (s: any, d = 0) => {
    if (!s || typeof s !== 'object' || d > 200) return;
    if (typeof s.$id === 'string') ids.set(s.$id, s);
    if (typeof s.$anchor === 'string') ids.set('#' + s.$anchor, s);
    for (const v of Object.values(s)) index(v, d + 1);
  };
  index(rootSchema);
  const resolve = (ref: string) => {
    if (ids.has(ref)) return ids.get(ref);
    const hash = ref.indexOf('#');
    const base = hash >= 0 ? ref.slice(0, hash) : ref;
    const frag = hash >= 0 ? ref.slice(hash) : '#';
    let root = rootSchema;
    if (base) {
      root = ids.get(base) ?? [...ids].find(([k]) => k.endsWith('/' + base))?.[1];
      if (!root) throw new Error(`$ref "${ref}" points to another document. Only references inside this schema can be resolved.`);
    }
    const r = pointer(root, frag);
    if (r === undefined) throw new Error(`$ref "${ref}" does not exist in the schema.`);
    return r;
  };
  const rx = (p: string) => {
    try {
      return new RegExp(p, 'u');
    } catch {
      try {
        return new RegExp(p);
      } catch {
        throw new Error(`The schema contains an invalid regular expression: ${p}`);
      }
    }
  };
  const run = (s: any, v: any, path: string, depth: number): Err[] => {
    if (depth > 400) throw new Error('The schema refers to itself without end. Check your $ref loops.');
    if (s === true || s === undefined) return [];
    const E: Err[] = [];
    const add = (keyword: string, msg: string, p = path) => E.push({ path: p || '/', keyword, msg });
    if (s === false) {
      add('false', 'No value is allowed here');
      return E;
    }
    if (typeOf(s) !== 'object') throw new Error(`Every schema must be an object or true/false, but found ${show(s)}.`);
    const next = (sub: any, val: any, p = path) => run(sub, val, p, depth + 1);
    const key = (k: string | number) => `${path}/${String(k).replace(/~/g, '~0').replace(/\//g, '~1')}`;
    for (const k of Object.keys(s)) if (!KNOWN.has(k)) unknown.add(k);
    if (checkFormat && typeof s.format === 'string' && !Object.hasOwn(FORMATS, s.format)) unknown.add(`format "${s.format}"`);
    if (typeof s.$ref === 'string') E.push(...next(resolve(s.$ref), v));
    if (s.type !== undefined) {
      const ts: string[] = Array.isArray(s.type) ? s.type : [s.type];
      const bad = ts.find((t) => !['string', 'number', 'integer', 'boolean', 'object', 'array', 'null'].includes(t));
      if (bad !== undefined) throw new Error(`"${String(bad)}" is not a JSON Schema type.`);
      if (!ts.some((t) => isType(v, t))) {
        add('type', `Expected ${ts.join(' or ')}, got ${typeOf(v)} (${show(v)})`);
        return E;
      }
    }
    if (Array.isArray(s.enum) && !s.enum.some((x: unknown) => equal(x, v))) add('enum', `${show(v)} is not one of ${s.enum.map(show).join(', ')}`);
    if (Object.hasOwn(s, 'const') && !equal(s.const, v)) add('const', `Must be exactly ${show(s.const)}, got ${show(v)}`);
    if (typeof v === 'number') {
      if (typeof s.minimum === 'number' && v < s.minimum) add('minimum', `${v} is less than the minimum ${s.minimum}`);
      if (typeof s.maximum === 'number' && v > s.maximum) add('maximum', `${v} is more than the maximum ${s.maximum}`);
      // Draft-04 wrote these two as true next to minimum and maximum.
      if (s.exclusiveMinimum === true && v === s.minimum) add('exclusiveMinimum', `${v} must be greater than ${s.minimum}`);
      if (s.exclusiveMaximum === true && v === s.maximum) add('exclusiveMaximum', `${v} must be less than ${s.maximum}`);
      if (typeof s.exclusiveMinimum === 'number' && v <= s.exclusiveMinimum) add('exclusiveMinimum', `${v} must be greater than ${s.exclusiveMinimum}`);
      if (typeof s.exclusiveMaximum === 'number' && v >= s.exclusiveMaximum) add('exclusiveMaximum', `${v} must be less than ${s.exclusiveMaximum}`);
      if (typeof s.multipleOf === 'number' && s.multipleOf > 0) {
        const r = v / s.multipleOf;
        if (Math.abs(r - Math.round(r)) > 1e-9 * Math.max(1, Math.abs(r))) add('multipleOf', `${v} is not a multiple of ${s.multipleOf}`);
      }
    }
    if (typeof v === 'string') {
      const len = [...v].length;
      if (typeof s.minLength === 'number' && len < s.minLength) add('minLength', `Has ${len} characters, needs at least ${s.minLength}`);
      if (typeof s.maxLength === 'number' && len > s.maxLength) add('maxLength', `Has ${len} characters, at most ${s.maxLength} allowed`);
      if (typeof s.pattern === 'string' && !rx(s.pattern).test(v)) add('pattern', `${show(v)} does not match the pattern ${s.pattern}`);
      if (checkFormat && typeof s.format === 'string' && Object.hasOwn(FORMATS, s.format) && !FORMATS[s.format](v)) add('format', `${show(v)} is not a valid ${s.format}`);
    }
    if (Array.isArray(v)) {
      if (typeof s.minItems === 'number' && v.length < s.minItems) add('minItems', `Has ${v.length} items, needs at least ${s.minItems}`);
      if (typeof s.maxItems === 'number' && v.length > s.maxItems) add('maxItems', `Has ${v.length} items, at most ${s.maxItems} allowed`);
      if (s.uniqueItems === true) {
        const seen = new Map<string, number[]>();
        outer: for (let i = 0; i < v.length; i++) {
          const k = typeOf(v[i]) + (typeof v[i] === 'object' ? (v[i] ? Object.keys(v[i]).length : '') : String(v[i]));
          const list = seen.get(k) ?? [];
          for (const j of list)
            if (equal(v[i], v[j])) {
              add('uniqueItems', `Items ${j} and ${i} are the same`);
              break outer;
            }
          list.push(i);
          seen.set(k, list);
        }
      }
      const tuple: any[] | null = Array.isArray(s.prefixItems) ? s.prefixItems : Array.isArray(s.items) ? s.items : null;
      const rest = Array.isArray(s.prefixItems) ? s.items : Array.isArray(s.items) ? s.additionalItems : s.items;
      v.forEach((x, i) => {
        if (tuple && i < tuple.length) E.push(...next(tuple[i], x, key(i)));
        else if (rest === false) add('items', `Extra item: only ${tuple?.length ?? 0} allowed`, key(i));
        else if (rest !== undefined) E.push(...next(rest, x, key(i)));
      });
      if (s.contains !== undefined) {
        const n = v.filter((x, i) => !next(s.contains, x, key(i)).length).length;
        const min = typeof s.minContains === 'number' ? s.minContains : 1;
        if (n < min) add('contains', `Needs at least ${min} matching item${min === 1 ? '' : 's'}, found ${n}`);
        if (typeof s.maxContains === 'number' && n > s.maxContains) add('maxContains', `Allows at most ${s.maxContains} matching items, found ${n}`);
      }
    }
    if (typeOf(v) === 'object') {
      const keys = Object.keys(v);
      const props = typeOf(s.properties) === 'object' ? s.properties : {};
      const pats = Object.entries(typeOf(s.patternProperties) === 'object' ? s.patternProperties : {}).map(([p, sub]) => [rx(p), sub] as const);
      if (Array.isArray(s.required)) for (const r of s.required) if (!Object.hasOwn(v, r)) add('required', `Missing required property "${r}"`);
      if (typeof s.minProperties === 'number' && keys.length < s.minProperties) add('minProperties', `Has ${keys.length} properties, needs at least ${s.minProperties}`);
      if (typeof s.maxProperties === 'number' && keys.length > s.maxProperties) add('maxProperties', `Has ${keys.length} properties, at most ${s.maxProperties} allowed`);
      for (const k of keys) {
        let known = false;
        if (Object.hasOwn(props, k)) {
          known = true;
          E.push(...next(props[k], v[k], key(k)));
        }
        for (const [re, sub] of pats)
          if (re.test(k)) {
            known = true;
            E.push(...next(sub, v[k], key(k)));
          }
        if (!known && s.additionalProperties === false) add('additionalProperties', `Property "${k}" is not allowed`, key(k));
        else if (!known && s.additionalProperties !== undefined) E.push(...next(s.additionalProperties, v[k], key(k)));
        if (s.propertyNames !== undefined) for (const e of next(s.propertyNames, k, key(k))) add('propertyNames', `Property name "${k}": ${e.msg}`, key(k));
      }
      for (const [k, dep] of Object.entries({ ...(s.dependencies ?? {}), ...(s.dependentRequired ?? {}), ...(s.dependentSchemas ?? {}) })) {
        if (!Object.hasOwn(v, k)) continue;
        if (Array.isArray(dep)) for (const r of dep) if (!Object.hasOwn(v, r)) add('dependencies', `"${r}" is required when "${k}" is present`);
        if (!Array.isArray(dep)) E.push(...next(dep, v));
      }
    }
    if (Array.isArray(s.allOf)) for (const sub of s.allOf) E.push(...next(sub, v));
    const closest = (subs: Err[][]) => {
      const best = subs.reduce((a, b) => (b.length < a.length ? b : a));
      return best.slice(0, 2).map((e) => `${e.path}: ${e.msg}`).join('; ');
    };
    if (Array.isArray(s.anyOf) && s.anyOf.length) {
      const r = s.anyOf.map((sub: any) => next(sub, v));
      if (!r.some((x: Err[]) => !x.length)) add('anyOf', `Matches none of the ${r.length} allowed options. Closest: ${closest(r)}`);
    }
    if (Array.isArray(s.oneOf) && s.oneOf.length) {
      const r = s.oneOf.map((sub: any) => next(sub, v));
      const n = r.filter((x: Err[]) => !x.length).length;
      if (n === 0) add('oneOf', `Matches none of the ${r.length} options. Closest: ${closest(r)}`);
      if (n > 1) add('oneOf', `Matches ${n} options, but must match exactly one`);
    }
    if (s.not !== undefined && !next(s.not, v).length) add('not', 'Matches a schema that is not allowed here');
    if (s.if !== undefined) {
      const branch = !next(s.if, v).length ? s.then : s.else;
      if (branch !== undefined) E.push(...next(branch, v));
    }
    return E;
  };
  return { errors: run(rootSchema, data, '', 0), unknown: [...unknown] };
}

const SCHEMA = JSON.stringify(
  {
    $schema: 'http://json-schema.org/draft-07/schema#',
    type: 'object',
    required: ['name', 'email', 'age'],
    properties: {
      name: { type: 'string', minLength: 2 },
      email: { type: 'string', format: 'email' },
      age: { type: 'integer', minimum: 18 },
      role: { enum: ['admin', 'editor', 'viewer'] },
      tags: { type: 'array', items: { type: 'string' }, uniqueItems: true },
    },
    additionalProperties: false,
  },
  null,
  2,
);
const DATA = JSON.stringify({ name: 'Asha', email: 'asha@example', age: 17, role: 'owner', tags: ['a', 'b', 'a'], extra: true }, null, 2).replace('asha@example"', 'asha.example.com"');

const validator: ToolMount = (root, ctx) => {
  const out = h('div', { class: 'tk-col' });
  let fmtOn = true;
  let report: Err[] = [];
  const run = () => {
    report = [];
    let schema: any;
    let data: unknown;
    try {
      schema = parseJson(sIn.value, 'JSON Schema');
      data = parseJson(dIn.value, 'JSON data');
      const { errors, unknown } = validate(schema, data, fmtOn);
      report = errors;
      const later = unknown.filter((k) => !k.startsWith('x-'));
      setChildren(
        out,
        errors.length ? notice(`${errors.length} problem${errors.length === 1 ? '' : 's'} found.`, 'error') : notice('Valid. The data matches the schema.', 'success'),
        errors.length ? table(['Where', 'Problem', 'Rule'], errors.map((e) => [h('code', null, e.path), e.msg, badge(e.keyword, 'bad')]), { maxRows: 500 }) : null,
        later.length ? notice(`Not checked by this tool: ${later.slice(0, 12).join(', ')}.`, 'info') : null,
      );
    } catch (e: any) {
      setChildren(out, notice(e?.message ?? String(e), 'warn'));
    }
  };
  const live = debounce(run, 150);
  const sIn = textarea({ rows: 18, mono: true, value: SCHEMA, onInput: live });
  const dIn = textarea({ rows: 18, mono: true, value: DATA, onInput: live });
  const open = (ta: HTMLTextAreaElement) => {
    const fi = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none' });
    fi.addEventListener('change', async () => {
      if (fi.files?.[0]) ta.value = await readText(fi.files[0]);
      fi.value = '';
      run();
    });
    const tidy = button('Format', { size: 'sm', variant: 'ghost', onClick: () => { try { ta.value = JSON.stringify(JSON.parse(ta.value), null, 2); } catch { run(); } } });
    return [fi, tidy, button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fi.click() })];
  };
  const f = h('input', { type: 'checkbox', checked: true });
  f.addEventListener('change', () => { fmtOn = f.checked; run(); });
  root.append(
    stack(
      grid2(panel({ title: 'JSON Schema', actions: open(sIn) }, sIn), panel({ title: 'JSON data', actions: open(dIn) }, dIn)),
      panel(
        { title: 'Result', actions: [copyButton(() => report.map((e) => `${e.path}\t${e.msg}\t(${e.keyword})`).join('\n') || 'Valid')] },
        h('label', { class: 'tk-check' }, f, h('span', null, 'Check formats (email, date, uuid, uri...)')),
        out,
      ),
    ),
  );
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => { dIn.value = t; run(); });
  run();
};

// --- OpenAPI viewer -----------------------------------------------------------------------
const OAS = `openapi: 3.0.3
info:
  title: Bookshop API
  version: 1.2.0
  description: A small example API.
servers:
  - url: https://api.example.com/v1
tags:
  - name: Books
paths:
  /books:
    get:
      tags: [Books]
      summary: List books
      parameters:
        - name: author
          in: query
          schema: { type: string }
        - name: limit
          in: query
          schema: { type: integer, default: 20 }
      responses:
        '200':
          description: A page of books
          content:
            application/json:
              schema:
                type: array
                items: { $ref: '#/components/schemas/Book' }
    post:
      tags: [Books]
      summary: Add a book
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/Book' }
      responses:
        '201': { description: Created }
        '422': { description: Validation error }
  /books/{id}:
    parameters:
      - name: id
        in: path
        required: true
        schema: { type: string, format: uuid }
    get:
      tags: [Books]
      summary: Get one book
      responses:
        '200': { description: The book }
        '404': { description: Not found }
    delete:
      tags: [Books]
      summary: Delete a book
      deprecated: true
      responses:
        '204': { description: Deleted }
components:
  securitySchemes:
    bearerAuth: { type: http, scheme: bearer }
  schemas:
    Book:
      type: object
      required: [title, author]
      properties:
        id: { type: string, format: uuid }
        title: { type: string }
        author: { type: string }
        price: { type: number }
        tags:
          type: array
          items: { type: string }
`;
const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace'];

const openapi: ToolMount = (root, ctx) => {
  let rows: string[][] = [];
  const out = h('div', { class: 'tk-col' });
  const src = textarea({ rows: 14, mono: true, value: OAS, placeholder: 'Paste an OpenAPI 3 or Swagger 2 document (JSON or YAML)', onInput: debounce(() => load(), 250) });
  const filter = input({ placeholder: 'Filter by path, summary or tag', onInput: () => render() });
  const method = select([{ value: '', label: 'All methods' }, ...METHODS.map((m) => ({ value: m, label: m.toUpperCase() }))], { onChange: () => render() });
  let doc: any = null;
  let seq = 0;

  const obj = (v: any) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const deref = (v: any, d = 0): any => {
    if (v && typeof v === 'object' && typeof v.$ref === 'string' && d < 20) return v.$ref.startsWith('#') ? deref(pointer(doc, v.$ref) ?? {}, d + 1) : {};
    return v ?? {};
  };
  const typeText = (s: any, d = 0): string => {
    if (!s || typeof s !== 'object') return 'any';
    if (typeof s.$ref === 'string') return s.$ref.split('/').pop() || 'object';
    if (d > 6) return '...';
    for (const [k, sep] of [['allOf', ' & '], ['oneOf', ' | '], ['anyOf', ' | ']] as const) if (Array.isArray(s[k])) return s[k].map((x: any) => typeText(x, d + 1)).join(sep);
    const t = Array.isArray(s.type) ? s.type.join(' | ') : s.type;
    if (t === 'array') return `${typeText(s.items, d + 1)}[]`;
    if (Array.isArray(s.enum)) return s.enum.map((x: unknown) => JSON.stringify(x)).join(' | ');
    return (t ?? (s.properties ? 'object' : 'any')) + (s.format ? ` (${s.format})` : '');
  };
  /** Build an example body from a schema. */
  const example = (raw: any, d = 0): any => {
    const s = deref(raw);
    if (s.example !== undefined) return s.example;
    if (Array.isArray(s.examples) && s.examples.length) return s.examples[0];
    if (s.default !== undefined) return s.default;
    if (Array.isArray(s.enum)) return s.enum[0];
    if (d > 5) return null;
    if (Array.isArray(s.allOf)) return Object.assign({}, ...s.allOf.map((x: any) => obj(example(x, d + 1))));
    const pick = s.oneOf?.[0] ?? s.anyOf?.[0];
    if (pick) return example(pick, d + 1);
    const t = Array.isArray(s.type) ? s.type.find((x: string) => x !== 'null') : s.type;
    if (t === 'object' || s.properties) return Object.fromEntries(Object.entries(obj(s.properties)).filter(([, p]: any) => !p?.readOnly).map(([k, p]) => [k, example(p, d + 1)]));
    if (t === 'array') return [example(s.items ?? {}, d + 1)];
    if (t === 'integer' || t === 'number') return typeof s.minimum === 'number' ? s.minimum : 0;
    if (t === 'boolean') return true;
    if (s.format === 'date') return '2026-01-31';
    if (s.format === 'date-time') return '2026-01-31T10:00:00Z';
    if (s.format === 'uuid') return '3fa85f64-5717-4562-b3fc-2c963f66afa6';
    if (s.format === 'email') return 'user@example.com';
    return 'string';
  };

  interface Ep {
    m: string;
    path: string;
    op: any;
    params: any[];
    body: { type: string; schema: any; required: boolean } | null;
    tag: string;
  }
  const endpoints = (): Ep[] => {
    const list: Ep[] = [];
    const add = (paths: any, prefix = '') => {
      for (const [path, rawItem] of Object.entries(obj(paths))) {
        const item = obj(deref(rawItem));
        for (const m of METHODS) {
          const op = item[m];
          if (!op || typeof op !== 'object') continue;
          const own = (Array.isArray(op.parameters) ? op.parameters : []).map((p: any) => obj(deref(p)));
          const shared = (Array.isArray(item.parameters) ? item.parameters : []).map((p: any) => obj(deref(p))).filter((p: any) => !own.some((x: any) => x.name === p.name && x.in === p.in));
          const all = [...shared, ...own];
          let body: Ep['body'] = null;
          const rb = op.requestBody ? obj(deref(op.requestBody)) : null;
          if (rb) {
            const [ct, media] = Object.entries(obj(rb.content))[0] ?? ['', {}];
            body = { type: String(ct), schema: (media as any)?.schema, required: !!rb.required };
          }
          const b2 = all.find((p) => p.in === 'body');
          if (b2) body = { type: String((op.consumes ?? doc.consumes ?? ['application/json'])[0]), schema: b2.schema, required: !!b2.required };
          list.push({ m, path: prefix + path, op, params: all.filter((p) => p.in !== 'body'), body, tag: String((Array.isArray(op.tags) && op.tags[0]) || 'Other') });
        }
      }
    };
    add(doc.paths);
    if (doc.webhooks) add(doc.webhooks, 'webhook: ');
    return list;
  };
  const baseUrl = () => {
    if (Array.isArray(doc.servers) && doc.servers[0]?.url) return String(doc.servers[0].url).replace(/\/$/, '');
    if (doc.host) return `${(Array.isArray(doc.schemes) && doc.schemes[0]) || 'https'}://${doc.host}${String(doc.basePath ?? '').replace(/\/$/, '')}`;
    return 'https://api.example.com';
  };
  const sh = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
  const curl = (e: Ep) => {
    const qs = e.params.filter((p) => p.in === 'query' && p.required).map((p) => `${encodeURIComponent(p.name)}=${encodeURIComponent(String(example(p.schema ?? p)))}`);
    const sec: string[] = [];
    const wanted = e.op.security ?? doc.security;
    const schemes = obj(doc.components?.securitySchemes ?? doc.securityDefinitions);
    for (const n of Object.keys(obj(Array.isArray(wanted) ? wanted[0] : null))) {
      const x = obj(deref(schemes[n]));
      if (x.type === 'apiKey' && x.in === 'query') qs.push(`${encodeURIComponent(x.name)}=YOUR_KEY`);
      else if (x.type === 'apiKey' && x.in === 'cookie') sec.push(`-b ${sh(`${x.name}=YOUR_KEY`)}`);
      else if (x.type === 'apiKey') sec.push(`-H ${sh(`${x.name}: YOUR_KEY`)}`);
      else if (x.type === 'basic' || String(x.scheme).toLowerCase() === 'basic') sec.push(`-u 'USER:PASSWORD'`);
      else sec.push(`-H 'Authorization: Bearer YOUR_TOKEN'`);
    }
    const verb = e.m === 'head' ? '-I' : `-X ${e.m.toUpperCase()}`;
    const parts = [`curl ${verb} ${sh(baseUrl() + e.path + (qs.length ? '?' + qs.join('&') : ''))}`, ...sec];
    for (const p of e.params) if (p.in === 'header' && p.required) parts.push(`-H ${sh(`${p.name}: ${example(p.schema ?? p)}`)}`);
    const form = e.params.filter((p) => p.in === 'formData');
    const multi = e.body?.type === 'multipart/form-data' || form.some((p) => p.type === 'file') || (e.op.consumes ?? doc.consumes ?? [])[0] === 'multipart/form-data';
    const fieldOf = (k: string, p: any) => {
      const v = p?.type === 'file' || p?.format === 'binary' ? '@file' : example(p);
      return `${multi ? '-F' : '--data-urlencode'} ${sh(`${k}=${v && typeof v === 'object' ? JSON.stringify(v) : v}`)}`;
    };
    if (form.length) parts.push(...form.map((p) => fieldOf(p.name, p)));
    else if (e.body && (multi || e.body.type === 'application/x-www-form-urlencoded')) parts.push(...Object.entries(obj(deref(e.body.schema).properties)).map(([k, p]) => fieldOf(k, deref(p))));
    else if (e.body) {
      parts.push(`-H ${sh('Content-Type: ' + (e.body.type || 'application/json'))}`);
      parts.push(`-d ${sh(JSON.stringify(example(e.body.schema), null, 2))}`);
    }
    return parts.join(' \\\n  ');
  };
  const kindOf = (m: string) => (m === 'get' ? 'ok' : m === 'delete' ? 'bad' : ['post', 'put', 'patch'].includes(m) ? 'warn' : '') as 'ok' | 'bad' | 'warn' | '';

  function detail(e: Ep) {
    const kids: any[] = [];
    if (e.op.description) kids.push(h('p', { style: 'margin:0;white-space:pre-wrap' }, String(e.op.description)));
    if (e.params.length) kids.push(h('strong', null, 'Parameters'), table(['Name', 'In', 'Type', 'Required', 'Description'], e.params.map((p) => [h('code', null, String(p.name ?? '')), String(p.in ?? ''), typeText(p.schema ?? p), p.required ? 'Yes' : 'No', String(p.description ?? '')])));
    if (e.body) {
      const s = obj(deref(e.body.schema));
      const req = new Set(Array.isArray(s.required) ? s.required : []);
      kids.push(h('strong', null, `Request body: ${typeText(e.body.schema)} (${e.body.type || 'any type'})${e.body.required ? ', required' : ''}`));
      if (s.properties) kids.push(table(['Field', 'Type', 'Required', 'Description'], Object.entries(obj(s.properties)).map(([k, p]: any) => [h('code', null, k), typeText(p), req.has(k) ? 'Yes' : 'No', String(p?.description ?? '')])));
    }
    const res = Object.entries(obj(e.op.responses));
    if (res.length)
      kids.push(
        h('strong', null, 'Responses'),
        table(['Status', 'Description', 'Body'], res.map(([code, raw]) => {
          const r = obj(deref(raw));
          const sc = r.schema ?? (Object.values(obj(r.content))[0] as any)?.schema;
          return [badge(code, /^2/.test(code) ? 'ok' : /^[45]/.test(code) ? 'bad' : ''), String(r.description ?? ''), sc ? typeText(sc) : ''];
        })),
      );
    const c = curl(e);
    kids.push(panel({ title: 'curl', actions: [copyButton(() => c)] }, codeBlock(c)));
    return kids;
  }

  function render() {
    if (!doc) return;
    const all = endpoints();
    rows = all.map((e) => [e.m.toUpperCase(), e.path, e.tag, String(e.op.summary ?? ''), String(e.op.operationId ?? ''), e.op.deprecated ? 'yes' : '']);
    const q = filter.value.trim().toLowerCase();
    const list = all.filter((e) => (!method.value || e.m === method.value) && (!q || `${e.path} ${e.op.summary ?? ''} ${e.tag} ${e.op.operationId ?? ''}`.toLowerCase().includes(q)));
    const groups = new Map<string, Ep[]>();
    for (const e of list) groups.set(e.tag, [...(groups.get(e.tag) ?? []), e]);
    const info = obj(doc.info);
    const schemas = Object.keys(obj(doc.components?.schemas ?? doc.definitions));
    setChildren(
      out,
      statGrid([
        { label: String(info.title ?? 'API'), value: `v${info.version ?? '?'}`, hint: doc.openapi ? `OpenAPI ${doc.openapi}` : `Swagger ${doc.swagger}` },
        { label: 'Endpoints', value: all.length },
        { label: 'Schemas', value: schemas.length },
        { label: 'Base URL', value: baseUrl() },
      ]),
      list.length ? null : notice(all.length ? 'No endpoint matches this filter.' : 'This document has no endpoints under "paths".', 'info'),
      [...groups].map(([tag, eps]) =>
        panel(
          `${tag} (${eps.length})`,
          eps.slice(0, 500).map((e) => {
            const body = h('div', { class: 'tk-col', style: 'padding:12px 0 4px' });
            const d = h(
              'details',
              { style: 'border:1px solid var(--border);border-radius:var(--radius);padding:10px 12px' },
              h(
                'summary',
                { style: 'cursor:pointer;overflow-wrap:anywhere' },
                badge(e.m.toUpperCase(), kindOf(e.m)),
                ' ',
                h('code', { style: e.op.deprecated ? 'text-decoration:line-through' : '' }, e.path),
                e.op.summary ? h('span', { style: 'color:var(--text-2)' }, `  ${e.op.summary}`) : null,
                e.op.deprecated ? [' ', badge('deprecated', 'warn')] : null,
              ),
              body,
            );
            // Details are built on first open so large documents stay quick.
            d.addEventListener('toggle', () => {
              if (!body.childNodes.length) {
                try {
                  setChildren(body, detail(e));
                } catch {
                  setChildren(body, notice('This endpoint could not be displayed because its definition is malformed.', 'warn'));
                }
              }
            });
            return d;
          }),
        ),
      ),
    );
  }
  async function load() {
    const my = ++seq;
    doc = null;
    rows = [];
    try {
      if (!src.value.trim()) return setChildren(out, notice('Paste an OpenAPI document or open a file to see its endpoints.', 'info'));
      const t = src.value.trim();
      const d: any = t[0] === '{' ? parseJson(t, 'JSON') : await fromYaml(t, false);
      if (my !== seq) return;
      if (!d || typeof d !== 'object' || (!d.openapi && !d.swagger)) throw new Error('This does not look like an OpenAPI document. It needs an "openapi" or "swagger" version field at the top.');
      doc = d;
      render();
    } catch (e: any) {
      if (my === seq) setChildren(out, notice(e?.message ?? String(e), 'error'));
    }
  }
  const csv = () => [['Method', 'Path', 'Tag', 'Summary', 'Operation ID', 'Deprecated'], ...rows].map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
  root.append(
    stack(
      panel(
        { title: 'OpenAPI document', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => { src.value = OAS; load(); } })] },
        src,
        dropzone({ ctx, compact: true, accept: '.json,.yaml,.yml,application/json', label: 'Or open a JSON or YAML file', onFiles: async (f) => { src.value = await readText(f[0]); load(); } }),
      ),
      panel({ title: 'Endpoints', actions: [downloadButton('CSV', () => (rows.length ? csv() : ''), 'endpoints.csv', 'text/csv')] }, row(field('Search', filter), field('Method', method))),
      out,
    ),
  );
  load();
};

export default { 'json-schema-validator': validator, 'openapi-viewer': openapi } as Record<string, ToolMount>;
