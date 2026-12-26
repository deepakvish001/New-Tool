/** Parts of the page shared by the school tools: school details, the list of students and the backup. */
import {
  h, button, busy, checkbox, field, icon, input, notice, segmented, select, setChildren, setSelectOptions, textarea, toast, dropzone, pickFiles, progressBar, copyText, downloadBlob, range, debounce, type Child,
} from '../../lib/ui';
import type { ToolContext } from '../types';
import { injectStyle } from '../utilities/_kit';
import { group, pictureField } from './_papers-shell';
import { cutPhoto } from './_school-draw';
import {
  STAFF_HEAD, STUDENT_HEAD, byRoll, classLabel, className, demoPeople, demoProfile, fileTable, groupsOf, inGroup, lastBackup, local, matchPhotos, mergePeople, nobody, parseTable, peopleRows, readBackup, readDate, saveExcel, showDate, smallPhoto, studentsFrom, toTsv, today,
  type Group, type Kind, type Profile, type School, type Student, type TextKey,
} from './_school-core';

export function schoolStyle() {
  injectStyle('school', `
.sc-list{display:flex;flex-direction:column;max-height:430px;overflow:auto;border-radius:16px;background:var(--surface-2);padding:4px}
.sc-list button{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;min-height:50px;padding:5px 10px;border:0;border-radius:12px;background:none;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.sc-list button:hover{background:var(--tint)}
.sc-list button>span{min-width:0;display:flex;flex-direction:column}
.sc-list b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sc-list small{color:var(--text-2);font-size:.88rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sc-face{display:grid;place-items:center;width:34px;height:40px;border-radius:8px;background:var(--surface-3);color:var(--text-2);font-weight:600;font-size:.86rem;overflow:hidden}
.sc-face canvas{width:100%;height:100%}
.sc-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
.sc-form>.wide{grid-column:1/-1}
.sc-crop{display:grid;grid-template-columns:104px minmax(0,1fr);gap:14px;align-items:center}
.sc-crop canvas{width:104px;height:130px;border-radius:10px;display:block}
.sc-crop .tk-range{height:36px}
.sc-rest{display:grid;grid-template-columns:44px minmax(0,1fr) minmax(0,1.3fr);gap:8px;align-items:center}
.sc-rest img{width:44px;height:52px;object-fit:cover;border-radius:8px}
.sc-rest span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sc-msgs{margin:0;padding-left:20px;line-height:1.5}
.pp-group{scroll-margin-top:calc(var(--header-h) + 12px)}
.sc-find{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
@media (max-width:980px){.pp .tk-seg button,.pp .tk-btn{min-height:44px}}
`);
}
/** Names and other words of the user are never translated. */
export const raw = (t: string) => h('span', { 'data-no-translate': '' }, t);
export const hindiPage = () => document.documentElement.lang.startsWith('hi');

/** What the papers show: the user's own data, or the sample as long as there is none. */
export function shown(school: School, kind: Kind = 's'): { profile: Profile; people: Student[]; demoSchool: boolean; demoPeople: boolean } {
  const own = school.people.filter((s) => s.kind === kind);
  const none = !own.length;
  const demoSchool = !school.profile.name.trim();
  return { profile: demoSchool ? { ...demoProfile(hindiPage()), session: school.profile.session, logo: school.profile.logo, sign: school.profile.sign } : school.profile, people: none ? demoPeople(hindiPage(), kind) : own.sort(byRoll), demoSchool, demoPeople: none };
}
/** Names for a drop-down, with the class when there is more than one. */
export const choices = (list: Student[]) => {
  const many = new Set(list.map(className)).size > 1;
  return list.map((s) => ({ value: s.id, label: [s.roll, s.name].filter(Boolean).join(' ') + (many && className(s) ? `, ${className(s)}` : '') }));
};
/** A sheet with real students must not go out with the made-up name of the sample school. */
export const sampleSchool = (school: School) => {
  const s = shown(school);
  return s.demoSchool && school.people.length ? 'The name of the school is still the sample. Enter yours under "School or class".' : '';
};
/** Drop-down with the classes of the list. Keeps the choice when the list changes. */
export function classSelect(o: { value: string; all?: string; onChange: (key: string) => void }): { el: HTMLSelectElement; fill(list: Student[], value?: string, groups?: Group[]): string } {
  const el = select([], { onChange: o.onChange });
  return {
    el,
    fill(list, value = el.value || o.value, groups = groupsOf(list)) {
      setSelectOptions(el, [...(o.all ? [{ value: '', label: `${o.all} (${list.length})` }] : []), ...groups.map((g) => ({ value: g.key, label: g.old ? `${g.name ? classLabel(g.name) : 'No class given'}, old register` : g.name ? `${classLabel(g.name)} (${g.n})` : `No class given (${g.n})` }))]);
      el.value = [...el.options].some((x) => x.value === value) ? value : (el.options[0]?.value ?? '');
      return el.value;
    },
  };
}

