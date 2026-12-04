/** Signature / initials creator: draw, type or upload. Returns a trimmed transparent PNG. */
import { h, button, input, tabs, setChildren, segmented, checkbox, icon, loadImage, persisted, toast } from '../../lib/ui';
import { injectCss } from './_ui';

export interface SigImage {
  url: string;
  bytes: Uint8Array;
  w: number;
  h: number;
}

const CSS = `
.pdfx-sigdlg{border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--surface);color:var(--text);padding:0;width:min(640px,calc(100vw - 24px));box-shadow:var(--shadow-lg)}
.pdfx-sigdlg::backdrop{background:rgba(10,10,20,.45)}
.pdfx-sigdlg .pdfx-sigbody{padding:18px;display:flex;flex-direction:column;gap:12px}
.pdfx-sigdlg h3{margin:0;font-size:1.05rem}
.pdfx-sigpad{width:100%;height:220px;border:1px dashed var(--border-strong);border-radius:12px;background:#fff;touch-action:none;cursor:crosshair;display:block}
.pdfx-sigfonts{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}
.pdfx-sigfonts button{height:70px;border:1px solid var(--border);border-radius:10px;background:#fff;color:#111;font-size:30px;cursor:pointer;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding:0 10px}
.pdfx-sigfonts button[aria-pressed=true]{border-color:var(--accent);box-shadow:var(--ring)}
.pdfx-sigsaved{display:flex;gap:8px;flex-wrap:wrap}
.pdfx-sigsaved .pdfx-sigitem{position:relative;border:1px solid var(--border);border-radius:10px;background:#fff;padding:6px;cursor:pointer;height:64px;display:grid;place-items:center}
.pdfx-sigsaved img{max-height:50px;max-width:160px}
.pdfx-sigsaved .pdfx-sigdel{position:absolute;top:-8px;right:-8px;width:20px;height:20px;border-radius:50%;border:0;background:var(--danger);color:#fff;font-size:11px;display:grid;place-items:center;cursor:pointer;padding:0}
.pdfx-sigprev{height:110px;border:1px dashed var(--border-strong);border-radius:12px;background:#fff;display:grid;place-items:center;overflow:hidden}
.pdfx-sigprev img{max-height:100px;max-width:100%}
`;

export const SIG_FONTS = [
  { css: "'Segoe Script', 'Brush Script MT', 'Snell Roundhand', 'URW Chancery L', cursive", label: 'Script' },
  { css: "'Brush Script MT', 'Brush Script Std', 'Apple Chancery', cursive", label: 'Brush' },
  { css: "'Lucida Handwriting', 'Bradley Hand', 'Segoe Print', cursive", label: 'Handwriting' },
  { css: "'Snell Roundhand', 'Edwardian Script ITC', 'Monotype Corsiva', 'Z003', cursive", label: 'Elegant' },
  { css: "'Comic Sans MS', 'Chalkboard SE', 'Comic Neue', cursive", label: 'Casual' },
  { css: "Georgia, 'Times New Roman', serif", label: 'Serif italic', italic: true },
  { css: "'Palatino Linotype', 'Book Antiqua', Palatino, 'URW Palladio L', serif", label: 'Classic italic', italic: true },
  { css: 'cursive', label: 'Cursive' },
];

const store = persisted<string[]>('pdf-signatures', []);

