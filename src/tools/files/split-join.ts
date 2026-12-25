import type { ToolMount } from '../types';
import { h, stack, panel, dropzone, setChildren, notice, button, busy, icon, formatBytes, downloadBlob, progressBar, input, field, select, numberInput, checkbox, badge, readText, kv } from '../../lib/ui';
import { createZip } from './_zip';
import { sha256Hex } from './_hash';

const UNITS: Record<string, number> = { KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3 };

// ---------------------------------------------------------------------------
const splitter: ToolMount = (root, ctx) => {
  let file: File | null = null;
  const info = h('div');
  const mode = select([{ value: 'size', label: 'By part size' }, { value: 'count', label: 'Into a number of parts' }], { value: 'size', onChange: () => sync() });
  const size = numberInput({ value: 25, min: 1 });
  const unit = select(['KB', 'MB', 'GB'], { value: 'MB' });
  const preset = select(
    [
      { value: '', label: 'Presets…' },
      { value: '10 MB', label: '10 MB (old email limit)' },
      { value: '25 MB', label: '25 MB (Gmail attachment)' },
      { value: '100 MB', label: '100 MB (GitHub file limit)' },
      { value: '650 MB', label: '650 MB (CD)' },
      { value: '2000 MB', label: '2 GB (WhatsApp/Telegram)' },
      { value: '4095 MB', label: '4 GB − 1 MB (FAT32 limit)' },
    ],
    { value: '', onChange: (v) => { if (v) { const [n, u] = v.split(' '); size.value = n; unit.value = u; preset.value = ''; } } },
  );
  const count = numberInput({ value: 4, min: 2, max: 9999 });
  const checksum = checkbox('Also create a .sha256 checksum file (to verify after joining)', { checked: true });
  const sizeRow = h('div', { class: 'tk-options' }, field('Part size', size), field('Unit', unit), field(' ', preset));
  const countRow = h('div', { class: 'tk-options' }, field('Number of parts', count));
  const out = h('div', { class: 'tk-col' });
  const prog = progressBar();
  prog.hidden = true;
  function sync() {
    sizeRow.hidden = mode.value !== 'size';
    countRow.hidden = mode.value !== 'count';
  }
  sync();

  const go = button('Split file', {
    variant: 'primary',
    size: 'lg',
    icon: 'scissors',
    onClick: () =>
      busy(go, async () => {
        if (!file) return;
        setChildren(out);
        let partSize: number;
        if (mode.value === 'size') {
          partSize = Math.floor((Number(size.value) || 0) * UNITS[unit.value]);
          if (!(partSize >= 1)) return setChildren(out, notice('Enter a part size.', 'warn'));
        } else {
          const n = Math.floor(Number(count.value) || 0);
          if (!(n >= 2)) return setChildren(out, notice('Choose at least 2 parts.', 'warn'));
          partSize = Math.ceil(file.size / n);
        }
        const n = Math.ceil(file.size / partSize);
        if (n < 2) return setChildren(out, notice(`The file (${formatBytes(file.size)}) already fits in one part of ${formatBytes(partSize)}. Choose a smaller size.`, 'warn'));
        if (n > 10000) return setChildren(out, notice(`That would create ${n.toLocaleString('en-US')} parts. Choose a larger part size (max 10,000 parts).`, 'warn'));
        const digits = Math.max(3, String(n).length);
        const parts = Array.from({ length: n }, (_, i) => ({ name: `${file!.name}.${String(i + 1).padStart(digits, '0')}`, blob: file!.slice(i * partSize, Math.min(file!.size, (i + 1) * partSize)) as Blob }));
        let shaText = '';
        if (checksum.input.checked) {
          prog.hidden = false;
          const hsh = await sha256Hex(file, (f) => prog.set(f), ctx.signal);
          prog.hidden = true;
          shaText = `${hsh}  ${file.name}\n`;
          parts.push({ name: `${file.name}.sha256`, blob: new Blob([shaText], { type: 'text/plain' }) });
        }
        const zipBtn = button('Download all as ZIP', {
          variant: 'primary',
          icon: 'file-archive',
          onClick: (e) =>
            busy(e.currentTarget as HTMLButtonElement, async () => {
              prog.hidden = false;
              const z = await createZip(parts.map((p) => ({ name: p.name, data: p.blob })), { compression: 'store', onProgress: (d, t) => prog.set(t ? d / t : 1) });
              prog.hidden = true;
              downloadBlob(z, `${file!.name}-parts.zip`);
            }, 'Zipping…'),
        });
        const allBtn = button('Download each part', {
          icon: 'download',
          onClick: async () => {
            for (const p of parts) {
              downloadBlob(p.blob, p.name);
              await new Promise((r) => setTimeout(r, 300));
            }
          },
        });
        setChildren(
          out,
          notice(`Split into ${n} parts of up to ${formatBytes(partSize)}. Join them again with the File Joiner (or “copy /b” on Windows, “cat” on macOS/Linux).`, 'success'),
          shaText ? kv([['SHA-256 of the original', h('code', { style: 'font-family:var(--mono);font-size:.9rem;overflow-wrap:anywhere' }, shaText.split(' ')[0])]]) : null,
          h('div', { class: 'tk-row' }, zipBtn, allBtn),
          panel(
            `${parts.length} files`,
            h('div', { class: 'tk-files' }, parts.slice(0, 500).map((p) => h('div', { class: 'tk-file' }, icon('file'), h('span', { class: 'tk-file-name' }, p.name), h('span', { class: 'tk-file-size' }, formatBytes(p.blob.size)), button('', { size: 'sm', variant: 'ghost', icon: 'download', title: `Download ${p.name}`, onClick: () => downloadBlob(p.blob, p.name) })))),
          ),
          h('details', null, h('summary', { class: 'tk-hint', style: 'cursor:pointer' }, 'Join without this site'), h('pre', { class: 'tk-code' }, `Windows:  copy /b "${file.name}.${'0'.repeat(digits - 1)}1" + "${file.name}.${'0'.repeat(digits - 1)}2" + … "${file.name}"\nmacOS/Linux:  cat "${file.name}".${'?'.repeat(digits)} > "${file.name}"`)),
        );
      }, 'Splitting…'),
  });

  const workspace = h('div', { class: 'tk-col' }, info, panel('How to split', h('div', { class: 'tk-col' }, field('Split', mode), sizeRow, countRow, checksum)), h('div', { class: 'tk-row' }, go), prog, out);
  workspace.hidden = true;
  const drop = dropzone({
    accept: '*',
    ctx,
    label: 'Drop a large file to split it',
    hint: 'Parts are cut directly from the file — fast for any size · nothing is uploaded',
    onFiles: ([f]) => {
      file = f;
      drop.classList.add('compact');
      workspace.hidden = false;
      setChildren(out);
      setChildren(info, notice(`${f.name} · ${formatBytes(f.size)} (${f.size.toLocaleString('en-US')} bytes)`, 'info'));
    },
  });
  root.append(stack(drop, workspace));
};

