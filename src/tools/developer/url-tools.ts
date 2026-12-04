// URL tools: parser, cleaner, UTM cleaner, query string builder/parser, UTM builder.
import { textTool, tools, type OptionValues } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, stack, panel, input, textarea, select, checkbox, button, notice, setChildren, table, copyButton, debounce, field, badge, segmented } from '../../lib/ui';
import { ensureStyles, copyRows } from './_dev';
import { kvEditor, type KvRow } from './_http';

// ---------------------------------------------------------------------------
// Punycode (RFC 3492) decoding for internationalised domain names
// ---------------------------------------------------------------------------
function adapt(delta: number, numPoints: number, first: boolean) {
  delta = first ? Math.floor(delta / 700) : delta >> 1;
  delta += Math.floor(delta / numPoints);
  let k = 0;
  while (delta > 455) {
    delta = Math.floor(delta / 35);
    k += 36;
  }
  return k + Math.floor((36 * delta) / (delta + 38));
}
export function punyDecode(input: string): string {
  const out: number[] = [];
  let i = 0;
  let n = 128;
  let bias = 72;
  const basic = Math.max(0, input.lastIndexOf('-'));
  for (let j = 0; j < basic; j++) out.push(input.charCodeAt(j));
  for (let idx = basic > 0 ? basic + 1 : 0; idx < input.length; ) {
    const oldi = i;
    let w = 1;
    for (let k = 36; ; k += 36) {
      if (idx >= input.length) throw new Error('bad punycode');
      const c = input.charCodeAt(idx++);
      const digit = c - 48 < 10 ? c - 22 : c - 65 < 26 ? c - 65 : c - 97 < 26 ? c - 97 : 36;
      if (digit >= 36) throw new Error('bad punycode');
      i += digit * w;
      const t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
      if (digit < t) break;
      w *= 36 - t;
    }
    const len = out.length + 1;
    bias = adapt(i - oldi, len, oldi === 0);
    n += Math.floor(i / len);
    i %= len;
    out.splice(i++, 0, n);
  }
  return String.fromCodePoint(...out);
}
export function hostToUnicode(host: string) {
  return host
    .split('.')
    .map((l) => {
      if (!/^xn--/i.test(l)) return l;
      try {
        return punyDecode(l.slice(4).toLowerCase());
      } catch {
        return l;
      }
    })
    .join('.');
}