// ---------------------------------------------------------------------------
// School
// ---------------------------------------------------------------------------
export function profileGroup(school: School, onChange: () => void): HTMLElement {
  const p = school.profile;
  const demo = demoProfile(hindiPage());
  let pending: Partial<Profile> = {};
  const flush = () => {
    if (!Object.keys(pending).length) return;
    void school.saveProfile(pending);
    pending = {};
  };
  const save = debounce(flush, 350);
  addEventListener('pagehide', flush);
  const text = (key: 'name' | 'address' | 'phone' | 'web' | 'code' | 'session' | 'head', label: string, wide = false, placeholder = '') =>
    field(label, input({ value: p[key], placeholder, onInput: (x) => {
      pending[key] = x;
      school.profile[key] = x;
      save();
      onChange();
    }, attrs: { maxlength: 200, ...(key === 'phone' ? { inputmode: 'tel' } : {}) } }), undefined, wide ? 'wide' : '');
  const picture = (key: 'logo' | 'sign') => pictureField(p[key], (url) => void school.saveProfile({ [key]: url }).then(onChange));
  return group('School or class', !!p.name.trim(),
    h('div', { class: 'sc-form' },
      text('name', 'Name of the school or coaching class', true, demo.name), text('address', 'Address', true, demo.address), text('phone', 'Phone'), text('session', 'Session'),
      text('code', 'Affiliation number or school code (optional)', true), text('web', 'Email or website (optional)'), text('head', 'Name of the principal (optional)'),
      field('Logo (optional)', picture('logo')), field('Signature of the principal (optional)', picture('sign'))),
    h('div', { class: 'tk-hint' }, 'The school, the students and the photos are shared by the ID card, report card, fee receipt and attendance tools. Type them once.'));
}

