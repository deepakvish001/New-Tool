/** PDF Screenshot, Presentation Mode, Compare PDFs, Extract Images and Grayscale PDF. */
import type { ToolMount, ToolContext } from '../types';
import { fileTool } from '../../lib/factories';
import { h, stack, panel, dropzone, button, setChildren, segmented, range, select, icon, notice, toast, downloadBlob, formatBytes, busy, statGrid, debounce, tabs, fmt } from '../../lib/ui';
import { PdfSource, PDFDocument, PL, saveLib } from './_doc';
import { forEachImage } from './_images';
import { pageText } from './_pdfjs';
import { PDF_ACCEPT, resultPanel, outName, plural, showError, injectCss, group, type OutFile } from './_ui';

/** Single-PDF loader shell used by the viewer tools. */
function single(ctx: ToolContext, label: string, onLoad: (s: PdfSource, change: () => void) => Promise<void> | void) {
  const work = h('div', { class: 'tk-col' });
  let src: PdfSource | null = null;
  const drop = dropzone({
    accept: PDF_ACCEPT,
    ctx,
    label,
    onFiles: async (f) => {
      setChildren(work, h('div', { class: 'tk-row' }, h('div', { class: 'pdfx-spin' }), h('span', { class: 'tk-hint' }, `Opening ${f[0].name}…`)));
      try {
        src?.destroy();
        src = await PdfSource.open(f[0]);
        drop.hidden = true;
        await onLoad(src, () => {
          drop.hidden = false;
          drop.click();
        });
      } catch (e) {
        drop.hidden = false;
        showError(work, e);
      }
    },
  });
  return { drop, work, destroy: () => src?.destroy() };
}

function pager(count: number, onChange: (i: number) => void) {
  let cur = 0;
  const label = h('span', { class: 'tk-hint', style: 'min-width:90px;text-align:center' });
  const sel = select(Array.from({ length: count }, (_, i) => ({ value: String(i), label: `Page ${i + 1}` })), { attrs: { 'aria-label': 'Page', style: 'height:32px;width:auto' }, onChange: (v) => go(Number(v)) });
  const prev = button('', { size: 'sm', icon: 'chevron-left', title: 'Previous page', onClick: () => go(cur - 1) });
  const next = button('', { size: 'sm', icon: 'chevron-right', title: 'Next page', onClick: () => go(cur + 1) });
  function go(i: number) {
    cur = Math.max(0, Math.min(count - 1, i));
    sel.value = String(cur);
    label.textContent = `of ${count}`;
    prev.disabled = cur === 0;
    next.disabled = cur === count - 1;
    onChange(cur);
  }
  return { el: h('div', { class: 'tk-row', style: 'gap:6px' }, prev, sel, label, next), go, get: () => cur };
}

