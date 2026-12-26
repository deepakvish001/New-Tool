/** RAR extractor: opens RAR, 7Z, ZIP, TAR, ISO and others in a worker, shows what is inside and saves what is wanted. */
import type { ToolMount } from '../types';
import {
  h, stack, panel, button, dropzone, setChildren, notice, select, input, progressBar, statGrid, badge, icon, toast, checkbox,
  formatBytes, downloadBlob, pickFiles, extName, previewBox, codeBlock,
} from '../../lib/ui';
import type { Item, Listing } from './_rar-worker';
import { createZip } from './_zip';
import { virtualList } from './_vlist';
import { detectBytes } from './_magic';

const CSS = `
.rx-row{display:grid;grid-template-columns:44px minmax(0,1fr) 96px 116px 48px;align-items:center;border-bottom:1px solid var(--border)}
.rx-row:hover{background:var(--surface-2)}
.rx-row>label{display:grid;place-items:center;height:100%;cursor:pointer}
.rx-name{display:flex;align-items:center;gap:8px;min-width:0;height:100%;padding:0;border:0;background:none;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.rx-name>.icon{flex:none;width:18px;height:18px;color:var(--text-3)}
.rx-name>.icon.go{width:16px;height:16px}
.rx-t{min-width:0}
.rx-t b{display:block;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rx-t small{display:none;color:var(--text-2);font-size:.82rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rx-num{padding-right:10px;color:var(--text-2);font-size:.9rem;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.rx-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
.rx-bar .tk-input{flex:1 1 180px;min-width:0;max-width:320px}
.rx-bar .tk-select{width:auto}
.rx-go{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.rx-sizer .tk-badge{flex:none}
.rx-dlg{width:min(900px,calc(100vw - 20px));max-height:calc(100dvh - 20px);padding:0;border:0;border-radius:var(--radius-lg);background:var(--surface);color:var(--text);box-shadow:var(--shadow-lg)}
.rx-dlg::backdrop{background:rgba(10,10,20,.5)}
.rx-dlg>div{display:flex;flex-direction:column;gap:12px;max-height:calc(100dvh - 20px);padding:16px}
.rx-dlg header{display:flex;gap:10px;align-items:center}
.rx-dlg header b{flex:1;min-width:0;overflow-wrap:anywhere}
.rx-body{min-height:80px;overflow:auto;display:flex;flex-direction:column;gap:10px}
.rx-body canvas,.rx-body img,.rx-body video{max-width:100%;height:auto}
.rx-body pre{margin:0;max-height:none}
.rx-pw{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.rx-pw .tk-input{flex:1 1 200px;max-width:340px}
@media (max-width:700px){.rx-row{grid-template-columns:44px minmax(0,1fr) 48px}.rx-row>.rx-num{display:none}.rx-t small{display:block}.rx-go .tk-btn{flex:1 1 auto}}
`;

const PROGRAM = /\.(exe|msi|msix|appx|scr|com|pif|bat|cmd|vbs|vbe|js|jse|wsf|wsh|hta|ps1|psm1|jar|apk|xapk|apkm|apks|aab|lnk|reg|cpl|dll|sys|inf|gadget|application|dmg|pkg|deb|rpm|run|sh|command|appimage|docm|xlsm|pptm|xlam)$/i;
const ARCHIVE = /\.(rar|7z|zip|tar|tgz|tbz2?|txz|gz|bz2|xz|iso|cab|cpio|lzh|lha|cbr|cbz|cb7)$/i;
const DISGUISED = /\.(jpe?g|png|gif|pdf|docx?|xlsx?|mp[34]|txt)\s*\.(exe|scr|com|pif|bat|cmd|js|vbs|apk|lnk)$/i;
const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i;

