/**
 * Interactive waveform: zoom, ruler, playhead, draggable selection with handles, regions and markers.
 */
import { h, button } from '../../lib/ui';
import { fmtTime } from './_audio';
import { ensureStyle, themeColor, onThemeChange } from './_style';

export interface WaveOptions {
  height?: number;
  selectable?: boolean;
  zoomable?: boolean;
  /** Draw each channel in its own lane. */
  split?: boolean;
  /** Minimum selection length (s). */
  minSel?: number;
  /** Dim the area outside the selection. */
  dimOutside?: boolean;
  ruler?: boolean;
  onSelect?: (start: number, end: number, done: boolean) => void;
  onSeek?: (t: number) => void;
  signal?: AbortSignal;
  emptyText?: string;
  /** CSS variable for the wave color. */
  color?: string;
}

const BLOCK = 256;
const TICKS = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];

export class Waveform {
  el: HTMLElement;
  wrap: HTMLDivElement;
  buffer: AudioBuffer | null = null;
  duration = 0;
  sel: { start: number; end: number } | null = null;
  viewStart = 0;
  viewEnd = 0;
  playhead: number | null = null;
  regions: { start: number; end: number; color: string }[] = [];
  markers: number[] = [];
  follow = true;
  private o: WaveOptions;
  private canvas: HTMLCanvasElement;
  private selEl: HTMLDivElement;
  private dimL: HTMLDivElement;
  private dimR: HTMLDivElement;
  private hl: HTMLDivElement;
  private hr: HTMLDivElement;
  private playEl: HTMLDivElement;
  private hover: HTMLDivElement;
  private overlay: HTMLDivElement;
  private empty: HTMLDivElement;
  private bar: HTMLElement | null = null;
  private scroll: HTMLInputElement | null = null;
  private lanes: { min: Float32Array; max: Float32Array; data: Float32Array[] }[] = [];
  private raf = 0;

  constructor(o: WaveOptions = {}) {
    ensureStyle();
    this.o = { height: 140, ruler: true, minSel: 0.01, ...o };
    this.canvas = h('canvas');
    this.selEl = h('div', { class: 'mx-sel', hidden: true });
    this.dimL = h('div', { class: 'mx-dim', hidden: true });
    this.dimR = h('div', { class: 'mx-dim', hidden: true });
    const mkHandle = (side: 'l' | 'r') =>
      h('div', {
        class: 'mx-handle',
        dataset: { h: side },
        tabindex: 0,
        role: 'slider',
        'aria-label': side === 'l' ? 'Selection start' : 'Selection end',
        hidden: true,
      });
    this.hl = mkHandle('l');
    this.hr = mkHandle('r');
    this.playEl = h('div', { class: 'mx-play', hidden: true });
    this.hover = h('div', { class: 'mx-hover', hidden: true });
    this.overlay = h('div', { style: 'position:absolute;inset:0;pointer-events:none' });
    this.empty = h('div', { class: 'mx-empty' }, this.o.emptyText ?? 'No audio loaded');
    this.wrap = h(
      'div',
      { class: 'mx-wave', style: { height: this.o.height + 'px' }, tabindex: -1 },
      this.canvas,
      this.overlay,
      this.dimL,
      this.dimR,
      this.selEl,
      this.hl,
      this.hr,
      this.playEl,
      this.hover,
      this.empty,
    );
    if (this.o.zoomable) {
      this.scroll = h('input', { type: 'range', class: 'tk-range', min: 0, max: 1000, step: 1, value: 0, 'aria-label': 'Scroll waveform' });
      this.scroll.addEventListener('input', () => {
        const span = this.viewEnd - this.viewStart;
        const s = (Number(this.scroll!.value) / 1000) * (this.duration - span);
        this.setView(s, s + span);
      });
      this.bar = h(
        'div',
        { class: 'mx-wavebar' },
        button('', { size: 'sm', variant: 'ghost', icon: 'zoom-out', title: 'Zoom out', onClick: () => this.zoom(1 / 1.8) }),
        button('', { size: 'sm', variant: 'ghost', icon: 'zoom-in', title: 'Zoom in (Ctrl + mouse wheel)', onClick: () => this.zoom(1.8) }),
        button('Fit', { size: 'sm', variant: 'ghost', icon: 'maximize', title: 'Show whole file', onClick: () => this.setView(0, this.duration) }),
        this.o.selectable
          ? button('Selection', {
              size: 'sm',
              variant: 'ghost',
              icon: 'crop',
              title: 'Zoom to selection',
              onClick: () => {
                if (this.sel) {
                  const pad = (this.sel.end - this.sel.start) * 0.08;
                  this.setView(this.sel.start - pad, this.sel.end + pad);
                }
              },
            })
          : null,
        this.scroll,
      );
    }
    this.el = h('div', { class: 'mx-wave-host' }, this.wrap, this.bar);
    this.bind();
    const ro = new ResizeObserver(() => this.draw());
    ro.observe(this.wrap);
    onThemeChange(() => this.draw(), o.signal);
    o.signal?.addEventListener('abort', () => ro.disconnect());
  }