const MULTI_SUFFIX = new Set(['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'me.uk', 'ltd.uk', 'co.in', 'net.in', 'org.in', 'gov.in', 'ac.in', 'edu.in', 'firm.in', 'gen.in', 'ind.in', 'co.jp', 'ne.jp', 'or.jp', 'com.au', 'net.au', 'org.au', 'edu.au', 'gov.au', 'com.br', 'co.nz', 'co.za', 'com.cn', 'com.sg', 'com.mx', 'com.tr', 'co.kr', 'com.ar', 'com.hk', 'com.tw', 'co.id', 'com.my', 'com.ph', 'com.pk', 'com.ng', 'github.io', 'vercel.app', 'netlify.app', 'pages.dev', 'herokuapp.com', 'blogspot.com', 'appspot.com', 'web.app', 'firebaseapp.com', 'azurewebsites.net', 'cloudfront.net']);
function splitDomain(host: string) {
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith('[') || !host.includes('.')) return null;
  const parts = host.split('.');
  const last2 = parts.slice(-2).join('.');
  const n = MULTI_SUFFIX.has(last2) ? 2 : 1;
  const tld = parts.slice(-n).join('.');
  const domain = parts.slice(-(n + 1)).join('.');
  const sub = parts.slice(0, -(n + 1)).join('.');
  return { tld, domain, sub };
}

const DEFAULT_PORTS: Record<string, string> = { 'http:': '80', 'https:': '443', 'ftp:': '21', 'ws:': '80', 'wss:': '443' };

const urlParser: ToolMount = (root) => {
  ensureStyles();
  const inp = input({ mono: true, value: 'https://user:pa55@www.example.co.uk:8443/docs/guide/intro.html?lang=en&tags=a&tags=b&q=caf%C3%A9+cr%C3%A8me#section-2', attrs: { 'aria-label': 'URL', spellcheck: false } });
  const base = input({ mono: true, placeholder: 'Optional base URL for relative links, e.g. https://example.com/a/' });
  const out = h('div', { class: 'tk-col' });
  function run() {
    const raw = inp.value.trim();
    if (!raw) return setChildren(out, h('div', { class: 'tk-hint' }, 'Paste a URL to break it into parts.'));
    let u: URL;
    try {
      u = base.value.trim() ? new URL(raw, base.value.trim()) : new URL(raw);
    } catch {
      try {
        u = new URL('https://' + raw);
        if (!u.hostname.includes('.')) throw new Error();
      } catch {
        return setChildren(out, notice('This is not a valid absolute URL. Include the scheme (https://) or enter a base URL for relative links.', 'error'));
      }
    }
    const dom = splitDomain(u.hostname);
    const uni = hostToUnicode(u.hostname);
    const segs = u.pathname.split('/').filter(Boolean).map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });
    const params = [...u.searchParams.entries()];
    const rows: [string, string, string?][] = [
      ['Full URL (normalised)', u.href],
      ['Protocol / scheme', u.protocol.replace(/:$/, '')],
      ['Username', decodeURIComponent(u.username)],
      ['Password', u.password ? decodeURIComponent(u.password) : ''],
      ['Hostname', u.hostname],
      ...(uni !== u.hostname ? [['Hostname (Unicode)', uni] as [string, string]] : []),
      ['Port', u.port || (DEFAULT_PORTS[u.protocol] ? `${DEFAULT_PORTS[u.protocol]} (default)` : '')],
      ['Host', u.host],
      ['Origin', u.origin],
      ...(dom ? [['Subdomain', dom.sub] as [string, string], ['Registered domain', dom.domain, 'Best guess using common public suffixes'] as [string, string, string], ['Top-level domain', dom.tld] as [string, string]] : []),
      ['Path', u.pathname],
      ['Path (decoded)', (() => { try { return decodeURIComponent(u.pathname); } catch { return u.pathname; } })()],
      ['File name', /\.[a-z0-9]+$/i.test(segs[segs.length - 1] ?? '') ? segs[segs.length - 1] : ''],
      ['Query string', u.search],
      ['Fragment / hash', u.hash],
    ];
    setChildren(
      out,
      panel('Components', copyRows(rows)),
      segs.length ? panel(`Path segments (${segs.length})`, table(['#', 'Segment'], segs.map((s, i) => [String(i + 1), h('code', null, s)]))) : null,
      params.length ? panel(`Query parameters (${params.length})`, table(['Name', 'Value (decoded)'], params.map(([k, v]) => [h('code', null, k), h('code', { style: 'word-break:break-all' }, v)]))) : null,
    );
  }
  inp.addEventListener('input', debounce(run, 100));
  base.addEventListener('input', debounce(run, 100));
  root.append(stack(panel('URL', field('URL to parse', inp), h('div', { style: 'margin-top:10px' }, field('Base URL (optional)', base))), out));
  run();
};

