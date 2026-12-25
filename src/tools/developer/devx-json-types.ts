// JSON sample -> typed models in other languages and schema formats.
import { textTool, type OptionSpec, type OptionValues } from '../../lib/factories';
import type { ToolMount } from '../types';
import { parseJson } from './_devx-ui';
import { modelOf, uniqueNames, pascal, camel, snake, singular, pluralize, type Cls, type Fld, type Model, type Ty } from './_devx-infer';

const SAMPLE = JSON.stringify(
  {
    id: 1024,
    order_number: 'A-1024',
    created_at: '2026-03-14T09:26:53Z',
    paid: true,
    total: 149.5,
    coupon: null,
    customer: { id: 7, full_name: 'Asha Verma', email: 'asha@example.com' },
    items: [
      { sku: 'TSHIRT-M', quantity: 2, price: 19.99, gift_note: 'Enjoy!' },
      { sku: 'MUG-01', quantity: 1, price: 9.5 },
    ],
    tags: ['priority', 'web'],
  },
  null,
  2,
);

const rootOpt = (label: string): OptionSpec => ({ key: 'root', label, type: 'text', default: 'Order', width: 'sm' });

function jsonTool(cfg: {
  label: string;
  options?: OptionSpec[];
  download: string | ((o: OptionValues) => string);
  reserved?: string[];
  share?: boolean;
  gen: (m: Model, o: OptionValues) => string;
}): ToolMount {
  return textTool({
    mono: true,
    rows: 22,
    initial: SAMPLE,
    sample: SAMPLE,
    inputLabel: 'JSON',
    outputLabel: cfg.label,
    acceptFile: '.json,application/json,.txt',
    options: [rootOpt('Root name'), ...(cfg.options ?? [])],
    downloadName: cfg.download,
    transform: (s, o) => {
      if (!s.trim()) return '';
      return cfg.gen(modelOf(parseJson(s), pascal(String(o.root || 'Root')), { reserved: cfg.reserved, share: cfg.share }), o);
    },
  });
}

const q = (s: string) => JSON.stringify(s);
/** For languages where $ starts string interpolation. */
const qd = (s: string) => JSON.stringify(s).replace(/\$/g, '\\$');
const opt = (f: Fld) => f.optional || !!f.t.nullable;
const guard = (set: Set<string>, fix: (s: string) => string) => (s: string) => (set.has(s) ? fix(s) : s);
const has = (cs: Cls[], test: (t: Ty) => boolean) => {
  const walk = (t: Ty): boolean => test(t) || (t.k === 'array' && walk(t.of!));
  return cs.some((c) => c.fields.some((f) => walk(f.t)));
};
const set = (s: string) => new Set(s.split(' '));

// --- Java ---------------------------------------------------------------------------
const JAVA = set('abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null var record yield clone finalize getClass hashCode notify notifyAll toString wait');
const java = jsonTool({
  label: 'Java',
  reserved: ['List', 'String', 'Object', 'Integer', 'Long', 'Double', 'Boolean', 'Record', 'Override', 'LocalDate', 'OffsetDateTime', 'Data', 'JsonProperty', 'SerializedName'],
  download: (o) => `${pascal(String(o.root || 'Root'))}.java`,
  options: [
    { key: 'style', label: 'Style', type: 'select', options: [{ value: 'record', label: 'Records (Java 16+)' }, { value: 'pojo', label: 'Classes with getters and setters' }, { value: 'lombok', label: 'Lombok @Data' }] },
    { key: 'lib', label: 'JSON names', type: 'select', options: [{ value: 'jackson', label: 'Jackson' }, { value: 'gson', label: 'Gson' }, { value: 'none', label: 'No annotations' }] },
    { key: 'dates', label: 'java.time dates', type: 'checkbox', default: true },
    { key: 'pkg', label: 'Package', type: 'text', placeholder: 'com.example.model', width: 'md' },
  ],
  gen: ({ classes }, o) => {
    const ty = (t: Ty, box: boolean): string => {
      switch (t.k) {
        case 'bool': return box ? 'Boolean' : 'boolean';
        case 'int': return box ? 'Integer' : 'int';
        case 'long': return box ? 'Long' : 'long';
        case 'float': return box ? 'Double' : 'double';
        case 'string': return 'String';
        case 'date': return o.dates ? 'LocalDate' : 'String';
        case 'datetime': return o.dates ? 'OffsetDateTime' : 'String';
        case 'array': return `List<${ty(t.of!, true)}>`;
        case 'object': return t.name!;
        default: return 'Object';
      }
    };
    const id = guard(JAVA, (s) => s + '_');
    const imports = new Set<string>();
    if (has(classes, (t) => t.k === 'array')) imports.add('java.util.List');
    if (o.dates && has(classes, (t) => t.k === 'date')) imports.add('java.time.LocalDate');
    if (o.dates && has(classes, (t) => t.k === 'datetime')) imports.add('java.time.OffsetDateTime');
    if (o.style === 'lombok') imports.add('lombok.Data');
    const anno = (key: string, name: string) => {
      if (o.lib === 'none' || key === name) return '';
      imports.add(o.lib === 'jackson' ? 'com.fasterxml.jackson.annotation.JsonProperty' : 'com.google.gson.annotations.SerializedName');
      return `@${o.lib === 'jackson' ? 'JsonProperty' : 'SerializedName'}(${q(key)})`;
    };
    const body = classes
      .map((c, i) => {
        const names = uniqueNames(c.fields, (k) => id(camel(k)));
        const vis = i ? '' : 'public ';
        const fs = c.fields.map((f, n) => ({ a: anno(f.key, names[n]), t: ty(f.t, opt(f)), n: names[n] }));
        if (o.style === 'record') return `${vis}record ${c.name}(\n${fs.map((f) => `    ${f.a ? f.a + ' ' : ''}${f.t} ${f.n}`).join(',\n')}\n) {}`;
        const decl = fs.map((f) => `${f.a ? `    ${f.a}\n` : ''}    private ${f.t} ${f.n};`).join('\n');
        if (o.style === 'lombok') return `@Data\n${vis}class ${c.name} {\n${decl}\n}`;
        const acc = fs
          .map((f) => {
            const P = f.n[0].toUpperCase() + f.n.slice(1);
            return `    public ${f.t} ${f.t === 'boolean' ? 'is' : 'get'}${P === 'Class_' ? 'Clazz' : P}() {\n        return ${f.n};\n    }\n\n    public void set${P}(${f.t} ${f.n}) {\n        this.${f.n} = ${f.n};\n    }`;
          })
          .join('\n\n');
        return `${vis}class ${c.name} {\n${decl}\n\n${acc}\n}`;
      })
      .join('\n\n');
    const pkg = String(o.pkg || '').trim();
    if (pkg && !/^[a-zA-Z_]\w*(\.[a-zA-Z_]\w*)*$/.test(pkg)) throw new Error('The package name is not valid. Use something like com.example.model.');
    return [pkg ? `package ${pkg};` : '', [...imports].sort().map((x) => `import ${x};`).join('\n'), body].filter(Boolean).join('\n\n') + '\n';
  },
});

