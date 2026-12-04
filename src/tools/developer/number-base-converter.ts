// Number base converter: any base 2-36 with arbitrarily large integers (BigInt) and two's complement.
import type { ToolMount } from '../types';
import { h, stack, panel, input, select, checkbox, notice, setChildren, debounce, field, numberInput } from '../../lib/ui';
import { ensureStyles, copyRows } from './_dev';

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

export function parseBig(raw: string, base: number): bigint {
  let s = raw.trim().toLowerCase().replace(/[\s_',]/g, '');
  let neg = false;
  if (s.startsWith('-')) {
    neg = true;
    s = s.slice(1);
  } else if (s.startsWith('+')) s = s.slice(1);
  if (base === 16) s = s.replace(/^0x/, '');
  if (base === 2) s = s.replace(/^0b/, '');
  if (base === 8) s = s.replace(/^0o/, '');
  if (!s) throw new Error('Enter a number.');
  let n = 0n;
  const B = BigInt(base);
  for (const c of s) {
    const d = DIGITS.indexOf(c);
    if (d < 0 || d >= base) throw new Error(`"${c}" is not a valid digit in base ${base}${base <= 10 ? ` (use 0-${base - 1})` : ` (use 0-9 and a-${DIGITS[base - 1]})`}.`);
    n = n * B + BigInt(d);
  }
  return neg ? -n : n;
}

function detectBase(raw: string): number {
  const s = raw.trim().toLowerCase().replace(/^[-+]/, '');
  if (s.startsWith('0x')) return 16;
  if (s.startsWith('0b')) return 2;
  if (s.startsWith('0o')) return 8;
  if (/^[01]+$/.test(s) && s.length > 8) return 2;
  if (/[a-f]/.test(s) && /^[0-9a-f]+$/.test(s)) return 16;
  return 10;
}

function group(s: string, size: number, sep = ' ') {
  if (!size) return s;
  const neg = s.startsWith('-');
  const body = neg ? s.slice(1) : s;
  const out: string[] = [];
  for (let i = body.length; i > 0; i -= size) out.unshift(body.slice(Math.max(0, i - size), i));
  return (neg ? '-' : '') + out.join(sep);
}

const mount: ToolMount = (root) => {
  ensureStyles();
  const valIn = input({ mono: true, value: '255', attrs: { 'aria-label': 'Number' } });
  const baseOpts = [
    { value: 'auto', label: 'Auto-detect (0x, 0b, 0o prefixes)' },
    { value: '10', label: 'Decimal (10)' },
    { value: '2', label: 'Binary (2)' },
    { value: '8', label: 'Octal (8)' },
    { value: '16', label: 'Hexadecimal (16)' },
    ...Array.from({ length: 35 }, (_, i) => i + 2).filter((b) => ![2, 8, 10, 16].includes(b)).map((b) => ({ value: String(b), label: `Base ${b}` })),
  ];
  const fromSel = select(baseOpts, { value: 'auto', onChange: () => run() });
  const toBase = numberInput({ value: 36, min: 2, max: 36 });
  toBase.addEventListener('input', debounce(() => run(), 100));
  const upper = checkbox('Uppercase letters', { checked: true, onChange: () => run() });
  const grouping = checkbox('Group digits', { checked: true, onChange: () => run() });
  const prefixes = checkbox('Show prefixes (0b, 0o, 0x)', { onChange: () => run() });
  const width = select([{ value: '0', label: 'Auto' }, { value: '8', label: '8-bit' }, { value: '16', label: '16-bit' }, { value: '32', label: '32-bit' }, { value: '64', label: '64-bit' }, { value: '128', label: '128-bit' }], { value: '0', onChange: () => run() });
  const out = h('div', { class: 'tk-col' });
  const detected = h('div', { class: 'tk-hint' });

  function run() {
    const raw = valIn.value;
    if (!raw.trim()) {
      detected.textContent = '';
      return setChildren(out, h('div', { class: 'tk-hint' }, 'Enter a number to convert.'));
    }
    const base = fromSel.value === 'auto' ? detectBase(raw) : Number(fromSel.value);
    let n: bigint;
    try {
      n = parseBig(raw, base);
    } catch (e: any) {
      detected.textContent = '';
      return setChildren(out, notice(e.message, 'error'));
    }
    detected.textContent = fromSel.value === 'auto' ? `Read as base ${base}` : '';
    const fmt = (b: number, grp: number, pre = '') => {
      let s = n.toString(b);
      if (upper.input.checked) s = s.toUpperCase();
      const neg = s.startsWith('-');
      if (neg) s = s.slice(1);
      s = grouping.input.checked ? group(s, grp, grp === 3 ? ',' : ' ') : s;
      return (neg ? '-' : '') + (prefixes.input.checked ? pre : '') + s;
    };
    const tb = Math.min(36, Math.max(2, Math.floor(Number(toBase.value)) || 36));
    const abs = n < 0n ? -n : n;
    const bitLen = abs === 0n ? 1 : abs.toString(2).length;
    const rows: [string, string, string?][] = [
      ['Decimal (10)', fmt(10, 3)],
      ['Binary (2)', fmt(2, 4, '0b')],
      ['Octal (8)', fmt(8, 3, '0o')],
      ['Hexadecimal (16)', fmt(16, 4, '0x')],
      ['Base 32 (0-9, A-V)', fmt(32, 0)],
      ['Base 36 (0-9, A-Z)', fmt(36, 0)],
      [`Base ${tb}`, fmt(tb, 0)],
      ['Bit length', `${bitLen} bits${n < 0n ? ' (magnitude)' : ''}`],
      ['Byte length', `${Math.ceil(bitLen / 8)} byte${Math.ceil(bitLen / 8) === 1 ? '' : 's'}`],
    ];
    // Two's complement for negative numbers (or forced width)
    const w = Number(width.value) || (n < 0n ? [8, 16, 32, 64, 128].find((x) => bitLen < x) ?? 0 : 0);
    if (w) {
      const mod = 1n << BigInt(w);
      const min = -(mod >> 1n);
      const max = mod - 1n;
      if (n < min || n > max) rows.push([`${w}-bit two's complement`, `Out of range (${min} … ${max})`]);
      else {
        const tc = ((n % mod) + mod) % mod;
        const bin = tc.toString(2).padStart(w, '0');
        const hex = tc.toString(16).padStart(w / 4, '0');
        rows.push(
          [`${w}-bit two's complement (binary)`, grouping.input.checked ? group(bin, 4) : bin],
          [`${w}-bit two's complement (hex)`, (prefixes.input.checked ? '0x' : '') + (upper.input.checked ? hex.toUpperCase() : hex)],
          [`As signed ${w}-bit`, String(tc >= mod >> 1n ? tc - mod : tc)],
          [`As unsigned ${w}-bit`, String(tc)],
        );
      }
    }
    setChildren(out, copyRows(rows));
  }
  valIn.addEventListener('input', debounce(run, 80));
  root.append(
    stack(
      panel(
        'Number',
        h('div', { class: 'tk-options' }, field('Value', valIn, 'Any size: big integers are supported. Spaces and underscores are ignored.', 'w-lg'), field('From base', fromSel, undefined, 'w-lg')),
        h('div', { class: 'dv-flex', style: 'margin-top:12px;gap:16px' }, upper, grouping, prefixes, h('label', { class: 'dv-flex' }, h('span', { class: 'tk-hint' }, 'Custom base'), toBase), h('label', { class: 'dv-flex' }, h('span', { class: 'tk-hint' }, 'Bit width'), width)),
        h('div', { style: 'margin-top:8px' }, detected),
      ),
      panel('Conversions', out),
    ),
  );
  toBase.style.width = '80px';
  width.style.width = 'auto';
  run();
};

export default mount;
