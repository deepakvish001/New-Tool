// Generate Go structs, Python classes, Zod schemas and Rust structs from a JSON sample.
import { textTool, tools, type OptionSpec, type OptionValues } from '../../lib/factories';
import './_dev';

type Kind = 'null' | 'bool' | 'int' | 'float' | 'string' | 'any' | 'array' | 'object';
interface T {
  k: Kind;
  nullable?: boolean;
  of?: T;
  fields?: Field[];
  name?: string;
  formats?: Set<string>;
}
interface Field {
  key: string;
  t: T;
  optional: boolean;
}

function fmtOf(s: string): string {
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/.test(s)) return 'datetime';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return 'date';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return 'email';
  if (/^https?:\/\/\S+$/.test(s)) return 'url';
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return 'uuid';
  return 'text';
}

function infer(v: unknown): T {
  if (v === null) return { k: 'null' };
  if (typeof v === 'boolean') return { k: 'bool' };
  if (typeof v === 'number') return { k: Number.isInteger(v) ? 'int' : 'float' };
  if (typeof v === 'string') return { k: 'string', formats: new Set([fmtOf(v)]) };
  if (Array.isArray(v)) {
    let el: T | null = null;
    for (const x of v) el = el ? merge(el, infer(x)) : infer(x);
    return { k: 'array', of: el ?? { k: 'any' } };
  }
  const fields: Field[] = Object.entries(v as Record<string, unknown>).map(([key, x]) => ({ key, t: infer(x), optional: false }));
  return { k: 'object', fields };
}

function merge(a: T, b: T): T {
  if (a.k === 'null' && b.k === 'null') return a;
  if (a.k === 'null') return { ...b, nullable: true };
  if (b.k === 'null') return { ...a, nullable: true };
  const nullable = a.nullable || b.nullable;
  if (a.k === b.k) {
    if (a.k === 'array') return { k: 'array', of: merge(a.of!, b.of!), nullable };
    if (a.k === 'object') {
      const keys = [...new Set([...a.fields!.map((f) => f.key), ...b.fields!.map((f) => f.key)])];
      const fields = keys.map((key) => {
        const fa = a.fields!.find((f) => f.key === key);
        const fb = b.fields!.find((f) => f.key === key);
        if (fa && fb) return { key, t: merge(fa.t, fb.t), optional: fa.optional || fb.optional };
        return { key, t: (fa ?? fb)!.t, optional: true };
      });
      return { k: 'object', fields, nullable };
    }
    if (a.k === 'string') return { k: 'string', nullable, formats: new Set([...(a.formats ?? []), ...(b.formats ?? [])]) };
    return { k: a.k, nullable };
  }
  if ((a.k === 'int' && b.k === 'float') || (a.k === 'float' && b.k === 'int')) return { k: 'float', nullable };
  if (a.k === 'array' && b.k === 'array') return { k: 'array', of: { k: 'any' }, nullable };
  return { k: 'any', nullable };
}

const words = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean);
const pascal = (s: string) => words(s).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('') || 'Field';
const snake = (s: string) => words(s).map((w) => w.toLowerCase()).join('_') || 'field';
const camel = (s: string) => {
  const p = pascal(s);
  return p[0].toLowerCase() + p.slice(1);
};
function singular(s: string) {
  if (/ies$/i.test(s)) return s.slice(0, -3) + 'y';
  if (/(ss|us|is)$/i.test(s)) return s;
  if (/(x|ch|sh|ses)es$/i.test(s)) return s.slice(0, -2);
  if (/s$/i.test(s) && s.length > 3) return s.slice(0, -1);
  return s + 'Item';
}

/** Assign unique names to nested object types; returns objects in dependency order (children first). */
function nameTypes(root: T, rootName: string): T[] {
  const used = new Set<string>();
  const order: T[] = [];
  const unique = (n: string) => {
    let name = /^[A-Za-z]/.test(n) ? n : 'T' + n;
    let i = 2;
    while (used.has(name)) name = `${n}${i++}`;
    used.add(name);
    return name;
  };
  const visit = (t: T, hint: string) => {
    if (t.k === 'array') return visit(t.of!, singular(hint));
    if (t.k !== 'object') return;
    t.name = unique(pascal(hint));
    for (const f of t.fields!) visit(f.t, f.key);
    order.push(t);
  };
  visit(root, rootName);
  return order;
}

