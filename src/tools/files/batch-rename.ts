import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, notice, button, busy, formatBytes, downloadBlob, progressBar, badge, debounce, statGrid } from '../../lib/ui';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { folderDrop, type PathFile } from './_fs';
import { virtualList } from './_vlist';
import { createZip } from './_zip';

const spec: OptionSpec[] = [
  { key: 'pattern', label: 'New name pattern (the extension is kept)', type: 'text', default: '{name}', width: 'full', mono: true, hint: 'Tokens: {name} original name · {n} number · {n:3} padded 001 · {date} file date · {time} · {today} · {folder} · {size} · {ext}' },
  { key: 'start', label: 'Start number', type: 'number', default: 1, min: 0 },
  { key: 'step', label: 'Step', type: 'number', default: 1, min: 1 },
  { key: 'find', label: 'Find', type: 'text', default: '' },
  { key: 'replace', label: 'Replace with', type: 'text', default: '' },
  { key: 'regex', label: 'Regular expression', type: 'checkbox', default: false },
  { key: 'icase', label: 'Ignore case', type: 'checkbox', default: true },
  {
    key: 'case',
    label: 'Letter case',
    type: 'select',
    options: [
      { value: 'keep', label: 'Keep as is' },
      { value: 'lower', label: 'lowercase' },
      { value: 'upper', label: 'UPPERCASE' },
      { value: 'title', label: 'Title Case' },
      { value: 'kebab', label: 'kebab-case' },
      { value: 'snake', label: 'snake_case' },
    ],
    default: 'keep',
  },
  { key: 'spaces', label: 'Spaces', type: 'select', options: [{ value: 'keep', label: 'Keep spaces' }, { value: '-', label: 'Replace with -' }, { value: '_', label: 'Replace with _' }, { value: '', label: 'Remove' }], default: 'keep' },
  { key: 'extCase', label: 'Extension', type: 'select', options: [{ value: 'keep', label: 'Keep' }, { value: 'lower', label: 'lowercase (.jpg)' }, { value: 'upper', label: 'UPPERCASE (.JPG)' }], default: 'lower' },
  { key: 'sort', label: 'Numbering order', type: 'select', options: [{ value: 'added', label: 'As added' }, { value: 'name', label: 'By name' }, { value: 'date', label: 'By date (oldest first)' }, { value: 'size', label: 'By size' }], default: 'name' },
  { key: 'keepFolders', label: 'Keep folder structure in the ZIP', type: 'checkbox', default: true },
];

