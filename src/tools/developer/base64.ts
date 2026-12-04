// Base64 encoder / decoder (text and files, data URLs, URL-safe variant, binary detection).
import { tools } from '../../lib/factories';
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  textarea,
  segmented,
  checkbox,
  input,
  button,
  dropzone,
  copyButton,
  downloadButton,
  downloadBlob,
  statGrid,
  notice,
  setChildren,
  formatBytes,
  baseName,
  previewBox,
  debounce,
  field,
  readText,
  toast,
} from '../../lib/ui';
import { utf8, bytesToBase64, base64ToBytes, sniffBytes, looksLikeText, utf8Decode, toHex, ensureStyles } from './_dev';

function wrap76(s: string) {
  return s.replace(/(.{76})(?=.)/g, '$1\n');
}

function makeTool(defaultMode: 'encode' | 'decode'): ToolMount {
  return (root, ctx) => {
    ensureStyles();
    const mode = segmented(
      [
        { value: 'encode', label: 'Encode to Base64' },
        { value: 'decode', label: 'Decode Base64' },
      ],
      { value: defaultMode, onChange: () => render() },
    );

    // ---- Encode ---------------------------------------------------------
    const source = segmented(
      [
        { value: 'text', label: 'Text' },
        { value: 'file', label: 'File' },
      ],
      { value: 'text', onChange: () => render() },
    );
    const urlSafe = checkbox('URL-safe (- and _ instead of + and /)', { onChange: () => encode() });
    const noPad = checkbox('Remove padding (=)', { onChange: () => encode() });
    const mime76 = checkbox('Wrap lines at 76 characters (MIME)', { onChange: () => encode() });
    const asDataUrl = checkbox('Output as data URL', { onChange: () => encode() });
    const mimeInput = input({ value: 'text/plain;charset=utf-8', mono: true, onInput: () => encode() });
    const mimeField = field('Data URL MIME type', mimeInput);
    const encIn = textarea({ rows: 10, placeholder: 'Type or paste text to encode', value: 'Hello, ToolNest! Ünïcödé text works too: ✓ 😀' });
    const encOut = textarea({ rows: 10, readonly: true, mono: true, placeholder: 'Base64 appears here' });
    const encStats = statGrid();
    let fileBytes: Uint8Array | null = null;
    let fileName = '';
    let fileType = '';
    const fileInfo = h('div', { class: 'tk-col' });
    const drop = dropzone({
      accept: '*',
      ctx: defaultMode === 'encode' ? ctx : undefined,
      label: 'Drop a file to encode, or click to choose',
      hint: 'Any file type · Stays on your device',
      onFiles: async ([f]) => {
        fileBytes = new Uint8Array(await f.arrayBuffer());
        fileName = f.name;
        fileType = f.type || sniffBytes(fileBytes)?.mime || 'application/octet-stream';
        mimeInput.value = fileType;
        source.value = 'file';
        render();
      },
    });
    encIn.addEventListener('input', debounce(() => encode(), 60));

    function encode() {
      const isFile = source.value === 'file';
      const bytes = isFile ? fileBytes : utf8(encIn.value);
      mimeField.hidden = !asDataUrl.input.checked;
      if (!bytes) {
        encOut.value = '';
        encStats.update([]);
        return;
      }
      let b64 = bytesToBase64(bytes, urlSafe.input.checked, !noPad.input.checked);
      if (asDataUrl.input.checked) b64 = `data:${mimeInput.value.trim() || 'application/octet-stream'};base64,${bytesToBase64(bytes)}`;
      else if (mime76.input.checked) b64 = wrap76(b64);
      encOut.value = b64;
      encStats.update([
        { label: 'Input size', value: formatBytes(bytes.length) },
        { label: 'Base64 length', value: b64.length.toLocaleString('en-US') + ' chars' },
        { label: 'Overhead', value: bytes.length ? `+${Math.round((b64.length / bytes.length - 1) * 100)}%` : '—' },
      ]);
      if (isFile && fileBytes) {
        const isImg = fileType.startsWith('image/');
        setChildren(
          fileInfo,
          h('div', { class: 'dv-flex' }, h('strong', null, fileName), h('span', { class: 'tk-hint' }, `${formatBytes(fileBytes.length)} · ${fileType}`)),
          isImg ? previewBox(h('img', { src: `data:${fileType};base64,${bytesToBase64(fileBytes)}`, alt: fileName, style: 'max-height:200px' })) : null,
        );
      }
    }

    const encodePanel = h(
      'div',
      { class: 'tk-col' },
      panel(
        'Options',
        h('div', { class: 'dv-flex', style: 'gap:18px' }, source, urlSafe, noPad, mime76, asDataUrl),
        h('div', { style: 'margin-top:10px;max-width:420px' }, mimeField),
      ),
      h(
        'div',
        { class: 'tk-grid-2' },
        h('div', { class: 'tk-col' },
          h('div', { 'data-src': 'text' }, panel({ title: 'Text', actions: [button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => { encIn.value = ''; encode(); } })] }, encIn)),
          h('div', { 'data-src': 'file', class: 'tk-col' }, drop, fileInfo),
        ),
        panel(
          {
            title: 'Base64',
            actions: [
              copyButton(() => encOut.value),
              downloadButton('Download', () => encOut.value, () => (fileName ? `${fileName}.b64.txt` : 'base64.txt')),
            ],
          },
          encOut,
          h('div', { style: 'margin-top:10px' }, encStats),
        ),
      ),
    );

    // ---- Decode ---------------------------------------------------------
    const decIn = textarea({ rows: 10, mono: true, placeholder: 'Paste Base64 or a data: URL', value: 'SGVsbG8sIFRvb2xOZXN0ISDDnG7Dr2PDtmTDqSB0ZXh0IHdvcmtzIHRvbzog4pyTIPCfmIA=' });
    const decOut = h('div', { class: 'tk-col' });
    const decErr = h('div');
    const showAs = segmented(
      [
        { value: 'auto', label: 'Auto' },
        { value: 'text', label: 'Text' },
        { value: 'hex', label: 'Hex' },
      ],
      { value: 'auto', onChange: () => decode() },
    );
    const fileIn = h('input', { type: 'file', style: 'display:none', accept: '.txt,.b64,.base64,text/*' });
    fileIn.addEventListener('change', async () => {
      const f = fileIn.files?.[0];
      if (f) {
        decIn.value = await readText(f);
        decode();
      }
      fileIn.value = '';
    });
    decIn.addEventListener('input', debounce(() => decode(), 80));

    let objectUrls: string[] = [];
    const objUrl = (b: Blob) => {
      const u = URL.createObjectURL(b);
      objectUrls.push(u);
      return u;
    };
    function decode() {
      objectUrls.forEach((u) => URL.revokeObjectURL(u));
      objectUrls = [];
      setChildren(decErr);
      let raw = decIn.value.trim();
      if (!raw) {
        setChildren(decOut, h('div', { class: 'tk-hint' }, 'Decoded result appears here.'));
        return;
      }
      let declaredMime = '';
      const m = /^data:([^,]*?),/i.exec(raw);
      if (m) {
        const meta = m[1];
        declaredMime = meta.replace(/;base64$/i, '').split(';')[0] || 'text/plain';
        if (!/;base64$/i.test(meta)) {
          // Percent-encoded data URL (not Base64).
          try {
            const text = decodeURIComponent(raw.slice(m[0].length));
            raw = bytesToBase64(utf8(text));
          } catch {
            setChildren(decErr, notice('This data URL is not Base64 and could not be percent-decoded.', 'error'));
            return;
          }
        } else raw = raw.slice(m[0].length);
      }
      let bytes: Uint8Array;
      try {
        bytes = base64ToBytes(raw);
      } catch (e: any) {
        setChildren(decErr, notice(e.message, 'error'));
        setChildren(decOut);
        return;
      }
      const sniff = sniffBytes(bytes);
      const isText = looksLikeText(bytes);
      const kind = showAs.value === 'auto' ? (isText && (!sniff || sniff.mime.startsWith('text/') || ['application/json', 'application/xml', 'image/svg+xml'].includes(sniff.mime)) ? 'text' : 'binary') : showAs.value;
      const mime = declaredMime || sniff?.mime || (isText ? 'text/plain' : 'application/octet-stream');
      const ext = sniff?.ext ?? (isText ? 'txt' : 'bin');
      const name = `decoded.${ext}`;
      const blob = new Blob([bytes as BlobPart], { type: mime });
      const stats = statGrid([
        { label: 'Decoded size', value: formatBytes(bytes.length) },
        { label: 'Detected type', value: sniff?.label ?? (isText ? 'Text' : 'Binary data') },
        { label: 'MIME', value: mime },
      ]);
      const dl = button(`Download ${name}`, { variant: 'primary', icon: 'download', size: 'sm', onClick: () => downloadBlob(blob, name) });
      const parts: HTMLElement[] = [stats];
      if (kind === 'text') {
        const ta = textarea({ rows: 10, readonly: true, value: utf8Decode(bytes) });
        parts.push(panel({ title: 'Text (UTF-8)', actions: [copyButton(() => ta.value), dl] }, ta));
      } else if (kind === 'hex') {
        const shown = bytes.subarray(0, 64 * 1024);
        const lines: string[] = [];
        for (let i = 0; i < shown.length; i += 16) {
          const row = shown.subarray(i, i + 16);
          const asc = [...row].map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
          lines.push(`${i.toString(16).padStart(8, '0')}  ${toHex(row, ' ').padEnd(47)}  ${asc}`);
        }
        const ta = textarea({ rows: 12, readonly: true, mono: true, value: lines.join('\n') + (bytes.length > shown.length ? `\n… ${formatBytes(bytes.length - shown.length)} more` : ''), wrap: false });
        parts.push(panel({ title: 'Hex dump', actions: [copyButton(() => toHex(bytes, ' ')), dl] }, ta));
      } else {
        const preview =
          mime.startsWith('image/') ? previewBox(h('img', { src: objUrl(blob), alt: 'Decoded image', style: 'max-height:320px' }))
          : mime.startsWith('audio/') ? h('audio', { controls: true, src: objUrl(blob), style: 'width:100%' })
          : mime.startsWith('video/') ? h('video', { controls: true, src: objUrl(blob), style: 'max-width:100%;max-height:320px' })
          : null;
        parts.push(
          panel(
            { title: 'Binary file', actions: [dl] },
            preview ?? notice(`This looks like ${sniff ? 'a ' + sniff.label : 'binary data'}. Download it to open it, or view it as hex.`, 'info'),
          ),
        );
      }
      setChildren(decOut, parts);
    }

    const decodePanel = h(
      'div',
      { class: 'tk-col' },
      panel(
        {
          title: 'Base64 input',
          actions: [
            fileIn,
            button('Open file', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fileIn.click() }),
            button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => { decIn.value = ''; decode(); } }),
          ],
        },
        decIn,
        h('div', { class: 'dv-flex', style: 'margin-top:10px' }, h('span', { class: 'tk-hint' }, 'Show result as'), showAs, h('span', { class: 'tk-hint' }, 'Accepts standard, URL-safe, unpadded Base64 and data: URLs.')),
      ),
      decErr,
      decOut,
    );

    const swapBtn = button('Use result as input', {
      size: 'sm',
      variant: 'ghost',
      icon: 'arrow-left-right',
      onClick: () => {
        if (mode.value === 'encode') {
          decIn.value = encOut.value;
          mode.value = 'decode';
        } else {
          const ta = decOut.querySelector('textarea');
          if (!ta || ta.value.startsWith('00000000  ')) return toast('Only text results can be swapped', 'error');
          encIn.value = ta.value;
          source.value = 'text';
          mode.value = 'encode';
        }
        render();
      },
    });

    function render() {
      const enc = mode.value === 'encode';
      encodePanel.hidden = !enc;
      decodePanel.hidden = enc;
      encodePanel.querySelectorAll<HTMLElement>('[data-src]').forEach((el) => (el.hidden = el.dataset.src !== source.value));
      if (enc) encode();
      else decode();
    }

    root.append(stack(h('div', { class: 'dv-flex', style: 'justify-content:space-between' }, mode, swapBtn), encodePanel, decodePanel));
    if (defaultMode === 'decode' && ctx.handoff.length) {
      const f = ctx.handoff.splice(0)[0];
      readText(f).then((t) => {
        decIn.value = t;
        decode();
      });
    }
    render();
    void baseName;
  };
}

export default tools({
  base64: makeTool('encode'),
  'base64-decode': makeTool('decode'),
});
