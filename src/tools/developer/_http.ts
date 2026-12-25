/**
 * HTTP request model shared by the cURL converter, code generators and the HTTP client:
 * parse curl commands, generate code in many languages, and a request editor UI.
 */
import { h, input, select, button, segmented, textarea, checkbox, setChildren, numberInput } from '../../lib/ui';
import { shellSplit, shq, cmdq, psq } from './_shell';
import { bytesToBase64, utf8 } from './_dev';

export interface MultipartField {
  name: string;
  value: string;
  /** File path (generators) – when set, value is ignored. */
  file?: string;
  type?: string;
}
export interface Req {
  method: string;
  url: string;
  headers: [string, string][];
  body: string | null;
  multipart: MultipartField[] | null;
  auth: { user: string; pass: string } | null;
  insecure: boolean;
  follow: boolean;
  compressed: boolean;
  timeout: number | null;
  warnings: string[];
}

export const emptyReq = (): Req => ({
  method: 'GET',
  url: '',
  headers: [],
  body: null,
  multipart: null,
  auth: null,
  insecure: false,
  follow: false,
  compressed: false,
  timeout: null,
  warnings: [],
});

export const getHeader = (r: Req, name: string) => r.headers.find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1];
const withoutHeader = (hs: [string, string][], name: string) => hs.filter(([k]) => k.toLowerCase() !== name.toLowerCase());

// ---------------------------------------------------------------------------
// curl parser
// ---------------------------------------------------------------------------
const VALUE_SHORT = new Set('XHdFuAebomwxUErCcDKTYyzQt'.split(''));
const LONG_WITH_VALUE = new Set([
  'request', 'header', 'data', 'data-raw', 'data-ascii', 'data-binary', 'data-urlencode', 'json', 'form', 'form-string', 'user', 'user-agent',
  'referer', 'cookie', 'output', 'max-time', 'connect-timeout', 'url', 'proxy', 'oauth2-bearer', 'cert', 'key', 'cacert', 'retry', 'write-out',
  'cookie-jar', 'resolve', 'connect-to', 'upload-file', 'limit-rate', 'interface', 'proxy-user', 'max-redirs', 'aws-sigv4', 'variable', 'expand-data',
  'dump-header', 'trace', 'trace-ascii', 'config', 'range', 'ciphers', 'socks5', 'unix-socket', 'netrc-file', 'retry-delay', 'retry-max-time', 'url-query',
]);
const SHORT_LONG: Record<string, string> = {
  X: 'request', H: 'header', d: 'data', F: 'form', u: 'user', A: 'user-agent', e: 'referer', b: 'cookie', o: 'output', m: 'max-time',
  x: 'proxy', I: 'head', G: 'get', L: 'location', k: 'insecure', s: 'silent', S: 'show-error', v: 'verbose', i: 'include', f: 'fail',
  O: 'remote-name', w: 'write-out', U: 'proxy-user', E: 'cert', r: 'range', C: 'continue-at', c: 'cookie-jar', D: 'dump-header', K: 'config',
  T: 'upload-file', Y: 'speed-limit', y: 'speed-time', z: 'time-cond', '#': 'progress-bar', '4': 'ipv4', '6': 'ipv6', N: 'no-buffer', g: 'globoff', Q: 'quote', t: 'telnet-option',
};
const IGNORED = new Set(['silent', 'show-error', 'verbose', 'include', 'fail', 'progress-bar', 'no-progress-meter', 'ipv4', 'ipv6', 'no-buffer', 'globoff', 'http1.0', 'http1.1', 'http2', 'http2-prior-knowledge', 'http3', 'tlsv1.2', 'tlsv1.3', 'fail-with-body', 'remote-name', 'remote-header-name', 'output', 'write-out', 'dump-header', 'location-trusted', 'max-redirs', 'retry', 'retry-delay', 'retry-max-time', 'path-as-is', 'tcp-nodelay', 'raw', 'no-keepalive', 'styled-output', 'no-styled-output', 'trace', 'trace-ascii', 'limit-rate']);

const urlEncodeCurl = (s: string) => encodeURIComponent(s).replace(/%20/g, '+').replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());