// ---------------------------------------------------------------------------
// Cleaning
// ---------------------------------------------------------------------------
const TRACKING_EXACT = new Set([
  'fbclid', 'gclid', 'gclsrc', 'dclid', 'gbraid', 'wbraid', 'msclkid', 'yclid', 'twclid', 'ttclid', 'li_fat_id', 'igshid', 'igsh', 'mc_cid', 'mc_eid',
  '_hsenc', '_hsmi', '__hstc', '__hssc', '__hsfp', 'hsctatracking', 'mkt_tok', 'oly_anon_id', 'oly_enc_id', 'vero_id', 'vero_conv', 'rb_clickid', 's_cid',
  'srsltid', '_ga', '_gl', 'gad_source', 'ref_src', 'ref_url', 'spm', 'scm', 'si', 'trk', 'trkcampaign', 'sc_campaign', 'sc_channel', 'sc_content',
  'sc_medium', 'sc_outcome', 'sc_geo', 'sc_country', 'cmpid', 'icid', 'ncid', 'ocid', 'epik', 'irclickid', 'irgwc', 'wickedid', 'yclid', 'zanpid',
  'pd_rd_r', 'pd_rd_w', 'pd_rd_wg', 'pd_rd_i', 'pf_rd_p', 'pf_rd_r', 'pf_rd_s', 'pf_rd_t', 'pf_rd_i', 'pf_rd_m', 'content-id', 'ved', 'ei', 'sxsrf', 'uact',
  'oq', 'gs_lcp', 'sclient', 'feature', 'pp', 'cvid', 'form', 'sk', 'sp', 'ref', 'ref_', 'tag', 'linkcode', 'campaign', 'creative', 'creativeasin',
]);
const TRACKING_PREFIX = ['utm_', 'mtm_', 'pk_', 'piwik_', 'matomo_', 'hsa_', 'vgo_', 'ga_', 'stm_', 'nr_email_referer'];
const CLICK_IDS = new Set(['fbclid', 'gclid', 'gclsrc', 'dclid', 'gbraid', 'wbraid', 'msclkid', 'yclid', 'twclid', 'ttclid', 'li_fat_id', 'igshid', 'igsh', 'mc_cid', 'mc_eid', 'srsltid', '_ga', '_gl']);
// Parameters that are tracking on some sites but meaningful on others; only removed on known hosts.
const AMBIGUOUS = new Set(['ref', 'ref_', 'tag', 'linkcode', 'campaign', 'creative', 'creativeasin', 'feature', 'pp', 'form', 'sk', 'sp', 'si', 'ved', 'ei', 'oq', 'sclient', 'cvid', 'uact', 'gs_lcp', 'sxsrf', 'spm', 'scm', 'content-id']);
const AMBIGUOUS_HOSTS = /(^|\.)(amazon\.[a-z.]+|amzn\.[a-z]+|youtube\.com|youtu\.be|google\.[a-z.]+|bing\.com|aliexpress\.[a-z]+|alibaba\.com|taobao\.com|spotify\.com|instagram\.com|twitter\.com|x\.com|linkedin\.com|flipkart\.com|myntra\.com)$/i;

const REDIRECTORS: [RegExp, string][] = [
  [/^(www\.)?google\.[a-z.]+$/i, 'q'],
  [/^(www\.)?google\.[a-z.]+$/i, 'url'],
  [/^l\.facebook\.com$|^lm\.facebook\.com$|^l\.messenger\.com$/i, 'u'],
  [/^l\.instagram\.com$/i, 'u'],
  [/^(www\.)?youtube\.com$/i, 'q'],
  [/^(www\.)?linkedin\.com$/i, 'url'],
  [/safelinks\.protection\.outlook\.com$/i, 'url'],
  [/^out\.reddit\.com$/i, 'url'],
  [/^(www\.)?t\.umblr\.com$/i, 'z'],
  [/^href\.li$/i, ''],
];

