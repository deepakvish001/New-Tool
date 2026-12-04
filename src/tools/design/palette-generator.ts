import type { ToolMount } from '../types';
import { h, panel, stack, button, select, setChildren, toast, copyText, downloadBlob, canvasToBlob, createCanvas, field, persisted, icon } from '../../lib/ui';
import { ensureStyles, codePanel, type CodeTab } from './_css';
import { colorField } from './_color-ui';
import { parseColor, toHex, toOklch, fromOklch, readableOn, nearestNamed, fmtRgb, fmtHsl, fmtOklch } from './_color';

const CSS = `
.pg-cols{display:flex;height:380px;border-radius:var(--radius-lg);overflow:hidden;border:1px solid var(--border);box-shadow:var(--shadow)}
.pg-col{position:relative;flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px;padding:14px 6px 18px;transition:flex .2s}
.pg-col:hover{flex-grow:1.25}
.pg-hex{font-family:var(--mono);font-weight:700;font-size:1.05rem;letter-spacing:.02em;cursor:pointer;border:0;background:none;color:inherit;padding:2px 6px;border-radius:6px}
.pg-hex:hover{background:rgba(127,127,127,.18)}
.pg-name{font-size:.74rem;opacity:.75;text-align:center;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 4px}
.pg-tools{display:flex;flex-direction:column;gap:2px;opacity:0;transition:opacity .15s;margin-bottom:auto;margin-top:4px}
.pg-col:hover .pg-tools,.pg-col:focus-within .pg-tools,.pg-col.locked .pg-tools{opacity:1}
.pg-tools button,.pg-tools label{position:relative;width:34px;height:34px;display:grid;place-items:center;border-radius:9px;border:0;background:transparent;color:inherit;cursor:pointer}
.pg-tools button:hover,.pg-tools label:hover{background:rgba(127,127,127,.2)}
.pg-tools input[type=color]{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}
.pg-col.locked .pg-lock{background:rgba(127,127,127,.25)}
.pg-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}
.pg-bar .tk-field{min-width:160px}
@media (max-width:700px){.pg-cols{flex-direction:column;height:auto}.pg-col{flex-direction:row;justify-content:space-between;padding:10px 12px;min-height:64px}.pg-tools{flex-direction:row;margin:0;opacity:1}.pg-col:hover{flex-grow:1}}
`;

type Mode = 'auto' | 'analogous' | 'monochromatic' | 'complementary' | 'split' | 'triadic' | 'tetradic' | 'shades';
const OFFSETS: Record<Exclude<Mode, 'auto'>, number[]> = {
  analogous: [0, 30, -30, 60, -60, 15, -15, 45, -45, 75],
  monochromatic: [0],
  shades: [0],
  complementary: [0, 180],
  split: [0, 150, 210],
  triadic: [0, 120, 240],
  tetradic: [0, 90, 180, 270],
};

interface Slot {
  hex: string;
  locked: boolean;
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles({ id: 'palette', css: CSS });
  const saved = persisted<{ slots: Slot[]; mode: Mode } | null>('palette:last', null);
  let mode: Mode = saved.get()?.mode ?? 'auto';
  let slots: Slot[] = saved.get()?.slots ?? [];
  const history: Slot[][] = [];

  const modeSel = select(
    [
      { value: 'auto', label: 'Auto (surprise me)' },
      { value: 'analogous', label: 'Analogous' },
      { value: 'monochromatic', label: 'Monochromatic' },
      { value: 'complementary', label: 'Complementary' },
      { value: 'split', label: 'Split complementary' },
      { value: 'triadic', label: 'Triadic' },
      { value: 'tetradic', label: 'Tetradic (square)' },
      { value: 'shades', label: 'Shades' },
    ],
    { value: mode, onChange: (v) => ((mode = v as Mode), shuffle()) },
  );
  const base = colorField({
    value: slots[0]?.hex ?? '#6d5efc',
    onInput: (c) => {
      pushHistory();
      if (!slots.length) slots = [{ hex: toHex(c), locked: true }];
      slots[0] = { hex: toHex({ ...c, a: 1 }), locked: true };
      generate();
    },
  });
  const minus = button('', { icon: 'minus', title: 'Fewer colors', onClick: () => setCount(slots.length - 1) });
  const plus = button('', { icon: 'plus', title: 'More colors', onClick: () => setCount(slots.length + 1) });
  const countLbl = h('span', { style: 'min-width:22px;text-align:center;font-weight:700' });
  const shuffleBtn = button('Shuffle', { variant: 'primary', icon: 'shuffle', title: 'Generate a new palette (Space)', onClick: () => shuffle() });
  const undoBtn = button('', { icon: 'undo-2', title: 'Undo', onClick: () => undo() });
  const cols = h('div', { class: 'pg-cols' });
  const code = codePanel('Export');

