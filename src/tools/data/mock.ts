// Mock data generators: ready-made datasets, CSV from a column schema, JSON from a template.
import type { ToolMount } from '../types';
import { generatorTool, tools } from '../../lib/factories';
import { h, stack, panel, button, select, input, setChildren, notice, fmt, debounce, textarea, downloadBlob, copyText, toast } from '../../lib/ui';
import { Faker, DATASETS, makeRecord, type DatasetId } from './_mockdata';
import { toCsv, typed } from './_csv';
import { toSql, DIALECTS, type Dialect } from './_convert';
import { jsonToTs, parseJson } from './_json';
import { staticGrid } from './_grid';
import { injectCss } from './_kit';

injectCss(
  'dt-mock',
  `.mk-cols{display:flex;flex-direction:column;gap:8px}.mk-col{display:grid;grid-template-columns:minmax(120px,1fr) minmax(150px,1fr) minmax(140px,1.2fr) auto auto auto;gap:8px;align-items:center}@media (max-width:760px){.mk-col{grid-template-columns:1fr 1fr}}`,
);

const LOCALES = [
  { value: 'mixed', label: 'Mixed (global + India)' },
  { value: 'global', label: 'Global' },
  { value: 'india', label: 'India' },
];

const toXmlRows = (rows: Record<string, unknown>[], root: string, item: string) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<${root}>\n` +
  rows.map((r) => `  <${item}>\n` + Object.entries(r).map(([k, v]) => `    <${k}>${String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</${k}>`).join('\n') + `\n  </${item}>`).join('\n') +
  `\n</${root}>\n`;

const dataGen = generatorTool({
  options: [
    { key: 'kind', label: 'Dataset', type: 'select', options: DATASETS, default: 'users' },
    { key: 'rows', label: 'Rows', type: 'number', default: 25, min: 1, max: 50000 },
    { key: 'format', label: 'Format', type: 'select', options: [{ value: 'json', label: 'JSON' }, { value: 'csv', label: 'CSV' }, { value: 'sql', label: 'SQL INSERT' }, { value: 'ts', label: 'TypeScript' }, { value: 'ndjson', label: 'JSON Lines' }, { value: 'xml', label: 'XML' }], default: 'json' },
    { key: 'dialect', label: 'SQL dialect', type: 'select', options: DIALECTS, default: 'postgres', showIf: (v) => v.format === 'sql' },
    { key: 'locale', label: 'Names & places', type: 'select', options: LOCALES, default: 'mixed' },
    { key: 'seed', label: 'Seed', type: 'text', default: '42', hint: 'Same seed = same data', width: 'sm' },
  ],
  regenerate: true,
  mono: true,
  rows: 18,
  generate: (o) => {
    const n = Math.max(1, Math.min(50000, Math.floor(Number.isFinite(o.rows) ? o.rows : 25)));
    const seed = o.seed === '' ? Math.floor(Math.random() * 1e9) : o.seed;
    const f = new Faker(seed, o.locale);
    const kind = o.kind as DatasetId;
    const recs = Array.from({ length: n }, (_, i) => makeRecord(f, kind, i));
    const headers = Object.keys(recs[0]);
    let text: string;
    let ext = 'json';
    switch (o.format) {
      case 'csv':
        text = toCsv({ headers, rows: recs.map((r) => headers.map((k) => r[k])) });
        ext = 'csv';
        break;
      case 'sql':
        text = toSql({ headers, rows: recs.map((r) => headers.map((k) => r[k])) }, { table: kind, dialect: o.dialect as Dialect, create: true, batch: 100 });
        ext = 'sql';
        break;
      case 'ts': {
        const name = kind[0].toUpperCase() + kind.slice(1).replace(/s$/, '');
        text = jsonToTs(recs[0], { root: name }).trim() + `\n\nexport const ${kind}: ${name}[] = ${JSON.stringify(recs, null, 2)};\n`;
        ext = 'ts';
        break;
      }
      case 'ndjson':
        text = recs.map((r) => JSON.stringify(r)).join('\n') + '\n';
        ext = 'ndjson';
        break;
      case 'xml':
        text = toXmlRows(recs, kind, kind.replace(/s$/, '') || 'item');
        ext = 'xml';
        break;
      default:
        text = JSON.stringify(recs, null, 2);
    }
    return { text, filename: `${kind}.${ext}`, stats: [{ label: 'Rows', value: fmt(n) }, { label: 'Fields', value: headers.length }, { label: 'Size', value: `${fmt(new Blob([text]).size / 1024, 1)} KB` }] };
  },
});

// --- Mock CSV from a schema --------------------------------------------------------------------
type ColSpec = { name: string; type: string; arg: string; blank: number };
const COL_TYPES: { value: string; label: string; arg?: string }[] = [
  { value: 'seq', label: 'Row number', arg: 'start, e.g. 1' },
  { value: 'uuid', label: 'UUID' },
  { value: 'first', label: 'First name' },
  { value: 'last', label: 'Last name' },
  { value: 'full', label: 'Full name' },
  { value: 'email', label: 'Email' },
  { value: 'username', label: 'Username' },
  { value: 'phone', label: 'Phone' },
  { value: 'street', label: 'Street address' },
  { value: 'city', label: 'City' },
  { value: 'country', label: 'Country' },
  { value: 'zip', label: 'ZIP / PIN code' },
  { value: 'company', label: 'Company' },
  { value: 'job', label: 'Job title' },
  { value: 'department', label: 'Department' },
  { value: 'product', label: 'Product name' },
  { value: 'category', label: 'Category' },
  { value: 'int', label: 'Integer', arg: 'min-max, e.g. 1-100' },
  { value: 'float', label: 'Decimal', arg: 'min-max, e.g. 0-1' },
  { value: 'price', label: 'Price', arg: 'min-max, e.g. 5-500' },
  { value: 'bool', label: 'Boolean', arg: 'chance of true, e.g. 0.7' },
  { value: 'date', label: 'Date', arg: 'from..to, e.g. 2024-01-01..2024-12-31' },
  { value: 'datetime', label: 'Date & time', arg: 'from..to' },
  { value: 'enum', label: 'One of a list', arg: 'a|b|c' },
  { value: 'words', label: 'Words', arg: 'count, e.g. 3' },
  { value: 'sentence', label: 'Sentence' },
  { value: 'color', label: 'Hex color' },
  { value: 'url', label: 'URL' },
  { value: 'ip', label: 'IPv4 address' },
  { value: 'const', label: 'Fixed value', arg: 'the value' },
];
function colValue(f: Faker, c: ColSpec, i: number, ctx: { first?: string; last?: string }): string | number | boolean {
  const range = (d0: number, d1: number) => {
    const m = c.arg.match(/(-?[\d.]+)\s*[-–,:]\s*(-?[\d.]+)/);
    return m ? [Number(m[1]), Number(m[2])] : [d0, d1];
  };
  switch (c.type) {
    case 'seq':
      return (Number(c.arg) || 1) + i;
    case 'uuid':
      return f.uuid();
    case 'first':
      return (ctx.first ??= f.firstName());
    case 'last':
      return (ctx.last ??= f.lastName());
    case 'full':
      return `${(ctx.first ??= f.firstName())} ${(ctx.last ??= f.lastName())}`;
    case 'email':
      return f.email(ctx.first, ctx.last);
    case 'username':
      return f.username(ctx.first, ctx.last);
    case 'phone':
      return f.phone(f.locale === 'india' ? true : f.locale === 'global' ? false : f.bool());
    case 'street':
      return f.street(f.locale === 'india');
    case 'city':
      return f.city();
    case 'country':
      return f.country();
    case 'zip':
      return f.zip(f.locale === 'india');
    case 'company':
      return f.company();
    case 'job':
      return f.jobTitle();
    case 'department':
      return f.department();
    case 'product':
      return f.product();
    case 'category':
      return f.category();
    case 'int': {
      const [a, b] = range(1, 100);
      return f.int(Math.min(a, b), Math.max(a, b));
    }
    case 'float': {
      const [a, b] = range(0, 1);
      return Math.round(f.float(a, b) * 10000) / 10000;
    }
    case 'price': {
      const [a, b] = range(5, 500);
      return f.price(a, b);
    }
    case 'bool':
      return f.bool(Number(c.arg) >= 0 && Number(c.arg) <= 1 && c.arg !== '' ? Number(c.arg) : 0.5);
    case 'date':
    case 'datetime': {
      const [a, b] = c.arg.includes('..') ? c.arg.split('..').map((s) => s.trim()) : ['2023-01-01', '2025-12-31'];
      return c.type === 'date' ? f.date(a, b) : f.datetime(a, b);
    }
    case 'enum': {
      const opts = c.arg.split(/[|,]/).map((s) => s.trim()).filter(Boolean);
      return opts.length ? f.pick(opts) : '';
    }
    case 'words':
      return f.words(Math.max(1, Number(c.arg) || 3));
    case 'sentence':
      return f.sentence();
    case 'color':
      return f.hexColor();
    case 'url':
      return f.url();
    case 'ip':
      return f.ipv4();
    case 'const':
      return c.arg;
    default:
      return '';
  }
}

const mockCsv: ToolMount = (root) => {
  const cols: ColSpec[] = [
    { name: 'id', type: 'seq', arg: '1', blank: 0 },
    { name: 'name', type: 'full', arg: '', blank: 0 },
    { name: 'email', type: 'email', arg: '', blank: 0 },
    { name: 'city', type: 'city', arg: '', blank: 0 },
    { name: 'age', type: 'int', arg: '18-70', blank: 10 },
    { name: 'plan', type: 'enum', arg: 'free|pro|business', blank: 0 },
    { name: 'joined', type: 'date', arg: '2023-01-01..2025-11-30', blank: 0 },
  ];
  const colBox = h('div', { class: 'mk-cols' });
  const rowsIn = input({ type: 'number', value: '100', attrs: { min: 1, max: 100000 } });
  const seedIn = input({ value: '7', attrs: { style: 'max-width:120px' } });
  const locale = select(LOCALES, { value: 'mixed' });
  const delim = select([{ value: ',', label: 'Comma' }, { value: ';', label: 'Semicolon' }, { value: '\t', label: 'Tab' }], { value: ',' });
  const out = h('div', { class: 'tk-col' });
  let lastCsv = '';
  const rerun = debounce(() => gen(), 200);
  [rowsIn, seedIn].forEach((el) => el.addEventListener('input', rerun));
  [locale, delim].forEach((el) => el.addEventListener('change', rerun));
  function renderCols() {
    setChildren(
      colBox,
      cols.map((c, i) => {
        const name = input({ value: c.name, placeholder: 'column name', onInput: (v) => ((c.name = v), rerun()) });
        const arg = input({ value: c.arg, placeholder: COL_TYPES.find((t) => t.value === c.type)?.arg ?? '—', onInput: (v) => ((c.arg = v), rerun()) });
        arg.disabled = !COL_TYPES.find((t) => t.value === c.type)?.arg;
        const type = select(COL_TYPES, {
          value: c.type,
          onChange: (v) => {
            c.type = v;
            c.arg = '';
            renderCols();
            rerun();
          },
        });
        const blank = select(['0', '5', '10', '25', '50'].map((v) => ({ value: v, label: v === '0' ? 'never empty' : `${v}% empty` })), { value: String(c.blank), onChange: (v) => ((c.blank = Number(v)), rerun()) });
        return h(
          'div',
          { class: 'mk-col' },
          name,
          type,
          arg,
          blank,
          button('', { size: 'sm', variant: 'ghost', icon: 'arrow-up', title: 'Move up', disabled: i === 0, onClick: () => (cols.splice(i - 1, 0, cols.splice(i, 1)[0]), renderCols(), rerun()) }),
          button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove column', onClick: () => (cols.splice(i, 1), renderCols(), rerun()) }),
        );
      }),
    );
  }
  function gen() {
    const n = Math.max(1, Math.min(100000, Math.floor(Number(rowsIn.value) || 1)));
    if (!cols.length) return setChildren(out, notice('Add at least one column.', 'info'));
    const f = new Faker(seedIn.value || String(Date.now()), locale.value as any);
    const blankR = new Faker((seedIn.value || 'x') + '-blank');
    const rows = Array.from({ length: n }, (_, i) => {
      const ctx = {};
      return cols.map((c) => (c.blank && blankR.r() * 100 < c.blank ? '' : String(colValue(f, c, i, ctx))));
    });
    const headers = cols.map((c, i) => c.name || `column_${i + 1}`);
    lastCsv = toCsv({ headers, rows }, { delimiter: delim.value });
    setChildren(
      out,
      h(
        'div',
        { class: 'tk-row' },
        button('Download CSV', { variant: 'primary', icon: 'download', onClick: () => downloadBlob(new Blob([lastCsv], { type: 'text/csv' }), 'mock-data.csv') }),
        button('Download JSON', { icon: 'download', onClick: () => downloadBlob(new Blob([JSON.stringify(rows.map((r) => Object.fromEntries(headers.map((k, j) => [k, typed(r[j])]))), null, 2)], { type: 'application/json' }), 'mock-data.json') }),
        button('Copy CSV', { icon: 'copy', onClick: () => copyText(lastCsv).then(() => toast('Copied')) }),
        h('span', { class: 'tk-hint' }, `${fmt(n)} rows · ${fmt(new Blob([lastCsv]).size / 1024, 1)} KB`),
      ),
      staticGrid(headers, rows, { height: 380 }),
    );
  }
  renderCols();
  root.append(
    stack(
      panel(
        { title: 'Columns', actions: [button('Add column', { size: 'sm', icon: 'plus', onClick: () => (cols.push({ name: `column_${cols.length + 1}`, type: 'words', arg: '2', blank: 0 }), renderCols(), rerun()) })] },
        colBox,
      ),
      panel('Settings', h('div', { class: 'tk-options' }, fld('Rows', rowsIn), fld('Seed', seedIn), fld('Names & places', locale), fld('Delimiter', delim), h('div', { class: 'tk-field', style: 'flex:0 0 auto' }, h('span', { class: 'tk-label' }, '\u00a0'), button('New random data', { icon: 'refresh-cw', onClick: () => ((seedIn.value = String(Math.floor(Math.random() * 1e6))), gen()) })))),
      panel('Preview', out),
    ),
  );
  gen();
};
const fld = (l: string, c: HTMLElement) => h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, l), c);

// --- Mock JSON from a template -----------------------------------------------------------------
const TEMPLATE = `{
  "users": [
    "{{repeat 5}}",
    {
      "id": "{{index 1}}",
      "uuid": "{{uuid}}",
      "name": "{{firstName}} {{lastName}}",
      "email": "{{email}}",
      "age": "{{int 18 65}}",
      "active": "{{bool}}",
      "plan": "{{pick free|pro|business}}",
      "joined": "{{date 2023-01-01 2025-11-30}}",
      "address": { "city": "{{city}}", "country": "{{country}}" },
      "tags": ["{{repeat 2}}", "{{word}}"],
      "bio": "{{sentence}}"
    }
  ]
}`;
const HELP = '{{firstName}} {{lastName}} {{name}} {{email}} {{username}} {{phone}} {{int 1 100}} {{float 0 1}} {{price 5 500}} {{bool}} {{uuid}} {{date 2024-01-01 2024-12-31}} {{datetime}} {{city}} {{country}} {{street}} {{zip}} {{company}} {{job}} {{product}} {{category}} {{color}} {{url}} {{ip}} {{word}} {{words 3}} {{sentence}} {{pick a|b|c}} {{index}} {{index 1}} · arrays: ["{{repeat 10}}", {...}]';
function fillTemplate(tpl: unknown, f: Faker): unknown {
  const ph = /\{\{\s*([a-zA-Z]+)([^}]*)\}\}/g;
  const gen = (name: string, argStr: string, idx: number, ctx: any): unknown => {
    const args = argStr.trim() ? argStr.trim().split(/\s+/) : [];
    switch (name.toLowerCase()) {
      case 'firstname':
        return (ctx.first ??= f.firstName());
      case 'lastname':
        return (ctx.last ??= f.lastName());
      case 'name':
      case 'fullname':
        return `${(ctx.first ??= f.firstName())} ${(ctx.last ??= f.lastName())}`;
      case 'email':
        return f.email(ctx.first, ctx.last);
      case 'username':
        return f.username(ctx.first, ctx.last);
      case 'phone':
        return f.phone();
      case 'int':
        return f.int(Number(args[0] ?? 0), Number(args[1] ?? 100));
      case 'float': {
        const d = Number(args[2] ?? 2);
        const v = f.float(Number(args[0] ?? 0), Number(args[1] ?? 1));
        return Math.round(v * 10 ** d) / 10 ** d;
      }
      case 'price':
        return f.price(Number(args[0] ?? 5), Number(args[1] ?? 500));
      case 'bool':
        return f.bool(args[0] ? Number(args[0]) : 0.5);
      case 'uuid':
      case 'guid':
        return f.uuid();
      case 'date':
        return f.date(args[0], args[1]);
      case 'datetime':
        return f.datetime(args[0], args[1]);
      case 'city':
        return f.city();
      case 'country':
        return f.country();
      case 'street':
        return f.street();
      case 'zip':
        return f.zip();
      case 'company':
        return f.company();
      case 'job':
        return f.jobTitle();
      case 'product':
        return f.product();
      case 'category':
        return f.category();
      case 'color':
        return f.hexColor();
      case 'url':
        return f.url();
      case 'ip':
        return f.ipv4();
      case 'word':
        return f.words(1);
      case 'words':
        return f.words(Number(args[0]) || 3);
      case 'sentence':
        return f.sentence();
      case 'pick':
        return f.pick(argStr.trim().split('|').map((s) => s.trim()));
      case 'index':
        return idx + Number(args[0] ?? 0);
      default:
        throw new Error(`Unknown placeholder {{${name}}}`);
    }
  };
  const walk = (node: unknown, idx: number, ctx: any): unknown => {
    if (typeof node === 'string') {
      const whole = node.match(/^\{\{\s*([a-zA-Z]+)([^}]*)\}\}$/);
      if (whole) return gen(whole[1], whole[2], idx, ctx);
      return node.replace(ph, (_, n, a) => String(gen(n, a, idx, ctx)));
    }
    if (Array.isArray(node)) {
      const rep = typeof node[0] === 'string' && node[0].match(/^\{\{\s*repeat\s+(\d+)(?:\s+(\d+))?\s*\}\}$/i);
      if (rep) {
        const min = Number(rep[1]);
        const max = rep[2] ? Number(rep[2]) : min;
        const count = Math.min(10000, f.int(Math.min(min, max), Math.max(min, max)));
        const item = node[1];
        return Array.from({ length: count }, (_, i) => walk(item, i, {}));
      }
      return node.map((x) => walk(x, idx, ctx));
    }
    if (node && typeof node === 'object') {
      const o: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node)) o[k] = walk(v, idx, ctx);
      return o;
    }
    return node;
  };
  return walk(tpl, 0, {});
}
const mockJson: ToolMount = (root) => {
  const tpl = textarea({ rows: 20, mono: true, value: TEMPLATE });
  const seed = input({ value: '1', attrs: { style: 'max-width:120px' } });
  const locale = select(LOCALES, { value: 'mixed' });
  const outTa = textarea({ rows: 20, mono: true, readonly: true });
  const err = h('div');
  const run = () => {
    setChildren(err);
    try {
      const t = parseJson(tpl.value, true);
      outTa.value = JSON.stringify(fillTemplate(t, new Faker(seed.value || String(Date.now()), locale.value as any)), null, 2);
    } catch (e: any) {
      outTa.value = '';
      setChildren(err, notice(e.message, 'error'));
    }
  };
  tpl.addEventListener('input', debounce(run, 300));
  seed.addEventListener('input', debounce(run, 200));
  locale.addEventListener('change', run);
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-grid-2' },
        panel({ title: 'Template', actions: [button('Reset', { size: 'sm', variant: 'ghost', onClick: () => ((tpl.value = TEMPLATE), run()) })] }, tpl, h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Placeholders: ' + HELP)),
        panel(
          {
            title: 'Generated JSON',
            actions: [
              button('Regenerate', { size: 'sm', icon: 'refresh-cw', onClick: () => ((seed.value = String(Math.floor(Math.random() * 1e6))), run()) }),
              button('Copy', { size: 'sm', icon: 'copy', onClick: () => copyText(outTa.value).then(() => toast('Copied')) }),
              button('Download', { size: 'sm', icon: 'download', onClick: () => downloadBlob(new Blob([outTa.value], { type: 'application/json' }), 'mock.json') }),
            ],
          },
          outTa,
          err,
        ),
      ),
      panel('Settings', h('div', { class: 'tk-options' }, fld('Seed', seed), fld('Names & places', locale))),
    ),
  );
  run();
};

export default tools({ 'mock-data-generator': dataGen, 'mock-csv': mockCsv, 'mock-json': mockJson });
