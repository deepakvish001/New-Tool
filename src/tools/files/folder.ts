import type { ToolMount, ToolContext } from '../types';
import { h, stack, panel, setChildren, notice, statGrid, table, formatBytes, button, busy, progressBar, downloadText, badge, kv, numberInput, field } from '../../lib/ui';
import { folderDrop, commonRoot, type PathFile } from './_fs';
import { categoryOfName } from './_magic';
import { sha256Hex, hex } from './_hash';

const extOf = (p: string) => {
  const m = /\.([^./]+)$/.exec(p);
  return m ? m[1].toLowerCase() : '(none)';
};
const q = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;

function bars(rows: { label: string; value: number; hint?: string; onClick?: () => void }[], fmtV: (n: number) => string = formatBytes): HTMLElement {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return h(
    'div',
    { class: 'tk-col', style: 'gap:6px' },
    rows.map((r) =>
      h(
        r.onClick ? 'button' : 'div',
        {
          type: r.onClick ? 'button' : undefined,
          onClick: r.onClick,
          title: r.hint ?? r.label,
          style: `display:grid;grid-template-columns:minmax(90px,200px) 1fr 90px;gap:10px;align-items:center;font-size:.85rem;border:0;background:none;padding:0;color:var(--text);text-align:left;font:inherit;${r.onClick ? 'cursor:pointer' : ''}`,
        },
        h('span', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, r.label),
        h('span', { style: 'height:14px;border-radius:4px;background:var(--surface-3);overflow:hidden' }, h('span', { style: `display:block;height:100%;width:${Math.max(0.5, (r.value / max) * 100)}%;background:${r.onClick ? 'var(--accent)' : '#f59e0b'}` })),
        h('span', { style: 'text-align:right;font-variant-numeric:tabular-nums;color:var(--text-2)' }, fmtV(r.value)),
      ),
    ),
  );
}

function shell(ctx: ToolContext, label: string, onFiles: (files: PathFile[], out: HTMLElement) => void | Promise<void>) {
  const out = h('div', { class: 'tk-col' });
  const drop = folderDrop({
    ctx,
    label,
    onFiles: async (f) => {
      drop.classList.add('compact');
      setChildren(out, h('div', { class: 'tk-hint' }, `Analysing ${f.length.toLocaleString('en-US')} files…`));
      try {
        await onFiles(f, out);
      } catch (e: any) {
        setChildren(out, notice(e?.message ?? String(e), 'error'));
      }
    },
  });
  return { drop, out };
}

