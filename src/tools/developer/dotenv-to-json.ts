// dotenv (KEY=value) <-> JSON converter.
import { textTool, type OptionValues } from '../../lib/factories';
import { h, notice } from '../../lib/ui';
import './_dev';

export interface EnvEntry {
  key: string;
  value: string;
  line: number;
  /** In single quotes, where ${NAME} is plain text. */
  literal?: boolean;
}

/** Parse a dotenv file: comments, export prefix, single/double/backtick quotes, multi-line values, inline comments. */
export function parseDotenv(src: string): { entries: EnvEntry[]; warnings: string[] } {
  const entries: EnvEntry[] = [];
  const warnings: string[] = [];
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_.-]*)\s*[=:]\s*(.*)$/.exec(line);
    if (!m) {
      warnings.push(`Line ${i + 1} ignored: "${line.slice(0, 40)}"`);
      continue;
    }
    const key = m[1];
    let rest = m[2];
    let value: string;
    const q = rest[0];
    if (q === '"' || q === "'" || q === '`') {
      let body = rest.slice(1);
      let end = findClose(body, q);
      const startLine = i;
      while (end < 0 && i + 1 < lines.length) {
        i++;
        body += '\n' + lines[i];
        end = findClose(body, q);
      }
      if (end < 0) {
        warnings.push(`Line ${startLine + 1}: unclosed ${q} quote for ${key}.`);
        end = body.length;
      }
      value = body.slice(0, end);
      if (q === '"') value = value.replace(/\\([nrt"\\$])/g, (_, c) => ({ n: '\n', r: '\r', t: '\t', '"': '"', '\\': '\\', $: '$' })[c as 'n']!);
      entries.push({ key, value, line: startLine + 1, literal: q === "'" });
      continue;
    }
    // Unquoted: strip inline comment (space + #)
    const hash = rest.search(/\s#/);
    if (hash >= 0) rest = rest.slice(0, hash);
    value = rest.trim();
    entries.push({ key, value, line: i + 1 });
  }
  return { entries, warnings };
}
function findClose(s: string, q: string) {
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && q === '"') {
      i++;
      continue;
    }
    if (s[i] === q) return i;
  }
  return -1;
}

function expand(entries: EnvEntry[]): EnvEntry[] {
  const vals: Record<string, string> = {};
  return entries.map((e) => {
    const v = e.literal ? e.value : e.value.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)(?::-([^}]*))?\}|\$([A-Za-z_][A-Za-z0-9_]*)/g, (_, a, def, b) => vals[a ?? b] ?? def ?? '');
    vals[e.key] = v;
    return { ...e, value: v };
  });
}

function coerce(v: string): unknown {
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(v) && v.length < 16) return Number(v);
  if (v === 'true' || v === 'false') return v === 'true';
  if (v === 'null') return null;
  return v;
}

function toJson(s: string, o: OptionValues): string {
  let { entries } = parseDotenv(s);
  if (o.expand) entries = expand(entries);
  const out: Record<string, any> = {};
  const seen = new Set<string>();
  for (const e of entries) {
    const val = o.types ? coerce(e.value) : e.value;
    if (o.nest && o.sep && e.key.includes(o.sep)) {
      const parts = e.key.split(o.sep).filter(Boolean).map((p) => (o.lower ? p.toLowerCase() : p));
      let cur = out;
      for (let i = 0; i < parts.length - 1; i++) {
        if (typeof cur[parts[i]] !== 'object' || cur[parts[i]] === null) cur[parts[i]] = {};
        cur = cur[parts[i]];
      }
      cur[parts[parts.length - 1]] = val;
    } else out[o.lower ? e.key.toLowerCase() : e.key] = val;
    seen.add(e.key);
  }
  const sorted = o.sort ? sortDeep(out) : out;
  return JSON.stringify(sorted, null, 2);
}
function sortDeep(v: any): any {
  if (Array.isArray(v)) return v.map(sortDeep);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortDeep(v[k])]));
  return v;
}

