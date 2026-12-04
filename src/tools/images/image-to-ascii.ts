/**
 * Image to ASCII Art: character ramps, Unicode blocks and Braille, colour HTML output.
 */
import type { ToolMount } from '../types';
import { renderOptions } from '../../lib/options';
import {
  h,
  stack,
  panel,
  button,
  dropzone,
  loadImage,
  toast,
  setChildren,
  textarea,
  copyButton,
  downloadBlob,
  downloadText,
  canvasToBlob,
  createCanvas,
  baseName,
  debounce,
  notice,
  escapeHtml,
} from '../../lib/ui';
import { scaleSmooth, getData, luma, ensureFont } from './_fx-core';

const RAMPS: Record<string, { label: string; chars: string }> = {
  standard: { label: 'Standard  @%#*+=-:. ', chars: '@%#*+=-:. ' },
  detailed: { label: 'Detailed (70 characters)', chars: '$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,"^`\'. ' },
  simple: { label: 'Simple  #+-. ', chars: '#+-. ' },
  blocks: { label: 'Blocks  █▓▒░', chars: '█▓▒░ ' },
  binary: { label: 'Binary  10', chars: '10 ' },
  letters: { label: 'Letters  MWNQ…', chars: 'MWNQBHKR#EDFXUVYJLIi+-,. ' },
  braille: { label: 'Braille dots ⣿ (high detail)', chars: '' },
  custom: { label: 'Custom…', chars: '' },
};
const MONO = '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, Menlo, Consolas, "Courier New", monospace';

interface Art {
  lines: string[];
  colors: string[][] | null;
  cols: number;
  rows: number;
}

