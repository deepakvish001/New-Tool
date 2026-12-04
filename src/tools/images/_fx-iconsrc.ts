/**
 * Helper for icon tools: holds a source image (bitmap or SVG) and draws it into boxes
 * at any size with good downscaling.
 */
import { scaleSmooth } from './_fx-core';
import { loadImage } from '../../lib/ui';

export class IconSource {
  src: HTMLImageElement | HTMLCanvasElement;
  isSvg = false;
  file: File | null = null;
  private cache = new Map<string, HTMLCanvasElement>();
  constructor(initial: HTMLCanvasElement) {
    this.src = initial;
  }
  get w() {
    return (this.src as HTMLImageElement).naturalWidth || this.src.width || 512;
  }
  get h() {
    return (this.src as HTMLImageElement).naturalHeight || this.src.height || 512;
  }
  async load(f: File) {
    const img = await loadImage(f);
    const svg = f.type === 'image/svg+xml' || /\.svg$/i.test(f.name);
    if (svg && !img.naturalWidth) {
      img.width = 1024;
      img.height = 1024;
    }
    if (this.src instanceof HTMLImageElement) URL.revokeObjectURL(this.src.src);
    this.src = img;
    this.isSvg = svg;
    this.file = f;
    this.cache.clear();
  }
  /** Draw the source centred in a square-ish box. */
  draw(g: CanvasRenderingContext2D, x: number, y: number, bw: number, bh: number, fit: 'contain' | 'cover' | 'stretch' = 'contain') {
    const iw = this.w, ih = this.h;
    let dw: number, dh: number;
    if (fit === 'stretch') {
      dw = bw;
      dh = bh;
    } else {
      const k = fit === 'cover' ? Math.max(bw / iw, bh / ih) : Math.min(bw / iw, bh / ih);
      dw = iw * k;
      dh = ih * k;
    }
    dw = Math.max(1, Math.round(dw));
    dh = Math.max(1, Math.round(dh));
    const dx = x + (bw - dw) / 2, dy = y + (bh - dh) / 2;
    g.imageSmoothingQuality = 'high';
    if (this.isSvg || dw >= iw / 1.5) g.drawImage(this.src, dx, dy, dw, dh);
    else {
      const key = `${dw}x${dh}`;
      let c = this.cache.get(key);
      if (!c) {
        c = scaleSmooth(this.src, dw, dh);
        if (this.cache.size > 60) this.cache.clear();
        this.cache.set(key, c);
      }
      g.drawImage(c, dx, dy, dw, dh);
    }
  }
}
