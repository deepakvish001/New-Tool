/** Rent agreement maker: a draft agreement for a home or a shop, in English or Hindi. */
import type { ToolMount } from '../types';
import { defaultsOf, renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import { h, stack, panel, button, textarea, field, segmented, setChildren, notice, persisted, debounce } from '../../lib/ui';
import { isoToday, safeName, type Doc } from './_docs-studio';
import { drawFlow, flowText, lineH, paginate, space, tw, wrap, type Flow, type Font, type Surf, type Txt } from './_docs-draw';
import type { Lang } from './_papers-letters';
import { agreement, parseTerms, rentSample, type Agreement, type R } from './_papers-rent';
import { group, jump, looks, paperStyle, rebuild, result, rowsEditor, wordFile, type Paper, type WPara } from './_papers-shell';

interface State {
  lang: Lang;
  v: R;
  /** Terms the user has rewritten, per language. */
  own: Partial<Record<Lang, string>>;
  page: OptionValues;
  tpl: string;
  /** Day of the last change. */
  day?: string;
}
const REL = [{ value: 'son', label: 'Son of' }, { value: 'daughter', label: 'Daughter of' }, { value: 'wife', label: 'Wife of' }, { value: 'none', label: 'Leave out' }];
const IDS = [{ value: 'none', label: 'Leave out' }, { value: 'aadhaar', label: 'Aadhaar' }, { value: 'pan', label: 'PAN' }, { value: 'voter', label: 'Voter ID' }, { value: 'dl', label: 'Driving licence' }, { value: 'passport', label: 'Passport' }];
const PAYS = [{ value: 'tenant', label: 'Tenant' }, { value: 'landlord', label: 'Landlord' }, { value: 'incl', label: 'Included in the rent' }, { value: 'none', label: 'Leave out' }];
const person = (p: 'l' | 't'): OptionSpec[] => [
  { key: p + 'Name', label: 'Full name', type: 'text', width: 'lg' },
  { key: p + 'Rel', label: 'Relation', type: 'select', options: REL, default: 'son' },
  { key: p + 'Of', label: 'Name of father or husband', type: 'text', width: 'lg', showIf: (v) => v[p + 'Rel'] !== 'none' },
  { key: p + 'Addr', label: 'Home address', type: 'textarea', rows: 2, width: 'full' },
  { key: p + 'Phone', label: 'Mobile number (optional)', type: 'text' },
  { key: p + 'Id', label: 'ID proof', type: 'select', options: IDS, default: 'none' },
  { key: p + 'Id4', label: 'Last 4 characters of the ID', type: 'text', showIf: (v) => v[p + 'Id'] !== 'none', hint: 'Only these are printed. Never write the full number.' },
];
const PROP: OptionSpec[] = [
  { key: 'use', label: 'What is rented?', type: 'segmented', options: [{ value: 'home', label: 'Home' }, { value: 'shop', label: 'Shop' }], default: 'home' },
  { key: 'biz', label: 'Business in the shop', type: 'text', showIf: (v) => v.use === 'shop' },
  { key: 'prop', label: 'Full address of the property', type: 'textarea', rows: 2, width: 'full' },
  { key: 'rooms', label: 'What belongs to it (optional)', type: 'textarea', rows: 2, width: 'full', placeholder: '2 bedrooms, hall, kitchen, 2 bathrooms' },
  { key: 'city', label: 'City of the agreement', type: 'text' },
  { key: 'date', label: 'Date of the agreement', type: 'date', default: isoToday() },
];
const MONEY: OptionSpec[] = [
  { key: 'rent', label: 'Rent per month in rupees', type: 'number', min: 1 },
  { key: 'due', label: 'Rent is due by day', type: 'number', min: 1, max: 31, step: 1, default: 5 },
  { key: 'mode', label: 'Paid by', type: 'select', options: [{ value: 'bank', label: 'Bank transfer' }, { value: 'upi', label: 'UPI' }, { value: 'cash', label: 'Cash' }, { value: 'cheque', label: 'Cheque' }, { value: 'any', label: 'Cash or bank' }], default: 'bank' },
  { key: 'hasDep', label: 'There is a security deposit', type: 'checkbox', default: true, width: 'full' },
  { key: 'dep', label: 'Deposit in rupees', type: 'number', min: 1, showIf: (v) => v.hasDep },
  { key: 'back', label: 'Returned within (days)', type: 'number', min: 0, step: 1, default: 15, showIf: (v) => v.hasDep },
  { key: 'up', label: 'Increase of rent (%)', type: 'number', min: 0, max: 100, default: 5, hint: 'On renewal, or every 12 months for a longer period. 0 leaves it out.' },
];
const TIME: OptionSpec[] = [
  { key: 'start', label: 'First day', type: 'date' },
  { key: 'months', label: 'Months', type: 'number', min: 1, max: 360, step: 1, default: 11 },
  { key: 'notice', label: 'Notice (months)', type: 'number', min: 0, max: 24, step: 1, default: 1 },
  { key: 'lock', label: 'Lock-in (months)', type: 'number', min: 0, step: 1, default: 0, hint: 'No one can end the agreement in this time. 0 leaves it out.' },
];
const COSTS: OptionSpec[] = [
  { key: 'elec', label: 'Electricity', type: 'select', options: PAYS, default: 'tenant' },
  { key: 'water', label: 'Water', type: 'select', options: PAYS, default: 'tenant' },
  { key: 'maint', label: 'Maintenance', type: 'select', options: PAYS, default: 'landlord' },
  { key: 'tax', label: 'Property tax', type: 'select', options: PAYS, default: 'landlord' },
  { key: 'small', label: 'Small repairs', type: 'select', options: PAYS.slice(0, 2), default: 'tenant' },
  { key: 'cost', label: 'Stamp and registration', type: 'select', options: [{ value: 'both', label: 'Shared equally' }, ...PAYS.slice(0, 2)], default: 'both' },
  { key: 'meter', label: 'Electricity meter reading (optional)', type: 'text' },
  { key: 'verify', label: 'Tenant gives papers for police verification', type: 'checkbox', default: true, width: 'full' },
  { key: 'extra', label: 'Further terms, one per line (optional)', type: 'textarea', rows: 3, width: 'full', placeholder: 'Parking: One covered parking place is included' },
];
const WIT: OptionSpec[] = [
  { key: 'w1', label: 'First witness, name and address', type: 'text', width: 'full' },
  { key: 'w2', label: 'Second witness, name and address', type: 'text', width: 'full' },
];
const PAGE: OptionSpec[] = [
  { key: 'top', label: 'Free space on top of page 1', type: 'select', options: [{ value: '0', label: 'None' }, { value: '60', label: '6 cm' }, { value: '100', label: '10 cm' }, { value: '130', label: '13 cm' }, { value: '160', label: '16 cm' }], default: '0', hint: 'For printing on stamp paper or under an e-stamp. Measure your paper first.' },
  { key: 'paper', label: 'Paper', type: 'select', options: [{ value: 'a4', label: 'A4' }, { value: 'legal', label: 'Legal' }], default: 'a4' },
  { key: 'font', label: 'Letters', type: 'select', options: [{ value: 'serif', label: 'Book style' }, { value: 'sans', label: 'Plain' }], default: 'serif' },
  { key: 'size', label: 'Text size', type: 'range', min: 9.5, max: 14, step: 0.5, default: 11.5, unit: ' pt' },
  { key: 'initials', label: 'Place for both signatures at the bottom of every page', type: 'checkbox', default: true, width: 'full' },
];
const ALL = [...person('l'), ...person('t'), ...PROP, ...MONEY, ...TIME, ...COSTS, ...WIT];
const SIZES: Record<string, [number, number]> = { a4: [210, 297], legal: [215.9, 355.6] };
const LOOKS = [{ id: 'plain', label: 'Plain' }, { id: 'frame', label: 'Double frame' }, { id: 'line', label: 'Margin line' }];
const INK = '#17171c';
const GREY = '#5c5c66';

// ---------------------------------------------------------------------------
export function rentDoc(A: Agreement, terms: string, v: R, p: OptionValues & { tpl: string }): Doc {
  const hi = v.lang === 'hi';
  const [W, H] = SIZES[p.paper] ?? SIZES.a4;
  const left = p.tpl === 'line' ? 31 : 24;
  const w = W - left - 21;
  const free = Number(p.top) || 0;
  const foot = p.initials ? 30 : 19;
  const S = A.signs;
  const lay = (tight: number) => {
    const z = Number(p.size) || 11.5;
    const o: Txt = { f: p.font as Font, z, c: INK, lh: (hi ? 1.58 : 1.45) * tight };
    const G = lineH(o);
    const out: Flow[] = [];
    const add = (t: string, e: Txt & { keep?: boolean; x?: number } = {}) => out.push(...flowText(t, w, { ...o, ...e }));
    add(A.title, { b: true, z: z * 1.4, al: 'c', keep: true });
    out.push(space(G * 0.8));
    add(A.intro);
    out.push(space(G * 0.4));
    const num = (n: string, body: Flow[], ind: number) => body.forEach((b, i) => out.push(i ? b : { ...b, d: (s, x, y) => (s.text(n, x, y + G * 0.76, o), b.d?.(s, x, y)) }));
    const ind = Math.max(8, tw('00. ', o) + 1);
    A.parties.forEach((t, i) => (num(`${i + 1}.`, flowText(t, w, { ...o, x: ind }), ind), out.push(space(G * 0.35))));
    out.push(space(G * 0.2));
    add(A.agreed);
    out.push(space(G * 0.5));
    parseTerms(terms).forEach((t, i) => {
      if (t.head) {
        num(`${i + 1}.`, flowText(t.head, w, { ...o, b: true, x: ind, keep: true }), ind);
        // A term of a few lines is not split between two pages.
        const body = flowText(t.text, w, { ...o, x: ind });
        body.forEach((b, j) => out.push(body.length <= 6 && j < body.length - 1 ? { ...b, keep: true } : b));
      } else num(`${i + 1}.`, flowText(t.text, w, { ...o, x: ind }), ind);
      out.push(space(G * 0.45));
    });
    if (A.fittings.rows.length) {
      out.push(space(G * 0.4));
      add(A.fittings.title, { b: true, keep: true });
      out.push({ ...space(G * 0.25), keep: true });
      const cw = [w * 0.5, w * 0.15, w * 0.35];
      const row = (c: string[], head: boolean): Flow => {
        const cells = c.map((x, i) => wrap(x, cw[i] - 5, { ...o, b: head }));
        const rh = Math.max(1, ...cells.map((x) => x.length)) * G + 1.6;
        return { h: rh, keep: head, d: (s, x, y) => {
          let cx = x;
          cells.forEach((lines, i) => {
            s.rect(cx, y, cw[i], rh, { stroke: '#8a8a94', lw: 0.2, ...(head ? { fill: '#f0f0f3' } : {}) });
            lines.forEach((l, j) => s.text(l, cx + 2.5, y + 0.8 + G * j + G * 0.74, { ...o, b: head }));
            cx += cw[i];
          });
        } };
      };
      out.push(row(A.fittings.head, true), ...A.fittings.rows.map((r) => row(r, false)));
    }
    out.push(space(G * 0.8));
    // The closing sentence and both signatures stay on one page.
    flowText(A.end, w, { ...o, keep: true }).forEach((b) => out.push(b));
    const half = w / 2 - 6;
    const line = (s: Surf, x: number, y: number, label: string, value: string, ww: number) => {
      const lw = tw(label + ': ', o);
      s.text(label + ':', x, y, o);
      if (value) s.text(value, x + lw, y, { ...o, max: ww - lw });
      else s.line(x + lw, y + 0.6, x + ww, y + 0.6, GREY, 0.2);
  };
  out.push({ h: 18 + G * 2.4, keep: true, d: (s, x, y) => {
    [[S.landlord, v.lName], [S.tenant, v.tName]].forEach(([role, name], i) => {
      const X = x + i * (half + 12);
      s.line(X, y + 15, X + half, y + 15, GREY, 0.25);
      s.text(`${S.sign} (${role})`, X, y + 15 + G * 0.85, { ...o, b: true, max: half });
      s.text(String(name ?? '').trim(), X, y + 15 + G * 1.85, { ...o, max: half });
    });
  } });
  // Room for the longer of the two addresses.
  const deep = Math.max(1, ...[v.w1, v.w2].map((q) => wrap(String(q ?? '').split(',').slice(1).join(',').trim(), half - tw(S.address + ': ', o), o).length));
  out.push({ h: 10 + G * (3.5 + deep), d: (s, x, y) => {
    [v.w1, v.w2].forEach((q, i) => {
      const X = x + i * (half + 12);
      const [name, ...rest] = String(q ?? '').split(',').map((a) => a.trim()).filter(Boolean);
      s.text(`${S.witness} ${i + 1}`, X, y + G * 0.9, { ...o, b: true });
      line(s, X, y + G + 10, S.sign, '', half);
      line(s, X, y + 10 + G * 2.1, S.name, name ?? '', half);
      const addr = rest.join(', ');
      const lab = tw(S.address + ': ', o);
      s.text(S.address + ':', X, y + 10 + G * 3.2, o);
      if (addr) wrap(addr, half - lab, o).forEach((l, j) => s.text(l, X + lab, y + 10 + G * (3.2 + j), o));
      else s.line(X + lab, y + 10 + G * 3.2 + 0.6, X + half, y + 10 + G * 3.2 + 0.6, GREY, 0.2);
    });
  } });
  return paginate(out, Math.max(22, free + 6), 22, H - foot);
  };
  // Slightly closer lines when that saves a page: the signatures should not stand alone on the last one.
  let pages = lay(1);
  for (const tight of [0.96, 0.92, 0.88]) {
    const q = lay(tight);
    if (q.length < pages.length) {
      pages = q;
      break;
    }
  }
  return {
    w: W, h: H, file: safeName(`rent agreement ${v.tName ?? ''}`, 'rent-agreement'),
    pages: pages.map((pg, i) => (s: Surf) => {
      const y0 = i === 0 && free ? free : 10;
      if (p.tpl === 'frame') {
        s.rect(12, y0, W - 24, H - 10 - y0, { stroke: INK, lw: 0.6 });
        s.rect(13.6, y0 + 1.6, W - 27.2, H - 13.2 - y0, { stroke: INK, lw: 0.2 });
      }
      if (p.tpl === 'line') {
        s.line(24, i === 0 ? free : 0, 24, H, '#b06a6a', 0.3);
        s.line(25.2, i === 0 ? free : 0, 25.2, H, '#b06a6a', 0.3);
      }
      drawFlow(s, pg, left);
      const small: Txt = { f: p.font as Font, z: 9, c: GREY };
      if (p.initials) {
        s.text(`${S.landlord}:`, left, H - 19.5, small);
        s.line(left + tw(S.landlord + ': ', small), H - 19, left + 62, H - 19, GREY, 0.2);
        const X = W - 21 - 62;
        s.text(`${S.tenant}:`, X, H - 19.5, small);
        s.line(X + tw(S.tenant + ': ', small), H - 19, W - 21, H - 19, GREY, 0.2);
      }
      s.text(S.page.replace('{p}', String(i + 1)).replace('{n}', String(pages.length)), W / 2, H - 13.5, { ...small, al: 'c' });
    }),
  };
}
function plain(A: Agreement, terms: string, v: R): string {
  const S = A.signs;
  const wit = [v.w1, v.w2].map((x, i) => `${S.witness} ${i + 1}: ${String(x ?? '').trim() || '____________________'}\n${S.sign}: ____________________`);
  return [A.title, A.intro, ...A.parties.map((p, i) => `${i + 1}. ${p}`), A.agreed, ...parseTerms(terms).map((t, i) => `${i + 1}. ${t.head ? t.head + '\n' : ''}${t.text}`),
    A.fittings.rows.length ? `${A.fittings.title}\n${A.fittings.rows.map((r, i) => `${i + 1}. ${r.filter((x) => x.trim()).join(', ')}`).join('\n')}` : '',
    A.end, `${S.sign} (${S.landlord}): ____________________\n${v.lName ?? ''}`.trim(), `${S.sign} (${S.tenant}): ____________________\n${v.tName ?? ''}`.trim(), ...wit].filter(Boolean).join('\n\n');
}
export function rentWord(A: Agreement, terms: string, v: R): WPara[] {
  const S = A.signs;
  const gap = '____________________';
  const w = [v.w1, v.w2].map((x, i) => {
    const [n, ...r] = String(x ?? '').split(',').map((q) => q.trim()).filter(Boolean);
    return `${S.witness} ${i + 1}\n${S.sign}: ${gap}\n${S.name}: ${n ?? gap}\n${S.address}: ${r.join(', ') || gap}`;
  }) as [string, string];
  return [
    { t: A.title, b: true, z: 16, al: 'c', after: 14 }, { t: A.intro, after: 8 },
    ...A.parties.map((p, i): WPara => ({ t: `${i + 1}. ${p}`, left: 8, hang: 8, after: 6 })),
    { t: A.agreed, before: 4, after: 8 },
    ...parseTerms(terms).flatMap((t, i): WPara[] => (t.head ? [{ t: `${i + 1}. ${t.head}`, b: true, left: 8, hang: 8, after: 0, keep: true }, { t: t.text, left: 8, after: 7 }] : [{ t: `${i + 1}. ${t.text}`, left: 8, hang: 8, after: 7 }])),
    ...(A.fittings.rows.length ? [{ t: A.fittings.title, b: true, before: 6, keep: true } as WPara, { rows: [A.fittings.head, ...A.fittings.rows] } as WPara] : []),
    { t: A.end, before: 10, after: 30, keep: true },
    { cols: [`${gap}\n${S.sign} (${S.landlord})\n${v.lName ?? ''}`, `${gap}\n${S.sign} (${S.tenant})\n${v.tName ?? ''}`], after: 24 },
    { cols: w },
  ];
}

// ---------------------------------------------------------------------------
const mount: ToolMount = async (root, ctx) => {
  paperStyle();
  const store = persisted<Partial<State> | null>('papers-rent', null);
  const pageLang: Lang = document.documentElement.lang.startsWith('hi') ? 'hi' : 'en';
  const firstOfNext = () => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  };
  const fresh = (): State => ({ lang: pageLang, v: { ...defaultsOf(ALL), start: firstOfNext(), fit: [] }, own: {}, page: defaultsOf(PAGE), tpl: 'plain' });
  const base = fresh();
  const base0: R = { ...base.v };
  const saved = store.get();
  let st: State = { ...base, ...saved, v: { ...base.v, ...saved?.v }, own: { ...saved?.own }, page: { ...base.page, ...saved?.page } };
  if (!Array.isArray(st.v.fit)) st.v.fit = [];
  if (saved?.day && st.v.date === saved.day) st.v.date = isoToday();
  if (!LOOKS.some((l) => l.id === st.tpl)) st.tpl = 'plain';

  const now = () => {
    const v: R = { ...st.v, lang: st.lang };
    const A = agreement(v);
    return { v, A, terms: st.own[st.lang] ?? A.terms };
  };
  const make = (tpl = st.tpl): Paper => {
    const { v, A, terms } = now();
    const doc = rentDoc(A, terms, v, { ...st.page, tpl });
    const warn: string[] = [];
    if (Number(v.months) >= 12) warn.push('A period of 12 months or more: have the agreement registered at the Sub-Registrar office. The Registration Act, 1908 (section 17) makes this compulsory for a lease from year to year or for more than one year.');
    return { doc, text: plain(A, terms, v), warn, word: () => wordFile(rentWord(A, terms, v), { page: [doc.w, doc.h], first: Math.max(0, Number(st.page.top) - 16), z: Number(st.page.size) || 11.5, serif: st.page.font === 'serif', title: A.title, foot: A.signs.page, sides: st.page.initials ? [`${A.signs.landlord}: ____________________`, `${A.signs.tenant}: ____________________`] : undefined }) };
  };
  const out = result(ctx.signal, make, { word: true, copy: true });
  const thumbs = looks(LOOKS, st.tpl, (id) => make(id).doc, (id) => ((st.tpl = id), changed()));
  let dirty = false;
  const flush = () => dirty && ((dirty = false), (st.day = isoToday()), store.set(st));
  const saveSoon = debounce(flush, 300);
  addEventListener('pagehide', flush, { signal: ctx.signal });

  const ta = textarea({ rows: 16 });
  const ownNote = h('div', { class: 'pp-own', hidden: true }, h('span', null, 'You changed this text, so it no longer follows your answers.'), button('Write it again', { size: 'sm', icon: 'rotate-ccw', onClick: () => {
    delete st.own[st.lang];
    changed();
    paintText(true);
  } }));
  ta.addEventListener('input', () => {
    st.own[st.lang] = ta.value;
    changed();
  });
  function paintText(all = false) {
    ownNote.hidden = st.own[st.lang] === undefined;
    try {
      const t = now().terms;
      if (ta.value !== t && (all || document.activeElement !== ta)) ta.value = t;
    } catch {
      /* the message is shown next to the preview */
    }
  }
  function changed() {
    dirty = true;
    saveSoon();
    paintText();
    out.soon();
    thumbs.soon();
  }
  const form = h('div', { class: 'pp-form' });
  const build = () => rebuild(form, fill);
  function fill() {
    const part = (specs: OptionSpec[]) => renderOptions(specs, (vals, key) => {
      st.v[key] = vals[key];
      changed();
    }, { initial: st.v }).el;
    setChildren(form,
      panel('Your agreement',
        notice('This is a draft, not legal advice. Stamp duty and registration rules differ from state to state. Have it checked by a lawyer or notary before you sign.', 'warn'),
        field('Language of the agreement', segmented([{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }], { value: st.lang, onChange: (l) => {
          st.lang = l as Lang;
          build();
          changed();
        } }), 'Type names and addresses in the same language.'),
        h('div', { class: 'tk-row' },
          button('Fill with a sample', { icon: 'sparkles', size: 'sm', onClick: () => {
            const from = [rentSample('en', firstOfNext()), rentSample('hi', firstOfNext()), base0];
            // Everything typed that is neither empty nor from the sample itself.
            const mine = ALL.some((x) => x.type !== 'select' && x.type !== 'segmented' && x.type !== 'checkbox' && String(st.v[x.key] ?? '').trim() && !Number.isNaN(st.v[x.key]) && !from.some((f) => f[x.key] === st.v[x.key]));
            const fit = st.v.fit.length > 0 && !from.some((f) => JSON.stringify(f.fit) === JSON.stringify(st.v.fit));
            if ((mine || fit || st.own[st.lang] !== undefined) && !confirm('Replace what you have typed with a sample?')) return;
            Object.assign(st.v, rentSample(st.lang, firstOfNext()));
            delete st.own[st.lang];
            build();
            changed();
          } }),
          button('Clear', { icon: 'eraser', size: 'sm', variant: 'ghost', onClick: () => {
            if (!confirm('Clear all your answers and texts here?')) return;
            st = { ...fresh(), lang: st.lang, tpl: st.tpl };
            build();
            changed();
          } })), h('div', { class: 'tk-hint' }, 'What you leave empty becomes a blank line that you can fill in with a pen.'), jump()),
      group('Landlord', false, part(person('l'))),
      group('Tenant', false, part(person('t'))),
      group('Property', false, part(PROP)),
      group('Rent and deposit', false, part(MONEY)),
      group('Period and notice', false, part(TIME), h('div', { class: 'tk-hint' }, 'Many people choose 11 months, because a lease for more than one year has to be registered. Some states ask for registration of shorter ones too.')),
      group('Who pays and further terms', false, part(COSTS)),
      group('List of fittings', !st.v.fit.length, rowsEditor(st.v.fit, { fields: [{ key: 'item', label: 'Item', wide: true, placeholder: 'Ceiling fans' }, { key: 'qty', label: 'Number' }, { key: 'cond', label: 'Condition', placeholder: 'Working' }], add: 'Add item', onChange: changed })),
      group('Witnesses', false, part(WIT)),
      group('Text of the terms', true, h('div', { class: 'tk-hint' }, 'Everything can be changed here. An empty line starts a new term, and its first line is the heading. The numbers are added for you.'), ownNote, field('Terms', ta)),
      group('Look and page', false, thumbs.el, renderOptions(PAGE, (vals, key) => {
        st.page[key] = vals[key];
        changed();
      }, { initial: st.page }).el));
    paintText();
  }
  root.append(stack(h('div', { class: 'pp' }, form, out.el)));
  build();
  await out.draw();
  thumbs.soon();
  return flush;
};
export default mount;