// ---------------------------------------------------------------------------
// Screenshot
// ---------------------------------------------------------------------------
const SHOT_CSS = `
.pdfx-shot{position:relative;display:inline-block;max-width:100%;user-select:none;touch-action:none;cursor:crosshair}
.pdfx-shot canvas{display:block;max-width:100%;height:auto;box-shadow:0 2px 14px rgba(0,0,0,.18)}
.pdfx-shot .pdfx-sel{position:absolute;border:2px solid var(--accent);box-shadow:0 0 0 9999px rgba(10,10,30,.45);pointer-events:none}
.pdfx-shot-wrap{display:flex;justify-content:center;background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:14px;overflow:auto;max-height:75vh}
`;
const screenshot: ToolMount = (root, ctx) => {
  injectCss('pdfx-shot-css', SHOT_CSS);
  const out = h('div', { class: 'tk-col' });
  const shell = single(ctx, 'Drop a PDF to capture part of a page', async (s, change) => {
    let dpi = 300;
    let fmtSel = 'png';
    let sel: { x: number; y: number; w: number; h: number } | null = null; // fractions
    const canvasHolder = h('div', { class: 'pdfx-shot' });
    const selEl = h('div', { class: 'pdfx-sel', hidden: true });
    const info = h('span', { class: 'tk-hint' });
    let page = 0;
    async function show(i: number) {
      page = i;
      sel = null;
      selEl.hidden = true;
      const c = await s.render(i, { width: Math.min(1100, canvasHolder.parentElement?.clientWidth ?? 900) * Math.min(2, devicePixelRatio || 1) });
      c.style.width = `${c.width / Math.min(2, devicePixelRatio || 1)}px`;
      setChildren(canvasHolder, c, selEl);
      updateInfo();
    }
    async function updateInfo() {
      const inf = await s.pageInfo(page);
      const f = sel ?? { x: 0, y: 0, w: 1, h: 1 };
      info.textContent = `${sel ? 'Selection' : 'Whole page'}: ${Math.round(((f.w * inf.width) / 72) * dpi)} × ${Math.round(((f.h * inf.height) / 72) * dpi)} px`;
    }
    canvasHolder.addEventListener('pointerdown', (e) => {
      const r = canvasHolder.getBoundingClientRect();
      const sx = (e.clientX - r.left) / r.width;
      const sy = (e.clientY - r.top) / r.height;
      canvasHolder.setPointerCapture(e.pointerId);
      const move = (ev: PointerEvent) => {
        const x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
        const y = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height));
        sel = { x: Math.min(sx, x), y: Math.min(sy, y), w: Math.abs(x - sx), h: Math.abs(y - sy) };
        selEl.hidden = false;
        Object.assign(selEl.style, { left: `${sel.x * 100}%`, top: `${sel.y * 100}%`, width: `${sel.w * 100}%`, height: `${sel.h * 100}%` });
        updateInfo();
      };
      const up = () => {
        canvasHolder.removeEventListener('pointermove', move);
        canvasHolder.removeEventListener('pointerup', up);
        if (sel && (sel.w < 0.01 || sel.h < 0.01)) {
          sel = null;
          selEl.hidden = true;
          updateInfo();
        }
      };
      canvasHolder.addEventListener('pointermove', move);
      canvasHolder.addEventListener('pointerup', up);
    });
    async function capture(): Promise<Blob> {
      const inf = await s.pageInfo(page);
      const f = sel ?? { x: 0, y: 0, w: 1, h: 1 };
      // Render only as much as needed: full page at dpi (cap by canvas limits inside renderPage).
      const c = await s.render(page, { scale: dpi / 72, intent: 'print' });
      const out2 = document.createElement('canvas');
      out2.width = Math.max(1, Math.round(f.w * c.width));
      out2.height = Math.max(1, Math.round(f.h * c.height));
      const g = out2.getContext('2d')!;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, out2.width, out2.height);
      g.drawImage(c, Math.round(f.x * c.width), Math.round(f.y * c.height), out2.width, out2.height, 0, 0, out2.width, out2.height);
      c.width = c.height = 0;
      void inf;
      const blob = await new Promise<Blob | null>((r) => out2.toBlob(r, `image/${fmtSel}`, 0.92));
      if (!blob) throw new Error('The capture is too large. Choose a lower resolution.');
      return blob;
    }
    const p = pager(s.pageCount, show);
    const dlBtn = button('Download image', {
      variant: 'primary',
      icon: 'download',
      onClick: () =>
        busy(dlBtn, async () => {
          try {
            const b = await capture();
            downloadBlob(b, outName(s.name, `-page${page + 1}${sel ? '-area' : ''}`, fmtSel === 'jpeg' ? 'jpg' : 'png'));
          } catch (e) {
            showError(out, e);
          }
        }),
    });
    const copyBtn = button('Copy', {
      icon: 'copy',
      onClick: () =>
        busy(copyBtn, async () => {
          try {
            const prevFmt = fmtSel;
            fmtSel = 'png';
            const b = await capture();
            fmtSel = prevFmt;
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]);
            toast('Image copied to the clipboard');
          } catch {
            toast('Your browser blocked clipboard access. Use Download instead.', 'error');
          }
        }),
    });
    setChildren(
      shell.work,
      h('div', { class: 'tk-row between' }, p.el, button('Open another PDF', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: change })),
      panel(
        'Settings',
        h(
          'div',
          { class: 'tk-row', style: 'gap:16px' },
          group('Resolution', segmented(['150', '300', '600'].map((v) => ({ value: v, label: `${v} DPI` })), { value: '300', onChange: (v) => ((dpi = Number(v)), updateInfo()) })),
          group('Format', segmented([{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPG' }], { value: 'png', onChange: (v) => (fmtSel = v) })),
          h('div', { class: 'tk-row' }, dlBtn, copyBtn, button('Clear selection', { variant: 'ghost', onClick: () => ((sel = null), (selEl.hidden = true), updateInfo()) })),
        ),
        h('div', { style: 'margin-top:8px' }, info),
      ),
      h('div', { class: 'tk-hint' }, 'Drag on the page to select an area. Without a selection, the whole page is captured.'),
      h('div', { class: 'pdfx-shot-wrap' }, canvasHolder),
      out,
    );
    p.go(0);
  });
  root.append(stack(shell.drop, shell.work));
  return shell.destroy;
};

