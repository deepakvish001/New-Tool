/**
 * UI building blocks shared by the custom images-b tools:
 * before/after compare slider, export (format + quality) controls,
 * canvas encoding / clipboard helpers, and a small "editor canvas" helper.
 */
import {
  h,
  setChildren,
  select,
  segmented,
  canvasToBlob,
  canEncode,
  toast,
  baseName,
  createCanvas,
} from '../../lib/ui';

export type OutFormat = 'png' | 'jpeg' | 'webp';
export const MIME: Record<OutFormat, string> = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp' };
export const EXT: Record<OutFormat, string> = { png: 'png', jpeg: 'jpg', webp: 'webp' };

export function formatOfFile(f?: File | null): OutFormat {
  if (!f) return 'png';
  if (f.type === 'image/jpeg') return 'jpeg';
  if (f.type === 'image/webp') return 'webp';
  return 'png';
}

/** Encode a canvas. JPEG gets a background (default white) since it has no transparency. */
export async function encodeCanvas(c: HTMLCanvasElement, fmt: OutFormat, quality = 0.92, jpegBg = '#ffffff'): Promise<Blob> {
  let f = fmt;
  if (f !== 'png' && !(await canEncode(MIME[f]))) {
    toast(`${f.toUpperCase()} is not supported by this browser, saving PNG instead`, 'error', 3500);
    f = 'png';
  }
  let canvas = c;
  if (f === 'jpeg') {
    canvas = createCanvas(c.width, c.height);
    const g = canvas.getContext('2d')!;
    g.fillStyle = jpegBg;
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(c, 0, 0);
  }
  return canvasToBlob(canvas, MIME[f], f === 'png' ? undefined : quality);
}

/** Copy a canvas to the clipboard as PNG (where supported). */
export async function copyCanvas(c: HTMLCanvasElement): Promise<boolean> {
  try {
    const CI = (window as any).ClipboardItem;
    if (!CI || !navigator.clipboard?.write) throw new Error('unsupported');
    const blob = await canvasToBlob(c, 'image/png');
    await navigator.clipboard.write([new CI({ 'image/png': blob })]);
    toast('Image copied to clipboard');
    return true;
  } catch {
    toast('Copying images is not supported in this browser. Use Download instead.', 'error', 3500);
    return false;
  }
}

/** Format + quality controls. `sameAs` enables "Same as input". */
export function exportControls(o: { sameAs?: boolean; value?: OutFormat | 'same'; formats?: OutFormat[]; quality?: number } = {}) {
  const formats = o.formats ?? ['png', 'jpeg', 'webp'];
  const fmtSel = select(
    [
      ...(o.sameAs ? [{ value: 'same', label: 'Same as input' }] : []),
      ...formats.map((f) => ({ value: f, label: f === 'jpeg' ? 'JPG' : f.toUpperCase() })),
    ],
    { value: o.value ?? (o.sameAs ? 'same' : 'png'), onChange: () => sync() },
  );
  const q = h('input', { type: 'range', class: 'tk-range', min: 0.3, max: 1, step: 0.01 }) as HTMLInputElement;
  q.value = String(o.quality ?? 0.92);
  const qVal = h('span', { class: 'tk-val' }, Math.round(Number(q.value) * 100) + '%');
  q.addEventListener('input', () => (qVal.textContent = Math.round(Number(q.value) * 100) + '%'));
  const qField = h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Quality', qVal), q);
  let file: File | null = null;
  const fmt = (): OutFormat => (fmtSel.value === 'same' ? formatOfFile(file) : (fmtSel.value as OutFormat));
  function sync() {
    qField.hidden = fmt() === 'png';
  }
  sync();
  const el = h(
    'div',
    { class: 'tk-options stack' },
    h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Format'), fmtSel),
    qField,
  );
  return {
    el,
    format: fmt,
    quality: () => Number(q.value),
    setFile(f: File | null) {
      file = f;
      sync();
    },
    /** File name with the chosen extension. `base` must already be without extension. */
    name: (base: string, suffix = '') => `${base}${suffix}.${EXT[fmt()]}`,
    encode: (c: HTMLCanvasElement, bg?: string) => encodeCanvas(c, fmt(), Number(q.value), bg),
  };
}