export function parseCurl(cmd: string): Req {
  const r = emptyReq();
  let text = cmd.trim().replace(/^\$\s+/, '');
  if (!text) throw new Error('Paste a curl command.');
  // Only the first command if several are chained.
  const args = shellSplit(text);
  let i = 0;
  while (i < args.length && args[i] !== 'curl' && !/(^|\/)curl(\.exe)?$/i.test(args[i])) i++;
  if (i >= args.length) throw new Error('This does not look like a curl command (it should start with "curl").');
  i++;
  const data: string[] = [];
  let forceGet = false;
  let explicitMethod = '';
  let json = false;
  const form: MultipartField[] = [];
  const queryParts: string[] = [];
  for (; i < args.length; i++) {
    let a = args[i];
    if (a === '|' || a === '&&' || a === ';' || a === '||') break;
    let name = '';
    let val: string | undefined;
    if (a.startsWith('--')) {
      name = a.slice(2);
      const eq = name.indexOf('=');
      if (eq > 0 && LONG_WITH_VALUE.has(name.slice(0, eq))) {
        val = name.slice(eq + 1);
        name = name.slice(0, eq);
      }
      if (name.startsWith('no-') && !IGNORED.has(name)) {
        continue;
      }
      if (val === undefined && LONG_WITH_VALUE.has(name)) val = args[++i];
    } else if (a.startsWith('-') && a.length > 1) {
      // Combined short flags, e.g. -sSL or -XPOST
      let j = 1;
      let handledName = '';
      while (j < a.length) {
        const ch = a[j];
        const ln = SHORT_LONG[ch];
        if (!ln) {
          r.warnings.push(`Unknown option -${ch} was ignored.`);
          j++;
          continue;
        }
        if (VALUE_SHORT.has(ch)) {
          val = j + 1 < a.length ? a.slice(j + 1) : args[++i];
          handledName = ln;
          break;
        }
        apply(ln, undefined);
        j++;
      }
      if (!handledName) continue;
      name = handledName;
    } else {
      if (!r.url) r.url = a;
      else r.warnings.push(`Extra argument "${a}" was ignored (only one URL is supported).`);
      continue;
    }
    apply(name, val);
  }

  function apply(name: string, val: string | undefined) {
    const need = () => {
      if (val === undefined) throw new Error(`Option --${name} needs a value.`);
      return val;
    };
    switch (name) {
      case 'request':
        explicitMethod = need().toUpperCase();
        break;
      case 'header': {
        const v = need();
        const idx = v.indexOf(':');
        if (idx < 0) {
          if (v.endsWith(';')) r.headers.push([v.slice(0, -1).trim(), '']);
          else if (v.startsWith('@')) r.warnings.push(`Headers from file ${v.slice(1)} are not supported.`);
          else r.warnings.push(`Header "${v}" has no colon and was ignored.`);
          break;
        }
        const k = v.slice(0, idx).trim();
        const hv = v.slice(idx + 1).trim();
        if (hv === '') r.headers = withoutHeader(r.headers, k);
        else r.headers.push([k, hv]);
        break;
      }
      case 'data':
      case 'data-ascii':
      case 'data-binary': {
        const v = need();
        if (v.startsWith('@')) {
          r.warnings.push(`The body is read from the file "${v.slice(1)}"; a placeholder is used.`);
          data.push(`<contents of ${v.slice(1)}>`);
        } else data.push(name === 'data-binary' ? v : v.replace(/[\r\n]/g, ''));
        break;
      }
      case 'data-raw':
        data.push(need());
        break;
      case 'data-urlencode': {
        const v = need();
        const eq = v.indexOf('=');
        const at = v.indexOf('@');
        if (at >= 0 && (eq < 0 || at < eq)) {
          r.warnings.push(`--data-urlencode reads a file (${v}); a placeholder is used.`);
          data.push(`${v.slice(0, at) ? v.slice(0, at) + '=' : ''}<contents of ${v.slice(at + 1)}>`);
        } else if (eq === 0) data.push(urlEncodeCurl(v.slice(1)));
        else if (eq > 0) data.push(`${v.slice(0, eq)}=${urlEncodeCurl(v.slice(eq + 1))}`);
        else data.push(urlEncodeCurl(v));
        break;
      }
      case 'json':
        json = true;
        data.push(need());
        break;
      case 'form':
      case 'form-string': {
        const v = need();
        const eq = v.indexOf('=');
        if (eq < 0) {
          r.warnings.push(`Form field "${v}" has no "=" and was ignored.`);
          break;
        }
        const fname = v.slice(0, eq);
        let fval = v.slice(eq + 1);
        if (name === 'form' && (fval.startsWith('@') || fval.startsWith('<'))) {
          const parts = fval.slice(1).split(';');
          const type = parts.find((p) => p.startsWith('type='))?.slice(5);
          form.push({ name: fname, value: '', file: parts[0], type });
        } else {
          if (name === 'form') fval = fval.split(';type=')[0];
          form.push({ name: fname, value: fval });
        }
        break;
      }
      case 'user': {
        const v = need();
        const idx = v.indexOf(':');
        r.auth = idx >= 0 ? { user: v.slice(0, idx), pass: v.slice(idx + 1) } : { user: v, pass: '' };
        break;
      }
      case 'user-agent':
        r.headers.push(['User-Agent', need()]);
        break;
      case 'referer':
        r.headers.push(['Referer', need().replace(/;auto$/, '')]);
        break;
      case 'cookie': {
        const v = need();
        if (v.includes('=')) r.headers.push(['Cookie', v]);
        else r.warnings.push(`Cookies from file "${v}" are not supported.`);
        break;
      }
      case 'oauth2-bearer':
        r.headers.push(['Authorization', `Bearer ${need()}`]);
        break;
      case 'head':
        explicitMethod = 'HEAD';
        break;
      case 'get':
        forceGet = true;
        break;
      case 'location':
        r.follow = true;
        break;
      case 'insecure':
        r.insecure = true;
        break;
      case 'compressed':
        r.compressed = true;
        break;
      case 'url':
        r.url = need();
        break;
      case 'url-query':
        queryParts.push(need().replace(/^\+/, ''));
        break;
      case 'max-time':
        r.timeout = Number(need());
        break;
      case 'connect-timeout':
        if (r.timeout === null) r.timeout = Number(need());
        break;
      case 'proxy':
      case 'proxy-user':
        r.warnings.push(`Proxy settings (--${name}) are not converted.`);
        break;
      case 'upload-file':
        explicitMethod ||= 'PUT';
        r.warnings.push(`The body is uploaded from the file "${val}"; a placeholder is used.`);
        data.push(`<contents of ${val}>`);
        break;
      case 'cert':
      case 'key':
      case 'cacert':
        r.warnings.push(`TLS client certificate options (--${name}) are not converted.`);
        break;
      default:
        if (!IGNORED.has(name) && !LONG_WITH_VALUE.has(name)) r.warnings.push(`Option --${name} was ignored.`);
    }
  }

  if (!r.url) throw new Error('No URL found in the curl command.');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(r.url)) r.url = 'http://' + r.url;
  if (queryParts.length) r.url += (r.url.includes('?') ? '&' : '?') + queryParts.join('&');
  if (form.length) {
    r.multipart = form;
    r.headers = withoutHeader(r.headers, 'content-type');
  }
  if (data.length) {
    const body = data.join('&');
    if (forceGet) {
      r.url += (r.url.includes('?') ? '&' : '?') + body;
    } else {
      r.body = json ? data.join('') : body;
      if (json) {
        if (!getHeader(r, 'content-type')) r.headers.push(['Content-Type', 'application/json']);
        if (!getHeader(r, 'accept')) r.headers.push(['Accept', 'application/json']);
      } else if (!getHeader(r, 'content-type')) r.headers.push(['Content-Type', 'application/x-www-form-urlencoded']);
    }
  }
  r.method = explicitMethod || (forceGet ? 'GET' : r.body !== null || r.multipart ? 'POST' : 'GET');
  if (r.compressed && !getHeader(r, 'accept-encoding')) r.headers.push(['Accept-Encoding', 'gzip, deflate, br']);
  return r;
}

// ---------------------------------------------------------------------------
// Code generators
// ---------------------------------------------------------------------------
export const TARGETS = [
  { value: 'curl', label: 'cURL' },
  { value: 'fetch', label: 'JavaScript (fetch)' },
  { value: 'axios', label: 'JavaScript (Axios)' },
  { value: 'node', label: 'Node.js (fetch)' },
  { value: 'python', label: 'Python (requests)' },
  { value: 'go', label: 'Go (net/http)' },
  { value: 'php', label: 'PHP (cURL)' },
  { value: 'java', label: 'Java (HttpClient)' },
  { value: 'csharp', label: 'C# (HttpClient)' },
  { value: 'ruby', label: 'Ruby (Net::HTTP)' },
  { value: 'rust', label: 'Rust (reqwest)' },
  { value: 'powershell', label: 'PowerShell' },
  { value: 'httpie', label: 'HTTPie' },
  { value: 'wget', label: 'Wget' },
] as const;
export type Target = (typeof TARGETS)[number]['value'];

const js = (s: string) => JSON.stringify(s);
const py = (s: string) => {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  return q + s.replace(/\\/g, '\\\\').replace(new RegExp(q, 'g'), '\\' + q).replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t') + q;
};
const php = (s: string) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
const ruby = py;

function parseJsonBody(r: Req): any | undefined {
  if (r.body === null) return undefined;
  const ct = (getHeader(r, 'content-type') ?? '').toLowerCase();
  if (!ct.includes('json')) return undefined;
  try {
    return JSON.parse(r.body);
  } catch {
    return undefined;
  }
}
function parseFormBody(r: Req): [string, string][] | undefined {
  if (r.body === null) return undefined;
  const ct = (getHeader(r, 'content-type') ?? '').toLowerCase();
  if (!ct.includes('x-www-form-urlencoded')) return undefined;
  if (!/^[^=&]+=[^&]*(&[^=&]+=[^&]*)*$/.test(r.body)) return undefined;
  return [...new URLSearchParams(r.body).entries()];
}

const hasRepeats = (f: [string, string][]) => new Set(f.map(([k]) => k)).size < f.length;
/** An object, or a list of pairs when a field name is used twice. */
const formLiteral = (f: [string, string][]) => (hasRepeats(f) ? `[\n${f.map((p) => `  [${js(p[0])}, ${js(p[1])}]`).join(',\n')}\n]` : JSON.stringify(Object.fromEntries(f), null, 2));
const pyPairs = (f: [string, string][]) => (hasRepeats(f) ? `[\n${f.map(([k, v]) => `    (${py(k)}, ${py(v)}),`).join('\n')}\n]` : pyLiteral(Object.fromEntries(f)));

