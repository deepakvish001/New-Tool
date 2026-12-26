/** ID cards for a class or the staff: 85.6 x 54 mm, ten on an A4 sheet, front and back. */
import type { ToolMount } from '../types';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { h, stack, panel, button, checkbox, field, segmented, select, setChildren, setSelectOptions, notice } from '../../lib/ui';
import { qrMatrix, safeName, sheets, type Doc } from './_docs-studio';
import type { Surf } from './_docs-draw';
import { group, jump, looks, paperStyle, rebuild, result, type Paper } from './_papers-shell';
import { CARD, LOOKS, back, barWidth, defaultRules, front, type CardArt, type CardStyle } from './_school-card';
import { School, inGroup, groupName, str, type Kind, type Student, type TextKey } from './_school-core';
import { backupGroup, choices, classSelect, demoNote, hindiPage, peopleGroup, profileGroup, sampleSchool, schoolStyle, shown, storageNote } from './_school-ui';

interface State {
  kind: Kind;
  key: string;
  one: string;
  only: boolean;
  look: string;
  up: boolean;
  colour: string;
  lang: 'en' | 'hi';
  code: CardStyle['code'];
  fields: Record<Kind, TextKey[]>;
  title: string;
  valid: string;
  rules: Record<Kind, string>;
  home: boolean;
  signer: string;
  paper: 'a4' | 'card';
  sides: 'front' | 'both' | 'fold';
  gap: number;
  dx: number;
  dy: number;
}
const COLOURS = ['#1f4e79', '#0b6e4f', '#9b2226', '#5b2a86', '#c65d07', '#37474f'];
const FIELDS: Record<Kind, [TextKey, string][]> = {
  s: [['cls', 'Class and section'], ['roll', 'Roll number'], ['adm', 'Admission number'], ['father', "Father's name"], ['mother', "Mother's name"], ['dob', 'Date of birth'], ['phone', 'Phone'], ['blood', 'Blood group'], ['address', 'Address']],
  t: [['cls', 'Post'], ['sec', 'Department'], ['adm', 'Employee number'], ['dob', 'Date of birth'], ['phone', 'Phone'], ['blood', 'Blood group'], ['address', 'Address']],
};
const endOf = (session: string) => {
  const m = /(\d{4})/.exec(session);
  return m ? `31-03-${+m[1] + 1}` : '';
};
function clean(x: any, hi: boolean, session: string): State {
  const s: State = {
    kind: 's', key: '', one: '', only: false, look: 'band', up: false, colour: COLOURS[0], lang: hi ? 'hi' : 'en', code: 'bar', fields: { s: ['cls', 'roll', 'father', 'dob', 'phone'], t: ['cls', 'sec', 'adm', 'phone', 'blood'] },
    title: '', valid: endOf(session), rules: { s: defaultRules(hi, 's'), t: defaultRules(hi, 't') }, home: false, signer: hi ? 'प्रधानाचार्य' : 'Principal', paper: 'a4', sides: 'both', gap: 0, dx: 0, dy: 0,
  };
  if (!x || typeof x !== 'object') return s;
  const pick = <T>(v: unknown, list: readonly T[], d: T) => (list.includes(v as T) ? (v as T) : d);
  const num = (v: unknown, m: number) => (typeof v === 'number' && Math.abs(v) <= m ? v : 0);
  s.kind = pick(x.kind, ['s', 't'] as const, 's');
  s.key = str(x.key);
  s.only = x.only === true;
  s.look = pick(x.look, LOOKS.map((l) => l.id), 'band');
  s.up = x.up === true;
  if (/^#[0-9a-f]{6}$/i.test(x.colour)) s.colour = x.colour;
  s.lang = pick(x.lang, ['en', 'hi'] as const, s.lang);
  s.code = pick(x.code, ['none', 'bar', 'qr'] as const, 'bar');
  for (const k of ['s', 't'] as const) {
    const known = FIELDS[k].map((f) => f[0]);
    if (Array.isArray(x.fields?.[k])) s.fields[k] = known.filter((f) => x.fields[k].includes(f));
    if (typeof x.rules?.[k] === 'string') s.rules[k] = str(x.rules[k], 1500);
  }
  for (const k of ['title', 'valid', 'signer'] as const) if (typeof x[k] === 'string') s[k] = str(x[k], 80);
  s.home = x.home === true;
  s.paper = pick(x.paper, ['a4', 'card'] as const, 'a4');
  s.sides = pick(x.sides, ['front', 'both', 'fold'] as const, 'both');
  s.gap = [0, 2].includes(x.gap) ? x.gap : 0;
  s.dx = num(x.dx, 10);
  s.dy = num(x.dy, 10);
  return s;
}

const mount: ToolMount = async (root, ctx) => {
  paperStyle();
  schoolStyle();
  const hi = hindiPage();
  const [school, barcode] = await Promise.all([School.load(ctx.signal), import('jsbarcode').then((m: any) => m.default ?? m)]);
  if (ctx.signal.aborted) return;
  let st = clean(school.get('idcard'), hi, school.profile.session);
  let ready = new Set<string>();

  const bars = (t: string): string | null => {
    try {
      const o: any = {};
      barcode(o, t, { format: 'CODE128' });
      return o.encodings.map((e: any) => e.data).join('');
    } catch {
      return null;
    }
  };
  const chosen = (): Student[] => {
    const { people } = shown(school, st.kind);
    return people.filter((s) => (st.one ? s.id === st.one : inGroup(s, st.key) && (!st.only || s.photo)));
  };
  const card = (look: string, upright: boolean, warn?: Set<string>) => {
    const { profile, demoPeople } = shown(school, st.kind);
    const style: CardStyle = { look, upright, colour: st.colour, lang: st.lang, code: st.code, fields: st.fields[st.kind], title: st.title, valid: st.valid, rules: st.rules[st.kind], home: st.home, signer: st.signer };
    const art = (p: Student): CardArt => {
      const id = p.adm.trim() || p.roll.trim();
      const b = st.code === 'bar' && id ? bars(id) : null;
      if (warn && st.code === 'bar' && id) {
        if (!b) warn.add('letters');
        else if (barWidth(style) / (b.length + 20) < 0.17) warn.add('long');
      }
      if (warn && st.code !== 'none' && !id) warn.add('none');
      return { logo: school.logo, sign: school.sign, photo: school.image(p), face: demoPeople ? ([0, 1, 2, 0, 3, 2, 1, 0][shown(school, st.kind).people.findIndex((x) => x.id === p.id)] ?? 0) : -1, bars: b, qr: st.code === 'qr' ? qrMatrix(id) : null };
    };
    return { front: (z: Surf, p: Student) => front(z, p, profile, style, art(p)), back: (z: Surf, p: Student) => back(z, p, profile, style) };
  };
  const size = (up: boolean): [number, number] => (up ? [CARD.short, CARD.long] : [CARD.long, CARD.short]);

  const make = (): Paper => {
    const list = chosen();
    if (!list.length) throw new Error(st.only ? 'Nobody in this choice has a photo yet.' : 'Choose at least one person.');
    if (list.length > 600) throw new Error('Up to 600 cards can be made at a time. Choose one class.');
    const seen = new Set<string>();
    const c = card(st.look, st.up, seen);
    const [cw, ch] = size(st.up);
    const demo = shown(school, st.kind);
    const file = safeName(`id cards ${st.one ? list[0].name : groupName(st.key)}`, 'id-cards');
    const nameOf = (p: Student) => [p.adm || p.roll, p.name].filter(Boolean).join(' ');
    let doc: Doc;
    if (st.paper === 'card') {
      const two = st.sides !== 'front';
      doc = {
        w: cw, h: ch, file,
        pages: list.flatMap((p) => [(z: Surf) => c.front(z, p), ...(two ? [(z: Surf) => c.back(z, p)] : [])]),
        names: list.flatMap((p) => (two ? [`${nameOf(p)} front`, `${nameOf(p)} back`] : [nameOf(p)])),
      };
    } else {
      const page: [number, number] = st.up && st.sides !== 'fold' ? [297, 210] : st.up ? [297, 210] : [210, 297];
      const gap = st.gap;
      if (st.sides === 'fold') {
        const fold = sheets(list.length, cw * 2, ch, page, (z, i) => {
          z.sub(0, 0, cw, ch, (q) => c.front(q, list[i]));
          z.sub(cw, 0, cw, ch, (q) => c.back(q, list[i]));
          edge(z);
          z.line(cw, 0, cw, ch, '#b4b4bd', 0.1, [1, 1]);
        }, { gap });
        doc = { w: page[0], h: page[1], file, pages: fold.pages };
      } else {
        const f = sheets(list.length, cw, ch, page, (z, i) => (c.front(z, list[i]), edge(z)), { gap });
        const nx = Math.floor((page[0] - 12 + gap + 0.01) / (cw + gap));
        // The back of a sheet is a mirror image: the first column lies behind the last one.
        const behind = (i: number) => i - (i % nx) + (nx - 1 - (i % nx));
        const b = st.sides === 'both' ? sheets(f.pages.length * f.per, cw, ch, page, (z, i) => {
          const p = list[behind(i)];
          if (p) c.back(z, p), edge(z);
        }, { gap }) : null;
        doc = {
          w: page[0], h: page[1], file,
          pages: f.pages.flatMap((p, i) => (b ? [p, (z: Surf) => {
            // A printer that pulls the paper a little to one side is put right here.
            z.ox += st.dx;
            z.oy += st.dy;
            b.pages[i](z);
            z.ox -= st.dx;
            z.oy -= st.dy;
          }] : [p])),
        };
      }
    }
    // The bars are looked at while drawing, so do that once here.
    if (st.code !== 'none') for (const p of list) checkCode(p, seen);
    const warn = [
      sampleSchool(school),
      seen.has('letters') && 'Some numbers have Hindi letters or signs that a barcode can not hold. Choose the QR code instead.',
      seen.has('long') && 'Some numbers are too long for a barcode of this size. Choose the QR code instead.',
      seen.has('none') && 'Some people have no admission, employee or roll number, so their card gets no code.',
      !demo.demoPeople && list.some((p) => !p.photo) && `${list.filter((p) => !p.photo).length} of ${list.length} cards have no photo. An empty place is left to paste one on.`,
    ].filter(Boolean) as string[];
    return { doc, warn, text: st.lang === 'hi' ? 'हि' : list.map((p) => p.name).join(' ') };
  };
  const edge = (z: Surf) => z.rect(0, 0, z.w, z.h, { stroke: '#c4c4cc', lw: 0.12 });
  function checkCode(p: Student, seen: Set<string>) {
    const id = p.adm.trim() || p.roll.trim();
    if (!id) return void seen.add('none');
    if (st.code !== 'bar') return;
    const b = bars(id);
    if (!b) seen.add('letters');
    else if (barWidth({ look: st.look, upright: st.up }) / (b.length + 20) < 0.17) seen.add('long');
  }

  const out = result(ctx.signal, make);
  const wait = h('div', { class: 'tk-hint', hidden: true }, 'Opening the photos…');
  /** Photos are read from the device before the cards are drawn. */
  async function draw() {
    const need = chosen().filter((s) => s.photo && !school.image(s) && !ready.has(s.id));
    if (need.length) {
      wait.hidden = false;
      await school.loadPhotos(need, ctx.signal);
      need.forEach((s) => ready.add(s.id));
      wait.hidden = true;
    }
    if (!ctx.signal.aborted) out.soon();
  }
  const thumbs = looks(LOOKS, st.look, (id) => {
    const p = chosen()[0] ?? shown(school, st.kind).people[0];
    const [w, hh] = size(st.up);
    return { w, h: hh, file: '', pages: [(z) => card(id, st.up).front(z, p)] };
  }, (id) => ((st.look = id), changed()));
  const save = () => school.soon('idcard', () => ({ ...st, one: '' }));
  function changed() {
    save();
    void draw();
    thumbs.soon();
    paintTip();
  }

  const form = h('div', { class: 'pp-form' });
  const tip = h('div');
  function paintTip() {
    const a4 = st.paper === 'a4';
    setChildren(tip, a4 && st.sides === 'both'
      ? notice(st.up ? 'In the print window choose both sides, "Flip on short edge", and 100 percent or "Actual size". Each back then lies behind its own front.' : 'In the print window choose both sides, "Flip on long edge", and 100 percent or "Actual size". Each back then lies behind its own front.')
      : a4 && st.sides === 'fold' ? notice('Print one side at 100 percent, cut out the pair, fold it in the middle and laminate it.') : null);
  }
  const cls = classSelect({ value: st.key, all: 'Everyone', onChange: (k) => ((st.key = k), (st.one = ''), fillOne(), changed()) });
  const one = select([], { onChange: (id) => ((st.one = id), changed()) });
  function fillOne() {
    const list = shown(school, st.kind).people.filter((s) => inGroup(s, st.key));
    setSelectOptions(one, [{ value: '', label: `All of them (${list.length})` }, ...choices(list)]);
    if (!list.some((s) => s.id === st.one)) st.one = '';
    one.value = st.one;
  }
  let people: ReturnType<typeof peopleGroup>;
  const note = h('div');
  function data() {
    const now = shown(school, st.kind);
    st.key = cls.fill(now.people, st.key);
    fillOne();
    setChildren(note, demoNote(now.demoPeople, () => people.el));
    ready = new Set();
    changed();
  }
  const build = () => rebuild(form, fill);
  function fill() {
    const part = (specs: OptionSpec[], from: Record<string, any>, set: (k: string, v: any) => void) => renderOptions(specs, (vals, key) => (set(key, vals[key]), changed()), { initial: from }).el;
    const own = (k: string, v: any) => ((st as any)[k] = v);
    people = peopleGroup(school, ctx, { kind: () => st.kind, photos: true, onChange: data });
    setChildren(form,
      panel('Cards for', note,
        segmented([{ value: 's', label: 'Students' }, { value: 't', label: 'Staff' }], { value: st.kind, onChange: (k) => ((st.kind = k as Kind), (st.key = st.one = ''), build(), data()) }),
        h('div', { class: 'sc-form' }, field(st.kind === 's' ? 'Class' : 'Group', cls.el), field('Who', one)),
        checkbox('Only those with a photo', { checked: st.only, onChange: (x) => ((st.only = x), changed()) }), jump()),
      profileGroup(school, () => data()),
      people.el,
      group('Look', false,
        segmented([{ value: 'l', label: 'Lying' }, { value: 'u', label: 'Upright' }], { value: st.up ? 'u' : 'l', onChange: (x) => ((st.up = x === 'u'), changed()) }),
        thumbs.el,
        h('div', { class: 'ds-themes', style: 'display:flex;flex-wrap:wrap;gap:8px' }, COLOURS.map((c) => h('button', { type: 'button', 'aria-label': 'Use this colour', style: `width:44px;height:44px;border-radius:12px;border:0;cursor:pointer;background:${c}`, onClick: () => ((st.colour = c), build(), changed()) }))),
        part([{ key: 'colour', label: 'Own colour', type: 'color' }, { key: 'lang', label: 'Language of the card', type: 'segmented', options: [{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }] }], st, own),
        h('div', { class: 'tk-hint' }, 'Only the printed words change with the language. Names appear as you typed them.')),
      group('What is on the card', false,
        h('div', { class: 'tk-row' }, FIELDS[st.kind].map(([k, label]) => checkbox(label, { checked: st.fields[st.kind].includes(k), onChange: (x) => {
          const set = new Set(st.fields[st.kind]);
          if (x) set.add(k);
          else set.delete(k);
          st.fields[st.kind] = FIELDS[st.kind].map((f) => f[0]).filter((f) => set.has(f));
          changed();
        } }))),
        part([
          { key: 'code', label: 'Code to scan', type: 'segmented', options: [{ value: 'bar', label: 'Barcode' }, { value: 'qr', label: 'QR code' }, { value: 'none', label: 'None' }], hint: 'It holds only the admission or employee number, or the roll number when there is none.' },
          { key: 'title', label: 'Title (empty = usual words)', type: 'text' }, { key: 'signer', label: 'Under the signature line', type: 'text' },
        ], st, own)),
      group('Back side', true,
        part([{ key: 'rules', label: 'Rules, one in each line', type: 'textarea', rows: 5, width: 'full' }, { key: 'valid', label: 'Valid until', type: 'text' }, { key: 'home', label: 'Phone and address of the person on the back', type: 'checkbox', width: 'full' }], { ...st, rules: st.rules[st.kind] }, (k, v) => (k === 'rules' ? (st.rules[st.kind] = v) : own(k, v))),
        h('div', { class: 'tk-hint' }, 'The address and phone of the school are printed too, so that a lost card can be returned.')),
      group('Paper', false,
        part([
          { key: 'paper', label: 'Print on', type: 'select', options: [{ value: 'a4', label: 'A4 sheets with cut marks' }, { value: 'card', label: 'One card on each page (card printer, picture)' }], width: 'full' },
          { key: 'sides', label: 'Sides', type: 'select', options: [{ value: 'both', label: 'Front and back, for printing on both sides' }, { value: 'fold', label: 'Front and back next to each other, to fold' }, { value: 'front', label: 'Front only' }], width: 'full' },
          { key: 'gap', label: 'Space between the cards', type: 'select', options: [{ value: '0', label: 'None' }, { value: '2', label: '2 mm' }], showIf: (v) => v.paper === 'a4' },
          { key: 'dx', label: 'Move the back to the right (mm)', type: 'number', min: -10, max: 10, step: 0.5, showIf: (v) => v.paper === 'a4' && v.sides === 'both' },
          { key: 'dy', label: 'Move the back down (mm)', type: 'number', min: -10, max: 10, step: 0.5, showIf: (v) => v.paper === 'a4' && v.sides === 'both', hint: 'Only if your printer puts the back a little off. Print one sheet as a test first.' },
        ], { ...st, gap: String(st.gap) }, (k, v) => own(k, k === 'gap' ? Number(v) : k === 'dx' || k === 'dy' ? (Number.isFinite(v) ? Math.min(10, Math.max(-10, v)) : 0) : v)), tip),
      backupGroup(school, restored));
  }
  function restored() {
    st = clean(school.get('idcard'), hi, school.profile.session);
    build();
    data();
  }
  school.onOutside(() => {
    people.refresh();
    data();
  });
  out.el.insertBefore(wait, out.el.children[1]);
  root.append(stack(storageNote(school), h('div', { class: 'pp' }, form, out.el)));
  build();
  data();
  await draw();
};
export default mount;