const pad2 = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const hms = (d: Date) => `${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;

function splitName(name: string) {
  const i = name.lastIndexOf('.');
  return i > 0 ? { base: name.slice(0, i), ext: name.slice(i + 1) } : { base: name, ext: '' };
}

function applyCase(s: string, mode: string): string {
  const words = () => s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[\s_\-.]+/).filter(Boolean);
  switch (mode) {
    case 'lower':
      return s.toLowerCase();
    case 'upper':
      return s.toUpperCase();
    case 'title':
      return s.toLowerCase().replace(/(^|[\s_\-.(])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
    case 'kebab':
      return words().join('-').toLowerCase();
    case 'snake':
      return words().join('_').toLowerCase();
    default:
      return s;
  }
}

export interface RenameRow {
  item: PathFile;
  oldName: string;
  newName: string;
  conflict: boolean;
}

export function computeNames(items: PathFile[], o: Record<string, any>): RenameRow[] {
  const order = [...items.keys()];
  if (o.sort === 'name') order.sort((a, b) => items[a].path.localeCompare(items[b].path, undefined, { numeric: true }));
  else if (o.sort === 'date') order.sort((a, b) => items[a].file.lastModified - items[b].file.lastModified);
  else if (o.sort === 'size') order.sort((a, b) => items[a].file.size - items[b].file.size);
  let re: RegExp | null = null;
  if (o.find) {
    try {
      re = o.regex ? new RegExp(o.find, o.icase ? 'gi' : 'g') : new RegExp(String(o.find).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), o.icase ? 'gi' : 'g');
    } catch {
      throw new Error('The regular expression is not valid.');
    }
  }
  const today = ymd(new Date());
  const start = Number.isFinite(o.start) ? o.start : 1;
  const step = Number.isFinite(o.step) && o.step > 0 ? o.step : 1;
  const rows: RenameRow[] = [];
  const used = new Map<string, number>();
  order.forEach((idx, k) => {
    const it = items[idx];
    const oldName = it.path.split('/').pop()!;
    const { base, ext } = splitName(oldName);
    const folder = it.path.includes('/') ? it.path.split('/').slice(-2, -1)[0] : '';
    const num = start + k * step;
    const d = new Date(it.file.lastModified);
    let name = String(o.pattern || '{name}').replace(/\{(\w+)(?::(\d+))?\}/g, (m, tok, width) => {
      switch (tok) {
        case 'name':
          return base;
        case 'n':
          return String(num).padStart(width ? Number(width) : 0, '0');
        case 'date':
          return ymd(d);
        case 'time':
          return hms(d);
        case 'today':
          return today;
        case 'folder':
          return folder;
        case 'size':
          return String(it.file.size);
        case 'ext':
          return ext;
        default:
          return m;
      }
    });
    if (re) name = name.replace(re, String(o.replace ?? ''));
    name = applyCase(name, o.case);
    if (o.spaces !== 'keep') name = name.replace(/\s+/g, o.spaces);
    name = name.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').trim() || 'file';
    let e = ext;
    if (o.extCase === 'lower') e = e.toLowerCase();
    else if (o.extCase === 'upper') e = e.toUpperCase();
    let full = e ? `${name}.${e}` : name;
    const dir = o.keepFolders && it.path.includes('/') ? it.path.slice(0, it.path.lastIndexOf('/') + 1) : '';
    const key = (dir + full).toLowerCase();
    let conflict = false;
    if (used.has(key)) {
      conflict = true;
      let c = used.get(key)! + 1;
      let candidate: string;
      do {
        candidate = e ? `${name} (${c}).${e}` : `${name} (${c})`;
        c++;
      } while (used.has((dir + candidate).toLowerCase()));
      used.set(key, c - 1);
      full = candidate;
      used.set((dir + full).toLowerCase(), 1);
    } else used.set(key, 1);
    rows.push({ item: it, oldName, newName: full, conflict });
  });
  return rows;
}

const mount: ToolMount = (root, ctx) => {
  let items: PathFile[] = [];
  let rows: RenameRow[] = [];
  const err = h('div');
  const stats = statGrid();
  const prog = progressBar();
  prog.hidden = true;
  const opts = renderOptions(spec, debounce(() => refresh(), 120));
  const list = virtualList<RenameRow>({
    rowHeight: 38,
    height: 'min(50vh,480px)',
    signal: ctx.signal,
    render: (r, i) =>
      h(
        'div',
        { class: 'br-row' },
        h('span', { class: 'tk-hint' }, String(i + 1)),
        h('span', { class: 'br-old', title: r.item.path }, r.oldName),
        h('span', { class: 'tk-hint' }, '→'),
        h('span', { class: 'br-new', style: r.newName !== r.oldName ? 'color:var(--accent);font-weight:600' : '', title: r.newName }, r.newName),
        r.conflict ? badge('renamed to avoid clash', 'warn') : r.newName === r.oldName ? badge('unchanged') : h('span'),
      ),
  });

  function refresh() {
    try {
      rows = computeNames(items, opts.values);
      setChildren(err);
    } catch (e: any) {
      setChildren(err, notice(e.message, 'error'));
      return;
    }
    list.setItems(rows);
    stats.update([
      { label: 'Files', value: rows.length.toLocaleString('en-US') },
      { label: 'Will change', value: rows.filter((r) => r.newName !== r.oldName).length.toLocaleString('en-US'), big: true },
      { label: 'Name clashes fixed', value: rows.filter((r) => r.conflict).length },
      { label: 'Total size', value: formatBytes(items.reduce((s, x) => s + x.file.size, 0)) },
    ]);
  }

  const out = h('div');
  const dl = button('Download renamed files (ZIP)', {
    variant: 'primary',
    size: 'lg',
    icon: 'file-archive',
    onClick: () =>
      busy(dl, async () => {
        if (!rows.length) return;
        prog.hidden = false;
        try {
          const inputs = rows.map((r) => {
            const dir = opts.values.keepFolders && r.item.path.includes('/') ? r.item.path.slice(0, r.item.path.lastIndexOf('/') + 1) : '';
            return { name: dir + r.newName, data: r.item.file as Blob, modified: r.item.file.lastModified };
          });
          const blob = await createZip(inputs, { compression: 'store', onProgress: (d, t) => prog.set(t ? d / t : 1), signal: ctx.signal });
          downloadBlob(blob, 'renamed-files.zip');
          setChildren(out, notice(`Created renamed-files.zip with ${rows.length} files (${formatBytes(blob.size)}). Original files on your disk are not changed.`, 'success'));
        } catch (e: any) {
          setChildren(out, notice(e?.message ?? String(e), 'error'));
        } finally {
          prog.hidden = true;
        }
      }, 'Building ZIP…'),
  });

  const style = h('style', null, `.br-row{display:grid;grid-template-columns:42px minmax(0,1fr) 18px minmax(0,1fr) auto;gap:10px;align-items:center;padding:0 12px;border-bottom:1px solid var(--border);font-size:.86rem}.br-old,.br-new{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`);
  const workspace = h(
    'div',
    { class: 'tk-col' },
    panel({ title: 'Rename rules', actions: [button('Clear files', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { items = []; workspace.hidden = true; drop.classList.remove('compact'); } })] }, opts.el, err),
    stats,
    panel('Preview', list.el),
    h('div', { class: 'tk-row' }, dl),
    prog,
    out,
  );
  workspace.hidden = true;
  const drop = folderDrop({
    ctx,
    label: 'Drop files or a folder to rename',
    hint: 'See every new name before you download · files stay on your device',
    onFiles: (f) => {
      items = [...items, ...f];
      drop.classList.add('compact');
      workspace.hidden = false;
      setChildren(out);
      refresh();
    },
  });
  root.append(stack(style, drop, workspace, notice('Browsers can’t rename files on your disk directly, so the renamed copies are packed into a ZIP (without re-compressing, so it’s fast even for large files).', 'info')));
};

export default mount;