function quoteEnv(v: string, style: string): string {
  if (style === 'always' || (style === 'auto' && (v === '' || /[\s#"'`$\\=]/.test(v) || /\n/.test(v)))) {
    return '"' + v.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\$/g, '\\$') + '"';
  }
  return v;
}

function fromJson(s: string, o: OptionValues): string {
  let data: any;
  try {
    data = JSON.parse(s);
  } catch (e: any) {
    throw new Error(`Invalid JSON: ${e.message}`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('The JSON must be an object of key/value pairs.');
  const lines: string[] = [];
  const sep = o.sep || '__';
  const walk = (obj: any, prefix: string) => {
    for (const [k, v] of Object.entries(obj)) {
      let key = prefix ? `${prefix}${sep}${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        walk(v, key);
        continue;
      }
      key = key.replace(/[^A-Za-z0-9_]/g, '_');
      if (o.upper) key = key.toUpperCase();
      const val = v === null ? '' : Array.isArray(v) ? JSON.stringify(v) : String(v);
      lines.push(`${o.exportPrefix ? 'export ' : ''}${key}=${quoteEnv(val, o.quote)}`);
    }
  };
  walk(data, '');
  if (o.sort) lines.sort((a, b) => a.replace(/^export /, '').localeCompare(b.replace(/^export /, '')));
  return lines.join('\n') + '\n';
}

export default textTool({
  options: [
    { key: 'dir', label: 'Direction', type: 'segmented', options: [{ value: 'toJson', label: '.env → JSON' }, { value: 'toEnv', label: 'JSON → .env' }], default: 'toJson' },
    { key: 'types', label: 'Convert numbers & booleans', type: 'checkbox', showIf: (v) => v.dir === 'toJson' },
    { key: 'expand', label: 'Expand ${VARIABLES}', type: 'checkbox', showIf: (v) => v.dir === 'toJson' },
    { key: 'nest', label: 'Nest keys on separator', type: 'checkbox', showIf: (v) => v.dir === 'toJson' },
    { key: 'lower', label: 'Lowercase keys', type: 'checkbox', showIf: (v) => v.dir === 'toJson' },
    { key: 'sep', label: 'Separator', type: 'text', default: '__', mono: true, width: 'sm', showIf: (v) => v.dir === 'toEnv' || v.nest },
    { key: 'upper', label: 'UPPERCASE keys', type: 'checkbox', default: true, showIf: (v) => v.dir === 'toEnv' },
    { key: 'quote', label: 'Quote values', type: 'select', options: [{ value: 'auto', label: 'When needed' }, { value: 'always', label: 'Always' }, { value: 'never', label: 'Never' }], default: 'auto', showIf: (v) => v.dir === 'toEnv' },
    { key: 'exportPrefix', label: 'Add "export "', type: 'checkbox', showIf: (v) => v.dir === 'toEnv' },
    { key: 'sort', label: 'Sort keys', type: 'checkbox' },
  ],
  transform: (s, o) => (!s.trim() ? '' : o.dir === 'toEnv' ? fromJson(s, o) : toJson(s, o)),
  initial: `# App settings
NODE_ENV=production
PORT=3000
DEBUG=false
APP_URL=https://example.com # public URL
DATABASE__HOST=db.internal
DATABASE__PORT=5432
DATABASE__URL="postgres://app:\${DB_PASSWORD}@db.internal:5432/app"
GREETING='Hello, "world" # not a comment'
export API_KEY=sk_test_1234
MULTILINE="line one
line two"
EMPTY=`,
  sample: '# Docker Compose style\nPOSTGRES_USER=app\nPOSTGRES_PASSWORD="s3cr3t pass"\nREDIS__HOST=localhost\nREDIS__PORT=6379\nFEATURE_FLAGS=search,uploads\nLOG_LEVEL=info',
  extra: (_out, o, inp) => {
    const { warnings } = o.dir === 'toJson' ? parseDotenv(inp) : { warnings: [] };
    return warnings.length ? notice(h('div', null, ...warnings.slice(0, 10).map((w) => h('div', null, w)), warnings.length > 10 ? `and ${warnings.length - 10} more` : null), 'warn') : null;
  },
  mono: true,
  swap: true,
  downloadName: (o) => (o.dir === 'toEnv' ? '.env' : 'env.json'),
  acceptFile: '.env,.txt,.json,text/*,application/json',
});
