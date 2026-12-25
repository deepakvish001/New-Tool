/**
 * Placeholder Image Generator: any size, colours, text and pattern; PNG/JPG/WebP/SVG and data URIs.
 */
import type { ToolMount } from '../types';
import { renderOptions } from '../../lib/options';
import { h, stack, panel, button, createCanvas, downloadBlob, canvasToBlob, copyText, toast, setChildren, debounce, escapeHtml, readDataURL, notice, codeBlock, canEncode } from '../../lib/ui';
import { luma, hexToRgb } from './_fx-core';

const PRESETS: { value: string; label: string; w?: number; h?: number }[] = [
  { value: 'custom', label: 'Custom size' },
  { value: '150x150', label: 'Thumbnail 150×150', w: 150, h: 150 },
  { value: '300x250', label: 'Medium rectangle ad 300×250', w: 300, h: 250 },
  { value: '728x90', label: 'Leaderboard ad 728×90', w: 728, h: 90 },
  { value: '160x600', label: 'Skyscraper ad 160×600', w: 160, h: 600 },
  { value: '1200x630', label: 'Open Graph 1200×630', w: 1200, h: 630 },
  { value: '1080x1080', label: 'Instagram post 1080×1080', w: 1080, h: 1080 },
  { value: '1080x1920', label: 'Story 1080×1920', w: 1080, h: 1920 },
  { value: '1280x720', label: 'HD 1280×720', w: 1280, h: 720 },
  { value: '1920x1080', label: 'Full HD 1920×1080', w: 1920, h: 1080 },
  { value: '1500x500', label: 'X / Twitter header 1500×500', w: 1500, h: 500 },
  { value: '800x600', label: '800×600 (4:3)', w: 800, h: 600 },
];
const FONT = '"Inter Variable", Inter, system-ui, -apple-system, "Segoe UI", Arial, sans-serif';

