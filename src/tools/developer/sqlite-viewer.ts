/** SQLite viewer: opens a database file in a worker, shows, searches and changes its tables, runs SQL and saves copies. */
import type { ToolMount } from '../types';
import {
  h, stack, panel, button, dropzone, setChildren, notice, select, setSelectOptions, input, textarea, checkbox, progressBar, statGrid, badge, icon, toast, tabs, codeBlock, copyText, field,
  formatBytes, downloadBlob, downloadZip, pickFiles, baseName, segmented, debounce, sideLayout, previewBox,
} from '../../lib/ui';
import { detectFile } from '../files/_magic';
import type { Ask, Cell, Col, Obj } from './_sqlite-worker';

const CSS = `
.sq-list{display:flex;flex-direction:column;gap:2px;max-height:62vh;overflow:auto}
.sq-list button{display:flex;gap:8px;align-items:center;width:100%;min-height:40px;padding:6px 10px;border:0;border-radius:11px;background:none;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.sq-list button:hover{background:var(--surface-2)}
.sq-list button[aria-current=true]{background:var(--pick);color:var(--pick-ink)}
.sq-list button .icon{flex:none;color:inherit;opacity:.75}
.sq-list button b{flex:1;min-width:0;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sq-list button small{font-variant-numeric:tabular-nums;opacity:.8}
.sq-pick{display:none}
.sq-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.sq-bar .tk-input{flex:1 1 170px;min-width:0;max-width:320px}
.sq-bar .tk-select{width:auto;max-width:100%}
.sq-t{max-height:min(66vh,680px);overflow:auto;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface)}
.sq-t table{border-collapse:separate;border-spacing:0;min-width:100%;font-size:.92rem}
.sq-t th{position:sticky;top:0;z-index:2;padding:0;background:var(--surface-2);border-bottom:1px solid var(--border);text-align:left;white-space:nowrap}
.sq-t th button{display:flex;gap:6px;align-items:center;width:100%;min-height:44px;padding:4px 12px;border:0;background:none;color:var(--text);font:inherit;font-weight:600;cursor:pointer;text-align:left}
.sq-t th span{padding:0 12px;font-weight:600}
.sq-t th small{display:block;color:var(--text-3);font-weight:400;font-size:.78rem}
.sq-t td{max-width:340px;height:40px;padding:4px 12px;border-bottom:1px solid var(--border);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sq-t.go td{cursor:pointer}
.sq-t td:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.sq-t.go tr:hover td{background:var(--surface-2)}
.sq-t td.n{text-align:right;font-variant-numeric:tabular-nums}
.sq-t td i{color:var(--text-3);font-style:normal}
.sq-t td img{display:block;max-width:120px;max-height:64px;border-radius:6px}
.sq-go{display:flex;flex-wrap:wrap;gap:8px}
.sq-sql{font-family:var(--mono);font-size:.95rem}
.sq-dlg{width:min(640px,calc(100vw - 20px));max-height:calc(100dvh - 20px);padding:0;border:0;border-radius:var(--radius-lg);background:var(--surface);color:var(--text);box-shadow:var(--shadow-lg)}
.sq-dlg::backdrop{background:rgba(10,10,20,.5)}
.sq-dlg>form{display:flex;flex-direction:column;gap:12px;max-height:calc(100dvh - 20px);padding:18px;overflow:auto}
.sq-dlg h3{margin:0;font-size:1.1rem;overflow-wrap:anywhere}
.sq-cond{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}
.sq-cond .tk-select,.sq-cond .tk-input{width:auto;flex:1 1 130px;max-width:240px;min-width:0}
@media (max-width:860px){.sq-list{display:none}.sq-pick{display:block}.sq-go .tk-btn{flex:1 1 auto}}
`;

const SAY: Record<string, string> = {
  empty: 'This file is empty (0 bytes).',
  damaged: 'This database is damaged and can not be opened. If you copied it from a running app or phone, copy it again while the app is closed.',
  memory: 'The database needs more memory than this browser gives. Files of 100 MB usually work on a computer, on a phone the limit is lower.',
  locked: 'This looks like an encrypted database, for example with SQLCipher. The whole file is scrambled, and without the key of the app nothing in it can be read. This tool can not unlock it.',
  nowal: 'The second file is not a WAL file of SQLite. It has the same name as the database with "-wal" at the end.',
  gone: 'This row was not found any more. Reload the table.',
  stopped: 'Stopped.',
  engine: 'A part of this tool could not be loaded. Check your internet connection and reload the page.',
};
const PAGE_SIZES = ['50', '100', '500'];