function indentLines(s: string, pad: string) {
  return s.split('\n').map((l, i) => (i ? pad + l : l)).join('\n');
}

export function pyLiteral(v: any, ind = 0): string {
  const pad = '    '.repeat(ind + 1);
  const end = '    '.repeat(ind);
  if (v === null) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return py(v);
  if (Array.isArray(v)) return v.length ? `[\n${v.map((x) => pad + pyLiteral(x, ind + 1)).join(',\n')},\n${end}]` : '[]';
  const ks = Object.keys(v);
  return ks.length ? `{\n${ks.map((k) => `${pad}${py(k)}: ${pyLiteral(v[k], ind + 1)}`).join(',\n')},\n${end}}` : '{}';
}
function rubyLiteral(v: any, ind = 0): string {
  const pad = '  '.repeat(ind + 1);
  const end = '  '.repeat(ind);
  if (v === null) return 'nil';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  if (typeof v === 'string') return ruby(v);
  if (Array.isArray(v)) return v.length ? `[\n${v.map((x) => pad + rubyLiteral(x, ind + 1)).join(',\n')}\n${end}]` : '[]';
  const ks = Object.keys(v);
  return ks.length ? `{\n${ks.map((k) => `${pad}${ruby(k)} => ${rubyLiteral(v[k], ind + 1)}`).join(',\n')}\n${end}}` : '{}';
}
function phpLiteral(v: any, ind = 0): string {
  const pad = '    '.repeat(ind + 1);
  const end = '    '.repeat(ind);
  if (v === null) return 'null';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  if (typeof v === 'string') return php(v);
  if (Array.isArray(v)) return v.length ? `[\n${v.map((x) => pad + phpLiteral(x, ind + 1)).join(',\n')},\n${end}]` : '[]';
  const ks = Object.keys(v);
  return ks.length ? `[\n${ks.map((k) => `${pad}${php(k)} => ${phpLiteral(v[k], ind + 1)}`).join(',\n')},\n${end}]` : '[]';
}

const basic = (a: { user: string; pass: string }) => 'Basic ' + bytesToBase64(utf8(`${a.user}:${a.pass}`));

function gCurl(r: Req, style: 'bash' | 'cmd' = 'bash'): string {
  const q = style === 'cmd' ? cmdq : shq;
  const parts: string[] = [];
  const first = `curl${r.method === 'GET' && !r.body ? '' : r.method === 'HEAD' ? ' -I' : r.method === 'POST' && (r.body !== null || r.multipart) ? '' : ' -X ' + r.method} ${q(r.url)}`;
  for (const [k, v] of r.headers) {
    if (r.compressed && k.toLowerCase() === 'accept-encoding') continue;
    parts.push(`-H ${q(`${k}: ${v}`)}`);
  }
  if (r.auth) parts.push(`-u ${q(`${r.auth.user}:${r.auth.pass}`)}`);
  if (r.multipart) for (const f of r.multipart) parts.push(`-F ${q(f.file ? `${f.name}=@${f.file}${f.type ? ';type=' + f.type : ''}` : `${f.name}=${f.value}`)}`);
  if (r.body !== null) parts.push(`--data-raw ${q(r.body)}`);
  if (r.follow) parts.push('-L');
  if (r.insecure) parts.push('-k');
  if (r.compressed) parts.push('--compressed');
  if (r.timeout) parts.push(`--max-time ${r.timeout}`);
  const cont = style === 'cmd' ? ' ^\n  ' : ' \\\n  ';
  return [first, ...parts].join(parts.length > 1 || first.length + parts.join(' ').length > 80 ? cont : ' ');
}

function jsHeaders(hs: [string, string][], pad: string): string {
  if (!hs.length) return '{}';
  return `{\n${hs.map(([k, v]) => `${pad}  ${js(k)}: ${js(v)},`).join('\n')}\n${pad}}`;
}

function gFetch(r: Req, node = false): string {
  const lines: string[] = [];
  let hs = [...r.headers];
  if (r.auth) hs.push(['Authorization', basic(r.auth)]);
  let bodyExpr = '';
  const jsonBody = parseJsonBody(r);
  if (r.multipart) {
    hs = withoutHeader(hs, 'content-type');
    if (node && r.multipart.some((f) => f.file)) lines.push("import fs from 'node:fs';", '');
    lines.push('const form = new FormData();');
    for (const f of r.multipart) {
      if (f.file) {
        const base = f.file.split(/[\\/]/).pop();
        lines.push(node ? `form.append(${js(f.name)}, await fs.openAsBlob(${js(f.file)}), ${js(base!)});` : `form.append(${js(f.name)}, fileInput.files[0]); // ${f.file}`);
      } else lines.push(`form.append(${js(f.name)}, ${js(f.value)});`);
    }
    lines.push('');
    bodyExpr = 'form';
  } else if (jsonBody !== undefined) bodyExpr = `JSON.stringify(${indentLines(JSON.stringify(jsonBody, null, 2), '  ')})`;
  else if (r.body !== null) bodyExpr = parseFormBody(r) ? `new URLSearchParams(${indentLines(formLiteral(parseFormBody(r)!), '  ')})` : js(r.body);
  const opts: string[] = [];
  if (r.method !== 'GET' || bodyExpr) opts.push(`  method: ${js(r.method)},`);
  if (hs.length) opts.push(`  headers: ${jsHeaders(hs, '  ')},`);
  if (bodyExpr) opts.push(`  body: ${bodyExpr},`);
  if (r.timeout) opts.push(`  signal: AbortSignal.timeout(${Math.round(r.timeout * 1000)}),`);
  if (!r.follow && node) opts.push(`  redirect: 'manual', // curl does not follow redirects without -L`);
  if (r.insecure && node) lines.unshift('// curl -k: for testing only, run with NODE_TLS_REJECT_UNAUTHORIZED=0', '');
  lines.push(`const response = await fetch(${js(r.url)}${opts.length ? `, {\n${opts.join('\n')}\n}` : ''});`);
  const ct = (getHeader(r, 'accept') ?? '').toLowerCase();
  lines.push('', `console.log(response.status);`, ct.includes('json') ? 'const data = await response.json();' : 'const data = await response.text();', 'console.log(data);');
  return lines.join('\n');
}

function gAxios(r: Req): string {
  const lines: string[] = ["import axios from 'axios';", ''];
  let hs = [...r.headers];
  let data = '';
  const jsonBody = parseJsonBody(r);
  if (r.multipart) {
    hs = withoutHeader(hs, 'content-type');
    lines.push('const form = new FormData();');
    for (const f of r.multipart) lines.push(f.file ? `form.append(${js(f.name)}, fileInput.files[0]); // ${f.file}` : `form.append(${js(f.name)}, ${js(f.value)});`);
    lines.push('');
    data = 'form';
  } else if (jsonBody !== undefined) data = indentLines(JSON.stringify(jsonBody, null, 2), '  ');
  else if (r.body !== null) data = parseFormBody(r) ? `new URLSearchParams(${indentLines(formLiteral(parseFormBody(r)!), '  ')})` : js(r.body);
  const o: string[] = [`  method: ${js(r.method.toLowerCase())},`, `  url: ${js(r.url)},`];
  if (hs.length) o.push(`  headers: ${jsHeaders(hs, '  ')},`);
  if (data) o.push(`  data: ${data},`);
  if (r.auth) o.push(`  auth: { username: ${js(r.auth.user)}, password: ${js(r.auth.pass)} },`);
  if (r.timeout) o.push(`  timeout: ${Math.round(r.timeout * 1000)},`);
  if (!r.follow) o.push('  maxRedirects: 0, // Node.js only; curl does not follow redirects without -L');
  lines.push(`const response = await axios({\n${o.join('\n')}\n});`, '', 'console.log(response.status);', 'console.log(response.data);');
  return lines.join('\n');
}

