/** Payment card helpers: Luhn check and network detection by IIN ranges. Format checks only. */

export function luhnValid(digits: string): boolean {
  if (!/^\d+$/.test(digits) || digits.length < 2) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function luhnCheckDigit(partial: string): number {
  for (let d = 0; d <= 9; d++) if (luhnValid(partial + d)) return d;
  return -1;
}

export interface Network {
  name: string;
  lengths: number[];
  cvc: number;
}

const inRange = (n: string, len: number, lo: number, hi: number) => {
  const v = Number(n.slice(0, len));
  return n.length >= len && v >= lo && v <= hi;
};

/** Ordered: more specific ranges first. */
export function detectNetwork(n: string): Network | null {
  if (/^3[47]/.test(n)) return { name: 'American Express', lengths: [15], cvc: 4 };
  if (inRange(n, 4, 2200, 2204)) return { name: 'Mir', lengths: [16, 17, 18, 19], cvc: 3 };
  if (inRange(n, 4, 2221, 2720) || inRange(n, 2, 51, 55)) return { name: 'Mastercard', lengths: [16], cvc: 3 };
  if (inRange(n, 6, 622126, 622925) || /^(6011|64[4-9]|65)/.test(n)) {
    if (/^(6521|6522)/.test(n)) return { name: 'RuPay', lengths: [16], cvc: 3 };
    return { name: 'Discover', lengths: [16, 17, 18, 19], cvc: 3 };
  }
  if (/^(60|81|82|508)/.test(n)) return { name: 'RuPay', lengths: [16], cvc: 3 };
  if (/^62/.test(n)) return { name: 'UnionPay', lengths: [16, 17, 18, 19], cvc: 3 };
  if (inRange(n, 4, 3528, 3589)) return { name: 'JCB', lengths: [16, 17, 18, 19], cvc: 3 };
  if (/^(30[0-5]|309|36|38|39)/.test(n)) return { name: 'Diners Club', lengths: [14, 15, 16, 17, 18, 19], cvc: 3 };
  if (/^(5018|5020|5038|5893|6304|6759|676[1-3])/.test(n)) return { name: 'Maestro', lengths: [12, 13, 14, 15, 16, 17, 18, 19], cvc: 3 };
  if (/^4/.test(n)) return { name: 'Visa', lengths: [13, 16, 19], cvc: 3 };
  if (/^(50|5[6-9]|6)/.test(n)) return { name: 'Maestro', lengths: [12, 13, 14, 15, 16, 17, 18, 19], cvc: 3 };
  return null;
}

export function formatCard(n: string): string {
  if (/^3[47]/.test(n)) return n.replace(/^(.{0,4})(.{0,6})(.{0,5}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join(' '));
  return n.replace(/(.{4})(?=.)/g, '$1 ');
}

export function maskCard(n: string): string {
  if (n.length < 10) return n.replace(/\d/g, '•');
  return formatCard(n.slice(0, 6) + '•'.repeat(n.length - 10) + n.slice(-4));
}