/** A name that stays inside the folder where it is unpacked. */
function harmless(path: string): string {
  return path
    .split(/[\\/]+/)
    .filter((p) => p && p !== '.' && p !== '..' && !/^[a-z]:$/i.test(p))
    // Signs that turn the reading direction can make "gpj.exe" look like "exe.jpg".
    .map((p) => p.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[<>:"|?*\x00-\x1f\x7f]/g, '_').replace(/[. ]+$/, ''))
    .map((p) => (RESERVED.test(p) ? `_${p}` : p || '_'))
    .join('/');
}

/** Place of a file in a set of parts, and the name that all parts share. */
function partOf(name: string): { stem: string; n: number } {
  const tries: [RegExp, (m: RegExpExecArray) => number][] = [
    [/^(.*)\.part(\d+)\.(?:rar|exe)$/i, (m) => +m[2]],
    [/^(.*)\.([rs])(\d\d)$/i, (m) => +m[3] + (m[2].toLowerCase() === 's' ? 101 : 1)],
    [/^(.*)\.z(\d\d)$/i, (m) => +m[2]],
    [/^(.*?)(?:\.(?:7z|zip|rar|tar))?\.(\d{3})$/i, (m) => +m[2]],
    [/^(.*)\.rar$/i, () => 0],
    [/^(.*)\.zip$/i, () => 9999],
  ];
  for (const [re, n] of tries) {
    const m = re.exec(name);
    if (m) return { stem: m[1].toLowerCase(), n: n(m) };
  }
  return { stem: name.toLowerCase(), n: 0 };
}

/** "1 file", "2 files" */
const many = (n: number, one: string, more: string) => (n === 1 ? one : more.replace('#', n.toLocaleString('en-IN')));

const SAY: Record<string, string> = {
  unknown: 'This file is not an archive that this tool can open. It opens RAR, 7Z, ZIP, TAR, GZ, BZ2, XZ, ISO, CAB and a few more.',
  empty: 'This file is empty (0 bytes). The download or the copy never took place. Load it again.',
  damaged: 'This archive is damaged or not complete. Often the download stopped too early: download it again and compare the size.',
  zst: 'This archive is packed with Zstandard (.zst), which this tool can not unpack. On a computer, 7-Zip or PeaZip opens it.',
  locked7z: 'This 7Z archive has a password, and even the names are hidden. This tool can not unlock 7Z files. On a computer 7-Zip opens it, on a phone ZArchiver.',
  locked: 'This archive has a kind of protection that this tool can not open.',
  lockedparts: 'An archive with both a password and several parts can not be opened here. Use WinRAR or 7-Zip on a computer, or the RAR app on a phone.',
  parts: 'These files do not belong to one set of parts. Choose all parts of one archive together.',
  memory: 'The archive needs more memory than this browser gives. Close other tabs, or try it on a computer.',
  engine: 'A part of this tool could not be loaded. Check your internet connection and reload the page.',
  bomb: 'Stopped: a very small file grows to a gigantic one here. This is called a zip bomb and is made to crash devices. Do not unpack it.',
  oldbrowser: 'This browser is too old for GZ files. Update it and try again.',
};

const mount: ToolMount = (root, ctx) => {
  if (!document.getElementById('rx-css')) document.head.append(h('style', { id: 'rx-css' }, CSS));
  const lang = document.documentElement.lang.startsWith('hi') ? 'hi-IN' : 'en-GB';
  const day = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' });
  const when = (s: number | null) => (s ? day.format(s * 1000) : '');
  const memory = (navigator as any).deviceMemory ?? 4;
  /** What is unpacked at one time has to fit into the device. */
  const LIMIT = memory <= 4 ? 1e9 : 2e9;

  let worker: Worker | null = null;
  let seq = 0;
  let waiting: { id: number; res: (v: any) => void; rej: (e: Error) => void; on: (m: any) => void } | null = null;
  let files: File[] = [];
  let password = '';
  let list: Listing | null = null;
  let bomb = false;
  let job: AbortController | null = null;
  /** The archives around this one, when an archive inside an archive was opened. */
  let outer: { files: File[]; password: string }[] = [];
  let run = 0;

  // ---- Worker ----
  let alive = false;
  function boot() {
    worker = new Worker(new URL('./_rar-worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      alive = true;
      const m = e.data;
      if (!waiting || m.id !== waiting.id) return;
      if ('ok' in m) {
        const w = waiting;
        waiting = null;
        w.res(m.ok);
      } else if ('fail' in m) {
        const w = waiting;
        waiting = null;
        w.rej(new Error(m.fail));
      } else waiting.on(m);
    };
    worker.onerror = (e) => {
      e.preventDefault();
      kill(new Error(alive ? 'memory' : 'engine'));
    };
  }
  function kill(why: Error) {
    worker?.terminate();
    worker = null;
    const w = waiting;
    waiting = null;
    w?.rej(why);
  }
  const ask = (msg: any, on: (m: any) => void = () => {}): Promise<any> =>
    new Promise((res, rej) => {
      if (!worker) boot();
      waiting = { id: ++seq, res, rej, on };
      worker!.postMessage({ ...msg, id: seq });
    });
  /** After a stop the worker is gone: a new one opens the same archive again. */
  async function ready(on: (m: any) => void) {
    if (!worker) await ask({ type: 'open', files, password, name: files[0].name }, on);
  }
  ctx.signal.addEventListener('abort', () => kill(new Error('stopped')));

  // ---- Progress ----
  const bar = progressBar();
  const barText = h('div', { class: 'tk-hint' });
  const progress = panel(null, barText, bar, h('div', { style: 'margin-top:10px' }, button('Stop', { icon: 'x', size: 'sm', onClick: () => {
    job?.abort();
    kill(new Error('stopped'));
  } })));
  progress.hidden = true;
  const say = (text: string, part: number | null) => {
    progress.hidden = false;
    barText.textContent = text;
    bar.set(part);
  };

  const status = h('div', { class: 'tk-col' });
  const head = h('div', { class: 'tk-col' });
  const work = h('div', { class: 'tk-col' });
  work.hidden = true;

  function failed(e: any) {
    const code = String(e?.message ?? e);
    if (code === 'stopped' || job?.signal.aborted) return setChildren(status, notice('Stopped. Nothing was saved.', 'info'));
    setChildren(status, notice(SAY[code] ?? (/passphrase/i.test(code) ? 'This file has a password. Type it above.' : SAY.damaged), 'error'));
  }

  // ---- Opening ----
  async function choose(picked: File[]) {
    const stem = partOf(picked[0].name).stem;
    const same = picked.filter((f) => partOf(f.name).stem === stem);
    if (same.length < picked.length) toast('One archive at a time. The first one was opened.', 'info', 4000);
    const set = new Map(same.map((f) => [f.name, f]));
    files = [...set.values()].sort((a, b) => partOf(a.name).n - partOf(b.name).n);
    password = '';
    await open();
  }
  /** An archive inside the archive. The one around it stays at hand. */
  async function goIn(f: File) {
    outer.push({ files, password });
    await choose([f]);
  }
  const backBar = h('div');
  function showBack() {
    const up = outer[outer.length - 1];
    setChildren(backBar, up ? h('div', { class: 'tk-row' }, button('Back to the archive around it', { size: 'sm', icon: 'arrow-left', onClick: () => {
      outer.pop();
      ({ files, password } = up);
      void open();
    } }), h('span', { class: 'tk-hint', 'data-no-translate': '', style: 'overflow-wrap:anywhere' }, up.files[0].name)) : null);
  }

  async function open() {
    const mine = ++run;
    job?.abort();
    kill(new Error('stopped'));
    showBack();
    work.hidden = true;
    list = null;
    setChildren(status);
    setChildren(head);
    say('Reading the archive…', null);
    try {
      list = await ask({ type: 'open', files, password, name: files[0].name }, (m) => {
        if (m.tick?.found) barText.textContent = `Reading the archive… ${m.tick.found} files found`;
        else if (m.tick?.read) barText.textContent = `Unpacking… ${formatBytes(m.tick.read)}`;
      });
    } catch (e: any) {
      // Another archive was chosen in the meantime.
      if (mine !== run) return;
      progress.hidden = true;
      const code = String(e?.message);
      if (code === 'password' || code === 'wrong') return askPassword(code === 'wrong', true);
      if (await lonelyPart(code)) return askParts('');
      return failed(e);
    }
    progress.hidden = true;
    show();
  }

  /** Did this fail because it is only one of several parts? */
  async function lonelyPart(code: string): Promise<boolean> {
    if (code !== 'damaged' && code !== 'unknown') return false;
    const f = files[files.length - 1];
    if (/\.(\d{3}|z\d\d|[rs]\d\d|part\d+\.rar)$/i.test(f.name)) return true;
    if (!/\.zip$/i.test(f.name) || f.size < 22) return false;
    const end = new DataView(await f.slice(-22).arrayBuffer());
    return end.getUint32(0, true) === 0x06054b50 && end.getUint16(4, true) > 0;
  }

  /** The number of a part that is missing between two others. */
  function gap(): number {
    const n = files.map((f) => partOf(f.name).n);
    const at = n.findIndex((x, i) => i > 0 && x < 9000 && x - n[i - 1] > 1);
    return at < 0 ? 0 : n[at] - 1;
  }

  function askParts(more: string) {
    const names = h('div', { class: 'tk-files' }, files.map((f) => h('div', { class: 'tk-file' }, icon('file-archive'), h('span', { class: 'tk-file-name', 'data-no-translate': '' }, f.name), h('span', { class: 'tk-file-size' }, formatBytes(f.size)))));
    setChildren(
      status,
      panel(
        'Parts are missing',
        h('p', { style: 'margin:0 0 10px' }, 'This archive is split into several files, such as part1, part2 or .r00, .r01, .001, .002. All parts are needed, because one file can run over from one part into the next.'),
        more ? h('p', { style: 'margin:0 0 10px' }, more) : null,
        names,
        h('div', { class: 'rx-go' }, button('Add the other parts', { variant: 'primary', icon: 'plus', onClick: async () => {
          const extra = await pickFiles(undefined, true);
          if (extra.length) await choose([...files, ...extra]);
        } })),
      ),
    );
  }

  function askPassword(wrong: boolean, needed: boolean) {
    const pw = input({ type: 'password', placeholder: 'Password', attrs: { autocomplete: 'off', 'aria-label': 'Password' } });
    const eye = checkbox('Show password', { onChange: (on) => (pw.type = on ? 'text' : 'password') });
    const form = h('form', { class: 'rx-pw', onSubmit: (e: Event) => {
      e.preventDefault();
      if (!pw.value) return pw.focus();
      password = pw.value;
      void open();
    } }, pw, h('button', { type: 'submit', class: 'tk-btn primary' }, icon('lock-open'), h('span', null, 'Unlock')), eye);
    setChildren(
      status,
      panel(
        'This archive has a password',
        wrong ? h('div', { style: 'margin-bottom:10px' }, notice('That password is not correct. Capital letters and spaces count.', 'error')) : null,
        h('p', { style: 'margin:0 0 10px' }, needed ? 'Even the list of files is hidden. Type the password to see it.' : 'You can see the names, but not open the files yet. Type the password.'),
        form,
        h('p', { class: 'tk-hint', style: 'margin:10px 0 0' }, 'The password stays on this device. A forgotten password can not be found out here.'),
      ),
    );
    pw.focus({ preventScroll: true });
  }

  // ---- Tree ----
  interface Node {
    name: string;
    path: string;
    dir: boolean;
    depth: number;
    kids: Node[];
    item?: Item;
    size: number;
    files: number;
    mtime: number | null;
  }
  let tree: Node;
  let leaves: Node[] = [];
  const openDirs = new Set<string>();
  const chosen = new Set<number>();
  let filter = '';
  let sortBy = 'name';
  const canSave = (n: Node) => !!n.item && !n.item.cannot && !n.item.link && !(n.item.locked && !password);

  function build(items: Item[]) {
    tree = { name: '', path: '', dir: true, depth: -1, kids: [], size: 0, files: 0, mtime: null };
    leaves = [];
    const dirs = new Map<string, Node>([['', tree]]);
    const folder = (path: string): Node => {
      const old = dirs.get(path);
      if (old) return old;
      const at = path.lastIndexOf('/');
      const up = folder(at < 0 ? '' : path.slice(0, at));
      const n: Node = { name: path.slice(at + 1), path, dir: true, depth: up.depth + 1, kids: [], size: 0, files: 0, mtime: null };
      up.kids.push(n);
      dirs.set(path, n);
      return n;
    };
    for (const it of items) {
      const path = harmless(it.path);
      if (!path) continue;
      if (it.dir) {
        folder(path).mtime = it.mtime;
        continue;
      }
      const at = path.lastIndexOf('/');
      const up = folder(at < 0 ? '' : path.slice(0, at));
      const n: Node = { name: path.slice(at + 1), path, dir: false, depth: up.depth + 1, kids: [], item: it, size: it.size, files: 1, mtime: it.mtime };
      up.kids.push(n);
      leaves.push(n);
    }
    const sum = (n: Node) => {
      for (const k of n.kids) {
        if (k.dir) sum(k);
        n.size += k.size;
        n.files += k.files;
      }
    };
    sum(tree);
  }
  const order: Record<string, (a: Node, b: Node) => number> = {
    name: (a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name, undefined, { numeric: true }),
    size: (a, b) => b.size - a.size,
    date: (a, b) => (b.mtime ?? 0) - (a.mtime ?? 0),
  };
  const inside = (n: Node): Node[] => (n.dir ? n.kids.flatMap(inside) : [n]);

  const listEl = virtualList<Node>({
    rowHeight: 50,
    fit: 550,
    signal: ctx.signal,
    empty: 'No file has this name.',
    render: (n) => {
      const all = (n.dir ? inside(n) : [n]).filter(canSave);
      const on = all.filter((x) => chosen.has(x.item!.i)).length;
      const tick = h('input', { type: 'checkbox', 'aria-label': n.name, disabled: !all.length });
      tick.checked = !!all.length && on === all.length;
      tick.indeterminate = on > 0 && on < all.length;
      tick.addEventListener('change', () => {
        for (const x of all) tick.checked ? chosen.add(x.item!.i) : chosen.delete(x.item!.i);
        listEl.refresh();
        count();
      });
      const isOpen = openDirs.has(n.path);
      const it = n.item;
      const mark = it?.cannot ? badge('can not open', 'bad') : it?.link ? badge('link') : it?.locked && !password ? badge('locked', 'warn') : it && PROGRAM.test(n.name) ? badge('program', 'warn') : null;
      const size = n.dir ? many(n.files, '1 file', '# files') : formatBytes(n.size);
      const name = h(
        'button',
        { type: 'button', class: 'rx-name', title: n.path, style: `padding-left:${filter ? 0 : Math.min(n.depth, 6) * 16}px`, onClick: () => {
          if (!n.dir) return void look(n);
          if (isOpen) openDirs.delete(n.path);
          else openDirs.add(n.path);
          fill();
        } },
        n.dir ? h('span', { class: 'icon go' }, icon(isOpen ? 'chevron-down' : 'chevron-right')) : null,
        icon(n.dir ? (isOpen ? 'folder-open' : 'folder') : PROGRAM.test(n.name) ? 'triangle-exclamation-point' : /\.(jpe?g|png|gif|webp|bmp|avif|svg|heic)$/i.test(n.name) ? 'file-image' : 'file'),
        h('span', { class: 'rx-t' }, h('b', { 'data-no-translate': '' }, filter ? n.path : n.name), h('small', null, n.dir ? size : [size, when(n.mtime)].filter(Boolean).join(', '))),
      );
      return h(
        'div',
        { class: 'rx-row' },
        h('label', null, tick),
        h('div', { class: 'rx-sizer', style: 'display:flex;align-items:center;gap:8px;min-width:0;height:100%' }, name, mark),
        h('span', { class: 'rx-num' }, size),
        h('span', { class: 'rx-num', 'data-no-translate': '' }, when(n.mtime)),
        n.dir || !canSave(n) ? h('span') : button('', { variant: 'ghost', icon: 'download', title: 'Download', onClick: () => void save([n]) }),
      );
    },
  });

  function fill() {
    const rows: Node[] = [];
    if (filter) {
      const q = filter.toLowerCase();
      rows.push(...leaves.filter((n) => n.path.toLowerCase().includes(q)).sort(order[sortBy]));
    } else {
      const walk = (n: Node) => {
        for (const k of [...n.kids].sort(order[sortBy])) {
          rows.push(k);
          if (k.dir && openDirs.has(k.path)) walk(k);
        }
      };
      walk(tree);
    }
    listEl.setItems(rows);
  }

  const search = input({ placeholder: 'Search a file', attrs: { type: 'search', 'aria-label': 'Search a file' }, onInput: (v) => {
    filter = v.trim();
    fill();
  } });
  const sorter = select([{ value: 'name', label: 'By name' }, { value: 'size', label: 'By size' }, { value: 'date', label: 'By date' }], { value: 'name', attrs: { 'aria-label': 'Order' }, onChange: (v) => {
    sortBy = v;
    fill();
  } });
  const pickAll = button('Choose all', { size: 'sm', variant: 'ghost', onClick: () => {
    const all = leaves.filter(canSave);
    const none = all.every((n) => chosen.has(n.item!.i));
    chosen.clear();
    if (!none) all.forEach((n) => chosen.add(n.item!.i));
    listEl.refresh();
    count();
  } });
  const saveSome = button('Download chosen files', { icon: 'download', onClick: () => void save(leaves.filter((n) => chosen.has(n.item!.i))) });
  const saveAll = button('Download all as ZIP', { variant: 'primary', icon: 'file-archive', onClick: () => void save(leaves.filter(canSave), leaves.length > 1) });
  const chosenText = h('span', { class: 'tk-hint' });
  function count() {
    const some = leaves.filter((n) => chosen.has(n.item!.i));
    saveSome.disabled = !some.length;
    chosenText.textContent = some.length ? `${some.length} chosen, ${formatBytes(some.reduce((a, n) => a + n.size, 0))}` : 'Tick files to download only those.';
  }
  work.append(panel('What is inside', h('div', { class: 'rx-bar' }, search, sorter, pickAll), listEl.el, h('div', { class: 'rx-go' }, saveAll, saveSome), h('div', { style: 'margin-top:8px' }, chosenText)));

  function show() {
    const L = list!;
    chosen.clear();
    openDirs.clear();
    filter = search.value = '';
    build(L.items);
    if (tree.kids.length === 1 && tree.kids[0].dir) openDirs.add(tree.kids[0].path);
    const packed = files.reduce((a, f) => a + f.size, 0);
    bomb = tree.size > 3e8 && tree.size / packed > 300;
    const warn: HTMLElement[] = [];
    const add = (text: string, kind: 'warn' | 'error' | 'info' = 'warn') => warn.push(notice(text, kind));
    if (bomb) add('This looks like a zip bomb: a very small archive that grows to a gigantic size to crash devices. Unpacking everything is switched off.', 'error');
    const missing = L.rar && (L.rar.startMissing || L.rar.endMissing);
    if (L.format === '7Z' && L.locked) add('This 7Z archive has a password. This tool can show the names, but it can not unlock 7Z files. On a computer 7-Zip opens it, on a phone ZArchiver.', 'error');
    const both = L.locked && !password && !!L.rar?.volume;
    if (both) add(SAY.lockedparts, 'error');
    const evil = L.items.filter((x) => /(^|[\\/])\.\.([\\/]|$)|^[\\/]|^[a-z]:/i.test(x.path) || /[\u202a-\u202e\u2066-\u2069]/.test(x.path)).length;
    if (evil) add(many(evil, '1 file has a name made to land outside the folder or to look like something else. The name is made harmless here.', '# files have names made to land outside the folder or to look like something else. The names are made harmless here.'));
    if (leaves.some((n) => DISGUISED.test(n.name))) add('A program in here is dressed up as a picture or a document, for example "photo.jpg.exe". That is a usual trick to spread viruses. Do not open it.', 'error');
    const programs = leaves.filter((n) => PROGRAM.test(n.name)).length;
    if (programs) add(many(programs, '1 file is a program or can hold one (such as .exe, .apk, .scr or .bat). Run it only if you trust the sender. This tool does not scan for viruses.', '# files are programs or can hold them (such as .exe, .apk, .scr or .bat). Run them only if you trust the sender. This tool does not scan for viruses.'));
    const old = L.items.filter((x) => x.cannot === 'old').length;
    if (old) add(many(old, '1 file was packed by a very old RAR version (before 2.9) and can not be opened here.', '# files were packed by a very old RAR version (before 2.9) and can not be opened here.'));
    const solid = L.items.filter((x) => x.cannot === 'solid').length;
    if (solid) add(many(solid, '1 file can not be opened here: this is a "solid" archive in the older RAR 4 format. WinRAR, 7-Zip or the RAR app on a phone opens it.', '# files can not be opened here: this is a "solid" archive in the older RAR 4 format. WinRAR, 7-Zip or the RAR app on a phone opens it.'));
    if (!leaves.length && !L.broken) add('There are no files in this archive.', 'info');
    if (L.broken) add('The archive is damaged or cut off. The list may be incomplete and some files may not open.');

    setChildren(
      head,
      statGrid([
        { label: 'Files', value: leaves.length.toLocaleString('en-IN') },
        { label: 'Unpacked size', value: formatBytes(tree.size) },
        { label: 'Archive size', value: formatBytes(packed) },
        { label: 'Kind', value: L.format || 'Archive', hint: files.length > 1 ? `${files.length} parts` : undefined },
      ]),
      warn,
    );
    setChildren(status);
    if (missing) {
      askParts(L.rar!.startMissing ? 'The first part is not here yet.' : 'The last file runs on into a part that is not here yet.');
      if (L.rar!.startMissing) return;
    } else if (gap()) askParts(`Part ${gap()} is not here yet.`);
    else if (L.broken && files.length === 1 && /\.\d{3}$/.test(files[0].name)) askParts('');
    else if (L.locked && !password && L.format !== '7Z' && !both) askPassword(false, false);
    work.hidden = !leaves.length && !tree.kids.length;
    saveAll.lastElementChild!.textContent = leaves.length > 1 ? 'Download all as ZIP' : 'Download the file';
    saveSome.hidden = chosenText.hidden = leaves.length < 2;
    saveAll.disabled = bomb || !leaves.some(canSave);
    search.closest('div')!.hidden = leaves.length < 2;
    count();
    fill();
    // The first look at the archive: bring the list into view on a phone.
    if (!missing && !L.locked) head.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  // ---- Unpacking ----
  async function unpack(nodes: Node[], share: number): Promise<{ got: Map<Node, Blob>; bad: Node[]; why: string }> {
    const byPath = new Map(list!.items.map((x) => [x.path, x]));
    const sourceOf = (it: Item): Item => (it.from !== undefined ? list!.items[it.from] : it.copyOf ? byPath.get(it.copyOf) : null) ?? it;
    const want = new Map<number, Node[]>();
    let total = 0;
    for (const n of nodes) {
      const s = sourceOf(n.item!);
      if (!want.has(s.i)) total += s.size;
      want.set(s.i, [...(want.get(s.i) ?? []), n]);
    }
    if (total > LIMIT) throw new Error('toomuch');
    const got = new Map<Node, Blob>();
    const bad: Node[] = [];
    let why = '';
    let blobs = 0;
    const on = (m: any) => {
      if (m.tick) return;
      if (m.done) {
        say(`Unpacking… ${formatBytes(m.done)} of ${formatBytes(total)}`, (m.done / Math.max(1, total)) * share);
        return;
      }
      blobs++;
      if (m.error) why ||= String(m.error);
      if (want.size > 1 && blobs % 20 === 0) say(`Unpacking file ${blobs} of ${want.size}…`, share * (blobs / want.size));
      for (const n of want.get(m.file) ?? []) m.blob ? got.set(n, m.blob) : bad.push(n);
    };
    say('Unpacking…', null);
    await ready(on);
    const ids = [...want.keys()].sort((a, b) => a - b);
    const sizes = new Map(list!.items.map((x) => [x.i, x.size]));
    await ask({ type: 'extract', want: ids, sizes: ids.map((i) => sizes.get(i)), limit: LIMIT + 1e6 }, on);
    return { got, bad, why: reason(why) };
  }

  /** What a file that did not come out has suffered from, as far as the library knows. */
  function reason(why: string): string {
    if (/dictionary/i.test(why)) return 'This RAR needs a dictionary of more than 64 MB, which this tool can not use. WinRAR or 7-Zip on a computer opens it.';
    if (/unsupported|codec|not supported|method/i.test(why)) return 'It is packed in a way that this tool does not know, for example Zstandard. On a computer, 7-Zip or PeaZip opens it.';
    if (list?.format === 'RAR 4') return 'The checksum does not fit. The archive is damaged there, or it is one of the few RAR 4 files that this tool can not unpack properly. Try it with WinRAR, 7-Zip or the RAR app before you give it up.';
    return 'The archive is damaged there.';
  }

  async function save(nodes: Node[], zip = false) {
    if (!nodes.length || waiting || job) return;
    const mine = run;
    zip ||= nodes.length > 1;
    setChildren(status);
    job = new AbortController();
    try {
      const { got, bad, why } = await unpack(nodes, zip ? 0.6 : 1);
      if (got.size && zip) {
        const inputs = nodes.filter((n) => got.has(n)).map((n) => ({ name: n.path, data: got.get(n)!, modified: n.mtime ? new Date(n.mtime * 1000) : undefined }));
        say('Making the ZIP file…', 0.6);
        const out = await createZip(inputs, { signal: job.signal, onProgress: (d, t) => bar.set(0.6 + 0.4 * (d / Math.max(1, t))) });
        downloadBlob(out, `${files[0].name.replace(/(\.(part\d+|rar|exe|7z|zip|tar|tgz|tbz2?|txz|gz|bz2|xz|lzma|iso|cab|cbr|cbz|\d{3}|[rsz]\d\d))+$/i, '') || 'archive'}.zip`);
        setChildren(status, notice(many(got.size, `1 file saved in a ZIP file, ${formatBytes(out.size)}.`, `# files saved in one ZIP file, ${formatBytes(out.size)}.`), 'success'));
      } else if (got.size) {
        const [n, b] = [...got][0];
        downloadBlob(b, n.name);
      }
      if (bad.length) status.append(notice([h('div', null, h('strong', null, many(bad.length, '1 file could not be unpacked.', '# files could not be unpacked.'))), h('div', null, why), h('div', { 'data-no-translate': '', style: 'overflow-wrap:anywhere' }, bad.slice(0, 8).map((n) => n.path).join(', '))], 'error'));
    } catch (e: any) {
      if (mine !== run) return;
      if (e?.message === 'toomuch') setChildren(status, notice(`That is too much at one time for this device. Choose files of up to ${formatBytes(LIMIT, 0)} together.`, 'error'));
      else failed(e);
    } finally {
      job = null;
      if (mine === run) progress.hidden = true;
      if (mine === run && status.childElementCount) status.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  // ---- Preview ----
  async function look(n: Node) {
    if (waiting || job) return toast('Wait until the other file is done');
    const body = h('div', { class: 'rx-body' }, h('div', { class: 'tk-hint' }, 'Unpacking…'));
    const foot = h('div', { class: 'tk-row' });
    const dlg = h('dialog', { class: 'rx-dlg', 'aria-label': n.name }, h('div', null, h('header', null, h('b', { 'data-no-translate': '' }, n.name), button('', { icon: 'x', title: 'Close', variant: 'ghost', onClick: () => dlg.close() })), body, foot)) as HTMLDialogElement;
    const urls: string[] = [];
    let busyHere = true;
    dlg.addEventListener('close', () => {
      if (busyHere && waiting) kill(new Error('stopped'));
      urls.forEach((u) => URL.revokeObjectURL(u));
      dlg.remove();
    });
    dlg.addEventListener('click', (e) => e.target === dlg && dlg.close());
    document.body.append(dlg);
    dlg.showModal();
    const it = n.item!;
    try {
      if (it.link) return setChildren(body, notice('This is only a pointer to another file. It has no content of its own.', 'info'));
      if (it.cannot) return setChildren(body, notice(it.cannot === 'old' ? 'This file was packed by a very old RAR version and can not be opened here.' : 'This file belongs to a "solid" RAR 4 archive and can not be opened here.', 'error'));
      if (it.locked && !password) return setChildren(body, notice(list!.format === '7Z' ? 'This tool can not unlock 7Z files with a password.' : 'This file has a password. Close this window and type it above.', 'warn'));
      const { got, why } = await unpack([n], 1);
      progress.hidden = true;
      busyHere = false;
      const blob = got.get(n);
      if (!blob) return setChildren(body, notice([h('div', null, 'This file could not be unpacked.'), h('div', null, why)], 'error'));
      const bytes = new Uint8Array(await blob.slice(0, 256 * 1024).arrayBuffer());
      const d = detectBytes(bytes);
      const parts: (HTMLElement | null)[] = [h('div', { class: 'tk-hint', 'data-no-translate': '' }, [formatBytes(it.size), when(it.mtime)].filter(Boolean).join(', '))];
      if (PROGRAM.test(n.name)) parts.push(notice('This is a program, or a file that can hold one. Run it only if you trust the sender. This tool does not scan for viruses.', 'warn'));
      const url = (type: string) => {
        urls.push(URL.createObjectURL(new Blob([blob], { type })));
        return urls[urls.length - 1];
      };
      if (!blob.size) parts.push(notice('This file is empty.', 'info'));
      else if (d.mime === 'application/pdf') parts.push(await pdfView(blob));
      else if (/^image\/(png|jpeg|gif|webp|avif|bmp|svg\+xml|x-icon|vnd\.microsoft\.icon)/.test(d.mime)) {
        const img = h('img', { src: url(d.mime), alt: '' });
        img.addEventListener('error', () => img.replaceWith(notice('This picture can not be shown.', 'error')));
        parts.push(previewBox(img));
      } else if (/^video\/(mp4|webm|quicktime)/.test(d.mime)) parts.push(h('video', { src: url(d.mime), controls: true, playsinline: true }));
      else if (/^audio\//.test(d.mime)) parts.push(h('audio', { src: url(d.mime), controls: true, style: 'width:100%' }));
      else if (d.by === 'text' || d.category === 'Text') {
        const pre = codeBlock(decode(bytes));
        pre.style.whiteSpace = 'pre-wrap';
        parts.push(pre);
        if (blob.size > bytes.length) parts.push(h('div', { class: 'tk-hint' }, 'Only the beginning is shown.'));
      } else parts.push(notice('There is no preview for this kind of file. You can download it.', 'info'));
      setChildren(body, parts);
      setChildren(
        foot,
        button('Download', { variant: 'primary', icon: 'download', onClick: () => downloadBlob(blob, n.name) }),
        ARCHIVE.test(n.name) ? button('Open this archive', { icon: 'folder-open', onClick: () => {
          dlg.close();
          void goIn(new File([blob], n.name));
        } }) : null,
      );
    } catch (e: any) {
      busyHere = false;
      progress.hidden = true;
      if (dlg.isConnected) setChildren(body, notice(e?.message === 'toomuch' ? SAY.memory : (SAY[e?.message] ?? SAY.damaged), 'error'));
    }
  }

  function decode(b: Uint8Array): string {
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
    if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
    try {
      // The end may cut a letter in two, so it is read as a stream.
      return new TextDecoder('utf-8', { fatal: true }).decode(b, { stream: true });
    } catch {
      return new TextDecoder('windows-1252').decode(b);
    }
  }

  async function pdfView(blob: Blob): Promise<HTMLElement> {
    const { openPdfjs, renderPage } = await import('../pdf/_pdfjs');
    try {
      const doc = await openPdfjs(new Uint8Array(await blob.arrayBuffer()));
      const box = h('div', { class: 'tk-preview plain' });
      const text = h('span', { class: 'tk-hint' });
      let at = 1;
      const draw = async () => {
        text.textContent = `Page ${at} of ${doc.numPages}`;
        prev.disabled = at <= 1;
        next.disabled = at >= doc.numPages;
        const c = await renderPage(await doc.getPage(at), { width: Math.min(860, innerWidth - 60) * Math.min(2, devicePixelRatio) });
        c.style.width = '100%';
        setChildren(box, c);
      };
      const prev = button('', { icon: 'chevron-left', title: 'Previous page', onClick: () => (at--, void draw()) });
      const next = button('', { icon: 'chevron-right', title: 'Next page', onClick: () => (at++, void draw()) });
      await draw();
      return h('div', { class: 'tk-col' }, doc.numPages > 1 ? h('div', { class: 'tk-row' }, prev, text, next) : null, box);
    } catch (e: any) {
      return notice(/password/i.test(e?.message) ? 'This PDF has its own password. Download it and open it in a PDF app.' : 'This PDF can not be shown.', 'warn');
    }
  }

  const drop = dropzone({
    ctx,
    multiple: true,
    label: 'Choose a RAR, 7Z, ZIP or other archive',
    hint: 'Split into parts? Choose all parts together. Files stay on your device.',
    onFiles: (f) => {
      drop.classList.add('compact');
      outer = [];
      void choose(f);
    },
  });
  root.append(stack(drop, backBar, progress, status, head, work));
};
export default mount;