function gPython(r: Req): string {
  const lines: string[] = ['import requests', ''];
  const args: string[] = [py(r.url)];
  let hs = [...r.headers];
  const jsonBody = parseJsonBody(r);
  const formBody = parseFormBody(r);
  if (r.multipart) hs = withoutHeader(hs, 'content-type');
  if (jsonBody !== undefined) hs = withoutHeader(hs, 'content-type');
  if (formBody) hs = withoutHeader(hs, 'content-type');
  if (hs.length) {
    lines.push(`headers = ${pyLiteral(Object.fromEntries(hs))}`, '');
    args.push('headers=headers');
  }
  if (r.multipart) {
    const files = r.multipart.filter((f) => f.file);
    const fields = r.multipart.filter((f) => !f.file);
    if (fields.length) {
      lines.push(`data = ${pyPairs(fields.map((f) => [f.name, f.value]))}`, '');
      args.push('data=data');
    }
    if (files.length) {
      lines.push(`files = [\n${files.map((f) => `    (${py(f.name)}, open(${py(f.file!)}, 'rb')),`).join('\n')}\n]`, '');
      args.push('files=files');
    }
  } else if (jsonBody !== undefined) {
    lines.push(`json_data = ${pyLiteral(jsonBody)}`, '');
    args.push('json=json_data');
  } else if (formBody) {
    lines.push(`data = ${pyPairs(formBody)}`, '');
    args.push('data=data');
  } else if (r.body !== null) {
    lines.push(`data = ${py(r.body)}`, '');
    args.push('data=data');
  }
  if (r.auth) args.push(`auth=(${py(r.auth.user)}, ${py(r.auth.pass)})`);
  if (r.insecure) args.push('verify=False');
  if (!r.follow && r.method !== 'HEAD') args.push('allow_redirects=False');
  if (r.timeout) args.push(`timeout=${r.timeout}`);
  const m = r.method.toLowerCase();
  const fn = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'].includes(m) ? `requests.${m}(` : `requests.request(${py(r.method)}, `;
  lines.push(`response = ${fn}${args.join(', ')})`, '', 'print(response.status_code)', 'print(response.text)');
  return lines.join('\n');
}

function gGo(r: Req): string {
  const imports = new Set(['fmt', 'io', 'net/http']);
  const body: string[] = [];
  let bodyVar = 'nil';
  if (r.multipart) {
    imports.add('bytes');
    imports.add('mime/multipart');
    body.push('\tvar buf bytes.Buffer', '\tw := multipart.NewWriter(&buf)');
    for (const f of r.multipart) {
      if (f.file) {
        imports.add('os');
        imports.add('path/filepath');
        body.push(`\tf, err := os.Open(${js(f.file)})`, '\tif err != nil {\n\t\tpanic(err)\n\t}', `\tfw, _ := w.CreateFormFile(${js(f.name)}, filepath.Base(f.Name()))`, '\tio.Copy(fw, f)', '\tf.Close()');
      } else body.push(`\tw.WriteField(${js(f.name)}, ${js(f.value)})`);
    }
    body.push('\tw.Close()', '');
    bodyVar = '&buf';
  } else if (r.body !== null) {
    imports.add('strings');
    const lit = r.body.includes('`') ? js(r.body) : '`' + r.body + '`';
    body.push(`\tbody := strings.NewReader(${lit})`);
    bodyVar = 'body';
  }
  body.push(`\treq, err := http.NewRequest(${js(r.method)}, ${js(r.url)}, ${bodyVar})`, '\tif err != nil {\n\t\tpanic(err)\n\t}');
  for (const [k, v] of r.headers) if (!(r.multipart && k.toLowerCase() === 'content-type')) body.push(`\treq.Header.Set(${js(k)}, ${js(v)})`);
  if (r.multipart) body.push('\treq.Header.Set("Content-Type", w.FormDataContentType())');
  if (r.auth) body.push(`\treq.SetBasicAuth(${js(r.auth.user)}, ${js(r.auth.pass)})`);
  body.push('');
  const client: string[] = [];
  if (r.insecure) {
    imports.add('crypto/tls');
    client.push('\t\tTransport: &http.Transport{TLSClientConfig: &tls.Config{InsecureSkipVerify: true}},');
  }
  if (r.timeout) {
    imports.add('time');
    client.push(`\t\tTimeout: ${r.timeout} * time.Second,`);
  }
  if (!r.follow) client.push('\t\tCheckRedirect: func(req *http.Request, via []*http.Request) error {\n\t\t\treturn http.ErrUseLastResponse\n\t\t},');
  body.push(client.length ? `\tclient := &http.Client{\n${client.join('\n')}\n\t}` : '\tclient := &http.Client{}');
  body.push('\tresp, err := client.Do(req)', '\tif err != nil {\n\t\tpanic(err)\n\t}', '\tdefer resp.Body.Close()', '', '\tdata, err := io.ReadAll(resp.Body)', '\tif err != nil {\n\t\tpanic(err)\n\t}', '\tfmt.Println(resp.StatusCode)', '\tfmt.Println(string(data))');
  return `package main\n\nimport (\n${[...imports].sort().map((x) => `\t"${x}"`).join('\n')}\n)\n\nfunc main() {\n${body.join('\n')}\n}`;
}

function gPhp(r: Req): string {
  const l = ['<?php', '', '$ch = curl_init();', `curl_setopt($ch, CURLOPT_URL, ${php(r.url)});`, 'curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);'];
  if (r.method === 'HEAD') l.push('curl_setopt($ch, CURLOPT_NOBODY, true);');
  else if (r.method !== 'GET') l.push(`curl_setopt($ch, CURLOPT_CUSTOMREQUEST, ${php(r.method)});`);
  const hs = r.multipart ? withoutHeader(r.headers, 'content-type') : r.headers;
  if (hs.length) l.push(`curl_setopt($ch, CURLOPT_HTTPHEADER, [\n${hs.map(([k, v]) => `    ${php(`${k}: ${v}`)},`).join('\n')}\n]);`);
  if (r.multipart)
    l.push(`curl_setopt($ch, CURLOPT_POSTFIELDS, [\n${r.multipart.map((f) => `    ${php(f.name)} => ${f.file ? `new CURLFile(${php(f.file)}${f.type ? ', ' + php(f.type) : ''})` : php(f.value)},`).join('\n')}\n]);`);
  else if (r.body !== null) {
    const jb = parseJsonBody(r);
    l.push(jb !== undefined ? `curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode(${phpLiteral(jb)}));` : `curl_setopt($ch, CURLOPT_POSTFIELDS, ${php(r.body)});`);
  }
  if (r.auth) l.push(`curl_setopt($ch, CURLOPT_USERPWD, ${php(`${r.auth.user}:${r.auth.pass}`)});`);
  if (r.follow) l.push('curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);');
  if (r.insecure) l.push('curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);', 'curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 0);');
  if (r.compressed) l.push("curl_setopt($ch, CURLOPT_ENCODING, '');");
  if (r.timeout) l.push(`curl_setopt($ch, CURLOPT_TIMEOUT, ${Math.ceil(r.timeout)});`);
  l.push('', '$response = curl_exec($ch);', 'if ($response === false) {', "    echo 'Error: ' . curl_error($ch);", '}', '$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);', 'curl_close($ch);', '', 'echo $status . PHP_EOL;', 'echo $response;');
  return l.join('\n');
}

