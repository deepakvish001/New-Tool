/** Vaccination list of a child from the birth date: due dates, ticks, calendar file and card. Kept on this device. */
import { h, stack, panel, button, busy, checkbox, field, icon, input, notice, row, segmented, select, setChildren, toast, copyText, downloadBlob, downloadText } from '../../lib/ui';
import type { ToolMount } from '../types';
import { injectStyle } from '../utilities/_kit';
import { keeper, entries, isoDay, newId, niceDate, okDate, okId, pageLang, raw, str, textInput, toolLink, type Lang } from '../utilities/_family-store';
import { makePdf, type Doc } from '../documents/_docs-studio';
import { loadFonts, wrap, type Surf } from '../documents/_docs-draw';
import { pageJpg, printDoc } from './_cards-print';
import { add, ageText, plan, toIcs, visits, type Child, type Given, type Mode, type Row, type Sex, type Status } from './_family-vaccine';

injectStyle(
  'family-vaccine',
  `
.vx-next{display:grid;gap:6px;padding:18px 20px;border-radius:var(--radius-lg);background:var(--deep);color:#fff}
.vx-next .k{opacity:.88}
.vx-next b{font:600 clamp(1.6rem,1.3rem + 1.3vw,2.2rem)/1.15 var(--display)}
.vx-next ul{margin:4px 0 0;padding-left:20px;line-height:1.5}
.vx-v{border-radius:18px;background:var(--surface);overflow:hidden}
.vx-v>summary{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:2px 12px;align-items:center;min-height:58px;padding:10px 16px;list-style:none}
.vx-v>summary::-webkit-details-marker{display:none}
.vx-v>summary b{display:block;font:600 1.14rem/1.25 var(--display)}
.vx-v>summary span{color:var(--text-2);font-variant-numeric:tabular-nums}
.vx-v>summary .icon{transition:transform .2s;color:var(--ink)}
.vx-v[open]>summary .icon{transform:rotate(180deg)}
.vx-d{display:grid;grid-template-columns:50px minmax(0,1fr) auto;gap:2px 10px;padding:9px 16px 9px 9px;border-top:1px solid var(--border);align-items:start}
.vx-tick{display:grid;place-items:center;width:46px;height:46px;border:0;border-radius:14px;background:none;cursor:pointer;color:var(--accent-ink)}
.vx-tick i{display:grid;place-items:center;width:28px;height:28px;border:2.5px solid var(--border-strong);border-radius:9px;background:var(--surface)}
.vx-tick .icon{opacity:0;font-size:17px;stroke-width:3.4}
.vx-tick[aria-pressed=true] i{background:var(--accent);border-color:var(--accent)}
.vx-tick[aria-pressed=true] .icon{opacity:1}
.vx-d .n{font-weight:600;line-height:1.3;padding-top:3px}
.vx-d .w{color:var(--text-2);font-size:.93rem;line-height:1.35}
.vx-d .s{display:flex;flex-direction:column;align-items:flex-end;gap:4px;text-align:right;font-variant-numeric:tabular-nums;padding-top:3px}
.vx-d .s small{color:var(--text-2);font-size:.9rem}
.vx-d .edit{grid-column:2/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;padding:8px 0 4px}
.vx-d .edit>:nth-child(n+3){grid-column:1/-1}
.vx-more{background:var(--surface)!important;color:var(--text)!important}
.vx-src a{display:inline-flex;align-items:center;min-height:44px}
.vx-list{color:var(--ink);font-weight:600;font-size:.88rem}
.vx-list.iap{color:var(--info)}
@media(max-width:560px){.vx-d{padding-right:12px}.vx-d .s{grid-column:2/-1;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:flex-start;text-align:left}.vx-d .edit{grid-column:1/-1;padding-left:6px}}
`,
);
const KEY = 'vaccination';
interface Data {
  kids: Child[];
}
const MODES: Mode[] = ['nis', 'both', 'iap'];
function clean(j: any): Data {
  const out: Data = { kids: [] };
  for (const x of Array.isArray(j?.kids) ? j.kids.slice(0, 40) : []) {
    if (!okId(x?.id) || out.kids.some((k) => k.id === x.id) || !okDate(x.dob)) continue;
    const given: Record<string, Given> = {};
    for (const [id, g] of entries(x.given)) if (okId(id) && g && typeof g === 'object') given[id] = { d: okDate(g.d) ? g.d : '', p: str(g.p), ...(g.skip === true ? { skip: true } : {}) };
    out.kids.push({ id: x.id, name: str(x.name, 40) || '?', dob: x.dob, sex: x.sex === 'g' || x.sex === 'b' ? x.sex : '', mode: MODES.includes(x.mode) ? x.mode : 'nis', je: x.je === true, given });
  }
  return out;
}