/** Is at least one of the named families in a CSS font list installed? (width comparison trick) */
function hasFont(cssList: string): boolean {
  const names = cssList.split(',').map((x) => x.trim().replace(/^['"]|['"]$/g, '')).filter((n) => !/^(cursive|serif|sans-serif|monospace)$/.test(n));
  const g = document.createElement('canvas').getContext('2d');
  if (!g) return true;
  const sample = 'mmmmmmmmmlli WQ@#';
  return names.some((n) =>
    ['monospace', 'serif', 'sans-serif'].some((base) => {
      g.font = `40px ${base}`;
      const w0 = g.measureText(sample).width;
      g.font = `40px '${n}', ${base}`;
      return g.measureText(sample).width !== w0;
    }),
  );
}
let availableFonts: typeof SIG_FONTS | null = null;
function sigFonts() {
  availableFonts ??= SIG_FONTS.filter((f) => f.italic || f.css === 'cursive' || hasFont(f.css));
  return availableFonts;
}

/** Crop transparent/white borders and return PNG bytes. */
export async function trimCanvas(c: HTMLCanvasElement, pad = 6): Promise<SigImage | null> {
  const g = c.getContext('2d')!;
  const { data, width: w, height: hh } = g.getImageData(0, 0, c.width, c.height);
  let x0 = w,
    y0 = hh,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < hh; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(w - 1, x1 + pad);
  y1 = Math.min(hh - 1, y1 + pad);
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext('2d')!.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  const blob = await new Promise<Blob | null>((r) => out.toBlob(r, 'image/png'));
  if (!blob) return null;
  return { url: URL.createObjectURL(blob), bytes: new Uint8Array(await blob.arrayBuffer()), w: out.width, h: out.height };
}

async function fromDataUrl(d: string): Promise<SigImage> {
  const blob = await (await fetch(d)).blob();
  const img = await loadImage(blob);
  return { url: URL.createObjectURL(blob), bytes: new Uint8Array(await blob.arrayBuffer()), w: img.naturalWidth, h: img.naturalHeight };
}

function toDataUrl(bytes: Uint8Array): Promise<string> {
  return new Promise((res) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.readAsDataURL(new Blob([bytes as BlobPart], { type: 'image/png' }));
  });
}

/** Open the signature dialog. */
export function signatureDialog(kind: 'signature' | 'initials' = 'signature'): Promise<SigImage | null> {
  injectCss('pdfx-sig-css', CSS);
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'pdfx-sigdlg', 'aria-label': kind === 'initials' ? 'Create initials' : 'Create signature' });
    let mode = 'draw';
    let color = '#111827';
    const done = (v: SigImage | null) => {
      dlg.close();
      dlg.remove();
      resolve(v);
    };

    // --- Draw -----------------------------------------------------------------
    const pad = h('canvas', { class: 'pdfx-sigpad', 'aria-label': 'Draw your signature here' });
    let strokes: { x: number; y: number }[][] = [];
    let width = 3;
    const redraw = () => {
      const r = pad.getBoundingClientRect();
      const dpr = Math.max(2, window.devicePixelRatio || 1);
      if (pad.width !== Math.round(r.width * dpr)) {
        pad.width = Math.round(r.width * dpr);
        pad.height = Math.round(r.height * dpr);
      }
      const g = pad.getContext('2d')!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, r.width, r.height);
      g.strokeStyle = color;
      g.lineWidth = width;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (const s of strokes) {
        g.beginPath();
        if (s.length === 1) {
          g.arc(s[0].x, s[0].y, width / 2, 0, Math.PI * 2);
          g.fillStyle = color;
          g.fill();
          continue;
        }
        g.moveTo(s[0].x, s[0].y);
        for (let i = 1; i < s.length - 1; i++) {
          const mx = (s[i].x + s[i + 1].x) / 2;
          const my = (s[i].y + s[i + 1].y) / 2;
          g.quadraticCurveTo(s[i].x, s[i].y, mx, my);
        }
        const last = s[s.length - 1];
        g.lineTo(last.x, last.y);
        g.stroke();
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
    };
    pad.addEventListener('pointerdown', (e) => {
      pad.setPointerCapture(e.pointerId);
      const r = pad.getBoundingClientRect();
      strokes.push([{ x: e.clientX - r.left, y: e.clientY - r.top }]);
      redraw();
    });
    pad.addEventListener('pointermove', (e) => {
      if (!pad.hasPointerCapture(e.pointerId)) return;
      const r = pad.getBoundingClientRect();
      const pts = (e as any).getCoalescedEvents?.() ?? [e];
      for (const p of pts) strokes[strokes.length - 1].push({ x: p.clientX - r.left, y: p.clientY - r.top });
      redraw();
    });
    const drawPane = h(
      'div',
      { class: 'tk-col' },
      pad,
      h(
        'div',
        { class: 'tk-row between' },
        h(
          'div',
          { class: 'tk-row' },
          segmented(
            [
              { value: '2', label: 'Thin' },
              { value: '3', label: 'Medium' },
              { value: '5', label: 'Bold' },
            ],
            { value: '3', onChange: (v) => ((width = Number(v)), redraw()) },
          ),
        ),
        h(
          'div',
          { class: 'tk-row' },
          button('Undo', { size: 'sm', variant: 'ghost', icon: 'undo-2', onClick: () => (strokes.pop(), redraw()) }),
          button('Clear', { size: 'sm', variant: 'ghost', icon: 'eraser', onClick: () => ((strokes = []), redraw()) }),
        ),
      ),
    );

    // --- Type -----------------------------------------------------------------
    const nameIn = input({ placeholder: kind === 'initials' ? 'Your initials' : 'Type your name', attrs: { 'aria-label': 'Your name' } });
    let fontIdx = 0;
    const fontsBox = h('div', { class: 'pdfx-sigfonts' });
    const renderFonts = () =>
      setChildren(
        fontsBox,
        sigFonts().map((f, i) =>
          h(
            'button',
            {
              type: 'button',
              'aria-pressed': String(i === fontIdx),
              style: { fontFamily: f.css, fontStyle: f.italic ? 'italic' : 'normal', color },
              title: f.label,
              onClick: () => ((fontIdx = i), renderFonts()),
            },
            nameIn.value || (kind === 'initials' ? 'AB' : 'Your name'),
          ),
        ),
      );
    nameIn.addEventListener('input', renderFonts);
    const typePane = h('div', { class: 'tk-col' }, nameIn, fontsBox);

    // --- Upload ---------------------------------------------------------------
    let uploaded: HTMLCanvasElement | null = null;
    const upPrev = h('div', { class: 'pdfx-sigprev' }, h('span', { class: 'tk-hint' }, 'Photo or scan of your signature on white paper'));
    const removeBg = checkbox('Remove white background', { checked: true, onChange: () => processUpload() });
    let upImg: HTMLImageElement | null = null;
    const fileIn = h('input', { type: 'file', accept: 'image/*', style: 'display:none' });
    fileIn.addEventListener('change', async () => {
      const f = fileIn.files?.[0];
      fileIn.value = '';
      if (!f) return;
      try {
        upImg = await loadImage(f);
        processUpload();
      } catch (e: any) {
        toast(e.message, 'error');
      }
    });
    function processUpload() {
      if (!upImg) return;
      const max = 1200;
      const s = Math.min(1, max / Math.max(upImg.naturalWidth, upImg.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(upImg.naturalWidth * s);
      c.height = Math.round(upImg.naturalHeight * s);
      const g = c.getContext('2d')!;
      g.drawImage(upImg, 0, 0, c.width, c.height);
      if (removeBg.input.checked) {
        const d = g.getImageData(0, 0, c.width, c.height);
        const p = d.data;
        for (let i = 0; i < p.length; i += 4) {
          const lum = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
          // Smooth ramp: white -> transparent, dark -> opaque ink
          const a = Math.max(0, Math.min(255, ((215 - lum) / 120) * 255));
          p[i + 3] = Math.min(p[i + 3], a);
        }
        g.putImageData(d, 0, 0);
      }
      uploaded = c;
      setChildren(upPrev, h('img', { src: c.toDataURL('image/png'), alt: 'Uploaded signature' }));
    }
    const upPane = h('div', { class: 'tk-col' }, upPrev, h('div', { class: 'tk-row' }, fileIn, button('Choose image', { size: 'sm', icon: 'upload', onClick: () => fileIn.click() }), removeBg));

    // --- Saved ----------------------------------------------------------------
    const savedBox = h('div', { class: 'pdfx-sigsaved' });
    const renderSaved = () => {
      const list = store.get();
      setChildren(
        savedBox,
        list.length
          ? list.map((d, i) =>
              h(
                'div',
                { class: 'pdfx-sigitem', title: 'Use this signature', onClick: async () => done(await fromDataUrl(d)) },
                h('img', { src: d, alt: 'Saved signature' }),
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'pdfx-sigdel',
                    title: 'Forget',
                    'aria-label': 'Forget this signature',
                    onClick: (e: Event) => {
                      e.stopPropagation();
                      store.set(store.get().filter((_, j) => j !== i));
                      renderSaved();
                    },
                  },
                  icon('x'),
                ),
              ),
            )
          : h('span', { class: 'tk-hint' }, 'No saved signatures yet.'),
      );
    };
    const savedPane = h('div', { class: 'tk-col' }, savedBox, h('div', { class: 'tk-hint' }, 'Saved signatures are kept only in this browser (local storage).'));

    const body = h('div');
    const panes: Record<string, HTMLElement> = { draw: drawPane, type: typePane, upload: upPane, saved: savedPane };
    const show = (id: string) => {
      mode = id;
      setChildren(body, panes[id]);
      if (id === 'draw') requestAnimationFrame(redraw);
      if (id === 'type') (renderFonts(), nameIn.focus());
      if (id === 'saved') renderSaved();
    };
    const items = [
      { id: 'draw', label: 'Draw' },
      { id: 'type', label: 'Type' },
      { id: 'upload', label: 'Upload' },
    ];
    if (store.get().length) items.push({ id: 'saved', label: `Saved (${store.get().length})` });
    const tb = tabs(items, { onChange: show });
    const colors = segmented(
      [
        { value: '#111827', label: 'Black' },
        { value: '#1d4ed8', label: 'Blue' },
        { value: '#b91c1c', label: 'Red' },
      ],
      { value: color, onChange: (v) => ((color = v), redraw(), renderFonts()) },
    );
    const remember = checkbox('Remember on this device');

    async function create(): Promise<SigImage | null> {
      if (mode === 'draw') {
        if (!strokes.length) return toast('Draw your signature first', 'error'), null;
        return trimCanvas(pad);
      }
      if (mode === 'type') {
        const text = nameIn.value.trim();
        if (!text) return toast('Type your name first', 'error'), null;
        const f = sigFonts()[fontIdx] ?? sigFonts()[0];
        const c = document.createElement('canvas');
        const size = 120;
        const g = c.getContext('2d')!;
        const font = `${f.italic ? 'italic ' : ''}${size}px ${f.css}`;
        g.font = font;
        const w = Math.ceil(g.measureText(text).width) + 60;
        c.width = w;
        c.height = Math.round(size * 1.8);
        g.font = font;
        g.fillStyle = color;
        g.textBaseline = 'middle';
        g.fillText(text, 30, c.height / 2);
        return trimCanvas(c, 10);
      }
      if (mode === 'upload') {
        if (!uploaded) return toast('Choose an image first', 'error'), null;
        return trimCanvas(uploaded, 4);
      }
      return null;
    }

    dlg.append(
      h(
        'div',
        { class: 'pdfx-sigbody' },
        h('div', { class: 'tk-row between' }, h('h3', null, kind === 'initials' ? 'Create your initials' : 'Create your signature'), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Close', onClick: () => done(null) })),
        tb,
        body,
        h('div', { class: 'tk-row between' }, h('div', { class: 'tk-row' }, h('span', { class: 'tk-hint' }, 'Ink'), colors), remember),
        h(
          'div',
          { class: 'tk-row', style: 'justify-content:flex-end' },
          button('Cancel', { variant: 'ghost', onClick: () => done(null) }),
          button(kind === 'initials' ? 'Use initials' : 'Use signature', {
            variant: 'primary',
            icon: 'check',
            onClick: async () => {
              const s = await create();
              if (!s) return;
              if (remember.input.checked) {
                const d = await toDataUrl(s.bytes);
                store.set([d, ...store.get().filter((x) => x !== d)].slice(0, 6));
              }
              done(s);
            },
          }),
        ),
      ),
    );
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      done(null);
    });
    document.body.append(dlg);
    dlg.showModal();
    show(store.get().length ? 'saved' : 'draw');
    if (store.get().length) tb.value = 'saved';
  });
}