function gJava(r: Req): string {
  const l: string[] = ['import java.net.URI;', 'import java.net.http.HttpClient;', 'import java.net.http.HttpRequest;', 'import java.net.http.HttpResponse;'];
  if (r.timeout) l.push('import java.time.Duration;');
  if (r.auth) l.push('import java.util.Base64;');
  l.push('', 'public class Main {', '    public static void main(String[] args) throws Exception {');
  const b: string[] = [];
  b.push(`HttpClient client = HttpClient.newBuilder()${r.follow ? '\n            .followRedirects(HttpClient.Redirect.NORMAL)' : ''}${r.timeout ? `\n            .connectTimeout(Duration.ofSeconds(${Math.ceil(r.timeout)}))` : ''}\n            .build();`, '');
  const chain: string[] = [`HttpRequest request = HttpRequest.newBuilder()`, `    .uri(URI.create(${js(r.url)}))`];
  for (const [k, v] of r.headers) chain.push(`    .header(${js(k)}, ${js(v)})`);
  if (r.auth) chain.push(`    .header("Authorization", "Basic " + Base64.getEncoder().encodeToString(${js(`${r.auth.user}:${r.auth.pass}`)}.getBytes()))`);
  if (r.multipart) {
    b.push('// Multipart bodies need a helper library (e.g. Apache HttpClient MultipartEntityBuilder) or a hand-built body.');
  }
  const pub = r.body !== null ? `HttpRequest.BodyPublishers.ofString(${js(r.body)})` : 'HttpRequest.BodyPublishers.noBody()';
  chain.push(`    .method(${js(r.method)}, ${pub})`, '    .build();');
  b.push(...chain, '', 'HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());', 'System.out.println(response.statusCode());', 'System.out.println(response.body());');
  if (r.insecure) b.unshift('// curl -k (skip TLS verification) needs a custom SSLContext in Java.');
  l.push(...b.map((x) => (x ? x.split('\n').map((y) => '        ' + y).join('\n') : '')), '    }', '}');
  return l.join('\n');
}

function gCsharp(r: Req): string {
  const l: string[] = ['using System.Net.Http;', 'using System.Net.Http.Headers;', 'using System.Text;', ''];
  if (r.insecure) l.push('var handler = new HttpClientHandler { ServerCertificateCustomValidationCallback = HttpClientHandler.DangerousAcceptAnyServerCertificateValidator, AllowAutoRedirect = ' + String(r.follow) + ' };');
  else l.push(`var handler = new HttpClientHandler { AllowAutoRedirect = ${String(r.follow)} };`);
  l.push('using var client = new HttpClient(handler);');
  if (r.timeout) l.push(`client.Timeout = TimeSpan.FromSeconds(${r.timeout});`);
  l.push('', `var request = new HttpRequestMessage(new HttpMethod(${js(r.method)}), ${js(r.url)});`);
  const ct = getHeader(r, 'content-type');
  for (const [k, v] of r.headers) if (k.toLowerCase() !== 'content-type') l.push(`request.Headers.TryAddWithoutValidation(${js(k)}, ${js(v)});`);
  if (r.auth) l.push(`request.Headers.Authorization = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(Encoding.UTF8.GetBytes(${js(`${r.auth.user}:${r.auth.pass}`)})));`);
  if (r.multipart) {
    l.push('var form = new MultipartFormDataContent();');
    for (const f of r.multipart) l.push(f.file ? `form.Add(new ByteArrayContent(File.ReadAllBytes(${js(f.file)})), ${js(f.name)}, ${js(f.file.split(/[\\/]/).pop()!)});` : `form.Add(new StringContent(${js(f.value)}), ${js(f.name)});`);
    l.push('request.Content = form;');
  } else if (r.body !== null) {
    l.push(`request.Content = new StringContent(${js(r.body)});`);
    if (ct) l.push(`request.Content.Headers.ContentType = MediaTypeHeaderValue.Parse(${js(ct)});`);
  }
  l.push('', 'var response = await client.SendAsync(request);', 'Console.WriteLine((int)response.StatusCode);', 'Console.WriteLine(await response.Content.ReadAsStringAsync());');
  return l.join('\n');
}

function gRuby(r: Req): string {
  const l = ["require 'net/http'", "require 'uri'"];
  const jb = parseJsonBody(r);
  if (jb !== undefined) l.push("require 'json'");
  l.push('', `uri = URI(${ruby(r.url)})`);
  const cls = { GET: 'Get', POST: 'Post', PUT: 'Put', PATCH: 'Patch', DELETE: 'Delete', HEAD: 'Head', OPTIONS: 'Options' }[r.method] ?? null;
  l.push(cls ? `request = Net::HTTP::${cls}.new(uri)` : `request = Net::HTTPGenericRequest.new(${ruby(r.method)}, true, true, uri)`);
  for (const [k, v] of r.headers) if (!(r.multipart && k.toLowerCase() === 'content-type')) l.push(`request[${ruby(k)}] = ${ruby(v)}`);
  if (r.auth) l.push(`request.basic_auth(${ruby(r.auth.user)}, ${ruby(r.auth.pass)})`);
  if (r.multipart) l.push(`request.set_form([\n${r.multipart.map((f) => `  [${ruby(f.name)}, ${f.file ? `File.open(${ruby(f.file)})` : ruby(f.value)}],`).join('\n')}\n], 'multipart/form-data')`);
  else if (jb !== undefined) l.push(`request.body = JSON.dump(${rubyLiteral(jb)})`);
  else if (r.body !== null) l.push(`request.body = ${ruby(r.body)}`);
  const opts = [`use_ssl: uri.scheme == 'https'`];
  if (r.insecure) opts.push('verify_mode: OpenSSL::SSL::VERIFY_NONE');
  if (r.timeout) opts.push(`read_timeout: ${r.timeout}`);
  l.push('', `response = Net::HTTP.start(uri.hostname, uri.port, ${opts.join(', ')}) do |http|`, '  http.request(request)', 'end', '', 'puts response.code', 'puts response.body');
  if (r.follow) l.push('# Net::HTTP does not follow redirects automatically; check response["location"].');
  return l.join('\n');
}

