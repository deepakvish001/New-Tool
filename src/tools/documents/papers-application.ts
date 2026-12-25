/** Application writer: pick a kind, answer a few questions, get the finished letter in Hindi or English. */
import type { ToolMount } from '../types';
import { defaultsOf, renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import { h, stack, panel, button, input, textarea, field, select, segmented, setChildren, notice, persisted, loadImage, debounce } from '../../lib/ui';
import { isoToday, PAPERS, safeName, type Doc } from './_docs-studio';
import { drawFlow, flowText, lineH, paginate, space, tw, type Flow, type Font, type Surf, type Txt } from './_docs-draw';
import { FAMILY, KIND, KINDS, day, letter, sample, type A, type Kind, type Lang, type Letter } from './_papers-letters';
import { group, jump, looks, paperStyle, pictureField, rebuild, result, wordFile, type Paper, type WPara } from './_papers-shell';

type Part = keyof Letter;
interface State {
  kind: string;
  lang: Lang;
  who: OptionValues;
  /** The office the letter goes to, per kind of office: a bank is not a school. */
  to: Record<string, OptionValues>;
  /** Answers per kind, so going back and forth loses nothing. */
  ask: Record<string, OptionValues>;
  /** Parts of the text the user has rewritten, per kind and language. */
  own: Record<string, Partial<Letter>>;
  page: OptionValues;
  tpl: string;
  sign: string;
  /** Day of the last change. */
  day?: string;
}

// ---------------------------------------------------------------------------
// Questions about the writer and the reader
// ---------------------------------------------------------------------------
const WHO: OptionSpec[] = [
  { key: 'inst', label: 'Place', type: 'segmented', options: [{ value: 'school', label: 'School' }, { value: 'college', label: 'College' }], default: 'school' },
  { key: 'by', label: 'Who writes?', type: 'segmented', options: [{ value: 'self', label: 'The student' }, { value: 'parent', label: 'A parent' }], default: 'self' },
  { key: 'name', label: 'Your full name', type: 'text', width: 'lg' },
  { key: 'sex', label: 'You are', type: 'segmented', options: [{ value: 'm', label: 'Male' }, { value: 'f', label: 'Female' }, { value: 'b', label: 'Write both forms' }], default: 'b' },
  { key: 'child', label: 'Name of the child', type: 'text', width: 'lg' },
  { key: 'csex', label: 'The child is a', type: 'segmented', options: [{ value: 'm', label: 'Son' }, { value: 'f', label: 'Daughter' }, { value: 'b', label: 'Write both forms' }], default: 'b' },
  { key: 'cls', label: 'Class and section', type: 'text', placeholder: '10 B' },
  { key: 'roll', label: 'Roll number (optional)', type: 'text' },
  { key: 'job', label: 'Your post', type: 'text', placeholder: 'Accounts Assistant' },
  { key: 'emp', label: 'Employee number (optional)', type: 'text' },
  { key: 'acc', label: 'Account number', type: 'text' },
  { key: 'acct', label: 'Type of account', type: 'segmented', options: [{ value: 'savings', label: 'Savings' }, { value: 'current', label: 'Current' }], default: 'savings' },
  { key: 'addr', label: 'Your address', type: 'textarea', rows: 2, width: 'full' },
  { key: 'phone', label: 'Mobile number (optional)', type: 'text' },
];
const TO: OptionSpec[] = [
  { key: 'org', label: 'Office', type: 'textarea', rows: 2, width: 'full' },
  { key: 'place', label: 'Town', type: 'text', placeholder: 'Lucknow' },
  { key: 'post', label: 'Post of the officer', type: 'text', hint: 'Leave empty for the usual one.' },
  { key: 'head', label: 'The officer is', type: 'segmented', options: [{ value: 'm', label: 'Sir' }, { value: 'f', label: 'Madam' }, { value: 'b', label: 'Not known' }], default: 'b' },
];
const USED: Record<Kind['fam'], string[]> = {
  school: ['inst', 'by', 'name', 'sex', 'child', 'csex', 'cls', 'roll', 'phone'],
  office: ['name', 'sex', 'job', 'emp', 'phone'],
  bank: ['name', 'sex', 'acc', 'acct', 'addr', 'phone'],
  other: ['name', 'sex', 'addr', 'phone'],
};
const PAGE: OptionSpec[] = [
  { key: 'font', label: 'Letters', type: 'select', options: [{ value: 'sans', label: 'Plain' }, { value: 'serif', label: 'Book style' }, { value: 'script', label: 'Handwriting' }], default: 'serif' },
  { key: 'size', label: 'Text size', type: 'range', min: 10, max: 16, step: 0.5, default: 12.5, unit: ' pt' },
  { key: 'paper', label: 'Paper', type: 'select', options: [{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'US Letter' }], default: 'a4' },
  { key: 'fit', label: 'Make the text smaller if it helps to stay on one page', type: 'checkbox', default: true },
];
const LOOKS = [{ id: 'classic', label: 'Usual form' }, { id: 'left', label: 'All on the left' }, { id: 'ruled', label: 'Ruled sheet' }];
const INK = '#17171c';

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------
interface Face extends OptionValues {
  tpl: string;
  hi: boolean;
  date: string;
  img?: HTMLImageElement;
  file: string;
}
const NUMBERED = /^(\d+\.)\s+(.*)$/;
export function applicationDoc(L: Letter, f: Face): Doc {
  const [W, H] = PAPERS[f.paper] ?? PAPERS.a4;
  const ruled = f.tpl === 'ruled';
  const left = ruled ? 32 : 24;
  const w = W - left - (ruled ? 14 : 22);
  const top = ruled ? 27 : 24;
  const lay = (z: number) => {
    // On the ruled sheet every line of text sits on a line of the paper.
    const pitch = Math.min(9.5, z * 0.68);
    const o: Txt = { f: f.font as Font, z, c: INK, lh: ruled ? pitch / (z * (25.4 / 72)) : f.hi ? 1.62 : 1.5 };
    const G = lineH(o);
    const gap = (k: number) => space(ruled ? G * Math.max(1, Math.round(k)) : G * k);
    const out: Flow[] = [];
    const add = (t: string, extra: Txt & { keep?: boolean } = {}) => {
      for (const raw of t.split('\n')) {
        const m = NUMBERED.exec(raw.trim());
        if (!m) out.push(...flowText(raw, w, { ...o, ...extra }));
        else {
          const ind = Math.max(7, tw(m[1] + ' ', o) + 1.5);
          flowText(m[2], w, { ...o, ...extra, x: ind }).forEach((b, i) => out.push(i ? b : { ...b, d: (s, x, y) => (s.text(m[1], x + ind - 1.8, y + G * 0.76, { ...o, al: 'r' }), b.d?.(s, x, y)) }));
        }
      }
    };
    const when = `${f.hi ? 'दिनांक' : 'Date'}: ${f.date}`;
    if (f.tpl === 'left') add(when), out.push(gap(0.8));
    if (L.to.trim()) add(L.to), out.push(gap(0.8));
    if (L.subject.trim()) add(`${f.hi ? 'विषय' : 'Subject'}: ${L.subject.trim()}`, { b: true, keep: true }), out.push(gap(0.8));
    for (const p of L.body.split(/\n\s*\n/)) if (p.trim()) add(p.trim()), out.push(gap(0.55));
    out.push(gap(0.5));
    // The end stays together: date on the left, signature and name on the right.
    const right = f.tpl !== 'left';
    const cx = right ? w * 0.52 : 0;
    const lines = L.close.replace(/\s+$/, '').split('\n').flatMap((l) => (l.trim() ? flowText(l, w - cx, { ...o, keep: true }) : [{ h: ruled ? G * 2 : 15, d: (s: Surf, x: number, y: number) => f.img && s.img(f.img, x, y + 1, 45, 13, { fit: 'contain', al: 'l' }) } as Flow]));
    const height = lines.reduce((n, b) => n + b.h, 0);
    out.push({ h: height, d: (s, x, y) => {
      if (right) s.text(when, x, y + G * 0.76, { ...o, max: cx - 6 });
      for (const b of lines) {
        b.d?.(s, x + cx, y);
        y += b.h;
      }
    } });
    const bottom = ruled ? top + Math.floor((H - 12 - top) / G) * G + 0.01 : H - 18;
    return { pages: paginate(out, top, top, bottom), G };
  };
  let z = Number(f.size) || 12.5;
  let r = lay(z);
  if (f.fit) {
    const full = r;
    while (r.pages.length > 1 && z > 9.5) r = lay((z -= 0.5));
    if (r.pages.length > 1) r = full;
  }
  return {
    w: W, h: H, file: f.file,
    pages: r.pages.map((pg, i) => (s: Surf) => {
      if (ruled) {
        for (let y = top + r.G * 0.95; y < H - 10; y += r.G) s.line(0, y, W, y, '#a9c4e6', 0.2);
        s.line(left - 5, 0, left - 5, H, '#e39a9a', 0.3);
      }
      drawFlow(s, pg, left);
      if (r.pages.length > 1) s.text(String(i + 1), W / 2, H - 8, { f: f.font as Font, z: 9, c: INK, al: 'c' });
    }),
  };
}
const wholeText = (L: Letter, hi: boolean, date: string) =>
  [L.to, `${hi ? 'विषय' : 'Subject'}: ${L.subject}`, L.body, `${hi ? 'दिनांक' : 'Date'}: ${date}`, L.close].map((x) => x.trim()).join('\n\n');
export function wordParas(L: Letter, hi: boolean, date: string, left = false): WPara[] {
  const date1 = `${hi ? 'दिनांक' : 'Date'}: ${date}`;
  const out: WPara[] = [...(left ? [{ t: date1, after: 12 }] : []), { t: L.to.trim(), after: 12 }, { t: `${hi ? 'विषय' : 'Subject'}: ${L.subject.trim()}`, b: true, after: 12, keep: true }];
  for (const p of L.body.split(/\n\s*\n/)) {
    const lines = p.trim().split('\n');
    if (!p.trim()) continue;
    // Numbered points become paragraphs of their own, so they line up.
    let text: string[] = [];
    const flush = () => text.length && out.push({ t: text.join('\n'), after: 9 }) && (text = []);
    lines.forEach((l) => (NUMBERED.test(l) ? (flush(), out.push({ t: l, left: 8, hang: 8, after: l === lines[lines.length - 1] ? 9 : 3 })) : text.push(l)));
    flush();
  }
  const close = L.close.trim().replace(/\n\s*\n/, '\n\n\n');
  out.push(left ? { t: close, before: 14 } : { cols: [date1, close], before: 14 });
  return out;
}

// ---------------------------------------------------------------------------
const mount: ToolMount = async (root, ctx) => {
  paperStyle();
  const store = persisted<Partial<State> | null>('papers-application', null);
  const pageLang: Lang = document.documentElement.lang.startsWith('hi') ? 'hi' : 'en';
  const askSpecs = (k: Kind): OptionSpec[] => [...k.ask, { key: 'date', label: 'Date of the letter', type: 'date', default: isoToday() }, { key: 'encl', label: 'Papers you attach (optional)', type: 'text', width: 'full', placeholder: k.encl, hint: 'Separate them with commas.' }];
  const fresh = (): State => ({ kind: 'school-leave', lang: pageLang, who: defaultsOf(WHO), to: {}, ask: {}, own: {}, page: defaultsOf(PAGE), tpl: 'classic', sign: '' });
  const saved = store.get();
  const base = fresh();
  let st: State = { ...base, ...saved, who: { ...base.who, ...saved?.who }, to: { ...saved?.to }, ask: { ...saved?.ask }, own: { ...saved?.own }, page: { ...base.page, ...saved?.page } };
  if (!KIND[st.kind]) st.kind = base.kind;
  // A letter left open yesterday gets the date of today, unless another date was chosen.
  if (saved?.day && saved.day !== isoToday()) for (const v of Object.values(st.ask)) if (v.date === saved.day) v.date = isoToday();
  if (!LOOKS.some((l) => l.id === st.tpl)) st.tpl = 'classic';
  let sign: HTMLImageElement | undefined;
  if (st.sign) sign = await loadImage(st.sign).catch(() => undefined);

  const kind = () => KIND[st.kind];
  const office = () => (st.to[kind().fam === 'other' ? st.kind : kind().fam] ??= defaultsOf(TO));
  const answers = (): A => {
    const k = kind();
    const v = (st.ask[k.id] = { ...defaultsOf(askSpecs(k)), ...st.ask[k.id] });
    return { ...st.who, ...office(), ...v, lang: st.lang };
  };
  const slot = () => `${st.kind}|${st.lang}`;
  const text = (): { auto: Letter; now: Letter } => {
    const auto = letter(kind(), answers());
    return { auto, now: { ...auto, ...st.own[slot()] } };
  };
  const make = (tpl = st.tpl): Paper => {
    const { now } = text();
    const hi = st.lang === 'hi';
    const a = answers();
    const date = day(a.date, st.lang);
    const file = safeName(`${kind().label.replace(/ application$/i, '').replace(/\W+/g, ' ')} application`, 'application');
    const doc = applicationDoc(now, { ...st.page, tpl, hi, date, img: sign, file });
    const all = wholeText(now, hi, date);
    return { doc, text: all, word: () => wordFile(wordParas(now, hi, date, st.tpl === 'left'), { page: [doc.w, doc.h], z: Number(st.page.size) || 12, serif: st.page.font === 'serif', title: now.subject }) };
  };

  const out = result(ctx.signal, make, { word: true, copy: true, handwriting: () => st.page.font === 'script' });
  const thumbs = looks(LOOKS, st.tpl, (id) => make(id).doc, (id) => ((st.tpl = id), changed()));
  let dirty = false;
  const flush = () => dirty && ((dirty = false), (st.day = isoToday()), store.set(st));
  const saveSoon = debounce(flush, 300);
  addEventListener('pagehide', flush, { signal: ctx.signal });
  const changed = () => {
    dirty = true;
    saveSoon();
    paintText();
    out.soon();
    thumbs.soon();
  };

  const form = h('div', { class: 'pp-form' });
  // ---------------------------------------------------------------- the text itself
  const ta = {
    to: textarea({ rows: 4 }), subject: input({}), body: textarea({ rows: 12 }), close: textarea({ rows: 7 }),
  };
  const ownNote = h('div', { class: 'pp-own', hidden: true }, h('span', null, 'You changed this text, so it no longer follows your answers.'), button('Write it again', { size: 'sm', icon: 'rotate-ccw', onClick: () => {
    delete st.own[slot()];
    changed();
    paintText(true);
  } }));
  for (const key of Object.keys(ta) as Part[])
    ta[key].addEventListener('input', () => {
      (st.own[slot()] ??= {})[key] = ta[key].value;
      changed();
    });
  function paintText(all = false) {
    let L: Letter;
    try {
      L = text().now;
    } catch {
      return; // the message is shown next to the preview
    }
    for (const key of Object.keys(ta) as Part[]) if (ta[key].value !== L[key] && (all || document.activeElement !== ta[key])) ta[key].value = L[key];
    ownNote.hidden = !Object.keys(st.own[slot()] ?? {}).length;
  }
  const textGroup = group('Text of the letter', false, h('div', { class: 'tk-hint' }, 'Everything can be changed here. An empty line starts a new paragraph.'), ownNote,
    field('To', ta.to), field('Subject', ta.subject), field('Letter', ta.body), field('Ending', ta.close, 'The empty line leaves room for the signature.'));

  // ---------------------------------------------------------------- the form
  const build = () => rebuild(form, fill);
  function fill() {
    const k = kind();
    answers();
    const a = st.ask[k.id];
    const keep = (target: () => OptionValues) => (vals: OptionValues, key: string) => {
      target()[key] = vals[key];
      changed();
    };
    const ask = renderOptions(askSpecs(k), keep(() => st.ask[k.id]), { initial: a });
    const parent = (v: OptionValues) => v.by === 'parent' && k.fam === 'school';
    const who = renderOptions(
      WHO.filter((s) => USED[k.fam].includes(s.key)).map((s) => (s.key === 'child' || s.key === 'csex' ? { ...s, showIf: parent } : s.key === 'cls' ? { ...s, label: st.who.inst === 'college' ? 'Course and year' : 'Class and section', placeholder: st.who.inst === 'college' ? 'BA first year' : '10 B' } : s)) as OptionSpec[],
      (vals, key) => {
        st.who[key] = vals[key];
        if (key === 'inst') build();
        changed();
      }, { initial: st.who });
    const to = renderOptions(TO.filter((s) => s.key !== 'post' && s.key !== 'head' ? true : k.id !== 'landlord').map((s) => (s.key === 'org' ? { ...s, label: k.org, placeholder: k.orgHint } : s.key === 'post' ? { ...s, placeholder: k.post[st.lang === 'hi' ? 0 : 1] } : s)) as OptionSpec[], keep(office), { initial: office() });
    const pages = renderOptions(PAGE, keep(() => st.page), { initial: st.page });
    const signBox = pictureField(st.sign, (url, img) => ((st.sign = url), (sign = img), changed()));
    setChildren(form,
      panel('Which application?',
        field('Kind', select(KINDS.map((x) => ({ value: x.id, label: x.label, group: FAMILY[x.fam] })), { value: st.kind, onChange: (v) => {
          st.kind = v;
          build();
          changed();
        } })),
        field('Language of the letter', segmented([{ value: 'hi', label: 'हिन्दी' }, { value: 'en', label: 'English' }], { value: st.lang, onChange: (v) => {
          st.lang = v as Lang;
          build();
          changed();
        } }), st.lang === 'hi' ? 'Type your answers in Hindi too. They go into the letter as you write them.' : undefined),
        h('div', { class: 'tk-row' },
          button('Fill with a sample', { icon: 'sparkles', size: 'sm', onClick: () => {
            const s = sample(k, st.lang, isoToday);
            const other = sample(k, st.lang === 'hi' ? 'en' : 'hi', isoToday);
            // Everything typed that is neither empty nor from the sample itself.
            const mine = (specs: OptionSpec[], v: OptionValues) => specs.some((x) => ['text', 'textarea', 'number', 'date'].includes(x.type) && x.key !== 'date' && String(v[x.key] ?? '').trim() && !Number.isNaN(v[x.key]) && ![s[x.key], other[x.key], (x as { default?: unknown }).default].includes(v[x.key]));
            if ((Object.keys(st.own[slot()] ?? {}).length || mine(WHO, st.who) || mine(TO, office()) || mine(askSpecs(k), st.ask[k.id])) && !confirm('Replace what you have typed with a sample?')) return;
            for (const x of WHO) if (x.key in s) st.who[x.key] = s[x.key];
            for (const x of TO) if (x.key in s) office()[x.key] = s[x.key];
            office().head = 'm';
            st.who.by = 'self';
            const now = st.ask[k.id];
            for (const x of k.ask) if (x.key in s) now[x.key] = s[x.key];
            delete st.own[slot()];
            build();
            changed();
          } }),
          button('Clear', { icon: 'eraser', size: 'sm', variant: 'ghost', onClick: () => {
            if (!confirm('Clear all your answers and texts here?')) return;
            const { kind: kk, lang, tpl } = st;
            st = { ...fresh(), kind: kk, lang, tpl };
            sign = undefined;
            build();
            changed();
          } })),
        k.tip ? notice(k.tip) : null, jump()),
      group('Your answers', false, h('div', { class: 'tk-hint' }, 'What you leave empty becomes a blank line that you can fill in with a pen.'), ask.el),
      group('About you', false, who.el),
      group('Who gets it', false, to.el),
      textGroup,
      group('Look and page', true, thumbs.el, pages.el, field('Signature picture (optional)', signBox, 'It is not placed in the Word file.')));
    paintText();
  }
  root.append(stack(h('div', { class: 'pp' }, form, out.el)));
  build();
  await out.draw();
  thumbs.soon();
  return flush;
};
export default mount;