  function pushHistory() {
    history.push(slots.map((s) => ({ ...s })));
    if (history.length > 50) history.shift();
    undoBtn.disabled = false;
  }
  function undo() {
    const prev = history.pop();
    if (!prev) return;
    slots = prev;
    undoBtn.disabled = !history.length;
    render();
  }
  function setCount(n: number) {
    n = Math.max(2, Math.min(10, n));
    if (n === slots.length) return;
    pushHistory();
    if (n < slots.length) {
      // remove unlocked from the end first
      while (slots.length > n) {
        const idx = [...slots].reverse().findIndex((s) => !s.locked);
        slots.splice(idx >= 0 ? slots.length - 1 - idx : slots.length - 1, 1);
      }
    } else while (slots.length < n) slots.push({ hex: '#000000', locked: false });
    generate(true);
  }

  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  function generate(onlyNew = false) {
    const n = slots.length || 5;
    if (!slots.length) slots = Array.from({ length: n }, () => ({ hex: '#000000', locked: false }));
    const anchorSlot = slots.find((s) => s.locked);
    const anchor = anchorSlot ? parseColor(anchorSlot.hex)! : fromOklch(rand(0.55, 0.75), rand(0.1, 0.18), rand(0, 360));
    const [L0, C0raw, h0] = toOklch(anchor);
    const C0 = Math.max(C0raw, 0.06);
    const m: Exclude<Mode, 'auto'> = mode === 'auto' ? (['analogous', 'complementary', 'split', 'triadic', 'tetradic', 'monochromatic'] as const)[Math.floor(Math.random() * 6)] : mode;
    const offs = OFFSETS[m];
    // Lightness ladder spread over the palette, shuffled for variety (except shades/mono which are ordered).
    const free = slots.map((s, i) => (s.locked || (onlyNew && s.hex !== '#000000') ? -1 : i)).filter((i) => i >= 0);
    const ladder = free.map((_, k) => 0.3 + ((k + 0.5) / Math.max(1, free.length)) * 0.64);
    if (m !== 'shades' && m !== 'monochromatic') ladder.sort(() => Math.random() - 0.5);
    free.forEach((slotIdx, k) => {
      const off = offs[(slotIdx + (anchorSlot ? 1 : 0)) % offs.length];
      let L = ladder[k];
      let C = C0 * rand(0.7, 1.15);
      if (m === 'shades') C = C0 * (1 - Math.abs(L - 0.6) * 1.2);
      if (m === 'monochromatic') C = C0 * rand(0.35, 1);
      if (Math.abs(L - L0) < 0.04 && off === 0) L = Math.min(0.95, L + 0.12);
      const hue = h0 + off + (m === 'shades' ? 0 : rand(-8, 8));
      slots[slotIdx] = { hex: toHex(fromOklch(L, Math.max(0, C), hue)), locked: false };
    });
    render();
  }
  function shuffle() {
    pushHistory();
    generate();
  }

  function render() {
    saved.set({ slots, mode });
    countLbl.textContent = String(slots.length);
    minus.disabled = slots.length <= 2;
    plus.disabled = slots.length >= 10;
    setChildren(
      cols,
      slots.map((s, i) => {
        const c = parseColor(s.hex)!;
        const ink = readableOn(c);
        const named = nearestNamed(c);
        const picker = h('input', { type: 'color', 'aria-label': 'Adjust color', value: s.hex });
        picker.addEventListener('input', () => {
          slots[i] = { hex: picker.value, locked: true };
          col.style.background = picker.value;
          hexBtn.textContent = picker.value.replace('#', '').toUpperCase();
        });
        picker.addEventListener('change', () => render());
        const hexBtn = h(
          'button',
          {
            type: 'button',
            class: 'pg-hex',
            title: 'Copy HEX',
            onClick: async () => {
              await copyText(s.hex);
              toast(`Copied ${s.hex}`);
            },
          },
          s.hex.replace('#', '').toUpperCase(),
        );
        const col = h(
          'div',
          { class: 'pg-col' + (s.locked ? ' locked' : ''), style: { background: s.hex, color: ink } },
          h(
            'div',
            { class: 'pg-tools' },
            h('button', { type: 'button', class: 'pg-lock', title: s.locked ? 'Unlock' : 'Lock (keep when shuffling)', 'aria-pressed': String(s.locked), onClick: () => ((s.locked = !s.locked), render()) }, icon(s.locked ? 'lock' : 'lock-open')),
            h('label', { title: 'Adjust color' }, icon('pipette'), picker),
            h('button', { type: 'button', title: 'Copy', onClick: async () => (await copyText(s.hex), toast(`Copied ${s.hex}`)) }, icon('copy')),
            slots.length > 2
              ? h('button', { type: 'button', title: 'Remove', onClick: () => (pushHistory(), slots.splice(i, 1), render()) }, icon('x'))
              : null,
          ),
          hexBtn,
          h('div', { class: 'pg-name', title: named.name }, named.name),
        );
        return col;
      }),
    );
    if (slots[0]) base.set(slots[0].hex);
    updateCode();
  }