// --- C# ------------------------------------------------------------------------------
const CS = set('abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using virtual void volatile while');
const csharp = jsonTool({
  label: 'C#',
  reserved: ['List', 'String', 'Object', 'DateTimeOffset', 'DateOnly', 'System', 'JsonPropertyName', 'JsonProperty', 'Newtonsoft'],
  download: (o) => `${pascal(String(o.root || 'Root'))}.cs`,
  options: [
    { key: 'style', label: 'Style', type: 'select', options: [{ value: 'class', label: 'Classes' }, { value: 'record', label: 'Records (init-only)' }, { value: 'pos', label: 'Positional records' }] },
    { key: 'lib', label: 'JSON library', type: 'select', options: [{ value: 'stj', label: 'System.Text.Json' }, { value: 'newton', label: 'Newtonsoft.Json' }, { value: 'none', label: 'No attributes' }] },
    { key: 'nn', label: 'Nullable reference types', type: 'checkbox', default: true },
    { key: 'dec', label: 'decimal instead of double', type: 'checkbox' },
    { key: 'ns', label: 'Namespace', type: 'text', placeholder: 'MyApp.Models', width: 'md' },
  ],
  gen: ({ classes }, o) => {
    const ty = (t: Ty): string =>
      ({ bool: 'bool', int: 'int', long: 'long', float: o.dec ? 'decimal' : 'double', string: 'string', date: 'DateOnly', datetime: 'DateTimeOffset', any: 'object', object: t.name!, array: '' } as Record<string, string>)[t.k] || `List<${ty(t.of!)}${t.of!.nullable && (o.nn || isVal(t.of!)) ? '?' : ''}>`;
    const isVal = (t: Ty) => ['bool', 'int', 'long', 'float', 'date', 'datetime'].includes(t.k);
    const ns = String(o.ns || '').trim();
    if (ns && !/^[A-Za-z_]\w*(\.[A-Za-z_]\w*)*$/.test(ns)) throw new Error('The namespace is not valid. Use something like MyApp.Models.');
    const usings = new Set<string>();
    if (has(classes, (t) => t.k === 'array')) usings.add('System.Collections.Generic');
    if (has(classes, (t) => t.k === 'date' || t.k === 'datetime')) usings.add('System');
    const body = classes
      .map((c) => {
        const names = uniqueNames(c.fields, (k) => {
          const p = pascal(k);
          return p === c.name ? p + 'Value' : CS.has(p) ? '@' + p : p;
        });
        const fs = c.fields.map((f, i) => {
          const nul = opt(f) && (o.nn || isVal(f.t));
          let a = '';
          if (o.lib !== 'none' && names[i] !== f.key) {
            usings.add(o.lib === 'stj' ? 'System.Text.Json.Serialization' : 'Newtonsoft.Json');
            a = o.lib === 'stj' ? `JsonPropertyName(${q(f.key)})` : `JsonProperty(${q(f.key)})`;
          }
          const def = o.nn && !nul && !isVal(f.t) ? (f.t.k === 'string' ? ' = string.Empty;' : f.t.k === 'any' ? ' = default!;' : ' = new();') : '';
          return { a, t: ty(f.t) + (nul ? '?' : ''), n: names[i], def };
        });
        if (o.style === 'pos') return `public record ${c.name}(\n${fs.map((f) => `    ${f.a ? `[property: ${f.a}] ` : ''}${f.t} ${f.n}`).join(',\n')}\n);`;
        return `public ${o.style} ${c.name}\n{\n${fs.map((f) => `${f.a ? `    [${f.a}]\n` : ''}    public ${f.t} ${f.n} { get; ${o.style === 'record' ? 'init' : 'set'}; }${f.def}`).join('\n\n')}\n}`;
      })
      .join('\n\n');
    return [[...usings].sort().map((u) => `using ${u};`).join('\n'), ns ? `namespace ${ns};` : '', body].filter(Boolean).join('\n\n') + '\n';
  },
});

