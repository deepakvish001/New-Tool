// Nano ID generator with custom alphabet, size and collision estimate.
import { generatorTool } from '../../lib/factories';
import { h } from '../../lib/ui';
import './_dev';

const ALPHABETS: Record<string, [string, string]> = {
  urlsafe: ['URL-safe (A-Z a-z 0-9 _ -)', 'useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict'],
  alnum: ['Alphanumeric (A-Z a-z 0-9)', '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'],
  lower: ['Lowercase + digits', '0123456789abcdefghijklmnopqrstuvwxyz'],
  upper: ['Uppercase + digits', '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
  hex: ['Hex (0-9 a-f)', '0123456789abcdef'],
  numbers: ['Numbers only', '0123456789'],
  nolookalikes: ['No look-alikes (no 1 l I 0 O o u v 5 S 2 Z)', '346789ABCDEFGHJKLMNPQRTUVWXYabcdefghijkmnpqrtwxyz'],
  custom: ['Custom…', ''],
};

/** Unbiased random string using rejection sampling (same approach as nanoid's customRandom). */
export function nanoid(alphabet: string, size: number): string {
  const chars = [...alphabet];
  const len = chars.length;
  const mask = (2 << (31 - Math.clz32((len - 1) | 1))) - 1;
  const step = Math.ceil((1.6 * mask * size) / len);
  let id = '';
  while (true) {
    const bytes = crypto.getRandomValues(new Uint8Array(step));
    for (let i = 0; i < step; i++) {
      const idx = bytes[i] & mask;
      if (idx < len) {
        id += chars[idx];
        if ([...id].length === size) return id;
      }
    }
  }
}

function collisionText(alphabetSize: number, size: number): string {
  // Number of IDs for 1% collision probability: n ≈ sqrt(2 * N * ln(1/(1-p))), N = alphabet^size
  const bits = size * Math.log2(alphabetSize);
  const log2n = (Math.log2(2 * Math.log(1 / 0.99)) + bits) / 2;
  const perHour = 1000;
  const hoursLog2 = log2n - Math.log2(perHour);
  const years = 2 ** hoursLog2 / 24 / 365.25;
  const fmt = (v: number) => (v >= 1e15 ? v.toExponential(1) : v >= 1 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2));
  if (years >= 1) return `~${fmt(years)} years needed, generating 1,000 IDs per hour, to have a 1% chance of one collision.`;
  const hours = 2 ** hoursLog2;
  return hours >= 1 ? `~${fmt(hours)} hours needed, generating 1,000 IDs per hour, to have a 1% chance of one collision.` : 'Collisions are likely very soon: increase the size or alphabet.';
}

export default generatorTool({
  options: [
    { key: 'alphabet', label: 'Alphabet', type: 'select', options: Object.entries(ALPHABETS).map(([v, [l]]) => ({ value: v, label: l })), default: 'urlsafe', width: 'lg' },
    { key: 'custom', label: 'Custom alphabet', type: 'text', default: 'abcdef123456', mono: true, showIf: (v) => v.alphabet === 'custom', width: 'lg' },
    { key: 'size', label: 'Length', type: 'range', min: 2, max: 64, default: 21 },
    { key: 'count', label: 'How many', type: 'number', default: 10, min: 1, max: 10000 },
    { key: 'prefix', label: 'Prefix (optional)', type: 'text', default: '', placeholder: 'e.g. usr_', mono: true },
  ],
  regenerate: true,
  mono: true,
  filename: 'nanoids.txt',
  generate: (o) => {
    const alpha = o.alphabet === 'custom' ? [...new Set([...String(o.custom)])].join('') : ALPHABETS[o.alphabet][1];
    if ([...alpha].length < 2) throw new Error('The alphabet needs at least 2 different characters.');
    if ([...alpha].length > 256) throw new Error('The alphabet can have at most 256 characters.');
    const n = Math.min(10000, Math.max(1, Math.floor(Number(o.count)) || 1));
    const ids: string[] = [];
    for (let i = 0; i < n; i++) ids.push(String(o.prefix ?? '') + nanoid(alpha, o.size));
    const alen = [...alpha].length;
    return {
      text: ids.join('\n'),
      stats: [
        { label: 'Alphabet size', value: alen },
        { label: 'Entropy per ID', value: `${Math.round(o.size * Math.log2(alen))} bits` },
      ],
      element: h('p', { class: 'tk-hint', style: 'margin:4px 0 0' }, collisionText(alen, o.size) + ' Generated with crypto.getRandomValues (cryptographically secure, no modulo bias).'),
    };
  },
});