const NAMES: Record<Mode, { en: string; hi: string }> = {
  nis: { en: 'National Immunization Schedule', hi: 'राष्ट्रीय टीकाकरण सूची' },
  both: { en: 'National Immunization Schedule, with extra vaccines of the IAP', hi: 'राष्ट्रीय टीकाकरण सूची, IAP के अतिरिक्त टीकों के साथ' },
  iap: { en: 'IAP timetable 2025', hi: 'IAP की समय सूची 2025' },
};
const STATUS: Record<Status, [string, 'ok' | 'bad' | 'warn' | '']> = { given: ['Given', 'ok'], over: ['Time has passed', ''], late: ['Not ticked yet', 'warn'], now: ['Due now', 'ok'], soon: ['Coming up', ''], later: ['', ''] };

/** A4 card with all doses; the open ones have lines to fill in by hand. */
function card(c: Child, rows: Row[], l: Lang, today: string): Doc {
  const W = l === 'hi'
    ? { t: 'टीकाकरण कार्ड', dob: 'जन्म तारीख', age: 'उम्र', v: 'टीका', due: 'कब लगना है', got: 'कब लगा', place: 'जगह, हस्ताक्षर', made: 'Tuloza पर बनाया गया', on: 'को बना', skip: 'ज़रूरत नहीं', yes: 'लग चुका', g: 'सरकारी', i: 'IAP', foot: 'यह घर के लिए याद रखने की सूची है, सरकारी टीकाकरण कार्ड नहीं। कौन सा टीका कब लगेगा, यह डॉक्टर या ANM तय करते हैं और तारीख बदल सकती है।', src: 'सरकारी सूची: स्वास्थ्य मंत्रालय / PIB, 17 मार्च 2026। IAP: ACVIP समय सूची 2025, Indian Pediatrics, मई 2026।' }
    : { t: 'Vaccination card', dob: 'Date of birth', age: 'Age', v: 'Vaccine', due: 'Due', got: 'Given on', place: 'Place, signature', made: 'Made on Tuloza', on: 'printed on', skip: 'not needed', yes: 'given', g: 'Govt', i: 'IAP', foot: 'This is a list to remember dates at home, not the official vaccination card. The doctor or the ANM decides which vaccine is given when, and dates can change.', src: 'Government list: Ministry of Health / PIB, 17 March 2026. IAP: ACVIP timetable 2025, Indian Pediatrics, May 2026.' };
  const d = (x: string) => niceDate(x, l, { day: '2-digit', month: '2-digit', year: 'numeric' });
  const groups = visits(rows);
  const items: { h: number; draw: (s: Surf, yy: number) => void }[] = [];
  const INK = '#0b3f36';
  for (const g of groups) {
    items.push({ h: 7.6, draw: (s, yy) => (s.rect(12, yy, 186, 6.4, { fill: '#dff1ec' }), s.text(g.label[l], 14, yy + 4.6, { z: 10, b: true, c: INK })) });
    for (const r of g.rows) {
      const lines = wrap(r.name[l], c.mode === 'both' ? 70 : 82, { z: 9.5 });
      const hh = Math.max(7.4, lines.length * 4.4 + 3);
      items.push({
        h: hh,
        draw: (s, yy) => {
          s.rect(14, yy + 1.4, 3.6, 3.6, { stroke: '#4a6a63', lw: 0.3, r: 0.5 });
          if (r.got) s.path([['M', 14.7, yy + 3.2], ['L', 15.6, yy + 4.2], ['L', 17.2, yy + 1.9]], { stroke: '#0a7355', lw: 0.7 });
          lines.forEach((t, i) => s.text(t, 20, yy + 4.6 + i * 4.4, { z: 9.5, c: '#22303a' }));
          if (c.mode === 'both') s.text(r.list === 'nis' ? W.g : W.i, 93, yy + 4.6, { z: 8, c: r.list === 'nis' ? '#0a7355' : '#2458b0', max: 14 });
          s.text(d(r.due), 109, yy + 4.6, { z: 9.5, c: '#22303a', max: 24 });
          if (r.got) s.text(r.got.skip ? W.skip : r.got.d ? d(r.got.d) : W.yes, 136, yy + 4.6, { z: 9.5, b: true, c: '#0a7355', max: 24 });
          if (r.got?.p) s.text(r.got.p, 163, yy + 4.6, { z: 9, c: '#22303a', max: 34 });
          s.line(12, yy + hh - 0.6, 198, yy + hh - 0.6, '#d5e0dd', 0.15);
          for (const x of [107, 134, 161]) s.line(x, yy, x, yy + hh - 0.6, '#d5e0dd', 0.15);
        },
      });
    }
  }
  const pages: { yy: number; it: (typeof items)[number] }[][] = [[]];
  let yy = 47;
  items.forEach((it, i) => {
    const need = it.h + (it.h === 7.6 ? (items[i + 1]?.h ?? 0) : 0);
    if (yy + need > 274) {
      pages.push([]);
      yy = 27;
    }
    pages[pages.length - 1].push({ yy, it });
    yy += it.h;
  });
  return {
    w: 210, h: 297, file: `vaccination-card-${c.name.trim().replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 40) || 'child'}`,
    pages: pages.map((list, n) => (s: Surf) => {
      const top = n ? 14 : 33;
      if (!n) {
        s.rect(0, 0, 210, 29, { fill: '#0f5f50' });
        s.text(W.t, 12, 12.5, { z: 19, b: true, c: '#ffffff', max: 110 });
        s.text(NAMES[c.mode][l], 12, 20, { z: 9.5, c: '#d8efe9', max: 186 });
        s.text(c.name, 198, 12.5, { z: 15, b: true, c: '#ffffff', al: 'r', max: 72 });
        s.text(`${W.dob}: ${niceDate(c.dob, l, { day: 'numeric', month: 'long', year: 'numeric' })}`, 198, 20, { z: 9.5, c: '#d8efe9', al: 'r', max: 80 });
      }
      s.text(W.v, 20, top + 7, { z: 9.5, b: true, c: INK });
      s.text(W.due, 109, top + 7, { z: 9.5, b: true, c: INK, max: 24 });
      s.text(W.got, 136, top + 7, { z: 9.5, b: true, c: INK, max: 24 });
      s.text(W.place, 163, top + 7, { z: 9.5, b: true, c: INK, max: 34 });
      for (const p of list) p.it.draw(s, p.yy);
      s.para(W.foot, 12, 278, 186, { z: 7.8, c: '#4a5f69' });
      s.text(W.src, 12, 288.6, { z: 7.2, c: '#6a7880', max: 186 });
      s.text(`${W.made}, ${d(today)}. ${n + 1}/${pages.length}`, 198, 293, { z: 7, c: '#7b8890', al: 'r' });
    }),
  };
}
function toText(c: Child, rows: Row[], l: Lang, today: string): string {
  const d = (x: string) => niceDate(x, l);
  const w = l === 'hi' ? { t: 'टीके', given: 'लग चुके', due: 'अब लगने हैं', next: 'आगे', note: 'डॉक्टर या ANM से तारीख पक्की करें।', none: 'कोई नहीं' } : { t: 'Vaccines', given: 'Given', due: 'Due', next: 'Next', note: 'Confirm the dates with the doctor or the ANM.', none: 'none' };
  const list = (r: Row[], f: (x: Row) => string) => (r.length ? r.map((x) => `- ${x.name[l]}${f(x)}`) : [w.none]);
  const after = rows.filter((r) => r.status === 'soon' || r.status === 'later');
  const first = after.length ? after.reduce((a, b) => (b.due < a.due ? b : a)).due : '';
  return [
    `*${w.t}, ${c.name}* (${ageText(c.dob, today, l)})`, '', `*${w.due}*`, ...list(rows.filter((r) => r.status === 'now' || r.status === 'late'), (r) => `, ${d(r.due)}`),
    ...(first ? ['', `*${w.next}, ${d(first)}*`, ...list(after.filter((r) => r.due === first), () => '')] : []),
    '', `*${w.given}*`, ...list(rows.filter((r) => r.got && !r.got.skip), (r) => (r.got!.d ? `, ${d(r.got!.d)}` : '')), '', w.note,
  ].join('\n');
}