const mount: ToolMount = (root) => {
  const opts = renderOptions(
    [
      { key: 'preset', label: 'Size preset', type: 'select', default: '800x600', options: PRESETS.map((p) => ({ value: p.value, label: p.label })), width: 'full' },
      { key: 'w', label: 'Width (px)', type: 'number', default: 800, min: 1, max: 8000, step: 1 },
      { key: 'h', label: 'Height (px)', type: 'number', default: 600, min: 1, max: 8000, step: 1 },
      { key: 'text', label: 'Text', type: 'text', default: '', placeholder: 'Leave empty to show the size', width: 'full' },
      { key: 'bg', label: 'Background', type: 'color', default: '#cbd5e1' },
      { key: 'fg', label: 'Text colour', type: 'color', default: '#475569' },
      { key: 'pattern', label: 'Pattern', type: 'select', default: 'none', options: [
        { value: 'none', label: 'None' },
        { value: 'cross', label: 'Diagonal cross' },
        { value: 'stripes', label: 'Stripes' },
        { value: 'grid', label: 'Grid' },
        { value: 'dots', label: 'Dots' },
      ] },
      { key: 'size', label: 'Text size', type: 'range', min: 0, max: 40, default: 0, format: (v) => (v === 0 ? 'Auto' : v + '%') },
      { key: 'weight', label: 'Weight', type: 'segmented', default: '600', options: [{ value: '400', label: 'Regular' }, { value: '600', label: 'Semibold' }, { value: '800', label: 'Bold' }] },
    ],
    (v, key) => {
      if (key === 'preset') {
        const p = PRESETS.find((x) => x.value === v.preset);
        if (p?.w && p.h) {
          opts.set('w', p.w);
          opts.set('h', p.h);
        }
      } else if (key === 'w' || key === 'h') {
        const match = PRESETS.find((x) => x.w === v.w && x.h === v.h);
        opts.set('preset', match ? match.value : 'custom');
      }
      refresh();
    },
  );

  const dims = () => {
    const v = opts.values;
    const w = Math.round(v.w), hh = Math.round(v.h);
    if (!Number.isFinite(w) || !Number.isFinite(hh) || w < 1 || hh < 1) throw new Error('Enter a width and height of at least 1 px.');
    if (w > 8000 || hh > 8000) throw new Error('The maximum size is 8000 × 8000 px.');
    return { w, h: hh };
  };
  const label = (w: number, hh: number) => (String(opts.values.text || '').trim() || `${w} × ${hh}`);
  const fontSize = (w: number, hh: number, text: string) => {
    const v = opts.values;
    if (v.size > 0) return (Math.min(w, hh) * v.size) / 100;
    // auto: fit the text into ~70% of the width and ~40% of the height
    const c = createCanvas(1, 1).getContext('2d')!;
    c.font = `${v.weight} 100px ${FONT}`;
    const tw = c.measureText(text).width || 100;
    return Math.max(6, Math.min((w * 0.7 * 100) / tw, hh * 0.4));
  };

  function svg(): string {
    const v = opts.values;
    const { w, h: hh } = dims();
    const text = label(w, hh);
    const fs = fontSize(w, hh, text);
    const line = Math.max(1, Math.min(w, hh) / 200);
    let pat = '';
    const stroke = `stroke="${v.fg}" stroke-opacity="0.25" stroke-width="${line.toFixed(2)}"`;
    if (v.pattern === 'cross') pat = `<path d="M0 0L${w} ${hh}M${w} 0L0 ${hh}" ${stroke}/>`;
    else if (v.pattern === 'stripes')
      pat = `<defs><pattern id="p" width="${(Math.min(w, hh) / 12).toFixed(1)}" height="${(Math.min(w, hh) / 12).toFixed(1)}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${(Math.min(w, hh) / 24).toFixed(1)}" height="${(Math.min(w, hh) / 12).toFixed(1)}" fill="${v.fg}" fill-opacity="0.08"/></pattern></defs><rect width="100%" height="100%" fill="url(#p)"/>`;
    else if (v.pattern === 'grid') {
      const s = (Math.min(w, hh) / 10).toFixed(1);
      pat = `<defs><pattern id="p" width="${s}" height="${s}" patternUnits="userSpaceOnUse"><path d="M${s} 0H0V${s}" fill="none" ${stroke}/></pattern></defs><rect width="100%" height="100%" fill="url(#p)"/>`;
    } else if (v.pattern === 'dots') {
      const s = Math.min(w, hh) / 16;
      pat = `<defs><pattern id="p" width="${s.toFixed(1)}" height="${s.toFixed(1)}" patternUnits="userSpaceOnUse"><circle cx="${(s / 2).toFixed(1)}" cy="${(s / 2).toFixed(1)}" r="${(s / 8).toFixed(1)}" fill="${v.fg}" fill-opacity="0.2"/></pattern></defs><rect width="100%" height="100%" fill="url(#p)"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}"><rect width="100%" height="100%" fill="${v.bg}"/>${pat}<text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-family="Inter, system-ui, Arial, sans-serif" font-weight="${v.weight}" font-size="${fs.toFixed(1)}" fill="${v.fg}">${escapeHtml(text)}</text></svg>`;
  }

  function canvas(): HTMLCanvasElement {
    const v = opts.values;
    const { w, h: hh } = dims();
    const c = createCanvas(w, hh);
    const g = c.getContext('2d')!;
    g.fillStyle = v.bg;
    g.fillRect(0, 0, w, hh);
    const [r, gg, b] = hexToRgb(v.fg);
    const line = Math.max(1, Math.min(w, hh) / 200);
    g.strokeStyle = `rgba(${r},${gg},${b},0.25)`;
    g.lineWidth = line;
    if (v.pattern === 'cross') {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(w, hh);
      g.moveTo(w, 0);
      g.lineTo(0, hh);
      g.stroke();
    } else if (v.pattern === 'grid') {
      const s = Math.min(w, hh) / 10;
      g.beginPath();
      for (let x = s; x < w; x += s) {
        g.moveTo(x, 0);
        g.lineTo(x, hh);
      }
      for (let y = s; y < hh; y += s) {
        g.moveTo(0, y);
        g.lineTo(w, y);
      }
      g.stroke();
    } else if (v.pattern === 'dots') {
      const s = Math.min(w, hh) / 16;
      g.fillStyle = `rgba(${r},${gg},${b},0.2)`;
      for (let y = s / 2; y < hh; y += s) for (let x = s / 2; x < w; x += s) {
        g.beginPath();
        g.arc(x, y, s / 8, 0, Math.PI * 2);
        g.fill();
      }
    } else if (v.pattern === 'stripes') {
      const s = Math.min(w, hh) / 12;
      g.save();
      g.fillStyle = `rgba(${r},${gg},${b},0.08)`;
      g.rotate(Math.PI / 4);
      const D = w + hh;
      for (let x = -D; x < D; x += s) g.fillRect(x, -D, s / 2, 2 * D);
      g.restore();
    }
    const text = label(w, hh);
    g.fillStyle = v.fg;
    g.font = `${v.weight} ${fontSize(w, hh, text)}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, hh / 2);
    return c;
  }

  const prevBox = h('div', { class: 'tk-preview', style: 'min-height:260px' });
  const info = h('div', { class: 'tk-hint' });
  const snippet = codeBlock('');
  snippet.style.whiteSpace = 'pre-wrap';
  snippet.style.wordBreak = 'break-all';
  snippet.style.maxHeight = '160px';
  const err = h('div');
  const name = (ext: string) => {
    const { w, h: hh } = dims();
    return `placeholder-${w}x${hh}.${ext}`;
  };
  const safe = (fn: () => void | Promise<void>) => async () => {
    try {
      await fn();
    } catch (e: any) {
      toast(e?.message ?? String(e), 'error', 3500);
    }
  };
  const actions = h(
    'div',
    { class: 'tk-row' },
    button('PNG', { variant: 'primary', icon: 'download', onClick: safe(async () => downloadBlob(await canvasToBlob(canvas()), name('png'))) }),
    button('JPG', { icon: 'download', onClick: safe(async () => downloadBlob(await canvasToBlob(canvas(), 'image/jpeg', 0.92), name('jpg'))) }),
    button('WebP', { icon: 'download', onClick: safe(async () => {
        if (!(await canEncode('image/webp'))) throw new Error('This browser cannot write WebP files. Use PNG or JPG.');
        downloadBlob(await canvasToBlob(canvas(), 'image/webp', 0.92), name('webp'));
      }) }),
    button('SVG', { icon: 'download', onClick: safe(() => downloadBlob(new Blob([svg()], { type: 'image/svg+xml' }), name('svg'))) }),
  );
  const copies = h(
    'div',
    { class: 'tk-row' },
    button('Copy SVG code', { size: 'sm', icon: 'copy', onClick: safe(async () => (await copyText(svg()), toast('SVG copied'))) }),
    button('Copy SVG data URI', {
      size: 'sm',
      icon: 'copy',
      onClick: safe(async () => {
        await copyText('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg()));
        toast('Data URI copied');
      }),
    }),
    button('Copy PNG data URI', {
      size: 'sm',
      icon: 'copy',
      onClick: safe(async () => {
        await copyText(await readDataURL(await canvasToBlob(canvas())));
        toast('Data URI copied');
      }),
    }),
  );

  const refresh = debounce(() => {
    try {
      const { w, h: hh } = dims();
      const c = canvas();
      c.style.maxWidth = '100%';
      c.style.maxHeight = '60vh';
      c.style.height = 'auto';
      setChildren(prevBox, c);
      const s = svg();
      info.textContent = `${w} × ${hh}px · SVG ${s.length.toLocaleString()} bytes · ${luma(...hexToRgb(opts.values.bg)) > 128 ? 'light' : 'dark'} background`;
      snippet.textContent = `<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}" width="${w}" height="${hh}" alt="Placeholder">`;
      setChildren(err);
    } catch (e: any) {
      setChildren(err, notice(e?.message ?? String(e), 'warn'));
    }
  }, 50);

  root.append(
    stack(
      panel('Options', opts.el),
      panel({ title: 'Preview' }, prevBox, h('div', { style: 'margin-top:8px' }, info), err, h('div', { style: 'margin-top:12px' }, actions), h('div', { style: 'margin-top:8px' }, copies)),
      panel({ title: 'HTML <img> with inline SVG', actions: [button('Copy', { size: 'sm', icon: 'copy', onClick: async () => (await copyText(snippet.textContent ?? ''), toast('Copied')) })] }, snippet),
    ),
  );
  refresh();
};

export default mount;