// --- Kotlin -----------------------------------------------------------------------------
const KT = set('as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while');
const kotlin = jsonTool({
  label: 'Kotlin',
  reserved: ['List', 'String', 'Int', 'Long', 'Double', 'Boolean', 'Any', 'Serializable', 'SerialName', 'SerializedName', 'JsonElement', 'Json', 'JsonClass', 'JsonProperty'],
  download: (o) => `${pascal(String(o.root || 'Root'))}.kt`,
  options: [
    { key: 'lib', label: 'Serialization', type: 'select', options: [{ value: 'kx', label: 'kotlinx.serialization' }, { value: 'gson', label: 'Gson' }, { value: 'moshi', label: 'Moshi' }, { value: 'jackson', label: 'Jackson' }, { value: 'none', label: 'None' }] },
    { key: 'def', label: 'Default null for optional fields', type: 'checkbox', default: true },
    { key: 'vars', label: 'Use var', type: 'checkbox' },
    { key: 'pkg', label: 'Package', type: 'text', placeholder: 'com.example.model', width: 'md' },
  ],
  gen: ({ classes }, o) => {
    const ty = (t: Ty): string => {
      const b = t.k === 'array' ? `List<${ty(t.of!)}>` : ({ bool: 'Boolean', int: 'Int', long: 'Long', float: 'Double', string: 'String', date: 'String', datetime: 'String', any: o.lib === 'kx' ? 'JsonElement' : 'Any', object: t.name! } as Record<string, string>)[t.k];
      return b + (t.nullable ? '?' : '');
    };
    const imports = new Set<string>();
    if (o.lib === 'kx') {
      imports.add('kotlinx.serialization.Serializable');
      if (has(classes, (t) => t.k === 'any')) imports.add('kotlinx.serialization.json.JsonElement');
    }
    if (o.lib === 'moshi') imports.add('com.squareup.moshi.JsonClass');
    const A: Record<string, [string, (k: string) => string]> = {
      kx: ['kotlinx.serialization.SerialName', (k) => `@SerialName(${qd(k)})`],
      gson: ['com.google.gson.annotations.SerializedName', (k) => `@SerializedName(${qd(k)})`],
      moshi: ['com.squareup.moshi.Json', (k) => `@Json(name = ${qd(k)})`],
      jackson: ['com.fasterxml.jackson.annotation.JsonProperty', (k) => `@JsonProperty(${qd(k)})`],
    };
    const body = classes
      .map((c) => {
        if (!c.fields.length) return `${o.lib === 'kx' ? '@Serializable\n' : ''}class ${c.name}`;
        const names = uniqueNames(c.fields, camel);
        const rows = c.fields.map((f, i) => {
          const nul = opt(f);
          const t = ty({ ...f.t, nullable: nul });
          let a = '';
          if (A[o.lib] && names[i] !== f.key) {
            imports.add(A[o.lib][0]);
            a = `    ${A[o.lib][1](f.key)}\n`;
          }
          return `${a}    ${o.vars ? 'var' : 'val'} ${KT.has(names[i]) ? '`' + names[i] + '`' : names[i]}: ${t}${nul && o.def ? ' = null' : ''}`;
        });
        const head = o.lib === 'kx' ? '@Serializable\n' : o.lib === 'moshi' ? '@JsonClass(generateAdapter = true)\n' : '';
        return `${head}data class ${c.name}(\n${rows.join(',\n')}\n)`;
      })
      .join('\n\n');
    const pkg = String(o.pkg || '').trim();
    if (pkg && !/^[a-zA-Z_]\w*(\.[a-zA-Z_]\w*)*$/.test(pkg)) throw new Error('The package name is not valid. Use something like com.example.model.');
    return [pkg ? `package ${pkg}` : '', [...imports].sort().map((x) => `import ${x}`).join('\n'), body].filter(Boolean).join('\n\n') + '\n';
  },
});

