/** Citation formatting shared by the citation generator and the bibliography formatter. */
export type Style = 'apa' | 'mla' | 'chicago' | 'harvard';
/** 'chapter' (part of a book or proceedings) only comes from BibTeX. */
export type Kind = 'book' | 'web' | 'journal' | 'chapter';
export interface Source {
  kind: Kind; authors: string; title: string; year: string; month: string; day: string;
  publisher: string; place: string; edition: string; container: string; volume: string; issue: string; pages: string; doi: string; url: string; accessed: string;
}
export const EMPTY: Source = { kind: 'book', authors: '', title: '', year: '', month: '', day: '', publisher: '', place: '', edition: '', container: '', volume: '', issue: '', pages: '', doi: '', url: '', accessed: '' };
export interface Run { t: string; i?: boolean }
export const STYLES: { value: Style; label: string }[] = [{ value: 'apa', label: 'APA 7' }, { value: 'mla', label: 'MLA 9' }, { value: 'chicago', label: 'Chicago' }, { value: 'harvard', label: 'Harvard' }];
export const LIST_TITLE: Record<Style, string> = { apa: 'References', mla: 'Works Cited', chicago: 'Bibliography', harvard: 'Reference list' };
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MLA_M = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];

interface Name { last: string; first: string; org?: boolean; suf?: string }
const SUFFIX = /^(jr|sr|ii|iii|iv)\.?$/i;
const suffix = (s: string) => (/^(jr|sr)/i.test(s) ? s[0].toUpperCase() + 'r.' : s.replace('.', '').toUpperCase());
/** "E.B." becomes "E. B." */
const spaced = (f: string) => f.replace(/\.(?=\p{L})/gu, '. ');
const PARTICLES = /^(van|von|de|der|den|del|della|di|da|dos|du|la|le|ter|ten|bin|ibn|al)$/i;
export function parseAuthors(s: string): Name[] {
  return s.split(/\n|;/).map((x) => x.trim()).filter(Boolean).map((a): Name => {
    const org = /^\{(.+)\}$/.exec(a);
    if (org) return { last: org[1].trim(), first: '', org: true };
    if (a.includes(',')) {
      const f = a.split(',').map((x) => x.trim()).filter(Boolean), k = f.findIndex((x, i) => i > 0 && SUFFIX.test(x)), suf = k > 0 ? suffix(f.splice(k, 1)[0]) : undefined;
      if (f.length > 1) return { last: f[0], first: spaced(f.slice(1).join(', ')), suf };
      a = f[0] ?? a;
      if (suf) a += ' ' + suf;
    }
    const w = a.split(/\s+/), suf = w.length > 2 && SUFFIX.test(w[w.length - 1]) ? suffix(w.pop()!) : undefined;
    if (w.length === 1) return { last: a, first: '', org: true };
    let k = w.length - 1;
    while (k > 1 && PARTICLES.test(w[k - 1])) k--;
    return { last: w.slice(k).join(' '), first: spaced(w.slice(0, k).join(' ')), suf };
  });
}
const initials = (f: string, gap: string) => f.split(/\s+/).filter(Boolean).map((w) => w.split('-').filter(Boolean).map((p) => (/^[A-Z]\.([A-Z]\.)+$/i.test(p) ? p.toUpperCase().replace(/\.(?=.)/g, '.' + gap) : [...p][0].toUpperCase() + '.')).join('-')).join(gap);
const dot = (s: string) => (/[.!?]$/.test(s) ? s : s + '.');
const ordinal = (s: string) => {
  const n = Number(s);
  if (!Number.isInteger(n) || n < 1) return s.replace(/\s*(ed\.?|edn\.?|edition)$/i, '').trim();
  const v = n % 100, e = v >= 11 && v <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return n + e;
};
const edition = (s: string) => { const t = s.trim(); return !t || t === '1' || /^(1st|first)\b/i.test(t) ? '' : ordinal(t); };
const dash = (p: string) => p.trim().replace(/^pp?\.\s*/i, '').replace(/\s*[-–—]+\s*/g, '–');
export const doiUrl = (d: string) => { const x = d.trim().replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, ''); return x ? 'https://doi.org/' + x : ''; };
const locator = (s: Source) => doiUrl(s.doi) || s.url.trim();
function dateOf(s: Source) {
  const m = Number(s.month);
  return { y: s.year.trim(), m: Number.isInteger(m) && m >= 1 && m <= 12 ? m : 0, d: Number(s.day) >= 1 && Number(s.day) <= 31 ? Number(s.day) : 0 };
}
function accessed(s: Source, style: Style) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.accessed);
  if (!m) return '';
  const mo = +m[2] - 1, d = +m[3];
  if (style === 'mla') return `${d} ${MLA_M[mo]} ${m[1]}`;
  if (style === 'harvard') return `${d} ${MONTHS[mo]} ${m[1]}`;
  return `${MONTHS[mo]} ${d}, ${m[1]}`;
}
const full = (n: Name) => (n.first ? `${n.first} ${n.last}` : n.last) + (n.suf ? ` ${n.suf}` : '');
const inverted = (n: Name) => (n.first ? `${n.last}, ${n.first}` : n.last) + (n.suf ? `, ${n.suf}` : '');
const OTHERS = 'others';

