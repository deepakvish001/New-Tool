/** Folder-aware file picker: drag & drop folders, pick files or a whole folder. Keeps relative paths. */
import { h, icon, button, toast } from '../../lib/ui';
import type { ToolContext } from '../types';

export interface PathFile {
  file: File;
  /** Relative path including the file name, e.g. "photos/2024/a.jpg". */
  path: string;
}

async function readAllEntries(dir: any): Promise<any[]> {
  const reader = dir.createReader();
  const out: any[] = [];
  for (;;) {
    const batch: any[] = await new Promise((res, rej) => reader.readEntries(res, rej));
    if (!batch.length) break;
    out.push(...batch);
  }
  return out;
}

async function walk(entry: any, out: PathFile[], onCount?: (n: number) => void): Promise<void> {
  if (entry.isFile) {
    const file: File = await new Promise((res, rej) => entry.file(res, rej));
    out.push({ file, path: String(entry.fullPath || file.name).replace(/^\/+/, '') });
    if (out.length % 200 === 0) onCount?.(out.length);
  } else if (entry.isDirectory) {
    for (const child of await readAllEntries(entry)) await walk(child, out, onCount);
  }
}

export async function filesFromDataTransfer(dt: DataTransfer, onCount?: (n: number) => void): Promise<PathFile[]> {
  const items = [...(dt.items ?? [])].filter((i) => i.kind === 'file');
  const entries = items.map((i) => (i as any).webkitGetAsEntry?.()).filter(Boolean);
  if (entries.length) {
    const out: PathFile[] = [];
    for (const e of entries) await walk(e, out, onCount);
    return out;
  }
  return [...(dt.files ?? [])].map((f) => ({ file: f, path: f.name }));
}

export function folderDrop(o: {
  onFiles: (files: PathFile[]) => void;
  ctx?: ToolContext;
  label?: string;
  hint?: string;
  files?: boolean;
  compact?: boolean;
}): HTMLElement {
  const fileInp = h('input', { type: 'file', multiple: true, style: 'display:none' });
  const dirInp = h('input', { type: 'file', multiple: true, webkitdirectory: true, style: 'display:none' });
  const status = h('div', { class: 'tk-drop-hint' }, o.hint ?? 'Drop a folder or files · nothing is uploaded');
  const deliver = (list: PathFile[]) => {
    if (!list.length) return toast('No files found', 'error');
    o.onFiles(list);
  };
  fileInp.addEventListener('change', () => {
    deliver([...(fileInp.files ?? [])].map((f) => ({ file: f, path: f.name })));
    fileInp.value = '';
  });
  dirInp.addEventListener('change', () => {
    deliver([...(dirInp.files ?? [])].map((f) => ({ file: f, path: (f as any).webkitRelativePath || f.name })));
    dirInp.value = '';
  });
  const el = h(
    'div',
    { class: 'tk-drop' + (o.compact ? ' compact' : ''), role: 'group', 'aria-label': o.label ?? 'Choose a folder' },
    h('div', { class: 'tk-drop-icon' }, icon('folder-open')),
    h(
      'div',
      { style: 'flex:1;min-width:0' },
      h('div', { class: 'tk-drop-title' }, o.label ?? 'Drop a folder here'),
      status,
      h(
        'div',
        { class: 'tk-row', style: 'margin-top:10px;justify-content:center' },
        button('Choose folder', { icon: 'folder-open', size: 'sm', variant: 'primary', onClick: (e) => { e.stopPropagation(); dirInp.click(); } }),
        o.files === false ? null : button('Choose files', { icon: 'file', size: 'sm', onClick: (e) => { e.stopPropagation(); fileInp.click(); } }),
      ),
    ),
    fileInp,
    dirInp,
  );
  el.addEventListener('dragover', (e) => {
    e.preventDefault();
    el.classList.add('dragover');
  });
  el.addEventListener('dragleave', () => el.classList.remove('dragover'));
  el.addEventListener('drop', async (e) => {
    e.preventDefault();
    el.classList.remove('dragover');
    if (!e.dataTransfer) return;
    const prev = status.textContent;
    status.textContent = 'Reading folder…';
    try {
      deliver(await filesFromDataTransfer(e.dataTransfer, (n) => (status.textContent = `Reading folder… ${n} files`)));
    } catch (err: any) {
      toast(`Could not read the dropped folder: ${err?.message ?? err}`, 'error');
    } finally {
      status.textContent = prev;
    }
  });
  if (o.ctx?.handoff.length) {
    const handed = o.ctx.handoff.splice(0);
    queueMicrotask(() => deliver(handed.map((f) => ({ file: f, path: f.name }))));
  }
  return el;
}

/** Top-level folder of a path list (if they all share one). */
export function commonRoot(paths: string[]): string {
  if (!paths.length) return '';
  const first = paths[0].split('/')[0];
  return paths.every((p) => p.includes('/') && p.split('/')[0] === first) ? first : '';
}
