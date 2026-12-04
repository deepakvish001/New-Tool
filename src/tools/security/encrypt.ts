import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  dropzone,
  setChildren,
  notice,
  button,
  busy,
  progressBar,
  formatBytes,
  icon,
  downloadBlob,
  downloadZip,
  textarea,
  copyButton,
  downloadButton,
  numberInput,
  field,
  readText,
} from '../../lib/ui';
import { passwordField } from './_ui';
import { encryptBlob, decryptBlob, toBase64, fromBase64, enc, dec, DEFAULT_ITERATIONS, MIN_ITERATIONS, WrongPasswordError, FormatError } from './_crypto';

function formatDetails(): HTMLElement {
  return h(
    'details',
    { class: 'tk-panel' },
    h('summary', { style: 'cursor:pointer;font-weight:650' }, 'How the encryption works (file format)'),
    h(
      'div',
      { style: 'font-size:.88rem;color:var(--text-2);line-height:1.6;margin-top:10px' },
      h('p', { style: 'margin:0 0 8px' }, 'Your password is stretched into a 256-bit key with PBKDF2-HMAC-SHA256 (600,000 iterations by default) and a random 16-byte salt. The data is encrypted with AES-256-GCM in 1 MiB chunks, each with its own nonce and authentication tag, so any change, truncation or wrong password is detected. Everything happens in your browser with the Web Crypto API.'),
      h(
        'pre',
        { class: 'tk-code', style: 'font-size:.78rem' },
        [
          'offset  size  field',
          '0       5     magic "TNENC"',
          '5       1     version = 1',
          '6       1     KDF = 1 (PBKDF2-HMAC-SHA256)',
          '7       4     iterations (uint32 BE)',
          '11      1     salt length S (16)',
          '12      S     salt',
          '12+S    1     cipher = 1 (AES-256-GCM, chunked)',
          '13+S    4     chunk size (uint32 BE, 1 MiB)',
          '17+S    7     nonce prefix',
          '24+S    ...   chunks: ciphertext + 16-byte GCM tag',
          '',
          'chunk IV  = nonce prefix (7) || chunk index uint32 BE (4) || last flag (1)',
          'chunk AAD = the header bytes above',
        ].join('\n'),
      ),
      h('p', { style: 'margin:8px 0 0' }, 'Encrypted text is the same format, Base64-encoded. There is no password recovery: if you lose the password, the data cannot be decrypted by anyone.'),
    ),
  );
}

function niceError(e: any): string {
  if (e instanceof WrongPasswordError || e instanceof FormatError) return e.message;
  return e?.message ?? String(e);
}