// --- Swift ---------------------------------------------------------------------------------
const SW = set('associatedtype class deinit enum extension fileprivate func import init inout internal let open operator private protocol public rethrows static struct subscript typealias var break case continue default defer do else fallthrough for guard if in repeat return switch where while as Any catch false is nil super self Self throw throws true try');
const SWIFT_ANY = `/// Holds any JSON value.
enum JSONValue: Codable, Hashable {
    case string(String), number(Double), bool(Bool), array([JSONValue]), object([String: JSONValue]), null

    init(from decoder: Decoder) throws {
        let c = try decoder.singleValueContainer()
        if c.decodeNil() { self = .null }
        else if let v = try? c.decode(Bool.self) { self = .bool(v) }
        else if let v = try? c.decode(Double.self) { self = .number(v) }
        else if let v = try? c.decode(String.self) { self = .string(v) }
        else if let v = try? c.decode([JSONValue].self) { self = .array(v) }
        else { self = .object(try c.decode([String: JSONValue].self)) }
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.singleValueContainer()
        switch self {
        case .string(let v): try c.encode(v)
        case .number(let v): try c.encode(v)
        case .bool(let v): try c.encode(v)
        case .array(let v): try c.encode(v)
        case .object(let v): try c.encode(v)
        case .null: try c.encodeNil()
        }
    }
}`;
const swift = jsonTool({
  label: 'Swift',
  reserved: ['String', 'Int', 'Double', 'Bool', 'Date', 'Type', 'JSONValue', 'Codable', 'CodingKey', 'CodingKeys', 'Decoder', 'Encoder', 'Data', 'Error', 'Array', 'Optional', 'Any', 'Self', 'Protocol', 'Set', 'Hashable'],
  download: (o) => `${pascal(String(o.root || 'Root'))}.swift`,
  options: [
    { key: 'kind', label: 'Type', type: 'segmented', options: ['struct', 'class'] },
    { key: 'vars', label: 'Use var', type: 'checkbox' },
    { key: 'dates', label: 'Date for ISO timestamps', type: 'checkbox', hint: 'Set dateDecodingStrategy = .iso8601.' },
    { key: 'pub', label: 'public', type: 'checkbox' },
  ],
  gen: ({ classes, isList }, o) => {
    const p = o.pub ? 'public ' : '';
    const ty = (t: Ty): string => {
      const b = t.k === 'array' ? `[${ty(t.of!)}]` : ({ bool: 'Bool', int: 'Int', long: 'Int', float: 'Double', string: 'String', date: 'String', datetime: o.dates ? 'Date' : 'String', any: 'JSONValue', object: t.name! } as Record<string, string>)[t.k];
      return b + (t.nullable ? '?' : '');
    };
    const esc = (n: string) => (SW.has(n) ? '`' + n + '`' : n);
    const body = classes.map((c) => {
      const names = uniqueNames(c.fields, camel);
      const props = c.fields.map((f, i) => `    ${p}${o.vars ? 'var' : 'let'} ${esc(names[i])}: ${ty({ ...f.t, nullable: opt(f) })}`);
      const renamed = names.some((n, i) => n !== c.fields[i].key);
      const keys = renamed ? `\n\n    enum CodingKeys: String, CodingKey {\n${c.fields.map((f, i) => `        case ${esc(names[i])}${names[i] !== f.key ? ` = ${q(f.key)}` : ''}`).join('\n')}\n    }` : '';
      // Classes have no memberwise initializer, so write one.
      const init =
        o.kind === 'class'
          ? `\n\n    ${p}init(${c.fields.map((f, i) => `${names[i]}: ${ty({ ...f.t, nullable: opt(f) })}`).join(', ')}) {\n${names.map((n) => `        self.${n} = ${esc(n)}`).join('\n')}\n    }`
          : '';
      return `${p}${o.kind === 'class' ? 'final class' : 'struct'} ${c.name}: Codable {\n${props.join('\n')}${keys}${init}\n}`;
    });
    if (has(classes, (t) => t.k === 'any')) body.push((o.pub ? SWIFT_ANY.replace('enum JSONValue', 'public enum JSONValue').replace('    init(from', '    public init(from').replace('    func encode', '    public func encode') : SWIFT_ANY));
    const T = isList ? `[${classes[0].name}]` : classes[0].name;
    return `import Foundation\n\n${body.join('\n\n')}\n\n// Usage:\n// let value = try JSONDecoder().decode(${T}.self, from: data)\n`;
  },
});

// --- Dart -----------------------------------------------------------------------------------
const DART = set('abstract as assert async await break case catch class const continue covariant default deferred do dynamic else enum export extends extension external factory false final finally for function get hide if implements import in interface is late library mixin new null on operator part required rethrow return sealed set show static super switch sync this throw true try typedef var void when while with yield');
const dart = jsonTool({
  label: 'Dart',
  reserved: ['List', 'String', 'Object', 'Map', 'DateTime', 'Function', 'Null', 'Type', 'Never', 'Record', 'Enum'],
  download: (o) => `${snake(String(o.root || 'root'))}.dart`,
  options: [
    { key: 'dates', label: 'DateTime for ISO dates', type: 'checkbox', default: true },
    { key: 'copy', label: 'copyWith', type: 'checkbox' },
    { key: 'help', label: 'fromJsonString helper', type: 'checkbox', default: true },
  ],
  gen: ({ classes, isList }, o) => {
    const isDate = (t: Ty) => o.dates && (t.k === 'date' || t.k === 'datetime');
    const ty = (t: Ty): string => {
      if (t.k === 'any') return 'dynamic';
      const b = t.k === 'array' ? `List<${ty(t.of!)}>` : isDate(t) ? 'DateTime' : ({ bool: 'bool', int: 'int', long: 'int', float: 'double', object: t.name! } as Record<string, string>)[t.k] ?? 'String';
      return b + (t.nullable ? '?' : '');
    };
    const from = (t: Ty, e: string): string => {
      if (t.k === 'any') return e;
      const n = t.nullable;
      const wrap = (x: string) => (n ? `${e} == null ? null : ${x}` : x);
      if (isDate(t)) return wrap(`DateTime.parse(${e} as String)`);
      if (t.k === 'float') return n ? `(${e} as num?)?.toDouble()` : `(${e} as num).toDouble()`;
      if (t.k === 'object') return wrap(`${t.name}.fromJson(${e} as Map<String, dynamic>)`);
      if (t.k === 'array') return wrap(`(${e} as List<dynamic>).map((e) => ${from(t.of!, 'e')}).toList()`);
      return `${e} as ${ty(t)}`;
    };
    const needs = (t: Ty): boolean => isDate(t) || t.k === 'object' || (t.k === 'array' && needs(t.of!));
    const to = (t: Ty, e: string): string => {
      const d = t.nullable ? '?.' : '.';
      if (!needs(t)) return e;
      if (isDate(t)) return `${e}${d}toIso8601String()${t.k === 'date' ? '.substring(0, 10)' : ''}`;
      if (t.k === 'object') return `${e}${d}toJson()`;
      return `${e}${d}map((e) => ${to(t.of!, 'e')}).toList()`;
    };
    const body = classes.map((c) => {
      if (!c.fields.length) return `class ${c.name} {\n  const ${c.name}();\n\n  factory ${c.name}.fromJson(Map<String, dynamic> json) => const ${c.name}();\n\n  Map<String, dynamic> toJson() => <String, dynamic>{};\n}`;
      const names = uniqueNames(c.fields, (k) => (DART.has(camel(k)) ? camel(k) + 'Value' : camel(k)));
      const ts = c.fields.map((f) => ({ ...f.t, nullable: opt(f) }));
      const P = [
        ...c.fields.map((_, i) => `  final ${ty(ts[i])} ${names[i]};`),
        '',
        `  const ${c.name}({`,
        ...c.fields.map((_, i) => `    ${ts[i].nullable || ts[i].k === 'any' ? '' : 'required '}this.${names[i]},`),
        '  });',
        '',
        `  factory ${c.name}.fromJson(Map<String, dynamic> json) => ${c.name}(`,
        ...c.fields.map((f, i) => `        ${names[i]}: ${from(ts[i], `json[${qd(f.key)}]`)},`),
        '      );',
        '',
        '  Map<String, dynamic> toJson() => {',
        ...c.fields.map((f, i) => `        ${qd(f.key)}: ${to(ts[i], names[i])},`),
        '      };',
      ];
      if (o.copy)
        P.push('', `  ${c.name} copyWith({`, ...c.fields.map((_, i) => `    ${ty({ ...ts[i], nullable: ts[i].k !== 'any' })} ${names[i]},`), '  }) =>', `      ${c.name}(`, ...names.map((n) => `        ${n}: ${n} ?? this.${n},`), '      );');
      return `class ${c.name} {\n${P.join('\n')}\n}`;
    });
    const R = classes[0].name;
    const fn = camel(R);
    const helper = !o.help
      ? ''
      : isList
        ? `List<${R}> ${fn}ListFromJson(String source) =>\n    (jsonDecode(source) as List<dynamic>).map((e) => ${R}.fromJson(e as Map<String, dynamic>)).toList();\n\n`
        : `${R} ${fn}FromJson(String source) => ${R}.fromJson(jsonDecode(source) as Map<String, dynamic>);\n\nString ${fn}ToJson(${R} value) => jsonEncode(value.toJson());\n\n`;
    return (o.help ? "import 'dart:convert';\n\n" : '') + helper + body.join('\n\n') + '\n';
  },
});