function authorText(names: Name[], style: Style): string {
  // BibTeX "and others": the full list is not known
  if (names.length > 1 && names[names.length - 1].last === OTHERS && !names[names.length - 1].first) {
    const known = names.slice(0, -1);
    if (style === 'mla') return `${inverted(known[0])}, et al.`;
    if (style === 'chicago') return known.map((n, i) => (i ? full(n) : inverted(n))).join(', ') + ', et al.';
    return known.map((n) => authorText([n], style)).slice(0, style === 'apa' ? 19 : 1).join(', ') + (style === 'apa' ? ', et al.' : ' et al.');
  }
  const k = names.length;
  if (!k) return '';
  if (style === 'apa') {
    const f = names.map((n) => (n.first ? `${n.last}, ${initials(n.first, ' ')}` : n.last) + (n.suf ? `, ${n.suf}` : ''));
    if (k === 1) return f[0];
    if (k > 20) return f.slice(0, 19).join(', ') + ', . . . ' + f[k - 1];
    return f.slice(0, -1).join(', ') + ', & ' + f[k - 1];
  }
  if (style === 'mla') {
    if (k === 1) return inverted(names[0]);
    if (k === 2) return `${inverted(names[0])}, and ${full(names[1])}`;
    return `${inverted(names[0])}, et al.`;
  }
  if (style === 'chicago') {
    const f = names.map((n, i) => (i ? full(n) : inverted(n)));
    if (k === 1) return f[0];
    if (k > 10) return f.slice(0, 7).join(', ') + ', et al.';
    return f.slice(0, -1).join(', ') + ', and ' + f[k - 1];
  }
  const f = names.map((n) => (n.first ? `${n.last}${n.suf ? ' ' + n.suf.replace('.', '') : ''}, ${initials(n.first, '')}` : n.last));
  if (k === 1) return f[0];
  if (k > 3) return f[0] + ' et al.';
  return f.slice(0, -1).join(', ') + ' and ' + f[k - 1];
}

/** Join runs and tidy doubled punctuation. */
function tidy(runs: Run[]): Run[] {
  const out: Run[] = [];
  for (const r of runs) {
    if (!r.t) continue;
    const prev = out[out.length - 1];
    let t = r.t;
    if (prev && t.startsWith('.')) { prev.t = prev.t.trimEnd(); if (/[.!?]”?$/.test(prev.t)) t = t.slice(1); }
    t = t.replace(/ {2,}/g, ' ');
    if (prev && prev.t.endsWith(' ')) t = t.replace(/^ +/, '');
    if (!t) continue;
    if (prev && !!prev.i === !!r.i) prev.t += t;
    else out.push({ t, i: r.i });
  }
  return out;
}
export const plain = (r: Run[]) => r.map((x) => x.t).join('');

