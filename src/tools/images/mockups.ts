/**
 * Screenshot Studio and device/window mockup tools. One shared "frame studio" UI,
 * configured per slug (fixed frame for the mockup tools, everything for Screenshot Studio).
 */
import type { ToolMount } from '../types';
import type { OptionSpec } from '../../lib/options';
import { renderOptions } from '../../lib/options';
import {
  h,
  stack,
  panel,
  button,
  busy,
  dropzone,
  loadImage,
  setChildren,
  toast,
  downloadBlob,
  formatBytes,
  baseName,
  createCanvas,
  notice,
} from '../../lib/ui';
import { measureFrame, BG_PRESETS, DEVICE_COLORS, blurredBackdrop, sampleScreenshot, type FrameKind, type FrameOpts } from './_fx-frames';
import { exportControls, copyCanvas, previewColumn } from './_fx-ui';

interface StudioCfg {
  frame?: FrameKind; // fixed frame; undefined = user chooses
  defaultFrame: FrameKind;
  bg: string;
  padding: number;
  suffix: string;
  defaultSize?: string;
  shadow?: string;
}

const SIZE_PRESETS: { value: string; label: string; w?: number; h?: number }[] = [
  { value: 'auto', label: 'Fit to screenshot' },
  { value: 'square', label: 'Square 1:1 · 1080×1080 (Instagram)', w: 1080, h: 1080 },
  { value: 'portrait', label: 'Portrait 4:5 · 1080×1350', w: 1080, h: 1350 },
  { value: 'story', label: 'Story 9:16 · 1080×1920', w: 1080, h: 1920 },
  { value: 'x', label: 'X / Twitter 16:9 · 1600×900', w: 1600, h: 900 },
  { value: 'og', label: 'Link preview 1.91:1 · 1200×630', w: 1200, h: 630 },
  { value: 'hd', label: 'Full HD 16:9 · 1920×1080', w: 1920, h: 1080 },
  { value: 'dribbble', label: 'Dribbble 4:3 · 1600×1200', w: 1600, h: 1200 },
  { value: 'pin', label: 'Pinterest 2:3 · 1000×1500', w: 1000, h: 1500 },
];
const SHADOWS: Record<string, { blur: number; x: number; y: number; a: number }> = {
  none: { blur: 0, x: 0, y: 0, a: 0 },
  soft: { blur: 0.045, x: 0, y: 0.022, a: 0.3 },
  medium: { blur: 0.025, x: 0, y: 0.014, a: 0.42 },
  floating: { blur: 0.09, x: 0, y: 0.055, a: 0.38 },
  hard: { blur: 0, x: 0.014, y: 0.014, a: 0.85 },
};

