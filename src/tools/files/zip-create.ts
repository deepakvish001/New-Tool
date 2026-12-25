import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, notice, button, busy, icon, statGrid, formatBytes, downloadBlob, progressBar, input, field, select, checkbox } from '../../lib/ui';
import { folderDrop, commonRoot, type PathFile } from './_fs';
import { virtualList } from './_vlist';
import { createZip } from './_zip';

const mount: ToolMount = (root, ctx) => {
  let items: PathFile[] = [];
  const stats = statGrid();
  const out = h('div', { class: 'tk-col' });
  const prog = progressBar();
  const progLabel = h('div', { class: 'tk-hint' });
  const progWrap = h('div', { class: 'tk-col', style: 'gap:6px' }, prog, progLabel);
  progWrap.hidden = true;
  const nameIn = input({ value: 'archive.zip', attrs: { spellcheck: false } });
  const comp = select(
    [
      { value: 'smart', label: 'Smart — compress, but store already-compressed files (JPG, MP4, ZIP…)' },
      { value: 'deflate', label: 'Compress everything (Deflate)' },
      { value: 'store', label: 'No compression (fastest, any size)' },
    ],
    { value: 'smart' },
  );
  const keepTree = checkbox('Keep folder structure', { checked: true });

  const list = virtualList<PathFile>({
    rowHeight: 36,
    fit: 420,
    signal: ctx.signal,
    empty: 'No files added yet.',
    render: (it, i) =>
      h(
        'div',
        { class: 'tk-row', style: 'flex-wrap:nowrap;padding:0 10px;border-bottom:1px solid var(--border);font-size:.92rem' },
        icon('file'),
        h('span', { style: 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap', title: it.path }, it.path),
        h('span', { class: 'tk-hint', style: 'font-variant-numeric:tabular-nums' }, formatBytes(it.file.size)),
        button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => setItems(items.filter((_, j) => j !== i)) }),
      ),
  });

  function setItems(next: PathFile[]) {
    // The same file added twice is dropped; a different file with the same name gets a number.
    const seen = new Map<string, File>();
    items = [];
    for (const x of next) {
      let path = x.path;
      let k = 2;
      const same = () => seen.get(path)?.size === x.file.size && seen.get(path)?.lastModified === x.file.lastModified;
      while (seen.has(path) && !same()) path = x.path.replace(/(\.[^./]*)?$/, (ext) => ` (${k++})${ext}`);
      if (seen.has(path)) continue;
      seen.set(path, x.file);
      items.push({ ...x, path });
    }
    list.setItems(items);
    const total = items.reduce((s, x) => s + x.file.size, 0);
    stats.update([
      { label: 'Files', value: items.length.toLocaleString('en-US'), big: true },
      { label: 'Total size', value: formatBytes(total) },
    ]);
    workspace.hidden = !items.length;
    drop.classList.toggle('compact', items.length > 0);
    const rootName = commonRoot(items.map((x) => x.path));
    if (items.length && (nameIn.value === 'archive.zip' || !nameIn.dataset.touched)) nameIn.value = `${rootName || (items.length === 1 ? items[0].file.name.replace(/\.[^.]+$/, '') : 'archive')}.zip`;
    setChildren(out);
  }
  nameIn.addEventListener('input', () => (nameIn.dataset.touched = '1'));

  const drop = folderDrop({
    ctx,
    label: 'Drop files or folders to zip',
    hint: 'Folders keep their structure · files never leave your device',
    onFiles: (f) => setItems([...items, ...f]),
  });

  const createBtn = button('Create ZIP', {
    variant: 'primary',
    size: 'lg',
    icon: 'file-archive',
    onClick: () =>
      busy(createBtn, async () => {
        setChildren(out);
        if (!items.length) return;
        progWrap.hidden = false;
        prog.set(0);
        const t0 = performance.now();
        try {
          const inputs = items.map((x) => ({ name: keepTree.input.checked ? x.path : x.path.split('/').pop()!, data: x.file as Blob, modified: x.file.lastModified }));
          const blob = await createZip(inputs, {
            compression: comp.value as 'smart' | 'deflate' | 'store',
            signal: ctx.signal,
            onProgress: (done, total, name) => {
              prog.set(total ? done / total : 1);
              progLabel.textContent = `Adding ${name} — ${formatBytes(done)} of ${formatBytes(total)}`;
            },
          });
          let name = nameIn.value.trim() || 'archive.zip';
          if (!/\.zip$/i.test(name)) name += '.zip';
          const total = items.reduce((s, x) => s + x.file.size, 0);
          downloadBlob(blob, name);
          setChildren(
            out,
            notice(`Created ${name}: ${items.length} files, ${formatBytes(total)} → ${formatBytes(blob.size)} (${total ? Math.max(0, Math.round((1 - blob.size / total) * 100)) : 0}% smaller) in ${((performance.now() - t0) / 1000).toFixed(1)} s.`, 'success'),
            h('div', { class: 'tk-row' }, button(`Download ${name} again`, { icon: 'download', onClick: () => downloadBlob(blob, name) })),
          );
        } catch (e: any) {
          setChildren(out, notice(e?.message ?? String(e), 'error'));
        } finally {
          progWrap.hidden = true;
        }
      }, 'Zipping…'),
  });

  const workspace = h(
    'div',
    { class: 'tk-col' },
    stats,
    panel({ title: 'Files in the archive', actions: [button('Clear', { variant: 'ghost', icon: 'trash', size: 'sm', onClick: () => setItems([]) })] }, list.el),
    panel('Options', h('div', { class: 'tk-options' }, field('ZIP file name', nameIn), field('Compression', comp), h('div', { class: 'tk-field is-check' }, keepTree))),
    h('div', { class: 'tk-row' }, createBtn),
    progWrap,
    out,
  );
  workspace.hidden = true;
  root.append(stack(drop, workspace, notice('ZIPs are built in your browser. Large files are streamed, so multi-gigabyte archives work (ZIP64 is used automatically above 4 GB). File names are stored as UTF-8.', 'info')));
};

export default mount;
