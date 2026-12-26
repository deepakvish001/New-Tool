/** Contacts from .vcf files to Excel, CSV, Google Contacts CSV or a cleaned .vcf. */
import type { ToolMount } from '../types';
import { button, debounce, downloadBlob, downloadZip, dropzone, field, fmt, h, input, notice, panel, persisted, segmented, select, setChildren, stack, statGrid, toast } from '../../lib/ui';
import { measureWidths } from './_grid';
import { csvOf, dateCell, dateText, type Cell } from './_sheets-cells';
import { check, Engine, fitGrid, grid, jobBar, own, pl, savedOptions } from './_sheets-ui';
import { doubles, join, onceEach, phoneAs, type Contact } from './_sheets-vcf';
import { SAMPLE_VCF } from './_sheets-samples';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const START = { layout: 'wide', phone: 'same', labels: true, doubles: 'none', split: 0 };
type Opts = typeof START;

const mount: ToolMount = (root, ctx) => {
  const engine = new Engine(ctx);
  const jobs = jobBar(engine);
  const store = persisted<unknown>('vcf-to-excel', null);
  const o: Opts = savedOptions(store.get(), START, { layout: ['wide', 'long'], phone: ['same', 'plus', 'ten'], doubles: ['none', 'number', 'name'] });
  const save = () => store.set(o);
  let all: Contact[] = [];
  /** Each shown contact with the cards it was made of. */
  let list: { c: Contact; from: Contact[] }[] = [];
  let shown: typeof list = [];
  let base = 'contacts';

  const msg = h('div', { class: 'sh-warn' });
  const out = h('div', { class: 'tk-col', hidden: true });
  const stats = statGrid();
  const dupBox = h('div', { class: 'tk-col' });
  const g = grid(420);
  const search = input({ type: 'search', placeholder: 'Search name, number, company', attrs: { 'aria-label': 'Search' }, onInput: debounce(() => draw(), 150) });
  const none = h('div', { class: 'sh-empty', hidden: true }, 'No contact matches this search.');

  async function read(files: File[]) {
    setChildren(msg);
    const r = await jobs.job('Reading the contacts…', (p) => engine.run<{ contacts: Contact[]; bad: number; versions: string[]; none: string[] }>('vcf', { files }, p), (e) => setChildren(msg, notice(e.message, 'error')));
    if (!r) return;
    const notes: HTMLElement[] = [];
    if (r.none.length) notes.push(notice(h('span', null, h('span', null, 'No contacts found in:'), ' ', own(r.none.join(', '))), r.contacts.length ? 'warn' : 'error'));
    if (r.bad) notes.push(notice(`Empty or broken cards in the file: ${r.bad}. What could be read is in the list.`, 'warn'));
    setChildren(msg, ...notes);
    out.hidden = !r.contacts.length;
    if (!r.contacts.length) return;
    all = r.contacts;
    base = files.length === 1 ? files[0].name.replace(/\.[^.]*$/, '') : 'contacts';
    search.value = '';
    build();
  }

  function build() {
    const groups = doubles(all, o.doubles === 'name');
    const extra = groups.reduce((a, x) => a + x.length - 1, 0);
    if (o.doubles === 'none') list = all.map((c) => ({ c, from: [c] }));
    else {
      const head = new Map(groups.map((x) => [x[0], x]));
      const gone = new Set(groups.flatMap((x) => x.slice(1)));
      list = all.flatMap((c, i) => {
        if (gone.has(i)) return [];
        const from = (head.get(i) ?? [i]).map((k) => all[k]);
        return [{ c: onceEach(from.length > 1 ? join(from) : c), from }];
      });
    }
    stats.update([
      { label: 'Contacts', value: fmt(list.length) },
      { label: 'With a number', value: fmt(list.filter((x) => x.c.phones.length).length) },
      { label: 'With an email', value: fmt(list.filter((x) => x.c.emails.length).length) },
      { label: 'With a photo', value: fmt(list.filter((x) => x.c.photo).length) },
    ]);
    const names = (x: number[]) => own(x.map((i) => all[i].name || all[i].phones[0]?.value || all[i].emails[0]?.value).join(', '));
    setChildren(
      dupBox,
      field(
        'Contacts with the same number',
        segmented(
          [
            { value: 'none', label: 'Keep all' },
            { value: 'number', label: 'Make one of them' },
            { value: 'name', label: 'Only if the name is the same' },
          ],
          { value: o.doubles, onChange: (v) => ((o.doubles = v), save(), build()) },
        ),
        '+91, 0 and spaces in front are ignored. The fullest contact stays and gets the other numbers and emails. Other names go into the column "Also saved as".',
      ),
      groups.length
        ? h(
            'details',
            { class: 'sh-more' },
            h('summary', null, o.doubles === 'none' ? `Same number: ${pl(groups.length, 'group', 'groups')}, ${pl(extra, 'contact', 'contacts')} too many` : `Joined: ${pl(groups.length, 'group', 'groups')}, ${pl(extra, 'contact', 'contacts')} fewer`),
            h('ul', { class: 'sh-steps sh-scroll' }, groups.slice(0, 300).map((x) => h('li', null, names(x)))),
          )
        : h('div', { class: 'tk-hint' }, 'No number is saved twice.'),
    );
    draw();
  }

  function draw() {
    const q = search.value.trim().toLowerCase();
    const qd = q.replace(/[^\d]/g, '');
    shown = !q ? list : list.filter(({ c }) => [c.name, c.nick, c.company, c.title, c.note, ...c.also, ...c.groups, ...c.emails.map((e) => e.value), ...c.addresses.map((a) => a.value)].some((v) => v.toLowerCase().includes(q)) || (qd.length > 2 && c.phones.some((p) => p.value.replace(/\D/g, '').includes(qd))));
    none.hidden = shown.length > 0;
    g.hidden = !shown.length;
    const t = sheet(shown.map((x) => x.c));
    const rows = t.rows.map((r) => r.map((c) => (typeof c === 'object' ? c.w : String(c))));
    const w = measureWidths(t.headers.map((name) => ({ name })), rows.slice(0, 80));
    fitGrid(g, rows.length, 420);
    g.setSource({ rowCount: rows.length, columns: t.headers.map((name, i) => ({ name, width: Math.min(w[i], i ? 240 : 180) })), getCell: (r, c) => rows[r]?.[c] ?? '' });
    count.textContent = q ? `${fmt(shown.length)} of ${fmt(list.length)} contacts. The files get only these.` : '';
  }
  const count = h('div', { class: 'tk-hint' });

  const day = (s: string): Cell => {
    const d = dateText(s);
    if (Number.isFinite(d)) return { ...dateCell(d), z: 'dd-mm-yyyy', w: s.split('-').reverse().join('-') };
    const m = /^--(\d\d)-(\d\d)$/.exec(s);
    return m ? `${Number(m[2])} ${MONTHS[Number(m[1]) - 1] ?? m[1]}` : s;
  };
  function sheet(cs: Contact[]): { headers: string[]; rows: Cell[][] } {
    const phone = (s: string) => phoneAs(s, o.phone as 'same');
    const has = (f: (c: Contact) => unknown) => cs.some((c) => !!f(c));
    const most = (f: (c: Contact) => unknown[]) => cs.reduce((a, c) => Math.max(a, f(c).length), 0);
    const cols: [string, (c: Contact, i: number) => Cell][] = [['Name', (c) => c.name]];
    if (has((c) => c.also.length)) cols.push(['Also saved as', (c) => c.also.join(', ')]);
    const list = (name: string, f: (c: Contact) => { label: string; value: string }[], show = (s: string) => s) => {
      const n = most(f);
      for (let k = 0; k < n; k++) {
        cols.push([n > 1 ? `${name} ${k + 1}` : name, (c) => (f(c)[k] ? show(f(c)[k].value) : '')]);
        if (o.labels) cols.push([n > 1 ? `${name} ${k + 1} label` : `${name} label`, (c) => f(c)[k]?.label ?? '']);
      }
    };
    if (o.layout === 'wide') list('Phone', (c) => c.phones, phone);
    else cols.push(['Phone', (c, i) => (c.phones[i] ? phone(c.phones[i].value) : '')], ['Phone label', (c, i) => c.phones[i]?.label ?? '']);
    list('Email', (c) => c.emails);
    const one: [string, (c: Contact) => Cell][] = [
      ['Company', (c) => c.company],
      ['Department', (c) => c.department],
      ['Job title', (c) => c.title],
    ];
    for (const x of one) if (has(x[1])) cols.push(x);
    list('Address', (c) => c.addresses);
    const two: [string, (c: Contact) => Cell][] = [
      ['Birthday', (c) => (c.birthday ? day(c.birthday) : '')],
      ['Anniversary', (c) => (c.anniversary ? day(c.anniversary) : '')],
      ['Website', (c) => c.sites.map((s) => s.value).join(', ')],
      ['Notes', (c) => c.note],
      ['Groups', (c) => c.groups.join(', ')],
      ['Nickname', (c) => c.nick],
      ['Prefix', (c) => c.prefix],
      ['First name', (c) => c.first],
      ['Middle name', (c) => c.middle],
      ['Last name', (c) => c.last],
      ['Suffix', (c) => c.suffix],
      ['Photo', (c) => (c.photo ? 'Yes' : '')],
    ];
    for (const x of two) if (has(x[1])) cols.push(x);
    const rows = cs.flatMap((c) => (o.layout === 'wide' ? [0] : c.phones.length ? c.phones.map((_, i) => i) : [0]).map((i) => cols.map((x) => x[1](c, i))));
    return { headers: cols.map((x) => x[0]), rows };
  }
  /** Column names as Google Contacts writes them in its own export. */
  function google(cs: Contact[]): Cell[][] {
    const n = (f: (c: Contact) => unknown[]) => Math.max(1, cs.reduce((a, c) => Math.max(a, f(c).length), 0));
    const np = n((c) => c.phones);
    const ne = n((c) => c.emails);
    const na = n((c) => c.addresses);
    const ns = n((c) => c.sites);
    const idx = (k: number) => Array.from({ length: k }, (_, i) => i);
    const head = ['First Name', 'Middle Name', 'Last Name', 'Name Prefix', 'Name Suffix', 'Nickname', 'Organization Name', 'Organization Title', 'Organization Department', 'Birthday', 'Notes', 'Labels', ...idx(ne).flatMap((i) => [`E-mail ${i + 1} - Label`, `E-mail ${i + 1} - Value`]), ...idx(np).flatMap((i) => [`Phone ${i + 1} - Label`, `Phone ${i + 1} - Value`]), ...idx(na).flatMap((i) => ['Label', 'Street', 'Extended Address', 'City', 'PO Box', 'Region', 'Postal Code', 'Country'].map((x) => `Address ${i + 1} - ${x}`)), ...idx(ns).flatMap((i) => [`Website ${i + 1} - Label`, `Website ${i + 1} - Value`])];
    return [head, ...cs.map((c) => [
      c.first || (c.last || c.name === c.company ? '' : c.name), c.middle, c.last, c.prefix, c.suffix, c.nick, c.company, c.title, c.department, c.birthday, [c.note, c.also.length ? `Also saved as: ${c.also.join(', ')}` : ''].filter(Boolean).join('\n'), ['* myContacts', ...c.groups].join(' ::: '),
      ...idx(ne).flatMap((i) => [c.emails[i] ? (c.emails[i].label === 'Email' ? '' : c.emails[i].label) : '', c.emails[i]?.value ?? '']),
      ...idx(np).flatMap((i) => [c.phones[i] ? (c.phones[i].label === 'Phone' ? '' : c.phones[i].label) : '', c.phones[i] ? phoneAs(c.phones[i].value, o.phone as 'same') : '']),
      ...idx(na).flatMap((i) => { const a = c.addresses[i]; return a ? [a.label === 'Address' ? '' : a.label, a.street, a.extra, a.city, a.box, a.region, a.code, a.country] : ['', '', '', '', '', '', '', '']; }),
      ...idx(ns).flatMap((i) => [c.sites[i] ? (c.sites[i].label === 'Website' ? '' : c.sites[i].label) : '', c.sites[i]?.value ?? '']),
    ])];
  }
  async function files(kind: 'xlsx' | 'csv' | 'google' | 'vcf', btn: HTMLButtonElement) {
    if (!shown.length) return toast('Nothing to download');
    const per = o.split >= 1 ? Math.floor(o.split) : shown.length;
    const parts: (typeof shown)[] = [];
    for (let i = 0; i < shown.length; i += per) parts.push(shown.slice(i, i + per));
    if (parts.length > 2000) return toast('That makes too many files. Use a larger number.', 'error');
    btn.disabled = true;
    await jobs.job('Making the file…', async (prog) => {
      const made: { name: string; data: Blob }[] = [];
      for (const [i, p] of parts.entries()) {
        const name = parts.length > 1 ? `${base}-${String(i + 1).padStart(String(parts.length).length, '0')}` : base;
        const cs = p.map((x) => x.c);
        if (kind === 'xlsx') {
          const t = sheet(cs);
          made.push({ name: `${name}.xlsx`, data: await engine.run<Blob>('build', { sheets: [{ name: 'Contacts', rows: [t.headers, ...t.rows], freeze: 1, freezeCols: 1, filter: 1 }] }, parts.length > 1 ? undefined : prog) });
        } else if (kind === 'vcf') made.push({ name: `${name}${o.doubles === 'none' && parts.length === 1 ? '-copy' : ''}.vcf`, data: await engine.run<Blob>('vcfOut', { groups: p.map((x) => x.from) }) });
        else {
          const t = kind === 'google' ? google(cs) : [sheet(cs).headers as Cell[], ...sheet(cs).rows];
          made.push({ name: `${name}${kind === 'google' ? '-google' : ''}.csv`, data: new Blob([csvOf(t, kind !== 'google')], { type: 'text/csv;charset=utf-8' }) });
        }
        if (parts.length > 1) prog((i + 1) / parts.length);
      }
      if (made.length === 1) downloadBlob(made[0].data, made[0].name);
      else await downloadZip(made, `${base}-${kind}.zip`);
    }, (e) => setChildren(msg, notice(e.message, 'error')));
    btn.disabled = false;
  }
  const dl = (label: string, kind: 'xlsx' | 'csv' | 'google' | 'vcf', primary = false) => {
    const b = button(label, { icon: 'download', variant: primary ? 'primary' : 'secondary', onClick: () => files(kind, b) });
    return b;
  };
  const splitIn = input({ type: 'number', value: o.split || '', placeholder: 'All in one', attrs: { min: 1, inputmode: 'numeric' }, onInput: (v) => ((o.split = Math.max(0, Math.floor(Number(v) || 0))), save()) });

  setChildren(
    out,
    stats,
    panel('Contacts saved twice', dupBox),
    panel(
      'Your contacts',
      h('div', { class: 'tk-col' },
        search, count, g, none,
        h('div', { class: 'tk-options sh-opts' },
          field('Contacts with several numbers', select([{ value: 'wide', label: 'One row, more columns' }, { value: 'long', label: 'One row for each number' }], { value: o.layout, onChange: (v) => ((o.layout = v), save(), draw()) })),
          field('Write numbers', select([{ value: 'same', label: 'As in the file' }, { value: 'plus', label: 'With +91 in front' }, { value: 'ten', label: 'Only the 10 digits' }], { value: o.phone, onChange: (v) => ((o.phone = v), save(), draw()) }), 'Only Indian numbers are changed.'),
          field('Contacts per file', splitIn, 'Leave empty for one file.'),
          check('Columns with the labels (Mobile, Home, Work)', o.labels, (v) => ((o.labels = v), save(), draw())),
        ),
      ),
    ),
    panel(
      'Download',
      h('div', { class: 'tk-col' },
        h('div', { class: 'sh-dl' }, dl('Excel (.xlsx)', 'xlsx', true), dl('CSV', 'csv'), dl('Google Contacts CSV', 'google'), dl('Contacts (.vcf)', 'vcf')),
        h('div', { class: 'tk-hint' }, 'In the Excel file every number is text, so nothing turns into 9.87E+09 and + or 0 in front stays. Excel itself shortens long numbers when it opens a CSV, so use CSV for other apps. Google Contacts takes up to 3,000 contacts at once: split a longer list. The .vcf file keeps the photos.'),
      ),
    ),
  );

  const sampleBtn = button('Try with a sample', { size: 'sm', variant: 'ghost', attrs: { class: 'tk-btn sm ghost sh-tap' }, onClick: () => read([new File([SAMPLE_VCF], 'sample-contacts.vcf', { type: 'text/vcard' })]) });
  root.append(
    stack(
      dropzone({ ctx, accept: '.vcf,.vcard,text/vcard,text/x-vcard,text/directory', multiple: true, label: 'Choose one or more .vcf files', hint: 'Your contacts stay on this device. Nothing is uploaded.', onFiles: read }),
      h('div', null, sampleBtn),
      jobs.el,
      msg,
      out,
    ),
  );
};
export default mount;