function frameStudio(cfg: StudioCfg): ToolMount {
  return (root, ctx) => {
    let userImg: HTMLImageElement | null = null;
    let file: File | null = null;
    let bgPreset = cfg.bg;
    const fixed = cfg.frame;
    const frameOf = (v: Record<string, any>): FrameKind => fixed ?? v.frame;
    const isWin = (v: Record<string, any>) => ['macos', 'windows', 'browser'].includes(frameOf(v));

    const frameSpecs: OptionSpec[] = [
      ...(fixed
        ? []
        : [
            {
              key: 'frame',
              label: 'Frame',
              type: 'select',
              default: cfg.defaultFrame,
              options: [
                { value: 'none', label: 'No frame (rounded image)' },
                { value: 'macos', label: 'macOS-style window' },
                { value: 'windows', label: 'Windows-style window' },
                { value: 'browser', label: 'Browser window' },
                { value: 'phone', label: 'Phone' },
                { value: 'laptop', label: 'Laptop' },
              ],
            } as OptionSpec,
          ]),
      { key: 'theme', label: 'Window theme', type: 'segmented', default: 'light', options: [{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }], showIf: isWin },
      { key: 'browserStyle', label: 'Browser style', type: 'segmented', default: 'tabs', options: [{ value: 'tabs', label: 'With tabs' }, { value: 'minimal', label: 'Minimal' }], showIf: (v) => frameOf(v) === 'browser' },
      { key: 'os', label: 'Window buttons', type: 'segmented', default: 'mac', options: [{ value: 'mac', label: 'macOS-style' }, { value: 'windows', label: 'Windows-style' }], showIf: (v) => frameOf(v) === 'browser' && v.browserStyle !== 'minimal' },
      { key: 'title', label: 'Window title', type: 'text', default: fixed === 'browser' ? 'My Website' : 'Untitled', placeholder: 'Title (optional)', showIf: isWin },
      { key: 'url', label: 'Address bar', type: 'text', default: 'example.com', placeholder: 'example.com', showIf: (v) => frameOf(v) === 'browser' },
      { key: 'device', label: 'Device colour', type: 'select', default: (fixed ?? cfg.defaultFrame) === 'laptop' ? 'silver' : 'black', options: Object.entries(DEVICE_COLORS).map(([value, c]) => ({ value, label: c.label })), showIf: (v) => ['phone', 'laptop'].includes(frameOf(v)) },
      { key: 'notch', label: 'Camera cut-out', type: 'select', default: 'island', options: [{ value: 'island', label: 'Pill (island)' }, { value: 'notch', label: 'Notch' }, { value: 'punch', label: 'Punch hole' }, { value: 'none', label: 'None' }], showIf: (v) => frameOf(v) === 'phone' },
      { key: 'radius', label: 'Corner radius', type: 'range', min: 0, max: 48, default: frameOfDefault(cfg) === 'none' ? 18 : 12, showIf: (v) => ['none', 'macos', 'browser', 'windows'].includes(frameOf(v)) },
      { key: 'border', label: 'Thin outline', type: 'checkbox', default: false, showIf: (v) => frameOf(v) === 'none' },
    ];
    const bgSpecs: OptionSpec[] = [
      { key: 'bgType', label: 'Background', type: 'select', default: 'preset', options: [
        { value: 'preset', label: 'Gradient presets' },
        { value: 'custom', label: 'Custom gradient' },
        { value: 'solid', label: 'Solid colour' },
        { value: 'blur', label: 'Blurred screenshot' },
        { value: 'transparent', label: 'Transparent' },
      ] },
      { key: 'c1', label: 'From', type: 'color', default: '#6d5efc', showIf: (v) => v.bgType === 'custom' },
      { key: 'c2', label: 'To', type: 'color', default: '#ff7eb3', showIf: (v) => v.bgType === 'custom' },
      { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 360, default: 135, unit: '°', showIf: (v) => v.bgType === 'custom' },
      { key: 'solid', label: 'Colour', type: 'color', default: '#f1f1f5', showIf: (v) => v.bgType === 'solid' },
    ];
    const layoutSpecs: OptionSpec[] = [
      { key: 'size', label: 'Canvas size', type: 'select', default: cfg.defaultSize ?? 'auto', options: SIZE_PRESETS.map((p) => ({ value: p.value, label: p.label })) },
      { key: 'scale', label: 'Resolution', type: 'segmented', default: '1', options: [{ value: '0.5', label: '0.5×' }, { value: '1', label: '1×' }, { value: '2', label: '2×' }], showIf: (v) => v.size === 'auto' },
      { key: 'padding', label: 'Padding', type: 'range', min: 0, max: 30, default: cfg.padding, unit: '%' },
      { key: 'heading', label: 'Heading (optional)', type: 'textarea', default: '', rows: 2, placeholder: 'e.g. Introducing our new dashboard' },
      { key: 'headPos', label: 'Heading position', type: 'segmented', default: 'above', options: [{ value: 'above', label: 'Above' }, { value: 'below', label: 'Below' }], showIf: (v) => !!String(v.heading ?? '').trim() },
      { key: 'headSize', label: 'Heading size', type: 'range', min: 2, max: 10, step: 0.5, default: 5, unit: '%', showIf: (v) => !!String(v.heading ?? '').trim() },
      { key: 'headColor', label: 'Heading colour', type: 'color', default: '#ffffff', showIf: (v) => !!String(v.heading ?? '').trim() },
      { key: 'shadow', label: 'Shadow', type: 'select', default: cfg.shadow ?? 'soft', options: [
        { value: 'none', label: 'None' },
        { value: 'soft', label: 'Soft' },
        { value: 'medium', label: 'Medium' },
        { value: 'floating', label: 'Floating' },
        { value: 'hard', label: 'Hard (retro)' },
      ] },
    ];
    const fOpts = renderOptions(frameSpecs, () => schedule(), { stack: true });
    const bOpts = renderOptions(bgSpecs, () => {
      swatches.hidden = bOpts.values.bgType !== 'preset';
      schedule();
    }, { stack: true });
    const lOpts = renderOptions(layoutSpecs, () => schedule(), { stack: true });

    // gradient swatches
    const swatchBtns: HTMLButtonElement[] = [];
    const swatches = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(34px,1fr));gap:6px;margin-top:10px' });
    for (const p of BG_PRESETS) {
      const b = h('button', {
        type: 'button',
        title: p.label,
        'aria-label': p.label,
        style: `aspect-ratio:1;border-radius:9px;border:2px solid transparent;background:${p.css};cursor:pointer;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)`,
        onClick: () => {
          bgPreset = p.id;
          syncSwatches();
          schedule();
        },
      }) as HTMLButtonElement;
      b.dataset.id = p.id;
      swatchBtns.push(b);
      swatches.append(b);
    }
    function syncSwatches() {
      for (const b of swatchBtns) {
        const on = b.dataset.id === bgPreset;
        b.style.borderColor = on ? 'var(--accent)' : 'transparent';
        b.style.outline = on ? '2px solid var(--surface)' : 'none';
        b.style.outlineOffset = '-4px';
      }
    }
    syncSwatches();

    const exp = exportControls({ value: 'png' });
    const preview = h('div', { class: 'tk-preview', style: 'min-height:320px' });
    const info = h('div', { class: 'tk-hint' });
    const err = h('div');
    const dl = button('Download', { variant: 'primary', icon: 'download', onClick: () => busy(dl, download, 'Rendering…') });
    const cp = button('Copy image', { icon: 'copy', onClick: () => busy(cp, async () => void (await copyCanvas(compose(false)))) });
    const resetImg = button('Use sample', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: () => setImage(null, null) });
    resetImg.hidden = true;

    const drop = dropzone({
      accept: 'image/*',
      ctx,
      label: 'Drop a screenshot here, click to choose, or paste with Ctrl+V',
      hint: 'PNG, JPEG, WebP · Your image stays on your device',
      onFiles: async (f) => {
        try {
          const img = await loadImage(f[0]);
          setImage(img, f[0]);
        } catch (e: any) {
          toast(e.message, 'error', 4000);
        }
      },
    });
    function setImage(img: HTMLImageElement | null, f: File | null) {
      if (userImg) URL.revokeObjectURL(userImg.src);
      userImg = img;
      file = f;
      drop.classList.toggle('compact', !!img);
      resetImg.hidden = !img;
      schedule();
    }

    let samples: Record<string, HTMLCanvasElement> = {};
    function sourceImage(frame: FrameKind, dark: boolean): CanvasImageSource & { width: number; height: number } {
      if (userImg) return userImg;
      const key = (frame === 'phone' ? 'phone' : 'desktop') + (dark ? '-dark' : '');
      if (!samples[key]) samples[key] = sampleScreenshot(frame === 'phone' ? 'phone' : 'desktop', dark);
      return samples[key];
    }

    const HEAD_FONT = '"Inter Variable", Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
    function wrapText(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
      const out: string[] = [];
      for (const para of text.split('\n')) {
        let line = '';
        for (const w of para.split(/\s+/).filter(Boolean)) {
          const t = line ? line + ' ' + w : w;
          if (g.measureText(t).width > maxW && line) {
            out.push(line);
            line = w;
          } else line = t;
        }
        if (line) out.push(line);
      }
      return out;
    }
    /** Measure everything in output pixels (before preview scaling). */
    function layout() {
      const fv = fOpts.values, lv = lOpts.values;
      const frame = frameOf(fv);
      const img = sourceImage(frame, fv.theme === 'dark');
      const cw = (img as HTMLImageElement).naturalWidth || img.width;
      const ch = (img as HTMLImageElement).naturalHeight || img.height;
      const fo: FrameOpts = {
        theme: fv.theme,
        title: fv.title ?? '',
        url: fv.url ?? '',
        radius: fv.radius ?? 12,
        browserStyle: fv.browserStyle ?? 'tabs',
        os: fv.os ?? 'mac',
        device: fv.device ?? 'black',
        notch: fv.notch ?? 'island',
        border: !!fv.border,
      };
      const m = measureFrame(frame, img, cw, ch, fo);
      const pad = (lv.padding ?? 8) / 100;
      const preset = SIZE_PRESETS.find((p) => p.value === lv.size) ?? SIZE_PRESETS[0];
      const heading = String(lv.heading ?? '').trim();
      const measureCtx = createCanvas(1, 1).getContext('2d')!;
      // heading block measured relative to the canvas width
      const headBlock = (W: number, maxW: number) => {
        if (!heading) return { lines: [] as string[], fs: 0, h: 0 };
        const fs = (W * (lv.headSize ?? 5)) / 100;
        measureCtx.font = `700 ${fs}px ${HEAD_FONT}`;
        const lines = wrapText(measureCtx, heading, maxW).slice(0, 3);
        return { lines, fs, h: lines.length * fs * 1.2 };
      };
      let W: number, H: number, k: number, dx: number, dy: number, head: ReturnType<typeof headBlock>, headY = 0, gap = 0;
      if (!preset.w || !preset.h) {
        const padN = pad * Math.max(m.w, m.h);
        const W0 = m.w + 2 * padN;
        head = headBlock(W0, W0 - 2 * padN);
        gap = head.h ? Math.max(padN * 0.6, head.fs * 0.8) : 0;
        let H0 = m.h + 2 * padN + head.h + gap;
        k = Number(lv.scale) || 1;
        const lim = 8000 / (Math.max(W0, H0) * k);
        if (lim < 1) k *= lim;
        W = W0 * k;
        H = H0 * k;
        head = { lines: head.lines, fs: head.fs * k, h: head.h * k };
        gap *= k;
        const above = lv.headPos !== 'below';
        dx = padN * k;
        dy = padN * k + (above && head.h ? head.h + gap : 0);
        headY = above ? padN * k : dy + m.h * k + gap;
        void H0;
      } else {
        W = preset.w;
        H = preset.h;
        const p = pad * Math.min(W, H);
        head = headBlock(W, W - 2 * p);
        gap = head.h ? Math.max(p * 0.5, head.fs * 0.8) : 0;
        const availH = H - 2 * p - head.h - gap;
        k = Math.max(0.01, Math.min((W - 2 * p) / m.w, availH / m.h));
        const blockH = head.h + gap + m.h * k;
        const top = (H - blockH) / 2;
        const above = lv.headPos !== 'below';
        dx = (W - m.w * k) / 2;
        dy = above ? top + head.h + gap : top;
        headY = above ? top : top + m.h * k + gap;
      }
      return { img, m, W, H, k, dx, dy, head, headY };
    }

    function compose(isPreview: boolean): HTMLCanvasElement {
      const bv = bOpts.values, lv = lOpts.values;
      const { img, m, W, H, k, dx, dy, head, headY } = layout();
      const so = isPreview ? Math.min(1, 1400 / Math.max(W, H)) : 1;
      const out = createCanvas(W * so, H * so);
      const g = out.getContext('2d')!;
      const OW = out.width, OH = out.height;
      // background
      const type = bv.bgType;
      if (type === 'preset') (BG_PRESETS.find((b) => b.id === bgPreset) ?? BG_PRESETS[0]).paint(g, OW, OH);
      else if (type === 'custom') {
        const a = (((bv.angle ?? 135) - 90) * Math.PI) / 180;
        const len = Math.abs(OW * Math.cos(a)) + Math.abs(OH * Math.sin(a));
        const gr = g.createLinearGradient(OW / 2 - (Math.cos(a) * len) / 2, OH / 2 - (Math.sin(a) * len) / 2, OW / 2 + (Math.cos(a) * len) / 2, OH / 2 + (Math.sin(a) * len) / 2);
        gr.addColorStop(0, bv.c1);
        gr.addColorStop(1, bv.c2);
        g.fillStyle = gr;
        g.fillRect(0, 0, OW, OH);
      } else if (type === 'solid') {
        g.fillStyle = bv.solid;
        g.fillRect(0, 0, OW, OH);
      } else if (type === 'blur') g.drawImage(blurredBackdrop(img, OW, OH), 0, 0);
      // heading
      if (head.lines.length) {
        g.fillStyle = lv.headColor ?? '#ffffff';
        g.font = `700 ${head.fs * so}px ${HEAD_FONT}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        head.lines.forEach((line, i) => g.fillText(line, OW / 2, (headY + i * head.fs * 1.2 + head.fs * 0.6) * so));
      }
      // shadow (drawn offset off-canvas so only the shadow lands, even under transparent pixels)
      const sh = SHADOWS[lv.shadow] ?? SHADOWS.none;
      const S = Math.max(m.w, m.h);
      const t = k * so;
      if (sh.a > 0) {
        const OFF = 20000;
        g.save();
        g.setTransform(t, 0, 0, t, dx * so - OFF, dy * so);
        g.shadowColor = `rgba(0,0,0,${sh.a})`;
        g.shadowBlur = sh.blur * S * t;
        g.shadowOffsetX = OFF + sh.x * S * t;
        g.shadowOffsetY = sh.y * S * t;
        m.silhouette(g, 0, 0);
        g.fillStyle = '#000';
        g.fill();
        g.restore();
      }
      g.save();
      g.setTransform(t, 0, 0, t, dx * so, dy * so);
      g.imageSmoothingQuality = 'high';
      m.draw(g, 0, 0);
      g.restore();
      return out;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(render, 30);
    }
    function render() {
      try {
        const c = compose(true);
        c.style.maxWidth = '100%';
        c.style.maxHeight = '72vh';
        c.style.height = 'auto';
        c.style.boxShadow = 'none';
        setChildren(preview, c);
        const full = fullSize();
        info.textContent = `${full.w} × ${full.h}px${userImg ? '' : ' · showing a sample screenshot, add your own above'}`;
        setChildren(err);
      } catch (e: any) {
        setChildren(err, notice(e?.message ?? String(e), 'error'));
      }
    }
    function fullSize() {
      const { W, H } = layout();
      return { w: Math.max(1, Math.round(W)), h: Math.max(1, Math.round(H)) };
    }
    async function download() {
      await new Promise((r) => setTimeout(r, 0));
      const c = compose(false);
      const blob = await exp.encode(c);
      const base = file ? baseName(file.name) : 'screenshot';
      const name = exp.name(base, cfg.suffix);
      downloadBlob(blob, name);
      toast(`Saved ${name} (${formatBytes(blob.size)})`);
    }

    const side = h(
      'div',
      { class: 'tk-col' },
      panel('Frame', fOpts.el),
      panel('Background', bOpts.el, swatches),
      panel('Layout', lOpts.el),
      panel('Export', exp.el, h('div', { class: 'tk-row', style: 'margin-top:12px' }, dl, cp)),
    );
    const main = panel({ title: 'Preview', actions: [resetImg] }, preview, h('div', { style: 'margin-top:8px' }, info), err);
    previewColumn(main);
    root.append(stack(drop, h('div', { class: 'tk-side' }, side, main)));
    render();
  };
}
function frameOfDefault(cfg: StudioCfg): FrameKind {
  return cfg.frame ?? cfg.defaultFrame;
}

export default {
  'screenshot-studio': frameStudio({ defaultFrame: 'macos', bg: 'royal', padding: 8, suffix: '-studio' }),
  'browser-mockup': frameStudio({ frame: 'browser', defaultFrame: 'browser', bg: 'slate', padding: 7, suffix: '-browser' }),
  'macos-window-frame': frameStudio({ frame: 'macos', defaultFrame: 'macos', bg: 'aurora', padding: 8, suffix: '-macos-window' }),
  'windows-window-frame': frameStudio({ frame: 'windows', defaultFrame: 'windows', bg: 'ocean', padding: 8, suffix: '-windows-window' }),
  'phone-mockup': frameStudio({ frame: 'phone', defaultFrame: 'phone', bg: 'peach', padding: 10, suffix: '-phone', shadow: 'floating' }),
  'laptop-mockup': frameStudio({ frame: 'laptop', defaultFrame: 'laptop', bg: 'mint', padding: 8, suffix: '-laptop', shadow: 'floating' }),
};
