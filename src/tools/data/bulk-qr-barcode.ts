/** Hundreds of QR codes or barcodes from a list: label sheets as PDF, or a ZIP of pictures. */
import type { ToolMount } from '../types';
import { button, canvasToBlob, debounce, downloadBlob, downloadZip, field, fmt, h, input, notice, panel, persisted, previewBox, progressBar, select, setChildren, setSelectOptions, sleep, stack, statGrid, table, tabs } from '../../lib/ui';
import { check, Engine, fileName, jobBar, own, savedOptions, tableSource, type Picked } from './_sheets-ui';
import { canvasPen, checkValue, codeCanvas, codeSvg, drawLabel, encode, KINDS, loadCodes, pdfPen, type Code, type Kind } from './_sheets-codes';
import { sampleLabels } from './_sheets-samples';

/** Labels on an A4 sheet: columns, rows, label and gaps in mm. The sheet is centred on the page. */
const SHEETS: Record<string, [number, number, number, number, number, number]> = {
  '65': [5, 13, 38.1, 21.2, 2.5, 0],
  '48': [4, 12, 45.7, 21.2, 2.5, 0],
  '40': [4, 10, 52.5, 29.7, 0, 0],
  '24': [3, 8, 63.5, 33.9, 2.5, 0],
  '24b': [3, 8, 70, 37, 0, 0],
  '21': [3, 7, 63.5, 38.1, 2.5, 0],
  '14': [2, 7, 99.1, 38.1, 2.5, 0],
  '8': [2, 4, 99.1, 67.7, 2.5, 0],
};
const START = {
  kind: 'QR', from: 'list', level: 'M', sheet: '24', cols: 3, rows: 8, w: 63.5, h: 33.9, gx: 2.5, gy: 0, left: 7.25, top: 12.9,
  pt: 8, bold: true, side: true, digits: true, frame: false, fix: false, copies: 1, px: 600,
  before: 'A', first: 1, last: 500, step: 1, len: 3, after: '',
};
interface Row {
  at: number;
  get: (name: string) => string | undefined;
}
interface Item {
  code: Code;
  lines: string[];
  name: string;
  copies: number;
}
const MAX = 10000;