  // ------------------------------------------------------------------ data
  setBuffer(b: AudioBuffer | null, keepView = false) {
    this.buffer = b;
    this.duration = b?.duration ?? 0;
    this.lanes = [];
    if (b) {
      const split = this.o.split && b.numberOfChannels > 1;
      const chans = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
      const groups = split ? chans.map((c) => [c]) : [chans];
      for (const g of groups) {
        const nb = Math.ceil(b.length / BLOCK);
        const mn = new Float32Array(nb);
        const mx = new Float32Array(nb);
        for (let k = 0; k < nb; k++) {
          let lo = 0;
          let hi = 0;
          const s0 = k * BLOCK;
          const s1 = Math.min(b.length, s0 + BLOCK);
          for (const d of g)
            for (let i = s0; i < s1; i++) {
              const v = d[i];
              if (v < lo) lo = v;
              else if (v > hi) hi = v;
            }
          mn[k] = lo;
          mx[k] = hi;
        }
        this.lanes.push({ min: mn, max: mx, data: g });
      }
    }
    if (!keepView || this.viewEnd > this.duration || this.viewEnd <= this.viewStart) {
      this.viewStart = 0;
      this.viewEnd = this.duration;
    }
    if (this.sel && (this.sel.end > this.duration || !b)) this.sel = null;
    this.empty.hidden = !!b;
    this.draw();
  }

  setSplit(split: boolean) {
    this.o.split = split;
    if (this.buffer) this.setBuffer(this.buffer, true);
  }
  setSelection(start: number, end: number, fire = false) {
    if (!this.buffer) return;
    const min = Math.min(this.o.minSel ?? 0.01, this.duration);
    let s = Math.max(0, Math.min(start, end));
    let e = Math.min(this.duration, Math.max(start, end));
    if (e - s < min) {
      if (s + min <= this.duration) e = s + min;
      else s = Math.max(0, e - min);
    }
    this.sel = { start: s, end: e };
    this.layout();
    if (fire) this.o.onSelect?.(s, e, true);
  }
  clearSelection() {
    this.sel = null;
    this.layout();
  }
  setPlayhead(t: number | null) {
    this.playhead = t;
    if (t !== null && this.follow && this.isZoomed() && (t < this.viewStart || t > this.viewEnd)) {
      const span = this.viewEnd - this.viewStart;
      this.setView(t - span * 0.05, t - span * 0.05 + span);
      return;
    }
    this.layout();
  }
  setRegions(r: { start: number; end: number; color: string }[]) {
    this.regions = r;
    this.layout();
  }
  setMarkers(m: number[]) {
    this.markers = m;
    this.layout();
  }
  isZoomed() {
    return this.duration > 0 && this.viewEnd - this.viewStart < this.duration - 1e-6;
  }
  setView(start: number, end: number) {
    if (!this.buffer) return;
    const minSpan = Math.max(64 / this.buffer.sampleRate, 0.002);
    let span = Math.max(minSpan, Math.min(this.duration, end - start));
    let s = Math.max(0, Math.min(start, this.duration - span));
    this.viewStart = s;
    this.viewEnd = s + span;
    if (this.scroll) {
      const free = this.duration - span;
      this.scroll.value = String(free > 0 ? Math.round((s / free) * 1000) : 0);
      this.scroll.disabled = free <= 0;
    }
    this.draw();
  }
  zoom(f: number, at?: number) {
    const span = this.viewEnd - this.viewStart;
    const c = at ?? (this.playhead !== null && this.playhead >= this.viewStart && this.playhead <= this.viewEnd ? this.playhead : this.viewStart + span / 2);
    const ns = span / f;
    const rel = (c - this.viewStart) / span;
    this.setView(c - ns * rel, c - ns * rel + ns);
  }