/**
 * Before/after compare view with a draggable divider.
 * Modes: split (slider), result only, original only.
 */
export function compareView() {
  let pos = 50;
  const stage = h('div', {
    style: 'position:relative;display:inline-block;max-width:100%;line-height:0;touch-action:none;cursor:ew-resize;user-select:none',
  });
  const afterHolder = h('div', { style: 'line-height:0' });
  const beforeHolder = h('div', { style: 'position:absolute;inset:0;line-height:0;pointer-events:none' });
  const line = h('div', {
    style:
      'position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.25);pointer-events:none',
  });
  const knob = h(
    'div',
    {
      style:
        'position:absolute;top:50%;left:50%;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.35);display:grid;place-items:center;color:#333;font:700 12px/1 system-ui',
    },
    '⇔',
  );
  line.append(knob);
  const tag = (t: string, side: 'left' | 'right') =>
    h(
      'span',
      {
        style: `position:absolute;top:8px;${side}:8px;padding:3px 8px;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;font:600 11px/1.4 system-ui;pointer-events:none;letter-spacing:.02em`,
      },
      t,
    );
  const tBefore = tag('Original', 'left');
  const tAfter = tag('Result', 'right');
  stage.append(afterHolder, beforeHolder, line, tBefore, tAfter);
  const box = h('div', { class: 'tk-preview', style: 'min-height:260px' }, stage);
  let mode: 'split' | 'result' | 'original' = 'split';
  const modeSel = segmented(
    [
      { value: 'split', label: 'Compare' },
      { value: 'result', label: 'Result' },
      { value: 'original', label: 'Original' },
    ],
    { value: 'split', onChange: (v) => ((mode = v as any), apply()) },
  );
  function apply() {
    const split = mode === 'split';
    line.hidden = !split;
    tBefore.hidden = !split;
    tAfter.hidden = !split;
    stage.style.cursor = split ? 'ew-resize' : 'default';
    const clip = mode === 'original' ? 'none' : mode === 'result' ? 'inset(0 100% 0 0)' : `inset(0 ${100 - pos}% 0 0)`;
    beforeHolder.style.clipPath = clip;
    beforeHolder.style.visibility = mode === 'result' ? 'hidden' : 'visible';
    line.style.left = pos + '%';
  }
  const setFromEvent = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    pos = Math.max(0, Math.min(100, ((e.clientX - r.left) / Math.max(1, r.width)) * 100));
    apply();
  };
  stage.addEventListener('pointerdown', (e) => {
    if (mode !== 'split') return;
    stage.setPointerCapture(e.pointerId);
    setFromEvent(e);
  });
  stage.addEventListener('pointermove', (e) => {
    if (mode === 'split' && stage.hasPointerCapture(e.pointerId)) setFromEvent(e);
  });
  const fit = (el: HTMLElement, abs: boolean) => {
    el.style.display = 'block';
    if (abs) {
      el.style.width = '100%';
      el.style.height = '100%';
    } else {
      el.style.maxWidth = '100%';
      el.style.maxHeight = '70vh';
      el.style.height = 'auto';
    }
  };
  apply();
  return {
    el: box,
    modeSel,
    set(before: HTMLCanvasElement | HTMLImageElement | null, after: HTMLCanvasElement) {
      fit(after, false);
      setChildren(afterHolder, after);
      if (before) {
        fit(before, true);
        setChildren(beforeHolder, before);
      } else setChildren(beforeHolder);
      apply();
    },
  };
}