export interface CleanOpts {
  mode: 'tracking' | 'utm' | 'utm+click' | 'all';
  removeHash?: boolean;
  unwrap?: boolean;
  amazon?: boolean;
  extra?: string[];
  keep?: string[];
}
export function cleanUrl(raw: string, o: CleanOpts): { url: string; removed: [string, string][]; unwrapped: boolean } {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return { url: raw, removed: [], unwrapped: false };
  }
  let unwrapped = false;
  if (o.unwrap) {
    for (let depth = 0; depth < 3; depth++) {
      let next: string | null = null;
      for (const [hostRe, param] of REDIRECTORS) {
        if (!hostRe.test(u.hostname)) continue;
        if (!param) {
          next = u.search.slice(1) || null;
          break;
        }
        if (/\/(url|l\.php|redir|redirect|attribution_link)/.test(u.pathname) || u.hostname.includes('safelinks') || u.hostname.startsWith('l.') || u.hostname.startsWith('lm.') || u.hostname === 'out.reddit.com') {
          const v = u.searchParams.get(param);
          if (v && /^https?:\/\//i.test(v)) {
            next = v;
            break;
          }
        }
      }
      if (!next) break;
      try {
        u = new URL(next);
        unwrapped = true;
      } catch {
        break;
      }
    }
  }
  const removed: [string, string][] = [];
  const keep = new Set((o.keep ?? []).map((x) => x.toLowerCase()));
  const extra = new Set((o.extra ?? []).map((x) => x.toLowerCase()));
  const hostAmbiguousOk = AMBIGUOUS_HOSTS.test(u.hostname);
  for (const [k, v] of [...u.searchParams.entries()]) {
    const lk = k.toLowerCase();
    if (keep.has(lk)) continue;
    let drop = extra.has(lk);
    if (!drop) {
      if (o.mode === 'all') drop = true;
      else if (o.mode === 'utm') drop = lk.startsWith('utm_');
      else if (o.mode === 'utm+click') drop = lk.startsWith('utm_') || CLICK_IDS.has(lk);
      else {
        drop = TRACKING_PREFIX.some((p) => lk.startsWith(p)) || (TRACKING_EXACT.has(lk) && (!AMBIGUOUS.has(lk) || hostAmbiguousOk));
      }
    }
    if (drop) removed.push([k, v]);
  }
  for (const [k] of removed) u.searchParams.delete(k);
  if (o.amazon && /(^|\.)amazon\.[a-z.]+$/i.test(u.hostname)) {
    const dp = /\/(?:dp|gp\/product)\/([A-Z0-9]{10})/.exec(u.pathname);
    if (dp) {
      if (u.pathname !== `/dp/${dp[1]}`) removed.push(['(path)', u.pathname]);
      u.pathname = `/dp/${dp[1]}`;
      for (const [k, v] of [...u.searchParams.entries()]) if (!keep.has(k.toLowerCase())) {
        removed.push([k, v]);
        u.searchParams.delete(k);
      }
    } else u.pathname = u.pathname.replace(/\/ref=[^/]*$/, '');
  }
  if (o.removeHash && u.hash) {
    removed.push(['#', u.hash.slice(1)]);
    u.hash = '';
  }
  let out = u.href;
  if (!u.search && out.includes('?')) out = out.replace('?', '');
  return { url: out, removed, unwrapped };
}