const mount: ToolMount = (root, ctx) => {
  if (!document.getElementById('sq-css')) document.head.append(h('style', { id: 'sq-css' }, CSS));

  // ---- Worker ----
  let worker: Worker | null = null;
  let seq = 0;
  const waiting = new Map<number, { res: (v: any) => void; rej: (e: Error) => void; tick?: (n: number) => void }>();
  let file: File | null = null;
  let wal: File | null = null;
  let name = 'database.db';
  let schema: Obj[] = [];
  /** Everything that changed the database. After a stop it is done again on the untouched file. */
  let log: any[] = [];
  let alive = false;
  function boot() {
    worker = new Worker(new URL('./_sqlite-worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      alive = true;
      const m = e.data;
      const w = waiting.get(m.id);
      if (!w) return;
      if ('tick' in m) return w.tick?.(m.tick);
      waiting.delete(m.id);
      if ('fail' in m) w.rej(new Error(m.fail));
      else w.res(m.ok);
    };
    worker.onerror = (e) => {
      e.preventDefault();
      kill(alive ? 'memory' : 'engine');
    };
  }
  function kill(why: string) {
    worker?.terminate();
    worker = null;
    const list = [...waiting.values()];
    waiting.clear();
    list.forEach((w) => w.rej(new Error(why)));
  }
  ctx.signal.addEventListener('abort', () => kill('stopped'));
  const send = (msg: any, tick?: (n: number) => void): Promise<any> =>
    new Promise((res, rej) => {
      if (!worker) boot();
      waiting.set(++seq, { res, rej, tick });
      worker!.postMessage({ ...msg, id: seq });
    });
  /** Like send, but opens the file again first when the worker had to be stopped. */
  async function call(msg: any, tick?: (n: number) => void): Promise<any> {
    if (!worker) {
      await send({ type: 'open', file, wal });
      for (const m of log) await send(m).catch(() => {});
    }
    return send(msg, tick);
  }
  const words = (e: any) => SAY[e?.message] ?? String(e?.message ?? e);

  // ---- Progress ----
  const bar = progressBar();
  const barText = h('div', { class: 'tk-hint' });
  const progress = panel(null, barText, bar, h('div', { style: 'margin-top:10px' }, button('Stop', { icon: 'x', size: 'sm', onClick: () => kill('stopped') })));
  progress.hidden = true;
  /** Shows that something is going on when it takes longer than a moment. */
  async function long<T>(text: string, job: Promise<T>): Promise<T> {
    const t = setTimeout(() => {
      barText.textContent = text;
      bar.set(null);
      progress.hidden = false;
    }, 350);
    try {
      return await job;
    } finally {
      clearTimeout(t);
      progress.hidden = true;
    }
  }

  const status = h('div', { class: 'tk-col' });
  const head = h('div', { class: 'tk-col' });
  const work = h('div', { class: 'tk-col' });
  work.hidden = true;

  // ---- Opening ----
  async function choose(files: File[]) {
    const second = files.find((f) => /-wal$/i.test(f.name));
    const main = files.find((f) => f !== second && !/-shm$/i.test(f.name));
    if (!main) {
      if (second && file) {
        if (edited && !confirm('Your changes are not saved yet. Go on without them?')) return;
        wal = second;
        return open();
      }
      return setChildren(status, notice('This is only the WAL file with the latest changes. Choose the database itself together with it.', 'warn'));
    }
    file = main;
    wal = second ?? null;
    name = main.name;
    await open();
  }
  async function open() {
    kill('stopped');
    log = [];
    work.hidden = true;
    setChildren(head);
    setChildren(status);
    try {
      const r = await long('Opening the database…', send({ type: 'open', file, wal }));
      schema = r.schema;
      const notes: HTMLElement[] = [];
      if (r.wal && !wal) notes.push(notice(h('div', null, h('div', null, 'This database was in WAL mode. The newest changes can be in a second file with the same name and "-wal" at the end, and those are not shown yet.'), h('div', { style: 'margin-top:8px' }, button('Add the WAL file', { size: 'sm', icon: 'plus', onClick: async () => {
        const [f] = await pickFiles();
        if (f) await choose([new File([f], /-wal$/i.test(f.name) ? f.name : `${f.name}-wal`)]);
      } }))), 'warn'));
      if (wal) notes.push(notice(r.frames ? `The changes from the WAL file are included (${r.frames} pages).` : 'The WAL file has no finished changes for this database. Nothing was added from it.', r.frames ? 'success' : 'info'));
      if (schema.some((o) => /no such module/i.test(o.error ?? ''))) notes.push(notice('Some tables use an extension that is missing here, such as FTS5 or R*Tree. Those tables can not be opened. All others work.', 'warn'));
      setChildren(status, notes);
      show();
    } catch (e: any) {
      const code = String(e?.message);
      if (code === 'stopped') return;
      let text = words(e);
      if (code === 'notdb' && file) {
        const d = await detectFile(file);
        text = /\.crypt\d*$/i.test(file.name)
          ? 'This is an encrypted WhatsApp backup. It can only be read with the key of WhatsApp. This tool can not unlock it.'
          : d.by === 'signature'
            ? `This is not an SQLite database. By its content it is: ${d.name}`
            : 'This is not an SQLite database. Such a file begins with the words "SQLite format 3". Access (.mdb, .accdb), MySQL and SQL Server files can not be opened here.';
      }
      setChildren(status, notice(text, 'error'));
    }
  }
  async function fresh() {
    file = null;
    wal = null;
    name = 'new.db';
    await open();
    show('sql');
    drop.classList.add('compact');
  }

  // ---- Frame of the page ----
  let table = '';
  let edited = 0;
  const objects = () => schema.filter((o) => (o.type === 'table' || o.type === 'view') && !o.inner);
  const listEl = h('div', { class: 'sq-list' });
  const pickEl = select([], { attrs: { 'aria-label': 'Table' }, onChange: (v) => openTable(v) });
  function showList() {
    const list = objects();
    setChildren(listEl, list.map((o) => h('button', { type: 'button', 'aria-current': String(o.name === table), title: o.name, onClick: () => openTable(o.name) }, icon(o.type === 'view' ? 'eye' : 'table'), h('b', { 'data-no-translate': '' }, o.name), h('small', null, o.type === 'view' ? 'view' : o.rows === null ? '' : o.rows.toLocaleString('en-IN')))));
    setSelectOptions(pickEl, list.map((o) => ({ value: o.name, label: o.rows === null ? o.name : `${o.name} (${o.rows.toLocaleString('en-IN')})` })));
    pickEl.querySelectorAll('option').forEach((x) => x.setAttribute('data-no-translate', ''));
    pickEl.value = table;
    side.hidden = !list.length;
  }
  function showHead() {
    const list = objects();
    head.replaceChildren(
      statGrid([
        { label: 'File', value: name },
        { label: 'Size', value: file ? formatBytes(file.size) : 'new' },
        { label: 'Tables', value: list.filter((o) => o.type === 'table').length },
        { label: 'Views and indexes', value: schema.filter((o) => o.type === 'view' || o.type === 'index').length },
      ]),
      panel(null, h('div', { class: 'sq-go' }, button('Save a copy (.db)', { variant: 'primary', icon: 'save', onClick: () => void saveDb() }), button('Export', { icon: 'download', onClick: () => exportDialog(null) }), button('Bring in a CSV', { icon: 'upload', onClick: () => void bringCsv() }), button('New database', { variant: 'ghost', icon: 'plus', onClick: () => {
        if (!edited || confirm('Your changes are not saved yet. Go on without them?')) {
          edited = 0;
          void fresh();
        }
      } })), changed),
    );
  }
  const changed = h('div', { class: 'tk-hint', style: 'margin-top:8px' });
  function touch() {
    edited++;
    changed.textContent = 'You changed something. The file on your device stays as it is until you save a copy.';
  }
  const warnLeave = (e: BeforeUnloadEvent) => {
    if (edited) e.preventDefault();
  };
  addEventListener('beforeunload', warnLeave);

  function show(where = 'rows') {
    edited = 0;
    changed.textContent = '';
    const list = objects();
    table = list.find((o) => o.type === 'table' && o.rows)?.name ?? list[0]?.name ?? '';
    showHead();
    showList();
    work.hidden = false;
    setChildren(sqlOut);
    tab.value = table ? where : 'sql';
    turn(tab.value);
  }
  function refresh(s: Obj[]) {
    schema = s;
    if (!objects().some((o) => o.name === table)) table = objects()[0]?.name ?? '';
    showHead();
    showList();
  }

  // ---- Rows ----
  let ask: Ask = { name: '', sort: null, filters: [], search: '' };
  let offset = 0;
  let limit = 50;
  let total = 0;
  let cols: Col[] = [];
  let key: string[] | null = null;
  const grid = h('div', { class: 'sq-t go' });
  const place = h('span', { class: 'tk-hint' });
  const prev = button('', { icon: 'chevron-left', title: 'Previous page', onClick: () => void load(offset - limit) });
  const next = button('', { icon: 'chevron-right', title: 'Next page', onClick: () => void load(offset + limit) });
  const search = input({ placeholder: 'Search in all columns', attrs: { type: 'search', 'aria-label': 'Search in all columns' }, onInput: debounce((v: string) => {
    ask.search = v.trim();
    void load(0);
  }, 350) });
  const conds = h('div');
  const addRow = button('Add a row', { size: 'sm', icon: 'plus', onClick: () => rowDialog() });
  const rowsPart = h(
    'div',
    { class: 'tk-col' },
    h('div', { class: 'sq-bar' }, search, button('Filter', { size: 'sm', icon: 'sliders-horizontal', onClick: () => {
      ask.filters.push({ col: cols[0]?.name ?? '', op: 'has', value: '' });
      showConds();
    } }), addRow, button('Export this table', { size: 'sm', icon: 'download', onClick: () => exportDialog(ask) })),
    conds,
    grid,
    h('div', { class: 'sq-bar' }, prev, place, next, h('span', { style: 'flex:1' }), select(PAGE_SIZES.map((x) => ({ value: x, label: `${x} rows` })), { value: '50', attrs: { 'aria-label': 'Rows per page' }, onChange: (v) => {
      limit = +v;
      void load(0);
    } })),
  );
  function showConds() {
    const again = debounce(() => void load(0), 350);
    setChildren(conds, ask.filters.map((f, i) => h(
      'div',
      { class: 'sq-cond' },
      (() => {
        const s = select(cols.map((c) => c.name), { value: f.col, attrs: { 'aria-label': 'Column', 'data-no-translate': '' }, onChange: (v) => ((f.col = v), void load(0)) });
        return s;
      })(),
      select([{ value: 'has', label: 'contains' }, { value: 'starts', label: 'starts with' }, { value: 'is', label: 'is exactly' }, { value: 'not', label: 'is not' }, { value: 'more', label: 'is more than' }, { value: 'less', label: 'is less than' }, { value: 'empty', label: 'is empty' }, { value: 'filled', label: 'is not empty' }], { value: f.op, attrs: { 'aria-label': 'Condition' }, onChange: (v) => {
        f.op = v;
        showConds();
        void load(0);
      } }),
      f.op === 'empty' || f.op === 'filled' ? null : input({ value: f.value, placeholder: 'Value', attrs: { 'aria-label': 'Value' }, onInput: (v) => ((f.value = v), again()) }),
      button('', { icon: 'x', variant: 'ghost', title: 'Remove the filter', onClick: () => {
        ask.filters.splice(i, 1);
        showConds();
        void load(0);
      } }),
    )));
  }
  const draw = (c: Cell, urls: string[]): Node | string => {
    if (c === null) return h('i', null, 'empty');
    if (typeof c !== 'object') return String(c);
    if (c.t === 'b') {
      if (/^image\//.test(c.mime) && c.data && c.data.length === c.n) {
        const url = URL.createObjectURL(new Blob([c.data as BlobPart], { type: c.mime }));
        urls.push(url);
        return h('img', { src: url, alt: '', loading: 'lazy' });
      }
      return h('i', null, `${c.mime ? c.mime.split('/')[1].toUpperCase() : 'Data'}, ${formatBytes(c.n)}`);
    }
    return c.t === 's' ? `${c.v}…` : c.v;
  };
  /** Arrow keys walk through the cells of a table and Enter opens one, so that a mouse is not needed. */
  function keys(t: HTMLElement) {
    t.querySelectorAll('td').forEach((c, i) => (c.tabIndex = i ? -1 : 0));
    t.addEventListener('keydown', (e) => {
      const c = (e.target as Element).closest('td');
      if (!c) return;
      const line = c.parentElement as HTMLTableRowElement;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        return c.click();
      }
      const to = { ArrowRight: c.nextElementSibling, ArrowLeft: c.previousElementSibling, ArrowDown: line.nextElementSibling?.children[c.cellIndex], ArrowUp: line.previousElementSibling?.children[c.cellIndex] }[e.key] as HTMLElement | null | undefined;
      if (!to) return;
      e.preventDefault();
      c.tabIndex = -1;
      to.tabIndex = 0;
      to.focus();
    });
    return t;
  }
  const isNum = (c: Cell) => typeof c === 'number' || (!!c && typeof c === 'object' && (c.t === 'i' || c.t === 'r'));
  let shown: string[] = [];
  let turnNo = 0;
  async function load(at = offset) {
    const o = objects().find((x) => x.name === table);
    if (!o) return;
    offset = Math.max(0, at);
    const mine = ++turnNo;
    let r: { cols: Col[]; rows: { key: Cell[] | null; cells: Cell[] }[]; total: number; key: string[] | null };
    try {
      if (o.error) throw new Error(o.error);
      r = await long('Reading the table…', call({ type: 'rows', ask, offset, limit }));
    } catch (e: any) {
      if (mine === turnNo) setChildren(grid, h('div', { style: 'padding:12px' }, notice(/no such module/i.test(e?.message) ? 'This table uses an extension that is missing here (such as FTS5 or R*Tree) and can not be opened.' : words(e), 'error')));
      return;
    }
    if (mine !== turnNo) return;
    ({ cols, total, key } = r);
    shown.forEach((u) => URL.revokeObjectURL(u));
    const urls = (shown = [] as string[]);
    const top = h('tr', null, cols.map((c) => h('th', null, h('button', { type: 'button', title: 'Sort', onClick: () => {
      ask.sort = ask.sort?.col !== c.name ? { col: c.name, desc: false } : ask.sort.desc ? null : { col: c.name, desc: true };
      void load(0);
    } }, h('div', { 'data-no-translate': '' }, c.name, h('small', null, `${c.type || '-'}${c.pk ? ' PK' : ''}`)), ask.sort?.col === c.name ? icon(ask.sort.desc ? 'arrow-down' : 'arrow-up') : null))));
    const body = r.rows.map((x) => h('tr', null, x.cells.map((c, i) => h('td', { class: isNum(c) ? 'n' : undefined, 'data-no-translate': c === null || (typeof c === 'object' && c.t === 'b') ? undefined : '', onClick: () => void cellDialog(x.key, cols[i], c) }, draw(c, urls)))));
    setChildren(grid, keys(h('table', null, h('thead', null, top), h('tbody', null, body))), r.rows.length ? null : h('div', { class: 'tk-hint', style: 'padding:14px' }, ask.search || ask.filters.length ? 'No row fits.' : 'This table has no rows.'));
    grid.scrollTop = 0;
    prev.disabled = offset <= 0;
    next.disabled = offset + limit >= total;
    place.textContent = total ? `${(offset + 1).toLocaleString('en-IN')} to ${Math.min(total, offset + limit).toLocaleString('en-IN')} of ${total.toLocaleString('en-IN')}` : '0';
    addRow.hidden = o.type === 'view';
  }
  function openTable(n: string) {
    table = n;
    ask = { name: n, sort: null, filters: [], search: '' };
    search.value = '';
    offset = 0;
    setChildren(conds);
    showList();
    if (tab.value === 'sql') tab.value = 'rows';
    turn(tab.value);
  }

  // ---- Dialogs ----
  function dialog(title: string, body: any, buttons: (dlg: HTMLDialogElement) => any, onSubmit?: () => void) {
    const dlg = h('dialog', { class: 'sq-dlg', 'aria-label': title }) as HTMLDialogElement;
    dlg.append(h('form', { onSubmit: (e: Event) => {
      e.preventDefault();
      onSubmit?.();
    } }, h('h3', null, title), body, h('div', { class: 'sq-go' }, buttons(dlg))));
    dlg.addEventListener('close', () => dlg.remove());
    dlg.addEventListener('click', (e) => e.target === dlg && dlg.close());
    document.body.append(dlg);
    dlg.showModal();
    return dlg;
  }
  /** What was typed becomes a value of the chosen kind. */
  function typed(kind: string, v: string): Cell {
    if (kind === 'null') return null;
    if (kind === 'text') return v;
    const t = v.trim().replace(',', '.');
    if (kind === 'integer') {
      if (!/^[+-]?\d+$/.test(t)) throw new Error('This is not a whole number.');
      const b = BigInt(t);
      if (b > 9223372036854775807n || b < -9223372036854775808n) throw new Error('This number is too large for SQLite.');
      return { t: 'i', v: String(b) };
    }
    if (t === '' || !Number.isFinite(Number(t))) throw new Error('This is not a number.');
    return { t: 'r', v: t };
  }
  const KINDS = [{ value: 'text', label: 'Text' }, { value: 'integer', label: 'Whole number' }, { value: 'real', label: 'Decimal number' }, { value: 'null', label: 'Empty (NULL)' }];

  async function cellDialog(by: Cell[] | null, col: Col, first: Cell) {
    let value = first;
    let kind = '';
    if (by && key) {
      try {
        const r = await call({ type: 'cell', name: table, col: col.name, by: key, key: by });
        value = r.value;
        kind = r.type;
      } catch (e) {
        return toast(words(e), 'error', 4000);
      }
    }
    const isBlob = !!value && typeof value === 'object' && value.t === 'b';
    const text = value === null ? '' : typeof value !== 'object' ? String(value) : value.t === 'b' ? '' : value.v;
    kind ||= value === null ? 'null' : isBlob ? 'blob' : isNum(value) ? 'real' : 'text';
    const can = !!by && !col.made && objects().find((o) => o.name === table)?.type === 'table';
    const err = h('div');
    const area = textarea({ value: text, rows: Math.min(12, Math.max(3, text.split('\n').length, Math.ceil(text.length / 60))), readonly: !can || isBlob, attrs: { 'aria-label': col.name } });
    const sel = select(KINDS, { value: kind === 'blob' ? 'text' : kind, onChange: (v) => (area.disabled = v === 'null') });
    area.disabled = kind === 'null' && can;
    let url = '';
    const store = async (v: Cell) => {
      const msg = { type: 'set', name: table, col: col.name, by: key, key: by, value: v };
      try {
        await call(msg);
      } catch (e) {
        return setChildren(err, notice(words(e), 'error'));
      }
      log.push(msg);
      touch();
      dlg.close();
      await load();
    };
    const submit = () => {
      try {
        void store(typed(sel.value, area.value));
      } catch (e: any) {
        setChildren(err, notice(e.message, 'error'));
      }
    };
    let shownValue: any = area;
    if (isBlob) {
      const b = value as Extract<Cell, { t: 'b' }>;
      const blob = new Blob([(b as any).data], { type: b.mime || 'application/octet-stream' });
      url = URL.createObjectURL(blob);
      const hex = [...((b as any).data as Uint8Array).slice(0, 256)].map((x) => x.toString(16).padStart(2, '0')).join(' ');
      shownValue = h('div', { class: 'tk-col' }, /^image\//.test(b.mime) ? previewBox(h('img', { src: url, alt: '' })) : codeBlock(hex + (b.n > 256 ? ' …' : '')), h('div', { class: 'tk-hint' }, `${b.mime || 'Binary data'}, ${formatBytes(b.n)}`));
    }
    const ext: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/bmp': 'bmp', 'image/avif': 'avif', 'application/pdf': 'pdf', 'application/zip': 'zip' };
    const dlg = dialog(
      col.name,
      h('div', { class: 'tk-col' }, shownValue, can && !isBlob ? field('Kind of value', sel) : null, !by && !isBlob ? h('div', { class: 'tk-hint' }, 'Results and views can only be looked at. Open the table to change a value.') : null, err),
      (d) => [
        can && !isBlob ? h('button', { type: 'submit', class: 'tk-btn primary' }, 'Change the value') : null,
        isBlob ? button('Download', { icon: 'download', variant: 'primary', onClick: () => downloadBlob(new Blob([(value as any).data], { type: (value as any).mime || 'application/octet-stream' }), `${table}-${col.name}.${ext[(value as any).mime] ?? 'bin'}`) }) : button('Copy', { icon: 'copy', onClick: async () => {
          await copyText(text);
          toast('Copied to clipboard');
        } }),
        can ? button('Put in a file', { icon: 'upload', onClick: async () => {
          const [f] = await pickFiles();
          if (!f) return;
          if (f.size > 50e6) return void setChildren(err, notice('This file is too large. Up to 50 MB fit into one cell here.', 'error'));
          await store({ t: 'b', n: f.size, mime: '', data: new Uint8Array(await f.arrayBuffer()) });
        } }) : null,
        can ? button('Delete this row', { icon: 'trash', variant: 'danger', onClick: async () => {
          if (!confirm('Delete the whole row?')) return;
          const msg = { type: 'remove', name: table, by: key, key: by };
          try {
            await call(msg);
            log.push(msg);
            touch();
            d.close();
            refresh(await call({ type: 'schema' }));
            await load();
          } catch (e) {
            setChildren(err, notice(words(e), 'error'));
          }
        } }) : null,
        button('Close', { variant: 'ghost', onClick: () => d.close() }),
      ],
      submit,
    );
    dlg.querySelector('h3')!.setAttribute('data-no-translate', '');
    dlg.addEventListener('close', () => url && URL.revokeObjectURL(url));
  }

  function rowDialog() {
    const err = h('div');
    const fields = cols.filter((c) => !c.made).map((c) => {
      const inp = input({ placeholder: c.dflt !== null ? `Standard: ${c.dflt}` : c.pk && /int/i.test(c.type) ? 'Filled in by itself' : c.notnull ? 'Required' : 'Empty (NULL)' });
      return { c, inp };
    });
    const submit = async () => {
      const values: Record<string, Cell> = {};
      for (const { c, inp } of fields) {
        const v = inp.value;
        if (v === '') continue;
        // The kind of the column decides, as in SQLite itself.
        const t = v.trim();
        const numeric = /int|real|floa|doub|num|dec|bool|date/i.test(c.type);
        values[c.name] = numeric && /^[+-]?\d{1,18}$/.test(t) ? { t: 'i', v: t } : numeric && t !== '' && Number.isFinite(Number(t)) ? { t: 'r', v: t } : v;
      }
      const msg = { type: 'add', name: table, values };
      try {
        await call(msg);
      } catch (e) {
        return setChildren(err, notice(words(e), 'error'));
      }
      log.push(msg);
      touch();
      dlg.close();
      refresh(await call({ type: 'schema' }));
      await load();
      toast('Row added');
    };
    const dlg = dialog(
      'Add a row',
      h('div', { class: 'tk-col' }, fields.map(({ c, inp }) => {
        const f = field(`${c.name}${c.type ? ` (${c.type})` : ''}`, inp);
        f.querySelector('.tk-label')!.setAttribute('data-no-translate', '');
        return f;
      }), err),
      (d) => [h('button', { type: 'submit', class: 'tk-btn primary' }, 'Add the row'), button('Close', { variant: 'ghost', onClick: () => d.close() })],
      () => void submit(),
    );
  }

  // ---- Structure ----
  const structPart = h('div', { class: 'tk-col' });
  function showStruct() {
    const o = objects().find((x) => x.name === table);
    if (!o) return setChildren(structPart, notice('This database has no tables yet.', 'info'));
    const more = schema.filter((x) => x.table === table && (x.type === 'index' || x.type === 'trigger'));
    setChildren(
      structPart,
      o.cols.length
        ? h('div', { class: 'sq-t' }, h('table', null, h('thead', null, h('tr', null, ['Column', 'Type', 'Notes', 'Standard value'].map((x) => h('th', null, h('span', { style: 'display:block;padding:10px 12px' }, x))))), h('tbody', null, o.cols.map((c) => h('tr', null, h('td', { 'data-no-translate': '' }, c.name), h('td', { 'data-no-translate': '' }, c.type || '-'), h('td', null, h('span', { style: 'display:inline-flex;gap:6px' }, c.pk ? badge('primary key', 'ok') : null, c.notnull ? badge('not empty') : null, c.made ? badge('computed') : null)), h('td', { 'data-no-translate': '' }, c.dflt ?? ''))))))
        : null,
      o.sql ? panel({ title: 'How it was made (SQL)', actions: [button('Copy', { size: 'sm', icon: 'copy', onClick: async () => {
        await copyText(o.sql);
        toast('Copied to clipboard');
      } })] }, code(o.sql)) : null,
      more.map((x) => panel({ title: x.type === 'index' ? 'Index' : 'Trigger' }, h('div', { 'data-no-translate': '', style: 'margin-bottom:8px;font-weight:600' }, x.name), x.sql ? code(x.sql) : null)),
      more.length ? null : h('div', { class: 'tk-hint' }, 'No index and no trigger of its own.'),
    );
  }
  const code = (s: string) => {
    const pre = codeBlock(s);
    pre.style.whiteSpace = 'pre-wrap';
    return pre;
  };

  // ---- SQL ----
  const sqlBox = textarea({ rows: 6, mono: true, placeholder: 'SELECT * FROM my_table LIMIT 20', attrs: { class: 'tk-textarea sq-sql', 'aria-label': 'SQL', autocapitalize: 'off', autocorrect: 'off' } });
  const sqlOut = h('div', { class: 'tk-col' });
  const runBtn = button('Run', { variant: 'primary', icon: 'play', onClick: () => void runSql() });
  const examples = select([
    { value: '', label: 'Examples' },
    { value: 'all', label: 'Show all rows' },
    { value: 'count', label: 'Count by a column' },
    { value: 'make', label: 'Create a table' },
    { value: 'check', label: 'Check the file for damage' },
    { value: 'small', label: 'Make the file smaller' },
  ], { attrs: { 'aria-label': 'Examples' }, onChange: (v) => {
    const t = `"${(table || 'my_table').replace(/"/g, '""')}"`;
    const c = `"${(cols.find((x) => !x.pk)?.name ?? objects().find((o) => o.name === table)?.cols[0]?.name ?? 'name').replace(/"/g, '""')}"`;
    sqlBox.value = ({ all: `SELECT * FROM ${t} LIMIT 100;`, count: `SELECT ${c}, count(*) AS n FROM ${t} GROUP BY 1 ORDER BY n DESC LIMIT 50;`, make: 'CREATE TABLE customers (\n  id INTEGER PRIMARY KEY,\n  name TEXT NOT NULL,\n  phone TEXT,\n  balance REAL DEFAULT 0\n);\nINSERT INTO customers (name, phone) VALUES (\'Asha\', \'09876543210\'), (\'Ravi\', \'09812345678\');\nSELECT * FROM customers;', check: 'PRAGMA integrity_check;', small: 'VACUUM;' } as Record<string, string>)[v] ?? sqlBox.value;
    examples.value = '';
    sqlBox.focus();
  } });
  sqlBox.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void runSql();
    }
  });
  const sqlPart = h('div', { class: 'tk-col' }, panel(null, sqlBox, h('div', { class: 'sq-bar', style: 'margin-top:10px' }, runBtn, examples, h('span', { class: 'tk-hint' }, 'Ctrl+Enter runs it too.'))), sqlOut);
  async function runSql() {
    const sql = sqlBox.value.trim();
    if (!sql) return sqlBox.focus();
    runBtn.disabled = true;
    setChildren(sqlOut);
    const t = performance.now();
    const msg = { type: 'sql', sql };
    try {
      const r = await long('Running…', call(msg));
      const ms = performance.now() - t;
      // BEGIN changes nothing by itself, but it matters for the next command, so it is kept too.
      if (r.touched || !/^[\s(]*(select|with|explain|values)\b/i.test(sql)) log.push(msg);
      if (r.touched) touch();
      refresh(r.schema);
      if (r.error) return setChildren(sqlOut, sqlError(r.error));
      const time = ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
      setChildren(
        sqlOut,
        r.results.length && !r.touched ? null : notice(r.changed ? `Done in ${time}. Rows changed: ${r.changed}` : `Done in ${time}.`, 'success'),
        r.results.map((x: any) => resultPanel(x, time)),
      );
    } catch (e: any) {
      if (e?.message === 'stopped') return setChildren(sqlOut, notice('Stopped. This command changed nothing.', 'info'));
      setChildren(sqlOut, notice(words(e), 'error'));
    } finally {
      runBtn.disabled = false;
    }
  }
  const sqlError = (text: string) => notice(h('div', null, h('div', null, 'SQLite does not accept this:'), h('div', { 'data-no-translate': '', style: 'font-family:var(--mono);overflow-wrap:anywhere' }, text)), 'error');
  function resultPanel(x: { cols: string[]; rows: Cell[][]; more: boolean; sql: string }, time: string) {
    const urls: string[] = [];
    ctx.signal.addEventListener('abort', () => urls.forEach((u) => URL.revokeObjectURL(u)));
    const cellText = (c: Cell) => (c === null ? '' : typeof c !== 'object' ? String(c) : c.t === 'b' ? `(${formatBytes(c.n)})` : c.v);
    return panel(
      { title: x.more ? 'First 1,000 rows' : x.rows.length === 1 ? '1 row' : `${x.rows.length} rows`, actions: [h('span', { class: 'tk-hint' }, time), x.rows.length ? button('CSV', { size: 'sm', icon: 'download', title: 'Download as CSV', onClick: () => {
        const f = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
        downloadBlob(new Blob([`\ufeff${[x.cols, ...x.rows.map((r) => r.map(cellText))].map((r) => r.map(f).join(',')).join('\r\n')}`], { type: 'text/csv' }), 'result.csv');
      } }) : null] },
      x.more ? h('div', { class: 'tk-hint', style: 'margin-bottom:8px' }, 'There are more rows. To get all of them, make a view of this query and export the view.') : null,
      h('div', { class: 'sq-t go' }, keys(h('table', null, h('thead', null, h('tr', null, x.cols.map((c) => h('th', null, h('span', { style: 'display:block;padding:10px 12px', 'data-no-translate': '' }, c))))), h('tbody', null, x.rows.map((r) => h('tr', null, r.map((c, i) => h('td', { class: isNum(c) ? 'n' : undefined, 'data-no-translate': c === null || (typeof c === 'object' && c.t === 'b') ? undefined : '', onClick: () => void cellDialog(null, { name: x.cols[i], made: true } as Col, c) }, draw(c, urls))))))))),
    );
  }

  // ---- Saving and exporting ----
  const stem = () => baseName(name).replace(/[<>:"/\\|?*]+/g, '_') || 'database';
  async function saveDb() {
    try {
      const b: Blob = await long('Saving…', call({ type: 'save' }));
      downloadBlob(b, edited || !file ? `${stem()}${file ? '-edited' : ''}.db` : name.includes('.') ? name : `${name}.db`);
      edited = 0;
      changed.textContent = 'Saved. Later changes need a new copy.';
    } catch (e) {
      setChildren(status, notice(words(e), 'error'));
    }
  }
  function exportDialog(a: Ask | null) {
    const one = a && { ...a, filters: a.filters.map((f) => ({ ...f })) };
    const kind = segmented([{ value: 'csv', label: 'CSV' }, { value: 'xlsx', label: 'Excel' }, { value: 'json', label: 'JSON' }, { value: 'sql', label: 'SQL' }], { onChange: () => tell() });
    const hint = h('div', { class: 'tk-hint' });
    const err = h('div');
    const tell = () => {
      hint.textContent = ({
        csv: one ? 'One CSV file that Excel opens with Hindi letters in order.' : 'One CSV file for every table, together in a ZIP.',
        xlsx: 'An .xlsx file with one sheet for every table. A sheet holds at most 1,048,576 rows, and whole numbers of more than 15 digits go in as text so that no digit is lost.',
        json: 'Whole numbers above 9,007,199,254,740,991 are written as text, because most programs would round them.',
        sql: one ? 'Commands that build this table again, always with all rows.' : 'Commands that build the whole database again, in SQLite or, with small changes, in another database.',
      } as Record<string, string>)[kind.value];
    };
    tell();
    const filtered = one && (one.search || one.filters.length);
    const dlg = dialog(
      one ? 'Export this table' : 'Export all tables',
      h('div', { class: 'tk-col' }, kind, hint, filtered ? h('div', { class: 'tk-hint' }, 'Search and filter apply: only the rows that fit are exported.') : null, h('div', { class: 'tk-hint' }, 'Binary data is written as hexadecimal digits.'), err),
      (d) => [button('Export', { variant: 'primary', icon: 'download', onClick: () => void go() }), button('Close', { variant: 'ghost', onClick: () => d.close() })],
      () => void go(),
    );
    async function go() {
      const format = kind.value;
      dlg.close();
      try {
        const r: any[] = await long('Exporting…', call({ type: 'export', format, ask: one }, (n) => (barText.textContent = `Exporting… ${n.toLocaleString('en-IN')} rows`)));
        const base = one ? `${stem()}-${one.name.replace(/[<>:"/\\|?*]+/g, '_')}` : stem();
        if (!r.length) return toast('There is no table to export', 'error');
        if (format === 'xlsx') {
          downloadBlob(r[0].blob, `${base}.xlsx`);
          if (r[0].cut.length) setChildren(status, notice(['These tables have more rows than an Excel sheet can hold, so their end is missing: ', h('span', { 'data-no-translate': '' }, r[0].cut.join(', '))], 'warn'));
        } else if (format === 'csv' && r.length > 1) await downloadZip(r.map((t) => ({ name: `${t.name.replace(/[<>:"/\\|?*]+/g, '_')}.csv`, data: t.blob })), `${base}-csv.zip`);
        else downloadBlob(r[0].blob, `${format === 'csv' && !one ? `${base}-${r[0].name.replace(/[<>:"/\\|?*]+/g, '_')}` : base}.${format}`);
      } catch (e) {
        setChildren(status, notice(words(e), 'error'));
      }
    }
  }

  async function bringCsv() {
    const [f] = await pickFiles('.csv,.tsv,.txt,text/csv,text/plain');
    if (!f) return;
    if (f.size > 200e6) return toast('This CSV is too large. The limit is 200 MB.', 'error', 4000);
    const { default: Papa } = await import('papaparse');
    const bytes = await f.arrayBuffer();
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      text = new TextDecoder(new Uint8Array(bytes)[0] === 0xff ? 'utf-16le' : 'windows-1252').decode(bytes);
    }
    const data = (Papa.parse(text.replace(/^\ufeff/, ''), { skipEmptyLines: 'greedy' }).data as string[][]).filter((r) => r.length);
    if (!data.length) return toast('This CSV has no rows.', 'error', 4000);
    const width = Math.min(1990, Math.max(...data.slice(0, 1000).map((r) => r.length)));
    const nameBox = input({ value: baseName(f.name).replace(/[^\p{L}\p{M}\p{N}_]+/gu, '_').replace(/^_+|_+$/g, '') || 'import' });
    const first = checkbox('The first line has the column names', { checked: true });
    const err = h('div');
    const submit = async () => {
      const t = nameBox.value.trim();
      if (!t || /^sqlite_/i.test(t)) return setChildren(err, notice('Choose another name for the table.', 'error'));
      if (schema.some((o) => o.name.toLowerCase() === t.toLowerCase())) return setChildren(err, notice('There is already a table with this name.', 'error'));
      const used = new Set<string>();
      const heads = Array.from({ length: width }, (_, i) => {
        const base = (first.input.checked ? data[0][i] ?? '' : '').trim() || `column${i + 1}`;
        let n = base;
        for (let k = 2; used.has(n.toLowerCase()); k++) n = `${base}_${k}`;
        used.add(n.toLowerCase());
        return n;
      });
      const msg = { type: 'bring', name: t, heads, data: first.input.checked ? data.slice(1) : data };
      dlg.close();
      try {
        const r = await long('Bringing in the rows…', call(msg, (n) => (barText.textContent = `Bringing in the rows… ${n.toLocaleString('en-IN')}`)));
        log.push(msg);
        touch();
        refresh(r.schema);
        openTable(t);
        toast(`${msg.data.length} rows are in the table now`, 'info', 3500);
      } catch (e) {
        setChildren(status, notice(words(e), 'error'));
      }
    };
    const dlg = dialog('Bring in a CSV', h('div', { class: 'tk-col' }, h('div', { class: 'tk-hint' }, `${data.length} lines and ${width} columns found.`), field('Name of the new table', nameBox), first, h('div', { class: 'tk-hint' }, 'Columns with only numbers become numbers. Mobile numbers and PIN codes with a zero in front stay as they are.'), err), (d) => [h('button', { type: 'submit', class: 'tk-btn primary' }, 'Make the table'), button('Close', { variant: 'ghost', onClick: () => d.close() })], () => void submit());
  }

  // ---- Put together ----
  const parts: Record<string, HTMLElement> = { rows: rowsPart, structure: structPart, sql: sqlPart };
  const tab = tabs([{ id: 'rows', label: 'Rows' }, { id: 'structure', label: 'Structure' }, { id: 'sql', label: 'SQL' }], { onChange: turn });
  function turn(id: string) {
    for (const [k, el] of Object.entries(parts)) el.hidden = k !== id;
    if (id === 'rows') {
      if (ask.name !== table) ask = { name: table, sort: null, filters: [], search: '' };
      if (table) void load();
      else setChildren(grid, h('div', { class: 'tk-hint', style: 'padding:14px' }, 'This database has no tables yet.'));
    }
    if (id === 'structure') showStruct();
  }
  const side = panel('Tables', listEl, h('div', { class: 'sq-pick' }, pickEl));
  work.append(sideLayout(side, h('div', { class: 'tk-col', style: 'min-width:0' }, tab, rowsPart, structPart, sqlPart)));
  const drop = dropzone({
    ctx,
    multiple: true,
    label: 'Choose an SQLite database',
    hint: 'Files such as .db, .sqlite or .sqlite3. They stay on your device.',
    onFiles: (f) => {
      if (edited && !confirm('Your changes are not saved yet. Go on without them?')) return;
      edited = 0;
      drop.classList.add('compact');
      void choose(f);
    },
  });
  const begin = h('div', { class: 'tk-row' }, button('Start with an empty database', { variant: 'ghost', icon: 'plus', onClick: () => void fresh() }));
  new MutationObserver(() => (begin.hidden = !work.hidden)).observe(work, { attributes: true, attributeFilter: ['hidden'] });
  root.append(stack(drop, begin, progress, status, head, work));
  return () => {
    removeEventListener('beforeunload', warnLeave);
    kill('stopped');
  };
};
export default mount;
