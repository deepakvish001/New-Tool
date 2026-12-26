/** Contacts: reading vCard 2.1, 3.0 and 4.0 files, writing them, and comparing Indian phone numbers. */
export interface Labelled {
  label: string;
  value: string;
}
export interface Contact {
  name: string;
  prefix: string;
  first: string;
  middle: string;
  last: string;
  suffix: string;
  nick: string;
  phones: Labelled[];
  emails: Labelled[];
  company: string;
  department: string;
  title: string;
  addresses: (Labelled & { street: string; extra: string; box: string; city: string; region: string; code: string; country: string })[];
  /** yyyy-mm-dd, or --mm-dd without a year. */
  birthday: string;
  anniversary: string;
  sites: Labelled[];
  note: string;
  groups: string[];
  photo: boolean;
  /** Names of doubles that were joined into this contact. */
  also: string[];
  /** Which file, and where the card stands in it. */
  file: number;
  from: number;
  to: number;
}

// ---------------------------------------------------------------------------
// Phone numbers
// ---------------------------------------------------------------------------
/** The digits that decide whether two numbers are the same: +91, 0091, 0 and spaces are ignored. */
export function phoneKey(s: string): string {
  const plus = /^\s*(\(?\+|00)/.test(s);
  let d = digits(s).replace(/[^\d]/g, '');
  if (plus) d = d.replace(/^00/, '');
  // Also +91 09876500001 and +910 9876500001, as people often type it.
  if (d.length === 13 && d.startsWith('910')) return d.slice(3);
  if (d.length === 12 && d.startsWith('91')) return d.slice(2);
  if (d.length === 13 && d.startsWith('091')) return d.slice(3);
  if (!plus && d.length === 11 && d[0] === '0') return d.slice(1);
  return plus ? '+' + d : d;
}
/** Hindi digits become 0 to 9. */
export const digits = (s: string) => s.replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966));
export function phoneAs(s: string, how: 'same' | 'plus' | 'ten'): string {
  if (how === 'same') return s;
  const k = phoneKey(s);
  if (!/^\d{10}$/.test(k) || /^1800/.test(k)) return s;
  return how === 'plus' ? '+91' + k : k;
}