// ---------------------------------------------------------------------------
// Presentation mode
// ---------------------------------------------------------------------------
const PRES_CSS = `
.pdfx-pres{position:fixed;inset:0;z-index:1000;background:#000;display:flex;align-items:center;justify-content:center;cursor:none}
.pdfx-pres.cursor{cursor:default}
.pdfx-pres canvas{max-width:100vw;max-height:100vh;display:block}
.pdfx-pres.white{background:#fff}.pdfx-pres.blank canvas{visibility:hidden}
.pdfx-pres .pdfx-hud{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:rgba(20,20,30,.78);color:#fff;border-radius:12px;padding:6px 10px;display:flex;gap:10px;align-items:center;font:600 13px/1 var(--font);opacity:0;transition:opacity .25s}
.pdfx-pres.cursor .pdfx-hud{opacity:1}
.pdfx-pres .pdfx-hud button{background:transparent;border:0;color:#fff;cursor:pointer;padding:6px;border-radius:8px;display:grid;place-items:center}
.pdfx-pres .pdfx-hud button:hover{background:rgba(255,255,255,.15)}
.pdfx-pres .pdfx-laser{position:fixed;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:radial-gradient(circle,#ff2d2d 0 35%,rgba(255,0,0,.35) 60%,transparent 70%);pointer-events:none;display:none}
.pdfx-pres.laser .pdfx-laser{display:block}
.pdfx-pres .pdfx-grid{position:fixed;inset:0;background:rgba(0,0,0,.92);overflow:auto;display:none;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:16px;padding:30px;cursor:default}
.pdfx-pres.overview .pdfx-grid{display:grid}
.pdfx-pres .pdfx-grid button{background:#222;border:2px solid transparent;border-radius:8px;padding:6px;cursor:pointer;color:#ddd;font-size:12px}
.pdfx-pres .pdfx-grid button.cur{border-color:#8a7dff}
.pdfx-pres .pdfx-grid img{width:100%;aspect-ratio:4/3;object-fit:contain;background:#111}
.pdfx-pres-start{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:14px;align-items:start}
@media (max-width:860px){.pdfx-pres-start{grid-template-columns:minmax(0,1fr)}}
.pdfx-pres-start canvas{max-width:100%;height:auto;box-shadow:0 2px 14px rgba(0,0,0,.2);border-radius:4px}
`;
const presentation: ToolMount = (root, ctx) => {
  injectCss('pdfx-pres-css', PRES_CSS);
  const shell = single(ctx, 'Drop a PDF to present', async (s, change) => {
    const prev = h('div', { style: 'display:flex;justify-content:center' });
    s.render(0, { width: 900 }).then((c) => setChildren(prev, c));
    const startAt = select(Array.from({ length: s.pageCount }, (_, i) => ({ value: String(i), label: `Start at page ${i + 1}` })), { attrs: { 'aria-label': 'Start page' } });
    setChildren(
      shell.work,
      h(
        'div',
        { class: 'pdfx-pres-start' },
        panel(s.name, prev),
        panel(
          'Present',
          h(
            'div',
            { class: 'tk-col' },
            button('Start presentation', { variant: 'primary', size: 'lg', icon: 'play', onClick: () => present(s, Number(startAt.value)) }),
            startAt,
            h('div', { class: 'tk-hint' }, `${plural(s.pageCount, 'slide')}`),
            h(
              'div',
              { class: 'tk-kv', style: 'font-size:.8rem' },
              ...[
                ['→ Space PgDn', 'Next'],
                ['← PgUp', 'Previous'],
                ['Home / End', 'First / last'],
                ['number + Enter', 'Go to slide'],
                ['G', 'Slide overview'],
                ['L', 'Laser pointer'],
                ['B / W', 'Black / white screen'],
                ['T', 'Reset timer'],
                ['Esc', 'Exit'],
              ].flatMap(([k, v]) => [h('div', null, k), h('div', null, v)]),
            ),
            button('Open another PDF', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: change }),
          ),
        ),
      ),
    );
  });

  function present(s: PdfSource, start: number) {
    let cur = start;
    let typed = '';
    const canvas = h('canvas');
    const laser = h('div', { class: 'pdfx-laser' });
    const counter = h('span');
    const timerEl = h('span', { style: 'font-variant-numeric:tabular-nums;opacity:.8' });
    const grid = h('div', { class: 'pdfx-grid' });
    const hudBtn = (ic: string, title: string, fn: () => void) => h('button', { type: 'button', title, 'aria-label': title, onClick: (e: Event) => (e.stopPropagation(), fn()) }, icon(ic));
    const hud = h(
      'div',
      { class: 'pdfx-hud' },
      hudBtn('chevron-left', 'Previous', () => go(cur - 1)),
      counter,
      hudBtn('chevron-right', 'Next', () => go(cur + 1)),
      timerEl,
      hudBtn('grid-3x3', 'Overview (G)', () => toggleOverview()),
      hudBtn('circle-dot', 'Laser pointer (L)', () => el.classList.toggle('laser')),
      hudBtn('x', 'Exit (Esc)', () => exit()),
    );
    const el = h('div', { class: 'pdfx-pres', role: 'dialog', 'aria-label': 'Presentation', tabindex: -1 }, canvas, grid, laser, hud);
    document.body.append(el);
    el.focus();
    const cache = new Map<number, Promise<HTMLCanvasElement>>();
    const dpr = Math.min(2, devicePixelRatio || 1);
    const renderFor = (i: number) => {
      let p = cache.get(i);
      if (!p) {
        p = s.render(i, { fit: { w: innerWidth * dpr, h: innerHeight * dpr } });
        cache.set(i, p);
        if (cache.size > 6) cache.delete(cache.keys().next().value!);
      }
      return p;
    };
    async function go(i: number) {
      cur = Math.max(0, Math.min(s.pageCount - 1, i));
      counter.textContent = `${cur + 1} / ${s.pageCount}`;
      const c = await renderFor(cur);
      if (i !== cur && cur !== Math.max(0, Math.min(s.pageCount - 1, i))) return;
      canvas.width = c.width;
      canvas.height = c.height;
      canvas.getContext('2d')!.drawImage(c, 0, 0);
      const scale = Math.min(innerWidth / c.width, innerHeight / c.height);
      canvas.style.width = `${c.width * scale}px`;
      canvas.style.height = `${c.height * scale}px`;
      if (cur + 1 < s.pageCount) renderFor(cur + 1);
    }
    const t0 = Date.now();
    let tStart = t0;
    const timer = setInterval(() => {
      const sec = Math.floor((Date.now() - tStart) / 1000);
      timerEl.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    }, 500);
    let hideT: any;
    const onMove = (e: PointerEvent) => {
      el.classList.add('cursor');
      laser.style.left = `${e.clientX}px`;
      laser.style.top = `${e.clientY}px`;
      clearTimeout(hideT);
      hideT = setTimeout(() => el.classList.remove('cursor'), 2000);
    };
    el.addEventListener('pointermove', onMove);
    let touchX = 0;
    el.addEventListener('touchstart', (e) => (touchX = e.touches[0].clientX), { passive: true });
    el.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1));
    });
    canvas.addEventListener('click', (e) => {
      if (el.classList.contains('laser')) return;
      go(cur + (e.clientX > innerWidth / 3 ? 1 : -1));
    });
    function toggleOverview() {
      const on = el.classList.toggle('overview');
      if (!on) return;
      setChildren(
        grid,
        Array.from({ length: s.pageCount }, (_, i) => {
          const img = h('img', { alt: `Slide ${i + 1}` });
          s.render(i, { fit: { w: 360, h: 270 } }).then((c) => c.toBlob((b) => b && (img.src = URL.createObjectURL(b)), 'image/jpeg', 0.8));
          return h('button', { type: 'button', class: i === cur ? 'cur' : '', onClick: () => (el.classList.remove('overview'), go(i)) }, img, h('div', null, String(i + 1)));
        }),
      );
    }
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      if (/^\d$/.test(k)) {
        typed += k;
        return;
      }
      if (k === 'Enter' && typed) {
        go(Number(typed) - 1);
        typed = '';
        return;
      }
      typed = '';
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'n'].includes(k)) go(cur + 1);
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'p'].includes(k)) go(cur - 1);
      else if (k === 'Home') go(0);
      else if (k === 'End') go(s.pageCount - 1);
      else if (k === 'b' || k === 'B' || k === '.') el.classList.toggle('blank'), el.classList.remove('white');
      else if (k === 'w' || k === 'W' || k === ',') (el.classList.toggle('white'), el.classList.toggle('blank', el.classList.contains('white')));
      else if (k === 'l' || k === 'L') el.classList.toggle('laser');
      else if (k === 'g' || k === 'G') toggleOverview();
      else if (k === 't' || k === 'T') tStart = Date.now();
      else if (k === 'Escape') {
        if (el.classList.contains('overview')) el.classList.remove('overview');
        else exit();
      } else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    const onFs = () => {
      if (!document.fullscreenElement) exit();
    };
    function exit() {
      clearInterval(timer);
      removeEventListener('resize', onResize);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      el.remove();
    }
    el.requestFullscreen?.()
      .then(() => document.addEventListener('fullscreenchange', onFs))
      .catch(() => {});
    const onResize = debounce(() => {
      cache.clear();
      go(cur);
    }, 200);
    addEventListener('resize', onResize);
    go(cur);
  }
  root.append(stack(shell.drop, shell.work));
  return shell.destroy;
};