// ---------------------------------------------------------------------------
const sizeAnalyzer: ToolMount = (root, ctx) => {
  let files: PathFile[] = [];
  let cwd = '';
  const { drop, out } = shell(ctx, 'Drop a folder to see what takes up space', (f, o) => {
    files = f;
    cwd = '';
    draw(o);
  });
  function draw(o: HTMLElement) {
    const total = files.reduce((s, x) => s + x.file.size, 0);
    const inDir = files.filter((x) => !cwd || x.path.startsWith(cwd + '/'));
    const dirTotal = inDir.reduce((s, x) => s + x.file.size, 0);
    // Children of cwd
    const kids = new Map<string, { size: number; files: number; dir: boolean }>();
    for (const x of inDir) {
      const rest = cwd ? x.path.slice(cwd.length + 1) : x.path;
      const i = rest.indexOf('/');
      const key = i < 0 ? rest : rest.slice(0, i);
      const k = kids.get(key) ?? { size: 0, files: 0, dir: i >= 0 };
      k.size += x.file.size;
      k.files++;
      kids.set(key, k);
    }
    const kidRows = [...kids.entries()].sort((a, b) => b[1].size - a[1].size).slice(0, 40);
    const byExt = new Map<string, { size: number; n: number }>();
    for (const x of inDir) {
      const e = extOf(x.path);
      const v = byExt.get(e) ?? { size: 0, n: 0 };
      v.size += x.file.size;
      v.n++;
      byExt.set(e, v);
    }
    const extRows = [...byExt.entries()].sort((a, b) => b[1].size - a[1].size);
    const buckets: [string, number][] = [['< 10 KB', 10e3], ['10–100 KB', 100e3], ['100 KB–1 MB', 1e6], ['1–10 MB', 10e6], ['10–100 MB', 100e6], ['100 MB–1 GB', 1e9], ['> 1 GB', Infinity]];
    const dist = buckets.map(([label, lim], i) => {
      const lo = i ? buckets[i - 1][1] : 0;
      const sel = inDir.filter((x) => x.file.size >= lo && x.file.size < lim);
      return { label, value: sel.reduce((s, x) => s + x.file.size, 0), hint: `${sel.length} files` };
    });
    const largest = [...inDir].sort((a, b) => b.file.size - a.file.size).slice(0, 50);
    const crumbs = ['', ...(cwd ? cwd.split('/').map((_, i, a) => a.slice(0, i + 1).join('/')) : [])];
    const csv = () => ['path,size_bytes,extension,modified', ...files.map((x) => [q(x.path), x.file.size, q(extOf(x.path)), q(new Date(x.file.lastModified).toISOString())].join(','))].join('\n');
    setChildren(
      o,
      statGrid([
        { label: 'Total size', value: formatBytes(total), big: true },
        { label: 'Files', value: files.length.toLocaleString('en-US') },
        { label: 'Average file', value: formatBytes(total / Math.max(1, files.length)) },
        { label: 'Largest file', value: largest[0] ? formatBytes(largest[0].file.size) : '—', hint: largest[0]?.path },
      ]),
      panel(
        { title: 'Size by folder (click to open)', actions: [button('Export CSV', { size: 'sm', icon: 'download', onClick: () => downloadText(csv(), 'folder-sizes.csv', 'text/csv') })] },
        h('div', { class: 'tk-row', style: 'margin-bottom:10px;gap:4px' }, crumbs.map((c, i) => h('span', { class: 'tk-row', style: 'gap:4px' }, i ? h('span', { class: 'tk-hint' }, '/') : null, button(i ? c.split('/').pop()! : 'All', { size: 'sm', variant: c === cwd ? 'primary' : 'ghost', onClick: () => { cwd = c; draw(o); } })))),
        h('div', { class: 'tk-hint', style: 'margin-bottom:8px' }, `${cwd || 'Everything'}: ${formatBytes(dirTotal)} in ${inDir.length.toLocaleString('en-US')} files`),
        bars(kidRows.map(([name, v]) => ({ label: v.dir ? `${name}/` : name, value: v.size, hint: `${name}: ${formatBytes(v.size)}, ${v.files} files`, onClick: v.dir ? () => { cwd = cwd ? `${cwd}/${name}` : name; draw(o); } : undefined }))),
      ),
      h(
        'div',
        { class: 'tk-grid-2' },
        panel('Size by file type', bars(extRows.slice(0, 15).map(([e, v]) => ({ label: `.${e} (${v.n})`, value: v.size })))),
        panel('Size distribution', bars(dist)),
      ),
      panel(`Largest files${cwd ? ` in ${cwd}` : ''}`, table(['File', 'Size', 'Modified'], largest.map((x) => [x.path, formatBytes(x.file.size), new Date(x.file.lastModified).toLocaleDateString()]))),
    );
  }
  root.append(stack(drop, out, notice('Your files are only measured, never read or uploaded. Browsers can’t see hidden system files the operating system hides from the folder picker.', 'info')));
};

