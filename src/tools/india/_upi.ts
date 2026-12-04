/** UPI deep-link helpers (NPCI "upi://pay" format). */

export const VPA_RE = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9.\-]{1,63}$/;

export const enc = (s: string) => encodeURIComponent(s).replace(/%40/g, '@');

export function buildUpiUri(v: { vpa: string; name: string; amount?: number; note?: string; tr?: string; mc?: string }): string {
  const parts = [`pa=${enc(v.vpa.trim())}`, `pn=${enc(v.name.trim())}`];
  if (v.tr?.trim()) parts.push(`tr=${enc(v.tr.trim())}`);
  if (v.mc?.trim()) parts.push(`mc=${enc(v.mc.trim())}`);
  if (v.amount !== undefined && Number.isFinite(v.amount) && v.amount > 0) parts.push(`am=${v.amount.toFixed(2)}`);
  parts.push('cu=INR');
  if (v.note?.trim()) parts.push(`tn=${enc(v.note.trim())}`);
  return `upi://pay?${parts.join('&')}`;
}