// ---------------------------------------------------------------------------
// Compare PDFs
// ---------------------------------------------------------------------------
const CMP_CSS = `
.pdfx-cmp-view{display:flex;gap:12px;justify-content:center;align-items:flex-start;background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:14px;overflow:auto}
.pdfx-cmp-view canvas{max-width:100%;height:auto;box-shadow:0 2px 12px rgba(0,0,0,.16);background:#fff}
.pdfx-cmp-view .pdfx-cmp-side{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px}
.pdfx-cmp-stack{position:relative;display:inline-block;max-width:100%}
.pdfx-cmp-stack canvas{display:block}
.pdfx-cmp-stack canvas+canvas{position:absolute;inset:0;width:100%;height:100%}
.pdfx-diff-text{font-family:var(--mono);font-size:.84rem;white-space:pre-wrap;word-break:break-word;background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:12px;max-height:600px;overflow:auto;line-height:1.5}
.pdfx-diff-text ins{background:color-mix(in srgb,var(--success) 22%,transparent);text-decoration:none}
.pdfx-diff-text del{background:color-mix(in srgb,var(--danger) 22%,transparent)}
.pdfx-cmp-pages{display:flex;flex-wrap:wrap;gap:6px}
.pdfx-cmp-pages button{border:1px solid var(--border);background:var(--surface);border-radius:8px;padding:4px 8px;font:inherit;font-size:.78rem;cursor:pointer;color:var(--text-2)}
.pdfx-cmp-pages button.diff{border-color:color-mix(in srgb,var(--danger) 50%,transparent);color:var(--danger)}
.pdfx-cmp-pages button.same{color:var(--success)}
`;
const compare: ToolMount = (root, ctx) => {
  injectCss('pdfx-cmp-css', CMP_CSS);
  let A: PdfSource | null = null;
  let B: PdfSource | null = null;
  const work = h('div', { class: 'tk-col' });
  const slot = (label: string, set: (s: PdfSource) => void, withCtx = false) => {
    const info = h('div', { class: 'tk-hint' });
    const d = dropzone({
      accept: PDF_ACCEPT,
      label,
      compact: true,
      ctx: withCtx ? ctx : undefined,
      onFiles: async (f) => {
        try {
          const s = await PdfSource.open(f[0]);
          set(s);
          info.textContent = `${s.name} · ${plural(s.pageCount, 'page')}`;
          d.querySelector('.tk-drop-title')!.textContent = s.name;
          if (A && B) build();
        } catch (e: any) {
          toast(e.message, 'error');
        }
      },
    });
    return h('div', { class: 'tk-col', style: 'gap:6px' }, d, info);
  };
  // A file handed over from the home page goes into slot A.
  const slots = h('div', { class: 'tk-grid-2' }, slot('Original PDF (A)', (s) => ((A = s), void 0), true), slot('Changed PDF (B)', (s) => ((B = s), void 0)));

  function build() {
    const a = A!;
    const b = B!;
    const n = Math.max(a.pageCount, b.pageCount);
    let mode = 'side';
    let opacity = 0.5;
    let blink: any = null;
    const view = h('div', { class: 'pdfx-cmp-view' });
    const p = pager(n, () => show());
    const opRange = range({ min: 0, max: 100, value: 50, onInput: (v) => ((opacity = v / 100), show()) });
    const opWrap = h('label', { class: 'tk-row', style: 'gap:6px' }, h('span', { class: 'tk-hint' }, 'B opacity'), opRange);
    const pageList = h('div', { class: 'tk-col', style: 'gap:6px' });
    const textBox = h('div');
    const width = () => Math.min(1400, view.clientWidth || 900);
    async function renderOf(s: PdfSource, i: number, w: number): Promise<HTMLCanvasElement | null> {
      if (i >= s.pageCount) return null;
      return s.render(i, { width: w });
    }
    function blank(w: number, hh: number, text: string) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = hh;
      const g = c.getContext('2d')!;
      g.fillStyle = '#f3f3f3';
      g.fillRect(0, 0, w, hh);
      g.fillStyle = '#888';
      g.font = '20px sans-serif';
      g.textAlign = 'center';
      g.fillText(text, w / 2, hh / 2);
      return c;
    }
    let seq = 0;
    async function show() {
      clearInterval(blink);
      const my = ++seq;
      const i = p.get();
      opWrap.hidden = mode !== 'overlay';
      if (mode === 'text') {
        view.hidden = true;
        textBox.hidden = false;
        return;
      }
      view.hidden = false;
      textBox.hidden = true;
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = (mode === 'side' ? width() / 2 - 20 : Math.min(width() - 30, 900)) * dpr;
      const [ca, cb] = await Promise.all([renderOf(a, i, w), renderOf(b, i, w)]);
      if (my !== seq) return;
      const ref = ca ?? cb!;
      const A2 = ca ?? blank(ref.width, ref.height, 'No page in A');
      const B2 = cb ?? blank(ref.width, ref.height, 'No page in B');
      for (const c of [A2, B2]) c.style.width = `${c.width / dpr}px`;
      if (mode === 'side') {
        setChildren(view, h('div', { class: 'pdfx-cmp-side' }, h('strong', null, 'A'), A2), h('div', { class: 'pdfx-cmp-side' }, h('strong', null, 'B'), B2));
      } else if (mode === 'overlay') {
        B2.style.opacity = String(opacity);
        setChildren(view, h('div', { class: 'pdfx-cmp-stack' }, A2, B2));
      } else if (mode === 'blink') {
        let showB = false;
        B2.style.opacity = '0';
        setChildren(view, h('div', { class: 'pdfx-cmp-stack' }, A2, B2));
        blink = setInterval(() => {
          showB = !showB;
          B2.style.opacity = showB ? '1' : '0';
        }, 700);
      } else {
        const d = diffCanvas(A2, B2);
        d.canvas.style.width = `${d.canvas.width / dpr}px`;
        setChildren(view, h('div', { class: 'tk-col', style: 'align-items:center' }, h('span', { class: 'tk-hint' }, d.changed ? `${fmt(d.pct, 2)}% of the page changed (red = removed / changed in A, green = new in B)` : 'No visual differences on this page.'), d.canvas));
      }
    }
    const modes = tabs(
      [
        { id: 'side', label: 'Side by side' },
        { id: 'overlay', label: 'Overlay' },
        { id: 'blink', label: 'Blink' },
        { id: 'diff', label: 'Difference' },
        { id: 'text', label: 'Text diff' },
      ],
      { onChange: (id) => ((mode = id), show(), id === 'text' && textDiff()) },
    );
    let textDone = false;
    async function textDiff() {
      if (textDone) return;
      textDone = true;
      setChildren(textBox, h('div', { class: 'tk-row' }, h('div', { class: 'pdfx-spin' }), h('span', { class: 'tk-hint' }, 'Extracting text…')));
      const all = async (s: PdfSource) => {
        const parts: string[] = [];
        for (let i = 0; i < s.pageCount; i++) parts.push(`--- Page ${i + 1} ---\n${await pageText(await s.page(i))}`);
        return parts.join('\n\n');
      };
      const [ta, tb] = await Promise.all([all(a), all(b)]);
      const { diffWords } = await import('diff');
      const parts = diffWords(ta, tb);
      let added = 0;
      let removed = 0;
      const box = h('div', { class: 'pdfx-diff-text' });
      for (const part of parts) {
        if (part.added) {
          added += part.value.trim().split(/\s+/).filter(Boolean).length;
          box.append(h('ins', null, part.value));
        } else if (part.removed) {
          removed += part.value.trim().split(/\s+/).filter(Boolean).length;
          box.append(h('del', null, part.value));
        } else box.append(part.value);
      }
      setChildren(
        textBox,
        statGrid([
          { label: 'Words added', value: added },
          { label: 'Words removed', value: removed },
        ]),
        !added && !removed ? notice('The text of both PDFs is identical.', 'success') : null,
        box,
      );
    }
    async function scan() {
      setChildren(pageList, h('span', { class: 'tk-hint' }, 'Checking every page for differences…'));
      const btns: HTMLElement[] = [];
      let diffs = 0;
      for (let i = 0; i < n; i++) {
        let changed = true;
        let pct = 100;
        if (i < a.pageCount && i < b.pageCount) {
          const [ca, cb] = await Promise.all([a.render(i, { width: 300 }), b.render(i, { width: 300 })]);
          const d = diffCanvas(ca, cb);
          changed = d.changed;
          pct = d.pct;
        }
        if (changed) diffs++;
        btns.push(h('button', { type: 'button', class: changed ? 'diff' : 'same', title: changed ? `${fmt(pct, 1)}% changed` : 'Identical', onClick: () => p.go(i) }, `${i + 1}${changed ? ' ●' : ' ✓'}`));
      }
      setChildren(pageList, h('div', { class: 'tk-hint' }, diffs ? `${plural(diffs, 'page')} with visual differences (● = changed, ✓ = identical):` : 'All pages look identical.'), h('div', { class: 'pdfx-cmp-pages' }, btns));
    }
    setChildren(
      work,
      panel('Pages', pageList),
      h('div', { class: 'tk-row between' }, modes, h('div', { class: 'tk-row' }, opWrap, p.el)),
      view,
      textBox,
    );
    p.go(0);
    scan();
  }
  root.append(stack(notice('Add the original PDF on the left and the changed version on the right.', 'info'), slots, work));
  return () => {
    A?.destroy();
    B?.destroy();
  };
};