// ---------------------------------------------------------------------------
function fileCrypt(mode: 'encrypt' | 'decrypt'): ToolMount {
  return (root, ctx) => {
    let files: File[] = [];
    const list = h('div', { class: 'tk-files' });
    const out = h('div', { class: 'tk-col' });
    const prog = progressBar();
    const progLabel = h('div', { class: 'tk-hint' });
    const progWrap = h('div', { class: 'tk-col', style: 'gap:6px' }, prog, progLabel);
    progWrap.hidden = true;
    const pw = passwordField({ label: mode === 'encrypt' ? 'Password' : 'Password used to encrypt', strength: mode === 'encrypt', generate: mode === 'encrypt', autocomplete: mode === 'encrypt' ? 'new-password' : 'current-password' });
    const pw2 = mode === 'encrypt' ? passwordField({ label: 'Repeat password', autocomplete: 'new-password' }) : null;
    const iters = numberInput({ value: DEFAULT_ITERATIONS, min: MIN_ITERATIONS, step: 10000 });
    const adv = h('details', null, h('summary', { class: 'tk-hint', style: 'cursor:pointer' }, 'Advanced'), h('div', { style: 'margin-top:8px' }, field('PBKDF2 iterations (min 310,000)', iters, 'More iterations = slower to guess, slower to open.')));
    const drop = dropzone({
      accept: '*',
      multiple: true,
      ctx,
      label: mode === 'encrypt' ? 'Drop files to encrypt, or click to choose' : 'Drop .enc files to decrypt, or click to choose',
      hint: 'Files never leave your device · any size',
      onFiles: (f) => setFiles([...files, ...f]),
    });
    const runBtn = button(mode === 'encrypt' ? 'Encrypt' : 'Decrypt', { variant: 'primary', icon: mode === 'encrypt' ? 'lock' : 'lock-open', size: 'lg', onClick: () => busy(runBtn, run, mode === 'encrypt' ? 'Encrypting…' : 'Decrypting…') });

    function setFiles(f: File[]) {
      files = f;
      setChildren(
        list,
        files.map((file, i) =>
          h('div', { class: 'tk-file' }, icon('file'), h('span', { class: 'tk-file-name' }, file.name), h('span', { class: 'tk-file-size' }, formatBytes(file.size)), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => setFiles(files.filter((_, j) => j !== i)) })),
        ),
      );
      workspace.hidden = !files.length;
      drop.classList.toggle('compact', files.length > 0);
      setChildren(out);
    }

    async function run() {
      setChildren(out);
      if (!files.length) return;
      if (!pw.value) return setChildren(out, notice('Enter a password.', 'warn'));
      if (pw2 && pw.value !== pw2.value) return setChildren(out, notice('The two passwords do not match.', 'warn'));
      const iterations = Math.max(MIN_ITERATIONS, Math.floor(Number(iters.value) || DEFAULT_ITERATIONS));
      progWrap.hidden = false;
      const results: { name: string; blob: Blob }[] = [];
      const errors: string[] = [];
      try {
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          const onProgress = (fr: number, label?: string) => {
            prog.set((i + fr) / files.length);
            progLabel.textContent = `${f.name}: ${label ?? ''}`;
          };
          try {
            if (mode === 'encrypt') {
              const blob = await encryptBlob(f, pw.value, { iterations, onProgress, signal: ctx.signal });
              results.push({ name: f.name + '.enc', blob });
            } else {
              const blob = await decryptBlob(f, pw.value, { onProgress, signal: ctx.signal });
              const name = /\.enc$/i.test(f.name) ? f.name.replace(/\.enc$/i, '') : f.name + '.decrypted';
              results.push({ name, blob });
            }
          } catch (e: any) {
            errors.push(`${f.name}: ${niceError(e)}`);
          }
        }
      } finally {
        progWrap.hidden = true;
      }
      const parts: HTMLElement[] = [];
      if (errors.length) parts.push(notice(h('div', null, errors.map((e) => h('div', null, e))), 'error'));
      if (results.length) {
        parts.push(
          notice(mode === 'encrypt' ? `Encrypted ${results.length} file${results.length > 1 ? 's' : ''}. Keep your password safe — it cannot be recovered.` : `Decrypted ${results.length} file${results.length > 1 ? 's' : ''} successfully. Integrity verified.`, 'success'),
          panel(
            results.length > 1 ? `${results.length} files ready` : 'Your file is ready',
            h('div', { class: 'tk-files' }, results.map((r) =>
              h('div', { class: 'tk-file' }, icon(mode === 'encrypt' ? 'lock' : 'file'), h('span', { class: 'tk-file-name' }, r.name), h('span', { class: 'tk-file-size' }, formatBytes(r.blob.size)), button('Download', { size: 'sm', icon: 'download', variant: results.length === 1 ? 'primary' : 'secondary', onClick: () => downloadBlob(r.blob, r.name) })),
            )),
            results.length > 1 ? h('div', { class: 'tk-row', style: 'margin-top:10px' }, button('Download all (ZIP)', { icon: 'file-archive', variant: 'primary', onClick: (e) => busy(e.currentTarget as HTMLButtonElement, () => downloadZip(results.map((r) => ({ name: r.name, data: r.blob })), mode === 'encrypt' ? 'encrypted.zip' : 'decrypted.zip')) })) : null,
          ),
        );
      }
      setChildren(out, parts);
    }

    const workspace = h(
      'div',
      { class: 'tk-col' },
      panel({ title: 'Files', actions: [button('Clear', { variant: 'ghost', icon: 'trash', onClick: () => setFiles([]) })] }, list),
      panel(mode === 'encrypt' ? 'Choose a password' : 'Enter the password', h('div', { class: 'tk-col' }, pw.el, pw2?.el ?? null, mode === 'encrypt' ? adv : null)),
      h('div', { class: 'tk-row' }, runBtn),
      progWrap,
      out,
    );
    workspace.hidden = true;
    pw.input.addEventListener('keydown', (e) => e.key === 'Enter' && runBtn.click());
    root.append(
      stack(
        drop,
        workspace,
        mode === 'encrypt'
          ? notice('Files are encrypted on your device with AES-256-GCM. Use a long, unique password: anyone with the .enc file can try to guess it offline.', 'info')
          : notice('Only files encrypted with ToolNest’s Encrypt File tool (or the same TNENC format) can be decrypted here.', 'info'),
        formatDetails(),
      ),
    );
  };
}