  function updateCode() {
    const list = slots.map((s) => s.hex);
    const names = slots.map((s) => nearestNamed(parseColor(s.hex)!).name);
    const tabsList: CodeTab[] = [
      { label: 'CSS', code: `:root {\n${list.map((x, i) => `  --color-${i + 1}: ${x}; /* ${names[i]} */`).join('\n')}\n}`, filename: 'palette.css' },
      { label: 'Tailwind v4', code: `@theme {\n${list.map((x, i) => `  --color-palette-${i + 1}: ${x};`).join('\n')}\n}`, filename: 'palette.css' },
      {
        label: 'Tailwind v3',
        code: `// tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n        palette: {\n${list.map((x, i) => `          ${i + 1}: '${x}',`).join('\n')}\n        },\n      },\n    },\n  },\n};`,
        filename: 'tailwind.palette.js',
      },
      { label: 'SCSS', code: list.map((x, i) => `$color-${i + 1}: ${x};`).join('\n'), filename: 'palette.scss' },
      {
        label: 'JSON',
        code: JSON.stringify(
          slots.map((s, i) => {
            const c = parseColor(s.hex)!;
            return { name: names[i], hex: s.hex, rgb: fmtRgb(c), hsl: fmtHsl(c), oklch: fmtOklch(c) };
          }),
          null,
          2,
        ),
        filename: 'palette.json',
        plain: true,
      },
      { label: 'List', code: list.join(', '), filename: '', plain: true },
    ];
    code.update(tabsList);
  }

  async function exportPng() {
    const W = 1600;
    const H = 500;
    const c = createCanvas(W, H);
    const g = c.getContext('2d')!;
    const w = W / slots.length;
    slots.forEach((s, i) => {
      g.fillStyle = s.hex;
      g.fillRect(Math.floor(i * w), 0, Math.ceil(w) + 1, H);
      g.fillStyle = readableOn(parseColor(s.hex)!);
      g.font = '600 30px ui-monospace, Menlo, Consolas, monospace';
      g.textAlign = 'center';
      g.fillText(s.hex.toUpperCase(), i * w + w / 2, H - 40);
    });
    downloadBlob(await canvasToBlob(c), 'palette.png');
  }
  function exportSvg() {
    const W = 1000;
    const w = W / slots.length;
    const rects = slots
      .map(
        (s, i) =>
          `<rect x="${(i * w).toFixed(2)}" y="0" width="${(w + 0.5).toFixed(2)}" height="300" fill="${s.hex}"/><text x="${(i * w + w / 2).toFixed(2)}" y="275" fill="${readableOn(parseColor(s.hex)!)}" font-family="monospace" font-size="18" text-anchor="middle">${s.hex.toUpperCase()}</text>`,
      )
      .join('');
    downloadBlob(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 300" width="${W}" height="300">${rects}</svg>`], { type: 'image/svg+xml' }), 'palette.svg');
  }

  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (e.code !== 'Space' || /INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName) || t.isContentEditable || !cols.isConnected) return;
    e.preventDefault();
    shuffle();
  };
  document.addEventListener('keydown', onKey);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', onKey));

  root.append(
    stack(
      panel(
        null,
        h(
          'div',
          { class: 'pg-bar' },
          field('Harmony', modeSel),
          field('Base color', base.el),
          field('Colors', h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, minus, countLbl, plus)),
          h('div', { class: 'tk-row', style: 'margin-left:auto' }, undoBtn, shuffleBtn),
        ),
        h('div', { class: 'tk-hint', style: 'margin-top:10px' }, 'Press ', h('span', { class: 'ds-kbd' }, 'Space'), ' to shuffle. Lock colors you like to keep them. Click a HEX code to copy it.'),
      ),
      cols,
      code.el,
      panel('Download', h('div', { class: 'tk-row' }, button('PNG image', { icon: 'download', onClick: () => exportPng() }), button('SVG', { icon: 'download', onClick: () => exportSvg() }))),
    ),
  );
  undoBtn.disabled = true;
  if (slots.length) render();
  else {
    slots = Array.from({ length: 5 }, (_, i) => ({ hex: '#000000', locked: i === 0 }));
    slots[0].hex = '#6d5efc';
    mode = 'analogous';
    modeSel.value = mode;
    generate();
    slots[0].locked = false;
    mode = 'auto';
    modeSel.value = 'auto';
    render();
  }
};

export default mount;