function diffCanvas(a: HTMLCanvasElement, b: HTMLCanvasElement) {
  const w = Math.min(a.width, b.width);
  const hh = Math.min(a.height, b.height);
  const ga = a.getContext('2d')!;
  const gb = b.getContext('2d')!;
  const da = ga.getImageData(0, 0, w, hh).data;
  const db = gb.getImageData(0, 0, w, hh).data;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = hh;
  const go = out.getContext('2d')!;
  const img = go.createImageData(w, hh);
  const o = img.data;
  let changed = 0;
  for (let i = 0; i < da.length; i += 4) {
    const la = (da[i] + da[i + 1] + da[i + 2]) / 3;
    const lb = (db[i] + db[i + 1] + db[i + 2]) / 3;
    const diff = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
    if (diff > 60) {
      changed++;
      if (la < lb) ((o[i] = 230), (o[i + 1] = 40), (o[i + 2] = 40));
      else ((o[i] = 20), (o[i + 1] = 170), (o[i + 2] = 60));
      o[i + 3] = 255;
    } else {
      const v = 255 - (255 - la) * 0.25;
      o[i] = o[i + 1] = o[i + 2] = v;
      o[i + 3] = 255;
    }
  }
  go.putImageData(img, 0, 0);
  const pct = (changed / (w * hh)) * 100 + (a.width !== b.width || a.height !== b.height ? 0.01 : 0);
  return { canvas: out, changed: pct > 0.005, pct };
}

