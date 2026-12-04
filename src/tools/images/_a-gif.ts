/**
 * Minimal animated GIF decoder (GIF87a/89a): LZW decoding, interlacing, transparency,
 * local/global palettes and frame disposal, producing fully composited frames.
 */

export interface GifFrame {
  /** Composited full-size RGBA frame. */
  data: Uint8ClampedArray;
  /** Frame rectangle and its own (un-composited) RGBA patch. */
  x: number;
  y: number;
  w: number;
  h: number;
  patch: Uint8ClampedArray;
  /** Delay in milliseconds (as stored; 0 means "as fast as possible"). */
  delay: number;
  disposal: number;
}
export interface GifInfo {
  width: number;
  height: number;
  /** 0 = loop forever, null = play once (no NETSCAPE block). */
  loop: number | null;
  frames: GifFrame[];
  comment?: string;
}

export function isGif(b: Uint8Array) {
  return b.length > 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38;
}

export function decodeGif(buf: ArrayBuffer, maxBytes = 900 * 1024 * 1024): GifInfo {
  const b = new Uint8Array(buf);
  if (!isGif(b)) throw new Error('This is not a GIF file.');
  let p = 6;
  const W = b[p] | (b[p + 1] << 8);
  const H = b[p + 2] | (b[p + 3] << 8);
  const packed = b[p + 4];
  const bgIndex = b[p + 5];
  p += 7;
  void bgIndex;
  if (!W || !H) throw new Error('Invalid GIF size.');
  let gct: Uint8Array | null = null;
  if (packed & 0x80) {
    const n = 3 * (1 << ((packed & 7) + 1));
    gct = b.subarray(p, p + n);
    p += n;
  }
  const frames: GifFrame[] = [];
  let loop: number | null = null;
  let comment = '';
  let gce = { delay: 0, disposal: 0, transparent: -1 };
  const canvas = new Uint8ClampedArray(W * H * 4);
  let total = 0;

  const readSubBlocks = (): Uint8Array => {
    const parts: Uint8Array[] = [];
    let len = 0;
    while (p < b.length) {
      const n = b[p++];
      if (!n) break;
      parts.push(b.subarray(p, p + n));
      len += n;
      p += n;
    }
    const out = new Uint8Array(len);
    let o = 0;
    for (const q of parts) {
      out.set(q, o);
      o += q.length;
    }
    return out;
  };

  while (p < b.length) {
    const block = b[p++];
    if (block === 0x3b) break; // trailer
    if (block === 0x21) {
      const label = b[p++];
      if (label === 0xf9) {
        const size = b[p];
        const pk = b[p + 1];
        gce = {
          disposal: (pk >> 2) & 7,
          delay: (b[p + 2] | (b[p + 3] << 8)) * 10,
          transparent: pk & 1 ? b[p + 4] : -1,
        };
        p += size + 1;
        readSubBlocks();
      } else if (label === 0xff) {
        const size = b[p];
        const id = String.fromCharCode(...b.subarray(p + 1, p + 1 + size));
        p += size + 1;
        const data = readSubBlocks();
        if ((id === 'NETSCAPE2.0' || id === 'ANIMEXTS1.0') && data[0] === 1) loop = data[1] | (data[2] << 8);
      } else if (label === 0xfe) {
        const data = readSubBlocks();
        comment += new TextDecoder().decode(data);
      } else {
        readSubBlocks();
      }
      continue;
    }
    if (block !== 0x2c) {
      // Unknown block: stop gracefully with what we have.
      break;
    }
    const fx = b[p] | (b[p + 1] << 8);
    const fy = b[p + 2] | (b[p + 3] << 8);
    const fw = b[p + 4] | (b[p + 5] << 8);
    const fh = b[p + 6] | (b[p + 7] << 8);
    const fpk = b[p + 8];
    p += 9;
    let pal = gct;
    if (fpk & 0x80) {
      const n = 3 * (1 << ((fpk & 7) + 1));
      pal = b.subarray(p, p + n);
      p += n;
    }
    const interlaced = !!(fpk & 0x40);
    const minCode = b[p++];
    const data = readSubBlocks();
    const pixels = lzw(minCode, data, fw * fh);
    const indices = interlaced ? deinterlace(pixels, fw, fh) : pixels;
    total += W * H * 4;
    if (total > maxBytes) throw new Error('This GIF is too large to unpack in the browser (too many big frames).');

    const prev = gce.disposal === 3 ? canvas.slice() : null;
    const patch = new Uint8ClampedArray(fw * fh * 4);
    const t = gce.transparent;
    for (let yy = 0; yy < fh; yy++) {
      const cy = fy + yy;
      for (let xx = 0; xx < fw; xx++) {
        const idx = indices[yy * fw + xx];
        const po = (yy * fw + xx) * 4;
        if (idx === t || !pal || idx * 3 + 2 >= pal.length) continue;
        patch[po] = pal[idx * 3];
        patch[po + 1] = pal[idx * 3 + 1];
        patch[po + 2] = pal[idx * 3 + 2];
        patch[po + 3] = 255;
        const cx = fx + xx;
        if (cx >= W || cy >= H) continue;
        const co = (cy * W + cx) * 4;
        canvas[co] = patch[po];
        canvas[co + 1] = patch[po + 1];
        canvas[co + 2] = patch[po + 2];
        canvas[co + 3] = 255;
      }
    }
    frames.push({ data: canvas.slice(), x: fx, y: fy, w: fw, h: fh, patch, delay: gce.delay, disposal: gce.disposal });
    if (gce.disposal === 2) {
      for (let yy = fy; yy < Math.min(H, fy + fh); yy++) canvas.fill(0, (yy * W + fx) * 4, (yy * W + Math.min(W, fx + fw)) * 4);
    } else if (gce.disposal === 3 && prev) {
      canvas.set(prev);
    }
    gce = { delay: 0, disposal: 0, transparent: -1 };
  }
  if (!frames.length) throw new Error('No frames were found in this GIF.');
  return { width: W, height: H, loop, frames, comment: comment || undefined };
}

