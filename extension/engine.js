// Turns one picture into the size and format asked for. Everything runs in this browser.
export const TYPES = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
export const EXT = { jpeg: 'jpg', png: 'png', webp: 'webp' };

// The result is read back many times while the right quality is searched: keep it in ordinary memory.
const CPU = { willReadFrequently: true };

/** Decodes a picture file; pictures the fast way cannot read (SVG) go through an <img>. */
export async function decode(blob) {
  try {
    return await createImageBitmap(blob);
  } catch {
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const w = img.naturalWidth || 1024;
      const h = img.naturalHeight || 1024;
      const c = new OffscreenCanvas(w, h);
      c.getContext('2d', CPU).drawImage(img, 0, 0, w, h);
      return c.transferToImageBitmap();
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

const draw = (src, sx, sy, sw, sh, w, h) => {
  const c = new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  const x = c.getContext('2d', CPU);
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c;
};
/** Halves step by step, so small results stay sharp instead of jagged. */
function scale(src, w, h) {
  let cur = src;
  while (cur.width / 2 > w && cur.height / 2 > h) cur = draw(cur, 0, 0, cur.width, cur.height, cur.width / 2, cur.height / 2);
  return cur.width === Math.round(w) && cur.height === Math.round(h) && cur !== src ? cur : draw(cur, 0, 0, cur.width, cur.height, w, h);
}

function sized(img, s) {
  if (s.dims === 'max' && s.max > 0 && Math.max(img.width, img.height) > s.max) {
    const k = s.max / Math.max(img.width, img.height);
    return scale(img, img.width * k, img.height * k);
  }
  if (s.dims === 'exact' && s.w > 0 && s.h > 0) {
    // Fill the box and cut what sticks out, evenly on both sides.
    const k = Math.max(s.w / img.width, s.h / img.height);
    const sw = s.w / k;
    const sh = s.h / k;
    return scale(draw(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, sw, sh), s.w, s.h);
  }
  return draw(img, 0, 0, img.width, img.height, img.width, img.height);
}

function encode(c, fmt, q) {
  let out = c;
  if (fmt === 'jpeg') {
    // JPG has no see-through parts: put the picture on white.
    out = new OffscreenCanvas(c.width, c.height);
    const x = out.getContext('2d', CPU);
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(c, 0, 0);
  }
  return out.convertToBlob({ type: TYPES[fmt], quality: q });
}

/**
 * s: { fmt: 'jpeg' | 'png' | 'webp', kb: number (0 = no limit), dims: 'keep' | 'max' | 'exact', max, w, h }
 * Returns { blob, width, height, fits }.
 */
export async function convert(img, s) {
  let c = sized(img, s);
  const done = (blob, canvas, fits = true) => ({ blob, width: canvas.width, height: canvas.height, fits });
  if (!s.kb) return done(await encode(c, s.fmt, 0.92), c);
  const target = s.kb * 1024;
  const mayShrink = s.dims !== 'exact';
  // Below this quality a slightly smaller picture looks better than a blocky one.
  const floor = mayShrink ? 0.4 : 0.05;
  for (let round = 0; round < 12; round++) {
    const top = await encode(c, s.fmt, 0.95);
    if (top.size <= target) return done(top, c);
    let best = s.fmt === 'png' ? top : await encode(c, s.fmt, floor);
    if (best.size <= target) {
      let lo = floor;
      let hi = 0.95;
      for (let i = 0; i < 6; i++) {
        const q = (lo + hi) / 2;
        const b = await encode(c, s.fmt, q);
        if (b.size <= target) [best, lo] = [b, q];
        else hi = q;
      }
      return done(best, c);
    }
    if (!mayShrink || Math.max(c.width, c.height) < 24) return done(best, c, false);
    const k = Math.max(0.2, Math.min(0.95, Math.sqrt(target / best.size) * 0.98));
    c = scale(c, c.width * k, c.height * k);
  }
  return done(await encode(c, s.fmt, 0.05), c, false);
}