function gRust(r: Req): string {
  const l: string[] = ['// Cargo.toml: reqwest = { version = "0.12", features = ["blocking", "json", "multipart"] }', '', 'fn main() -> Result<(), Box<dyn std::error::Error>> {'];
  const cb: string[] = ['    let client = reqwest::blocking::Client::builder()'];
  if (!r.follow) cb.push('        .redirect(reqwest::redirect::Policy::none())');
  if (r.insecure) cb.push('        .danger_accept_invalid_certs(true)');
  if (r.timeout) cb.push(`        .timeout(std::time::Duration::from_secs(${Math.ceil(r.timeout)}))`);
  cb.push('        .build()?;');
  l.push(...cb, '');
  if (r.multipart) {
    l.push('    let form = reqwest::blocking::multipart::Form::new()');
    for (const f of r.multipart) l.push(f.file ? `        .file(${js(f.name)}, ${js(f.file)})?` : `        .text(${js(f.name)}, ${js(f.value)})`);
    l[l.length - 1] += ';';
    l.push('');
  }
  const ch: string[] = [`    let response = client.request(reqwest::Method::from_bytes(b${js(r.method)})?, ${js(r.url)})`];
  for (const [k, v] of r.headers) if (!(r.multipart && k.toLowerCase() === 'content-type')) ch.push(`        .header(${js(k)}, ${js(v)})`);
  if (r.auth) ch.push(`        .basic_auth(${js(r.auth.user)}, Some(${js(r.auth.pass)}))`);
  if (r.multipart) ch.push('        .multipart(form)');
  else if (r.body !== null) ch.push(`        .body(${r.body.includes('"#') ? js(r.body) : `r#"${r.body}"#`})`);
  ch.push('        .send()?;');
  l.push(...ch, '', '    println!("{}", response.status());', '    println!("{}", response.text()?);', '    Ok(())', '}');
  return l.join('\n');
}

function gPowershell(r: Req): string {
  const l: string[] = [];
  let hs = [...r.headers];
  const ct = getHeader(r, 'content-type');
  hs = withoutHeader(hs, 'content-type');
  if (r.auth) hs.push(['Authorization', basic(r.auth)]);
  if (hs.length) l.push(`$headers = @{\n${hs.map(([k, v]) => `    ${psq(k)} = ${psq(v)}`).join('\n')}\n}`, '');
  const args = [`-Uri ${psq(r.url)}`, `-Method ${r.method[0] + r.method.slice(1).toLowerCase()}`];
  if (hs.length) args.push('-Headers $headers');
  if (r.multipart) {
    l.push(`$form = @{\n${r.multipart.map((f) => `    ${psq(f.name)} = ${f.file ? `Get-Item ${psq(f.file)}` : psq(f.value)}`).join('\n')}\n}`, '');
    args.push('-Form $form');
  } else if (r.body !== null) {
    if (ct) args.push(`-ContentType ${psq(ct)}`);
    args.push(`-Body ${psq(r.body)}`);
  }
  if (r.insecure) args.push('-SkipCertificateCheck');
  if (r.timeout) args.push(`-TimeoutSec ${Math.ceil(r.timeout)}`);
  if (!r.follow) args.push('-MaximumRedirection 0');
  l.push(`$response = Invoke-WebRequest ${args.join(' `\n    ')}`, '', '$response.StatusCode', '$response.Content');
  return l.join('\n');
}

function gHttpie(r: Req): string {
  const parts: string[] = ['http'];
  const jb = parseJsonBody(r);
  const fb = parseFormBody(r);
  const flatJson = !!jb && typeof jb === 'object' && !Array.isArray(jb);
  if (r.multipart) parts.push('--multipart');
  else if (fb) parts.push('--form');
  if (r.follow) parts.push('--follow');
  if (r.insecure) parts.push('--verify=no');
  if (r.timeout) parts.push(`--timeout=${r.timeout}`);
  if (r.auth) parts.push(`-a ${shq(`${r.auth.user}:${r.auth.pass}`)}`);
  let raw = '';
  const items: string[] = [];
  if (r.multipart) for (const f of r.multipart) items.push(shq(f.file ? `${f.name}@${f.file}` : `${f.name}=${f.value}`));
  else if (jb !== undefined && flatJson && !Array.isArray(jb)) {
    for (const [k, v] of Object.entries(jb)) items.push(typeof v === 'string' ? shq(`${k}=${v}`) : shq(`${k}:=${JSON.stringify(v)}`));
  } else if (fb) for (const [k, v] of fb) items.push(shq(`${k}=${v}`));
  else if (r.body !== null) raw = r.body;
  if (raw) parts.push(`--raw ${shq(raw)}`);
  parts.push(r.method, shq(r.url));
  for (const [k, v] of r.headers) {
    const lk = k.toLowerCase();
    if (lk === 'content-type' && (jb !== undefined || fb || r.multipart) && !raw) continue;
    if (lk === 'accept' && v === 'application/json' && jb !== undefined) continue;
    parts.push(shq(`${k}:${v}`));
  }
  parts.push(...items);
  return parts.join(' ');
}

function gWget(r: Req): string {
  const p = ['wget', '--quiet', '-O', '-', `--method=${r.method}`];
  for (const [k, v] of r.headers) p.push(`--header=${shq(`${k}: ${v}`)}`);
  if (r.auth) p.push(`--user=${shq(r.auth.user)}`, `--password=${shq(r.auth.pass)}`);
  if (r.body !== null) p.push(`--body-data=${shq(r.body)}`);
  if (r.multipart) p.push('# wget cannot send multipart/form-data; use curl -F instead');
  if (r.insecure) p.push('--no-check-certificate');
  if (!r.follow) p.push('--max-redirect=0');
  if (r.timeout) p.push(`--timeout=${r.timeout}`);
  p.push(shq(r.url));
  return p.join(' \\\n  ');
}

export function generate(r: Req, target: Target, opts: { curlStyle?: 'bash' | 'cmd' } = {}): string {
  switch (target) {
    case 'curl':
      return gCurl(r, opts.curlStyle);
    case 'fetch':
      return gFetch(r, false);
    case 'node':
      return gFetch(r, true);
    case 'axios':
      return gAxios(r);
    case 'python':
      return gPython(r);
    case 'go':
      return gGo(r);
    case 'php':
      return gPhp(r);
    case 'java':
      return gJava(r);
    case 'csharp':
      return gCsharp(r);
    case 'ruby':
      return gRuby(r);
    case 'rust':
      return gRust(r);
    case 'powershell':
      return gPowershell(r);
    case 'httpie':
      return gHttpie(r);
    case 'wget':
      return gWget(r);
  }
}

// ---------------------------------------------------------------------------
// Request editor UI
// ---------------------------------------------------------------------------
export const COMMON_HEADERS = [
  'Accept', 'Accept-Language', 'Authorization', 'Cache-Control', 'Content-Type', 'Cookie', 'If-None-Match', 'If-Modified-Since', 'Origin',
  'Referer', 'User-Agent', 'X-API-Key', 'X-Requested-With', 'X-Request-ID', 'Idempotency-Key',
];

export interface KvRow {
  on: boolean;
  k: string;
  v: string;
  file?: File | null;
  isFile?: boolean;
}

/** Editable key/value list with enable checkboxes. */
export function kvEditor(o: { rows: KvRow[]; keyPh?: string; valPh?: string; onChange: () => void; files?: 'path' | 'file'; datalist?: string[] }) {
  let rows = o.rows.map((r) => ({ ...r }));
  const box = h('div', { class: 'dv-kv-editor' });
  const listId = o.datalist ? 'dl-' + Math.random().toString(36).slice(2) : undefined;
  const dl = o.datalist ? h('datalist', { id: listId }, o.datalist.map((x) => h('option', { value: x }))) : null;
  function render() {
    setChildren(
      box,
      rows.map((r, i) => {
        const on = h('input', { type: 'checkbox', checked: r.on, title: 'Include', onChange: (e: Event) => { r.on = (e.target as HTMLInputElement).checked; o.onChange(); } });
        const k = input({ value: r.k, placeholder: o.keyPh ?? 'Name', mono: true, attrs: listId ? { list: listId } : undefined, onInput: (v) => { r.k = v; o.onChange(); } });
        let valEl: HTMLElement;
        if (o.files && r.isFile) {
          if (o.files === 'file') {
            const fi = h('input', { type: 'file', class: 'tk-input', onChange: (e: Event) => { r.file = (e.target as HTMLInputElement).files?.[0] ?? null; r.v = r.file?.name ?? ''; o.onChange(); } });
            valEl = fi;
          } else valEl = input({ value: r.v, placeholder: 'File path, e.g. ./photo.jpg', mono: true, onInput: (v) => { r.v = v; o.onChange(); } });
        } else valEl = input({ value: r.v, placeholder: o.valPh ?? 'Value', mono: true, onInput: (v) => { r.v = v; o.onChange(); } });
        const typeSel = o.files
          ? select([{ value: 'text', label: 'Text' }, { value: 'file', label: 'File' }], { value: r.isFile ? 'file' : 'text', onChange: (v) => { r.isFile = v === 'file'; r.v = ''; r.file = null; render(); o.onChange(); } })
          : null;
        const del = button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => { rows.splice(i, 1); render(); o.onChange(); } });
        return h('div', { class: 'dv-kv-line' }, on, k, typeSel ? h('div', { class: 'dv-flex', style: 'flex-wrap:nowrap' }, typeSel, valEl) : valEl, del);
      }),
      h('div', null, button('Add', { size: 'sm', variant: 'ghost', icon: 'plus', onClick: () => { rows.push({ on: true, k: '', v: '' }); render(); (box.querySelectorAll('.dv-kv-line input.tk-input')[rows.length * 2 - 2] as HTMLInputElement | undefined)?.focus(); } })),
      dl,
    );
  }
  render();
  return {
    el: box,
    get: () => rows.filter((r) => r.on && r.k.trim()),
    all: () => rows,
    set(list: KvRow[]) {
      rows = list.map((r) => ({ ...r }));
      render();
    },
  };
}