  // ------------------------------------------------------------------ geometry
  private timeAt(clientX: number) {
    const r = this.wrap.getBoundingClientRect();
    const x = Math.max(0, Math.min(r.width, clientX - r.left));
    return this.viewStart + (x / Math.max(1, r.width)) * (this.viewEnd - this.viewStart);
  }
  private pct(t: number) {
    const span = this.viewEnd - this.viewStart || 1;
    return ((t - this.viewStart) / span) * 100;
  }

  private layout() {
    const has = !!this.buffer;
    const sel = this.sel;
    const showSel = has && !!sel && !!this.o.selectable;
    this.selEl.hidden = this.hl.hidden = this.hr.hidden = !showSel;
    this.dimL.hidden = this.dimR.hidden = !(showSel && this.o.dimOutside);
    if (showSel && sel) {
      const a = this.pct(sel.start);
      const b = this.pct(sel.end);
      const ca = Math.max(-1, Math.min(101, a));
      const cb = Math.max(-1, Math.min(101, b));
      this.selEl.style.left = ca + '%';
      this.selEl.style.width = Math.max(0, cb - ca) + '%';
      this.hl.style.left = `clamp(8px, ${ca}%, calc(100% - 8px))`;
      this.hr.style.left = `clamp(8px, ${cb}%, calc(100% - 8px))`;
      this.hl.hidden = a < -0.5 || a > 100.5;
      this.hr.hidden = b < -0.5 || b > 100.5;
      this.hl.setAttribute('aria-valuetext', fmtTime(sel.start));
      this.hr.setAttribute('aria-valuetext', fmtTime(sel.end));
      this.dimL.style.left = '0';
      this.dimL.style.width = Math.max(0, ca) + '%';
      this.dimR.style.left = Math.min(100, cb) + '%';
      this.dimR.style.right = '0';
    }
    const p = this.playhead;
    this.playEl.hidden = !has || p === null || p < this.viewStart || p > this.viewEnd;
    if (p !== null) this.playEl.style.left = this.pct(p) + '%';
    const nodes: HTMLElement[] = [];
    for (const r of this.regions) {
      if (r.end < this.viewStart || r.start > this.viewEnd) continue;
      const a = Math.max(0, this.pct(r.start));
      const b = Math.min(100, this.pct(r.end));
      nodes.push(h('div', { class: 'mx-region', style: { left: a + '%', width: Math.max(0.15, b - a) + '%', background: r.color } }));
    }
    for (const m of this.markers) {
      if (m < this.viewStart || m > this.viewEnd) continue;
      nodes.push(h('div', { class: 'mx-mark', style: { left: this.pct(m) + '%' } }));
    }
    this.overlay.replaceChildren(...nodes);
  }