const URL_RE = /\bhttps?:\/\/[^\s<>"'`]+[^\s<>"'`.,;:!?)\]}]/gi;

function cleanerTool(utmOnly: boolean) {
  let last: { url: string; removed: [string, string][]; unwrapped: boolean; original: string }[] = [];
  return textTool({
    options: utmOnly
      ? [
          { key: 'mode', label: 'Remove', type: 'select', options: [{ value: 'utm', label: 'UTM parameters only (utm_*)' }, { value: 'utm+click', label: 'UTM + ad click IDs (gclid, fbclid…)' }], default: 'utm', width: 'lg' },
        ]
      : [
          { key: 'mode', label: 'Remove', type: 'select', options: [{ value: 'tracking', label: 'Known tracking parameters' }, { value: 'all', label: 'All query parameters' }], default: 'tracking', width: 'lg' },
          { key: 'unwrap', label: 'Unwrap redirect links (Google, Facebook, Outlook…)', type: 'checkbox', default: true },
          { key: 'amazon', label: 'Shorten Amazon product links', type: 'checkbox', default: true },
          { key: 'removeHash', label: 'Remove #fragment', type: 'checkbox' },
          { key: 'extra', label: 'Also remove (comma separated)', type: 'text', placeholder: 'e.g. source, ref_id', width: 'md' },
          { key: 'keep', label: 'Never remove', type: 'text', placeholder: 'e.g. v, id', width: 'md' },
        ],
    transform: (s, o: OptionValues) => {
      last = [];
      const opts: CleanOpts = {
        mode: o.mode,
        unwrap: o.unwrap,
        amazon: o.amazon,
        removeHash: o.removeHash,
        extra: String(o.extra ?? '').split(',').map((x) => x.trim()).filter(Boolean),
        keep: String(o.keep ?? '').split(',').map((x) => x.trim()).filter(Boolean),
      };
      return s.replace(URL_RE, (m) => {
        const r = cleanUrl(m, opts);
        last.push({ ...r, original: m });
        return r.url;
      });
    },
    initial: utmOnly
      ? 'https://shop.example.com/sale?utm_source=newsletter&utm_medium=email&utm_campaign=diwali_2026&utm_content=hero_banner&color=blue&gclid=Cj0KCQ'
      : 'Check this out: https://www.example.com/article?id=42&utm_source=twitter&utm_medium=social&fbclid=IwAR2xyz&ref_src=twsrc\nhttps://www.google.com/url?q=https://docs.example.org/page?utm_campaign=x%26lang=en&sa=D\nhttps://www.amazon.in/Some-Product-Name/dp/B0ABCDEF12/ref=sr_1_3?keywords=pen&qid=1700000000&sr=8-3&tag=affiliate-21',
    sample: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&feature=share&si=AbCdEf12345&pp=ygUE\nhttps://news.example.com/story?utm_source=fb&utm_medium=paid&mc_cid=123&mc_eid=456&page=2',
    mono: true,
    swap: true,
    stats: (_i, _o) => [
      { label: 'Links found', value: last.length },
      { label: 'Parameters removed', value: last.reduce((n, r) => n + r.removed.length, 0) },
      { label: 'Redirects unwrapped', value: last.filter((r) => r.unwrapped).length },
    ],
    extra: () => {
      const rows = last.flatMap((r, i) => r.removed.map(([k, v]) => [String(i + 1), h('code', null, k), h('code', { style: 'word-break:break-all' }, v)]));
      if (!rows.length) return last.length ? h('div', { class: 'tk-hint', style: 'margin-top:10px' }, 'Nothing to remove: these links are already clean.') : null;
      if (utmOnly) {
        const utmRows = last.map((r, i) => {
          const get = (k: string) => r.removed.find(([x]) => x.toLowerCase() === k)?.[1] ?? '—';
          return [String(i + 1), get('utm_source'), get('utm_medium'), get('utm_campaign'), get('utm_term'), get('utm_content')];
        });
        const el = panel('UTM values found', table(['Link', 'Source', 'Medium', 'Campaign', 'Term', 'Content'], utmRows));
        el.style.marginTop = '12px';
        return el;
      }
      const el = panel('Removed', table(['Link', 'Parameter', 'Value'], rows));
      el.style.marginTop = '12px';
      return el;
    },
  });
}

// ---------------------------------------------------------------------------
// Query string builder / parser
// ---------------------------------------------------------------------------
const qsBuilder: ToolMount = (root) => {
  ensureStyles();
  const base = input({ mono: true, value: 'https://api.example.com/search', placeholder: 'Base URL (optional)' });
  const enc = segmented([{ value: 'pct', label: 'Spaces as %20' }, { value: 'plus', label: 'Spaces as +' }], { value: 'pct', onChange: () => build() });
  const skipEmpty = checkbox('Skip empty values', { checked: true, onChange: () => build() });
  const sortKeys = checkbox('Sort keys A→Z', { onChange: () => build() });
  const params = kvEditor({
    rows: [
      { on: true, k: 'q', v: 'café crème' },
      { on: true, k: 'page', v: '2' },
      { on: true, k: 'tags', v: 'a&b' },
      { on: true, k: 'tags', v: 'c' },
      { on: false, k: 'debug', v: 'true' },
    ],
    keyPh: 'Key',
    onChange: () => build(),
  });
  const outUrl = textarea({ rows: 3, mono: true, readonly: true });
  const outQs = input({ mono: true, readonly: true });
  const importIn = input({ mono: true, placeholder: 'Paste a URL or query string to import its parameters' });
  function build() {
    let list = params.get().filter((r) => !(skipEmpty.input.checked && r.v === ''));
    if (sortKeys.input.checked) list = [...list].sort((a, b) => a.k.localeCompare(b.k));
    const e = (s: string) => (enc.value === 'plus' ? encodeURIComponent(s).replace(/%20/g, '+') : encodeURIComponent(s));
    const qs = list.map((r) => `${e(r.k)}=${e(r.v)}`).join('&');
    outQs.value = qs ? '?' + qs : '';
    const b = base.value.trim();
    let url = b;
    if (b) {
      const [noHash, hash] = b.split('#');
      url = noHash + (qs ? (noHash.includes('?') ? (noHash.endsWith('?') || noHash.endsWith('&') ? '' : '&') : '?') + qs : '') + (hash !== undefined ? '#' + hash : '');
    } else url = outQs.value;
    outUrl.value = url;
  }
  base.addEventListener('input', debounce(build, 80));
  root.append(
    stack(
      panel('Base URL', base),
      panel(
        'Parameters',
        params.el,
        h('div', { class: 'dv-flex', style: 'margin-top:12px;gap:16px' }, enc, skipEmpty, sortKeys),
        h(
          'div',
          { class: 'dv-flex', style: 'margin-top:12px' },
          h('div', { class: 'dv-grow', style: 'flex:1' }, importIn),
          button('Import', {
            size: 'sm',
            icon: 'arrow-down',
            onClick: () => {
              const v = importIn.value.trim();
              const qs = v.includes('?') ? v.slice(v.indexOf('?') + 1).split('#')[0] : v;
              if (v.includes('?')) base.value = v.slice(0, v.indexOf('?'));
              params.set([...new URLSearchParams(qs).entries()].map(([k, val]): KvRow => ({ on: true, k, v: val })));
              build();
            },
          }),
        ),
      ),
      panel({ title: 'Result', actions: [copyButton(() => outUrl.value, 'Copy URL')] }, outUrl, h('div', { style: 'margin-top:10px' }, field('Query string only', outQs))),
    ),
  );
  build();
};

function setDeep(obj: any, path: string[], value: any) {
  let cur = obj;
  for (let i = 0; i < path.length; i++) {
    const key = path[i];
    const last = i === path.length - 1;
    if (last) {
      if (key === '') {
        if (!Array.isArray(cur)) return;
        cur.push(value);
      } else if (cur[key] !== undefined) cur[key] = Array.isArray(cur[key]) ? [...cur[key], value] : [cur[key], value];
      else cur[key] = value;
    } else {
      const nextIsArr = path[i + 1] === '' || /^\d+$/.test(path[i + 1]);
      if (key === '') {
        const o = nextIsArr ? [] : {};
        cur.push(o);
        cur = o;
      } else {
        if (cur[key] === undefined || typeof cur[key] !== 'object') cur[key] = nextIsArr ? [] : {};
        cur = cur[key];
      }
    }
  }
}
function coerce(v: string) {
  if (/^-?\d+(\.\d+)?$/.test(v) && !/^-?0\d/.test(v)) return Number(v);
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null') return null;
  return v;
}

export function parseQuery(s: string, o: { nested: boolean; types: boolean; arrays: boolean }) {
  let qs = s.trim();
  if (qs.includes('?')) qs = qs.slice(qs.indexOf('?') + 1);
  qs = qs.split('#')[0];
  const entries = [...new URLSearchParams(qs).entries()];
  const obj: any = {};
  for (const [k, raw] of entries) {
    const v = o.types ? coerce(raw) : raw;
    if (o.nested && /\[.*\]$/.test(k)) {
      const m = /^([^[]+)((?:\[[^\]]*\])+)$/.exec(k);
      if (m) {
        const path = [m[1], ...[...m[2].matchAll(/\[([^\]]*)\]/g)].map((x) => x[1])];
        setDeep(obj, path, v);
        continue;
      }
    }
    if (obj[k] !== undefined && o.arrays) obj[k] = Array.isArray(obj[k]) ? [...obj[k], v] : [obj[k], v];
    else obj[k] = v;
  }
  return { obj, entries };
}