// ---------------------------------------------------------------------------
const joiner: ToolMount = (root, ctx) => {
  let parts: File[] = [];
  let expected = '';
  const list = h('div', { class: 'tk-files' });
  const nameIn = input({ value: '', placeholder: 'joined-file' });
  const hashIn = input({ placeholder: 'Optional: expected SHA-256 (or drop the .sha256 file)', mono: true });
  const out = h('div', { class: 'tk-col' });
  const rarNote = h('div');
  const prog = progressBar();
  prog.hidden = true;

  const natural = (a: File, b: File) => a.name.localeCompare(b.name, undefined, { numeric: true });
  const guessName = (n: string) => n.replace(/\.(\d{1,5}|part\d+|p\d+)$/i, '').replace(/\.part\d+(\.[^.]+)$/i, '$1');
  /** RAR volumes each have their own header: glued together they do not open. */
  const isRar = (f: File) => /\.part\d+\.rar$|\.r\d\d$/i.test(f.name);

  function render() {
    setChildren(
      list,
      parts.map((f, i) =>
        h(
          'div',
          { class: 'tk-file' },
          h('span', { class: 'tk-hint', style: 'width:28px' }, String(i + 1)),
          h('span', { class: 'tk-file-name' }, f.name),
          h('span', { class: 'tk-file-size' }, formatBytes(f.size)),
          button('', { size: 'sm', variant: 'ghost', icon: 'arrow-up', title: 'Move up', disabled: i === 0, onClick: () => { [parts[i - 1], parts[i]] = [parts[i], parts[i - 1]]; render(); } }),
          button('', { size: 'sm', variant: 'ghost', icon: 'arrow-down', title: 'Move down', disabled: i === parts.length - 1, onClick: () => { [parts[i + 1], parts[i]] = [parts[i], parts[i + 1]]; render(); } }),
          button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => { parts.splice(i, 1); render(); } }),
        ),
      ),
    );
    workspace.hidden = !parts.length;
  }

  const go = button('Join files', {
    variant: 'primary',
    size: 'lg',
    icon: 'layers',
    onClick: () =>
      busy(go, async () => {
        setChildren(out);
        if (parts.length < 2) return setChildren(out, notice('Add at least two parts.', 'warn'));
        const joined = new Blob(parts);
        const name = nameIn.value.trim() || guessName(parts[0].name) || 'joined-file';
        const want = (hashIn.value.trim() || expected).toLowerCase().match(/[0-9a-f]{64}/)?.[0] ?? '';
        prog.hidden = false;
        let got = '';
        try {
          got = await sha256Hex(joined, (f) => prog.set(f), ctx.signal);
        } finally {
          prog.hidden = true;
        }
        const sizes = parts.map((p) => p.size);
        const oddSizes = sizes.slice(0, -1).some((s) => s !== sizes[0]) || sizes[sizes.length - 1] > sizes[0];
        setChildren(
          out,
          want
            ? got === want
              ? notice('Checksum verified: the joined file is identical to the original.', 'success')
              : notice('Checksum does NOT match: a part is missing, damaged or in the wrong order.', 'error')
            : notice(`Joined ${parts.length} parts (${formatBytes(joined.size)}).`, 'success'),
          oddSizes ? notice('The parts have different sizes (only the last part is usually smaller). Check the order and that no part is missing.', 'warn') : null,
          kv([
            ['Output', `${name} — ${formatBytes(joined.size)}`],
            ['SHA-256', h('code', { style: 'font-family:var(--mono);font-size:.9rem;overflow-wrap:anywhere' }, got)],
            ...(want ? [['Expected', h('span', null, h('code', { style: 'font-family:var(--mono);font-size:.9rem;overflow-wrap:anywhere' }, want), ' ', badge(got === want ? 'match' : 'mismatch', got === want ? 'ok' : 'bad'))] as [string, HTMLElement]] : []),
          ]),
          h('div', { class: 'tk-row' }, button(`Download ${name}`, { variant: 'primary', icon: 'download', onClick: () => downloadBlob(joined, name) })),
        );
      }, 'Joining…'),
  });

  const workspace = h(
    'div',
    { class: 'tk-col' },
    panel({ title: 'Parts (in order)', actions: [button('Sort by name', { size: 'sm', variant: 'ghost', onClick: () => { parts.sort(natural); render(); } }), button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { parts = []; expected = ''; render(); } })] }, list),
    panel('Output', h('div', { class: 'tk-col' }, field('File name', nameIn), field('Verify (optional)', hashIn))),
    h('div', { class: 'tk-row' }, go),
    prog,
    out,
  );
  workspace.hidden = true;
  const drop = dropzone({
    accept: '*',
    multiple: true,
    ctx,
    label: 'Drop all the parts (file.001, file.002, …)',
    hint: 'Add the .sha256 file too and the result is verified automatically · nothing is uploaded',
    onFiles: async (fs) => {
      const rar = fs.some(isRar);
      for (const f of fs.filter((x) => !isRar(x))) {
        if (/\.sha256$/i.test(f.name) && f.size < 10000) {
          const t = await readText(f);
          expected = t.match(/[0-9a-f]{64}/i)?.[0]?.toLowerCase() ?? '';
          if (expected) hashIn.value = expected;
          if (!nameIn.value) nameIn.value = f.name.replace(/\.sha256$/i, '');
        } else parts.push(f);
      }
      parts.sort(natural);
      if (!nameIn.value && parts[0]) nameIn.value = guessName(parts[0].name);
      drop.classList.toggle('compact', parts.length > 0);
      setChildren(out);
      setChildren(rarNote, rar ? notice('These are RAR volumes. They cannot be joined end to end: keep all of them in one folder and open the first one in a program that supports RAR.', 'warn') : null);
      render();
    },
  });
  root.append(stack(drop, rarNote, workspace, notice('Joining just concatenates the parts in order — no data is re-encoded, so it is instant even for gigabytes.', 'info')));
};

export default {
  'file-splitter': splitter,
  'file-joiner': joiner,
} satisfies Record<string, ToolMount>;