// ---------------------------------------------------------------------------
const folderInspector: ToolMount = (root, ctx) => {
  const { drop, out } = shell(ctx, 'Drop a folder to get an overview', (files, o) => {
    const total = files.reduce((s, x) => s + x.file.size, 0);
    const dirs = new Set<string>();
    let maxDepth = 0;
    let deepest = '';
    for (const x of files) {
      const parts = x.path.split('/');
      for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('/'));
      if (parts.length > maxDepth) {
        maxDepth = parts.length;
        deepest = x.path;
      }
    }
    const byCat = new Map<string, { n: number; size: number }>();
    const byExt = new Map<string, { n: number; size: number }>();
    for (const x of files) {
      const c = categoryOfName(x.path);
      const cv = byCat.get(c) ?? { n: 0, size: 0 };
      cv.n++;
      cv.size += x.file.size;
      byCat.set(c, cv);
      const e = extOf(x.path);
      const ev = byExt.get(e) ?? { n: 0, size: 0 };
      ev.n++;
      ev.size += x.file.size;
      byExt.set(e, ev);
    }
    const empty = files.filter((x) => x.file.size === 0);
    const hidden = files.filter((x) => x.path.split('/').some((p) => p.startsWith('.')));
    const names = new Map<string, number>();
    for (const x of files) {
      const n = x.path.split('/').pop()!.toLowerCase();
      names.set(n, (names.get(n) ?? 0) + 1);
    }
    const dupNames = [...names.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
    const longPaths = files.filter((x) => x.path.length > 200);
    const badChars = files.filter((x) => /[<>:"\\|?*]/.test(x.path));
    const byDate = [...files].sort((a, b) => b.file.lastModified - a.file.lastModified);
    const rootName = commonRoot(files.map((x) => x.path));
    // tree text
    const treeText = (() => {
      const tree: any = {};
      for (const x of files) {
        let n = tree;
        const parts = x.path.split('/');
        parts.forEach((p, i) => {
          if (i === parts.length - 1) n[p] = x.file.size;
          else n = n[p] = typeof n[p] === 'object' ? n[p] : {};
        });
      }
      const lines: string[] = [];
      const walk = (n: any, prefix: string) => {
        const keys = Object.keys(n).sort((a, b) => Number(typeof n[b] === 'object') - Number(typeof n[a] === 'object') || a.localeCompare(b));
        keys.forEach((k, i) => {
          const last = i === keys.length - 1;
          lines.push(`${prefix}${last ? '└── ' : '├── '}${k}${typeof n[k] === 'number' ? `  (${formatBytes(n[k])})` : '/'}`);
          if (typeof n[k] === 'object') walk(n[k], prefix + (last ? '    ' : '│   '));
        });
      };
      walk(tree, '');
      return lines.join('\n');
    })();
    const issues: string[] = [];
    if (empty.length) issues.push(`${empty.length} empty file(s)`);
    if (dupNames.length) issues.push(`${dupNames.length} file name(s) used more than once (e.g. ${dupNames[0][0]} × ${dupNames[0][1]})`);
    if (longPaths.length) issues.push(`${longPaths.length} path(s) longer than 200 characters (can break on Windows)`);
    if (badChars.length) issues.push(`${badChars.length} name(s) with characters Windows doesn’t allow (< > : " \\ | ? *)`);
    setChildren(
      o,
      statGrid([
        { label: 'Files', value: files.length.toLocaleString('en-US'), big: true },
        { label: 'Folders', value: dirs.size.toLocaleString('en-US') },
        { label: 'Total size', value: formatBytes(total) },
        { label: 'Deepest level', value: maxDepth, hint: deepest },
      ]),
      issues.length ? notice(h('div', null, issues.map((i) => h('div', null, i))), 'warn') : notice('No problems found (no empty files, duplicate names or problem paths).', 'success'),
      h(
        'div',
        { class: 'tk-grid-2' },
        panel('Files by kind', bars([...byCat.entries()].sort((a, b) => b[1].n - a[1].n).map(([c, v]) => ({ label: c, value: v.n, hint: formatBytes(v.size) })), (n) => n.toLocaleString('en-US'))),
        panel(
          'Overview',
          kv([
            ['Root folder', rootName || '(several items)'],
            ['Newest file', byDate[0] ? `${byDate[0].path} — ${new Date(byDate[0].file.lastModified).toLocaleString()}` : '—'],
            ['Oldest file', byDate.at(-1) ? `${byDate.at(-1)!.path} — ${new Date(byDate.at(-1)!.file.lastModified).toLocaleString()}` : '—'],
            ['Hidden files (dot-names)', String(hidden.length)],
            ['Different extensions', String(byExt.size)],
            ['Empty files', String(empty.length)],
          ]),
        ),
      ),
      panel('File types', table(['Extension', 'Files', 'Total size', 'Kind'], [...byExt.entries()].sort((a, b) => b[1].n - a[1].n).map(([e, v]) => [`.${e}`, v.n, formatBytes(v.size), categoryOfName('x.' + e)]))),
      h(
        'div',
        { class: 'tk-grid-2' },
        panel('Largest files', table(['File', 'Size'], [...files].sort((a, b) => b.file.size - a.file.size).slice(0, 15).map((x) => [x.path, formatBytes(x.file.size)]))),
        panel('Recently changed', table(['File', 'Modified'], byDate.slice(0, 15).map((x) => [x.path, new Date(x.file.lastModified).toLocaleString()]))),
      ),
      panel(
        { title: 'Folder tree', actions: [button('Download tree.txt', { size: 'sm', icon: 'download', onClick: () => downloadText((rootName ? '' : '.\n') + treeText, 'tree.txt') }), button('File list (CSV)', { size: 'sm', icon: 'download', onClick: () => downloadText(['path,size_bytes,modified', ...files.map((x) => [q(x.path), x.file.size, q(new Date(x.file.lastModified).toISOString())].join(','))].join('\n'), 'file-list.csv', 'text/csv') })] },
        h('pre', { class: 'tk-code', style: 'max-height:360px' }, treeText.split('\n').slice(0, 2000).join('\n') + (treeText.split('\n').length > 2000 ? '\n… (download for the full tree)' : '')),
      ),
    );
  });
  root.append(stack(drop, out, notice('Only names, sizes and dates are read — file contents are not opened, and nothing is uploaded.', 'info')));
};

// ---------------------------------------------------------------------------
const duplicates: ToolMount = (root, ctx) => {
  let files: PathFile[] = [];
  const minSize = numberInput({ value: 1, min: 0 });
  const prog = progressBar();
  const progLabel = h('div', { class: 'tk-hint' });
  const progWrap = h('div', { class: 'tk-col', style: 'gap:6px' }, prog, progLabel);
  progWrap.hidden = true;
  const result = h('div', { class: 'tk-col' });
  const info = h('div');
  const scanBtn = button('Find duplicates', { variant: 'primary', icon: 'search', onClick: () => busy(scanBtn, scan, 'Scanning…') });

  async function scan() {
    setChildren(result);
    const min = Math.max(0, Number(minSize.value) || 0);
    const bySize = new Map<number, PathFile[]>();
    for (const f of files) {
      if (f.file.size < Math.max(min, 1) && !(min === 0 && f.file.size === 0)) continue;
      const g = bySize.get(f.file.size) ?? [];
      g.push(f);
      bySize.set(f.file.size, g);
    }
    const candidates = [...bySize.values()].filter((g) => g.length > 1);
    const toHash = candidates.flat();
    const totalBytes = toHash.reduce((s, f) => s + f.file.size, 0);
    progWrap.hidden = false;
    let done = 0;
    const groups: { hash: string; size: number; files: PathFile[] }[] = [];
    try {
      for (const g of candidates) {
        // Stage 1: quick fingerprint of the first 64 KB
        const quick = new Map<string, PathFile[]>();
        for (const f of g) {
          if (ctx.signal.aborted) return;
          const head = new Uint8Array(await f.file.slice(0, 65536).arrayBuffer());
          const k = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', head)));
          const l = quick.get(k) ?? [];
          l.push(f);
          quick.set(k, l);
        }
        // Stage 2: full SHA-256 only where needed
        for (const sub of quick.values()) {
          if (sub.length < 2) {
            done += sub.reduce((s, f) => s + f.file.size, 0);
            continue;
          }
          const full = new Map<string, PathFile[]>();
          for (const f of sub) {
            progLabel.textContent = `Hashing ${f.path}`;
            const before = done;
            const hsh = f.file.size <= 65536 ? hex(new Uint8Array(await crypto.subtle.digest('SHA-256', await f.file.arrayBuffer()))) : await sha256Hex(f.file, (fr) => prog.set((before + fr * f.file.size) / Math.max(1, totalBytes)), ctx.signal);
            done = before + f.file.size;
            prog.set(done / Math.max(1, totalBytes));
            const l = full.get(hsh) ?? [];
            l.push(f);
            full.set(hsh, l);
          }
          for (const [hash, l] of full) if (l.length > 1) groups.push({ hash, size: l[0].file.size, files: l });
        }
      }
    } finally {
      progWrap.hidden = true;
    }
    groups.sort((a, b) => b.size * (b.files.length - 1) - a.size * (a.files.length - 1));
    const wasted = groups.reduce((s, g) => s + g.size * (g.files.length - 1), 0);
    const extra = groups.flatMap((g) => [...g.files].sort((a, b) => a.file.lastModified - b.file.lastModified).slice(1));
    const csv = ['group,sha256,size_bytes,path,modified', ...groups.flatMap((g, i) => g.files.map((f) => [i + 1, g.hash, g.size, q(f.path), q(new Date(f.file.lastModified).toISOString())].join(',')))].join('\n');
    setChildren(
      result,
      statGrid([
        { label: 'Duplicate groups', value: groups.length, big: true },
        { label: 'Extra copies', value: extra.length },
        { label: 'Wasted space', value: formatBytes(wasted) },
        { label: 'Files compared', value: files.length.toLocaleString('en-US') },
      ]),
      groups.length
        ? h(
            'div',
            { class: 'tk-row' },
            button('Export CSV', { size: 'sm', icon: 'download', onClick: () => downloadText(csv, 'duplicates.csv', 'text/csv') }),
            button('List extra copies (keep oldest)', { size: 'sm', icon: 'download', onClick: () => downloadText(extra.map((f) => f.path).join('\n'), 'duplicate-copies.txt') }),
          )
        : notice('No duplicate files found: every file’s content is unique.', 'success'),
      ...groups.slice(0, 300).map((g, i) =>
        panel(
          { title: `Group ${i + 1} · ${g.files.length} copies × ${formatBytes(g.size)}`, actions: [badge(`${formatBytes(g.size * (g.files.length - 1))} wasted`, 'warn')] },
          h('div', { class: 'tk-hint', style: 'font-family:var(--mono);font-size:.72rem;margin-bottom:6px;overflow-wrap:anywhere' }, `SHA-256 ${g.hash}`),
          table(['File', 'Modified'], [...g.files].sort((a, b) => a.file.lastModified - b.file.lastModified).map((f, k) => [k === 0 ? `${f.path}  (oldest)` : f.path, new Date(f.file.lastModified).toLocaleString()])),
        ),
      ),
      groups.length > 300 ? notice(`Showing the 300 biggest groups of ${groups.length}. Export the CSV for the full list.`, 'info') : null,
    );
  }

  const workspace = h('div', { class: 'tk-col' }, info, panel(null, h('div', { class: 'tk-options' }, field('Ignore files smaller than (bytes)', minSize), h('div', { class: 'tk-field', style: 'flex:0 0 auto' }, scanBtn))), progWrap, result);
  workspace.hidden = true;
  const drop = folderDrop({
    ctx,
    label: 'Drop a folder (or many files) to find duplicates',
    hint: 'Compares file contents with SHA-256, not names · nothing is uploaded',
    onFiles: (f) => {
      files = [...files, ...f];
      drop.classList.add('compact');
      workspace.hidden = false;
      setChildren(info, notice(`${files.length.toLocaleString('en-US')} files, ${formatBytes(files.reduce((s, x) => s + x.file.size, 0))}. Only files with identical sizes are hashed, so this is fast even for big folders.`, 'info'));
      setChildren(result);
      void busy(scanBtn, scan, 'Scanning…');
    },
  });
  root.append(stack(drop, workspace, notice('Browsers can’t delete files on your disk: use the exported list to remove the extra copies yourself.', 'info')));
};

export default {
  'file-size-analyzer': sizeAnalyzer,
  'folder-inspector': folderInspector,
  'duplicate-files': duplicates,
} satisfies Record<string, ToolMount>;
