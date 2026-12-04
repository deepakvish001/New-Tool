/**
 * "Options -> canvas image at any size" generator used by the background, mesh gradient and
 * noise texture tools. The preview renders at reduced resolution; downloads render at the
 * exact requested pixel size.
 */
import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, select, numberInput, field, button, busy, downloadBlob, canvasToBlob, createCanvas, toast, canEncode, debounce } from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues, type RenderedOptions } from '../../lib/options';
import { ensureStyles, codePanel, presetChips, applyValues, type CodeTab, type Preset } from './_css';

export const SIZE_PRESETS: { value: string; label: string }[] = [
  { value: '1920x1080', label: 'Full HD desktop · 1920 × 1080' },
  { value: '2560x1440', label: 'QHD desktop · 2560 × 1440' },
  { value: '3840x2160', label: '4K desktop · 3840 × 2160' },
  { value: '2880x1800', label: 'MacBook · 2880 × 1800' },
  { value: '1179x2556', label: 'iPhone · 1179 × 2556' },
  { value: '1080x2400', label: 'Android phone · 1080 × 2400' },
  { value: '2048x2732', label: 'iPad · 2048 × 2732' },
  { value: '2048x2048', label: 'Square · 2048 × 2048' },
  { value: '1080x1080', label: 'Instagram post · 1080 × 1080' },
  { value: '1500x500', label: 'X header · 1500 × 500' },
  { value: '1584x396', label: 'LinkedIn banner · 1584 × 396' },
  { value: '1200x630', label: 'Open Graph · 1200 × 630' },
  { value: 'custom', label: 'Custom size…' },
];

export interface CanvasGenConfig {
  options: OptionSpec[];
  presets?: Preset[];
  /** Draw at w × h. `u` is a resolution-independent unit (1 = 1px at a 1000px short side). */
  draw: (g: CanvasRenderingContext2D, w: number, hgt: number, v: OptionValues, u: number) => void;
  defaultSize?: string;
  filename: string;
  code?: (v: OptionValues) => CodeTab[];
  random?: (v: OptionValues) => OptionValues;
  /** Called after each preview render with the preview canvas (for interactive overlays). */
  overlay?: (wrap: HTMLElement, canvas: HTMLCanvasElement, opts: RenderedOptions, refresh: () => void) => void;
  previewMax?: number;
}

export function canvasGenerator(cfg: CanvasGenConfig): ToolMount {
  return (root) => {
    ensureStyles({
      id: 'canvasgen',
      css: `.cg-wrap{position:relative;display:grid;place-items:center;min-height:300px;padding:16px;border-radius:var(--radius);border:1px solid var(--border);background:var(--checker)}
.cg-wrap canvas{max-width:100%;max-height:62vh;height:auto;display:block;box-shadow:0 2px 14px rgba(0,0,0,.18);border-radius:4px}
.cg-stage{position:relative;line-height:0}`,
    });
    const sizeSel = select(SIZE_PRESETS, { value: cfg.defaultSize ?? '1920x1080', onChange: () => (syncSize(), schedule()) });
    const wIn = numberInput({ value: 1920, min: 16, max: 8000, step: 1, onInput: () => schedule() });
    const hIn = numberInput({ value: 1080, min: 16, max: 8000, step: 1, onInput: () => schedule() });
    const customRow = h('div', { class: 'tk-grid-2' }, field('Width (px)', wIn), field('Height (px)', hIn));
    const fmtSel = select(
      [
        { value: 'png', label: 'PNG' },
        { value: 'jpeg', label: 'JPG' },
        { value: 'webp', label: 'WebP' },
      ],
      { value: 'png' },
    );
    const info = h('div', { class: 'tk-hint' });
    const stageEl = h('div', { class: 'cg-stage' });
    const wrap = h('div', { class: 'cg-wrap' }, stageEl);
    const code = cfg.code ? codePanel('CSS') : null;
    const opts = renderOptions(cfg.options, () => schedule(), { stack: true });
    function size(): [number, number] | null {
      if (sizeSel.value === 'custom') {
        const w = Math.round(Number(wIn.value));
        const hh = Math.round(Number(hIn.value));
        if (!(w >= 16 && hh >= 16 && w <= 8000 && hh <= 8000)) return null;
        return [w, hh];
      }
      return sizeSel.value.split('x').map(Number) as [number, number];
    }
    function syncSize() {
      customRow.hidden = sizeSel.value !== 'custom';
    }
    function render(w: number, hh: number, scale: number): HTMLCanvasElement {
      const c = createCanvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(hh * scale)));
      const g = c.getContext('2d')!;
      cfg.draw(g, c.width, c.height, opts.values, Math.min(c.width, c.height) / 1000);
      return c;
    }
    function refresh() {
      const s = size();
      if (!s) {
        info.textContent = 'Enter a width and height between 16 and 8000 px.';
        return;
      }
      const max = cfg.previewMax ?? 1100;
      const scale = Math.min(1, max / Math.max(s[0], s[1]));
      const c = render(s[0], s[1], scale);
      const old = stageEl.querySelector('canvas');
      if (old) old.replaceWith(c);
      else stageEl.prepend(c);
      info.textContent = `Output: ${s[0]} × ${s[1]} px`;
      cfg.overlay?.(stageEl, c, opts, refresh);
      code?.update(cfg.code!(opts.values));
    }
    const schedule = debounce(refresh, 40);
    const dl = button('Download', {
      variant: 'primary',
      icon: 'download',
      onClick: () =>
        busy(dl, async () => {
          const s = size();
          if (!s) return toast('Enter a valid size first', 'error');
          let fmt = fmtSel.value;
          if (fmt === 'webp' && !(await canEncode('image/webp'))) fmt = 'png';
          const c = render(s[0], s[1], 1);
          const blob = await canvasToBlob(c, `image/${fmt}`, 0.92);
          downloadBlob(blob, `${cfg.filename}-${s[0]}x${s[1]}.${fmt === 'jpeg' ? 'jpg' : fmt}`);
        }, 'Rendering…'),
    });
    const side: HTMLElement[] = [];
    if (cfg.presets?.length) side.push(panel('Presets', presetChips(cfg.presets, (p) => applyValues(opts, p.values))));
    side.push(
      panel(
        { title: 'Settings', actions: cfg.random ? [button('Randomize', { size: 'sm', variant: 'ghost', icon: 'shuffle', onClick: () => applyValues(opts, cfg.random!(opts.values)) })] : [] },
        opts.el,
      ),
    );
    root.append(
      stack(
        sideLayout(
          h('div', { class: 'tk-col' }, side),
          h(
            'div',
            { class: 'tk-col' },
            panel('Preview', wrap, h('div', { style: 'margin-top:8px' }, info)),
            panel('Size & download', h('div', { class: 'tk-col' }, field('Size', sizeSel), customRow, h('div', { class: 'tk-row', style: 'align-items:flex-end' }, h('div', { style: 'width:130px' }, field('Format', fmtSel)), dl))),
            code?.el,
          ),
        ),
      ),
    );
    syncSize();
    refresh();
  };
}