// ---------------------------------------------------------------------------
// Students and staff
// ---------------------------------------------------------------------------
const LABEL: Record<Kind, [TextKey, string, boolean?][]> = {
  s: [['name', 'Name', true], ['cls', 'Class'], ['sec', 'Section'], ['roll', 'Roll number'], ['adm', 'Admission number'], ['father', "Father's name"], ['mother', "Mother's name"], ['dob', 'Date of birth (day-month-year)'], ['phone', 'Phone'], ['blood', 'Blood group'], ['address', 'Address', true]],
  t: [['name', 'Name', true], ['cls', 'Post'], ['sec', 'Department'], ['adm', 'Employee number'], ['phone', 'Phone'], ['dob', 'Date of birth (day-month-year)'], ['blood', 'Blood group'], ['address', 'Address', true]],
};
export interface PeoplePanel {
  el: HTMLElement;
  /** Show the list again after a change from outside. */
  refresh(): void;
}
export function peopleGroup(school: School, ctx: ToolContext, o: { kind?: () => Kind; photos?: boolean; onChange: () => void }): PeoplePanel {
  const kind = o.kind ?? (() => 's' as Kind);
  const box = h('div', { class: 'tk-col' });
  let filter = '';
  let find = '';
  let all = false;
  const own = () => school.people.filter((s) => s.kind === kind()).sort(byRoll);
  /** The people the list shows: class and search together. */
  const seen = (s: Student) => {
    const q = find.trim().toLowerCase();
    return inGroup(s, filter) && (!q || [s.name, s.roll, s.adm, s.father, s.phone].some((x) => x.toLowerCase().includes(q)));
  };
  const changed = async () => {
    await school.savePeople();
    o.onChange();
  };

  // ---- list
  function list() {
    const mine = own();
    const st = kind() === 's';
    if (!mine.length)
      return setChildren(box,
        h('div', null, st ? 'Until you add your students, the page shows a sample.' : 'Until you add your staff, the page shows a sample.'),
        h('div', { class: 'tk-row' },
          button('Paste or open a list', { icon: 'clipboard-paste', variant: 'primary', onClick: () => bring() }),
          button(st ? 'Add one student' : 'Add one person', { icon: 'plus', onClick: () => edit() })));
    const cls = classSelect({ value: filter, all: 'Everyone', onChange: (k) => ((filter = k), (all = false), rows()) });
    filter = cls.fill(mine, filter);
    const holder = h('div');
    const rows = () => {
      const hit = mine.filter(seen);
      const top = all ? hit : hit.slice(0, 60);
      setChildren(holder,
        hit.length
          ? h('div', { class: 'sc-list' }, top.map((s) => {
              const im = school.image(s);
              return h('button', { type: 'button', onClick: () => edit(s) },
                h('span', { class: 'sc-face', 'data-no-translate': '' }, im ? cutPhoto(im, s.crop, 68, 80) : st ? s.roll || '–' : s.name.slice(0, 1)),
                h('span', { 'data-no-translate': '' }, h('b', null, s.name), h('small', null, [className(s), s.adm, s.father].filter(Boolean).join(', '))), icon('pen'));
            }))
          : h('div', { class: 'tk-hint' }, 'Nobody found.'),
        hit.length > top.length ? h('div', { style: 'margin-top:8px' }, button(`Show all ${hit.length}`, { size: 'sm', onClick: () => ((all = true), rows()) })) : null);
    };
    rows();
    if (o.photos) void school.loadPhotos(mine.filter((s) => inGroup(s, filter)).slice(0, 60), ctx.signal).then(() => holder.isConnected && rows());
    setChildren(box,
      h('div', { class: 'tk-row' },
        button('Paste or open a list', { icon: 'clipboard-paste', size: 'sm', onClick: () => bring() }),
        button(st ? 'Add one student' : 'Add one person', { icon: 'plus', size: 'sm', onClick: () => edit() }),
        o.photos ? button('Add photos', { icon: 'image', size: 'sm', onClick: () => photos() }) : null),
      h('div', { class: 'sc-find' }, cls.el, input({ value: find, placeholder: 'Find by name or number', type: 'search', attrs: { 'aria-label': 'Find by name or number' }, onInput: (x) => ((find = x), (all = false), rows()) })),
      holder,
      h('div', { class: 'tk-row' },
        button('List as Excel file', { icon: 'download', size: 'sm', onClick: () => void saveExcel([{ name: st ? 'Students' : 'Staff', rows: peopleRows(mine.filter(seen), kind()), widths: st ? [8, 13, 24, 22, 22, 8, 8, 13, 14, 34, 11] : [13, 24, 20, 18, 13, 14, 34, 11] }], st ? 'students' : 'staff') }),
        st ? button('Change class', { icon: 'arrow-up', size: 'sm', onClick: () => move() }) : null,
        button('Delete these', { icon: 'trash', size: 'sm', variant: 'ghost', onClick: async () => {
          const gone = mine.filter(seen);
          if (!gone.length) return toast('Nobody found.');
          if (!confirm(`Delete ${gone.length} entries with their photos from this device? Marks and attendance of these people can not be shown any more.`)) return;
          await school.removePeople(new Set(gone.map((s) => s.id)));
          filter = find = '';
          list();
          o.onChange();
        } })));
  }

  // ---- a new class for everyone shown
  function move() {
    const who = own().filter(seen);
    if (!who.length) return toast('Nobody found.');
    const cls = input({ value: who.every((s) => s.cls === who[0].cls) ? who[0].cls : '', attrs: { maxlength: 40 } });
    const sec = input({ value: who.every((s) => s.sec === who[0].sec) ? who[0].sec : '', attrs: { maxlength: 20 } });
    setChildren(box,
      h('div', null, `Give ${who.length} students a new class, for example after the yearly exam. Attendance and marks stay with the old class.`),
      h('div', { class: 'sc-form' }, field('New class', cls), field('Section', sec)),
      h('div', { class: 'tk-row' },
        button('Change', { variant: 'primary', onClick: async () => {
          if (!cls.value.trim()) return toast('Enter the class.', 'error');
          for (const s of who) (s.cls = cls.value.trim().replace(/\|/g, '/')), (s.sec = sec.value.trim().replace(/\|/g, '/'));
          filter = find = '';
          await changed();
          list();
        } }),
        button('Cancel', { variant: 'ghost', onClick: list })));
    cls.focus();
  }

  // ---- one person
  function edit(s?: Student) {
    const isNew = !s;
    const d = { ...(s ?? nobody(kind())) };
    if (isNew && filter) {
      const like = own().find((x) => inGroup(x, filter));
      if (like && kind() === 's') (d.cls = like.cls), (d.sec = like.sec);
    }
    d.dob = showDate(d.dob);
    let pic: Blob | null | undefined;
    let im = s && school.image(s);
    const place = h('div');
    const paint = () => {
      const canvas = () => (im ? cutPhoto(im, d.crop, 208, 260) : h('div', { class: 'sc-face', style: 'width:104px;height:130px' }, 'No photo'));
      const slot = h('div', null, canvas());
      const slide = (i: number, label: string, min: number, max: number) =>
        field(label, range({ min, max, step: 0.01, value: (d.crop ?? [1, 0.5, 0.3])[i], onInput: (x) => {
          d.crop = [...(d.crop ?? [1, 0.5, 0.3])] as [number, number, number];
          d.crop[i] = x;
          setChildren(slot, canvas());
        } }));
      setChildren(place, h('div', { class: 'sc-crop' }, slot, h('div', { class: 'tk-col', style: 'gap:6px' },
        h('div', { class: 'tk-row' },
          button(im ? 'Other photo' : 'Choose or take a photo', { icon: 'camera', size: 'sm', onClick: async () => {
            const [f] = await pickFiles('image/*');
            if (!f) return;
            try {
              pic = await smallPhoto(f);
              const url = URL.createObjectURL(pic);
              const n = new Image();
              n.src = url;
              await n.decode();
              im = n;
              delete d.crop;
              paint();
            } catch {
              toast('This picture could not be opened. Use a JPG or PNG file.', 'error', 4000);
            }
          } }),
          im ? button('Remove', { size: 'sm', variant: 'ghost', onClick: () => ((im = undefined), (pic = null), paint()) }) : null),
        im ? [slide(0, 'Larger', 1, 4), slide(1, 'Left or right', 0, 1), slide(2, 'Up or down', 0, 1)] : null)));
    };
    if (s?.photo && !im) void school.loadPhotos([s]).then(() => ((im = school.image(s)), paint()));
    paint();
    const first = LABEL[kind()].map(([k, label, wide]) => {
      const el = input({ value: d[k], onInput: (x) => (d[k] = x), attrs: { maxlength: k === 'address' ? 300 : 100, ...(k === 'phone' ? { inputmode: 'tel' } : {}) }, placeholder: k === 'dob' ? '14-05-2013' : '' });
      return field(label, el, undefined, wide ? 'wide' : '');
    });
    setChildren(box,
      h('div', { class: 'sc-form' }, first), place,
      h('div', { class: 'tk-row' },
        button('Save', { variant: 'primary', icon: 'check', onClick: async () => {
          for (const [k] of LABEL[kind()]) d[k] = d[k].trim().replace(/\|/g, '/');
          if (!d.name) return toast('Enter the name.', 'error');
          if (d.dob) {
            const iso = readDate(d.dob);
            if (!iso) return toast('Write the date of birth as day-month-year, for example 14-05-2013.', 'error', 4000);
            d.dob = iso;
          }
          const crop = d.crop;
          if (s) Object.assign(s, { ...d, photo: s.photo });
          else school.people.push(d);
          const p = s ?? d;
          if (pic !== undefined) await school.setPhoto(p, pic);
          if (crop) p.crop = crop;
          else delete p.crop;
          await school.loadPhotos([p]);
          await changed();
          list();
        } }),
        button('Cancel', { variant: 'ghost', onClick: list }),
        s ? button('Delete', { variant: 'ghost', icon: 'trash', onClick: async () => {
          if (!confirm('Delete this entry with its photo? Marks and attendance of this person can not be shown any more.')) return;
          await school.removePeople(new Set([s.id]));
          list();
          o.onChange();
        } }) : null));
    if (isNew) (first[0].querySelector('input') as HTMLInputElement).focus();
  }

  // ---- a whole list
  function bring(rows?: string[][]) {
    const st = kind() === 's';
    let table: string[][] = rows ?? [];
    let found: Student[] = [];
    const cls = input({ attrs: { maxlength: 40 }, onInput: () => look() });
    const sec = input({ attrs: { maxlength: 20 }, onInput: () => look() });
    const num = checkbox('Number them 1, 2, 3 if the list has no roll numbers', { checked: true, onChange: () => look() });
    const say = h('div', { class: 'tk-col', style: 'gap:8px' });
    const add = button('Add to my list', { variant: 'primary', icon: 'check', disabled: true, onClick: async () => {
      const r = mergePeople(school.people, found);
      await changed();
      filter = find = '';
      list();
      toast(r.updated ? `${r.added} added, ${r.updated} updated` : `${r.added} added`, 'info', 3000);
    } });
    const ta = textarea({ rows: 7, mono: true, value: rows ? toTsv(rows) : '', placeholder: st ? 'Roll no, Name, Father, Class, Phone' : 'Employee no, Name, Post, Phone', onInput: debounce((t: string) => ((table = parseTable(t)), look()), 250) });
    ta.style.whiteSpace = 'pre';
    ta.style.overflowX = 'auto';
    function look() {
      found = [];
      add.disabled = true;
      if (!table.length) return setChildren(say);
      try {
        const r = studentsFrom(table, { kind: kind(), cls: cls.value, sec: sec.value, number: num.input.checked });
        found = r.list;
        add.disabled = false;
        const many = r.problems.length;
        setChildren(say,
          h('div', null, h('b', null, st ? `${found.length} students found` : `${found.length} people found`), ': ', raw(found.slice(0, 3).map((s) => [s.name, className(s)].filter(Boolean).join(', ')).join('; ') + (found.length > 3 ? ' …' : ''))),
          many || r.unused.length ? notice(h('ul', { class: 'sc-msgs' }, r.problems.slice(0, 5).map((x) => h('li', null, x)), many > 5 ? h('li', null, `${many - 5} more problems in the table.`) : null, r.unused.length ? h('li', null, `These columns are not used: ${r.unused.join(', ')}.`) : null), 'warn') : null);
      } catch (e: any) {
        setChildren(say, notice(e?.message ?? String(e), 'error'));
      }
    }
    setChildren(box,
      h('div', null, 'Copy the rows from Excel or Google Sheets and paste them here, or open the file. The first line has the column names; only "Name" is needed. A plain list of names, one in each line, works too.'),
      dropzone({ accept: '.csv,.txt,.tsv,.xlsx,.xls,.ods', compact: true, paste: false, label: 'Choose a CSV or Excel file', hint: 'Files stay on your device', onFiles: async ([f]) => {
        try {
          table = await fileTable(f);
          ta.value = toTsv(table);
          look();
        } catch (e: any) {
          setChildren(say, notice(e?.message ?? String(e), 'error'));
        }
      } }),
      field(st ? 'List of students' : 'List of staff', ta),
      h('div', { class: 'tk-row' }, button('Copy the column names', { icon: 'copy', size: 'sm', onClick: async () => (await copyText(local([st ? STUDENT_HEAD : STAFF_HEAD])[0].join('\t')), toast('Copied to clipboard')) })),
      st ? h('div', { class: 'sc-form' }, field('Class, if it is not in the list', cls), field('Section, if it is not in the list', sec)) : null,
      st ? num : null, say,
      h('div', { class: 'tk-row' }, add, button('Cancel', { variant: 'ghost', onClick: list })),
      h('div', { class: 'tk-hint' }, 'Somebody who is already in your list, with the same admission number or the same name and class, is updated and not added twice.'));
    look();
  }

  // ---- photos
  function photos() {
    const bar = progressBar();
    bar.hidden = true;
    const say = h('div', { class: 'tk-col', style: 'gap:8px' });
    let stop = false;
    const who = () => own().filter((s) => inGroup(s, filter));
    const put = async (pairs: [File, Student][]) => {
      let n = 0;
      const bad: string[] = [];
      bar.hidden = false;
      stop = false;
      for (const [f, s] of pairs) {
        if (stop || ctx.signal.aborted) break;
        bar.set(n / pairs.length);
        try {
          await school.setPhoto(s, await smallPhoto(f));
          n++;
        } catch {
          bad.push(f.name);
        }
      }
      bar.hidden = true;
      await school.loadPhotos(pairs.map((p) => p[1]), ctx.signal);
      await changed();
      return { n, bad };
    };
    const take = async (files: File[]) => {
      const { hits, rest } = matchPhotos(files, who());
      const r = await put(hits);
      const urls: string[] = [];
      const people = who();
      setChildren(say,
        r.n ? notice(`${r.n} photos were matched by file name.`, 'success') : null,
        r.bad.length ? notice(`These pictures could not be opened: ${r.bad.slice(0, 5).join(', ')}.`, 'warn') : null,
        rest.length ? h('div', null, `${rest.length} file names fit nobody in this class. Choose the student for each photo:`) : null,
        rest.slice(0, 40).map((f) => {
          const url = URL.createObjectURL(f);
          urls.push(url);
          const row = h('div', { class: 'sc-rest' }, h('img', { src: url, alt: '' }), raw(f.name),
            select([{ value: '', label: 'Choose…' }, ...choices(people)], { attrs: { 'aria-label': 'Student' }, onChange: async (id) => {
              const s = people.find((x) => x.id === id);
              if (!s) return;
              await put([[f, s]]);
              row.remove();
              URL.revokeObjectURL(url);
            } }));
          return row;
        }),
        rest.length > 40 ? h('div', { class: 'tk-hint' }, `${rest.length - 40} more files are not shown.`) : null);
    };
    const cls = classSelect({ value: filter, all: 'Everyone', onChange: (k) => (filter = k) });
    filter = cls.fill(own(), filter);
    setChildren(box,
      h('div', null, 'Name each photo by the admission number or the roll number, for example 2026-101.jpg or 7.jpg. The name of the student works too. Choose the class first when roll numbers repeat.'),
      field('Class', cls.el),
      dropzone({ accept: 'image/*', multiple: true, compact: true, paste: false, label: 'Choose the photos', hint: 'Files stay on your device', onFiles: (f) => void take(f) }),
      bar, say,
      h('div', { class: 'tk-row' }, button('Back to the list', { icon: 'arrow-left', onClick: () => ((stop = true), list()) })));
  }

  list();
  // A list dropped on the home page.
  if (ctx.handoff.length) {
    const f = ctx.handoff.splice(0).find((x) => /\.(csv|txt|tsv|xlsx?|ods)$/i.test(x.name));
    if (f) void fileTable(f).then((r) => bring(r), (e) => toast(e.message, 'error', 4000));
  }
  return { el: group(kind() === 's' ? 'Students' : 'Staff', false, box), refresh: list };
}

