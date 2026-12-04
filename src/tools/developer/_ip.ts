/** IPv4 / IPv6 helpers using BigInt so the same math works for both families. */
export type Family = 4 | 6;
export interface Addr {
  v: Family;
  n: bigint;
}

export const BITS = (v: Family) => (v === 4 ? 32 : 128);
export const MAX = (v: Family) => (1n << BigInt(BITS(v))) - 1n;

export function parseV4(s: string): bigint | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s.trim());
  if (!m) return null;
  let n = 0n;
  for (let i = 1; i <= 4; i++) {
    const o = Number(m[i]);
    if (o > 255) return null;
    n = (n << 8n) | BigInt(o);
  }
  return n;
}

export function formatV4(n: bigint): string {
  return [24n, 16n, 8n, 0n].map((s) => String((n >> s) & 255n)).join('.');
}

export function parseV6(input: string): bigint | null {
  let s = input.trim().replace(/^\[|\]$/g, '').replace(/%.*$/, '');
  if (!s || !/^[0-9a-fA-F:.]+$/.test(s)) return null;
  // Embedded IPv4 at the end.
  const v4m = /(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(s);
  if (v4m) {
    const v4 = parseV4(v4m[1]);
    if (v4 === null) return null;
    s = s.slice(0, -v4m[1].length) + ((v4 >> 16n) & 0xffffn).toString(16) + ':' + (v4 & 0xffffn).toString(16);
  }
  const dbl = s.split('::');
  if (dbl.length > 2) return null;
  const head = dbl[0] ? dbl[0].split(':') : [];
  const tail = dbl.length === 2 && dbl[1] ? dbl[1].split(':') : [];
  if ([...head, ...tail].some((g) => !/^[0-9a-fA-F]{1,4}$/.test(g))) return null;
  let groups: string[];
  if (dbl.length === 2) {
    const fill = 8 - head.length - tail.length;
    if (fill < 1) return null;
    groups = [...head, ...Array(fill).fill('0'), ...tail];
  } else groups = head;
  if (groups.length !== 8) return null;
  return groups.reduce((acc, g) => (acc << 16n) | BigInt(parseInt(g, 16)), 0n);
}

export function v6Groups(n: bigint): number[] {
  const out: number[] = [];
  for (let i = 7; i >= 0; i--) out.push(Number((n >> BigInt(i * 16)) & 0xffffn));
  return out;
}
export function formatV6Full(n: bigint): string {
  return v6Groups(n).map((g) => g.toString(16).padStart(4, '0')).join(':');
}
/** RFC 5952 canonical form. */
export function formatV6(n: bigint): string {
  const g = v6Groups(n);
  let best = -1;
  let bestLen = 0;
  for (let i = 0; i < 8; ) {
    if (g[i] !== 0) {
      i++;
      continue;
    }
    let j = i;
    while (j < 8 && g[j] === 0) j++;
    if (j - i > bestLen && j - i >= 2) {
      best = i;
      bestLen = j - i;
    }
    i = j;
  }
  const hex = g.map((x) => x.toString(16));
  // IPv4-mapped addresses keep the dotted tail.
  if (n >> 32n === 0xffffn) return `::ffff:${formatV4(n & 0xffffffffn)}`;
  if (best < 0) return hex.join(':');
  return `${hex.slice(0, best).join(':')}::${hex.slice(best + bestLen).join(':')}`;
}

export function parseAddr(s: string): Addr | null {
  const v4 = parseV4(s);
  if (v4 !== null) return { v: 4, n: v4 };
  const v6 = parseV6(s);
  if (v6 !== null) return { v: 6, n: v6 };
  return null;
}
export const formatAddr = (a: Addr) => (a.v === 4 ? formatV4(a.n) : formatV6(a.n));

export function maskOf(v: Family, prefix: number): bigint {
  const bits = BITS(v);
  if (prefix <= 0) return 0n;
  return (MAX(v) >> BigInt(bits - prefix)) << BigInt(bits - prefix);
}

/** Dotted mask -> prefix, or null if the mask is not contiguous. */
export function prefixFromMask(mask: string): number | null {
  const n = parseV4(mask);
  if (n === null) return null;
  const bin = n.toString(2).padStart(32, '0');
  if (!/^1*0*$/.test(bin)) return null;
  return bin.indexOf('0') < 0 ? 32 : bin.indexOf('0');
}

export interface Cidr {
  addr: Addr;
  prefix: number;
}
/** Parse "a.b.c.d/24", "a.b.c.d 255.255.255.0", "a.b.c.d/255.255.255.0" or IPv6 "x::/64". */
export function parseCidr(s: string, defaultPrefix?: number): Cidr | null {
  const t = s.trim();
  let m = /^(\S+?)\s*\/\s*(\d{1,3})$/.exec(t);
  if (m) {
    const a = parseAddr(m[1]);
    const p = Number(m[2]);
    if (!a || p > BITS(a.v)) return null;
    return { addr: a, prefix: p };
  }
  m = /^(\S+?)(?:\s+|\s*\/\s*)(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(t);
  if (m) {
    const a = parseAddr(m[1]);
    const p = prefixFromMask(m[2]);
    if (!a || a.v !== 4 || p === null) return null;
    return { addr: a, prefix: p };
  }
  const a = parseAddr(t);
  if (!a) return null;
  return { addr: a, prefix: defaultPrefix !== undefined ? Math.min(defaultPrefix, BITS(a.v)) : BITS(a.v) };
}

export function networkOf(c: Cidr) {
  const mask = maskOf(c.addr.v, c.prefix);
  const net = c.addr.n & mask;
  const last = net | (MAX(c.addr.v) ^ mask);
  return { net, last, mask, size: 1n << BigInt(BITS(c.addr.v) - c.prefix) };
}

/** Smallest list of CIDR blocks covering [start, end]. */
export function rangeToCidrs(v: Family, start: bigint, end: bigint, limit = 10000): Cidr[] {
  const bits = BITS(v);
  const out: Cidr[] = [];
  let cur = start;
  while (cur <= end && out.length < limit) {
    let size = bits;
    // Largest block aligned at cur.
    while (size > 0) {
      const blk = 1n << BigInt(bits - size + 1);
      if (cur % blk !== 0n || cur + blk - 1n > end) break;
      size--;
    }
    out.push({ addr: { v, n: cur }, prefix: size });
    cur += 1n << BigInt(bits - size);
  }
  return out;
}

export function fmtBig(n: bigint): string {
  return n.toLocaleString('en-US');
}

export function binV4(n: bigint, prefix?: number): string {
  const b = n.toString(2).padStart(32, '0');
  const parts = [b.slice(0, 8), b.slice(8, 16), b.slice(16, 24), b.slice(24)].join('.');
  if (prefix === undefined) return parts;
  return parts;
}

export function classifyV4(n: bigint): string {
  const R: [string, number, string][] = [
    ['0.0.0.0', 8, '"This network" (unspecified)'],
    ['10.0.0.0', 8, 'Private (RFC 1918)'],
    ['100.64.0.0', 10, 'Shared address space / CGNAT (RFC 6598)'],
    ['127.0.0.0', 8, 'Loopback'],
    ['169.254.0.0', 16, 'Link-local (APIPA)'],
    ['172.16.0.0', 12, 'Private (RFC 1918)'],
    ['192.0.0.0', 24, 'IETF protocol assignments'],
    ['192.0.2.0', 24, 'Documentation (TEST-NET-1)'],
    ['192.88.99.0', 24, '6to4 relay anycast (deprecated)'],
    ['192.168.0.0', 16, 'Private (RFC 1918)'],
    ['198.18.0.0', 15, 'Benchmarking (RFC 2544)'],
    ['198.51.100.0', 24, 'Documentation (TEST-NET-2)'],
    ['203.0.113.0', 24, 'Documentation (TEST-NET-3)'],
    ['224.0.0.0', 4, 'Multicast'],
    ['255.255.255.255', 32, 'Limited broadcast'],
    ['240.0.0.0', 4, 'Reserved (future use)'],
  ];
  for (const [ip, p, label] of R) {
    const base = parseV4(ip)!;
    const mask = maskOf(4, p);
    if ((n & mask) === base) return label;
  }
  return 'Public (globally routable)';
}

export function classV4(n: bigint): string {
  const first = Number(n >> 24n);
  if (first < 128) return 'A';
  if (first < 192) return 'B';
  if (first < 224) return 'C';
  if (first < 240) return 'D (multicast)';
  return 'E (reserved)';
}

export function classifyV6(n: bigint): string {
  const R: [string, number, string][] = [
    ['::', 128, 'Unspecified address'],
    ['::1', 128, 'Loopback'],
    ['::ffff:0:0', 96, 'IPv4-mapped address'],
    ['64:ff9b::', 96, 'IPv4/IPv6 translation (NAT64)'],
    ['100::', 64, 'Discard-only (RFC 6666)'],
    ['2001::', 32, 'Teredo tunnelling'],
    ['2001:db8::', 32, 'Documentation'],
    ['2002::', 16, '6to4'],
    ['fc00::', 7, 'Unique local address (private)'],
    ['fe80::', 10, 'Link-local unicast'],
    ['ff00::', 8, 'Multicast'],
    ['2000::', 3, 'Global unicast'],
  ];
  for (const [ip, p, label] of R) {
    const base = parseV6(ip)!;
    if ((n & maskOf(6, p)) === base) return label;
  }
  return 'Reserved / unassigned';
}

export function reverseDns(a: Addr): string {
  if (a.v === 4) return formatV4(a.n).split('.').reverse().join('.') + '.in-addr.arpa';
  return formatV6Full(a.n).replace(/:/g, '').split('').reverse().join('.') + '.ip6.arpa';
}
