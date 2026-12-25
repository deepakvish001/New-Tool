import type { ToolMount, ToolContext } from '../types';
import {
  h,
  stack,
  panel,
  dropzone,
  setChildren,
  notice,
  button,
  busy,
  icon,
  input,
  statGrid,
  formatBytes,
  downloadBlob,
  downloadText,
  progressBar,
  previewBox,
  codeBlock,
  badge,
  select,
  toast,
  kv,
} from '../../lib/ui';
import { readZip, entryBlob, entryHead, entryStream, METHODS, type ZipEntry, type ZipDirectory } from './_zip';
import { virtualList } from './_vlist';
import { detectBytes } from './_magic';

const ZIP_ACCEPT = '.zip,.jar,.war,.apk,.aab,.docx,.xlsx,.pptx,.odt,.ods,.odp,.epub,.whl,.nupkg,.cbz,.xpi,.ipa,.vsix,.kmz,.3mf,.crx,.zipx,application/zip,application/x-zip-compressed';

interface Node {
  name: string;
  path: string;
  dir: boolean;
  depth: number;
  children: Node[];
  entry?: ZipEntry;
  size: number;
  comp: number;
  files: number;
  modified: Date | null;
}

function buildTree(entries: ZipEntry[]): Node {
  const root: Node = { name: '', path: '', dir: true, depth: -1, children: [], size: 0, comp: 0, files: 0, modified: null };
  const dirs = new Map<string, Node>([['', root]]);
  const ensureDir = (path: string): Node => {
    const ex = dirs.get(path);
    if (ex) return ex;
    const idx = path.lastIndexOf('/');
    const parent = ensureDir(idx < 0 ? '' : path.slice(0, idx));
    const n: Node = { name: path.slice(idx + 1), path, dir: true, depth: parent.depth + 1, children: [], size: 0, comp: 0, files: 0, modified: null };
    parent.children.push(n);
    dirs.set(path, n);
    return n;
  };
  for (const e of entries) {
    const clean = e.name.replace(/\/+$/, '');
    if (!clean) continue;
    if (e.dir) {
      const d = ensureDir(clean);
      d.entry = e;
      d.modified = e.modified;
      continue;
    }
    const idx = clean.lastIndexOf('/');
    const parent = ensureDir(idx < 0 ? '' : clean.slice(0, idx));
    parent.children.push({ name: clean.slice(idx + 1), path: clean, dir: false, depth: parent.depth + 1, children: [], entry: e, size: e.size, comp: e.compSize, files: 1, modified: e.modified });
  }
  const sum = (n: Node) => {
    if (!n.dir) return;
    for (const c of n.children) {
      sum(c);
      n.size += c.size;
      n.comp += c.comp;
      n.files += c.files;
    }
  };
  sum(root);
  return root;
}

const sorters: Record<string, (a: Node, b: Node) => number> = {
  name: (a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name, undefined, { numeric: true }),
  size: (a, b) => b.size - a.size,
  ratio: (a, b) => b.size / Math.max(1, b.comp) - a.size / Math.max(1, a.comp),
};

const ratioText = (size: number, comp: number) => (size > 0 ? `${Math.max(0, Math.round((1 - comp / size) * 100))}%` : '—');

function securityWarnings(dir: ZipDirectory): string[] {
  const w: string[] = [];
  const bad = dir.entries.filter((e) => /(^|\/)\.\.(\/|$)/.test(e.name) || e.name.startsWith('/') || /^[a-z]:/i.test(e.name));
  if (bad.length) w.push(`${bad.length} entr${bad.length === 1 ? 'y has' : 'ies have'} unsafe paths (“../” or absolute), a “zip slip” trick to write outside the target folder: ${bad.slice(0, 3).map((e) => e.name).join(', ')}`);
  const bomb = dir.entries.filter((e) => e.compSize > 0 && e.size / e.compSize > 200 && e.size > 50 * 1024 * 1024);
  if (bomb.length) w.push(`${bomb.length} file(s) expand more than 200× (possible zip bomb), e.g. ${bomb[0].name}: ${formatBytes(bomb[0].compSize)} → ${formatBytes(bomb[0].size)}.`);
  const enc = dir.entries.filter((e) => e.encrypted).length;
  if (enc) w.push(`${enc} file(s) are password-protected and cannot be opened here.`);
  const unsupported = dir.entries.filter((e) => !e.dir && e.method !== 0 && e.method !== 8 && !e.encrypted).length;
  if (unsupported) w.push(`${unsupported} file(s) use a compression method browsers can’t decompress (e.g. ${METHODS[dir.entries.find((e) => !e.dir && e.method !== 0 && e.method !== 8)!.method] ?? 'unknown'}).`);
  return w;
}

