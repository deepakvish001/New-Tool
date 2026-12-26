/** An Excel list, a CSV file or pasted rows to contacts for the phone. */
import type { ToolMount } from '../types';
import { button, debounce, downloadBlob, downloadZip, field, fmt, h, input, notice, panel, persisted, segmented, select, setChildren, stack, statGrid, table, toast } from '../../lib/ui';
import { dateText, ymd } from './_sheets-cells';
import { check, Engine, fileName, jobBar, own, savedOptions, tableSource, type Picked } from './_sheets-ui';
import { digits, empty, phoneKey, writeVcf, type Contact } from './_sheets-vcf';
import { samplePhones } from './_sheets-samples';

const ROLES = [
  { value: '', label: 'Leave out' },
  { value: 'name', label: 'Full name' },
  { value: 'first', label: 'First name' },
  { value: 'middle', label: 'Middle name' },
  { value: 'last', label: 'Last name' },
  { value: 'mobile', label: 'Mobile number' },
  { value: 'home', label: 'Home number' },
  { value: 'work', label: 'Work number' },
  { value: 'email', label: 'Email' },
  { value: 'company', label: 'Company' },
  { value: 'title', label: 'Job title' },
  { value: 'address', label: 'Address' },
  { value: 'city', label: 'City' },
  { value: 'pin', label: 'PIN code' },
  { value: 'birthday', label: 'Birthday' },
  { value: 'group', label: 'Group' },
  { value: 'before', label: 'Put before the name' },
  { value: 'after', label: 'Put after the name' },
  { value: 'note', label: 'Note' },
  { value: 'site', label: 'Website' },
];
const WORDS: [RegExp, string][] = [
  [/label$|^(s\.? ?no|sr|sl|क्र|क्रम|serial|roll|रोल|id$)/i, ''],
  [/(father|mother|guardian|parent|husband|पिता|माता|पति).*(name|नाम)|^(father|mother|पिता|माता)$/i, 'note'],
  [/e-?mail|ईमेल|मेल/i, 'email'],
  [/(land ?line|home|residence|ghar|घर).*(no|num|phone|tel|नं|फ)/i, 'home'],
  [/(office|work|दफ).*(no|num|phone|tel|नं|फ)/i, 'work'],
  [/mob|phone|whats ?app|cell|contact ?(no|num|number)|^contact$|^tel|^number$|मोबाइल|मोबाईल|फोन|फ़ोन|व्हाट्स|संपर्क|^नंबर$/i, 'mobile'],
  [/first ?name|given ?name|पहला नाम/i, 'first'],
  [/middle ?name/i, 'middle'],
  [/last ?name|surname|family ?name|उपनाम|सरनेम/i, 'last'],
  [/company|firm|shop|organi[sz]ation|dukan|कंपनी|दुकान|फर्म|संस्था/i, 'company'],
  [/name|naam|नाम/i, 'name'],
  [/designation|job|title|post$|पद/i, 'title'],
  [/pin ?code|^pin$|zip|postal|पिन/i, 'pin'],
  [/address|पता/i, 'address'],
  [/city|town|village|शहर|गाँव|गांव/i, 'city'],
  [/birth|dob|जन्म/i, 'birthday'],
  [/group|category|label|ग्रुप|समूह/i, 'group'],
  [/web|url/i, 'site'],
  [/note|remark|comment|टिप्पणी/i, 'note'],
];
/** What a column is, from its name and, without a name, from what is in it. */
function roles(t: Picked): string[] {
  const out = t.headers.map((x) => WORDS.find(([re]) => re.test(x.trim()))?.[1] ?? '');
  const share = (j: number, f: (s: string) => boolean) => (t.sample[j].length ? t.sample[j].filter(f).length / t.sample[j].length : 0);
  const mobile = (s: string) => /(^|\D)(\+?91|0)?[6-9]\d{4}[\s-]?\d{5}/.test(digits(s));
  if (!out.some((r) => /mobile|home|work/.test(r))) t.headers.forEach((_, j) => !out[j] && share(j, mobile) > 0.6 && (out[j] = 'mobile'));
  // A column under any name in which every value is a full mobile number, such as "Alternate" or "Papa".
  t.headers.forEach((x, j) => !out[j] && !/account|a\/c|khata|खाता|aadha+r|आधार/i.test(x) && share(j, (s) => /^(\+?91[\s-]*|0)?[6-9]\d{4}[\s-]?\d{5}$/.test(digits(s))) > 0.7 && (out[j] = 'mobile'));
  if (!out.includes('email')) t.headers.forEach((_, j) => !out[j] && share(j, (s) => /^\S+@\S+\.\S+$/.test(s)) > 0.6 && (out[j] = 'email'));
  if (!out.some((r) => /name|first|last/.test(r))) {
    const j = t.headers.findIndex((_, i) => !out[i] && share(i, (s) => /^[\p{L}\p{M}\s.'()-]{3,}$/u.test(s)) > 0.7);
    if (j >= 0) out[j] = 'name';
  }
  // Only one column can be the full name.
  let seen = false;
  return out.map((r) => (r === 'name' ? (seen ? 'note' : ((seen = true), r)) : r));
}

interface Bad {
  at: number;
  name: string;
  value: string;
  why: string;
}
const CODE = /^\d{1,4}$/;
/** A number ready for the phone, and what looks wrong about it. */
export function fixPhone(raw: string, code: string, add: boolean, mobile = false): { num: string; why: string } {
  const s = digits(raw).replace(/^'/, '').trim().replace(/^(\+?\d{7,})\.0+$/, '$1');
  if (/^\d(\.\d+)?E\+\d+$/i.test(s)) return { num: '', why: 'Cut short by Excel, digits are missing' };
  const plus = /^\(?\+|^00\d/.test(s);
  const d = s.replace(/\D/g, '').replace(plus ? /^00/ : /^$/, '');
  if (/[a-z]{2,}/i.test(s.replace(/ext\.?|tel|mob(ile)?|ph(one)?|no\.?/gi, ''))) return { num: raw.trim(), why: 'Has letters in it' };
  if (!d) return { num: '', why: 'No number' };
  if (code !== '91') {
    if (plus) return { num: '+' + d, why: d.length < 8 || d.length > 15 ? 'Wrong length' : '' };
    const n = d.replace(/^0+/, '');
    return { num: add ? `+${code}${n}` : d, why: n.length < 6 || n.length + code.length > 15 ? 'Wrong length' : '' };
  }
  const key = phoneKey(s);
  if (/^\+0/.test(key)) return { num: s.replace(/\D/g, ''), why: 'Starts with 0' };
  if (plus && key.startsWith('+')) return { num: key, why: key.length < 9 || key.length > 16 ? 'Wrong length' : key.startsWith('+91') ? 'Not 10 digits after +91' : '' };
  if (/^1(800|860|900)\d{6,7}$/.test(key) || /^(1\d{2,5}|[2-9]\d{2})$/.test(d)) return { num: d, why: '' }; // toll free and short numbers
  if (key.length !== 10) return { num: d, why: key.length < 10 ? `Only ${key.length} digits` : `${key.length} digits, one number has 10` };
  if (key[0] === '0') return { num: d, why: 'Starts with 0' };
  // 022 2345 6789 is a landline with its city code; ten digits alone that start with 2 are a typing mistake in a list of mobiles.
  const why = /^(\d)\1{9}$|^1234567890$/.test(key) ? 'Looks made up' : mobile && !/^[6-9]/.test(key) && !/^\(?0/.test(s) ? 'Indian mobile numbers start with 6, 7, 8 or 9' : '';
  return { num: add ? '+91' + key : key, why };
}
/** "98765 00011 / 98765 00012" are two numbers. */
export function several(s: string): string[] {
  const t = s.trim();
  if (!t) return [];
  const parts = t.split(/\s*(?:[/,;|\n]|\bor\b|\band\b)\s*/i).filter(Boolean);
  if (parts.length > 1 && parts.every((p) => digits(p).replace(/\D/g, '').length >= 6)) return parts;
  // Mobile numbers with only a space or a dash between them.
  const each = digits(t).match(/(?:\+?91[\s-]*|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g) ?? [];
  return each.length > 1 && each.join('').replace(/\D/g, '') === digits(t).replace(/\D/g, '') ? each : [t];
}

const START = { add: true, code: '91', before: '', after: '', group: '', version: '3.0', files: 'one', wrong: 'keep', twice: false };

const mount: ToolMount = (root, ctx) => {
  const engine = new Engine(ctx);
  const jobs = jobBar(engine);
  const store = persisted<unknown>('excel-to-vcf', null);
  const o = savedOptions(store.get(), START, { version: ['3.0', '2.1'], files: ['one', 'each'], wrong: ['keep', 'drop'] });
  if (!CODE.test(o.code)) o.code = '91';
  let data: { headers: string[]; rows: string[][]; at: number[] } | null = null;
  let picked: string[] = [];
  let made: Contact[] = [];

  const colBox = h('div', { class: 'sh-list' });
  const out = h('div', { class: 'tk-col', hidden: true });
  const msg = h('div', { class: 'sh-warn' });
  const stats = statGrid();
  const result = h('div', { class: 'tk-col' });
  const later = debounce(() => build(), 150);
  const change = () => {
    store.set(o);
    later();
  };

  async function use(t: Picked | null) {
    data = null;
    out.hidden = true;
    setChildren(msg);
    if (!t) return;
    if (t.count > 50000) return setChildren(msg, notice('This list has more than 50,000 rows. Split it first: a phone takes a few thousand contacts at a time.', 'error'));
    const d = await jobs.job('Working…', () => engine.run<NonNullable<typeof data>>('texts', { ref: t.ref }), (e) => setChildren(msg, notice(e.message, 'error')));
    if (!d) return;
    data = d;
    picked = roles(t);
    setChildren(
      colBox,
      t.headers.map((x, j) =>
        h(
          'div',
          { class: 'sh-item' },
          h('div', { class: 'sh-grow' }, own(x, 'b'), h('div', { class: 'tk-hint', 'data-no-translate': '', style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, t.sample[j].slice(0, 3).join(', ') || '…')),
          select(ROLES, { value: picked[j], onChange: (v) => ((picked[j] = v), build()), attrs: { 'aria-label': x, style: 'width:200px;max-width:100%' } }),
        ),
      ),
    );
    out.hidden = false;
    build();
  }

  function build() {
    if (!data) return;
    const bad: Bad[] = [];
    made = [];
    const seen = new Map<string, number>();
    let twice = 0;
    const cols = (r: string) => picked.flatMap((p, j) => (p === r ? [j] : []));
    const ix = Object.fromEntries(ROLES.filter((r) => r.value).map((r) => [r.value, cols(r.value)]));
    const phones = [...ix.mobile.map((j) => [j, 'Mobile']), ...ix.home.map((j) => [j, 'Home']), ...ix.work.map((j) => [j, 'Work'])] as [number, string][];
    if (!phones.length && !ix.email.length) {
      stats.update([]);
      return setChildren(result, notice('Choose which column has the mobile number.', 'warn'));
    }
    const head = data.headers;
    data.rows.forEach((r, i) => {
      const at = data!.at[i];
      const get = (k: string, sep = ' ') => ix[k].map((j) => r[j].trim()).filter(Boolean).join(sep);
      const c = empty(0, i);
      let words = [get('first'), get('middle'), get('last')];
      const full = get('name').replace(/\s+/g, ' ');
      if (full) {
        const w = full.split(' ');
        words = w.length > 1 && !words[2] ? [w.slice(0, -1).join(' '), '', w[w.length - 1]] : [full, words[1], words[2]];
      }
      const shown = words.filter(Boolean).join(' ') || get('company');
      let had = 0;
      for (const [j, label] of phones)
        for (const one of several(r[j])) {
          had++;
          const f = fixPhone(one, o.code, o.add, label === 'Mobile');
          if (f.why) {
            bad.push({ at, name: shown, value: one, why: f.why });
            if (o.wrong === 'drop' || !f.num) continue;
          }
          const k = phoneKey(f.num);
          if (c.phones.some((p) => phoneKey(p.value) === k)) continue;
          if (seen.has(k)) {
            twice++;
            if (o.twice) continue;
          } else seen.set(k, at);
          c.phones.push({ label, value: f.num });
        }
      for (const m of ix.email.flatMap((j) => r[j].split(/[\s,;/]+/)).filter(Boolean)) {
        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) c.emails.push({ label: 'Email', value: m });
        else bad.push({ at, name: shown, value: m, why: 'Not an email address' });
      }
      if (!c.phones.length && !c.emails.length) {
        if (!had && !(o.twice && had)) bad.push({ at, name: shown, value: '', why: 'No number, left out' });
        return;
      }
      if (!shown) bad.push({ at, name: '', value: c.phones[0]?.value ?? c.emails[0].value, why: 'No name, the number is used' });
      const before = [o.before.trim(), get('before')].filter(Boolean).join(' ');
      const after = [get('after'), o.after.trim()].filter(Boolean).join(' ');
      const base = words.some(Boolean) ? words : [shown || c.phones[0]?.value || c.emails[0].value, '', ''];
      // iPhones put the name together from its parts, so the extra words go into the parts too.
      c.first = [before, base[0]].filter(Boolean).join(' ');
      c.middle = base[1];
      c.last = base[2];
      if (after) {
        if (c.last) c.last += ' ' + after;
        else c.first += ' ' + after;
      }
      c.name = [c.first, c.middle, c.last].filter(Boolean).join(' ');
      c.company = get('company');
      c.title = get('title');
      const street = get('address', ', ').replace(/\s*\n\s*/g, ', ');
      if (street || get('city') || get('pin')) c.addresses.push({ label: 'Home', value: '', street, extra: '', box: '', city: get('city'), region: '', code: get('pin'), country: '' });
      const b = get('birthday');
      const d = dateText(b);
      if (Number.isFinite(d)) {
        const x = ymd(d);
        c.birthday = `${x.y}-${String(x.m).padStart(2, '0')}-${String(x.d).padStart(2, '0')}`;
      } else if (b) bad.push({ at, name: shown, value: b, why: 'Not a date, birthday left out' });
      c.sites = ix.site.flatMap((j) => (r[j].trim() ? [{ label: 'Website', value: r[j].trim() }] : []));
      c.note = ix.note.filter((j) => r[j].trim()).map((j) => `${head[j]}: ${r[j].trim()}`).join('\n');
      c.groups = [...new Set([o.group.trim(), ...ix.group.flatMap((j) => r[j].split(','))].map((x) => x.trim()).filter(Boolean))];
      made.push(c);
    });
    const numbers = made.reduce((a, c) => a + c.phones.length, 0);
    stats.update([
      { label: 'Contacts', value: fmt(made.length) },
      { label: 'Numbers', value: fmt(numbers) },
      { label: 'To check', value: fmt(bad.length) },
      { label: 'Same number again', value: fmt(twice) },
    ]);
    const list = table(['Name', 'Numbers', 'Email', 'Group'], made.slice(0, 100).map((c) => [c.name, c.phones.map((p) => p.value).join(', '), c.emails.map((e) => e.value).join(', '), c.groups.join(', ')].map((x) => own(x))));
    list.style.maxHeight = '320px';
    setChildren(
      result,
      made.length ? list : notice('No contact could be made. Check which column has the mobile number.', 'warn'),
      made.length > 100 ? h('div', { class: 'tk-hint' }, `The first 100 of ${fmt(made.length)} contacts.`) : null,
      bad.length
        ? h(
            'details',
            { class: 'sh-more', open: bad.length <= 8 },
            h('summary', null, `Entries to check: ${bad.length}`),
            (() => {
              const t = table(['Row', 'Name', 'In the list', 'What is wrong'], bad.slice(0, 500).map((b) => [String(b.at), own(b.name), own(b.value), b.why]));
              t.style.maxHeight = '280px';
              return t;
            })(),
          )
        : null,
    );
  }

  const save = button('Download contacts (.vcf)', {
    variant: 'primary',
    icon: 'download',
    onClick: async () => {
      if (!made.length) return toast('Nothing to download');
      const name = fileName([src.base() === 'list' ? 'contacts' : src.base(), o.before].filter(Boolean).join(' '));
      const cards = made.map((c) => writeVcf(c, o.version as '3.0'));
      if (o.files === 'one') return downloadBlob(new Blob(cards, { type: 'text/vcard' }), `${name}.vcf`);
      if (cards.length > 5000) return toast('That makes too many files. Choose one file for all.', 'error');
      save.disabled = true;
      await downloadZip(cards.map((c, i) => ({ name: `${fileName(made[i].name)}.vcf`, data: c })), `${name}.zip`);
      save.disabled = false;
    },
  });
  const text = (k: 'before' | 'after' | 'group', ph: string) => input({ value: o[k], placeholder: ph, onInput: (v) => ((o[k] = v), change()) });
  const codeIn = input({ value: o.code, attrs: { inputmode: 'numeric', maxlength: 4, 'aria-label': 'Country code' }, onInput: (v) => { const c = v.replace(/\D/g, ''); if (CODE.test(c)) ((o.code = c), change()); } });
  const src = tableSource({ ctx, engine, label: 'Choose an Excel or CSV list', sample: { name: 'Sample list', text: samplePhones }, onTable: use });
  setChildren(
    out,
    panel('What is in the columns', h('div', { class: 'tk-col' }, colBox, h('div', { class: 'tk-hint' }, 'Two numbers in one cell, such as 98765 00011 / 98765 00012, become two numbers of the contact.'))),
    panel(
      'Names and numbers',
      h('div', { class: 'tk-options sh-opts' },
        field('Before every name', text('before', 'School 10A'), 'Then you find them all by searching this word.'),
        field('After every name', text('after', 'Customer')),
        field('Group', text('group', 'School'), 'Google Contacts shows it as a label. Most other apps ignore it.'),
        h('div', { class: 'tk-field' }, check('Add the country code', o.add, (v) => ((o.add = v), change())), h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, h('b', null, '+'), codeIn)),
        field('Numbers that look wrong', select([{ value: 'keep', label: 'Take them as they are' }, { value: 'drop', label: 'Leave them out' }], { value: o.wrong, onChange: (v) => ((o.wrong = v), change()) })),
        check('Leave out a number that came before in the list', o.twice, (v) => ((o.twice = v), change())),
      ),
    ),
    panel('Your contacts', h('div', { class: 'tk-col' }, stats, result)),
    panel(
      'Download',
      h('div', { class: 'tk-col' },
        h('div', { class: 'tk-options' },
          field('Files', segmented([{ value: 'one', label: 'One file for all' }, { value: 'each', label: 'One file each (ZIP)' }], { value: o.files, onChange: (v) => ((o.files = v), store.set(o)) })),
          field('For', select([{ value: '3.0', label: 'Android, iPhone, Google (version 3.0)' }, { value: '2.1', label: 'Old keypad phone (version 2.1)' }], { value: o.version, onChange: (v) => ((o.version = v), store.set(o)) })),
        ),
        h('div', { class: 'tk-row' }, save),
      ),
    ),
  );
  const steps = (...s: string[]) => h('ol', { class: 'sh-steps' }, s.map((x) => h('li', null, x)));
  const help = panel(
    'How to put the file on your phone',
    h('details', { class: 'sh-more', open: true }, h('summary', null, 'Android'), steps(
      'Send the .vcf file to the phone, for example to yourself on WhatsApp or by email, and save it.',
      'Open the Contacts app of Google. Tap "Fix & manage" or "Organise", then "Import from file".',
      'Choose the account in which the contacts should be saved, then the .vcf file.',
      'In another Contacts app, look for "Import" in its menu or settings. On many phones a tap on the file in the Files app does the same.',
    )),
    h('details', { class: 'sh-more' }, h('summary', null, 'iPhone'), steps(
      'Send the file to yourself by email, or save it in the Files app.',
      'Tap the file, then choose to add all contacts.',
      'If only some arrive, open iCloud.com on a computer, go to Contacts and import the .vcf file there. The iPhone then gets them by itself.',
    )),
    h('details', { class: 'sh-more' }, h('summary', null, 'With a computer'), steps(
      'Open contacts.google.com and sign in with the account of the phone.',
      'Choose "Import", then the .vcf file. Up to 3,000 contacts at once.',
      'The import gets a label of its own, so you can delete it again in one go.',
    )),
    h('div', { class: 'tk-hint' }, 'Try with two or three contacts first. The names of the menus differ a little from phone to phone.'),
  );
  root.append(stack(panel('Your list', src.el), jobs.el, msg, out, help));
};
export default mount;