export function cite(s0: Source, style: Style): Run[] {
  const s = Object.fromEntries(Object.entries(s0).map(([k, v]) => [k, String(v ?? '').trim()])) as unknown as Source;
  s.authors = s0.authors;
  const names = parseAuthors(s.authors), dt = dateOf(s), loc = locator(s), ed = edition(s.edition), pg = dash(s.pages);
  const title = s.title || 'Untitled', noOwnStop = title.replace(/\.$/, '');
  const sameSite = !!s.container && names.length === 1 && !names[0].first && names[0].last.toLowerCase() === s.container.toLowerCase();
  // MLA 9: a group that is both author and publisher is only named as the publisher
  const au = style === 'mla' && s.kind === 'web' && sameSite ? '' : authorText(names, style);
  const R: Run[] = [];
  const p = (t: string, i = false) => R.push({ t, i });
  if (style === 'apa') {
    let date = dt.y || 'n.d.';
    if (s.kind === 'web' && dt.y && dt.m) date += `, ${MONTHS[dt.m - 1]}${dt.d ? ' ' + dt.d : ''}`;
    const ital = s.kind !== 'journal' && s.kind !== 'chapter';
    const edt = s.kind === 'book' && ed ? ` (${ed} ed.)` : '';
    if (au) { p(`${dot(au)} (${date}). `); p(noOwnStop, ital); p(edt + '. '); }
    else { p(noOwnStop, ital); p(`${edt}${/[!?]$/.test(noOwnStop) && !edt ? '' : '.'} (${date}). `); }
    if (s.kind === 'chapter' && s.container) { p('In '); p(s.container, true); const x = [ed && `${ed} ed.`, pg && `${/[–,]/.test(pg) ? 'pp.' : 'p.'} ${pg}`].filter(Boolean).join(', '); p(`${x ? ` (${x})` : ''}. `); }
    if ((s.kind === 'book' || s.kind === 'chapter') && s.publisher) p(dot(s.publisher) + ' ');
    if (s.kind === 'web' && s.container && !sameSite) p(dot(s.container) + ' ');
    if (s.kind === 'journal') {
      p(s.container, true);
      if (s.volume) { p(', '); p(s.volume, true); }
      if (s.issue) p(s.volume ? `(${s.issue})` : `, (${s.issue})`);
      if (pg) p(`, ${pg}`);
      p('. ');
    }
    p(loc);
  } else if (style === 'mla') {
    if (au) p(dot(au) + ' ');
    if (s.kind === 'book') {
      p(noOwnStop, true); p('. ');
      p([ed && `${ed} ed.`, s.publisher, dt.y].filter(Boolean).join(', '));
      p(loc ? `${ed || s.publisher || dt.y ? ', ' : ''}${loc}.` : '.');
    } else {
      p(`“${dot(title)}” `); p(s.container, true);
      const bits: string[] = [];
      if (s.kind === 'journal') {
        if (s.volume) bits.push(`vol. ${s.volume}`);
        if (s.issue) bits.push(`no. ${s.issue}`);
        if (dt.y) bits.push(dt.y);
        if (pg) bits.push(`${/[–,]/.test(pg) ? 'pp.' : 'p.'} ${pg}`);
      } else if (s.kind === 'chapter') {
        if (ed) bits.push(`${ed} ed.`);
        if (s.publisher) bits.push(s.publisher);
        if (dt.y) bits.push(dt.y);
        if (pg) bits.push(`${/[–,]/.test(pg) ? 'pp.' : 'p.'} ${pg}`);
      } else {
        if (s.publisher && s.publisher.toLowerCase() !== s.container.toLowerCase()) bits.push(s.publisher);
        if (dt.y) bits.push(`${dt.m ? (dt.d ? dt.d + ' ' : '') + MLA_M[dt.m - 1] + ' ' : ''}${dt.y}`);
      }
      if (loc) bits.push(loc);
      p((s.container && bits.length ? ', ' : '') + bits.join(', ') + '.');
      const ac = accessed(s, style);
      if (s.kind === 'web' && ac) p(` Accessed ${ac}.`);
    }
  } else if (style === 'chicago') {
    if (au) p(dot(au) + ' ');
    if (s.kind === 'book') {
      p(noOwnStop, true); p('. ');
      if (ed) p(`${ed} ed. `);
      const pub = [s.place, s.publisher].filter(Boolean).join(': ');
      p([pub, dt.y || 'n.d.'].filter(Boolean).join(', ') + '.');
      if (loc) p(` ${loc}.`);
    } else if (s.kind === 'chapter') {
      p(`“${dot(title)}” `);
      if (s.container) { p('In '); p(s.container, true); p(`${ed ? `, ${ed} ed.` : ''}${pg ? `, ${pg}` : ''}. `); }
      p([[s.place, s.publisher].filter(Boolean).join(': '), dt.y || 'n.d.'].filter(Boolean).join(', ') + '.');
      if (loc) p(` ${loc}.`);
    } else if (s.kind === 'journal') {
      p(`“${dot(title)}” `); p(s.container, true);
      let t = s.volume ? ' ' + s.volume : '';
      if (s.issue) t += `, no. ${s.issue}`;
      if (dt.y) t += ` (${dt.y})`;
      if (pg) t += `: ${pg}`;
      p(t + '.');
      if (loc) p(` ${loc}.`);
    } else {
      p(`“${dot(title)}” `);
      if (s.container && !sameSite) p(dot(s.container) + ' ');
      const ac = accessed(s, style);
      if (dt.y) p(`${dt.m ? MONTHS[dt.m - 1] + (dt.d ? ` ${dt.d}, ` : ' ') : ''}${dt.y}. `);
      else if (ac) p(`Accessed ${ac}. `);
      if (loc) p(`${loc}.`);
    }
  } else {
    const y = `(${dt.y || 'no date'})`;
    if (s.kind === 'journal') {
      if (au) p(`${au} ${y} ‘${title}’, `); else p(`‘${title}’ ${y} `);
      p(s.container, true);
      if (s.volume) p(`, ${s.volume}`);
      if (s.issue) p(s.volume ? `(${s.issue})` : `, (${s.issue})`);
      if (pg) p(`, ${/[–,]/.test(pg) ? 'pp.' : 'p.'} ${pg}`);
      p('.');
    } else if (s.kind === 'chapter') {
      if (au) p(`${au} ${y} ‘${title}’`); else p(`‘${title}’ ${y}`);
      if (s.container) { p(', in '); p(s.container, true); }
      p('. ');
      if (ed) p(`${ed} edn. `);
      const pub = [s.place, s.publisher].filter(Boolean).join(': '), pp = pg && `${/[–,]/.test(pg) ? 'pp.' : 'p.'} ${pg}`;
      if (pub || pp) p([pub, pp].filter(Boolean).join(', ') + '.');
    } else {
      if (au) { p(`${au} ${y} `); p(noOwnStop, true); } else { p(noOwnStop, true); p(` ${y}`); }
      p('. ');
      if (s.kind === 'book') {
        if (ed) p(`${ed} edn. `);
        const pub = [s.place, s.publisher].filter(Boolean).join(': ');
        if (pub) p(dot(pub));
      } else if (s.container && !sameSite) p(dot(s.container));
    }
    if (loc) {
      const ac = accessed(s, style);
      p(` Available at: ${loc}${ac && !s.doi ? ` (Accessed: ${ac})` : ''}.`);
    }
  }
  const out = tidy(R);
  if (out.length) { out[0].t = out[0].t.trimStart(); out[out.length - 1].t = out[out.length - 1].t.trimEnd(); }
  return out;
}