const mount: ToolMount = (root, ctx) => {
  let img: HTMLImageElement | null = null;
  let name = 'ascii-art';
  let art: Art | null = null;
  const opts = renderOptions(
    [
      { key: 'cols', label: 'Width (characters)', type: 'range', min: 20, max: 300, default: 100 },
      { key: 'ramp', label: 'Characters', type: 'select', default: 'standard', options: Object.entries(RAMPS).map(([value, r]) => ({ value, label: r.label })) },
      { key: 'custom', label: 'Your characters (dark → light)', type: 'text', default: '@#S%?*+;:,. ', mono: true, showIf: (v) => v.ramp === 'custom' },
      { key: 'theme', label: 'Output style', type: 'segmented', default: 'light', options: [{ value: 'light', label: 'Dark on light' }, { value: 'dark', label: 'Light on dark' }] },
      { key: 'invert', label: 'Invert brightness', type: 'checkbox', default: false },
      { key: 'color', label: 'Colour (HTML / PNG)', type: 'checkbox', default: false },
      { key: 'contrast', label: 'Contrast', type: 'range', min: -50, max: 100, default: 15 },
      { key: 'brightness', label: 'Brightness', type: 'range', min: -50, max: 50, default: 0 },
      { key: 'aspect', label: 'Character aspect', type: 'range', min: 0.35, max: 1, step: 0.01, default: 0.5, hint: 'Lower = squash rows (characters are taller than wide).', format: (v) => v.toFixed(2) },
    ],
    () => schedule(),
    { stack: true },
  );

  const canvas = createCanvas(10, 10);
  canvas.style.cssText = 'max-width:100%;height:auto;display:block;box-shadow:0 2px 12px rgba(0,0,0,.12)';
  const prevBox = h('div', { class: 'tk-preview plain', style: 'min-height:260px' }, canvas);
  const out = textarea({ rows: 12, mono: true, readonly: true, wrap: false });
  out.style.fontSize = '9px';
  out.style.lineHeight = '1';
  out.style.whiteSpace = 'pre';
  const info = h('div', { class: 'tk-hint' });
  const err = h('div');

  function compute(): Art | null {
    if (!img) return null;
    const v = opts.values;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const braille = v.ramp === 'braille';
    const cols = Math.max(4, Math.round(v.cols));
    let rows = Math.max(2, Math.round((cols * ih * v.aspect) / iw));
    const sw = braille ? cols * 2 : cols, sh = braille ? rows * 4 : rows;
    if (braille) rows = Math.max(2, Math.round((cols * 2 * ih) / iw / 4));
    const small = scaleSmooth(img, braille ? cols * 2 : sw, braille ? rows * 4 : sh);
    const d = getData(small).data;
    const W = small.width, H = small.height;
    const k = 1 + v.contrast / 100;
    const b = v.brightness / 100;
    const lightOnDark = v.theme === 'dark';
    const inv = lightOnDark !== !!v.invert; // dense chars for bright pixels
    // value 0..1 where 1 = "ink" (dense)
    const ink = new Float32Array(W * H);
    for (let i = 0, j = 0; j < ink.length; i += 4, j++) {
      const a = d[i + 3] / 255;
      let y = (luma(d[i], d[i + 1], d[i + 2]) / 255) * a + (lightOnDark ? 0 : 1) * (1 - a);
      y = (y - 0.5) * k + 0.5 + b;
      y = Math.min(1, Math.max(0, y));
      ink[j] = inv ? y : 1 - y;
    }
    const lines: string[] = [];
    const colors: string[][] | null = v.color ? [] : null;
    const hex = (x: number, y: number, bw: number, bh: number) => {
      let r = 0, g = 0, bb = 0, n = 0;
      for (let yy = y; yy < Math.min(H, y + bh); yy++)
        for (let xx = x; xx < Math.min(W, x + bw); xx++) {
          const i = (yy * W + xx) * 4;
          r += d[i];
          g += d[i + 1];
          bb += d[i + 2];
          n++;
        }
      n = Math.max(1, n);
      return '#' + [r / n, g / n, bb / n].map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
    };
    if (braille) {
      // Floyd–Steinberg to 1 bit, then pack 2x4 dots per character.
      const buf = Float32Array.from(ink);
      const on = new Uint8Array(W * H);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const o = buf[i] > 0.5 ? 1 : 0;
          on[i] = o;
          const e = buf[i] - o;
          if (x + 1 < W) buf[i + 1] += (e * 7) / 16;
          if (y + 1 < H) {
            if (x > 0) buf[i + W - 1] += (e * 3) / 16;
            buf[i + W] += (e * 5) / 16;
            if (x + 1 < W) buf[i + W + 1] += e / 16;
          }
        }
      const bits = [
        [0, 0, 0x01], [0, 1, 0x02], [0, 2, 0x04], [1, 0, 0x08], [1, 1, 0x10], [1, 2, 0x20], [0, 3, 0x40], [1, 3, 0x80],
      ];
      for (let r = 0; r < rows; r++) {
        let line = '';
        const cl: string[] = [];
        for (let c = 0; c < cols; c++) {
          let code = 0;
          for (const [dx, dy, bit] of bits) {
            const x = c * 2 + dx, y = r * 4 + dy;
            if (x < W && y < H && on[y * W + x]) code |= bit;
          }
          line += String.fromCharCode(0x2800 + code);
          if (colors) cl.push(hex(c * 2, r * 4, 2, 4));
        }
        lines.push(line);
        if (colors) colors.push(cl);
      }
      return { lines, colors, cols, rows };
    }
    const ramp = v.ramp === 'custom' ? String(v.custom || '#. ') : RAMPS[v.ramp].chars;
    const chars = [...ramp];
    if (chars.length < 2) throw new Error('Enter at least two characters for your custom set.');
    for (let y = 0; y < H; y++) {
      let line = '';
      const cl: string[] = [];
      for (let x = 0; x < W; x++) {
        const t = ink[y * W + x];
        line += chars[Math.min(chars.length - 1, Math.round((1 - t) * (chars.length - 1)))];
        if (colors) cl.push(hex(x, y, 1, 1));
      }
      lines.push(line.replace(/\s+$/, (m) => (v.color ? m : '')));
      if (colors) colors.push(cl);
    }
    return { lines, colors, cols: W, rows: H };
  }

  function draw(a: Art, scale: number): HTMLCanvasElement {
    const v = opts.values;
    const fs = 12 * scale;
    const c = createCanvas(10, 10);
    let g = c.getContext('2d')!;
    g.font = `${fs}px ${MONO}`;
    const cw = g.measureText('M').width;
    const lh = v.ramp === 'braille' ? fs * 1.18 : fs;
    c.width = Math.max(1, Math.ceil(cw * a.cols + fs));
    c.height = Math.max(1, Math.ceil(lh * a.rows + fs));
    g = c.getContext('2d')!;
    const dark = v.theme === 'dark';
    g.fillStyle = dark ? '#0f1115' : '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    g.font = `${fs}px ${MONO}`;
    g.textBaseline = 'top';
    g.fillStyle = dark ? '#e8eaf0' : '#111318';
    a.lines.forEach((line, r) => {
      if (!a.colors) g.fillText(line, fs / 2, fs / 2 + r * lh);
      else {
        const chars = [...line];
        chars.forEach((ch, i) => {
          if (ch === ' ') return;
          g.fillStyle = a.colors![r][i];
          g.fillText(ch, fs / 2 + i * cw, fs / 2 + r * lh);
        });
      }
    });
    return c;
  }

  function htmlDoc(a: Art): string {
    const v = opts.values;
    const dark = v.theme === 'dark';
    let body = '';
    a.lines.forEach((line, r) => {
      if (!a.colors) body += escapeHtml(line);
      else {
        let cur = '';
        let run = '';
        [...line].forEach((ch, i) => {
          const col = a.colors![r][i];
          if (col !== cur) {
            if (run) body += `<span style="color:${cur}">${escapeHtml(run)}</span>`;
            run = '';
            cur = col;
          }
          run += ch;
        });
        if (run) body += `<span style="color:${cur}">${escapeHtml(run)}</span>`;
      }
      body += '\n';
    });
    return `<!doctype html>\n<html><head><meta charset="utf-8"><title>${escapeHtml(name)} — ASCII art</title>\n<style>body{margin:0;padding:16px;background:${dark ? '#0f1115' : '#ffffff'}}pre{margin:0;font:10px/${v.ramp === 'braille' ? 1.18 : 1} 'Courier New',Consolas,monospace;color:${dark ? '#e8eaf0' : '#111318'}}</style></head>\n<body><pre>${body}</pre></body></html>\n`;
  }

  const schedule = debounce(async () => {
    if (!img) return;
    try {
      await ensureFont(`12px ${MONO}`);
      art = compute();
      if (!art) return;
      const c = draw(art, 1);
      canvas.width = c.width;
      canvas.height = c.height;
      canvas.getContext('2d')!.drawImage(c, 0, 0);
      out.value = art.lines.join('\n');
      info.textContent = `${art.cols} × ${art.rows} characters · ${out.value.length.toLocaleString()} characters total`;
      setChildren(err);
    } catch (e: any) {
      setChildren(err, notice(e?.message ?? String(e), 'error'));
    }
  }, 80);

  const drop = dropzone({
    accept: 'image/*',
    ctx,
    label: 'Drop an image here or click to choose',
    hint: 'Photos, logos and high-contrast images work best · stays on your device',
    onFiles: async (f) => {
      try {
        if (img) URL.revokeObjectURL(img.src);
        img = await loadImage(f[0]);
        name = baseName(f[0].name);
        work.hidden = false;
        drop.classList.add('compact');
        schedule();
      } catch (e: any) {
        toast(e.message, 'error', 4000);
      }
    },
  });
  const dlTxt = button('.txt', { size: 'sm', icon: 'download', onClick: () => art && downloadText(art.lines.join('\n') + '\n', `${name}-ascii.txt`) });
  const dlHtml = button('.html', { size: 'sm', icon: 'download', onClick: () => art && downloadText(htmlDoc(art), `${name}-ascii.html`, 'text/html;charset=utf-8') });
  const dlPng = button('.png', {
    size: 'sm',
    icon: 'download',
    onClick: async () => {
      if (!art) return;
      const c = draw(art, 2);
      downloadBlob(await canvasToBlob(c), `${name}-ascii.png`);
    },
  });
  const work = h(
    'div',
    { class: 'tk-side' },
    panel('Settings', opts.el),
    h(
      'div',
      { class: 'tk-col' },
      panel({ title: 'Preview', actions: [dlPng, dlHtml] }, prevBox, h('div', { style: 'margin-top:8px' }, info), err),
      panel({ title: 'Text', actions: [copyButton(() => out.value), dlTxt] }, out, h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Paste into a monospaced place (code block, terminal, Notepad) to keep the shape. Colour is kept in the HTML and PNG downloads.')),
    ),
  );
  work.hidden = true;
  root.append(stack(drop, work));
};

export default mount;
