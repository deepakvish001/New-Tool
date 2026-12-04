import { textTool } from '../../lib/factories';
import { luhnValid } from './_cards';
import { verhoeffValid } from '../india/_validators';

interface Hit {
  start: number;
  end: number;
  type: string;
}

const PATTERNS: { key: string; type: string; re: RegExp; check?: (m: string) => boolean }[] = [
  { key: 'urls', type: 'URL', re: /\bhttps?:\/\/[^\s<>"')]+/gi },
  { key: 'emails', type: 'EMAIL', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { key: 'cards', type: 'CARD', re: /\b\d(?:[ -]?\d){12,18}\b/g, check: (m) => luhnValid(m.replace(/\D/g, '')) },
  { key: 'aadhaar', type: 'AADHAAR', re: /\b[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}\b/g, check: (m) => verhoeffValid(m.replace(/\D/g, '')) },
  { key: 'pan', type: 'PAN', re: /\b[A-Z]{5}\d{4}[A-Z]\b/g },
  { key: 'ips', type: 'IP', re: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g },
  { key: 'ips', type: 'IP', re: /\b(?:[A-Fa-f0-9]{1,4}:){7}[A-Fa-f0-9]{1,4}\b|\b(?:[A-Fa-f0-9]{1,4}:){1,7}:(?:[A-Fa-f0-9]{1,4}(?::[A-Fa-f0-9]{1,4}){0,6})?\b/g, check: (m) => m.includes(':') && /[a-f0-9]/i.test(m) && m.length >= 6 },
  { key: 'phones', type: 'PHONE', re: /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,5}\)[\s.-]?)?\b\d{2,5}[\s.-]?\d{3,4}[\s.-]?\d{3,5}\b/g, check: (m) => { const d = m.replace(/\D/g, ''); return d.length >= 8 && d.length <= 15; } },
];

function findHits(text: string, o: Record<string, any>): Hit[] {
  const hits: Hit[] = [];
  const taken = (s: number, e: number) => hits.some((x) => s < x.end && e > x.start);
  for (const p of PATTERNS) {
    if (!o[p.key]) continue;
    p.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = p.re.exec(text))) {
      const s = m.index;
      const e = s + m[0].length;
      if ((!p.check || p.check(m[0])) && !taken(s, e)) hits.push({ start: s, end: e, type: p.type });
    }
  }
  const words = String(o.custom || '')
    .split(/[\n,]/)
    .map((w) => w.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  for (const w of words) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'giu');
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) if (!taken(m.index, m.index + m[0].length)) hits.push({ start: m.index, end: m.index + m[0].length, type: 'REDACTED' });
  }
  return hits.sort((a, b) => a.start - b.start);
}

let lastCounts: Record<string, number> = {};

function replacement(s: string, type: string, style: string): string {
  if (style === 'label') return `[${type}]`;
  if (style === 'redacted') return '[REDACTED]';
  if (style === 'partial') {
    const keep = type === 'EMAIL' ? s.replace(/^(.).*?(@.*)$/, (_, a, b) => a + '•••' + b) : null;
    if (keep) return keep;
    let seen = 0;
    const total = s.replace(/[^A-Za-z0-9]/g, '').length;
    return s.replace(/[A-Za-z0-9]/g, (c) => (++seen > total - 4 ? c : '•'));
  }
  return s.replace(/[^\s]/g, '█');
}

export default textTool({
  options: [
    { key: 'emails', label: 'Email addresses', type: 'checkbox', default: true },
    { key: 'phones', label: 'Phone numbers', type: 'checkbox', default: true },
    { key: 'cards', label: 'Card numbers (Luhn-checked)', type: 'checkbox', default: true },
    { key: 'aadhaar', label: 'Aadhaar numbers', type: 'checkbox', default: true },
    { key: 'pan', label: 'PAN numbers', type: 'checkbox', default: true },
    { key: 'ips', label: 'IP addresses', type: 'checkbox', default: true },
    { key: 'urls', label: 'Web links', type: 'checkbox', default: false },
    {
      key: 'style',
      label: 'Replace with',
      type: 'select',
      options: [
        { value: 'block', label: '█████ (black bars)' },
        { value: 'label', label: '[EMAIL], [PHONE]… (type labels)' },
        { value: 'redacted', label: '[REDACTED]' },
        { value: 'partial', label: 'Mask, keep last 4 (••••1234)' },
      ],
      default: 'block',
    },
    { key: 'custom', label: 'Also redact these words or names (comma or one per line)', type: 'textarea', rows: 2, default: 'Priya Sharma', width: 'full' },
  ],
  sample:
    'Hi team, please contact Priya Sharma at priya.sharma@example.com or +91 98765 43210.\nCard on file: 4111 1111 1111 1111, PAN ABCPE1234F, Aadhaar 2341 2341 2346.\nServer 192.168.1.20 logged the request from 2001:db8::8a2e:370:7334. Details: https://intranet.example.com/ticket/42',
  initial:
    'Hi team, please contact Priya Sharma at priya.sharma@example.com or +91 98765 43210.\nCard on file: 4111 1111 1111 1111, PAN ABCPE1234F, Aadhaar 2341 2341 2346.\nServer 192.168.1.20 logged the request from 2001:db8::8a2e:370:7334. Details: https://intranet.example.com/ticket/42',
  downloadName: 'redacted.txt',
  transform: (input, o) => {
    const hits = findHits(input, o);
    lastCounts = {};
    let out = '';
    let pos = 0;
    for (const hit of hits) {
      out += input.slice(pos, hit.start) + replacement(input.slice(hit.start, hit.end), hit.type, o.style);
      pos = hit.end;
      lastCounts[hit.type] = (lastCounts[hit.type] ?? 0) + 1;
    }
    return out + input.slice(pos);
  },
  stats: () => {
    const total = Object.values(lastCounts).reduce((s, n) => s + n, 0);
    const NAMES: Record<string, string> = { EMAIL: 'Emails', PHONE: 'Phone numbers', CARD: 'Card numbers', PAN: 'PAN', AADHAAR: 'Aadhaar', IP: 'IP addresses', URL: 'Links', REDACTED: 'Custom words' };
    return [{ label: 'Items redacted', value: total }, ...Object.entries(lastCounts).map(([k, v]) => ({ label: NAMES[k] ?? k, value: v }))];
  },
});