/** In-text citation, or a shortened footnote for Chicago. */
export function inText(s: Source, style: Style): string {
  let n = parseAuthors(s.authors);
  if (style === 'mla' && s.kind === 'web' && n.length === 1 && !n[0].first && n[0].last.toLowerCase() === s.container.trim().toLowerCase()) n = [];
  if (n.length > 1 && n[n.length - 1].last === OTHERS) n = [...n.slice(0, -1), n[0], n[0], n[0]];
  const y = s.year.trim(), title = (s.title.trim() || 'Untitled').replace(/\.$/, '');
  const short = title.split(':')[0].split(/\s+/).slice(0, 4).join(' ').replace(/[\s,;–—-]+$/, '');
  const quoted = s.kind === 'book' || (s.kind === 'web' && (style === 'apa' || style === 'harvard')) ? short : `“${short}”`;
  const l = n.map((x) => x.last);
  const and = style === 'apa' ? ' & ' : ' and ';
  let who: string;
  if (!n.length) who = quoted;
  else if (n.length === 1) who = l[0];
  else if (n.length === 2) who = l[0] + and + l[1];
  else if (n.length === 3 && (style === 'harvard' || style === 'chicago')) who = `${l[0]}, ${l[1]}${style === 'chicago' ? ',' : ''} and ${l[2]}`;
  else who = `${l[0]} et al.`;
  if (style === 'mla') return `(${who}${s.kind === 'web' ? '' : ' 12'})`;
  if (style === 'chicago') {
    const web = s.kind === 'web', end = web ? '.' : ',', q = s.kind === 'book' ? short + end : `“${/[!?]$/.test(short) ? short : short + end}”`;
    return `${n.length ? who + ', ' : ''}${q}${web ? '' : ' 12.'}`;
  }
  return `(${who}, ${y || (style === 'apa' ? 'n.d.' : 'no date')})`;
}

