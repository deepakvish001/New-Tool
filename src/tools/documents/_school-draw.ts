/** Drawing helpers shared by the school papers: photos, logos and light Hindi letters on a dark ground. */
import { CanvasSurf, PT, PdfSurf, deva, mix, tint, tw, type Cmd, type Surf, type Txt } from './_docs-draw';

/**
 * Text on a coloured ground. Hindi is a picture in the PDF, and a transparent picture gets dark edges in many
 * viewers, so those letters are drawn together with the ground.
 */
export function onGround(s: Surf, t: string, x: number, y: number, o: Txt, ground: string) {
  if (!deva.test(t)) return s.text(t, x, y, o);
  let z = o.z ?? 10;
  if (o.max) z *= Math.min(1, Math.max(0.35, o.max / Math.max(0.01, tw(t, o))));
  const p: Txt = { ...o, z, max: undefined, al: 'l' };
  // Just as high as the letters, so that it covers nothing of the lines next to it.
  const [w, up, h] = [tw(t, p) + 0.8, z * PT * 1.02, z * PT * 1.38];
  const k = Math.min(14, 2000 / w);
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * k);
  c.height = Math.ceil(h * k);
  const g = new CanvasSurf(c.getContext('2d')!, w, h, k);
  g.bg(ground);
  g.text(t, 0.4, up, p);
  s.img(c, o.al === 'r' ? x - w + 0.4 : o.al === 'c' ? x - w / 2 : x - 0.4, y - up, w, h);
}

type Pic = HTMLImageElement | HTMLCanvasElement;
/** The chosen part of a photo. crop: zoom, left to right, top to bottom. */
export function cutPhoto(im: Pic, crop: [number, number, number] | undefined, w: number, h: number): HTMLCanvasElement {
  const [zoom, cx, cy] = crop ?? [1, 0.5, 0.3];
  const iw = (im as HTMLImageElement).naturalWidth || im.width;
  const ih = (im as HTMLImageElement).naturalHeight || im.height;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  const k = Math.max(c.width / iw, c.height / ih) * zoom;
  g.drawImage(im, (c.width - iw * k) * cx, (c.height - ih * k) * cy, iw * k, ih * k);
  return c;
}
/** Draw inside a round shape. The surfaces themselves only clip to boxes. */
function within(s: Surf, x: number, y: number, w: number, h: number, r: number, fn: () => void) {
  const [rx, ry] = [Math.min(r, w / 2), Math.min(r, h / 2)];
  const [kx, ky] = [rx * 0.4477, ry * 0.4477];
  const path: Cmd[] = [
    ['M', x + rx, y], ['L', x + w - rx, y], ['C', x + w - kx, y, x + w, y + ky, x + w, y + ry], ['L', x + w, y + h - ry], ['C', x + w, y + h - ky, x + w - kx, y + h, x + w - rx, y + h],
    ['L', x + rx, y + h], ['C', x + kx, y + h, x, y + h - ky, x, y + h - ry], ['L', x, y + ry], ['C', x, y + ky, x + kx, y, x + rx, y], ['Z'],
  ];
  const at = (n: number[], k = 1) => n.map((v, i) => (v + (i % 2 ? s.oy : s.ox)) * k);
  if (s instanceof PdfSurf) {
    const d = s.d as any;
    d.saveGraphicsState();
    for (const [op, ...n] of path) {
      if (op === 'M') d.moveTo(...at(n));
      else if (op === 'L') d.lineTo(...at(n));
      else if (op === 'C') d.curveTo(...at(n));
      else d.close();
    }
    d.clip();
    d.discardPath();
    fn();
    d.restoreGraphicsState();
  } else if (s instanceof CanvasSurf) {
    const g = s.g;
    g.save();
    g.beginPath();
    for (const [op, ...n] of path) {
      const p = at(n, s.k) as [number, number, number, number, number, number];
      if (op === 'M') g.moveTo(p[0], p[1]);
      else if (op === 'L') g.lineTo(p[0], p[1]);
      else if (op === 'C') g.bezierCurveTo(...p);
      else g.closePath();
    }
    g.clip();
    fn();
    g.restore();
  }
}
/** A photo in a box, with round corners or as a circle. It is a small JPG in the PDF. */
export function photo(s: Surf, im: Pic, crop: [number, number, number] | undefined, x: number, y: number, w: number, h: number, round?: number | 'circle') {
  const put = () => s.img(cutPhoto(im, crop, w * 12, h * 12), x, y, w, h);
  if (!round) put();
  else within(s, x, y, w, h, round === 'circle' ? 1e3 : round, put);
}
/** Head and shoulders, for the sample. */
let faces: Record<number, HTMLCanvasElement> = {};
export function sampleFace(n: number): HTMLCanvasElement {
  if (faces[n]) return faces[n];
  const c = document.createElement('canvas');
  c.width = 400;
  c.height = 500;
  const g = c.getContext('2d')!;
  const skin = ['#c98d62', '#e0ac7e', '#a86f48', '#d59a6d'][n % 4];
  const long = n === 1 || n === 3;
  g.fillStyle = ['#cfe3ee', '#e9e2f2', '#dcebdc', '#f3e6d3'][n % 4];
  g.fillRect(0, 0, 400, 500);
  const blob = (x: number, y: number, rx: number, ry: number, f: string) => {
    g.fillStyle = f;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, 7);
    g.fill();
  };
  const hair = '#231a17';
  if (long) blob(200, 260, 112, 150, hair);
  blob(200, 520, 165, 140, '#f7f7f9');
  g.fillStyle = skin;
  g.fillRect(168, 320, 64, 80);
  blob(200, 400, 40, 26, skin);
  g.fillStyle = '#1f4e79';
  g.beginPath();
  g.moveTo(186, 418);
  g.lineTo(214, 418);
  g.lineTo(222, 500);
  g.lineTo(178, 500);
  g.fill();
  blob(200, 185, 94, 100, hair);
  blob(200, 235, 82, 106, skin);
  g.fillStyle = hair;
  g.beginPath();
  g.ellipse(200, 172, 90, 62, 0, Math.PI, 0);
  g.fill();
  for (const d of [-1, 1]) blob(200 + d * 32, 238, 7, 8, '#2a2020');
  g.strokeStyle = mix(skin, '#5a2a1a', 0.6);
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(200, 268, 28, 0.35, Math.PI - 0.35);
  g.stroke();
  return (faces[n] = c);
}
/** An empty place for a photo to be pasted on. */
export function noPhoto(s: Surf, x: number, y: number, w: number, h: number, word: string, c: string) {
  s.rect(x, y, w, h, { fill: '#ffffff', stroke: tint(c, 0.45), lw: 0.2, dash: [1, 0.8] });
  s.text(word, x + w / 2, y + h / 2 + 0.8, { z: Math.min(7, h / 3), al: 'c', c: '#8a8a94', max: w - 2 });
}
