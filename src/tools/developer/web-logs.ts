import type { ToolModuleDefault, ToolMount } from '../types';
import { h, badge, button, checkbox, downloadText, dropzone, input, notice, panel, select, setChildren, stack, statGrid, table, textarea, readText, debounce, formatBytes, type Child } from '../../lib/ui';
import { inspectTool, styles, toCsv } from './_web-common';
import { injectStyle } from './_dev';

// ---------------------------------------------------------------------------
// Access logs
// ---------------------------------------------------------------------------
interface Hit { ip: string; time: string; ts: number; method: string; path: string; status: number; bytes: number; ref: string; ua: string }
const LINE = /^(?:(\S+:\d+|[\w.-]+\.[a-z]{2,}) )?([0-9a-f.:]+|[\w.-]+) (\S+) (.*?) \[([^\]]+)\] "((?:[^"\\]|\\.)*)" (\d{3}) (\d+|-)(?: "((?:[^"\\]|\\.)*)" "((?:[^"\\]|\\.)*)")?/i;
const MON = 'JanFebMarAprMayJunJulAugSepOctNovDec';
function clfTime(s: string): number {
  const m = /^(\d{2})\/(\w{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2})(?: ([+-])(\d{2})(\d{2}))?/.exec(s);
  if (!m) return NaN;
  const mon = MON.indexOf(m[2]) / 3;
  const off = m[7] ? (m[7] === '-' ? -1 : 1) * (Number(m[8]) * 60 + Number(m[9])) : 0;
  return Number.isInteger(mon) && mon >= 0 ? Date.UTC(Number(m[3]), mon, Number(m[1]), Number(m[4]), Number(m[5]), Number(m[6])) - off * 60000 : NaN;
}
const pick = (o: any, ...k: string[]) => { for (const x of k) if (o[x] !== undefined && o[x] !== null && typeof o[x] !== 'object') return String(o[x]); return ''; };
export function parseLog(line: string): Hit | null {
  if (line.startsWith('{')) {
    try {
      const j = JSON.parse(line);
      // Caddy and some proxies nest the request details.
      const o = j.request && typeof j.request === 'object' ? { ...j, ...j.request, user_agent: j.request.headers?.['User-Agent']?.[0], referer: j.request.headers?.Referer?.[0] } : j;
      const time = pick(o, 'time', 'timestamp', 'time_iso8601', '@timestamp', 'time_local', 'ts');
      const req = pick(o, 'request').split(' ');
      const status = Number(pick(o, 'status', 'status_code', 'statusCode', 'response'));
      if (!status) return null;
      const num = Number(time);
      const ts = time && Number.isFinite(num) ? (num > 1e11 ? num : num * 1000) : Number.isFinite(clfTime(time)) ? clfTime(time) : Date.parse(time);
      return { ip: pick(o, 'remote_addr', 'ip', 'client_ip', 'clientip', 'remote_ip', 'remoteAddr'), time, ts, method: pick(o, 'method', 'request_method', 'verb') || (req.length > 1 ? req[0] : ''), path: pick(o, 'path', 'uri', 'request_uri', 'url') || req[1] || req[0] || '', status, bytes: Number(pick(o, 'bytes', 'body_bytes_sent', 'size', 'bytes_sent')) || 0, ref: pick(o, 'referer', 'referrer', 'http_referer'), ua: pick(o, 'user_agent', 'userAgent', 'http_user_agent', 'agent') };
    } catch { return null; }
  }
  const m = LINE.exec(line);
  if (!m) return null;
  const q = /^([A-Z]+) (.*?)(?: HTTP\/[\d.]+)?$/.exec(m[6]);
  return { ip: m[2], time: m[5], ts: clfTime(m[5]), method: q?.[1] ?? '', path: q?.[2] ?? m[6], status: Number(m[7]), bytes: m[8] === '-' ? 0 : Number(m[8]), ref: m[9] === '-' ? '' : (m[9] ?? ''), ua: m[10] === '-' ? '' : (m[10] ?? '') };
}
const BOT = /bot\b|crawl|spider|slurp|curl|wget|python-requests|go-http|facebookexternalhit|headless/i;
const SAMPLE_LOG = `203.0.113.7 - - [24/Dec/2026:10:12:01 +0530] "GET / HTTP/1.1" 200 5120 "-" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36"
203.0.113.7 - - [24/Dec/2026:10:12:02 +0530] "GET /assets/app.css HTTP/1.1" 200 18230 "https://www.example.com/" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36"
198.51.100.23 - - [24/Dec/2026:10:12:40 +0530] "GET /old-page HTTP/1.1" 404 312 "https://blog.example.org/links" "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X)"
66.249.66.1 - - [24/Dec/2026:10:13:05 +0530] "GET /robots.txt HTTP/1.1" 200 88 "-" "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
198.51.100.23 - asha [24/Dec/2026:10:14:11 +0530] "POST /api/login HTTP/2.0" 302 0 "https://www.example.com/login" "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X)"
192.0.2.44 - - [24/Dec/2026:11:02:19 +0530] "GET /wp-login.php HTTP/1.1" 404 312 "-" "curl/8.9.1"
203.0.113.7 - - [24/Dec/2026:11:05:47 +0530] "GET /api/orders?page=2 HTTP/1.1" 500 98 "https://www.example.com/orders" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36"`;
const logs: ToolMount = (root, ctx) => {
  styles();
  let hits: Hit[] = [], skipped = 0, shown: Hit[] = [];
  const summary = h('div', { class: 'tk-col' }), list = h('div', { class: 'tk-col' });
  const parse = (text: string) => {
    hits = [];
    skipped = 0;
    for (const l of text.split('\n')) {
      if (!l.trim()) continue;
      const x = parseLog(l.trim());
      if (x) hits.push(x);
      else skipped++;
    }
    render();
  };
  const top = (get: (x: Hit) => string, title: string, head: string) => {
    const m = new Map<string, number>();
    for (const x of hits) { const k = get(x); if (k) m.set(k, (m.get(k) ?? 0) + 1); }
    const rows = [...m].sort((a, b) => b[1] - a[1]).slice(0, 10);
    return rows.length ? panel(title, table([head, 'Requests'], rows.map(([k, n]) => [h('span', { class: 'dv-break' }, k.slice(0, 200)), n]))) : null;
  };
  function render() {
    if (!hits.length) {
      setChildren(summary, skipped ? notice('No access-log lines were recognized. Supported: Common and Combined Log Format (Nginx, Apache) and JSON lines with a status field.', 'error') : notice('Paste log lines or open a file.', 'info'));
      setChildren(list);
      return;
    }
    let first = Infinity, last = -Infinity, bytes = 0;
    const tz = new Date().getTimezoneOffset() * 60000; // count full hours of the clock on the wall
    const ips = new Set<string>(), hours = new Map<number, number>();
    for (const x of hits) {
      bytes += x.bytes;
      if (x.ip) ips.add(x.ip);
      if (Number.isFinite(x.ts)) { first = Math.min(first, x.ts); last = Math.max(last, x.ts); const k = Math.floor((x.ts - tz) / 36e5); hours.set(k, (hours.get(k) ?? 0) + 1); }
    }
    const cls = (n: number) => hits.filter((x) => Math.floor(x.status / 100) === n).length;
    const peak = [...hours].sort((a, b) => b[1] - a[1])[0];
    setChildren(summary,
      statGrid([{ label: 'Requests', value: hits.length.toLocaleString() }, { label: 'Unique addresses', value: ips.size.toLocaleString() }, { label: 'Data sent', value: formatBytes(bytes) }, { label: '2xx', value: cls(2) }, { label: '3xx', value: cls(3) }, { label: '4xx', value: cls(4) }, { label: '5xx', value: cls(5) }, { label: 'Bots and scripts', value: hits.filter((x) => BOT.test(x.ua)).length }]),
      Number.isFinite(first) ? h('p', { class: 'tk-hint' }, `From ${new Date(first).toLocaleString()} to ${new Date(last).toLocaleString()} (your time zone).${peak ? ` Busiest hour: ${new Date(peak[0] * 36e5 + tz).toLocaleString()} with ${peak[1]} requests.` : ''}`) : null,
      skipped ? notice(`${skipped} line(s) could not be read and were skipped.`, 'warn') : null,
      h('div', { class: 'tk-grid-2' }, top((x) => x.path.split('?')[0], 'Top pages', 'Path'), top((x) => x.ip, 'Top addresses', 'IP'), top((x) => (x.status >= 400 ? `${x.status} ${x.path.split('?')[0]}` : ''), 'Top errors', 'Status and path'), top((x) => x.ref, 'Top referrers', 'Referrer')));
    filter();
  }
  function filter() {
    const q = search.value.toLowerCase();
    shown = hits.filter((x) => (status.value === 'all' || String(x.status)[0] === status.value) && (!bots.input.checked || !BOT.test(x.ua)) && (!q || `${x.ip} ${x.method} ${x.path} ${x.status} ${x.ref} ${x.ua}`.toLowerCase().includes(q)));
    setChildren(list, h('p', { class: 'tk-hint' }, `${shown.length} matching requests`), table(['Time', 'IP', 'Method', 'Path', 'Status', 'Bytes', 'Referrer', 'User agent'], shown.map((x) => [x.time, x.ip, x.method, h('span', { class: 'dv-break' }, x.path.slice(0, 300)), badge(String(x.status), x.status >= 500 ? 'bad' : x.status >= 400 ? 'warn' : x.status < 300 ? 'ok' : ''), x.bytes, x.ref, x.ua.slice(0, 160)]), { maxRows: 500 }));
  }
  const load = async (f?: File) => {
    if (!f) return;
    if (f.size > 100e6) return setChildren(summary, notice('That file is over 100 MB. Split it first, for example with the split command.', 'error'));
    let text: string;
    if (/\.gz$/i.test(f.name)) {
      try { text = await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).text(); } catch { return setChildren(summary, notice('This .gz file could not be opened.', 'error')); }
    } else text = await readText(f);
    ta.value = text.length > 300000 ? '' : text;
    ta.placeholder = text.length > 300000 ? `${f.name} is loaded (too large to show here).` : '';
    parse(text);
  };
  const go = debounce(() => parse(ta.value), 250);
  const later = debounce(() => filter(), 150);
  const ta = textarea({ rows: 7, mono: true, wrap: false, value: SAMPLE_LOG, onInput: () => go(), attrs: { 'aria-label': 'Log lines' } });
  const search = input({ placeholder: 'Filter by path, address, agent…', onInput: () => later(), attrs: { type: 'search', 'aria-label': 'Filter' } });
  const status = select([{ value: 'all', label: 'All statuses' }, { value: '2', label: '2xx success' }, { value: '3', label: '3xx redirects' }, { value: '4', label: '4xx client errors' }, { value: '5', label: '5xx server errors' }], { onChange: () => filter(), attrs: { 'aria-label': 'Status' } });
  const bots = checkbox('Hide bots', { onChange: () => filter() });
  root.append(stack(
    panel({ title: 'Access log', actions: [button('Clear', { size: 'sm', variant: 'ghost', onClick: () => { ta.value = ''; parse(''); } })] }, dropzone({ accept: '.log,.txt,.gz,.json,.jsonl,text/*', ctx, compact: true, label: 'Open a log file', hint: '.log, .txt, .jsonl or .gz', onFiles: (f) => void load(f[0]) }), h('div', { style: 'margin-top:12px' }, ta)),
    summary,
    panel({ title: 'Requests', actions: [button('CSV', { size: 'sm', icon: 'download', onClick: () => downloadText(toCsv([['time', 'ip', 'method', 'path', 'status', 'bytes', 'referrer', 'user_agent'], ...shown.map((x) => [x.time, x.ip, x.method, x.path, x.status, x.bytes, x.ref, x.ua])]), 'access-log.csv', 'text/csv') })] }, h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;align-items:center' }, search, status, bots), list)));
  parse(ta.value);
};

// ---------------------------------------------------------------------------
// Unified diff viewer
// ---------------------------------------------------------------------------
interface Line { t: ' ' | '+' | '-'; s: string; a?: number; b?: number }
interface Hunk { head: string; lines: Line[] }
interface FileDiff { from: string; to: string; info: string[]; hunks: Hunk[]; add: number; del: number }
export function parseDiff(src: string): FileDiff[] {
  const files: FileDiff[] = [];
  let f: FileDiff | null = null, k: Hunk | null = null, a = 0, b = 0, ra = 0, rb = 0;
  const start = () => { f = { from: '', to: '', info: [], hunks: [], add: 0, del: 0 }; files.push(f); k = null; };
  const name = (s: string) => {
    let x = s.replace(/\t.*$/, '').trim();
    if (/^".*"$/.test(x)) x = x.slice(1, -1);
    return x.replace(/^[abciow]\//, '');
  };
  for (const l of src.replace(/\r\n/g, '\n').split('\n')) {
    if (k && (ra > 0 || rb > 0)) {
      const c = l[0] ?? ' ';
      if (c === '\\') continue;
      if (c === '+') { k.lines.push({ t: '+', s: l.slice(1), b: b++ }); rb--; f!.add++; continue; }
      if (c === '-') { k.lines.push({ t: '-', s: l.slice(1), a: a++ }); ra--; f!.del++; continue; }
      if (c === ' ' || l === '') { k.lines.push({ t: ' ', s: l.slice(1), a: a++, b: b++ }); ra--; rb--; continue; }
      ra = rb = 0;
    }
    const m = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$/.exec(l);
    if (m) {
      if (!f) start();
      a = Number(m[1]); b = Number(m[3]); ra = Number(m[2] ?? 1); rb = Number(m[4] ?? 1);
      k = { head: l, lines: [] };
      f!.hunks.push(k);
      continue;
    }
    const g = /^diff --git (?:"?a\/(.*?)"?) (?:"?b\/(.*?)"?)$/.exec(l);
    if (g) { start(); f!.from = g[1]; f!.to = g[2]; continue; }
    if (l.startsWith('--- ')) { if (!f || (f as FileDiff).hunks.length) start(); f!.from = name(l.slice(4)); continue; }
    if (l.startsWith('+++ ') && f) { (f as FileDiff).to = name(l.slice(4)); continue; }
    if (f && /^(new file|deleted file|old mode|new mode|similarity|rename|copy|Binary|GIT binary)/.test(l)) (f as FileDiff).info.push(l);
  }
  return files.filter((x) => x.hunks.length || x.info.length);
}
/** Mark the changed middle part of a pair of lines. */
function mark(s: string, other: string | undefined): Child {
  if (other === undefined || s === other) return s || ' ';
  let p = 0;
  while (p < s.length && p < other.length && s[p] === other[p]) p++;
  let e = 0;
  while (e < s.length - p && e < other.length - p && s[s.length - 1 - e] === other[other.length - 1 - e]) e++;
  if (p + e < Math.min(s.length, other.length) * 0.25) return s || ' ';
  return [s.slice(0, p), h('mark', null, s.slice(p, s.length - e)), s.slice(s.length - e)];
}
const DIFF_CSS = `.wb-diff{overflow:auto;border:1px solid var(--border);border-radius:var(--radius-sm)}.wb-diff table{border-collapse:collapse;width:100%;font-family:var(--mono);font-size:12.5px;line-height:1.55;font-variant-ligatures:none}
.wb-diff td{padding:0 8px;white-space:pre-wrap;overflow-wrap:anywhere;vertical-align:top}.wb-diff td.n{width:1%;min-width:38px;text-align:right;color:var(--text-3);-webkit-user-select:none;user-select:none;white-space:nowrap}
.wb-diff .add{background:color-mix(in srgb,var(--success) 13%,transparent)}.wb-diff .del{background:color-mix(in srgb,var(--danger) 13%,transparent)}.wb-diff mark{color:inherit;border-radius:2px}
.wb-diff .add mark{background:color-mix(in srgb,var(--success) 34%,transparent)}.wb-diff .del mark{background:color-mix(in srgb,var(--danger) 34%,transparent)}.wb-diff .hunk td{background:var(--surface-2);color:var(--text-3);padding:4px 8px}.wb-diff .nil{background:var(--surface-2)}
.wb-diff.split table{table-layout:fixed;min-width:640px}.wb-diff.split td.n{width:46px}.wb-file summary{cursor:pointer;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-family:var(--mono);font-size:13px;overflow-wrap:anywhere}`;
type Pair = [Line | null, Line | null];
const pairsOf = (lines: Line[]): Pair[] => {
  const out: Pair[] = [];
  for (let i = 0; i < lines.length; ) {
    if (lines[i].t === ' ') { out.push([lines[i], lines[i]]); i++; continue; }
    const d: Line[] = [], a: Line[] = [];
    while (lines[i]?.t === '-') d.push(lines[i++]);
    while (lines[i]?.t === '+') a.push(lines[i++]);
    for (let k = 0; k < Math.max(d.length, a.length); k++) out.push([d[k] ?? null, a[k] ?? null]);
  }
  return out;
};
function fileView(f: FileDiff, split: boolean) {
  const rows: Child[] = [];
  let budget = 4000;
  for (const k of f.hunks) {
    rows.push(h('tr', { class: 'hunk' }, h('td', { colspan: split ? '4' : '3' }, k.head)));
    const ps = pairsOf(k.lines);
    if (split) {
      const cell = (l: Line | null, other: Line | null, left: boolean) => (l ? [h('td', { class: 'n' }, String((left ? l.a : l.b) ?? '')), h('td', { class: l.t === '+' ? 'add' : l.t === '-' ? 'del' : '' }, mark(l.s, l.t === ' ' ? undefined : other?.s))] : [h('td', { class: 'n nil' }), h('td', { class: 'nil' })]);
      for (const [l, r] of ps) { if (budget-- <= 0) break; rows.push(h('tr', null, cell(l, r, true), cell(r, l, false))); }
    } else {
      const mate = new Map<Line, string>();
      for (const [l, r] of ps) if (l && r && l !== r) { mate.set(l, r.s); mate.set(r, l.s); }
      for (const l of k.lines) { if (budget-- <= 0) break; rows.push(h('tr', { class: l.t === '+' ? 'add' : l.t === '-' ? 'del' : '' }, h('td', { class: 'n' }, String(l.a ?? '')), h('td', { class: 'n' }, String(l.b ?? '')), h('td', null, l.t + ' ', mark(l.s, mate.get(l))))); }
    }
  }
  const dev = (x: string) => !x || x === '/dev/null' || x === 'dev/null';
  const title = dev(f.from) ? f.to : dev(f.to) ? f.from : f.from !== f.to ? `${f.from} → ${f.to}` : f.to;
  return h('section', { class: 'tk-panel' }, h('details', { class: 'wb-file', open: true }, h('summary', null, h('b', null, title || 'file'), badge(`+${f.add}`, 'ok'), badge(`-${f.del}`, 'bad'), dev(f.from) && f.to ? badge('new') : null, dev(f.to) && f.from ? badge('deleted') : null),
    f.info.length ? h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, f.info.join(' · ')) : null, rows.length ? h('div', { class: 'wb-diff' + (split ? ' split' : ''), style: 'margin-top:10px' }, h('table', null, split ? h('colgroup', null, h('col', { style: 'width:46px' }), h('col'), h('col', { style: 'width:46px' }), h('col')) : null, h('tbody', null, rows))) : null, budget <= 0 ? notice('This file is very long; only the first 4000 lines are shown.', 'info') : null));
}
const SAMPLE_DIFF = `diff --git a/src/price.ts b/src/price.ts
index 3f1c2aa..9b0d7e1 100644
--- a/src/price.ts
+++ b/src/price.ts
@@ -1,8 +1,9 @@
 import { rates } from './rates';
 
-export function price(amount: number, tax = 0.18) {
-  return amount + amount * tax;
+export function price(amount: number, tax = 0.2) {
+  if (amount < 0) throw new RangeError('amount');
+  return round(amount * (1 + tax));
 }
 
 export const currency = 'INR';
-export const symbol = 'Rs';
+export const symbol = '₹';
diff --git a/README.md b/README.md
new file mode 100644
--- /dev/null
+++ b/README.md
@@ -0,0 +1,2 @@
+# Prices
+Run \`npm test\` before you push.`;
const diffInner = inspectTool({
  label: 'Patch or git diff output', sample: SAMPLE_DIFF, rows: 9, accept: '.diff,.patch,.txt,text/*',
  options: [{ key: 'view', label: 'View', type: 'segmented', options: [{ value: 'split', label: 'Side by side' }, { value: 'one', label: 'Single column' }], default: 'split' }],
  run: (s, o) => {
    injectStyle('wb-diff', DIFF_CSS);
    const files = parseDiff(s);
    if (!files.length) throw new Error('No changes found. Paste a unified diff, such as the output of "git diff" or "diff -u old new".');
    return [statGrid([{ label: 'Files', value: files.length }, { label: 'Added lines', value: files.reduce((n, f) => n + f.add, 0) }, { label: 'Removed lines', value: files.reduce((n, f) => n + f.del, 0) }]), ...files.slice(0, 200).map((f) => fileView(f, o.view === 'split'))];
  },
});

export default { 'log-parser': logs, 'diff-patch-viewer': diffInner } satisfies ToolModuleDefault;