function lzw(minCodeSize: number, data: Uint8Array, pixelCount: number): Uint8Array {
  const out = new Uint8Array(pixelCount);
  const MAX = 4096;
  const prefix = new Int16Array(MAX);
  const suffix = new Uint8Array(MAX);
  const stack = new Uint8Array(MAX + 1);
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  let codeSize = minCodeSize + 1;
  let codeMask = (1 << codeSize) - 1;
  let avail = clear + 2;
  let old = -1;
  let first = 0;
  let datum = 0;
  let bits = 0;
  let pi = 0;
  let op = 0;
  for (let i = 0; i < clear; i++) {
    prefix[i] = 0;
    suffix[i] = i;
  }
  while (op < pixelCount) {
    while (bits < codeSize) {
      if (pi >= data.length) return out; // truncated: keep what we have
      datum |= data[pi++] << bits;
      bits += 8;
    }
    const code = datum & codeMask;
    datum >>= codeSize;
    bits -= codeSize;
    if (code === clear) {
      codeSize = minCodeSize + 1;
      codeMask = (1 << codeSize) - 1;
      avail = clear + 2;
      old = -1;
      continue;
    }
    if (code === eoi) break;
    if (old === -1) {
      out[op++] = suffix[code];
      old = code;
      first = code;
      continue;
    }
    let inCode = code;
    let sp = 0;
    let c = code;
    if (code >= avail) {
      stack[sp++] = first;
      c = old;
    }
    while (c >= clear) {
      if (sp >= MAX) break;
      stack[sp++] = suffix[c];
      c = prefix[c];
    }
    first = suffix[c];
    stack[sp++] = first;
    if (avail < MAX) {
      prefix[avail] = old;
      suffix[avail] = first;
      avail++;
      if ((avail & codeMask) === 0 && avail < MAX) {
        codeSize++;
        codeMask += avail;
      }
    }
    old = inCode;
    while (sp > 0 && op < pixelCount) out[op++] = stack[--sp];
  }
  return out;
}

function deinterlace(px: Uint8Array, w: number, hh: number): Uint8Array {
  const out = new Uint8Array(px.length);
  const passes = [
    [0, 8],
    [4, 8],
    [2, 4],
    [1, 2],
  ];
  let row = 0;
  for (const [start, step] of passes) {
    for (let y = start; y < hh; y += step) {
      out.set(px.subarray(row * w, row * w + w), y * w);
      row++;
    }
  }
  return out;
}

/** Turn an RGBA buffer into a canvas. */
export function rgbaToCanvas(data: Uint8ClampedArray, w: number, hh: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = hh;
  const g = c.getContext('2d')!;
  const img = g.createImageData(w, hh);
  img.data.set(data);
  g.putImageData(img, 0, 0);
  return c;
}