// ---------------------------------------------------------------------------
// Extract images
// ---------------------------------------------------------------------------
const extractImages = fileTool({
  accept: PDF_ACCEPT,
  label: 'Drop a PDF to extract its images',
  runLabel: 'Extract images',
  options: [
    { key: 'min', label: 'Skip images smaller than', type: 'select', options: [{ value: '0', label: 'Keep everything' }, { value: '32', label: '32 px (icons)' }, { value: '100', label: '100 px' }, { value: '300', label: '300 px' }], default: '32' },
    { key: 'fmt', label: 'Save as', type: 'segmented', options: [{ value: 'auto', label: 'Best (JPEG stays JPEG)' }, { value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPG' }], default: 'auto' },
  ],
  run: async (files, o, api) => {
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    const min = Number(o.min) || 0;
    const outFiles: OutFile[] = [];
    const gallery = h('div', { class: 'pdfx-gallery' });
    injectCss(
      'pdfx-gallery-css',
      `.pdfx-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}.pdfx-gallery figure{margin:0;border:1px solid var(--border);border-radius:12px;background:var(--surface);padding:6px;display:flex;flex-direction:column;gap:6px;min-width:0}.pdfx-gallery .pdfx-gimg{aspect-ratio:1;background:var(--checker);border-radius:8px;display:grid;place-items:center;overflow:hidden;cursor:pointer}.pdfx-gallery img{max-width:100%;max-height:100%;object-fit:contain}.pdfx-gallery figcaption{display:flex;justify-content:space-between;gap:6px;font-size:.74rem;color:var(--text-2)}`,
    );
    let skipped = 0;
    await forEachImage(
      src,
      async (img) => {
        if (img.width < min && img.height < min) {
          skipped++;
          return;
        }
        let blob: Blob | null = null;
        let ext = 'png';
        if (o.fmt === 'auto' && img.ref) {
          const s = doc.context.lookup(PL.PDFRef.of(img.ref.num, img.ref.gen));
          if (s instanceof PL.PDFRawStream) {
            const f = s.dict.get(PL.PDFName.of('Filter'));
            const cs = s.dict.get(PL.PDFName.of('ColorSpace'));
            const isCmyk = cs === PL.PDFName.of('DeviceCMYK');
            if (f === PL.PDFName.of('DCTDecode') && !s.dict.get(PL.PDFName.of('SMask')) && !isCmyk && !s.dict.get(PL.PDFName.of('Decode'))) {
              blob = new Blob([s.contents as BlobPart], { type: 'image/jpeg' });
              ext = 'jpg';
            }
          }
        }
        if (!blob) {
          const c = img.toCanvas(o.fmt === 'jpeg');
          const mime = o.fmt === 'jpeg' ? 'image/jpeg' : 'image/png';
          ext = o.fmt === 'jpeg' ? 'jpg' : 'png';
          blob = await new Promise<Blob | null>((r) => c.toBlob(r, mime, 0.92));
          c.width = c.height = 0;
        }
        if (!blob) return;
        const name = `${src.base}-p${img.page + 1}-img${outFiles.length + 1}.${ext}`;
        outFiles.push({ name, blob });
        const b = blob;
        gallery.append(
          h(
            'figure',
            null,
            h('div', { class: 'pdfx-gimg', title: 'Download', onClick: () => downloadBlob(b, name) }, h('img', { src: URL.createObjectURL(b), alt: name, loading: 'lazy' })),
            h('figcaption', null, h('span', null, `p.${img.page + 1}`), h('span', null, `${img.width}×${img.height} · ${formatBytes(b.size)}`)),
          ),
        );
      },
      { progress: (f, l) => api.progress(f, l) },
    );
    src.destroy();
    if (!outFiles.length) return { element: notice(skipped ? `Only ${plural(skipped, 'small image')} found (skipped). Choose "Keep everything" to include them.` : 'No embedded images were found. Text and vector drawings are not images; use PDF to Images to save whole pages.', 'info') };
    return {
      element: resultPanel({
        files: outFiles,
        zipName: outName(files[0].name, '-images', 'zip'),
        message: `Found ${plural(outFiles.length, 'image')}${skipped ? ` (${skipped} small ones skipped)` : ''}.`,
        extra: gallery,
      }),
    };
  },
});

// ---------------------------------------------------------------------------
// Grayscale
// ---------------------------------------------------------------------------
const grayscale = fileTool({
  accept: PDF_ACCEPT,
  label: 'Drop a colour PDF to convert to black and white',
  runLabel: 'Convert to grayscale',
  intro: notice('Each page is redrawn as a grayscale image. This is reliable for every kind of PDF, but text becomes part of the image and can no longer be selected or searched.', 'info'),
  options: [
    { key: 'dpi', label: 'Resolution', type: 'select', options: [{ value: '100', label: '100 DPI (small)' }, { value: '150', label: '150 DPI (good)' }, { value: '200', label: '200 DPI' }, { value: '300', label: '300 DPI (print)' }], default: '150' },
    { key: 'quality', label: 'JPEG quality', type: 'range', min: 40, max: 95, default: 80, unit: '%' },
    { key: 'bw', label: 'Pure black & white (no grey, best for text documents)', type: 'checkbox', default: false },
    { key: 'contrast', label: 'Contrast boost', type: 'range', min: 0, max: 60, default: 0, unit: '%' },
  ],
  run: async (files, o, api) => {
    const src = await PdfSource.open(files[0]);
    const orig = await src.lib();
    const out = await PDFDocument.create();
    const t = orig.getTitle();
    if (t) out.setTitle(t);
    const dpi = Number(o.dpi) || 150;
    for (let i = 0; i < src.pageCount; i++) {
      api.progress(i / src.pageCount, `Page ${i + 1} of ${src.pageCount}…`);
      const page = await src.page(i);
      const vp = page.getViewport({ scale: 1 });
      const c = await src.render(i, { scale: dpi / 72, intent: 'print' });
      const g = c.getContext('2d')!;
      const d = g.getImageData(0, 0, c.width, c.height);
      const p = d.data;
      const k = 1 + o.contrast / 100;
      for (let j = 0; j < p.length; j += 4) {
        let y = 0.2126 * p[j] + 0.7152 * p[j + 1] + 0.0722 * p[j + 2];
        if (k !== 1) y = Math.max(0, Math.min(255, (y - 128) * k + 128));
        if (o.bw) y = y < 160 ? 0 : 255;
        p[j] = p[j + 1] = p[j + 2] = y;
      }
      g.putImageData(d, 0, 0);
      const usePng = !!o.bw;
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, usePng ? 'image/png' : 'image/jpeg', o.quality / 100));
      c.width = c.height = 0;
      if (!blob) throw new Error('Could not encode the page image.');
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const img = usePng ? await out.embedPng(bytes) : await out.embedJpg(bytes);
      const np = out.addPage([vp.width, vp.height]);
      np.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
    }
    const blob = await saveLib(out);
    src.destroy();
    return {
      element: resultPanel({
        files: [{ name: outName(files[0].name, '-grayscale'), blob }],
        message: `Converted ${plural(src.pageCount, 'page')} to ${o.bw ? 'black and white' : 'grayscale'}.`,
        stats: [
          { label: 'Original', value: formatBytes(files[0].size) },
          { label: 'Grayscale', value: formatBytes(blob.size) },
        ],
      }),
    };
  },
});

export default {
  'pdf-screenshot': screenshot,
  'pdf-presentation': presentation,
  'pdf-compare': compare,
  'pdf-images': extractImages,
  'pdf-grayscale': grayscale,
};