/** Sort key: letter by letter, ignoring a leading A / An / The. */
export const sortKey = (t: string) => t.replace(/^[\s“”‘’"'*_([]+/, '').replace(/^(a|an|the)\s+/i, '').toLocaleLowerCase();

const TEX: Record<string, string> = { "'": '\u0301', '`': '\u0300', '^': '\u0302', '"': '\u0308', '~': '\u0303', c: '\u0327', v: '\u030c', '=': '\u0304' };
const TEXCH: Record<string, string> = { ss: 'ß', o: 'ø', O: 'Ø', aa: 'å', AA: 'Å', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', l: 'ł', L: 'Ł' };
const untex = (s: string) => s.replace(/\\(ss|aa|AA|ae|AE|oe|OE|o|O|l|L)(?![a-zA-Z])(\{\}|\s+)?/g, (_, a) => TEXCH[a]).replace(/\\(?:emph|textit|textbf|url)\s*\{([^{}]*)\}/g, '$1').replace(/\\(['`^"~=]|[cv](?=[\s{]))\s*\{?\\?([a-zA-Z])\}?/g, (_, a, b) => (b + (TEX[a] ?? '')).normalize('NFC')).replace(/\\&/g, '&').replace(/\\([%$#_{}])/g, '$1').replace(/~/g, ' ').replace(/\s+/g, ' ').trim();
/** Read BibTeX entries. Unknown types become web pages when they have a URL, else books. */
export function parseBibtex(text: string): Source[] {
  const out: Source[] = [];
  const re = /@(\w+)\s*\{\s*([^,\s]*)\s*,/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (/^(comment|string|preamble)$/i.test(m[1])) continue;
    let i = re.lastIndex;
    const f: Record<string, string> = {};
    for (;;) {
      const km = /^[\s,]*([\w-]+)\s*=\s*/.exec(text.slice(i, i + 400));
      if (!km) break;
      i += km[0].length;
      let v = '';
      if (text[i] === '{') { let d = 0; const st = i + 1; for (; i < text.length; i++) { if (text[i] === '{' && text[i - 1] !== '\\') d++; else if (text[i] === '}' && text[i - 1] !== '\\' && --d === 0) break; } v = text.slice(st, i++); }
      else if (text[i] === '"') { let d = 0; const st = ++i; for (; i < text.length; i++) { if (text[i] === '{') d++; else if (text[i] === '}') d--; else if (text[i] === '"' && d <= 0 && text[i - 1] !== '\\') break; } v = text.slice(st, i++); }
      else { const st = i; while (i < text.length && !/[,}\s]/.test(text[i])) i++; v = text.slice(st, i); }
      f[km[1].toLowerCase()] = v;
    }
    re.lastIndex = Math.max(re.lastIndex, i);
    const c = (k: string) => untex(f[k] ?? '').replace(/[{}]/g, '');
    const type = m[1].toLowerCase(), link = c('url') || /https?:\/\/[^\s{}]+/.exec(f.howpublished ?? '')?.[0] || '';
    const kind: Kind = type === 'article' || f.journal || f.journaltitle ? 'journal' : /^in(proceedings|collection|book)$|^conference$/.test(type) && f.booktitle ? 'chapter' : /^(online|misc|electronic|www)$/.test(type) && link ? 'web' : 'book';
    const mi = [...MONTHS].findIndex((x) => c('month').toLowerCase().slice(0, 3) === x.toLowerCase().slice(0, 3));
    const dm = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(c('date'));
    out.push({
      ...EMPTY, kind,
      authors: untex(f.author ?? f.editor ?? '').split(/\s+and\s+/).map((a) => (/^\{.*\}$/.test(a) ? a : a.replace(/[{}]/g, ''))).join('\n'),
      title: c('title').replace(/\s*---\s*/g, '—').replace(/--/g, '–'), year: c('year') || dm?.[1] || '', month: mi >= 0 ? String(mi + 1) : /^\d+$/.test(c('month')) ? c('month') : dm?.[2] ? String(+dm[2]) : '', day: dm?.[3] ? String(+dm[3]) : '',
      publisher: c('publisher') || c('school') || c('institution') || (kind === 'book' ? c('organization') : ''), place: c('address') || c('location'), edition: c('edition'),
      container: c('journal') || c('journaltitle') || c('booktitle') || (kind === 'web' ? c('organization') || c('howpublished').replace(/^https?:.*$/, '') : ''),
      volume: c('volume'), issue: c('number') || c('issue'), pages: c('pages').replace(/--+/g, '-'), doi: c('doi'), url: link, accessed: c('urldate'),
    });
  }
  return out;
}