// ---------------------------------------------------------------------------
// Backup
// ---------------------------------------------------------------------------
export function backupGroup(school: School, onRestored: () => void): HTMLElement {
  const say = h('div', { class: 'tk-hint' });
  const when = () => setChildren(say, lastBackup.get() ? ['Last backup: ', raw(showDate(lastBackup.get()))] : 'No backup has been saved yet.');
  when();
  const withPhotos = checkbox('With photos', { checked: true });
  const save = button('Save backup file', { icon: 'save', size: 'sm' });
  save.addEventListener('click', () => busy(save, async () => {
    downloadBlob(await school.backup(withPhotos.input.checked), `school-backup-${today()}.json`);
    lastBackup.set(today());
    when();
  }));
  return group('Backup and clear', true,
    h('div', null, 'Everything is kept only in this browser. It is lost when the browser data is cleared or the device is changed, so save a backup file often. One file holds the students, photos, marks, receipts and attendance of all four school tools.'),
    say, withPhotos,
    h('div', { class: 'tk-row' }, save,
      button('Open backup file', { icon: 'folder-open', size: 'sm', onClick: async () => {
        const [f] = await pickFiles('.json,application/json');
        if (!f) return;
        try {
          if (f.size > 400e6) throw new Error('This file is too large to be a backup of this tool.');
          const b = readBackup(await f.text());
          if (!confirm(`The backup has ${b.people.length} people and ${b.receipts.length} receipts. Opening it replaces everything the school tools have saved on this device. Go on?`)) return;
          await school.restore(b);
          onRestored();
          toast('Backup opened');
        } catch (e: any) {
          toast(e?.message ?? 'This is not a readable backup file.', 'error', 5000);
        }
      } }),
      button('Clear', { icon: 'eraser', size: 'sm', variant: 'ghost', onClick: async () => {
        if (!confirm('Delete the school, all students, photos, marks, receipts and attendance from this device? This can not be undone.')) return;
        await school.restore({ savedAt: '', profile: {} as Profile, people: [], photos: {}, kv: {}, receipts: [] });
        onRestored();
      } })));
}
/** Shown at the top when nothing can be stored. */
export function storageNote(school: School): HTMLElement {
  const box = h('div');
  const paint = () => setChildren(box, school.saves ? null : notice('This browser does not save what you enter here. Private windows and full storage do that. Save a backup file before you leave the page.', 'warn'));
  school.onFail = paint;
  paint();
  return box;
}
/** Says that the page shows a sample, with a way to the list of students. */
export const demoNote = (show: boolean, list: () => HTMLElement) =>
  show
    ? h('div', { class: 'tk-col', style: 'gap:8px' }, notice('This is a sample. It goes away when you enter your own school and students.', 'info'),
        h('div', null, button('Add my own list', { icon: 'plus', size: 'sm', onClick: () => {
          const el = list();
          el.setAttribute('open', '');
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } })))
    : null;
export { segmented, type Child };
