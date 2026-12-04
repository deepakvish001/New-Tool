import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, notice, button, busy, dropzone, textarea, tabs, statGrid, previewBox, downloadBlob, canvasToBlob, baseName, formatBytes, copyButton } from '../../lib/ui';
import { passwordField } from './_ui';
import { enc, dec, encryptBytes, decryptBytes, WrongPasswordError, FormatError } from './_crypto';

const MAGIC = [0x54, 0x4e, 0x53, 0x47]; // "TNSG"
const HEADER = 9; // magic(4) + flags(1) + length(4)

async function loadPixels(file: Blob) {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  } catch {
    throw new Error('Could not read this image. Use a PNG, JPEG, WebP or BMP file.');
  }
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0);
  bmp.close();
  return { canvas: c, ctx: g, data: g.getImageData(0, 0, c.width, c.height) };
}

/** Indices of colour channels usable for hiding (R, G, B of fully opaque pixels). */
function slots(px: Uint8ClampedArray): Uint32Array {
  let n = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] === 255) n++;
  const out = new Uint32Array(n * 3);
  let k = 0;
  for (let i = 0; i < px.length; i += 4)
    if (px[i + 3] === 255) {
      out[k++] = i;
      out[k++] = i + 1;
      out[k++] = i + 2;
    }
  return out;
}

export function capacityBytes(px: Uint8ClampedArray) {
  return Math.max(0, Math.floor(slots(px).length / 8) - HEADER);
}

function embed(px: Uint8ClampedArray, payload: Uint8Array, encrypted: boolean) {
  const s = slots(px);
  const full = new Uint8Array(HEADER + payload.length);
  full.set(MAGIC, 0);
  full[4] = encrypted ? 1 : 0;
  new DataView(full.buffer).setUint32(5, payload.length);
  full.set(payload, HEADER);
  if (full.length * 8 > s.length) throw new Error(`The message is too large for this image (${formatBytes(full.length)} needed, ${formatBytes(Math.floor(s.length / 8))} available). Use a bigger image or a shorter message.`);
  let bit = 0;
  for (const byte of full)
    for (let b = 7; b >= 0; b--) {
      const idx = s[bit++];
      px[idx] = (px[idx] & 0xfe) | ((byte >> b) & 1);
    }
}

function extract(px: Uint8ClampedArray): { encrypted: boolean; payload: Uint8Array } {
  const s = slots(px);
  const readBytes = (start: number, n: number) => {
    const out = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      let v = 0;
      for (let b = 0; b < 8; b++) v = (v << 1) | (px[s[(start + i) * 8 + b]] & 1);
      out[i] = v;
    }
    return out;
  };
  if (s.length < HEADER * 8) throw new Error('No hidden message found (image too small).');
  const head = readBytes(0, HEADER);
  if (MAGIC.some((m, i) => head[i] !== m)) throw new Error('No hidden message found. The image may not contain one, or it was re-saved/compressed (for example by a chat app), which destroys hidden data.');
  const len = new DataView(head.buffer).getUint32(5);
  if (HEADER + len > s.length / 8) throw new Error('The hidden data is damaged (length is larger than the image).');
  return { encrypted: (head[4] & 1) === 1, payload: readBytes(HEADER, len) };
}