export interface EditorState {
  method: string;
  url: string;
  params: KvRow[];
  headers: KvRow[];
  bodyKind: 'none' | 'json' | 'text' | 'form' | 'multipart';
  bodyText: string;
  form: KvRow[];
  multipart: KvRow[];
  authKind: 'none' | 'basic' | 'bearer';
  user: string;
  pass: string;
  token: string;
  follow: boolean;
  insecure: boolean;
  compressed: boolean;
  timeout: number;
}

export function defaultState(): EditorState {
  return {
    method: 'POST',
    url: 'https://api.example.com/v1/users?notify=true',
    params: [],
    headers: [
      { on: true, k: 'Accept', v: 'application/json' },
      { on: true, k: 'X-Request-ID', v: '42' },
    ],
    bodyKind: 'json',
    bodyText: '{\n  "name": "Jane Doe",\n  "email": "jane@example.com",\n  "admin": false\n}',
    form: [{ on: true, k: 'username', v: 'jane' }],
    multipart: [{ on: true, k: 'title', v: 'Holiday photo' }, { on: true, k: 'file', v: './photo.jpg', isFile: true }],
    authKind: 'bearer',
    user: '',
    pass: '',
    token: 'YOUR_TOKEN',
    follow: true,
    insecure: false,
    compressed: false,
    timeout: 0,
  };
}

/** Convert a Req (e.g. from a pasted curl command) into editor state. */
export function reqToState(r: Req): EditorState {
  const s = defaultState();
  s.method = r.method;
  s.url = r.url;
  const ct = (getHeader(r, 'content-type') ?? '').toLowerCase();
  let hs = r.headers;
  s.authKind = 'none';
  const authH = getHeader(r, 'authorization');
  if (authH && /^bearer /i.test(authH)) {
    s.authKind = 'bearer';
    s.token = authH.replace(/^bearer /i, '');
    hs = withoutHeader(hs, 'authorization');
  }
  if (r.auth) {
    s.authKind = 'basic';
    s.user = r.auth.user;
    s.pass = r.auth.pass;
  }
  if (r.multipart) {
    s.bodyKind = 'multipart';
    s.multipart = r.multipart.map((f) => ({ on: true, k: f.name, v: f.file ?? f.value, isFile: !!f.file }));
    hs = withoutHeader(hs, 'content-type');
  } else if (r.body !== null) {
    if (ct.includes('json')) {
      s.bodyKind = 'json';
      try {
        s.bodyText = JSON.stringify(JSON.parse(r.body), null, 2);
      } catch {
        s.bodyText = r.body;
      }
      hs = withoutHeader(hs, 'content-type');
    } else if (ct.includes('x-www-form-urlencoded') && parseFormBody(r)) {
      s.bodyKind = 'form';
      s.form = parseFormBody(r)!.map(([k, v]) => ({ on: true, k, v }));
      hs = withoutHeader(hs, 'content-type');
    } else {
      s.bodyKind = 'text';
      s.bodyText = r.body;
    }
  } else s.bodyKind = 'none';
  s.headers = hs.map(([k, v]) => ({ on: true, k, v }));
  s.follow = r.follow;
  s.insecure = r.insecure;
  s.compressed = r.compressed;
  s.timeout = r.timeout ?? 0;
  return s;
}

/** Build a Req from editor state (generators use file paths for multipart files). */
export function stateToReq(s: EditorState): Req {
  const r = emptyReq();
  r.method = s.method;
  r.url = s.url.trim();
  r.headers = s.headers.filter((x) => x.on && x.k.trim()).map((x) => [x.k.trim(), x.v]);
  if (s.authKind === 'bearer' && s.token) r.headers.push(['Authorization', `Bearer ${s.token}`]);
  if (s.authKind === 'basic') r.auth = { user: s.user, pass: s.pass };
  const hasCt = !!getHeader(r, 'content-type');
  if (!['GET', 'HEAD'].includes(s.method) || s.bodyKind !== 'none') {
    if (s.bodyKind === 'json') {
      try {
        r.body = JSON.stringify(JSON.parse(s.bodyText));
      } catch {
        r.body = s.bodyText;
      }
      if (!hasCt) r.headers.push(['Content-Type', 'application/json']);
    } else if (s.bodyKind === 'text') r.body = s.bodyText;
    else if (s.bodyKind === 'form') {
      r.body = new URLSearchParams(s.form.filter((x) => x.on && x.k).map((x) => [x.k, x.v])).toString();
      if (!hasCt) r.headers.push(['Content-Type', 'application/x-www-form-urlencoded']);
    } else if (s.bodyKind === 'multipart') r.multipart = s.multipart.filter((x) => x.on && x.k).map((x) => (x.isFile ? { name: x.k, value: '', file: x.v || 'file.bin' } : { name: x.k, value: x.v }));
  }
  r.follow = s.follow;
  r.insecure = s.insecure;
  r.compressed = s.compressed;
  if (r.compressed && !getHeader(r, 'accept-encoding')) r.headers.push(['Accept-Encoding', 'gzip, deflate, br']);
  r.timeout = s.timeout > 0 ? s.timeout : null;
  return r;
}

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