// --- PHP ------------------------------------------------------------------------------------
const php = jsonTool({
  label: 'PHP',
  // Words PHP does not accept as a class name.
  reserved: 'abstract and array as bool break callable case catch class clone const continue datetimeimmutable declare default die do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile enum eval exit extends false final finally float fn for foreach function global goto if implements include instanceof insteadof int interface isset iterable list match mixed namespace never new null numeric object or parent print private protected public readonly require resource return self static string switch throw trait true try unset use var void while xor yield'.split(' '),
  download: (o) => `${pascal(String(o.root || 'Root'))}.php`,
  options: [
    { key: 'ro', label: 'readonly properties (PHP 8.1+)', type: 'checkbox', default: true },
    { key: 'dates', label: 'DateTimeImmutable for dates', type: 'checkbox' },
    { key: 'arr', label: 'fromArray and toArray', type: 'checkbox', default: true },
    { key: 'ns', label: 'Namespace', type: 'text', placeholder: 'App\\Data', width: 'md' },
  ],
  gen: ({ classes }, o) => {
    const isDate = (t: Ty) => o.dates && (t.k === 'date' || t.k === 'datetime');
    const base = (t: Ty): string => (isDate(t) ? '\\DateTimeImmutable' : ({ bool: 'bool', int: 'int', long: 'int', float: 'float', any: 'mixed', array: 'array', object: t.name! } as Record<string, string>)[t.k] ?? 'string');
    const doc = (t: Ty): string => (t.k === 'array' ? `list<${doc(t.of!)}>` : base(t)) + (t.nullable && t.k !== 'any' ? '|null' : '');
    const s = (k: string) => `'${k.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
    const needs = (t: Ty): boolean => isDate(t) || t.k === 'object' || (t.k === 'array' && needs(t.of!));
    const from = (t: Ty, e: string): string => {
      if (!needs(t)) return t.k === 'float' ? `(float) ${e}` : e;
      const x = isDate(t) ? `new \\DateTimeImmutable(${e})` : t.k === 'object' ? `${t.name}::fromArray(${e})` : `array_map(static fn ($v) => ${from(t.of!, '$v')}, ${e})`;
      return t.nullable ? `${e} === null ? null : ${x}` : x;
    };
    const to = (t: Ty, e: string): string => {
      if (!needs(t)) return e;
      const d = t.nullable ? '?->' : '->';
      if (isDate(t)) return `${e}${d}format(${t.k === 'date' ? "'Y-m-d'" : '\\DATE_ATOM'})`;
      if (t.k === 'object') return `${e}${d}toArray()`;
      return `${t.nullable ? `${e} === null ? null : ` : ''}array_map(static fn ($v) => ${to(t.of!, '$v')}, ${e})`;
    };
    const ns = String(o.ns || '').trim().replace(/^\\|\\$/g, '');
    if (ns && !/^[A-Za-z_]\w*(\\[A-Za-z_]\w*)*$/.test(ns)) throw new Error('The namespace is not valid. Use something like App\\Data.');
    const body = classes.map((c) => {
      const names = uniqueNames(c.fields, (k) => (camel(k) === 'this' ? 'thisValue' : camel(k)));
      // Required parameters must come before optional ones.
      const order = c.fields.map((f, i) => ({ f, n: names[i], t: { ...f.t, nullable: opt(f) } })).sort((a, b) => Number(opt(a.f)) - Number(opt(b.f)));
      const docs = order.filter((x) => x.t.k === 'array').map((x) => `     * @param ${doc(x.t)} $${x.n}`);
      const params = order.map((x) => `        public ${o.ro ? 'readonly ' : ''}${x.t.nullable && x.t.k !== 'any' ? '?' : ''}${base(x.t)} $${x.n}${x.t.nullable ? ' = null' : ''},`);
      let r = `final class ${c.name}\n{\n${docs.length ? `    /**\n${docs.join('\n')}\n     */\n` : ''}    public function __construct(\n${params.join('\n')}\n    ) {\n    }`;
      if (o.arr) {
        r += `\n\n    public static function fromArray(array $data): self\n    {\n        return new self(\n${order.map((x) => {
          const e = `$data[${s(x.f.key)}]`;
          if (!x.t.nullable) return `            ${x.n}: ${from(x.t, e)},`;
          if (!needs(x.t)) return `            ${x.n}: ${x.t.k === 'float' ? `isset(${e}) ? (float) ${e} : null` : `${e} ?? null`},`;
          return `            ${x.n}: isset(${e}) ? ${from({ ...x.t, nullable: false }, e)} : null,`;
        }).join('\n')}\n        );\n    }`;
        r += `\n\n    public function toArray(): array\n    {\n        return [\n${c.fields.map((f, i) => `            ${s(f.key)} => ${to({ ...f.t, nullable: opt(f) }, '$this->' + names[i])},`).join('\n')}\n        ];\n    }`;
      }
      return r + '\n}';
    });
    return `<?php\n\ndeclare(strict_types=1);\n${ns ? `\nnamespace ${ns};\n` : ''}\n${body.join('\n\n')}\n`;
  },
});

// --- GraphQL ----------------------------------------------------------------------------------
const graphql = jsonTool({
  label: 'GraphQL SDL',
  reserved: ['String', 'Int', 'Float', 'Boolean', 'ID', 'DateTime', 'Date', 'JSON', 'Query', 'Mutation', 'Subscription'],
  download: 'schema.graphql',
  options: [
    { key: 'kind', label: 'Generate', type: 'select', options: [{ value: 'type', label: 'Object types' }, { value: 'input', label: 'Input types' }, { value: 'both', label: 'Both' }] },
    { key: 'ids', label: 'ID type for id fields', type: 'checkbox', default: true },
    { key: 'dates', label: 'DateTime scalars', type: 'checkbox', default: true },
    { key: 'query', label: 'Add Query type', type: 'checkbox', default: true },
  ],
  gen: ({ classes }, o) => {
    const scalars = new Set<string>();
    const name = (k: string) => {
      const n = k.replace(/[^_0-9A-Za-z]/g, '_').replace(/^(\d)/, '_$1').replace(/^__+/, '_');
      return n || '_';
    };
    const ty = (t: Ty, key: string, suffix: string): string => {
      let b: string;
      if (t.k === 'array') b = `[${ty(t.of!, singular(key), suffix)}]`;
      else if (t.k === 'object') b = t.name! + suffix;
      else if (o.ids && ['int', 'long', 'string'].includes(t.k) && /(^_?id$|_id$|[a-z]Id$)/.test(key)) b = 'ID';
      else if (o.dates && t.k === 'datetime') scalars.add((b = 'DateTime'));
      else if (o.dates && t.k === 'date') scalars.add((b = 'Date'));
      else if (t.k === 'any') scalars.add((b = 'JSON'));
      // GraphQL Int is 32-bit, so larger integers fall back to Float.
      else b = ({ bool: 'Boolean', int: 'Int', long: 'Float', float: 'Float' } as Record<string, string>)[t.k] ?? 'String';
      return b + (t.nullable ? '' : '!');
    };
    const block = (kw: string, suffix: string) =>
      classes.map((c) => {
        const names = uniqueNames(c.fields, name);
        return `${kw} ${c.name}${suffix} {\n${c.fields.length ? c.fields.map((f, i) => `  ${names[i]}: ${ty({ ...f.t, nullable: opt(f) }, f.key, suffix)}`).join('\n') : '  _empty: Boolean'}\n}`;
      });
    const out = [...(o.kind !== 'input' ? block('type', '') : []), ...(o.kind !== 'type' ? block('input', 'Input') : [])];
    const R = classes[0].name;
    if (o.query && o.kind !== 'input') out.push(`type Query {\n  ${camel(R)}(id: ID!): ${R}\n  ${camel(pluralize(R)) === camel(R) ? camel(R) + 'List' : camel(pluralize(R))}: [${R}!]!\n}`);
    return [...[...scalars].sort().map((x) => `scalar ${x}`), ''].join('\n').replace(/^\n?$/, '') + (scalars.size ? '\n' : '') + out.join('\n\n') + '\n';
  },
});

// --- Mongoose ------------------------------------------------------------------------------------
const mongoose = jsonTool({
  label: 'Mongoose schema',
  reserved: ['Schema', 'Model', 'Mongoose'],
  download: (o) => `${camel(String(o.root || 'root'))}.model.${o.mod === 'ts' ? 'ts' : 'js'}`,
  options: [
    { key: 'mod', label: 'Module', type: 'segmented', options: [{ value: 'esm', label: 'ES module' }, { value: 'cjs', label: 'CommonJS' }, { value: 'ts', label: 'TypeScript' }] },
    { key: 'req', label: 'required: true on present fields', type: 'checkbox', default: true },
    { key: 'ts', label: 'timestamps', type: 'checkbox' },
    { key: 'noId', label: 'No _id on nested objects', type: 'checkbox', default: true },
  ],
  gen: ({ classes }, o) => {
    const key = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : q(k));
    const sn = (n: string) => camel(n) + 'Schema';
    const ty = (t: Ty): string =>
      t.k === 'array' ? `[${ty(t.of!)}]` : t.k === 'object' ? sn(t.name!) : ({ bool: 'Boolean', int: 'Number', long: 'Number', float: 'Number', date: 'Date', datetime: 'Date', any: 'Schema.Types.Mixed' } as Record<string, string>)[t.k] ?? 'String';
    // Children must be declared before the parents that use them.
    const by = new Map(classes.map((c) => [c.name, c]));
    const ordered: Cls[] = [];
    const seen = new Set<string>();
    const visit = (c: Cls) => {
      if (seen.has(c.name)) return;
      seen.add(c.name);
      const dep = (t: Ty) => {
        if (t.k === 'array') dep(t.of!);
        else if (t.k === 'object') visit(by.get(t.name!)!);
      };
      c.fields.forEach((f) => dep(f.t));
      ordered.push(c);
    };
    visit(classes[0]);
    const R = classes[0].name;
    const blocks = ordered.map((c) => {
      const root = c.name === R;
      const fs = c.fields.filter((f) => !(root && ['_id', '__v'].includes(f.key)) && !(root && o.ts && ['createdAt', 'updatedAt'].includes(f.key)));
      const rows = fs.map((f) => {
        const extra: string[] = [];
        if (o.req && !opt(f) && f.t.k !== 'any' && f.t.k !== 'array') extra.push('required: true');
        // A nested field called "type" would be misread by Mongoose, the long form is always safe.
        const T = ty(f.t);
        return `    ${key(f.key)}: ${extra.length || f.key === 'type' ? `{ type: ${T}${extra.length ? ', ' + extra.join(', ') : ''} }` : T},`;
      });
      const so = [root && o.ts ? 'timestamps: true' : '', !root && o.noId && !c.fields.some((f) => f.key === '_id') ? '_id: false' : ''].filter(Boolean);
      return `const ${sn(c.name)} = new Schema(\n  {\n${rows.join('\n')}\n  }${so.length ? `,\n  { ${so.join(', ')} }` : ''},\n);`;
    });
    const imp = o.mod === 'cjs' ? "const { Schema, model } = require('mongoose');" : o.mod === 'ts' ? "import { Schema, model, type InferSchemaType } from 'mongoose';" : "import mongoose from 'mongoose';\n\nconst { Schema, model } = mongoose;";
    const exp =
      o.mod === 'cjs'
        ? `module.exports = model('${R}', ${sn(R)});`
        : o.mod === 'ts'
          ? `export type ${R} = InferSchemaType<typeof ${sn(R)}>;\nexport const ${R}Model = model('${R}', ${sn(R)});`
          : `export const ${R} = model('${R}', ${sn(R)});`;
    return [imp, ...blocks, exp].join('\n\n') + '\n';
  },
});

// --- Prisma -----------------------------------------------------------------------------------------
const prisma = jsonTool({
  label: 'Prisma schema',
  share: false,
  reserved: ['String', 'Int', 'Float', 'Boolean', 'DateTime', 'Json', 'BigInt', 'Decimal', 'Bytes', 'Prisma', 'PrismaClient'],
  download: 'schema.prisma',
  options: [
    { key: 'db', label: 'Database', type: 'select', options: [{ value: 'postgresql', label: 'PostgreSQL' }, { value: 'mysql', label: 'MySQL' }, { value: 'sqlite', label: 'SQLite' }] },
    { key: 'nest', label: 'Nested objects', type: 'segmented', options: [{ value: 'rel', label: 'Related models' }, { value: 'json', label: 'Json fields' }] },
    { key: 'cuid', label: 'cuid() ids when missing', type: 'checkbox' },
    { key: 'head', label: 'Add generator and datasource', type: 'checkbox', default: true },
    { key: 'pv', label: 'Prisma version', type: 'segmented', options: [{ value: '7', label: '7' }, { value: '6', label: '6 or older' }], showIf: (v) => v.head },
  ],
  gen: ({ classes }, o) => {
    const by = new Map(classes.map((c) => [c.name, c]));
    const idOf = (c: Cls) => c.fields.find((f) => (f.key === 'id' || f.key === '_id') && ['int', 'long', 'string'].includes(f.t.k));
    const idType = (c: Cls) => {
      const f = idOf(c);
      return f ? ({ int: 'Int', long: 'BigInt' } as Record<string, string>)[f.t.k] ?? 'String' : o.cuid ? 'String' : 'Int';
    };
    const nm = (k: string) => (/^[A-Za-z]\w*$/.test(k) && !/_/.test(k) ? k : k === '_id' ? 'id' : camel(k));
    const backs = new Map<string, { parent: Cls; one: boolean }>();
    const out: string[] = [];
    const render = (c: Cls) => {
      const names = uniqueNames(c.fields, nm);
      const rows: [string, string, string][] = [];
      const idf = idOf(c);
      const kids: Cls[] = [];
      if (!idf) {
        const n = names.includes('id') ? 'pk' : 'id';
        rows.push([n, idType(c), o.cuid ? '@id @default(cuid())' : '@id @default(autoincrement())']);
      }
      c.fields.forEach((f, i) => {
        const map = names[i] !== f.key ? `@map(${q(f.key)})` : '';
        const nul = opt(f) ? '?' : '';
        if (f === idf) {
          rows.push([names[i], idType(c), ['@id', map].filter(Boolean).join(' ')]);
          return;
        }
        const t = f.t;
        if (o.nest === 'rel' && t.k === 'object') {
          const k = by.get(t.name!)!;
          rows.push([names[i], `${k.name}?`, '']);
          backs.set(k.name, { parent: c, one: true });
          kids.push(k);
          return;
        }
        if (o.nest === 'rel' && t.k === 'array' && t.of!.k === 'object') {
          const k = by.get(t.of!.name!)!;
          rows.push([names[i], `${k.name}[]`, '']);
          backs.set(k.name, { parent: c, one: false });
          kids.push(k);
          return;
        }
        const S: Record<string, string> = { bool: 'Boolean', int: 'Int', long: 'BigInt', float: 'Float', string: 'String', date: 'DateTime', datetime: 'DateTime' };
        if (t.k === 'array' && S[t.of!.k] && o.db === 'postgresql') return void rows.push([names[i], `${S[t.of!.k]}[]`, map]);
        rows.push([names[i], (S[t.k] ?? 'Json') + nul, map]);
      });
      const b = backs.get(c.name);
      if (b) {
        const used = new Set(rows.map((r) => r[0]));
        let rel = camel(b.parent.name);
        while (used.has(rel) || used.has(rel + 'Id')) rel = 'parent' + pascal(rel);
        const pid = idOf(b.parent);
        const pidName = pid ? uniqueNames(b.parent.fields, nm)[b.parent.fields.indexOf(pid)] : uniqueNames(b.parent.fields, nm).includes('id') ? 'pk' : 'id';
        rows.push([rel, b.parent.name, `@relation(fields: [${rel}Id], references: [${pidName}], onDelete: Cascade)`], [rel + 'Id', idType(b.parent), b.one ? '@unique' : '']);
      }
      const w0 = Math.max(...rows.map((r) => r[0].length));
      const w1 = Math.max(...rows.map((r) => r[1].length));
      out.push(`model ${c.name} {\n${rows.map((r) => `  ${r[0].padEnd(w0)} ${r[1].padEnd(w1)} ${r[2]}`.trimEnd()).join('\n')}\n}`);
      kids.forEach(render);
    };
    render(classes[0]);
    const head = o.head ? o.pv === '6'
        ? `generator client {\n  provider = "prisma-client-js"\n}\n\ndatasource db {\n  provider = "${o.db}"\n  url      = env("DATABASE_URL")\n}\n\n`
        : `generator client {\n  provider = "prisma-client"\n  output   = "../src/generated/prisma"\n}\n\n// Prisma 7 reads the database URL from prisma.config.ts\ndatasource db {\n  provider = "${o.db}"\n}\n\n` : '';
    return head + out.join('\n\n') + '\n';
  },
});

// --- Protocol Buffers --------------------------------------------------------------------------------
const proto = jsonTool({
  label: 'Protocol Buffers',
  download: (o) => `${snake(String(o.root || 'root'))}.proto`,
  options: [
    { key: 'pkg', label: 'Package', type: 'text', default: 'example.v1', width: 'sm' },
    { key: 'ts', label: 'Timestamp for ISO date-times', type: 'checkbox', default: true },
    { key: 'optl', label: 'optional on nullable fields', type: 'checkbox', default: true },
    { key: 'big', label: 'int64 for all integers', type: 'checkbox' },
  ],
  gen: ({ classes }, o) => {
    const imports = new Set<string>();
    const ty = (t: Ty): string => {
      if (t.k === 'object') return t.name!;
      if (t.k === 'datetime' && o.ts) {
        imports.add('google/protobuf/timestamp.proto');
        return 'google.protobuf.Timestamp';
      }
      if (t.k === 'any' || t.k === 'array') {
        imports.add('google/protobuf/struct.proto');
        return t.k === 'any' ? 'google.protobuf.Value' : 'google.protobuf.ListValue';
      }
      return ({ bool: 'bool', int: o.big ? 'int64' : 'int32', long: 'int64', float: 'double' } as Record<string, string>)[t.k] ?? 'string';
    };
    // protoc derives this JSON name from a snake_case field.
    const auto = (s: string) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
    const body = classes.map((c) => {
      const names = uniqueNames(c.fields, snake);
      const rows = c.fields.map((f, i) => {
        const rep = f.t.k === 'array';
        const t = rep ? 'repeated ' + ty(f.t.of!) : (o.optl && opt(f) && f.t.k !== 'any' ? 'optional ' : '') + ty(f.t);
        // Numbers 19000 to 19999 are reserved by protobuf.
        const n = i + 1 >= 19000 ? i + 1001 : i + 1;
        return `  ${t} ${names[i]} = ${n}${auto(names[i]) !== f.key && names[i] !== f.key ? ` [json_name = ${q(f.key)}]` : ''};`;
      });
      return `message ${c.name} {\n${rows.join('\n')}${rows.length ? '\n' : ''}}`;
    });
    const pkg = String(o.pkg || '').trim();
    if (pkg && !/^[a-zA-Z_]\w*(\.[a-zA-Z_]\w*)*$/.test(pkg)) throw new Error('The package name is not valid. Use something like example.v1.');
    return ['syntax = "proto3";', pkg ? `package ${pkg};` : '', [...imports].sort().map((i) => `import "${i}";`).join('\n'), ...body].filter(Boolean).join('\n\n') + '\n';
  },
});

export default {
  'json-to-java': java,
  'json-to-csharp': csharp,
  'json-to-kotlin': kotlin,
  'json-to-swift': swift,
  'json-to-dart': dart,
  'json-to-php': php,
  'json-to-graphql': graphql,
  'json-to-mongoose': mongoose,
  'json-to-prisma': prisma,
  'protobuf-from-json': proto,
} as Record<string, ToolMount>;