const mount: ToolMount = (root, ctx) => {
  // --- Hide ---
  let cover: Awaited<ReturnType<typeof loadPixels>> | null = null;
  let coverName = 'image';
  const msg = textarea({ rows: 6, placeholder: 'Secret message to hide', value: 'Meet me at the old library at 6 pm.' });
  const pw = passwordField({ label: 'Password (optional, encrypts the message with AES-256-GCM)', generate: true, autocomplete: 'new-password' });
  const capStats = statGrid();
  const hideOut = h('div', { class: 'tk-col' });
  const coverPrev = h('div');
  const updateCap = () => {
    if (!cover) return;
    const cap = capacityBytes(cover.data.data);
    const need = enc.encode(msg.value).length + (pw.value ? 80 : 0);
    capStats.update([
      { label: 'Image', value: `${cover.canvas.width} × ${cover.canvas.height}` },
      { label: 'Capacity', value: formatBytes(cap) },
      { label: 'Message', value: formatBytes(need), hint: need > cap ? 'Too large!' : `${Math.round((need / Math.max(1, cap)) * 100)}% used` },
    ]);
  };
  msg.addEventListener('input', updateCap);
  pw.input.addEventListener('input', updateCap);
  const hideDrop = dropzone({
    accept: 'image/*',
    ctx,
    label: 'Drop a cover image (PNG, JPEG, WebP)',
    hint: 'The result is always saved as PNG · stays on your device',
    onFiles: async ([f]) => {
      try {
        cover = await loadPixels(f);
        coverName = baseName(f.name);
        const prev = document.createElement('canvas');
        prev.width = cover.canvas.width;
        prev.height = cover.canvas.height;
        prev.getContext('2d')!.drawImage(cover.canvas, 0, 0);
        setChildren(coverPrev, previewBox(prev));
        hideDrop.classList.add('compact');
        hideWork.hidden = false;
        setChildren(hideOut);
        updateCap();
      } catch (e: any) {
        setChildren(hideOut, notice(e?.message ?? String(e), 'error'));
      }
    },
  });
  const hideBtn = button('Hide message & create PNG', {
    variant: 'primary',
    icon: 'eye-off',
    onClick: () =>
      busy(hideBtn, async () => {
        setChildren(hideOut);
        try {
          if (!cover) throw new Error('Choose a cover image first.');
          if (!msg.value) throw new Error('Type a message to hide.');
          let payload: Uint8Array = enc.encode(msg.value);
          const encrypted = !!pw.value;
          if (encrypted) payload = await encryptBytes(payload, pw.value);
          const copy = new ImageData(new Uint8ClampedArray(cover.data.data), cover.data.width, cover.data.height);
          embed(copy.data, payload, encrypted);
          const c = document.createElement('canvas');
          c.width = copy.width;
          c.height = copy.height;
          c.getContext('2d')!.putImageData(copy, 0, 0);
          const blob = await canvasToBlob(c, 'image/png');
          // Verify round trip before offering the file.
          const check = await loadPixels(blob);
          const back = extract(check.data.data);
          if (back.payload.length !== payload.length) throw new Error('Verification failed: the browser altered the pixels. Try another image.');
          const name = `${coverName}-hidden.png`;
          setChildren(
            hideOut,
            notice(`Message hidden${encrypted ? ' and encrypted' : ''}. The image looks the same but carries your message. Share the PNG file as a document — apps that recompress images (WhatsApp, Instagram, Facebook) destroy the hidden data.`, 'success'),
            h('div', { class: 'tk-row' }, button(`Download ${name}`, { variant: 'primary', icon: 'download', onClick: () => downloadBlob(blob, name) }), h('span', { class: 'tk-hint' }, formatBytes(blob.size))),
          );
        } catch (e: any) {
          setChildren(hideOut, notice(e?.message ?? String(e), 'error'));
        }
      }, 'Hiding…'),
  });
  const hideWork = h('div', { class: 'tk-side' }, h('div', { class: 'tk-col' }, coverPrev, capStats), h('div', { class: 'tk-col' }, panel('Message', msg), panel(null, pw.el), h('div', { class: 'tk-row' }, hideBtn), hideOut));
  hideWork.hidden = true;
  const hidePane = h('div', { class: 'tk-col' }, hideDrop, hideWork);

  // --- Reveal ---
  let stego: File | null = null;
  const rpw = passwordField({ label: 'Password (if the message was encrypted)', autocomplete: 'current-password' });
  const revealOut = h('div', { class: 'tk-col' });
  const revealBtn = button('Reveal message', {
    variant: 'primary',
    icon: 'eye',
    onClick: () =>
      busy(revealBtn, async () => {
        setChildren(revealOut);
        try {
          if (!stego) throw new Error('Choose an image first.');
          const { data } = await loadPixels(stego);
          const r = extract(data.data);
          let bytes = r.payload;
          if (r.encrypted) {
            if (!rpw.value) throw new Error('This message is encrypted. Enter the password.');
            try {
              bytes = await decryptBytes(bytes, rpw.value);
            } catch (e) {
              if (e instanceof WrongPasswordError || e instanceof FormatError) throw new Error('Wrong password, or the hidden data is damaged.');
              throw e;
            }
          }
          const text = dec.decode(bytes);
          const ta = textarea({ rows: 6, readonly: true, value: text, attrs: { 'data-testid': 'stego-revealed' } });
          setChildren(revealOut, notice(r.encrypted ? 'Found an encrypted message and decrypted it.' : 'Found a hidden message.', 'success'), panel({ title: 'Hidden message', actions: [copyButton(() => text)] }, ta));
        } catch (e: any) {
          setChildren(revealOut, notice(e?.message ?? String(e), 'error'));
        }
      }, 'Reading…'),
  });
  const revealName = h('div', { class: 'tk-hint' });
  const revealDrop = dropzone({
    accept: 'image/png,image/*',
    label: 'Drop the PNG that contains a message',
    onFiles: ([f]) => {
      stego = f;
      revealName.textContent = `${f.name} (${formatBytes(f.size)})`;
      revealDrop.classList.add('compact');
      setChildren(revealOut);
    },
  });
  const revealPane = h('div', { class: 'tk-col' }, revealDrop, revealName, panel(null, rpw.el), h('div', { class: 'tk-row' }, revealBtn), revealOut);
  revealPane.hidden = true;

  const t = tabs(
    [
      { id: 'hide', label: 'Hide a message' },
      { id: 'reveal', label: 'Reveal a message' },
    ],
    { onChange: (id) => { hidePane.hidden = id !== 'hide'; revealPane.hidden = id !== 'reveal'; } },
  );
  root.append(
    stack(
      t,
      hidePane,
      revealPane,
      notice('Steganography hides data in the least significant bit of each colour value, invisible to the eye. Without a password anyone using a similar tool can read it, so add a password for real secrets. Everything runs in your browser.', 'info'),
    ),
  );
};

export default mount;