// ---------------------------------------------------------------------------
function textCrypt(mode: 'encrypt' | 'decrypt'): ToolMount {
  return (root) => {
    const inp = textarea({ rows: 9, placeholder: mode === 'encrypt' ? 'Type or paste the secret text to encrypt' : 'Paste the encrypted text (Base64, starts with “VE5FTk”)', mono: mode === 'decrypt' });
    const outTa = textarea({ rows: 9, readonly: true, mono: mode === 'encrypt', placeholder: mode === 'encrypt' ? 'Encrypted Base64 appears here' : 'Decrypted text appears here' });
    const pw = passwordField({ label: 'Password', strength: mode === 'encrypt', generate: mode === 'encrypt', autocomplete: mode === 'encrypt' ? 'new-password' : 'current-password' });
    const msg = h('div');
    const fileInp = h('input', { type: 'file', accept: '.txt,text/plain', style: 'display:none' });
    fileInp.addEventListener('change', async () => {
      const f = fileInp.files?.[0];
      if (f) inp.value = await readText(f);
      fileInp.value = '';
    });
    const runBtn = button(mode === 'encrypt' ? 'Encrypt text' : 'Decrypt text', {
      variant: 'primary',
      icon: mode === 'encrypt' ? 'lock' : 'lock-open',
      onClick: () =>
        busy(runBtn, async () => {
          setChildren(msg);
          outTa.value = '';
          try {
            if (!inp.value) throw new Error(mode === 'encrypt' ? 'Enter some text to encrypt.' : 'Paste the encrypted text.');
            if (!pw.value) throw new Error('Enter a password.');
            if (mode === 'encrypt') {
              const blob = await encryptBlob(new Blob([enc.encode(inp.value) as BlobPart]), pw.value);
              outTa.value = toBase64(new Uint8Array(await blob.arrayBuffer()));
              setChildren(msg, notice('Encrypted. Share the text and the password through different channels.', 'success'));
            } else {
              let bytes: Uint8Array;
              try {
                bytes = fromBase64(inp.value.trim());
              } catch {
                throw new FormatError('That is not valid Base64 text. Paste the whole encrypted text exactly as it was produced.');
              }
              const blob = await decryptBlob(new Blob([bytes as BlobPart]), pw.value);
              outTa.value = dec.decode(new Uint8Array(await blob.arrayBuffer()));
              setChildren(msg, notice('Decrypted and integrity-checked.', 'success'));
            }
          } catch (e: any) {
            setChildren(msg, notice(niceError(e), 'error'));
          }
        }, mode === 'encrypt' ? 'Encrypting…' : 'Decrypting…'),
    });
    pw.input.addEventListener('keydown', (e) => e.key === 'Enter' && runBtn.click());
    root.append(
      stack(
        h(
          'div',
          { class: 'tk-grid-2' },
          panel({ title: mode === 'encrypt' ? 'Text to encrypt' : 'Encrypted text', actions: [fileInp, button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fileInp.click() })] }, inp),
          panel({ title: mode === 'encrypt' ? 'Encrypted (Base64)' : 'Decrypted text', actions: [copyButton(() => outTa.value), downloadButton('Download', () => outTa.value, mode === 'encrypt' ? 'encrypted.txt' : 'decrypted.txt')] }, outTa),
        ),
        panel(null, h('div', { class: 'tk-col' }, pw.el, h('div', { class: 'tk-row' }, runBtn), msg)),
        formatDetails(),
      ),
    );
  };
}

export default {
  'encrypt-file': fileCrypt('encrypt'),
  'decrypt-file': fileCrypt('decrypt'),
  'encrypt-text': textCrypt('encrypt'),
  'decrypt-text': textCrypt('decrypt'),
} satisfies Record<string, ToolMount>;