let lastEntries: [string, string][] = [];
const qsParser = textTool({
  options: [
    { key: 'nested', label: 'Nested keys (a[b]=1, list[]=x)', type: 'checkbox', default: true },
    { key: 'arrays', label: 'Repeated keys become arrays', type: 'checkbox', default: true },
    { key: 'types', label: 'Convert numbers and booleans', type: 'checkbox' },
  ],
  transform: (s, o) => {
    if (!s.trim()) {
      lastEntries = [];
      return '';
    }
    const r = parseQuery(s, { nested: o.nested, types: o.types, arrays: o.arrays });
    lastEntries = r.entries;
    return JSON.stringify(r.obj, null, 2);
  },
  initial: 'https://shop.example.com/search?q=running+shoes&size=10&colors[]=red&colors[]=blue&filter[brand]=acme&filter[price][max]=120&page=2&inStock=true',
  sample: '?user[name]=Jane%20Doe&user[email]=jane%40example.com&ids=1&ids=2&ids=3',
  mono: true,
  outputLabel: 'JSON',
  downloadName: 'query.json',
  extra: () => {
    if (!lastEntries.length) return null;
    const el = panel(`Parameters (${lastEntries.length})`, table(['Key', 'Value (decoded)'], lastEntries.map(([k, v]) => [h('code', null, k), h('code', { style: 'word-break:break-all' }, v)])));
    el.style.marginTop = '12px';
    return el;
  },
});