const mount: ToolMount = (root, ctx) => {
  const engine = new Engine(ctx);
  const jobs = jobBar(engine);
  const store = persisted<unknown>('bulk-qr-barcode', null);
  const o = savedOptions(store.get(), START, { kind: KINDS.map((k) => k.value), from: ['list', 'run'], level: ['L', 'M', 'Q', 'H'], sheet: [...Object.keys(SHEETS), 'own'] });
  let headers: string[] = [];
  let rows: string[][] = [];
  let at: number[] = [];
  let value = '';
  let texts = ['', ''];
  let nameBy = '';
  let copyCol = '';
  let items: Item[] = [];
  let stop = false;

  const setup = h('div', { class: 'tk-col', hidden: true });
  const out = h('div', { class: 'tk-col', hidden: true });
  const msg = h('div', { class: 'sh-warn' });
  const stats = statGrid();
  const probs = h('div', { class: 'tk-col' });
  const view = h('canvas', { style: 'width:min(560px,100%);height:auto;background:#fff;box-shadow:0 0 0 1px var(--border)', 'aria-label': 'First page' });
  const size = h('div', { class: 'sh-warn' });
  const pages = h('div', { class: 'tk-hint' });
  const later = debounce(() => build(), 200);
  const change = () => {
    store.set(o);
    later();
  };

  // --- texts with {Column} in them -------------------------------------------------
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
  function fill(pattern: string, r: Row, link: boolean): string {
    return pattern.replace(/\{([^{}]+)\}/g, (all: string, n: string, i: number) => {
      const v = r.get(n);
      if (v === undefined) return all;
      if (!link) return v;
      const before = pattern.slice(0, i);
      // An amount in a UPI link is a plain number, also when the list says "Rs. 1,200/-".
      if (/[?&]am=$/i.test(before)) return amountOf(v);
      if (/wa\.me\/$|[?&]phone=$/i.test(before)) return v.replace(/\D/g, '');
      if (/^(tel|sms|smsto):/i.test(before)) return v.replace(/[^\d+*#]/g, '');
      if (/^(wifi|mecard):/i.test(before)) return v.trim().replace(/([\\;,:"])/g, '\\$1');
      return encodeURIComponent(v.trim()).replace(/%40/g, '@');
    });
  }
  const amountOf = (v: string) => /\d+(\.\d+)?/.exec(v.replace(/,/g, ''))?.[0] ?? '';
  const isLink = (p: string) => /^\s*(https?:\/\/|www\.|(upi|mailto|tel|sms|smsto|geo|whatsapp|wifi|mecard):)/i.test(p);

  let turn = 0;
  async function build() {
    const mine = ++turn;
    const kind = o.kind as Kind;
    const list = source();
    out.hidden = !list.length;
    setChildren(msg);
    if (!list.length) return;
    if (list.length > MAX) {
      out.hidden = true;
      return setChildren(msg, notice('These are more than 10,000 codes. Make at most 10,000 at a time.', 'error'));
    }
    if (!value.trim()) {
      out.hidden = true;
      return setChildren(msg, notice('Choose what goes into the code.', 'warn'));
    }
    await loadCodes(kind);
    if (mine !== turn) return;
    const known = new Set([...headers.map(norm), 'no']);
    const wrong = [...new Set([value, ...texts, nameBy].flatMap((p) => [...p.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1])).filter((n) => !known.has(norm(n))))];
    if (wrong.length) setChildren(msg, notice(h('span', null, h('span', null, 'There is no column with this name:'), ' ', own(wrong.join(', '))), 'warn'));
    const bad: { at: number; value: string; why: string; right?: string }[] = [];
    const made: Item[] = [];
    const link = isLink(value);
    let whole = 0;
    let short = 0;
    const seen = new Set<string>();
    let twice = 0;
    const ci = headers.findIndex((x) => x === copyCol);
    for (const [i, r] of list.entries()) {
      if (i % 200 === 199) {
        await sleep(0);
        if (mine !== turn) return;
      }
      const c = checkValue(kind, fill(value, r, link));
      if (c.added) {
        short++;
        if (c.added === 'whole') whole++;
      }
      if (c.why) {
        bad.push({ at: r.at, value: c.value, why: c.why, right: c.right });
        if (!(o.fix && c.right)) continue;
        c.value = c.right;
      }
      try {
        const code = encode(kind, c.value, o.level);
        const n = ci >= 0 ? Math.max(0, Math.min(1000, Math.floor(Number(amountOf(r.get(copyCol) ?? '')) || 0))) : Math.max(1, Math.min(1000, Math.floor(o.copies) || 1));
        if (seen.has(c.value)) twice++;
        seen.add(c.value);
        made.push({ code, lines: texts.map((t) => fill(t, r, false)), name: fileName((nameBy ? fill(nameBy, r, false) : '') || (/[:/?]/.test(c.value) || c.value.length > 60 ? `${String(i + 1).padStart(String(list.length).length, '0')} ${fill(texts[0], r, false)}` : c.value)), copies: n });
      } catch (e: any) {
        bad.push({ at: r.at, value: c.value, why: /too big/i.test(e?.message) ? 'Too long for a QR code' : 'This value is not valid for the chosen code.' });
      }
    }
    // A list of 13-digit EAN for ITF-14, or of 12-digit UPC for EAN-13: the last digit is a check digit already.
    if (whole > 2 && whole > short * 0.8) setChildren(msg, notice('These numbers seem to have their check digit already and to be of a shorter kind. A second check digit was added. If that is wrong, choose the kind that fits, or put a 0 in front of them in the list.', 'warn'));
    items = made;
    const labels = items.reduce((a, x) => a + x.copies, 0);
    stats.update([
      { label: 'Codes', value: fmt(items.length) },
      { label: 'Labels', value: fmt(labels) },
      { label: 'To check', value: fmt(bad.length) },
      { label: 'Same value again', value: fmt(twice) },
    ]);
    const fixable = bad.some((b) => b.right);
    setChildren(
      probs,
      fixable ? check('Use the correct check digit', o.fix, (v) => ((o.fix = v), change())) : null,
      bad.length
        ? h('details', { class: 'sh-more', open: true }, h('summary', null, o.fix && fixable ? `Values with a problem: ${bad.length}` : `Values with a problem, left out: ${bad.length}`), (() => {
            const t = table([o.from === 'list' ? 'Row' : 'No.', 'Value', 'What is wrong', 'Correct'], bad.slice(0, 300).map((b) => [String(b.at), own(b.value.slice(0, 80)), b.why, own(b.right ?? '')]));
            t.style.maxHeight = '260px';
            return t;
          })())
        : null,
    );
    drawPage();
  }
  function source(): Row[] {
    if (o.from === 'list') {
      const pos = new Map(headers.map((x, j) => [norm(x), j]));
      return rows.map((r, i) => ({ at: at[i], get: (n) => (norm(n) === 'no' && !pos.has('no') ? String(i + 1) : pos.has(norm(n)) ? (r[pos.get(norm(n))!] ?? '') : undefined) }));
    }
    const n = Math.floor((o.last - o.first) / Math.max(1, o.step)) + 1;
    if (!(n > 0)) return [];
    return Array.from({ length: Math.min(n, MAX + 1) }, (_, i) => {
      const v = o.before + String(o.first + i * Math.max(1, Math.floor(o.step))).padStart(Math.min(20, o.len), '0') + o.after;
      return { at: i + 1, get: (x) => (norm(x) === 'number' ? v : norm(x) === 'no' ? String(i + 1) : undefined) };
    });
  }

  // --- the sheet ----------------------------------------------------------------------
  function geometry(): string {
    if (![o.cols, o.rows].every((x) => Number.isInteger(x) && x > 0) || ![o.w, o.h].every((x) => x > 0)) return 'Fill in the size of the label.';
    if (o.w < 8 || o.h < 8) return 'A label needs at least 8 × 8 mm.';
    if (o.left + o.cols * o.w + (o.cols - 1) * o.gx > 210.5 || o.top + o.rows * o.h + (o.rows - 1) * o.gy > 297.5) return 'These labels do not fit on A4 (210 × 297 mm). Make them smaller or take fewer.';
    return '';
  }
  const look = () => ({ pt: Math.min(40, Math.max(4, o.pt || 8)), bold: o.bold, side: o.side, digits: o.digits });
  const place = (k: number) => ({ x: o.left + (k % o.cols) * (o.w + o.gx), y: o.top + Math.floor(k / o.cols) * (o.h + o.gy) });
  let skip = 0;
  const flat = function* () {
    for (const it of items) for (let i = 0; i < it.copies; i++) yield it;
  };
  function drawPage() {
    const err = geometry();
    const per = o.cols * o.rows;
    skip = Math.min(per - 1, Math.max(0, Math.floor(Number(startIn.value) || 1) - 1));
    const k = 4;
    view.width = 210 * k;
    view.height = 297 * k;
    const g = view.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, view.width, view.height);
    setChildren(size);
    if (err) {
      pages.textContent = '';
      return setChildren(size, notice(err, 'error'));
    }
    const pen = canvasPen(g, k);
    let i = skip;
    let least = Infinity;
    for (let q = 0; q < per; q++) pen.frame(place(q).x, place(q).y, o.w, o.h);
    for (const it of flat()) {
      if (i >= per) break;
      const p = place(i++);
      g.save();
      g.beginPath();
      g.rect(p.x * k, p.y * k, o.w * k, o.h * k);
      g.clip();
      least = Math.min(least, drawLabel(pen, it.code, it.lines, look(), p.x, p.y, o.w, o.h));
      g.restore();
    }
    const total = Math.ceil((skip + items.reduce((a, x) => a + x.copies, 0)) / per);
    pages.textContent = !items.length ? '' : o.frame ? `Page 1 of ${total}, with cut lines.` : `Page 1 of ${total}. The thin lines are only shown here, they are not printed.`;
    if (Number.isFinite(least)) {
      const qr = o.kind === 'QR';
      const min = qr ? 0.33 : 0.19;
      if (least < min) setChildren(size, notice(qr ? `The squares of the code are only ${least.toFixed(2)} mm wide. Phones may not read them. Take a larger label, less text or a shorter value.` : `The thinnest bar is only ${least.toFixed(2)} mm wide. Scanners may not read it. Take a wider label or a shorter value.`, 'warn'));
    }
  }

  // --- files -----------------------------------------------------------------------------
  const bar = progressBar();
  const barText = h('span', { class: 'tk-hint' });
  const work = h('div', { class: 'sh-job', hidden: true }, bar, barText, button('Stop', { size: 'sm', icon: 'square', attrs: { class: 'tk-btn sm sh-tap' }, onClick: () => (stop = true) }));
  async function long(fn: (step: (done: number, all: number) => Promise<boolean>) => Promise<void>) {
    if (!items.length) return;
    stop = false;
    work.hidden = false;
    let last = performance.now();
    const btns = [...dl.querySelectorAll('button')];
    btns.forEach((b) => (b.disabled = true));
    try {
      await fn(async (done, all) => {
        if (performance.now() - last > 60) {
          bar.set(done / all);
          barText.textContent = `${fmt(done)} of ${fmt(all)}`;
          await sleep(0);
          last = performance.now();
        }
        return !stop && !ctx.signal.aborted;
      });
    } catch (e: any) {
      setChildren(msg, notice(e?.message ?? 'The file could not be made.', 'error'));
    }
    btns.forEach((b) => (b.disabled = false));
    work.hidden = true;
  }
  const base = () => (o.from === 'list' ? fileName(src.base()) : 'numbers') + (o.kind === 'QR' ? '-qr' : '-barcodes');
  const makePdf = () => long(async (step) => {
    const err = geometry();
    if (err) throw new Error(err);
    const [{ jsPDF }, { pictureText }] = await Promise.all([import('jspdf'), import('../pdf/_textpic')]);
    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    await pictureText(doc, items.map((x) => x.lines.join(' ')).join(' '));
    const pen = pdfPen(doc);
    const per = o.cols * o.rows;
    const all = items.reduce((a, x) => a + x.copies, 0);
    let i = skip;
    for (const it of flat()) {
      if (i && i % per === 0) doc.addPage();
      const p = place(i % per);
      drawLabel(pen, it.code, it.lines, look(), p.x, p.y, o.w, o.h);
      if (o.frame) pen.frame(p.x, p.y, o.w, o.h);
      i++;
      if (!(await step(i - skip, all))) return;
    }
    doc.setProperties({ title: base() });
    downloadBlob(doc.output('blob'), `${base()}-labels.pdf`);
  });
  const makeZip = (svg: boolean) => long(async (step) => {
    const files: { name: string; data: Blob | string }[] = [];
    const width = Math.min(3000, Math.max(100, o.px || 600));
    for (const [i, it] of items.entries()) {
      files.push(svg ? { name: `${it.name}.svg`, data: codeSvg(it.code, it.lines, o.digits, width) } : { name: `${it.name}.png`, data: await canvasToBlob(codeCanvas(it.code, it.lines, o.digits, width)) });
      if (!(await step(i + 1, items.length))) return;
    }
    if (files.length === 1) return downloadBlob(typeof files[0].data === 'string' ? new Blob([files[0].data], { type: 'image/svg+xml' }) : files[0].data, files[0].name);
    await downloadZip(files, `${base()}.zip`);
  });
  const dl = h('div', { class: 'sh-dl' },
    button('Label sheets (PDF)', { variant: 'primary', icon: 'download', onClick: makePdf }),
    button('Pictures (PNG, ZIP)', { icon: 'download', onClick: () => makeZip(false) }),
    button('Pictures (SVG, ZIP)', { icon: 'download', onClick: () => makeZip(true) }),
  );

  // --- form -------------------------------------------------------------------------------
  const num = (k: keyof typeof START, min: number, step: number | string = 1, after?: () => void) =>
    input({ type: 'number', value: o[k] as number, attrs: { min, step, inputmode: 'decimal' }, onInput: (v) => { const n = Number(v); if (v === '' || !Number.isFinite(n) || n < min) return; (o as any)[k] = n; after?.(); change(); } });
  let focus: HTMLInputElement | null = null;
  const pattern = (get: () => string, set: (v: string) => void, ph: string) => {
    const el = input({ value: get(), placeholder: ph, onInput: (v) => (set(v), later()) });
    el.addEventListener('focus', () => (focus = el));
    return el;
  };
  function form() {
    const run = o.from !== 'list';
    const cols = run ? ['Number'] : headers;
    const nt = { 'data-no-translate': '' };
    const valueIn = pattern(() => value, (v) => (value = v), '{Code}');
    focus = null;
    const put = (x: string) => {
      const el = focus ?? valueIn;
      const a = el.selectionStart ?? el.value.length;
      el.value = el.value.slice(0, a) + x + el.value.slice(el.selectionEnd ?? a);
      el.dispatchEvent(new Event('input'));
      el.focus();
      el.setSelectionRange(a + x.length, a + x.length);
    };
    const chips = h('div', { class: 'tk-row', ...nt }, cols.map((x) => { const b = button(`{${x}}`, { size: 'sm', attrs: { class: 'tk-btn sm sh-tap' } }); b.addEventListener('mousedown', (e) => e.preventDefault()); b.addEventListener('click', () => put(`{${x}}`)); return b; }));
    const set = (v: string) => { value = valueIn.value = v; later(); };
    const amount = cols.find((x) => /price|amount|fee|total|रकम|कीमत|फीस/i.test(x));
    const who = cols.find((x) => /name|नाम/i.test(x)) ?? cols[0];
    const kindSel = select(KINDS, { value: o.kind, onChange: (v) => { o.kind = v; qrOnly.forEach((x) => (x.hidden = v !== 'QR')); barOnly.hidden = v === 'QR'; change(); } });
    const qrOnly = [
      field('Repair strength', select([{ value: 'L', label: 'Low, larger squares' }, { value: 'M', label: 'Medium' }, { value: 'Q', label: 'High' }, { value: 'H', label: 'Highest, for rough use' }], { value: o.level, onChange: (v) => ((o.level = v), change()) })),
      check('Text beside the QR code', o.side, (v) => ((o.side = v), change())),
      h('details', { class: 'sh-more', style: 'flex:1 1 100%' }, h('summary', null, 'Links and UPI payments'), h('div', { class: 'tk-col' },
        h('div', { class: 'tk-row' },
          button('Web link', { size: 'sm', icon: 'link', attrs: { class: 'tk-btn sm sh-tap' }, onClick: () => set(`https://example.com/item?code={${cols[0]}}`) }),
          button('UPI payment', { size: 'sm', icon: 'indian-rupee', attrs: { class: 'tk-btn sm sh-tap' }, onClick: () => set(`upi://pay?pa=yourname@bank&pn=Your%20Shop${amount ? `&am={${amount}}` : ''}&cu=INR&tn={${who}}`) }),
        ),
        h('div', { class: 'tk-hint' }, 'The button writes an example into the field above. Put in your own address or your own UPI ID and name. Names in braces are filled from the list, with spaces and signs written as links need them. Scan one code and check the name before you print.'),
      )),
    ];
    const barOnly = check('Write the value under the bars', o.digits, (v) => ((o.digits = v), change()));
    qrOnly.forEach((x) => (x.hidden = o.kind !== 'QR'));
    barOnly.hidden = o.kind === 'QR';
    const colOpts = [{ value: '', label: 'The same for all' }, ...cols.map((x) => ({ value: x, label: x }))];
    setChildren(
      setup,
      panel(
        'What is in the code',
        h('div', { class: 'tk-col' },
          h('div', { class: 'tk-options sh-opts' }, field('Kind of code', kindSel), field('Into the code', valueIn, 'A column in braces, or a text or link with columns in it.')),
          h('div', null, h('div', { class: 'tk-hint', style: 'margin-bottom:6px' }, 'Tap to put a column into the field you typed in last:'), chips),
          h('div', { class: 'tk-options' }, field('Text line 1', pattern(() => texts[0], (v) => (texts[0] = v), 'nothing')), field('Text line 2', pattern(() => texts[1], (v) => (texts[1] = v), 'nothing'))),
          h('div', { class: 'tk-options' }, qrOnly, barOnly),
        ),
      ),
    );
    setSelectOptions(copySel, colOpts);
    copySel.value = copyCol = cols.includes(copyCol) ? copyCol : '';
    copyField.hidden = run;
    setSelectOptions(nameSel, [{ value: '', label: 'The value of the code' }, ...cols.map((x) => ({ value: `{${x}}`, label: x }))]);
    nameSel.value = nameBy;
  }
  const copySel = select([], { onChange: (v) => ((copyCol = v), (copyNum.hidden = !!v), later()) });
  const nameSel = select([], { onChange: (v) => ((nameBy = v), later()) });
  const copyField = field('Copies from a column', copySel);
  const copyNum = field('Copies of each', num('copies', 1));
  const startIn = input({ type: 'number', value: 1, attrs: { min: 1, inputmode: 'numeric' }, onInput: () => drawPage() });

  const own4: (keyof typeof START)[] = ['cols', 'rows', 'w', 'h', 'gx', 'gy', 'left', 'top'];
  const names: Record<string, string> = { cols: 'Across', rows: 'Down', w: 'Label width (mm)', h: 'Label height (mm)', gx: 'Gap across (mm)', gy: 'Gap down (mm)', left: 'From the left edge (mm)', top: 'From the top edge (mm)' };
  const ownIn = Object.fromEntries(own4.map((k) => [k, num(k, k === 'cols' || k === 'rows' ? 1 : k === 'w' || k === 'h' ? 5 : 0, k === 'cols' || k === 'rows' ? 1 : 'any', () => { o.sheet = 'own'; sheetSel.value = 'own'; })]));
  const sheetSel = select(
    [...Object.entries(SHEETS).sort((a, b) => b[1][0] * b[1][1] - a[1][0] * a[1][1]).map(([k, [c, r, w, hh]]) => ({ value: k, label: `${c * r} on a page, ${w} × ${hh} mm` })), { value: 'own', label: 'My own size' }],
    {
      value: o.sheet,
      onChange: (v) => {
        o.sheet = v;
        const s = SHEETS[v];
        if (s) {
          [o.cols, o.rows, o.w, o.h, o.gx, o.gy] = s;
          o.left = Math.round(((210 - o.cols * o.w - (o.cols - 1) * o.gx) / 2) * 100) / 100;
          o.top = Math.round(((297 - o.rows * o.h - (o.rows - 1) * o.gy) / 2) * 100) / 100;
          own4.forEach((k) => ((ownIn[k] as HTMLInputElement).value = String(o[k])));
        } else ownBox.open = true;
        change();
      },
    },
  );
  const ownBox = h('details', { class: 'sh-more' }, h('summary', null, 'Own size in mm'), h('div', { style: 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:end' }, own4.map((k) => field(names[k], ownIn[k]))));
  setChildren(
    out,
    panel('Your codes', h('div', { class: 'tk-col' }, stats, probs)),
    h('div', { class: 'tk-side' },
      panel(
        'Label sheet',
        h('div', { class: 'tk-options stack' },
          field('Labels on A4', sheetSel, 'The size stands on the packet of the label paper.'),
          ownBox,
          field('Start at label number', startIn, 'For a sheet that is already partly used. Count from the top left.'),
          copyField,
          copyNum,
          field('Text size (pt)', num('pt', 4, 'any')),
          check('First line in bold', o.bold, (v) => ((o.bold = v), change())),
          check('Print cut lines', o.frame, (v) => ((o.frame = v), change())),
        ),
      ),
      panel('First page', h('div', { class: 'tk-col' }, size, previewBox(view, true), pages)),
    ),
    panel(
      'Download',
      h('div', { class: 'tk-col' },
        dl,
        work,
        h('div', { class: 'tk-options' }, field('Name of each picture file', nameSel), field('Width of a picture (pixels)', num('px', 100, 1))),
        h('div', { class: 'tk-hint' }, 'Print the PDF at 100% or "Actual size", not "Fit to page", or the codes miss the labels. Print one page on plain paper first and hold it against the label sheet. Hindi text goes into the PDF as a sharp picture.'),
      ),
    ),
  );

  async function use(t: Picked | null) {
    headers = [];
    rows = [];
    if (t) {
      const d = await jobs.job('Working…', () => engine.run<{ headers: string[]; rows: string[][]; at: number[] }>('texts', { ref: t.ref, max: MAX + 1 }), (e) => setChildren(msg, notice(e.message, 'error')));
      if (!d) return;
      ({ headers, rows, at } = d);
      const find = (re: RegExp) => headers.find((x) => re.test(x));
      const code = find(/barcode|ean|upc|sku|code|कोड|^(id|link|url)$|number|\bno\b|नंबर/i) ?? headers[0];
      const label = find(/name|item|product|title|नाम|सामान/i);
      const price = find(/price|mrp|rate|कीमत|दाम|मूल्य/i);
      value = `{${code}}`;
      texts = [label && label !== code ? `{${label}}` : `{${code}}`, price ? (rows.some((r) => /₹|rs|inr|[$€£]/i.test(r[headers.indexOf(price)] ?? '')) ? `{${price}}` : `₹ {${price}}`) : ''];
      nameBy = '';
      copyCol = find(/^(copies|qty of labels|labels|प्रतियाँ)$/i) ?? '';
      copyNum.hidden = !!copyCol;
      form();
    }
    setup.hidden = !t;
    await build();
  }
  const src = tableSource({ ctx, engine, label: 'Choose an Excel or CSV list', sample: { name: 'Sample products', text: sampleLabels }, pasteLabel: 'Paste values or rows instead', pastePlaceholder: 'One value in each line, or rows copied from Excel', onTable: use });
  const text = (k: 'before' | 'after') => input({ value: o[k], onInput: (v) => ((o[k] = v), change()) });
  const runBox = panel('Running numbers', h('div', { class: 'tk-options' },
    field('Before the number', text('before')), field('First', num('first', 0)), field('Last', num('last', 0)), field('Step', num('step', 1)), field('Digits', num('len', 1), '3 makes 001, 002, 003.'), field('After the number', text('after'))));
  const listBox = panel('Your list', src.el);
  function from() {
    const run = o.from !== 'list';
    listBox.hidden = run;
    runBox.hidden = !run;
    if (run) {
      value = '{Number}';
      texts = [o.kind === 'QR' ? '{Number}' : '', ''];
      nameBy = '';
      copyCol = '';
      copyNum.hidden = false;
      headers = ['Number'];
      setup.hidden = false;
      form();
      void build();
    } else {
      headers = [];
      rows = [];
      setup.hidden = out.hidden = true;
      if (src.last()) void use(src.last());
    }
  }
  root.append(
    stack(
      tabs([{ id: 'list', label: 'From a list' }, { id: 'run', label: 'Running numbers' }], { value: o.from === 'list' ? 'list' : 'run', onChange: (v) => ((o.from = v), store.set(o), from()) }),
      listBox, runBox, jobs.el, setup, msg, out,
    ),
  );
  from();
};
export default mount;