// ---------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------
interface Line {
  name: string;
  group: string;
  params: Record<string, string[]>;
  value: string;
}
/** Splits at a character that has no backslash before it. */
export function splitAt(s: string, ch: string): string[] {
  const out: string[] = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && i + 1 < s.length) cur += s[i] + s[++i];
    else if (s[i] === ch) {
      out.push(cur);
      cur = '';
    } else cur += s[i];
  }
  out.push(cur);
  return out;
}
const plain = (s: string) => s.replace(/\\([\\;,:nN"])/g, (_, c) => (c === 'n' || c === 'N' ? '\n' : c)).trim();

function quoted(s: string, charset: string): string {
  const bytes: number[] = [];
  const enc = new TextEncoder();
  for (let i = 0; i < s.length; i++) {
    const hex = s[i] === '=' ? s.slice(i + 1, i + 3) : '';
    if (/^[0-9A-Fa-f]{2}$/.test(hex)) {
      bytes.push(parseInt(hex, 16));
      i += 2;
    } else if (s.charCodeAt(i) < 128) bytes.push(s.charCodeAt(i));
    else {
      const c = String.fromCodePoint(s.codePointAt(i)!);
      bytes.push(...enc.encode(c));
      i += c.length - 1;
    }
  }
  return bytesText(new Uint8Array(bytes), charset);
}
function bytesText(b: Uint8Array, charset: string): string {
  try {
    return new TextDecoder(charset || 'utf-8', { fatal: true }).decode(b);
  } catch {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(b);
    } catch {
      return new TextDecoder('windows-1252').decode(b);
    }
  }
}

function parseLine(s: string): Line | null {
  // The value starts after the first colon outside quotes.
  let q = false;
  let at = -1;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 34) q = !q;
    else if (c === 58 && !q) {
      at = i;
      break;
    }
  }
  if (at < 1) return null;
  const head = s.slice(0, at);
  const parts = head.match(/(?:[^;"]|"[^"]*"?)+/g) ?? [head];
  const [name, group] = parts[0].includes('.') ? [parts[0].slice(parts[0].lastIndexOf('.') + 1), parts[0].slice(0, parts[0].lastIndexOf('.'))] : [parts[0], ''];
  const params: Record<string, string[]> = {};
  for (const p of parts.slice(1)) {
    const eq = p.indexOf('=');
    let key = eq < 0 ? '' : p.slice(0, eq).trim().toUpperCase();
    const vals = (eq < 0 ? p : p.slice(eq + 1)).replace(/"/g, '').split(',').map((x) => x.trim()).filter(Boolean);
    if (!key) key = /^(QUOTED-PRINTABLE|BASE64|8BIT|7BIT|B)$/i.test(vals[0] ?? '') ? 'ENCODING' : 'TYPE';
    (params[key] ??= []).push(...vals);
  }
  return { name: name.trim().toUpperCase(), group: group.toLowerCase(), params, value: s.slice(at + 1) };
}

const LABELS: [RegExp, string][] = [
  [/^(CELL|MOBILE|IPHONE)$/, 'Mobile'],
  [/^(HOME|DOM|HOMEPAGE)$/, 'Home'],
  [/^(WORK|COMPANY)$/, 'Work'],
  [/^MAIN$/, 'Main'],
  [/^OTHER$/, 'Other'],
  [/^PAGER$/, 'Pager'],
];
/** One label for the words a phone writes at a number, such as CELL, WORK and FAX. */
function labelOf(l: Line, custom: string | undefined, fallback: string): string {
  if (custom) {
    const m = /^_\$!<(.*)>!\$_$/.exec(custom);
    const c = m ? m[1] : custom;
    return LABELS.find(([re]) => re.test(c.toUpperCase()))?.[1] ?? c;
  }
  const t = (l.params.TYPE ?? []).map((x) => x.toUpperCase());
  const own = t.find((x) => /^X-/.test(x) && !/^X-(CUSTOM|INTERNET|MOBILE)/.test(x));
  if (own) return own.slice(2).charAt(0) + own.slice(3).toLowerCase().replace(/[-_]/g, ' ');
  const base = LABELS.find(([re]) => t.some((x) => re.test(x)))?.[1];
  if (t.includes('FAX')) return base === 'Work' ? 'Work fax' : base === 'Home' ? 'Home fax' : 'Fax';
  if (base === 'Mobile' && t.includes('WORK')) return 'Work mobile';
  return base ?? fallback;
}
const dateValue = (v: string, l: Line): string => {
  const s = v.replace(/T.*$/, '').trim();
  let m = /^(\d{4})-?(\d{2})-?(\d{2})$/.exec(s);
  if (m) return m[1] === (l.params['X-APPLE-OMIT-YEAR']?.[0] ?? '1604') ? `--${m[2]}-${m[3]}` : `${m[1]}-${m[2]}-${m[3]}`;
  if ((m = /^--(\d{2})-?(\d{2})$/.exec(s))) return `--${m[1]}-${m[2]}`;
  return s;
};
const joined = (a: string[]) => a.map((x) => x.trim()).filter(Boolean).join(' ');

/** Every card in a file. `bad` counts cards without an end or without any name, number or mail. */
export function parseVcf(src: string, file = 0, onProgress?: (f: number) => void): { contacts: Contact[]; bad: number; versions: string[] } {
  const contacts: Contact[] = [];
  const versions = new Set<string>();
  let bad = 0;
  let pos = 0;
  let cur: { c: Contact; lines: Line[]; from: number; v: string } | null = null;
  let depth = 0;
  let next = 0;
  const n = src.length;
  const line = (): string | null => {
    if (pos >= n) return null;
    let e = src.indexOf('\n', pos);
    if (e < 0) e = n;
    const s = src.slice(pos, src.charCodeAt(e - 1) === 13 ? e - 1 : e);
    pos = e + 1;
    return s;
  };
  if (src.charCodeAt(0) === 0xfeff) pos = 1;
  if (!src.includes('\n') && src.includes('\r')) src = src.replace(/\r/g, '\n');
  for (;;) {
    const at = pos;
    let s = line();
    if (s === null) break;
    if (at > next) {
      onProgress?.(at / n);
      next = at + n / 40;
    }
    // Folded lines go on with a space or a tab. A coded line that ends with = goes on by its own rule, below.
    if (!(s.endsWith('=') && /QUOTED-PRINTABLE/i.test(s.slice(0, 200))) && pos < n && (src.charCodeAt(pos) === 32 || src.charCodeAt(pos) === 9)) {
      const parts = [s];
      while (pos < n && (src.charCodeAt(pos) === 32 || src.charCodeAt(pos) === 9)) {
        const more = line()!;
        parts.push(cur?.v === '2.1' && !/;(ENCODING=)?B(ASE64)?[;:]/i.test(s.slice(0, 80)) ? more : more.slice(1));
      }
      s = parts.join('');
    }
    if (!s.trim()) continue;
    const up = s.length < 40 ? s.trim().toUpperCase() : '';
    if (/^BEGIN:\s*VCARD$/.test(up)) {
      if (cur && depth === 1 && cur.lines.some((l) => /^(FN|N|TEL)$/.test(l.name))) {
        bad++; // a card without an end
        finish(cur, at);
        depth = 0;
      }
      depth++;
      if (depth === 1) cur = { c: empty(file, at), lines: [], from: at, v: '3.0' };
      continue;
    }
    if (/^END:\s*VCARD$/.test(up)) {
      if (depth > 0) depth--;
      if (!depth && cur) {
        finish(cur, Math.min(pos, n));
        cur = null;
      }
      continue;
    }
    if (!cur || depth !== 1) continue;
    const l = parseLine(s);
    if (!l) continue;
    if (l.name === 'VERSION') {
      cur.v = l.value.trim();
      versions.add(cur.v);
      continue;
    }
    if (/^(PHOTO|LOGO|SOUND|KEY)$/.test(l.name)) {
      if (l.name === 'PHOTO' && l.value.trim()) cur.c.photo = true;
      // Old phones write the picture over many lines without a space in front.
      if (/^(B|BASE64)$/i.test(l.params.ENCODING?.[0] ?? '')) while (pos < n && /^[A-Za-z0-9+/=]{20,}\r?$/.test(src.slice(pos, src.indexOf('\n', pos) < 0 ? n : src.indexOf('\n', pos)))) {
        line();
        if (l.name === 'PHOTO') cur.c.photo = true;
      }
      continue;
    }
    if (l.params.ENCODING?.some((x) => /^QUOTED-PRINTABLE$/i.test(x))) {
      while (l.value.endsWith('=') && pos < n) l.value = l.value.slice(0, -1) + (line() ?? '');
      l.value = quoted(l.value, l.params.CHARSET?.[0] ?? '');
      // Line breaks inside a coded value are part of the text, not separators.
      l.value = l.value.replace(/\r\n?/g, '\n');
    } else if (l.params.ENCODING?.some((x) => /^(B|BASE64)$/i.test(x)) && l.value.length < 20000) {
      try {
        l.value = bytesText(Uint8Array.from(atob(l.value.replace(/\s/g, '')), (c) => c.charCodeAt(0)), l.params.CHARSET?.[0] ?? '');
      } catch {
        /* keep it as written */
      }
    }
    cur.lines.push(l);
  }
  if (cur) {
    bad++;
    finish(cur, n);
  }

  function finish(o: NonNullable<typeof cur>, end: number) {
    const c = o.c;
    c.to = end;
    const custom = new Map<string, string>();
    for (const l of o.lines) if (l.name === 'X-ABLABEL' && l.group) custom.set(l.group, plain(l.value));
    let fn = '';
    for (const l of o.lines) {
      const cust = l.group ? custom.get(l.group) : undefined;
      const v = l.value;
      switch (l.name) {
        case 'FN':
          if (!fn) fn = plain(v);
          break;
        case 'N': {
          const p = splitAt(v, ';').map((x) => plain(x.replace(/([^\\]),/g, '$1 ')));
          if (joined(p)) [c.last, c.first, c.middle, c.prefix, c.suffix] = [0, 1, 2, 3, 4].map((i) => p[i] ?? '');
          break;
        }
        case 'NICKNAME':
          c.nick ||= plain(v);
          break;
        case 'TEL': {
          const num = plain(v).replace(/^tel:/i, '').replace(/;ext=(\d+)/i, ' ext. $1').replace(/;[a-z-]+=[^;]*/gi, '');
          if (num) c.phones.push({ label: labelOf(l, cust, 'Phone'), value: digits(num) });
          break;
        }
        case 'EMAIL': {
          const m = plain(v).replace(/^mailto:/i, '');
          if (m) c.emails.push({ label: labelOf(l, cust, 'Email'), value: m });
          break;
        }
        case 'ORG': {
          const p = splitAt(v, ';').map(plain);
          c.company ||= p[0] ?? '';
          c.department ||= p.slice(1).filter(Boolean).join(', ');
          break;
        }
        case 'TITLE':
          c.title ||= plain(v);
          break;
        case 'ROLE':
          if (!o.lines.some((x) => x.name === 'TITLE')) c.title ||= plain(v);
          break;
        case 'ADR': {
          const p = splitAt(v, ';').map(plain);
          const [box, extra, street, city, region, code, country] = [0, 1, 2, 3, 4, 5, 6].map((i) => p[i] ?? '');
          const all = [box, extra, street, city, region, code, country].map((x) => x.replace(/\s*\n\s*/g, ', ')).filter(Boolean).join(', ');
          if (all) c.addresses.push({ label: labelOf(l, cust, 'Address'), value: all, box, extra, street, city, region, code, country });
          break;
        }
        case 'BDAY':
          c.birthday ||= dateValue(plain(v), l);
          break;
        case 'ANNIVERSARY':
        case 'X-ANNIVERSARY':
        case 'X-ABDATE':
          if (l.name !== 'X-ABDATE' || /anniversary/i.test(cust ?? '')) c.anniversary ||= dateValue(plain(v), l);
          break;
        case 'URL':
          if (plain(v)) c.sites.push({ label: labelOf(l, cust, 'Website'), value: plain(v) });
          break;
        case 'NOTE':
          c.note = [c.note, plain(v)].filter(Boolean).join('\n');
          break;
        case 'CATEGORIES':
          c.groups.push(...splitAt(v, ',').map(plain).filter((x) => x && !c.groups.includes(x)));
          break;
        case 'X-ANDROID-CUSTOM': {
          const p = splitAt(v, ';');
          if (/nickname/.test(p[0])) c.nick ||= plain(p[1] ?? '');
          else if (/contact_event/.test(p[0]) && p[2] === '1') c.anniversary ||= dateValue(plain(p[1] ?? ''), l);
          break;
        }
      }
    }
    c.name = fn || joined([c.prefix, c.first, c.middle, c.last, c.suffix]);
    if (!c.first && !c.last && fn) {
      const w = fn.split(/\s+/);
      c.first = w[0];
      c.last = w.length > 1 ? w[w.length - 1] : '';
      c.middle = w.slice(1, -1).join(' ');
    }
    c.name ||= c.company || c.nick;
    if (!c.name && !c.phones.length && !c.emails.length) return void bad++;
    contacts.push(c);
  }
  return { contacts, bad, versions: [...versions] };
}
export const empty = (file = 0, from = 0): Contact => ({ name: '', prefix: '', first: '', middle: '', last: '', suffix: '', nick: '', phones: [], emails: [], company: '', department: '', title: '', addresses: [], birthday: '', anniversary: '', sites: [], note: '', groups: [], photo: false, also: [], file, from, to: from });

// ---------------------------------------------------------------------------
// Doubles
// ---------------------------------------------------------------------------
/** Groups of contacts that share a number; with `named` only when the name is the same too. */
export function doubles(list: Contact[], named: boolean): number[][] {
  const root = list.map((_, i) => i);
  const find = (i: number): number => {
    while (root[i] !== i) i = root[i] = root[root[i]];
    return i;
  };
  const seen = new Map<string, number>();
  const norm = (s: string) => s.toLowerCase().replace(/[\s.,_-]+/g, '');
  list.forEach((c, i) => {
    const keys = [...new Set(c.phones.map((p) => phoneKey(p.value)))].filter((k) => k.replace('+', '').length >= 7);
    if (!keys.length) c.emails.forEach((e) => keys.push('@' + e.value.toLowerCase()));
    for (const k of keys) {
      const key = named ? `${k}|${norm(c.name)}` : k;
      const o = seen.get(key);
      if (o === undefined) seen.set(key, i);
      else root[find(i)] = find(o);
    }
  });
  const groups = new Map<number, number[]>();
  list.forEach((_, i) => {
    const r = find(i);
    groups.set(r, [...(groups.get(r) ?? []), i]);
  });
  return [...groups.values()].filter((g) => g.length > 1);
}
const weight = (c: Contact) => c.phones.length * 3 + c.emails.length * 3 + (c.photo ? 2 : 0) + [c.company, c.title, c.birthday, c.note, c.last, c.nick].filter(Boolean).length + c.addresses.length * 2 + Math.min(c.name.length, 30) / 40;
/** The fullest contact of a group, with the numbers, mails and other names of the rest added. */
export function join(group: Contact[]): Contact {
  const [best, ...rest] = [...group].sort((a, b) => weight(b) - weight(a));
  const c: Contact = { ...best, phones: [...best.phones], emails: [...best.emails], addresses: [...best.addresses], sites: [...best.sites], groups: [...best.groups], also: [...best.also] };
  for (const o of rest) {
    for (const p of o.phones) if (!c.phones.some((x) => phoneKey(x.value) === phoneKey(p.value))) c.phones.push(p);
    for (const p of o.emails) if (!c.emails.some((x) => x.value.toLowerCase() === p.value.toLowerCase())) c.emails.push(p);
    for (const p of o.addresses) if (!c.addresses.some((x) => x.value === p.value)) c.addresses.push(p);
    for (const p of o.sites) if (!c.sites.some((x) => x.value === p.value)) c.sites.push(p);
    for (const g of o.groups) if (!c.groups.includes(g)) c.groups.push(g);
    for (const k of ['company', 'department', 'title', 'birthday', 'anniversary', 'nick'] as const) c[k] ||= o[k];
    if (o.note && !c.note.includes(o.note)) c.note = [c.note, o.note].filter(Boolean).join('\n');
    for (const n of [o.name, ...o.also]) if (n && n !== c.name && !c.also.includes(n)) c.also.push(n);
  }
  return c;
}
/** The same number twice in one contact, as some apps write it. */
export function onceEach(c: Contact): Contact {
  const once = <T>(l: T[], key: (x: T) => string) => l.filter((x, i) => l.findIndex((y) => key(y) === key(x)) === i);
  return { ...c, phones: once(c.phones, (p) => phoneKey(p.value)), emails: once(c.emails, (e) => e.value.toLowerCase()) };
}

// ---------------------------------------------------------------------------
// Writing
// ---------------------------------------------------------------------------
const escV = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const utf8 = new TextEncoder();
/** Lines of at most 75 bytes, never cut inside a letter. */
function fold(s: string): string {
  if (s.length < 25 || utf8.encode(s).length <= 75) return s;
  let out = '';
  let n = 0;
  for (const c of s) {
    const b = utf8.encode(c).length;
    if (n + b > 74) {
      out += '\r\n ';
      n = 1;
    }
    out += c;
    n += b;
  }
  return out;
}
/** Old phones: every byte outside plain letters as =XX, lines ended with = when long. */
function qp(s: string): string {
  let out = '';
  let n = 30;
  for (const b of utf8.encode(s.replace(/\r?\n/g, '\r\n'))) {
    const c = (b >= 33 && b <= 60) || (b >= 62 && b <= 126) || b === 32 ? String.fromCharCode(b) : '=' + b.toString(16).toUpperCase().padStart(2, '0');
    if (n + c.length > 73) {
      out += '=\r\n';
      n = 0;
    }
    out += c;
    n += c.length;
  }
  return out;
}
const TYPES: Record<string, string> = { Mobile: 'CELL', Home: 'HOME', Work: 'WORK', Other: 'OTHER', WhatsApp: 'CELL' };
export function writeVcf(c: Contact, version: '3.0' | '2.1'): string {
  const old = version === '2.1';
  const out = ['BEGIN:VCARD', `VERSION:${version}`];
  const add = (name: string, value: string[], sep = ';') => {
    if (!value.some((v) => v)) return;
    if (!old) return out.push(fold(`${name}:${value.map(escV).join(sep)}`));
    const v = value.map((x) => x.replace(/;/g, '\\;')).join(sep);
    // eslint-disable-next-line no-control-regex
    out.push(/^[\x20-\x7e]*$/.test(v) ? `${name}:${v}` : `${name};CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:${qp(v)}`);
  };
  const type = (label: string, extra = '') => {
    const t = [TYPES[label] ?? 'OTHER', extra].filter(Boolean);
    return old ? t.map((x) => ';' + x).join('') : `;TYPE=${t.join(',')}`;
  };
  add('N', [c.last, c.first, c.middle, c.prefix, c.suffix]);
  if (!c.last && !c.first) out.push('N:;;;;');
  add('FN', [c.name]);
  if (c.nick) add(old ? 'X-NICKNAME' : 'NICKNAME', [c.nick]);
  for (const p of c.phones) out.push(`TEL${type(p.label, old ? '' : p.label === 'Mobile' ? 'VOICE' : '')}:${p.value}`);
  for (const p of c.emails) out.push(fold(`EMAIL${old ? ';INTERNET' : ';TYPE=INTERNET'}:${p.value}`));
  if (c.company || c.department) add('ORG', c.department ? [c.company, c.department] : [c.company]);
  if (c.title) add('TITLE', [c.title]);
  for (const a of c.addresses) add(`ADR${type(a.label)}`, [a.box, a.extra, a.street, a.city, a.region, a.code, a.country]);
  if (c.birthday) out.push(`BDAY:${c.birthday}`);
  for (const s of c.sites) add('URL', [s.value]);
  if (c.note) add('NOTE', [c.note]);
  if (c.groups.length && !old) add('CATEGORIES', c.groups, ',');
  out.push('END:VCARD');
  return out.join('\r\n') + '\r\n';
}
/** The card as it stood in the file, with numbers and mails of its doubles added before the end. */
export function patchCard(raw: string, c: Contact, original: Contact): string {
  const had = new Set(original.phones.map((p) => phoneKey(p.value)));
  const old = /VERSION:\s*2\.1/i.test(raw);
  const more = [
    ...c.phones.filter((p) => !had.has(phoneKey(p.value))).map((p) => `TEL${old ? ';' : ';TYPE='}${TYPES[p.label] ?? 'OTHER'}:${p.value}`),
    ...c.emails.filter((e) => !original.emails.some((x) => x.value.toLowerCase() === e.value.toLowerCase())).map((e) => `EMAIL${old ? ';' : ';TYPE='}INTERNET:${e.value}`),
  ];
  const body = raw.replace(/\s*$/, '\r\n');
  if (!more.length) return /END:\s*VCARD\s*$/i.test(body) ? body : body + 'END:VCARD\r\n';
  return /END:\s*VCARD\s*$/i.test(body) ? body.replace(/END:\s*VCARD\s*$/i, () => more.join('\r\n') + '\r\nEND:VCARD\r\n') : body + more.join('\r\n') + '\r\nEND:VCARD\r\n';
}