function parseSample(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch (e: any) {
    throw new Error(`Invalid JSON: ${e.message}`);
  }
}

function prepare(s: string, rootName: string) {
  if (!s.trim()) return null;
  const data = parseSample(s);
  let root = infer(data);
  let rootIsArray = false;
  if (root.k === 'array') {
    rootIsArray = true;
    root = root.of!;
  }
  const objects = root.k === 'object' ? nameTypes(root, rootName) : [];
  return { root, rootIsArray, objects };
}

// ---------------------------------------------------------------------------
// Go
// ---------------------------------------------------------------------------
const GO_INIT = new Set(['id', 'url', 'uri', 'api', 'http', 'https', 'json', 'html', 'xml', 'uuid', 'ip', 'cpu', 'sql', 'ssh', 'tcp', 'udp', 'ui', 'utf8', 'dns', 'tls', 'ttl', 'os', 'sku', 'eta']);
const goName = (k: string) => words(k).map((w) => (GO_INIT.has(w.toLowerCase()) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join('') || 'Field';

function goType(t: T, o: OptionValues, inline: boolean, depth: number): string {
  const anyT = o.useAny ? 'any' : 'interface{}';
  let base: string;
  switch (t.k) {
    case 'null':
    case 'any':
      return anyT;
    case 'bool':
      base = 'bool';
      break;
    case 'int':
      base = o.int32 ? 'int' : 'int64';
      break;
    case 'float':
      base = 'float64';
      break;
    case 'string':
      base = o.timeType && [...(t.formats ?? [])].every((f) => f === 'datetime') ? 'time.Time' : 'string';
      break;
    case 'array':
      return '[]' + goType(t.of!, o, inline, depth);
    case 'object':
      base = inline ? goStructBody(t, o, depth + 1) : t.name!;
      break;
  }
  return t.nullable && o.pointers ? '*' + base : base;
}
function goStructBody(t: T, o: OptionValues, depth: number): string {
  const pad = '\t'.repeat(depth + 1);
  const rows = t.fields!.map((f) => {
    const omit = o.omitempty && (f.optional || f.t.nullable || f.t.k === 'null') ? ',omitempty' : '';
    return [goName(f.key), goType(f.t, o, !!o.inline, depth), `\`json:"${f.key}${omit}"\``];
  });
  // Align like gofmt (single-line types only).
  const nameW = Math.max(0, ...rows.map((r) => r[0].length));
  const typeW = Math.max(0, ...rows.filter((r) => !r[1].includes('\n')).map((r) => r[1].length));
  const lines = rows.map(([n, ty, tag]) => (ty.includes('\n') ? `${pad}${n.padEnd(nameW)} ${ty} ${tag}` : `${pad}${n.padEnd(nameW)} ${ty.padEnd(typeW)} ${tag}`));
  return `struct {\n${lines.join('\n')}\n${'\t'.repeat(depth)}}`;
}
function toGo(s: string, o: OptionValues): string {
  const p = prepare(s, o.root || 'Root');
  if (!p) return '';
  const rootName = pascal(o.root || 'Root');
  const out: string[] = [];
  if (p.root.k !== 'object') out.push(`type ${rootName} ${p.rootIsArray ? '[]' : ''}${goType(p.root, o, false, 0)}`);
  else if (o.inline) out.push(`type ${p.root.name} ${goStructBody(p.root, o, 0)}`);
  else for (const t of [...p.objects].reverse()) out.push(`type ${t.name} ${goStructBody(t, o, 0)}`);
  if (p.rootIsArray && p.root.k === 'object') out.push(`// The JSON is an array: decode into []${p.root.name}`);
  const code = out.join('\n\n');
  const header = o.pkg ? `package ${o.pkg}\n\n${code.includes('time.Time') ? 'import "time"\n\n' : ''}` : '';
  return header + code;
}

// ---------------------------------------------------------------------------
// Python
// ---------------------------------------------------------------------------
const PY_KW = new Set(['False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield']);
function pyType(t: T, o: OptionValues, imports: Set<string>): string {
  let base: string;
  switch (t.k) {
    case 'null':
    case 'any':
      imports.add('Any');
      if (t.k === 'null') return o.modern ? 'Any | None' : (imports.add('Optional'), 'Optional[Any]');
      base = 'Any';
      break;
    case 'bool':
      base = 'bool';
      break;
    case 'int':
      base = 'int';
      break;
    case 'float':
      base = 'float';
      break;
    case 'string':
      base = 'str';
      break;
    case 'array':
      base = `list[${pyType(t.of!, o, imports)}]`;
      break;
    case 'object':
      base = t.name!;
      break;
  }
  if (t.nullable) {
    if (o.modern) return `${base} | None`;
    imports.add('Optional');
    return `Optional[${base}]`;
  }
  return base;
}
function toPython(s: string, o: OptionValues): string {
  const p = prepare(s, o.root || 'Root');
  if (!p) return '';
  const imports = new Set<string>();
  const blocks: string[] = [];
  const style = o.style as 'dataclass' | 'typeddict' | 'pydantic';
  for (const t of p.objects) {
    const allIdent = t.fields!.every((f) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(f.key) && !PY_KW.has(f.key));
    if (style === 'typeddict') {
      const fieldType = (f: Field) => {
        const ty = pyType(f.t, o, imports);
        if (f.optional) {
          imports.add('NotRequired');
          return `NotRequired[${ty}]`;
        }
        return ty;
      };
      if (allIdent) blocks.push(`class ${t.name}(TypedDict):\n${t.fields!.map((f) => `    ${f.key}: ${fieldType(f)}`).join('\n') || '    pass'}`);
      else blocks.push(`${t.name} = TypedDict(${JSON.stringify(t.name)}, {\n${t.fields!.map((f) => `    ${JSON.stringify(f.key)}: ${fieldType(f)},`).join('\n')}\n})`);
      continue;
    }
    const fields = [...t.fields!].sort((a, b) => Number(a.optional) - Number(b.optional));
    const lines = fields.map((f) => {
      let name = snake(f.key);
      if (PY_KW.has(name) || /^\d/.test(name)) name = name + '_';
      let ty = pyType(f.t, o, imports);
      let def = '';
      if (f.optional) {
        if (!f.t.nullable && f.t.k !== 'null') {
          if (o.modern) ty = `${ty} | None`;
          else {
            imports.add('Optional');
            ty = `Optional[${ty}]`;
          }
        }
        def = ' = None';
      }
      if (style === 'pydantic' && name !== f.key) {
        imports.add('Field');
        return `    ${name}: ${ty} = Field(${f.optional ? 'None, ' : ''}alias=${JSON.stringify(f.key)})`;
      }
      return `    ${name}: ${ty}${def}${name !== f.key && style === 'dataclass' ? `  # JSON key: ${JSON.stringify(f.key)}` : ''}`;
    });
    const decorator = style === 'dataclass' ? '@dataclass\n' : '';
    const base = style === 'pydantic' ? '(BaseModel)' : '';
    blocks.push(`${decorator}class ${t.name}${base}:\n${lines.join('\n') || '    pass'}`);
  }
  if (!p.objects.length) blocks.push(`${pascal(o.root || 'Root')} = ${p.rootIsArray ? `list[${pyType(p.root, o, imports)}]` : pyType(p.root, o, imports)}`);
  const head: string[] = ['from __future__ import annotations', ''];
  if (style === 'dataclass') head.push('from dataclasses import dataclass');
  if (style === 'pydantic') head.push(`from pydantic import BaseModel${imports.has('Field') ? ', Field' : ''}`);
  imports.delete('Field');
  if (style === 'typeddict') imports.add('TypedDict');
  if (imports.size) head.push(`from typing import ${[...imports].sort().join(', ')}`);
  const tail = p.rootIsArray && p.objects.length ? `\n\n# The JSON is an array: list[${p.root.name}]` : '';
  return `${head.join('\n')}\n\n\n${blocks.join('\n\n\n')}${tail}\n`;
}

// ---------------------------------------------------------------------------
// Zod
// ---------------------------------------------------------------------------
const jsKey = (k: string) => (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k));
function zodType(t: T, o: OptionValues): string {
  let z: string;
  switch (t.k) {
    case 'null':
      return 'z.unknown().nullable()';
    case 'any':
      z = 'z.unknown()';
      break;
    case 'bool':
      z = 'z.boolean()';
      break;
    case 'int':
      z = 'z.number().int()';
      break;
    case 'float':
      z = 'z.number()';
      break;
    case 'string': {
      z = 'z.string()';
      const f = [...(t.formats ?? [])];
      if (o.formats && f.length === 1) {
        if (f[0] === 'email') z = 'z.string().email()';
        else if (f[0] === 'url') z = 'z.string().url()';
        else if (f[0] === 'uuid') z = 'z.string().uuid()';
        else if (f[0] === 'datetime') z = 'z.string().datetime({ offset: true })';
        else if (f[0] === 'date') z = 'z.string().date()';
      }
      break;
    }
    case 'array':
      z = `z.array(${zodType(t.of!, o)})`;
      break;
    case 'object':
      z = `${t.name}Schema`;
      break;
  }
  return t.nullable ? `${z}.nullable()` : z;
}
function toZod(s: string, o: OptionValues): string {
  const p = prepare(s, o.root || 'Root');
  if (!p) return '';
  const blocks = p.objects.map((t) => {
    const lines = t.fields!.map((f) => `  ${jsKey(f.key)}: ${zodType(f.t, o)}${f.optional ? '.optional()' : ''},`);
    const obj = `z.object({\n${lines.join('\n')}\n})${o.strict ? '.strict()' : ''}`;
    return `export const ${t.name}Schema = ${obj};${o.types ? `\nexport type ${t.name} = z.infer<typeof ${t.name}Schema>;` : ''}`;
  });
  const rootName = pascal(o.root || 'Root');
  if (!p.objects.length) blocks.push(`export const ${rootName}Schema = ${p.rootIsArray ? `z.array(${zodType(p.root, o)})` : zodType(p.root, o)};${o.types ? `\nexport type ${rootName} = z.infer<typeof ${rootName}Schema>;` : ''}`);
  else if (p.rootIsArray) blocks.push(`export const ${p.root.name}ListSchema = z.array(${p.root.name}Schema);${o.types ? `\nexport type ${p.root.name}List = z.infer<typeof ${p.root.name}ListSchema>;` : ''}`);
  return `import { z } from 'zod';\n\n${blocks.join('\n\n')}\n`;
}

// ---------------------------------------------------------------------------
// Rust
// ---------------------------------------------------------------------------
const RS_KW = new Set(['as', 'break', 'const', 'continue', 'crate', 'else', 'enum', 'extern', 'false', 'fn', 'for', 'if', 'impl', 'in', 'let', 'loop', 'match', 'mod', 'move', 'mut', 'pub', 'ref', 'return', 'self', 'static', 'struct', 'super', 'trait', 'true', 'type', 'unsafe', 'use', 'where', 'while', 'async', 'await', 'dyn', 'abstract', 'become', 'box', 'do', 'final', 'macro', 'override', 'priv', 'typeof', 'unsized', 'virtual', 'yield', 'try']);
function rsType(t: T, o: OptionValues): string {
  let base: string;
  switch (t.k) {
    case 'null':
    case 'any':
      return 'serde_json::Value';
    case 'bool':
      base = 'bool';
      break;
    case 'int':
      base = 'i64';
      break;
    case 'float':
      base = 'f64';
      break;
    case 'string':
      base = 'String';
      break;
    case 'array':
      base = `Vec<${rsType(t.of!, o)}>`;
      break;
    case 'object':
      base = o.box ? t.name! : t.name!;
      break;
  }
  return t.nullable ? `Option<${base}>` : base;
}
function toRust(s: string, o: OptionValues): string {
  const p = prepare(s, o.root || 'Root');
  if (!p) return '';
  const derive = ['Debug', 'Clone', 'Serialize', 'Deserialize', ...(o.default ? ['Default'] : []), ...(o.partialEq ? ['PartialEq'] : [])].join(', ');
  const blocks = [...p.objects].reverse().map((t) => {
    const lines = t.fields!.flatMap((f) => {
      let name = snake(f.key);
      if (/^\d/.test(name)) name = 'n' + name;
      const attrs: string[] = [];
      if (RS_KW.has(name)) name = `r#${name}`;
      if (name.replace(/^r#/, '') !== f.key) attrs.push(`rename = ${JSON.stringify(f.key)}`);
      let ty = rsType(f.t, o);
      if (f.optional) {
        if (!ty.startsWith('Option<')) ty = `Option<${ty}>`;
        attrs.push('default', 'skip_serializing_if = "Option::is_none"');
      }
      return [...(attrs.length ? [`    #[serde(${attrs.join(', ')})]`] : []), `    pub ${name}: ${ty},`];
    });
    return `#[derive(${derive})]\npub struct ${t.name} {\n${lines.join('\n')}\n}`;
  });
  if (!p.objects.length) blocks.push(`pub type ${pascal(o.root || 'Root')} = ${p.rootIsArray ? `Vec<${rsType(p.root, o)}>` : rsType(p.root, o)};`);
  else if (p.rootIsArray) blocks.push(`pub type ${p.root.name}List = Vec<${p.root.name}>;`);
  return `use serde::{Deserialize, Serialize};\n\n${blocks.join('\n\n')}\n`;
}

// ---------------------------------------------------------------------------
const SAMPLE = `{
  "id": 1042,
  "userName": "jane_doe",
  "email": "jane@example.com",
  "isActive": true,
  "balance": 1520.75,
  "createdAt": "2026-03-04T10:15:30Z",
  "tags": ["admin", "beta"],
  "address": { "city": "Bengaluru", "zip": "560001", "geo": { "lat": 12.97, "lng": 77.59 } },
  "orders": [
    { "orderId": "A-1", "total": 49.5, "items": 2, "coupon": null },
    { "orderId": "A-2", "total": 12, "items": 1, "giftNote": "Happy birthday!" }
  ],
  "manager": null
}`;

const rootOpt: OptionSpec = { key: 'root', label: 'Root type name', type: 'text', default: 'User', mono: true };

function mk(transform: (s: string, o: OptionValues) => string, options: OptionSpec[], filename: string) {
  return textTool({
    options: [rootOpt, ...options],
    transform,
    initial: SAMPLE,
    sample: '[{"sku":"PEN-01","price":1.5,"stock":120,"dimensions":{"w":1,"h":14},"type":"pen"},{"sku":"NB-02","price":3,"stock":0,"discontinued":true,"type":"notebook"}]',
    mono: true,
    inputLabel: 'JSON sample',
    outputLabel: 'Generated code',
    downloadName: filename,
    acceptFile: '.json,.txt,application/json',
  });
}

export default tools({
  'json-to-go': mk(toGo, [
    { key: 'pkg', label: 'Package', type: 'text', default: 'models', mono: true, placeholder: 'empty = no package line' },
    { key: 'inline', label: 'Inline nested structs', type: 'checkbox' },
    { key: 'omitempty', label: 'omitempty on optional fields', type: 'checkbox', default: true },
    { key: 'pointers', label: 'Pointers for nullable fields', type: 'checkbox', default: true },
    { key: 'int32', label: 'Use int instead of int64', type: 'checkbox' },
    { key: 'timeType', label: 'time.Time for timestamps', type: 'checkbox' },
    { key: 'useAny', label: 'any instead of interface{}', type: 'checkbox', default: true },
  ], 'models.go'),
  'json-to-python': mk(toPython, [
    { key: 'style', label: 'Style', type: 'select', options: [{ value: 'dataclass', label: '@dataclass' }, { value: 'pydantic', label: 'Pydantic BaseModel' }, { value: 'typeddict', label: 'TypedDict' }], default: 'dataclass' },
    { key: 'modern', label: 'Use X | None (Python 3.10+)', type: 'checkbox', default: true },
  ], 'models.py'),
  'json-to-zod': mk(toZod, [
    { key: 'types', label: 'Export inferred TypeScript types', type: 'checkbox', default: true },
    { key: 'formats', label: 'Detect email, URL, UUID and date strings', type: 'checkbox', default: true },
    { key: 'strict', label: 'Strict objects (reject unknown keys)', type: 'checkbox' },
  ], 'schema.ts'),
  'json-to-rust': mk(toRust, [
    { key: 'default', label: 'Derive Default', type: 'checkbox' },
    { key: 'partialEq', label: 'Derive PartialEq', type: 'checkbox', default: true },
  ], 'models.rs'),
});
void camel;