// ---------------------------------------------------------------------------
// UTM builder
// ---------------------------------------------------------------------------
const PRESETS: [string, string, string][] = [
  ['', '', 'Choose a preset…'],
  ['google', 'cpc', 'Google Ads (google / cpc)'],
  ['facebook', 'paid_social', 'Facebook ads (facebook / paid_social)'],
  ['instagram', 'social', 'Instagram post (instagram / social)'],
  ['linkedin', 'social', 'LinkedIn post (linkedin / social)'],
  ['twitter', 'social', 'X / Twitter post (twitter / social)'],
  ['youtube', 'video', 'YouTube description (youtube / video)'],
  ['newsletter', 'email', 'Email newsletter (newsletter / email)'],
  ['whatsapp', 'messaging', 'WhatsApp share (whatsapp / messaging)'],
  ['qr', 'offline', 'QR code / print (qr / offline)'],
  ['partner', 'referral', 'Partner site (partner / referral)'],
];

const utmBuilder: ToolMount = (root) => {
  ensureStyles();
  const url = input({ mono: true, value: 'https://www.example.com/landing-page', placeholder: 'https://www.example.com/page' });
  const fields: Record<string, HTMLInputElement> = {};
  const def: Record<string, string> = { source: 'newsletter', medium: 'email', campaign: 'Diwali Sale 2026', term: '', content: 'hero-button', id: '' };
  for (const k of ['source', 'medium', 'campaign', 'term', 'content', 'id']) fields[k] = input({ value: def[k], placeholder: k === 'term' ? 'Paid keywords (optional)' : k === 'content' ? 'To tell links apart, e.g. banner (optional)' : k === 'id' ? 'Campaign ID (optional)' : '' });
  const preset = select(PRESETS.map(([s, m, l]) => ({ value: s ? `${s}|${m}` : '', label: l })), {
    value: '',
    onChange: (v) => {
      if (!v) return;
      const [s, m] = v.split('|');
      fields.source.value = s;
      fields.medium.value = m;
      preset.value = '';
      build();
    },
  });
  const lower = checkbox('Lowercase values', { checked: true, onChange: () => build() });
  const spaces = select([{ value: '_', label: 'Replace spaces with _' }, { value: '-', label: 'Replace spaces with -' }, { value: '%20', label: 'Keep spaces (encoded)' }], { value: '_', onChange: () => build() });
  const out = textarea({ rows: 3, mono: true, readonly: true });
  const warn = h('div', { class: 'tk-col', style: 'gap:6px' });
  function norm(v: string) {
    let s = v.trim();
    if (lower.input.checked) s = s.toLowerCase();
    if (spaces.value !== '%20') s = s.replace(/\s+/g, spaces.value);
    return s;
  }
  function build() {
    const msgs: HTMLElement[] = [];
    let u: URL;
    try {
      u = new URL(url.value.trim());
    } catch {
      out.value = '';
      setChildren(warn, notice('Enter the full website URL, starting with https://', 'warn'));
      return;
    }
    for (const k of Object.keys(fields)) u.searchParams.delete(`utm_${k}`);
    for (const k of ['source', 'medium', 'campaign', 'term', 'content', 'id']) {
      const v = norm(fields[k].value);
      if (v) u.searchParams.set(`utm_${k}`, v);
    }
    for (const req of ['source', 'medium', 'campaign']) if (!fields[req].value.trim()) msgs.push(notice(`utm_${req} is required by Google Analytics.`, 'warn'));
    if (!lower.input.checked && Object.values(fields).some((f) => /[A-Z]/.test(f.value))) msgs.push(notice('UTM values are case-sensitive in analytics: "Email" and "email" are reported separately.', 'info'));
    out.value = u.href.replace(/%20/g, '%20');
    setChildren(warn, msgs.length ? msgs : [badge('Ready to share', 'ok')]);
  }
  url.addEventListener('input', debounce(build, 80));
  for (const f of Object.values(fields)) f.addEventListener('input', debounce(build, 80));
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side' },
        panel(
          'Campaign details',
          h(
            'div',
            { class: 'tk-col' },
            field('Website URL *', url),
            field('Preset', preset),
            field('Campaign source (utm_source) *', fields.source, 'Where the traffic comes from: google, newsletter, facebook'),
            field('Campaign medium (utm_medium) *', fields.medium, 'Marketing channel: cpc, email, social, referral'),
            field('Campaign name (utm_campaign) *', fields.campaign, 'Product, promo code or slogan'),
            field('Campaign term (utm_term)', fields.term),
            field('Campaign content (utm_content)', fields.content),
            field('Campaign ID (utm_id)', fields.id),
            h('div', { class: 'dv-flex', style: 'gap:14px' }, lower, spaces),
          ),
        ),
        h('div', { class: 'tk-col' }, panel({ title: 'Campaign URL', actions: [copyButton(() => out.value, 'Copy URL')] }, out, h('div', { style: 'margin-top:10px' }, warn)), notice('Tip: keep naming consistent (always lowercase, same separators) so reports group correctly.', 'info')),
      ),
    ),
  );
  build();
};

export default tools({
  'url-parser': urlParser,
  'url-cleaner': cleanerTool(false),
  'utm-cleaner': cleanerTool(true),
  'query-string-builder': qsBuilder,
  'query-string-parser': qsParser,
  'utm-builder': utmBuilder,
});