function zipViewer(mode: 'extract' | 'browse'): ToolMount {
  return (root, ctx: ToolContext) => {
    let file: File | null = null;
    let dir: ZipDirectory | null = null;
    let tree: Node | null = null;
    const expanded = new Set<string>(['']);
    const checked = new Set<number>();
    let filter = '';
    let sortBy = 'name';

    const summary = h('div', { class: 'tk-col' });
    const previewBoxEl = h('div', { class: 'tk-col' });
    const prog = progressBar();
    const progLabel = h('div', { class: 'tk-hint' });
    const progWrap = h('div', { class: 'tk-col', style: 'gap:6px' }, prog, progLabel);
    progWrap.hidden = true;
    const ROW = 34;

    const list = virtualList<Node>({
      rowHeight: ROW,
      fit: 560,
      signal: ctx.signal,
      empty: 'No files match.',
      render: (n) => {
        const isOpen = expanded.has(n.path);
        const indent = filter ? 0 : n.depth * 18;
        const cb = h('input', { type: 'checkbox', 'aria-label': `Select ${n.name}` });
        const fileIds = n.dir ? collectFiles(n) : [n.entry!.index];
        const sel = fileIds.filter((i) => checked.has(i)).length;
        cb.checked = fileIds.length > 0 && sel === fileIds.length;
        cb.indeterminate = sel > 0 && sel < fileIds.length;
        cb.addEventListener('change', () => {
          for (const i of fileIds) cb.checked ? checked.add(i) : checked.delete(i);
          updateSelInfo();
          list.refresh();
        });
        const name = h(
          'button',
          {
            type: 'button',
            class: 'zt-name',
            style: `padding-left:${indent}px`,
            title: n.path,
            onClick: () => {
              if (n.dir) {
                if (isOpen) expanded.delete(n.path);
                else expanded.add(n.path);
                rebuild();
              } else void preview(n);
            },
          },
          n.dir ? icon(isOpen ? 'chevron-down' : 'chevron-right') : h('span', { style: 'width:16px;display:inline-block' }),
          icon(n.dir ? (isOpen ? 'folder-open' : 'folder') : 'file'),
          h('span', { class: 'zt-label' }, filter ? n.path : n.name),
          n.entry?.encrypted ? badge('locked', 'warn') : null,
        );
        const cells: (HTMLElement | string)[] = [
          h('span', { class: 'zt-num' }, n.dir ? `${n.files.toLocaleString('en-US')} files` : ''),
          h('span', { class: 'zt-num' }, formatBytes(n.size)),
        ];
        if (mode === 'browse') {
          cells.push(h('span', { class: 'zt-num' }, formatBytes(n.comp)), h('span', { class: 'zt-num' }, ratioText(n.size, n.comp)), h('span', { class: 'zt-num zt-hide' }, n.dir ? '' : METHODS[n.entry!.method] ?? String(n.entry!.method)), h('span', { class: 'zt-num zt-hide' }, n.modified ? n.modified.toLocaleDateString() : ''));
        } else {
          cells.push(n.dir ? h('span') : button('', { size: 'sm', variant: 'ghost', icon: 'download', title: `Download ${n.name}`, onClick: () => void downloadOne(n.entry!) }));
        }
        return h('div', { class: `zt-row zt-${mode}` }, mode === 'extract' ? cb : null, name, ...cells);
      },
    });

    function collectFiles(n: Node): number[] {
      if (!n.dir) return n.entry ? [n.entry.index] : [];
      const out: number[] = [];
      const st = [n];
      while (st.length) {
        const x = st.pop()!;
        for (const c of x.children) {
          if (c.dir) st.push(c);
          else if (c.entry) out.push(c.entry.index);
        }
      }
      return out;
    }

    function rebuild() {
      if (!tree) return;
      const rows: Node[] = [];
      if (filter) {
        const f = filter.toLowerCase();
        const st = [tree];
        while (st.length) {
          const x = st.pop()!;
          for (const c of x.children) {
            if (c.dir) st.push(c);
            else if (c.path.toLowerCase().includes(f)) rows.push(c);
          }
        }
        rows.sort(sorters[sortBy]);
      } else {
        const walk = (n: Node) => {
          for (const c of [...n.children].sort(sorters[sortBy])) {
            rows.push(c);
            if (c.dir && expanded.has(c.path)) walk(c);
          }
        };
        walk(tree);
      }
      list.setItems(rows);
    }

    const selInfo = h('span', { class: 'tk-hint' });
    function updateSelInfo() {
      if (!dir) return;
      const bytes = dir.entries.filter((e) => checked.has(e.index)).reduce((s, e) => s + e.size, 0);
      selInfo.textContent = checked.size ? `${checked.size.toLocaleString('en-US')} selected · ${formatBytes(bytes)}` : 'Nothing selected';
    }

    async function preview(n: Node) {
      const e = n.entry!;
      if (!file) return;
      setChildren(previewBoxEl, h('div', { class: 'tk-hint' }, `Loading ${n.name}…`));
      try {
        const head = await entryHead(file, e, 256 * 1024);
        const d = detectBytes(head);
        const parts: HTMLElement[] = [
          kv([
            ['Path', e.name],
            ['Size', `${formatBytes(e.size)} (packed ${formatBytes(e.compSize)}, ${ratioText(e.size, e.compSize)} saved)`],
            ['Type', d.name],
            ['Modified', e.modified ? e.modified.toLocaleString() : '—'],
            ['CRC-32', e.crc.toString(16).padStart(8, '0').toUpperCase()],
          ]),
        ];
        if (d.category === 'Image' && /^image\/(png|jpeg|gif|webp|avif|bmp|svg\+xml|x-icon)/.test(d.mime) && e.size < 60 * 1024 * 1024) {
          const blob = await entryBlob(file, e, undefined, d.mime);
          const url = URL.createObjectURL(blob);
          const img = h('img', { src: url, alt: n.name });
          parts.push(previewBox(img));
          ctx.signal.addEventListener('abort', () => URL.revokeObjectURL(url));
        } else if (d.category === 'Text' || d.by === 'text') {
          const text = new TextDecoder().decode(head);
          parts.push(codeBlock(text.slice(0, 100_000) + (e.size > head.length ? '\n… (preview truncated)' : '')));
        } else {
          const hexDump = Array.from({ length: Math.ceil(Math.min(head.length, 512) / 16) }, (_, r) => {
            const row = head.subarray(r * 16, r * 16 + 16);
            return `${(r * 16).toString(16).padStart(8, '0')}  ${Array.from(row, (x) => x.toString(16).padStart(2, '0')).join(' ').padEnd(48)}  ${Array.from(row, (x) => (x >= 32 && x < 127 ? String.fromCharCode(x) : '.')).join('')}`;
          }).join('\n');
          parts.push(codeBlock(hexDump));
        }
        if (mode === 'extract') parts.push(h('div', { class: 'tk-row' }, button(`Download ${n.name}`, { variant: 'primary', icon: 'download', onClick: () => void downloadOne(e) })));
        setChildren(previewBoxEl, panel(`Preview: ${n.name}`, ...parts));
      } catch (err: any) {
        setChildren(previewBoxEl, notice(err?.message ?? String(err), 'error'));
      }
    }

    async function downloadOne(e: ZipEntry) {
      if (!file) return;
      try {
        progWrap.hidden = false;
        let done = 0;
        prog.set(0);
        progLabel.textContent = `Extracting ${e.name}…`;
        const blob = await entryBlob(file, e, (n) => {
          done += n;
          prog.set(done / Math.max(1, e.size));
        });
        downloadBlob(blob, e.name.split('/').pop() || 'file');
      } catch (err: any) {
        toast(err?.message ?? String(err), 'error', 5000);
      } finally {
        progWrap.hidden = true;
      }
    }

    const safePath = (name: string) => name.split('/').filter((p) => p && p !== '.' && p !== '..').map((p) => p.replace(/[<>:"\\|?*\x00-\x1f]/g, '_'));

    async function extract(entries: ZipEntry[]) {
      if (!file || !entries.length) return toast('Select some files first', 'error');
      const files = entries.filter((e) => !e.dir && !e.encrypted && (e.method === 0 || e.method === 8));
      const skipped = entries.length - files.length;
      const total = files.reduce((s, e) => s + e.size, 0);
      const picker = (window as any).showDirectoryPicker as undefined | ((o?: any) => Promise<any>);
      progWrap.hidden = false;
      prog.set(0);
      let done = 0;
      const tick = (n: number) => {
        done += n;
        prog.set(done / Math.max(1, total));
      };
      try {
        if (picker && files.length > 1) {
          let dirHandle: any;
          try {
            dirHandle = await picker({ mode: 'readwrite' });
          } catch {
            return; // user cancelled
          }
          for (let i = 0; i < files.length; i++) {
            const e = files[i];
            progLabel.textContent = `Extracting ${i + 1} of ${files.length}: ${e.name}`;
            const parts = safePath(e.name);
            let d = dirHandle;
            for (const p of parts.slice(0, -1)) d = await d.getDirectoryHandle(p, { create: true });
            const fh = await d.getFileHandle(parts[parts.length - 1], { create: true });
            const w = await fh.createWritable();
            const s = await entryStream(file, e, tick);
            await s.pipeTo(w);
          }
          toast(`Extracted ${files.length} files${skipped ? ` (${skipped} skipped)` : ''}`);
        } else {
          if (files.length > 20 && !confirm(`Your browser will download ${files.length} separate files. Continue?\n\nTip: in Chrome or Edge you can save them straight into a folder instead.`)) return;
          for (let i = 0; i < files.length; i++) {
            const e = files[i];
            progLabel.textContent = `Extracting ${i + 1} of ${files.length}: ${e.name}`;
            const blob = await entryBlob(file, e, tick);
            downloadBlob(blob, safePath(e.name).join('_') || 'file');
            await new Promise((r) => setTimeout(r, 250));
          }
          if (skipped) toast(`${skipped} encrypted/unsupported files were skipped`, 'error');
        }
      } catch (err: any) {
        toast(err?.message ?? String(err), 'error', 5000);
      } finally {
        progWrap.hidden = true;
      }
    }

    const search = input({ placeholder: 'Filter by name…', attrs: { style: 'max-width:240px' }, onInput: (v) => { filter = v.trim(); rebuild(); } });
    const sortSel = select([{ value: 'name', label: 'Sort: name' }, { value: 'size', label: 'Sort: size' }, { value: 'ratio', label: 'Sort: compression' }], { value: 'name', onChange: (v) => { sortBy = v; rebuild(); } });
    const expandAll = button('Expand all', { size: 'sm', variant: 'ghost', onClick: () => { if (!dir) return; for (const e of dir.entries) { const parts = e.name.replace(/\/+$/, '').split('/'); for (let i = 1; i < parts.length + (e.dir ? 1 : 0); i++) expanded.add(parts.slice(0, i).join('/')); } rebuild(); } });
    const collapseAll = button('Collapse', { size: 'sm', variant: 'ghost', onClick: () => { expanded.clear(); expanded.add(''); rebuild(); } });
    const tools: HTMLElement[] = [search, sortSel, expandAll, collapseAll];
    if (mode === 'extract') {
      const exSel = button('Extract selected', { variant: 'primary', size: 'sm', icon: 'download', onClick: (ev) => busy(ev.currentTarget as HTMLButtonElement, () => extract(dir!.entries.filter((e) => checked.has(e.index)))) });
      const exAll = button('Extract all', { size: 'sm', icon: 'folder-open', onClick: (ev) => busy(ev.currentTarget as HTMLButtonElement, () => extract(dir!.entries)) });
      const selAll = button('Select all', { size: 'sm', variant: 'ghost', onClick: () => { dir!.entries.forEach((e) => !e.dir && checked.add(e.index)); updateSelInfo(); list.refresh(); } });
      const selNone = button('Select none', { size: 'sm', variant: 'ghost', onClick: () => { checked.clear(); updateSelInfo(); list.refresh(); } });
      tools.push(selAll, selNone, exSel, exAll, selInfo);
    } else {
      tools.push(
        button('Export list (CSV)', {
          size: 'sm',
          icon: 'download',
          onClick: () => {
            if (!dir) return;
            const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
            const rows = dir.entries.map((e) => [q(e.name), e.dir ? 'folder' : 'file', e.size, e.compSize, ratioText(e.size, e.compSize), METHODS[e.method] ?? e.method, e.modified?.toISOString() ?? '', e.crc.toString(16).padStart(8, '0'), e.encrypted ? 'yes' : 'no'].join(','));
            downloadText(['path,type,size,packed,saved,method,modified,crc32,encrypted', ...rows].join('\n'), `${file?.name ?? 'archive'}-contents.csv`, 'text/csv');
          },
        }),
      );
    }

    const header = h('div', { class: `zt-row zt-head zt-${mode}` }, mode === 'extract' ? h('span') : null, h('span', null, 'Name'), h('span', { class: 'zt-num' }, 'Files'), h('span', { class: 'zt-num' }, 'Size'), ...(mode === 'browse' ? [h('span', { class: 'zt-num' }, 'Packed'), h('span', { class: 'zt-num' }, 'Saved'), h('span', { class: 'zt-num zt-hide' }, 'Method'), h('span', { class: 'zt-num zt-hide' }, 'Modified')] : [h('span')]));
    const style = h('style', null, `
      .zt-row{display:grid;align-items:center;gap:8px;padding:0 10px;border-bottom:1px solid var(--border);font-size:.92rem}
      .zt-extract{grid-template-columns:22px minmax(0,1fr) 90px 90px 40px}
      .zt-browse{grid-template-columns:minmax(0,1fr) 90px 84px 84px 64px 80px 92px}
      .zt-head{font-weight:650;color:var(--text-3);font-size:.86rem;height:32px;border:0}
      .zt-name{display:flex;align-items:center;gap:6px;min-width:0;border:0;background:none;color:var(--text);font:inherit;cursor:pointer;text-align:left;padding:0;height:100%}
      .zt-name .icon{width:16px;height:16px;flex:none;color:var(--text-3)}
      .zt-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .zt-num{text-align:right;color:var(--text-2);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .zt-row:hover{background:var(--surface-2)}
      @media (max-width:700px){.zt-browse{grid-template-columns:minmax(0,1fr) 72px 72px;padding:0 6px}.zt-browse>:nth-child(2),.zt-browse>:nth-child(5),.zt-hide,.zt-extract>:nth-child(3){display:none}.zt-extract{grid-template-columns:26px minmax(0,1fr) 72px 40px;padding:0 6px}}
    `);

    const workspace = h(
      'div',
      { class: 'tk-col' },
      summary,
      panel(null, h('div', { class: 'tk-row', style: 'margin-bottom:10px' }, ...tools), progWrap, header, list.el),
      previewBoxEl,
    );
    workspace.hidden = true;

    const drop = dropzone({
      accept: ZIP_ACCEPT,
      ctx,
      label: mode === 'extract' ? 'Drop a ZIP file to open it' : 'Drop a ZIP (or JAR, APK, DOCX, EPUB…) to inspect it',
      hint: 'Works with huge archives — only the file list is read until you extract · nothing is uploaded',
      onFiles: async ([f]) => {
        try {
          const d = await readZip(f);
          file = f;
          dir = d;
          tree = buildTree(d.entries);
          checked.clear();
          expanded.clear();
          expanded.add('');
          if (tree.children.length === 1 && tree.children[0].dir) expanded.add(tree.children[0].path);
          const files = d.entries.filter((e) => !e.dir);
          const size = files.reduce((s, e) => s + e.size, 0);
          const comp = files.reduce((s, e) => s + e.compSize, 0);
          const warns = securityWarnings(d);
          setChildren(
            summary,
            statGrid([
              { label: 'Files', value: files.length.toLocaleString('en-US'), big: true },
              { label: 'Uncompressed size', value: formatBytes(size) },
              { label: 'Archive size', value: formatBytes(f.size) },
              { label: 'Space saved', value: ratioText(size, comp), hint: d.zip64 ? 'ZIP64 archive' : undefined },
            ]),
            d.comment ? notice(`Archive comment: ${d.comment}`, 'info') : null,
            warns.length ? notice(h('div', null, warns.map((w) => h('div', null, w))), 'warn') : null,
          );
          setChildren(previewBoxEl, mode === 'extract' ? h('p', { class: 'tk-hint', style: 'margin:0' }, 'Click a file to preview it. Tick files and press “Extract selected”.') : h('p', { class: 'tk-hint', style: 'margin:0' }, 'Click a file to see its details and a preview of its contents.'));
          drop.classList.add('compact');
          workspace.hidden = false;
          updateSelInfo();
          rebuild();
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error', 5000);
        }
      },
    });
    root.append(stack(style, drop, workspace));
  };
}

export default {
  'zip-tool': zipViewer('extract'),
  'zip-browser': zipViewer('browse'),
} satisfies Record<string, ToolMount>;
