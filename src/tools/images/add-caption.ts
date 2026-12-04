/**
 * Add Caption to Image: a text bar above or below the image (or both).
 */
import { imageTool } from '../../lib/factories';
import { createCanvas } from '../../lib/ui';
import { FONT_CHOICES } from './_fx-ui';

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (g.measureText(t).width > maxW && line) {
        out.push(line);
        line = w;
      } else line = t;
    }
    out.push(line);
  }
  return out;
}

function bar(W: number, text: string, o: Record<string, any>) {
  const c = createCanvas(W, 10);
  const g = c.getContext('2d')!;
  const fs = Math.max(6, (o.size / 100) * W);
  const font = `${o.italic ? 'italic ' : ''}${o.weight} ${fs}px ${o.font}`;
  g.font = font;
  const padX = fs * 0.9;
  const padY = fs * (o.padding / 100);
  const lines = wrap(g, text, W - 2 * padX);
  const lh = fs * 1.25;
  const H = Math.round(lines.length * lh + 2 * padY);
  c.height = Math.max(1, H);
  g.fillStyle = o.bg;
  g.fillRect(0, 0, W, H);
  g.font = font;
  g.fillStyle = o.color;
  g.textBaseline = 'middle';
  g.textAlign = o.align;
  const x = o.align === 'left' ? padX : o.align === 'right' ? W - padX : W / 2;
  lines.forEach((l, i) => g.fillText(l, x, padY + i * lh + lh / 2));
  return c;
}

export default imageTool({
  options: [
    { key: 'text', label: 'Caption', type: 'textarea', default: 'Write your caption here', rows: 3 },
    { key: 'position', label: 'Position', type: 'segmented', default: 'bottom', options: [{ value: 'top', label: 'Above' }, { value: 'bottom', label: 'Below' }, { value: 'both', label: 'Both' }] },
    { key: 'text2', label: 'Second caption (below)', type: 'textarea', default: 'And a second line below', rows: 2, showIf: (v) => v.position === 'both' },
    { key: 'font', label: 'Font', type: 'select', default: FONT_CHOICES[1].value, options: FONT_CHOICES },
    { key: 'weight', label: 'Weight', type: 'segmented', default: '600', options: [{ value: '400', label: 'Regular' }, { value: '600', label: 'Semibold' }, { value: '800', label: 'Bold' }] },
    { key: 'italic', label: 'Italic', type: 'checkbox', default: false },
    { key: 'size', label: 'Text size', type: 'range', min: 1.5, max: 15, step: 0.1, default: 5, unit: '% of width' },
    { key: 'align', label: 'Alignment', type: 'segmented', default: 'center', options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }] },
    { key: 'color', label: 'Text colour', type: 'color', default: '#111111' },
    { key: 'bg', label: 'Bar colour', type: 'color', default: '#ffffff' },
    { key: 'padding', label: 'Padding', type: 'range', min: 20, max: 200, default: 70, unit: '%' },
  ],
  process: async (src, o) => {
    const W = src.width;
    try {
      await document.fonts?.load(`${o.weight} 32px ${o.font}`);
    } catch {
      /* ignore */
    }
    const top = o.position === 'top' || o.position === 'both' ? bar(W, String(o.text ?? ''), o) : null;
    const bottomText = o.position === 'both' ? String(o.text2 ?? '') : String(o.text ?? '');
    const bottom = o.position === 'bottom' || o.position === 'both' ? bar(W, bottomText, o) : null;
    const H = src.height + (top?.height ?? 0) + (bottom?.height ?? 0);
    const out = createCanvas(W, H);
    const g = out.getContext('2d')!;
    let y = 0;
    if (top) {
      g.drawImage(top, 0, 0);
      y = top.height;
    }
    g.drawImage(src, 0, y);
    if (bottom) g.drawImage(bottom, 0, y + src.height);
    return out;
  },
  suffix: '-caption',
  previewMax: 1600,
});