  // ------------------------------------------------------------------ drawing
  draw() {
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(() => this.paint());
  }
  private paint() {
    const r = this.wrap.getBoundingClientRect();
    if (r.width < 2) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const W = Math.round(r.width * dpr);
    const H = Math.round(r.height * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    const g = this.canvas.getContext('2d')!;
    g.clearRect(0, 0, W, H);
    this.layout();
    const b = this.buffer;
    if (!b) return;
    const waveColor = themeColor(this.o.color ?? '--accent', '#6d5efc');
    const faint = themeColor('--border-strong', '#ccc');
    const textC = themeColor('--text-3', '#888');
    const RH = this.o.ruler ? Math.round(18 * dpr) : 0;
    const sr = b.sampleRate;
    const span = this.viewEnd - this.viewStart;
    const spp = (span * sr) / W;
    const s0 = this.viewStart * sr;
    const laneH = (H - RH) / this.lanes.length;
    this.lanes.forEach((lane, li) => {
      const top = RH + li * laneH;
      const mid = top + laneH / 2;
      const amp = (laneH / 2) * 0.92;
      g.fillStyle = faint;
      g.fillRect(0, Math.round(mid), W, Math.max(1, dpr * 0.5));
      g.fillStyle = waveColor;
      g.strokeStyle = waveColor;
      if (spp >= 1) {
        for (let x = 0; x < W; x++) {
          const a = s0 + x * spp;
          const z = a + spp;
          let lo = 0;
          let hi = 0;
          if (spp >= BLOCK) {
            const b0 = Math.floor(a / BLOCK);
            const b1 = Math.min(lane.min.length, Math.max(b0 + 1, Math.floor(z / BLOCK)));
            for (let k = b0; k < b1; k++) {
              if (lane.min[k] < lo) lo = lane.min[k];
              if (lane.max[k] > hi) hi = lane.max[k];
            }
          } else {
            const i0 = Math.floor(a);
            const i1 = Math.min(b.length, Math.max(i0 + 1, Math.floor(z)));
            for (const d of lane.data)
              for (let i = i0; i < i1; i++) {
                const v = d[i];
                if (v < lo) lo = v;
                else if (v > hi) hi = v;
              }
          }
          if (lo === 0 && hi === 0) continue;
          const y1 = mid - Math.min(1, hi) * amp;
          const y2 = mid - Math.max(-1, lo) * amp;
          g.fillRect(x, y1, 1, Math.max(dpr, y2 - y1));
        }
      } else {
        // Very zoomed: draw the actual samples.
        g.lineWidth = Math.max(1, dpr);
        g.beginPath();
        const i0 = Math.max(0, Math.floor(s0) - 1);
        const i1 = Math.min(b.length, Math.ceil(s0 + W * spp) + 2);
        for (let i = i0; i < i1; i++) {
          let v = 0;
          for (const d of lane.data) v += d[i];
          v /= lane.data.length;
          const x = (i - s0) / spp;
          const y = mid - Math.max(-1, Math.min(1, v)) * amp;
          if (i === i0) g.moveTo(x, y);
          else g.lineTo(x, y);
          if (spp < 0.15) g.fillRect(x - dpr, y - dpr, 2 * dpr, 2 * dpr);
        }
        g.stroke();
      }
    });
    if (RH) {
      g.fillStyle = textC;
      g.font = `${Math.round(10.5 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      g.textBaseline = 'top';
      const pxPerSec = W / span;
      const step = TICKS.find((t) => t * pxPerSec >= 80 * dpr) ?? 3600;
      const dec = step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0;
      const first = Math.ceil(this.viewStart / step) * step;
      for (let t = first; t <= this.viewEnd + 1e-9; t += step) {
        const x = Math.round((t - this.viewStart) * pxPerSec);
        g.fillRect(x, 0, Math.max(1, dpr * 0.6), RH * 0.45);
        if (x < W - 30 * dpr) g.fillText(fmtTime(t, dec), x + 3 * dpr, 2 * dpr);
      }
    }
  }

  // ------------------------------------------------------------------ interaction
  private bind() {
    const w = this.wrap;
    let mode: 'l' | 'r' | 'move' | 'new' | 'scrub' | null = null;
    let startX = 0;
    let moved = false;
    let anchor = 0;
    let s0 = 0;
    let e0 = 0;
    w.addEventListener('pointerdown', (e) => {
      if (!this.buffer || e.button > 0) return;
      const t = this.timeAt(e.clientX);
      const hEl = (e.target as HTMLElement).closest('[data-h]') as HTMLElement | null;
      if (hEl && this.o.selectable) mode = hEl.dataset.h as 'l' | 'r';
      else if (this.o.selectable && this.sel && t > this.sel.start && t < this.sel.end) mode = 'move';
      else mode = this.o.selectable ? 'new' : 'scrub';
      startX = e.clientX;
      moved = false;
      anchor = t;
      s0 = this.sel?.start ?? 0;
      e0 = this.sel?.end ?? 0;
      w.setPointerCapture(e.pointerId);
      if (mode === 'scrub') this.o.onSeek?.(t);
      e.preventDefault();
    });
    w.addEventListener('pointermove', (e) => {
      if (!this.buffer) return;
      const t = this.timeAt(e.clientX);
      if (!mode) {
        this.hover.hidden = false;
        this.hover.textContent = fmtTime(t);
        this.hover.style.left = Math.max(4, Math.min(96, this.pct(t))) + '%';
        return;
      }
      if (Math.abs(e.clientX - startX) > 3) moved = true;
      if (!moved) return;
      this.hover.hidden = true;
      const min = this.o.minSel ?? 0.01;
      if (mode === 'l' && this.sel) this.setSelection(Math.min(t, this.sel.end - min), this.sel.end);
      else if (mode === 'r' && this.sel) this.setSelection(this.sel.start, Math.max(t, this.sel.start + min));
      else if (mode === 'move') {
        const len = e0 - s0;
        let ns = s0 + (t - anchor);
        ns = Math.max(0, Math.min(this.duration - len, ns));
        this.setSelection(ns, ns + len);
      } else if (mode === 'new') this.setSelection(Math.min(anchor, t), Math.max(anchor, t));
      else if (mode === 'scrub') this.o.onSeek?.(t);
      if (mode !== 'scrub' && this.sel) this.o.onSelect?.(this.sel.start, this.sel.end, false);
    });
    const end = (e: PointerEvent) => {
      if (!mode) return;
      const t = this.timeAt(e.clientX);
      if (!moved && (mode === 'new' || mode === 'move')) this.o.onSeek?.(t);
      if (moved && mode !== 'scrub' && this.sel) this.o.onSelect?.(this.sel.start, this.sel.end, true);
      mode = null;
    };
    w.addEventListener('pointerup', end);
    w.addEventListener('pointercancel', end);
    w.addEventListener('pointerleave', () => (this.hover.hidden = true));
    w.addEventListener(
      'wheel',
      (e) => {
        if (!this.buffer || !this.o.zoomable) return;
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          this.zoom(Math.pow(1.0025, -e.deltaY), this.timeAt(e.clientX));
        } else if ((e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) && this.isZoomed()) {
          e.preventDefault();
          const span = this.viewEnd - this.viewStart;
          const d = ((e.shiftKey ? e.deltaY : e.deltaX) / this.wrap.clientWidth) * span;
          this.setView(this.viewStart + d, this.viewEnd + d);
        }
      },
      { passive: false },
    );
    const key = (side: 'l' | 'r') => (e: KeyboardEvent) => {
      if (!this.sel) return;
      const step = e.shiftKey ? 1 : e.altKey ? 0.01 : 0.1;
      let d = 0;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') d = -step;
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') d = step;
      else return;
      e.preventDefault();
      const min = this.o.minSel ?? 0.01;
      if (side === 'l') this.setSelection(Math.min(this.sel.start + d, this.sel.end - min), this.sel.end);
      else this.setSelection(this.sel.start, Math.max(this.sel.end + d, this.sel.start + min));
      this.o.onSelect?.(this.sel!.start, this.sel!.end, true);
    };
    this.hl.addEventListener('keydown', key('l'));
    this.hr.addEventListener('keydown', key('r'));
  }
}

/** Small static waveform thumbnail drawn on a canvas (for lists). */
export function miniWave(b: AudioBuffer, w = 240, hgt = 64): HTMLCanvasElement {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const c = h('canvas', { width: Math.round(w * dpr), height: Math.round(hgt * dpr) });
  const g = c.getContext('2d')!;
  g.fillStyle = themeColor('--accent', '#6d5efc');
  const d = b.getChannelData(0);
  const W = c.width;
  const H = c.height;
  const per = d.length / W;
  for (let x = 0; x < W; x++) {
    let lo = 0;
    let hi = 0;
    const a = Math.floor(x * per);
    const z = Math.min(d.length, Math.floor((x + 1) * per));
    const stride = Math.max(1, Math.floor((z - a) / 200));
    for (let i = a; i < z; i += stride) {
      if (d[i] < lo) lo = d[i];
      if (d[i] > hi) hi = d[i];
    }
    g.fillRect(x, H / 2 - hi * (H / 2), 1, Math.max(1, (hi - lo) * (H / 2)));
  }
  return c;
}