/** A clickable gallery card with a thumbnail canvas and a label. */
export function galleryCard(label: string, onClick: () => void) {
  const thumb = h('div', {
    style:
      'aspect-ratio:1;background:var(--checker);display:grid;place-items:center;overflow:hidden;border-radius:calc(var(--radius) - 4px)',
  });
  const card = h(
    'button',
    {
      type: 'button',
      class: 'fx-card',
      style:
        'display:flex;flex-direction:column;gap:6px;padding:6px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);cursor:pointer;font:inherit;font-size:.75rem;font-weight:600;color:var(--text-2);text-align:center;min-width:0',
      onClick,
    },
    thumb,
    h('span', { style: 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis' }, label),
  );
  return {
    el: card,
    setThumb(c: HTMLCanvasElement) {
      c.style.width = '100%';
      c.style.height = '100%';
      c.style.objectFit = 'cover';
      c.style.display = 'block';
      setChildren(thumb, c);
    },
    setSelected(on: boolean) {
      card.style.borderColor = on ? 'var(--accent)' : 'var(--border)';
      card.style.boxShadow = on ? 'var(--ring)' : 'none';
      card.style.color = on ? 'var(--text)' : 'var(--text-2)';
      card.setAttribute('aria-pressed', String(on));
    },
  };
}

/** Grid container for gallery cards. */
export const galleryGrid = (min = 92) =>
  h('div', { style: `display:grid;grid-template-columns:repeat(auto-fill,minmax(${min}px,1fr));gap:8px` });

/** Run tasks one at a time without freezing the page. */
export function idleQueue() {
  let token = 0;
  return {
    run(tasks: (() => void)[]) {
      const my = ++token;
      let i = 0;
      const step = () => {
        if (my !== token) return;
        const t0 = performance.now();
        while (i < tasks.length && performance.now() - t0 < 12) tasks[i++]();
        if (i < tasks.length) setTimeout(step, 0);
      };
      setTimeout(step, 0);
    },
    cancel() {
      token++;
    },
  };
}

/** Fit a canvas to the screen for display (CSS only). */
export function displayCanvas(c: HTMLCanvasElement, maxH = '70vh') {
  c.style.maxWidth = '100%';
  c.style.maxHeight = maxH;
  c.style.height = 'auto';
  c.style.display = 'block';
  return c;
}

/** Convert pointer coordinates to canvas pixel coordinates. */
export function canvasPoint(c: HTMLCanvasElement, e: PointerEvent | MouseEvent) {
  const r = c.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / Math.max(1, r.width)) * c.width, y: ((e.clientY - r.top) / Math.max(1, r.height)) * c.height, scale: c.width / Math.max(1, r.width) };
}

/** Common font choices for text tools (system fonts + the site's Inter). */
export const FONT_CHOICES: { value: string; label: string }[] = [
  { value: 'Impact, Haettenschweiler, "Arial Narrow Bold", "Arial Black", sans-serif', label: 'Impact (meme)' },
  { value: '"Inter Variable", Inter, system-ui, sans-serif', label: 'Inter' },
  { value: 'Arial, Helvetica, sans-serif', label: 'Arial / Helvetica' },
  { value: '"Arial Black", "Arial Bold", Gadget, sans-serif', label: 'Arial Black' },
  { value: 'Verdana, Geneva, sans-serif', label: 'Verdana' },
  { value: '"Trebuchet MS", "Lucida Grande", sans-serif', label: 'Trebuchet' },
  { value: 'Georgia, "Times New Roman", serif', label: 'Georgia (serif)' },
  { value: '"Times New Roman", Times, serif', label: 'Times New Roman' },
  { value: '"Courier New", Courier, monospace', label: 'Courier (typewriter)' },
  { value: '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace', label: 'JetBrains Mono' },
  { value: '"Comic Sans MS", "Comic Sans", "Chalkboard SE", "Comic Neue", cursive', label: 'Comic Sans' },
  { value: '"Segoe Print", "Bradley Hand", "Brush Script MT", "Snell Roundhand", cursive', label: 'Handwriting' },
];

/**
 * Small responsive helpers that the shared kit does not have:
 *  .fx-sticky       – sticky preview column on desktop only
 *  .fx-mobile-first – show this column first when the side layout collapses on phones
 */
export function ensureFxStyles() {
  if (document.getElementById('fx-styles')) return;
  const st = document.createElement('style');
  st.id = 'fx-styles';
  st.textContent =
    '@media (min-width: 861px){.fx-sticky{position:sticky;top:calc(var(--header-h, 62px) + 12px)}}' +
    '@media (max-width: 860px){.fx-mobile-first{order:-1}}';
  document.head.append(st);
}
/** Mark an element as preview column: sticky on desktop, first on phones. */
export function previewColumn<T extends HTMLElement>(el: T, sticky = true): T {
  ensureFxStyles();
  el.classList.add('fx-mobile-first');
  if (sticky) el.classList.add('fx-sticky');
  return el;
}