/** Full request editor: method + URL, then tabs for params, headers, body, auth and options. */
export function requestEditor(init: EditorState, onChange: (s: EditorState) => void, o: { files: 'path' | 'file'; showOptions?: boolean } = { files: 'path' }) {
  const s: EditorState = { ...init };
  const fire = () => {
    renderTabs();
    onChange(s);
  };
  const method = select(METHODS, { value: s.method, onChange: (v) => { s.method = v; fire(); } });
  method.style.maxWidth = '120px';
  method.style.fontWeight = '600';
  const url = input({ value: s.url, mono: true, placeholder: 'https://api.example.com/path', attrs: { 'aria-label': 'Request URL', spellcheck: false } });
  let syncing = false;
  const paramsFromUrl = (): KvRow[] => {
    try {
      const u = new URL(url.value);
      return [...u.searchParams.entries()].map(([k, v]) => ({ on: true, k, v }));
    } catch {
      const q = url.value.split('?')[1]?.split('#')[0];
      return q ? [...new URLSearchParams(q).entries()].map(([k, v]) => ({ on: true, k, v })) : [];
    }
  };
  const params = kvEditor({
    rows: paramsFromUrl(),
    keyPh: 'Parameter',
    onChange: () => {
      if (syncing) return;
      const base = url.value.split('#')[0].split('?')[0];
      const hash = url.value.includes('#') ? '#' + url.value.split('#').slice(1).join('#') : '';
      const qs = new URLSearchParams(params.get().map((r) => [r.k, r.v])).toString();
      url.value = base + (qs ? '?' + qs : '') + hash;
      s.url = url.value;
      fire();
    },
  });
  url.addEventListener('input', () => {
    s.url = url.value;
    syncing = true;
    params.set(paramsFromUrl());
    syncing = false;
    fire();
  });
  const headers = kvEditor({ rows: s.headers, keyPh: 'Header', datalist: COMMON_HEADERS, onChange: () => { s.headers = headers.all(); fire(); } });
  const bodyText = textarea({ rows: 8, mono: true, value: s.bodyText, placeholder: 'Request body' });
  bodyText.addEventListener('input', () => { s.bodyText = bodyText.value; fire(); });
  const formKv = kvEditor({ rows: s.form, keyPh: 'Field', onChange: () => { s.form = formKv.all(); fire(); } });
  const multiKv = kvEditor({ rows: s.multipart, keyPh: 'Field', files: o.files, onChange: () => { s.multipart = multiKv.all(); fire(); } });
  const bodyBox = h('div', { class: 'tk-col' });
  const bodyKind = segmented(
    [
      { value: 'none', label: 'None' },
      { value: 'json', label: 'JSON' },
      { value: 'text', label: 'Text' },
      { value: 'form', label: 'Form URL-encoded' },
      { value: 'multipart', label: 'Multipart' },
    ],
    { value: s.bodyKind, onChange: (v) => { s.bodyKind = v as EditorState['bodyKind']; syncBody(); fire(); } },
  );
  const prettyBtn = button('Format JSON', {
    size: 'sm',
    variant: 'ghost',
    onClick: () => {
      try {
        bodyText.value = JSON.stringify(JSON.parse(bodyText.value), null, 2);
        s.bodyText = bodyText.value;
        fire();
      } catch (e: any) {
        bodyHint.textContent = 'Invalid JSON: ' + e.message;
      }
    },
  });
  const bodyHint = h('div', { class: 'tk-hint' });
  function syncBody() {
    bodyHint.textContent = '';
    if (s.bodyKind === 'none') setChildren(bodyBox, h('div', { class: 'tk-hint' }, 'This request has no body.'));
    else if (s.bodyKind === 'json' || s.bodyKind === 'text') setChildren(bodyBox, bodyText, h('div', { class: 'dv-flex' }, s.bodyKind === 'json' ? prettyBtn : null, bodyHint));
    else if (s.bodyKind === 'form') setChildren(bodyBox, formKv.el);
    else setChildren(bodyBox, multiKv.el, h('div', { class: 'tk-hint' }, o.files === 'file' ? 'Choose "File" to attach a file from your device.' : 'Use "File" rows for file uploads (enter the file path used in the code).'));
  }
  syncBody();

  const authBox = h('div', { class: 'tk-col' });
  const user = input({ value: s.user, placeholder: 'Username', onInput: (v) => { s.user = v; fire(); } });
  const pass = input({ value: s.pass, placeholder: 'Password', type: 'password', onInput: (v) => { s.pass = v; fire(); } });
  const token = input({ value: s.token, placeholder: 'Token', mono: true, onInput: (v) => { s.token = v; fire(); } });
  const authKind = segmented(
    [
      { value: 'none', label: 'No auth' },
      { value: 'bearer', label: 'Bearer token' },
      { value: 'basic', label: 'Basic auth' },
    ],
    { value: s.authKind, onChange: (v) => { s.authKind = v as EditorState['authKind']; syncAuth(); fire(); } },
  );
  function syncAuth() {
    setChildren(
      authBox,
      authKind,
      s.authKind === 'basic' ? h('div', { class: 'tk-grid-2' }, user, pass) : s.authKind === 'bearer' ? token : null,
    );
  }
  syncAuth();

  const follow = checkbox('Follow redirects', { checked: s.follow, onChange: (v) => { s.follow = v; fire(); } });
  const insecure = checkbox('Skip TLS verification (-k)', { checked: s.insecure, onChange: (v) => { s.insecure = v; fire(); } });
  const compressed = checkbox('Request compression', { checked: s.compressed, onChange: (v) => { s.compressed = v; fire(); } });
  const timeout = numberInput({ value: s.timeout || '', min: 0, placeholder: 'No timeout', onInput: (v) => { s.timeout = Number(v) || 0; fire(); } });
  const optsBox = h('div', { class: 'tk-col' }, h('div', { class: 'dv-flex', style: 'gap:18px' }, follow, ...(o.showOptions === false ? [] : [insecure, compressed])), h('label', { class: 'tk-field', style: 'max-width:220px' }, h('span', { class: 'tk-label' }, 'Timeout (seconds)'), timeout));

  const views: Record<string, HTMLElement> = { params: params.el, headers: h('div', null, headers.el), body: h('div', { class: 'tk-col' }, bodyKind, bodyBox), auth: authBox, options: optsBox };
  const viewBox = h('div', { style: 'margin-top:12px' });
  const tabItems = [
    { id: 'params', label: 'Params' },
    { id: 'headers', label: 'Headers' },
    { id: 'body', label: 'Body' },
    { id: 'auth', label: 'Auth' },
    { id: 'options', label: 'Options' },
  ];
  const tabBar = h('div');
  let current = s.bodyKind !== 'none' ? 'body' : 'headers';
  function renderTabs() {
    setChildren(
      tabBar,
      h('div', { class: 'tk-tabs', role: 'tablist' }, tabItems.map((t) => {
        const count = t.id === 'params' ? params.get().length : t.id === 'headers' ? headers.get().length : 0;
        return h('button', { type: 'button', role: 'tab', 'aria-selected': String(t.id === current), onClick: () => { current = t.id; renderTabs(); setChildren(viewBox, views[t.id]); } }, t.label, count ? h('span', { class: 'dv-count', style: 'margin-left:5px;color:var(--text-3);font-size:12.5px' }, String(count)) : null);
      })),
    );
  }
  renderTabs();
  setChildren(viewBox, views[current]);
  const el = h('div', { class: 'tk-col' }, h('div', { class: 'dv-flex', style: 'flex-wrap:nowrap' }, method, h('div', { class: 'dv-grow', style: 'flex:1' }, url)), tabBar, viewBox);
  return {
    el,
    state: s,
    method,
    url,
    refreshCounts: renderTabs,
  };
}

export { shq };