const mount: ToolMount = (root, ctx) => {
  const page = pageLang();
  const box = h('div', { class: 'fm' });
  const k = keeper<Data>({ key: KEY, app: 'tuloza-vaccination', file: 'vaccination-backup', empty: () => ({ kids: [] }), clean, count: (d) => d.kids.length, changed: () => ((form = null), draw()) });
  let today = isoDay();
  let cur = k.data.kids[0]?.id ?? '';
  let form: { kid: Child; isNew: boolean } | null = null;
  let edit = '';
  let place = '';
  let lang: Lang = page;
  let ring = 1;
  let more = false;
  /** Which visits the person opened or closed. */
  let shown: Record<string, boolean> = {};
  const kid = () => k.data.kids.find((x) => x.id === cur);
  const blank = (): Child => ({ id: newId(), name: '', dob: '', sex: '', mode: 'nis', je: false, given: {} });

  const care = () => notice('The doctor or the ANM decides which vaccine your child gets and when, and the dates can change. If your child was born early, is ill or has an allergy, ask before the visit.', 'info');

  function bar() {
    return h(
      'div',
      { class: 'fm-items' },
      k.data.kids.map((c) => h('button', { type: 'button', 'aria-pressed': String(c.id === cur && !form), onClick: () => ((cur = c.id), (form = null), (edit = ''), (shown = {}), draw()) }, raw(c.name), h('small', { 'data-no-translate': '' }, ageText(c.dob, today, page)))),
      h('button', { type: 'button', class: 'add', onClick: () => ((form = { kid: blank(), isNew: true }), draw()) }, icon('plus'), h('span', null, 'Add child')),
    );
  }

  function formPanel() {
    const c = structuredClone(form!.kid);
    const { isNew } = form!;
    const err = h('div');
    const je = checkbox('Our district gives the JE vaccine (Japanese encephalitis)', { checked: c.je, onChange: (v) => (c.je = v) });
    const save = () => {
      c.name = c.name.trim();
      const bad = !c.name ? 'Enter the name of the child.' : !okDate(c.dob) ? 'Enter the full birth date.' : c.dob > today ? 'The birth date is in the future.' : c.dob < add(today, { m: -12 * 19 }) ? 'The lists end at 18 years.' : '';
      if (bad) return setChildren(err, notice(bad, 'error'));
      const at = k.data.kids.findIndex((x) => x.id === c.id);
      if (at < 0) k.data.kids.push(c);
      else k.data.kids[at] = c;
      cur = c.id;
      form = null;
      shown = {};
      k.save();
      draw();
    };
    return panel(
      isNew ? 'Your child' : 'Change details',
      h(
        'form',
        { class: 'tk-col', onSubmit: (e: Event) => (e.preventDefault(), save()) },
        h('div', { class: 'fm-two' }, field('Name', textInput(c.name, (s) => (c.name = s), { max: 40, placeholder: page === 'hi' ? 'जैसे: आरव' : 'For example: Aarav' })), field('Birth date', input({ type: 'date', value: c.dob, max: today, onInput: (v) => (c.dob = v) }))),
        field('Girl or boy (only matters for the HPV vaccine)', segmented([{ value: '', label: 'Not said' }, { value: 'g', label: 'Girl' }, { value: 'b', label: 'Boy' }], { value: c.sex, onChange: (v) => (c.sex = v as Sex) })),
        field('Which list', segmented([{ value: 'nis', label: 'Government list' }, { value: 'both', label: 'Government and IAP extras' }, { value: 'iap', label: 'Full IAP list' }], { value: c.mode, onChange: (v) => (c.mode = v as Mode) }), 'The government list is free at health centres and anganwadis. The Indian Academy of Pediatrics (IAP) recommends more vaccines, which private doctors give for a fee.'),
        je,
        h('div', { class: 'tk-hint' }, 'JE is given only in some districts. Ask the ASHA or the health centre.'),
        err,
        row(
          button('Show the list', { variant: 'primary', icon: 'check', attrs: { type: 'submit' } }),
          k.data.kids.length > 0 && button('Cancel', { variant: 'ghost', onClick: () => ((form = null), draw()) }),
          !isNew &&
            button('Delete', {
              variant: 'danger', icon: 'trash',
              onClick: () => {
                if (!confirm('Delete this child with all ticks and dates?')) return;
                k.data.kids = k.data.kids.filter((x) => x.id !== c.id);
                cur = k.data.kids[0]?.id ?? '';
                form = null;
                k.save();
                draw();
              },
            }),
        ),
      ),
    );
  }

  function doseRow(c: Child, r: Row): HTMLElement {
    const [word, kind] = STATUS[r.status];
    const tick = h('button', {
      type: 'button', class: 'vx-tick', 'aria-pressed': String(!!r.got), 'aria-label': page === 'hi' ? `${r.name.hi}: लग गया` : `${r.name.en}: given`,
      onClick: () => {
        if (r.got) {
          delete c.given[r.id];
          edit = '';
        } else {
          // Near its time the tick most likely means today; for old doses the date is asked.
          c.given[r.id] = { d: r.status === 'now' && r.due >= add(today, { d: -14 }) ? today : '', p: place };
          edit = r.id;
        }
        k.save();
        draw();
      },
    }, h('i', null, icon('check')));
    const editor = () => {
      const g = c.given[r.id];
      const put = () => k.save();
      return h(
        'div',
        { class: 'edit' },
        field('Given on', input({ type: 'date', value: g.d, min: c.dob, max: today, onChange: (v) => {
          if (v && (!okDate(v) || v < c.dob || v > today)) return toast('Choose a date between birth and today', 'error');
          g.d = v;
          put();
          draw();
        } })),
        field('Place', textInput(g.p, (s) => ((g.p = place = s.trim()), put()), { placeholder: page === 'hi' ? 'जैसे: प्राथमिक स्वास्थ्य केंद्र' : 'For example: health centre' })),
        checkbox('Not needed, the doctor said so', { checked: !!g.skip, onChange: (v) => {
          if (v) g.skip = true;
          else delete g.skip;
          put();
          draw();
        } }),
        row(button('Done', { size: 'sm', icon: 'check', onClick: () => ((edit = ''), draw()) })),
      );
    };
    return h(
      'div',
      { class: 'vx-d' },
      tick,
      h(
        'div',
        null,
        h('div', { class: 'n', 'data-no-translate': '' }, r.name[page]),
        h('div', { class: 'w', 'data-no-translate': '' }, r.why[page]),
        c.mode === 'both' ? h('div', { class: `vx-list ${r.list}` }, r.list === 'nis' ? 'Government list, free' : 'Extra, IAP') : null,
        r.note && r.status !== 'given' ? h('div', { class: 'w', 'data-no-translate': '' }, r.note[page]) : null,
        r.moved && !r.got ? h('div', { class: 'w' }, 'Moved, because the dose before was given later and a gap is needed.') : null,
        r.status === 'over' ? h('div', { class: 'w' }, 'The list does not give this dose at the present age any more. Ask the doctor what fits now.') : null,
      ),
      h(
        'div',
        { class: 's' },
        r.got
          ? [h('span', { class: 'tk-badge ok' }, r.got.skip ? 'Not needed' : 'Given'), r.got.d ? h('small', { 'data-no-translate': '' }, niceDate(r.got.d, page)) : null, edit !== r.id ? button('Change', { size: 'sm', variant: 'ghost', onClick: () => ((edit = r.id), draw()) }) : null]
          : [h('small', { 'data-no-translate': '' }, niceDate(r.due, page)), word ? h('span', { class: `tk-badge ${kind}` }, word) : null],
      ),
      edit === r.id && r.got ? editor() : null,
    );
  }

  function exportPanel(c: Child) {
    const doc = async () => (await loadFonts(), card(c, plan(c, today), lang, today));
    const act = (label: string, ic: string, fn: () => Promise<unknown>, variant?: 'primary') => {
      const b: HTMLButtonElement = button(label, { icon: ic, variant, onClick: () => busy(b, fn).catch((e) => toast(e?.message ?? String(e), 'error', 4000)) });
      return b;
    };
    return panel(
      'Reminders and card',
      h(
        'div',
        { class: 'tk-col' },
        field('Remind me', select([{ value: '1', label: 'The day before and on the day' }, { value: '3', label: '3 days before and on the day' }, { value: '7', label: '7 days before and on the day' }, { value: '0', label: 'Only on the day' }], { value: String(ring), onChange: (v) => (ring = Number(v)) })),
        button('Calendar file (.ics)', {
          icon: 'calendar', variant: 'primary',
          onClick: () => {
            const { text, count } = toIcs(c, today, ring, lang);
            if (!count) return toast('Nothing on this list is still to come');
            downloadText(text, `vaccines-${c.name.replace(/[\\/:*?"<>|\s]+/g, '-')}.ics`, 'text/calendar;charset=utf-8');
          },
        }),
        h('div', { class: 'tk-hint' }, 'Open the file on your phone and the calendar app takes over all dates still to come, with an alarm at 9 in the morning. In Google Calendar on a computer use Settings, Import. After a change here, make the file again.'),
        field('Language of the card and messages', segmented([{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' }], { value: lang, onChange: (v) => (lang = v as Lang) })),
        row(
          act('PDF card', 'file-text', async () => {
            const d = await doc();
            downloadBlob(makePdf(d), `${d.file}.pdf`);
          }),
          act('Picture', 'image', async () => {
            const d = await doc();
            for (let i = 0; i < d.pages.length; i++) downloadBlob(await pageJpg(d, i, 150), `${d.file}${d.pages.length > 1 ? `-${i + 1}` : ''}.jpg`);
          }),
          act('Print', 'printer', async () => printDoc(await doc())),
          button('WhatsApp', { icon: 'phone', title: 'Opens WhatsApp with the text ready. You press send.', onClick: () => window.open(`https://wa.me/?text=${encodeURIComponent(toText(c, plan(c, today), lang, today))}`, '_blank', 'noopener') }),
          button('Copy text', { icon: 'copy', onClick: async () => (await copyText(toText(c, plan(c, today), lang, today)), toast('Copied')) }),
        ),
        h('div', { class: 'tk-hint' }, 'Hindi letters are placed in the PDF as a picture. They print well but cannot be searched there.'),
      ),
    );
  }
  const sources = () =>
    panel(
      'Where the lists come from',
      h(
        'div',
        { class: 'tk-col vx-src' },
        h('div', null, h('b', null, 'Government list:'), ' ', h('span', null, 'the National Immunization Schedule as printed for the Ministry of Health by the Press Information Bureau on 17 March 2026, with the age limits and gaps from the ministry\'s material for health workers.'), ' ', h('a', { href: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/mar/doc2026320830601.pdf', target: '_blank', rel: 'noopener' }, 'Open the document')),
        h('div', null, h('b', null, 'IAP list:'), ' ', h('span', null, 'the immunization timetable 2025 of the Indian Academy of Pediatrics, printed in Indian Pediatrics in May 2026.'), ' ', h('a', { href: 'https://www.indianpediatrics.net/may2026/311.pdf', target: '_blank', rel: 'noopener' }, 'Open the article')),
        h('div', { class: 'tk-hint' }, 'Left out: vaccines only for special risks (meningococcal, rabies after a bite, cholera, yellow fever, the RSV injection), catch-up plans for children who start late, and Td for pregnant women. States can add vaccines of their own.'),
        h('div', { class: 'tk-hint' }, h('span', null, 'The official digital record of the government is U-WIN. Your entries here are not sent there.')),
      ),
    );

  function draw() {
    today = isoDay();
    if (!kid()) cur = k.data.kids[0]?.id ?? '';
    const c = kid();
    if (form || !c) {
      form ??= { kid: blank(), isNew: true };
      return setChildren(box, k.warn, k.data.kids.length > 0 && bar(), formPanel(), care(), !k.data.kids.length && sources(), !k.data.kids.length && panel('Backup', k.backup()));
    }
    const rows = plan(c, today);
    const late = rows.filter((r) => r.status === 'late');
    const now = rows.filter((r) => r.status === 'now');
    const after = rows.filter((r) => r.status === 'soon' || r.status === 'later');
    const first = after.length ? after.reduce((a, b) => (b.due < a.due ? b : a)).due : '';
    /** Dose 2 can not come before dose 1: go back to the first dose of the series that has no tick. */
    const start = (r: Row): Row => {
      const before = r.after && !r.got ? rows.find((x) => x.id === r.after!.id && !x.got && x.status !== 'over') : undefined;
      return before ? start(before) : r;
    };
    const next = now.length ? [...new Set(now.map(start))] : after.filter((r) => r.due === first);
    const days = first ? Math.round((Date.parse(first) - Date.parse(today)) / 864e5) : 0;
    const names = (l: Row[]) => h('ul', { 'data-no-translate': '' }, l.map((r) => h('li', null, r.name[page])));
    const vs = visits(rows);
    const list = vs.map((v) => {
      const key = v.label.en + v.rows[0].id;
      const done = v.rows.filter((r) => r.got).length;
      const auto = v.rows.some((r) => r.status === 'now' || r.id === edit) || v.rows.includes(next[0]) || (late.length <= 6 && v.rows.some((r) => r.status === 'late'));
      const el = h(
        'details',
        { class: 'vx-v', open: shown[key] ?? auto ? true : undefined },
        h('summary', null, h('div', null, h('b', { 'data-no-translate': '' }, v.label[page]), h('span', { 'data-no-translate': '' }, niceDate(v.rows[0].due, page))), done < v.rows.length ? h('span', null, `${done} of ${v.rows.length} ticked`) : h('span', { class: 'tk-badge ok' }, 'Done'), icon('chevron-down')),
        v.rows.map((r) => doseRow(c, r)),
      );
      el.addEventListener('toggle', () => (shown[key] = el.open));
      return el;
    });
    const past = rows.filter((r) => r.status === 'late' || r.status === 'over');
    // Years ahead there is only a long row of dates: the next three visits are enough at first.
    const ahead = list.filter((_, i) => vs[i].rows.every((r) => r.status === 'later' || r.status === 'soon'));
    const hidden = more || ahead.length < 5 ? [] : ahead.slice(3);
    hidden.forEach((el) => (el.hidden = true));
    const all = past.length > 5 &&
      notice(
        h('div', { class: 'tk-col', style: 'gap:8px' }, h('span', null, 'Starting with an older child? If the card shows that everything up to now was given, tick it all at once. You can add the dates later.'), row(button('Tick everything up to today', { size: 'sm', icon: 'check', onClick: () => {
          for (const r of past) c.given[r.id] = { d: '', p: '' };
          k.save();
          shown = {};
          draw();
        } }))),
        'info',
      );
    setChildren(
      box,
      k.warn,
      bar(),
      h(
        'div',
        { class: 'fm-main' },
        h(
          'div',
          { class: 'tk-col' },
          next.length
            ? h('div', { class: 'vx-next' }, h('span', { class: 'k' }, now.length ? 'Due now' : 'Next visit'), h('b', null, now.length ? h('span', null, 'Go to the health centre or the doctor') : raw(niceDate(first, page, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))), now.length ? null : h('span', { class: 'k' }, days === 1 ? 'Tomorrow' : `In ${days} days`), names(next))
            : h('div', { class: 'vx-next' }, h('b', null, late.length ? 'Nothing more to come on this list' : 'Everything on this list is ticked')),
          late.length > 0 && notice(h('div', null, h('span', null, late.length === 1 ? 'One vaccine is not ticked although its usual time is over. If it was missed, it can mostly still be given: ask the doctor or the ANM. The series does not start again from the first dose.' : `${late.length} vaccines are not ticked although their usual time is over. If they were missed, most can still be given: ask the doctor or the ANM. A series does not start again from the first dose.`)), 'warn'),
          all,
          ...list,
          hidden.length > 1 && button('Show all later dates', { icon: 'chevron-down', attrs: { class: 'tk-btn vx-more' }, onClick: () => ((more = true), draw()) }),
        ),
        h(
          'div',
          { class: 'tk-col' },
          panel(
            { title: ' ', actions: [button('Change details', { size: 'sm', icon: 'pen', onClick: () => ((form = { kid: c, isNew: false }), draw()) })], class: 'vx-who' },
            h('div', { class: 'fm-sum' }, h('div', null, h('span', null, 'Birth date'), raw(niceDate(c.dob, page))), h('div', null, h('span', null, 'Age'), raw(ageText(c.dob, today, page))), h('div', null, h('span', null, 'Ticked'), raw(`${rows.filter((r) => r.got).length} / ${rows.length}`))),
            field('Which list', select([{ value: 'nis', label: 'Government list' }, { value: 'both', label: 'Government and IAP extras' }, { value: 'iap', label: 'Full IAP list' }], { value: c.mode, onChange: (v) => ((c.mode = v as Mode), k.save(), (shown = {}), draw()) })),
          ),
          care(),
          exportPanel(c),
          sources(),
          panel(null, h('div', null, h('span', null, 'For the age in weeks, months and days open the'), ' ', toolLink('baby-age-calculator', 'baby age calculator', false), '.')),
          panel('Backup', k.backup()),
        ),
      ),
    );
    box.querySelector('.vx-who .tk-panel-title > span')!.replaceChildren(raw(c.name));
  }
  draw();
  root.append(stack(box));
  // A page left open over midnight gets the new day.
  const onShow = () => !document.hidden && !form && isoDay() !== today && draw();
  document.addEventListener('visibilitychange', onShow);
  const end = () => (k.end(), document.removeEventListener('visibilitychange', onShow));
  ctx.signal.addEventListener('abort', end);
  return end;
};
export default mount;
