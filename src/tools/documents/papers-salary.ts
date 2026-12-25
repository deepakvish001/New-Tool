/** Salary slip maker: one employee from a form, or many from a pasted table. */
import type { ToolMount } from '../types';
import Papa from 'papaparse';
import { defaultsOf, renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import { h, stack, panel, button, textarea, field, segmented, setChildren, toast, persisted, debounce, loadImage, dropzone, copyText, readBytes, extName, readText } from '../../lib/ui';
import { isoToday, safeName } from './_docs-studio';
import { HEADER, daysIn, nextMonth, nobody, numberIn, people, work, type Person, type Rates } from './_papers-pay';
import { slipDoc, slipText, type Firm, type SlipLang } from './_papers-slip';
import { group, jump, looks, paperStyle, pictureField, rebuild, result, rowsEditor, type Paper } from './_papers-shell';

const FIRM: OptionSpec[] = [
  { key: 'company', label: 'Business or household name', type: 'text', width: 'full' },
  { key: 'address', label: 'Address', type: 'textarea', rows: 2, width: 'full' },
];
const MONTH: OptionSpec[] = [
  { key: 'month', label: 'Month', type: 'month', default: isoToday().slice(0, 7) },
  { key: 'days', label: 'Days to count', type: 'select', options: [{ value: 'auto', label: 'All days of the month' }, { value: '30', label: 'Always 30' }, { value: '26', label: 'Always 26' }], default: 'auto', hint: 'One day without pay costs the monthly pay divided by this number.' },
];
const WHO: OptionSpec[] = [
  { key: 'name', label: 'Name', type: 'text', width: 'lg' },
  { key: 'post', label: 'Post', type: 'text' },
  { key: 'code', label: 'Employee number (optional)', type: 'text' },
  { key: 'joined', label: 'Joined on (optional)', type: 'text' },
  { key: 'uan', label: 'UAN (optional)', type: 'text' },
  { key: 'esino', label: 'ESI number (optional)', type: 'text' },
  { key: 'pan', label: 'PAN (optional)', type: 'text' },
  { key: 'acct', label: 'Bank account (optional)', type: 'text', hint: 'The last 4 digits are enough.' },
  { key: 'lop', label: 'Days without pay', type: 'number', min: 0, max: 31, step: 0.5, default: 0 },
];
const money = (key: string, label: string): OptionSpec => ({ key, label, type: 'number', min: 0 });
const EARN = [money('basic', 'Basic pay'), money('hra', 'House rent allowance (HRA)'), money('conv', 'Conveyance'), money('special', 'Special allowance'), money('ot', 'Overtime'), money('bonus', 'Bonus')];
const RATES: OptionSpec[] = [
  { key: 'pfAuto', label: 'Work out PF', type: 'checkbox', default: false, width: 'full' },
  { key: 'pfRate', label: 'PF rate (%)', type: 'number', min: 0, max: 100, default: 12, showIf: (v) => v.pfAuto },
  { key: 'pfCap', label: 'PF pay limit in rupees', type: 'number', min: 0, default: 25000, showIf: (v) => v.pfAuto, hint: '25,000 since 17 September 2026, 15,000 before. 0 means no limit.' },
  { key: 'pfBase', label: 'PF is worked out on', type: 'select', options: [{ value: 'basic', label: 'Basic pay' }, { value: 'half', label: 'Basic pay, at least half of the pay' }], default: 'basic', showIf: (v) => v.pfAuto, hint: 'The labour codes define wages anew. Ask your accountant which one fits.' },
  { key: 'esiAuto', label: 'Work out ESI', type: 'checkbox', default: false, width: 'full' },
  { key: 'esiRate', label: 'ESI rate, employee (%)', type: 'number', min: 0, max: 100, default: 0.75, showIf: (v) => v.esiAuto },
  { key: 'esiEmp', label: 'ESI rate, employer (%)', type: 'number', min: 0, max: 100, default: 3.25, showIf: (v) => v.esiAuto },
  { key: 'esiCap', label: 'ESI pay limit in rupees', type: 'number', min: 0, default: 21000, showIf: (v) => v.esiAuto, hint: 'Above this monthly pay no ESI is taken. Overtime and bonus are not counted for the limit.' },
];
const CUT = [{ ...money('pf', 'PF'), showIf: (v: any) => !v.pfAuto } as OptionSpec, { ...money('esi', 'ESI'), showIf: (v: any) => !v.esiAuto } as OptionSpec, { ...money('pt', 'Professional tax'), hint: 'Differs from state to state.' } as OptionSpec, money('tds', 'Income tax (TDS)'), money('adv', 'Advance'), money('other', 'Other deduction')];
const PAID: OptionSpec[] = [
  { key: 'mode', label: 'Paid by', type: 'select', options: [{ value: 'bank', label: 'Bank transfer' }, { value: 'upi', label: 'UPI' }, { value: 'cash', label: 'Cash' }, { value: 'cheque', label: 'Cheque' }, { value: 'none', label: 'Leave out' }], default: 'bank' },
  { key: 'paidOn', label: 'Paid on', type: 'date' },
  { key: 'ref', label: 'Reference number (optional)', type: 'text' },
  { key: 'end', label: 'At the end', type: 'select', options: [{ value: 'auto', label: 'Made on a computer, not signed' }, { value: 'sign', label: 'Lines for both signatures' }], default: 'auto' },
  { key: 'employer', label: 'Show what the employer pays for PF and ESI', type: 'checkbox', default: false, width: 'full' },
];
const PAGE: OptionSpec[] = [
  { key: 'lang', label: 'Language of the slip', type: 'segmented', options: [{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }, { value: 'both', label: 'Both' }], default: 'en' },
  { key: 'paper', label: 'Paper', type: 'select', options: [{ value: 'a4', label: 'A4' }, { value: 'half', label: 'Half A4 (A5)' }], default: 'a4' },
  { key: 'colour', label: 'Colour', type: 'color', default: '#1f5673' },
];
const LOOKS = [{ id: 'classic', label: 'Table' }, { id: 'band', label: 'Colour band' }, { id: 'clean', label: 'Light' }];
const ALL = [...FIRM, ...MONTH, ...WHO, ...EARN, ...RATES, ...CUT, ...PAID, ...PAGE];
const NONE = Object.fromEntries([...EARN, ...CUT].map((s) => [s.key, NaN]));

interface State {
  v: OptionValues;
  mode: 'one' | 'many';
  more: Record<string, string>[];
  less: Record<string, string>[];
  table: string;
  tpl: string;
  logo: string;
  sign: string;
}
const lastMonth = () => {
  const d = new Date();
  d.setDate(0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const shop = (hi: boolean): OptionValues => ({
  ...NONE, company: hi ? 'शर्मा ट्रेडर्स' : 'Sharma Traders', address: hi ? '14, स्टेशन रोड, लखनऊ 226001' : '14, Station Road, Lucknow 226001', name: hi ? 'अमित वर्मा' : 'Amit Verma', post: hi ? 'लेखा सहायक' : 'Accounts Assistant', code: 'ST-07', joined: '', uan: '', esino: '', pan: '', acct: 'XXXX 4321', lop: 2,
  basic: 10000, hra: 4000, conv: 1600, special: 2400, ot: 750, pfAuto: true, esiAuto: true, pt: NaN, adv: 1000, mode: 'bank', end: 'auto', employer: true,
});
const home = (hi: boolean): OptionValues => ({
  ...NONE, company: hi ? 'मेहरा परिवार' : 'Mehra family', address: hi ? '15, गोमती नगर, लखनऊ' : '15, Gomti Nagar, Lucknow', name: hi ? 'सुनीता देवी' : 'Sunita Devi', post: hi ? 'घरेलू सहायक' : 'House help', code: '', joined: '', uan: '', esino: '', pan: '', acct: '', lop: 1, basic: 9000, adv: 500, pfAuto: false, esiAuto: false, mode: 'upi', end: 'sign', employer: false,
});
const TABLE = [HEADER.join('\t'), 'Amit Verma\tST-07\tAccounts Assistant\t10000\t4000\t1600\t2400\t750\t\t2\t\t\t1000', 'Neha Gupta\tST-08\tSales\t9000\t3600\t1600\t1800\t\t2000\t0\t\t\t', 'Imran Khan\tST-09\tStore Manager\t18000\t7200\t1600\t5200\t\t\t0\t200\t500\t'].join('\n');

const mount: ToolMount = async (root, ctx) => {
  paperStyle();
  const store = persisted<Partial<State> | null>('papers-salary', null);
  const hiPage = document.documentElement.lang.startsWith('hi');
  const fresh = (filled: boolean): State => ({ v: { ...defaultsOf(ALL), month: lastMonth(), lang: hiPage ? 'hi' : 'en', ...(filled ? shop(hiPage) : {}) }, mode: 'one', more: [], less: [], table: '', tpl: 'classic', logo: '', sign: '' });
  const base = fresh(true);
  const saved = store.get();
  let st: State = { ...base, ...saved, v: { ...base.v, ...saved?.v } };
  // Empty numbers come back from storage as null.
  for (const s of ALL) if (st.v[s.key] === null) st.v[s.key] = s.type === 'number' ? NaN : '';
  if (!Array.isArray(st.more)) st.more = [];
  if (!Array.isArray(st.less)) st.less = [];
  if (!LOOKS.some((l) => l.id === st.tpl)) st.tpl = 'classic';
  if (ctx.handoff.length) st.mode = 'many';
  let logo = st.logo ? await loadImage(st.logo).catch(() => undefined) : undefined;
  let sign = st.sign ? await loadImage(st.sign).catch(() => undefined) : undefined;

  const persons = (): { list: Person[]; warn: string[] } => {
    const v = st.v;
    if (st.mode === 'many') {
      if (!st.table.trim()) throw new Error('Paste a table with your employees, or choose a file.');
      const parsed = ((t) => {
        // Rows copied from Excel or Sheets have tabs; commas in them belong to the amounts, and quote marks may be part of a name.
        const tabs = t.split('\n', 10).some((l) => l.includes('\t'));
        const plain = tabs && (t.match(/"/g)?.length ?? 0) > 0 && !/(^|\t|\n)"[^\t]*"(?=\t|\r?\n|$)/.test(t);
        return Papa.parse<string[]>(t, { delimiter: tabs ? '\t' : '', ...(plain ? { quoteChar: '\u0001' } : {}) });
      })(st.table.trim());
      const r = people(parsed.data);
      return { list: r.list, warn: [...r.problems.slice(0, 5), ...(r.problems.length > 5 ? [`${r.problems.length - 5} more problems in the table.`] : []), ...(r.unused.length ? [`These columns are not used: ${r.unused.join(', ')}.`] : [])] };
    }
    if (!String(v.name ?? '').trim()) throw new Error('Enter the name of the employee.');
    const p = nobody();
    for (const k of ['name', 'code', 'post', 'joined', 'uan', 'esino', 'pan', 'acct'] as const) p[k] = String(v[k] ?? '').trim();
    for (const k of ['lop', 'basic', 'hra', 'conv', 'special', 'ot', 'bonus', 'pt', 'tds', 'adv', 'other'] as const) p[k] = Number(v[k] === '' ? NaN : v[k]);
    p.pf = v.pfAuto ? NaN : Number(v.pf);
    p.esi = v.esiAuto ? NaN : Number(v.esi);
    const own = (rows: Record<string, string>[]) => rows.filter((r) => r.name?.trim() || r.amt?.trim()).map((r) => {
      const amt = numberIn(r.amt);
      if (r.amt?.trim() && !Number.isFinite(amt)) throw new Error(`"${r.amt}" is not a number.`);
      return { name: r.name?.trim() ?? '', amt: Number.isFinite(amt) ? amt : 0 };
    });
    p.more = own(st.more);
    p.less = own(st.less);
    return { list: [p], warn: [] };
  };
  const make = (tpl = st.tpl): Paper => {
    const v = st.v;
    const { list, warn } = persons();
    const days = v.days === 'auto' ? daysIn(v.month) : Number(v.days);
    if (!Number.isFinite(daysIn(v.month))) throw new Error('Choose the month.');
    const rates: Rates = { pfAuto: !!v.pfAuto, pfRate: v.pfRate, pfCap: v.pfCap, pfBase: v.pfBase, esiAuto: !!v.esiAuto, esiRate: v.esiRate, esiCap: v.esiCap, esiEmp: v.esiEmp };
    const slips = list.map((p) => ({ p, s: work(p, days, rates) }));
    const above = slips.filter((x) => x.s.notes.includes('esi')).length;
    if (above) warn.push(list.length === 1 ? 'No ESI is taken: the monthly pay is above the ESI limit.' : `No ESI is taken for ${above} of ${list.length} employees: their monthly pay is above the ESI limit.`);
    if (v.pfAuto && Number(v.pfCap) === 25000 && v.month <= '2026-09' && slips.some((x) => !Number.isFinite(x.p.pf) && x.s.fullGross > 15000)) warn.push('Check the PF pay limit: it was 15,000 before 17 September 2026.');
    const firm: Firm = { company: String(v.company ?? ''), address: String(v.address ?? ''), logo, sign, month: v.month, mode: v.mode, paidOn: v.paidOn, ref: String(v.ref ?? ''), end: v.end, employer: !!v.employer, esiEmp: v.esiEmp };
    const file = safeName(`salary slip ${list.length === 1 ? list[0].name : ''} ${v.month}`.replace(/\s+/g, ' '), 'salary-slip');
    return { doc: slipDoc(slips, firm, { look: tpl, lang: v.lang as SlipLang, colour: v.colour, paper: v.paper, file }), text: slipText(slips, firm, v.lang as SlipLang), warn };
  };
  const out = result(ctx.signal, make, { copy: true });
  const thumbs = looks(LOOKS, st.tpl, (id) => {
    const d = make(id).doc;
    return { ...d, pages: d.pages.slice(0, 1) };
  }, (id) => ((st.tpl = id), changed()));
  let dirty = false;
  const flush = () => dirty && ((dirty = false), store.set(st));
  const saveSoon = debounce(flush, 300);
  addEventListener('pagehide', flush, { signal: ctx.signal });
  function changed() {
    dirty = true;
    saveSoon();
    out.soon();
    thumbs.soon();
  }

  const form = h('div', { class: 'pp-form' });
  const ta = textarea({ rows: 8, mono: true, value: st.table, placeholder: 'Name, Basic, HRA, Days absent', onInput: (t) => ((st.table = t), changed()) });
  ta.style.whiteSpace = 'pre';
  ta.style.overflowX = 'auto';
  const setTable = (t: string) => {
    st.table = ta.value = t;
    changed();
  };
  const drop = dropzone({
    accept: '.csv,.txt,.xlsx,.xls', ctx, compact: true, label: 'Choose a CSV or Excel file', hint: 'Files stay on your device',
    onFiles: async ([f]) => {
      if (!f) return;
      try {
        if (['xlsx', 'xls'].includes(extName(f.name))) {
          const X = await import('xlsx');
          const book = X.read(await readBytes(f), { type: 'array', cellDates: true });
          const sheet = book.Sheets[book.SheetNames[0]];
          const rows = sheet ? (X.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: '' }) as unknown[][]) : [];
          setTable(rows.map((r) => r.map((c) => (c instanceof Date /* an hour later: dates from Excel can be a few seconds early */ ? new Date(+c + 36e5).toLocaleDateString('en-GB') : String(c ?? '')).replace(/[\t\n\r]+/g, ' ')).join('\t')).join('\n'));
        } else setTable(await readText(f));
        if (!st.table.trim()) toast('This file has no rows.', 'error', 4000);
      } catch {
        toast('This file could not be read. Save it as CSV and try again.', 'error', 4000);
      }
    },
  });
  const build = () => rebuild(form, fill);
  function fill() {
    const part = (specs: OptionSpec[]) => renderOptions(specs, (vals, key) => {
      st.v[key] = vals[key];
      changed();
    }, { initial: st.v }).el;
    const many = st.mode === 'many';
    const pic = (key: 'logo' | 'sign') => pictureField(st[key], (url, img) => {
      st[key] = url;
      if (key === 'logo') logo = img;
      else sign = img;
      changed();
    });
    const load = (x: OptionValues) => {
      if (!confirm('Replace what you have typed with a sample?')) return;
      Object.assign(st.v, x);
      st.more = [];
      st.less = [];
      st.mode = 'one';
      build();
      changed();
    };
    ta.value = st.table;
    setChildren(form,
      panel('Your slips',
        field('For whom?', segmented([{ value: 'one', label: 'One employee' }, { value: 'many', label: 'Several employees' }], { value: st.mode, onChange: (m) => {
          st.mode = m as State['mode'];
          build();
          changed();
        } })),
        part(MONTH),
        h('div', { class: 'tk-row' },
          button('Next month', { icon: 'arrow-right', size: 'sm', onClick: () => {
            const m = st.v.month;
            st.v.month = nextMonth(m);
            if (/^\d{4}-\d{2}-\d{2}$/.test(st.v.paidOn ?? '')) {
              // Same day one month later, or the last day of a shorter month.
              const to = nextMonth(st.v.paidOn.slice(0, 7));
              st.v.paidOn = `${to}-${String(Math.min(Number(st.v.paidOn.slice(8)), daysIn(to))).padStart(2, '0')}`;
            }
            build();
            changed();
            toast('Moved to the next month. Check days without pay, overtime and advance.', 'info', 4500);
          } }),
          button('Sample: small business', { size: 'sm', onClick: () => load(shop(st.v.lang === 'hi')) }),
          button('Sample: house help', { size: 'sm', onClick: () => load(home(st.v.lang === 'hi')) }),
          button('Clear', { icon: 'eraser', size: 'sm', variant: 'ghost', onClick: () => {
            if (!confirm('Clear all your answers and texts here?')) return;
            const { mode, tpl } = st;
            st = { ...fresh(false), mode, tpl };
            logo = sign = undefined;
            build();
            changed();
          } })), jump()),
      group('Employer', false, part(FIRM), field('Logo (optional)', pic('logo'))),
      many
        ? group('Employees', false, h('div', { class: 'tk-hint' }, 'Copy the rows from Excel or Google Sheets and paste them here. The first line has the column names. Only "Name" and "Basic" are needed.'),
            drop, field('Table', ta),
            h('div', { class: 'tk-row' },
              button('Copy the column names', { icon: 'copy', size: 'sm', onClick: async () => (await copyText(HEADER.join('\t')), toast('Copied to clipboard')) }),
              button('Fill with a sample', { icon: 'sparkles', size: 'sm', onClick: () => {
                if (st.table.trim() && !confirm('Replace what you have typed with a sample?')) return;
                setTable(TABLE);
              } })),
            h('div', { class: 'tk-hint' }, 'More columns: UAN, ESI no, PAN, Account, Joined, PF, ESI, Other. An amount in the PF or ESI column is used instead of the automatic one.'))
        : [
            group('Employee', false, part(WHO)),
            group('Earnings for a full month', false, part(EARN), h('div', { class: 'tk-hint' }, 'Days without pay reduce the monthly pay. Overtime and bonus stay as typed.'), rowsEditor(st.more, { fields: [{ key: 'name', label: 'Other earning' }, { key: 'amt', label: 'Amount', number: true }], add: 'Add earning', onChange: changed, max: 8 })),
          ],
      group('PF and ESI', false, part(RATES), h('div', { class: 'tk-hint' }, 'Rates and limits change, and not every employer has to pay PF or ESI. Check them on the EPFO and ESIC sites. All numbers here can be edited.')),
      many ? null : group('Deductions', false, part(CUT), rowsEditor(st.less, { fields: [{ key: 'name', label: 'Other deduction' }, { key: 'amt', label: 'Amount', number: true }], add: 'Add deduction', onChange: changed, max: 8 })),
      group('Payment and signature', false, part(PAID), field('Signature picture (optional)', pic('sign'))),
      group('Look and page', false, thumbs.el, part(PAGE)));
  }
  root.append(stack(h('div', { class: 'pp' }, form, out.el)));
  build();
  await out.draw();
  thumbs.soon();
  return flush;
};
export default mount;
