/** PSD viewer: opens Photoshop files in a worker, shows the picture and the layers, and saves pictures, layers and texts. */
import type { ToolMount } from '../types';
import {
  h, stack, panel, button, dropzone, setChildren, notice, segmented, progressBar, statGrid, badge, icon, toast, tabs, copyButton, previewBox, sideLayout,
  downloadBlob, downloadZip, downloadText, formatBytes, baseName, canvasFits, canvasToBlob, createCanvas,
} from '../../lib/ui';
import type { Doc, Node, Pixels } from './_psd-worker';
import { drawLayers, known, toCanvas, type Source } from './_psd-draw';

const CSS = `
.ps-list{display:flex;flex-direction:column;max-height:min(62vh,620px);overflow:auto;border-radius:12px}
.ps-row{display:flex;align-items:center;gap:2px;min-height:46px;border-bottom:1px solid var(--border)}
.ps-row>.tk-badge{flex:none;margin-right:6px}
.ps-row.on{background:var(--tint)}
.ps-row button{border:0;background:none;color:var(--text);font:inherit;cursor:pointer}
.ps-eye{display:grid;flex:none;place-items:center;width:44px;height:44px}
.ps-eye[aria-pressed=false]{color:var(--text-3);opacity:.5}
.ps-fold{display:grid;flex:none;place-items:center;width:32px;height:44px}
.ps-name{display:flex;flex:1;align-items:center;gap:8px;min-width:0;min-height:44px;padding:0;text-align:left}
.ps-name>.icon{flex:none;color:var(--text-3)}
.ps-name span{min-width:0}
.ps-name b{display:block;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ps-name small{display:block;color:var(--text-2);font-size:.82rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ps-row.off b{color:var(--text-3)}
.ps-go{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ps-view{position:relative}
.ps-view canvas{display:block;max-width:100%;max-height:70vh;width:auto;height:auto;margin:0 auto}
.ps-view.busy{opacity:.55}
.ps-more{display:flex;flex-direction:column;gap:8px;margin-top:10px;padding:12px;border-radius:14px;background:var(--surface-2)}
.ps-more b{overflow-wrap:anywhere}
.ps-text{padding:12px;border-radius:14px;background:var(--surface-2);white-space:pre-wrap;overflow-wrap:anywhere}
@media (max-width:860px){.ps-list{max-height:52vh}.ps-view canvas{max-height:52vh}}
`;
const SIDE = 1500;
const ICONS: Record<Node['kind'], string> = { group: 'folder', picture: 'image', text: 'type', shape: 'star', smart: 'layers', adjust: 'sliders-horizontal', fill: 'palette', empty: 'square' };
const KIND: Record<Node['kind'], string> = { group: 'Group', picture: 'Picture', text: 'Text', shape: 'Shape', smart: 'Smart object', adjust: 'Adjustment', fill: 'Fill layer', empty: 'Empty layer' };
const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const SAY: Record<string, string> = {
  empty: 'This file is empty (0 bytes).',
  notpsd: 'This is not a Photoshop file. A real PSD begins with the letters 8BPS, whatever its name is.',
  damaged: 'This Photoshop file is damaged or cut off. Copy or download it again.',
  memory: 'This picture needs more memory than the browser gives. Try it on a computer, or save a smaller version in Photoshop.',
  engine: 'A part of this tool could not be loaded. Check your internet connection and reload the page.',
};

const mount: ToolMount = (root, ctx) => {
  if (!document.getElementById('ps-css')) document.head.append(h('style', { id: 'ps-css' }, CSS));

  // ---- Worker ----
  let worker: Worker | null = null;
  let alive = false;
  let seq = 0;
  const waiting = new Map<number, { res: (v: any) => void; rej: (e: Error) => void }>();
  function kill(why = 'stopped') {
    worker?.terminate();
    worker = null;
    const list = [...waiting.values()];
    waiting.clear();
    list.forEach((w) => w.rej(new Error(why)));
  }
  const ask = (msg: any): Promise<any> =>
    new Promise((res, rej) => {
      if (!worker) {
        worker = new Worker(new URL('./_psd-worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = (e) => {
          alive = true;
          const w = waiting.get(e.data.id);
          waiting.delete(e.data.id);
          if ('fail' in e.data) w?.rej(new Error(e.data.fail));
          else w?.res(e.data.ok);
        };
        worker.onerror = (e) => {
          e.preventDefault();
          kill(alive ? 'memory' : 'engine');
        };
      }
      waiting.set(++seq, { res, rej });
      worker.postMessage({ ...msg, id: seq });
    });

  let file: File | null = null;
  let doc: Doc | null = null;
  let hidden = new Set<number>();
  /** The picture of all layers that Photoshop has saved in the file. */
  let merged: HTMLCanvasElement | null = null;
  let own = false;
  let cache = new Map<string, HTMLCanvasElement | null>();
  let job: AbortController | null = null;
  let picked: Node | null = null;
  const closed = new Set<number>();

  const status = h('div', { class: 'tk-col' });
  const head = h('div', { class: 'tk-col' });
  const work = h('div', { class: 'tk-col' });
  work.hidden = true;
  const bar = progressBar();
  const barText = h('div', { class: 'tk-hint' });
  const progress = panel(null, barText, bar, h('div', { style: 'margin-top:10px' }, button('Stop', { icon: 'x', size: 'sm', onClick: () => job?.abort() })));
  progress.hidden = true;

  const words = (e: any) => {
    const m = String(e?.message ?? e);
    if (SAY[m]) return SAY[m];
    return /reading past end|invalid|length|size|signature|compression|offset|bounds/i.test(m) ? SAY.damaged : `This file could not be opened: ${m}`;
  };
  const each = function* (list: Node[]): Generator<Node> {
    for (const n of list) {
      yield n;
      yield* each(n.kids);
    }
  };

  async function open(f: File) {
    job?.abort();
    kill();
    file = f;
    doc = null;
    merged = null;
    cache = new Map();
    picked = null;
    closed.clear();
    work.hidden = true;
    setChildren(head);
    setChildren(status, h('div', { class: 'tk-hint' }, 'Reading the file…'));
    try {
      if (f.size > 1.6e9) throw new Error('memory');
      doc = (await ask({ type: 'open', file: f })) as Doc;
      if (doc.merged && !doc.hollow) {
        const p: Pixels | null = await ask({ type: 'merged' });
        merged = p && canvasFits(p.width, p.height) ? toCanvas(p) : p ? shrink(p) : null;
      }
    } catch (e: any) {
      const code = String(e?.message);
      if (code === 'stopped') return;
      const small: Blob | null = code.startsWith('mode:') || /memory/.test(code) ? await ask({ type: 'thumb', file: f }).catch(() => null) : null;
      const text = code.startsWith('mode:')
        ? `This file is in ${code.slice(5)} colour. Only Bitmap, Grayscale, Indexed, RGB and CMYK files can be opened. In Photoshop, change it with Image, Mode, RGB Color.`
        : words(e);
      setChildren(status, notice(text, 'error'));
      if (small) {
        const url = URL.createObjectURL(small);
        ctx.signal.addEventListener('abort', () => URL.revokeObjectURL(url));
        status.append(panel('Small preview from the file', previewBox(h('img', { src: url, alt: '' })), h('p', { class: 'tk-hint' }, 'Photoshop stores this little picture in the file. More can not be shown.'), h('div', { class: 'ps-go' }, button('Download', { icon: 'download', onClick: () => downloadBlob(small, `${baseName(f.name)}-preview.jpg`) }))));
      }
      return;
    }
    setChildren(status);
    show();
  }
  /** Too large for a canvas of this device: every second, third... pixel. */
  function shrink(p: Pixels): HTMLCanvasElement {
    let k = 2;
    while (!canvasFits(Math.floor(p.width / k), Math.floor(p.height / k))) k++;
    const w = Math.floor(p.width / k);
    const hgt = Math.floor(p.height / k);
    const src = new Uint32Array(p.data.buffer);
    const d = new Uint32Array(w * hgt);
    for (let y = 0; y < hgt; y++) for (let x = 0; x < w; x++) d[y * w + x] = src[y * k * p.width + x * k];
    return toCanvas({ data: new Uint8ClampedArray(d.buffer), width: w, height: hgt });
  }

  // ---- Picture ----
  const view = h('div', { class: 'ps-view' });
  const viewNote = h('div', { class: 'tk-col' });
  const src: Source = {
    layer: (n) => ask({ type: 'layer', layer: n.id }),
    mask: (n, which) => ask({ type: which, layer: n.id }),
  };
  const shown = (n: Node) => !hidden.has(n.id);
  let drawing: AbortController | null = null;
  async function paint() {
    if (!doc) return;
    drawing?.abort();
    if (!own && merged) {
      view.classList.remove('busy');
      setChildren(view, merged);
      return tell();
    }
    const mine = (drawing = new AbortController());
    view.classList.add('busy');
    try {
      const scale = Math.min(1, SIDE / Math.max(doc.width, doc.height));
      const c = await drawLayers(doc.nodes, src, { width: doc.width, height: doc.height, scale, shown, cache, signal: mine.signal });
      if (mine.signal.aborted) return;
      setChildren(view, c);
      // Old phones: do not keep the layers of a very large file.
      let area = 0;
      cache.forEach((x) => (area += x ? x.width * x.height : 0));
      if (area > 160e6) cache = new Map();
    } catch (e: any) {
      if (e?.name === 'AbortError' || e?.message === 'stopped') return;
      setChildren(view, notice(words(e), 'error'));
    }
    view.classList.remove('busy');
    tell();
  }
  /** Says what the drawing on the page leaves out. */
  function tell() {
    if (!doc) return;
    const list: HTMLElement[] = [];
    if (!doc.nodes.length) list.push(notice('This file has no layers. It holds only the finished picture.', 'info'));
    else if (!own) list.push(h('div', { class: 'tk-hint' }, 'This is the finished picture that Photoshop saved in the file. It is exact. As soon as you show or hide a layer, the tool puts the layers together itself.'));
    else {
      const on = [...each(doc.nodes)].filter((n) => shown(n));
      const fx = on.filter((n) => n.effects.length).length;
      const gaps = on.filter((n) => n.fill?.type === 'missing').length;
      const adj = on.filter((n) => n.kind === 'adjust').length;
      const odd = [...new Set(on.filter((n) => !known(n.mode) || n.mode === 'dissolve').map((n) => title(n.mode)))];
      const lines = [
        fx ? `Layer styles such as shadows and strokes are missing on layers: ${fx}` : '',
        gaps ? `Pattern fills that are not drawn: ${gaps}` : '',
        adj ? `Adjustment layers without effect: ${adj}` : '',
        odd.length ? `Blend modes shown as Normal: ${odd.join(', ')}` : '',
      ].filter(Boolean);
      if (doc.hollow || !doc.merged) list.push(notice('This file was saved without a finished picture ("Maximize compatibility" was off). What you see is put together from the layers.', 'warn'));
      list.push(lines.length ? notice([h('div', null, 'Put together from the layers by this tool. It can look different from Photoshop:'), lines.map((x) => h('div', null, x))], 'warn') : h('div', { class: 'tk-hint' }, 'Put together from the layers by this tool.'));
    }
    setChildren(viewNote, list);
    reset.hidden = !own || !merged;
  }

  // ---- Layers ----
  const listEl = h('div', { class: 'ps-list' });
  const more = h('div');
  const reset = button('Back to the finished picture', { size: 'sm', icon: 'rotate-ccw', onClick: () => {
    start();
    showList();
    void paint();
  } });
  function start() {
    hidden = new Set([...each(doc!.nodes)].filter((n) => n.hidden).map((n) => n.id));
    own = !merged;
  }
  function toggle(n: Node) {
    hidden.has(n.id) ? hidden.delete(n.id) : hidden.add(n.id);
    own = true;
    showList();
    void paint();
  }
  const about = (n: Node) => [n.mode !== 'normal' && n.mode !== 'pass through' ? title(n.mode) : '', n.opacity < 0.995 ? `${Math.round(n.opacity * 100)}%` : ''].filter(Boolean).join(', ');
  function showList() {
    const rows: HTMLElement[] = [];
    const walk = (list: Node[], depth: number, off: boolean) => {
      // On the page the top layer stands first, as in Photoshop.
      for (const n of [...list].reverse()) {
        const gone = off || !shown(n);
        const isOpen = n.kind === 'group' && !closed.has(n.id);
        const info = about(n);
        rows.push(
          h(
            'div',
            { class: `ps-row${gone ? ' off' : ''}${picked === n ? ' on' : ''}`, style: `padding-left:${Math.min(depth, 6) * 14}px` },
            h('button', { type: 'button', class: 'ps-eye', 'aria-pressed': String(shown(n)), title: shown(n) ? 'Hide' : 'Show', onClick: () => toggle(n) }, icon(shown(n) ? 'eye' : 'eye-off')),
            n.kind === 'group' ? h('button', { type: 'button', class: 'ps-fold', title: isOpen ? 'Close the group' : 'Open the group', onClick: () => {
              isOpen ? closed.add(n.id) : closed.delete(n.id);
              showList();
            } }, icon(isOpen ? 'chevron-down' : 'chevron-right')) : null,
            h('button', { type: 'button', class: 'ps-name', onClick: () => pick(n) }, icon(ICONS[n.kind]), h('span', null, h('b', { 'data-no-translate': '' }, `${n.clipping ? '↳ ' : ''}${n.name || '-'}`), info ? h('small', null, info) : null)),
            n.masks.some((m) => !m.off) ? badge('mask') : null,
            n.effects.length ? badge('styles', 'warn') : null,
          ),
        );
        if (isOpen) walk(n.kids, depth + 1, gone);
      }
    };
    walk(doc!.nodes, 0, false);
    setChildren(listEl, rows);
  }
  function pick(n: Node) {
    picked = picked === n ? null : n;
    showList();
    if (!picked) return setChildren(more);
    const has = n.kind === 'group' ? n.kids.length > 0 : (n.w > 0 && n.h > 0) || (!!n.fill && n.fill.type !== 'missing');
    setChildren(
      more,
      h(
        'div',
        { class: 'ps-more' },
        h('b', { 'data-no-translate': '' }, n.name || '-'),
        h('div', { class: 'tk-hint' }, h('span', null, KIND[n.kind]), n.w && n.h ? h('span', { 'data-no-translate': '' }, `, ${n.w} × ${n.h} px, x ${n.x}, y ${n.y}`) : null),
        n.effects.length ? h('div', { class: 'tk-hint' }, h('span', null, 'Layer styles that are not drawn: '), n.effects.map((x, i) => [i ? ', ' : '', h('span', null, x)])) : null,
        h('div', { class: 'ps-go' }, button('Only this layer', { size: 'sm', icon: 'eye', onClick: () => solo(n) }), has ? button('Save as PNG', { size: 'sm', icon: 'download', onClick: () => void saveLayer(n) }) : null),
      ),
    );
  }
  function solo(n: Node) {
    const keep = new Set<Node>();
    const walk = (list: Node[], path: Node[]) => {
      for (const x of list) {
        if (x === n) [...path, x, ...each(x.kids)].forEach((k) => keep.add(k));
        walk(x.kids, [...path, x]);
      }
    };
    walk(doc!.nodes, []);
    hidden = new Set([...each(doc!.nodes)].filter((x) => !keep.has(x) || (x !== n && x.hidden && !hasInside(x, n))).map((x) => x.id));
    own = true;
    showList();
    void paint();
  }
  const hasInside = (a: Node, b: Node): boolean => a.kids.some((k) => k === b || hasInside(k, b));

  // ---- Saving ----
  const safe = (s: string) => s.replace(/[<>:"/\\|?*\x00-\x1f]+/g, '_').replace(/[. ]+$/, '').trim().slice(0, 80) || 'layer';
  const base = () => safe(baseName(file?.name ?? 'picture'));
  async function long<T>(text: string, fn: (signal: AbortSignal) => Promise<T>): Promise<T | null> {
    if (job) return null;
    job = new AbortController();
    barText.textContent = text;
    bar.set(null);
    progress.hidden = false;
    setChildren(status);
    try {
      return await fn(job.signal);
    } catch (e: any) {
      setChildren(status, e?.name === 'AbortError' || job?.signal.aborted ? notice('Stopped.', 'info') : notice(words(e), 'error'));
      return null;
    } finally {
      job = null;
      progress.hidden = true;
    }
  }
  /** The picture in full size, as it is shown. */
  async function full(signal: AbortSignal): Promise<HTMLCanvasElement> {
    if (!own && merged) return merged;
    const d = doc!;
    let scale = 1;
    while (!canvasFits(d.width * scale, d.height * scale)) scale *= 0.8;
    const c = await drawLayers(d.nodes, src, { width: d.width, height: d.height, scale, shown, signal });
    if (scale < 1) toast(`Saved smaller, because this device can not draw ${d.width} × ${d.height} pixels`, 'info', 5000);
    return c;
  }
  let format = 'png';
  async function savePicture() {
    await long('Making the picture…', async (signal) => {
      const c = await full(signal);
      if (format === 'png') return downloadBlob(await canvasToBlob(c, 'image/png'), `${base()}.png`);
      // JPG and PDF have no transparent pixels: they become white.
      const w = createCanvas(c.width, c.height);
      const g = w.getContext('2d')!;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, w.width, w.height);
      g.drawImage(c, 0, 0);
      const jpg = await canvasToBlob(w, 'image/jpeg', format === 'pdf' ? 0.95 : 0.92);
      if (format === 'jpg') return downloadBlob(jpg, `${base()}.jpg`);
      const { PDFDocument } = await import('@cantoo/pdf-lib');
      const pdf = await PDFDocument.create();
      pdf.setProducer('Tuloza');
      // Real size on paper; a PDF page can be at most 14,400 points long.
      let k = 72 / doc!.dpi;
      k = Math.min(k, 14400 / doc!.width, 14400 / doc!.height);
      const [pw, ph] = [doc!.width * k, doc!.height * k];
      const im = await pdf.embedJpg(await jpg.arrayBuffer());
      pdf.addPage([pw, ph]).drawImage(im, { x: 0, y: 0, width: pw, height: ph });
      downloadBlob(new Blob([(await pdf.save()) as BlobPart], { type: 'application/pdf' }), `${base()}.pdf`);
    });
  }
  /** One layer in its own size, with its masks. Groups are put together first. */
  async function layerPng(n: Node, signal: AbortSignal): Promise<Blob | null> {
    const all = n.kind === 'group' || (n.fill && !(n.w && n.h));
    const d = doc!;
    if (!all && !n.path && !n.masks.some((m) => !m.off)) {
      const p: Pixels | null = await src.layer(n);
      return p && canvasFits(p.width, p.height) ? canvasToBlob(toCanvas(p), 'image/png') : null;
    }
    let scale = 1;
    while (!canvasFits(d.width * scale, d.height * scale)) scale *= 0.8;
    // A layer keeps its look, but not its blend mode: there is nothing below it.
    const c = await drawLayers([{ ...n, mode: 'normal', opacity: 1, clipping: false }], src, { width: d.width, height: d.height, scale, shown: (x) => x.id === n.id || shown(x), signal });
    if (all) return canvasToBlob(c, 'image/png');
    const x0 = Math.max(0, n.x);
    const y0 = Math.max(0, n.y);
    const w = Math.min(d.width, n.x + n.w) - x0;
    const hgt = Math.min(d.height, n.y + n.h) - y0;
    if (w < 1 || hgt < 1) return null;
    const out = createCanvas(Math.round(w * scale), Math.round(hgt * scale));
    out.getContext('2d')!.drawImage(c, -Math.round(x0 * scale), -Math.round(y0 * scale));
    return canvasToBlob(out, 'image/png');
  }
  async function saveLayer(n: Node) {
    await long('Making the picture…', async (signal) => {
      const b = await layerPng(n, signal);
      if (!b) throw new Error('memory');
      downloadBlob(b, `${safe(n.name)}.png`);
    });
  }
  async function saveAll() {
    await long('Saving the layers…', async (signal) => {
      const files: { name: string; data: Blob }[] = [];
      const list: { n: Node; path: string }[] = [];
      const walk = (nodes: Node[], path: string) => [...nodes].reverse().forEach((n) => (n.kind === 'group' ? walk(n.kids, `${path}${safe(n.name)}/`) : (n.w && n.h) || (n.fill && n.fill.type !== 'missing') ? list.push({ n, path }) : 0));
      walk(doc!.nodes, '');
      let failed = 0;
      for (const [i, { n, path }] of list.entries()) {
        if (signal.aborted) throw new DOMException('Stopped', 'AbortError');
        barText.textContent = `Saving layer ${i + 1} of ${list.length}…`;
        bar.set(i / list.length);
        const b = await layerPng(n, signal);
        if (b) files.push({ name: `${path}${String(i + 1).padStart(String(list.length).length, '0')} ${safe(n.name)}.png`, data: b });
        else failed++;
      }
      if (!files.length) return void setChildren(status, notice('There is no layer with a picture in this file.', 'info'));
      await downloadZip(files, `${base()}-layers.zip`);
      setChildren(status, notice(`Layers saved: ${files.length}. The number in front of the name is the order from the top.`, 'success'), failed ? notice(`Layers that could not be saved: ${failed}`, 'warn') : null);
    });
  }

  // ---- Page ----
  const textsEl = h('div', { class: 'tk-col' });
  const layersEl = h('div', { class: 'tk-col' }, listEl, more, h('div', { class: 'ps-go' }, reset));
  const tab = tabs([{ id: 'layers', label: 'Layers' }, { id: 'texts', label: 'Texts' }], { onChange: (id) => {
    layersEl.hidden = id !== 'layers';
    textsEl.hidden = id !== 'texts';
  } });
  const zipBtn = button('Every layer as PNG (ZIP)', { icon: 'file-archive', onClick: () => void saveAll() });
  const side = panel(null, tab, layersEl, textsEl);
  const main = h(
    'div',
    { class: 'tk-col', style: 'min-width:0' },
    previewBox(view),
    viewNote,
    panel('Save', h('div', { class: 'ps-go' }, segmented([{ value: 'png', label: 'PNG' }, { value: 'jpg', label: 'JPG' }, { value: 'pdf', label: 'PDF' }], { onChange: (v) => (format = v) }), button('Save the picture', { variant: 'primary', icon: 'download', onClick: () => void savePicture() }), zipBtn), h('p', { class: 'tk-hint', style: 'margin:10px 0 0' }, 'The picture is saved as you see it, in full size. PNG keeps transparent places.')),
  );

  function show() {
    const d = doc!;
    start();
    const list = [...each(d.nodes)];
    const inch = d.dpi;
    setChildren(
      head,
      statGrid([
        { label: 'Size', value: `${d.width} × ${d.height}`, hint: 'pixels' },
        { label: 'On paper', value: `${((d.width / inch) * 2.54).toFixed(1)} × ${((d.height / inch) * 2.54).toFixed(1)} cm`, hint: `${inch} dpi` },
        { label: 'Colour', value: d.mode, hint: `${d.bits} bit` },
        { label: 'Layers', value: list.filter((n) => n.kind !== 'group').length, hint: `${d.big ? 'PSB' : 'PSD'}, ${formatBytes(file!.size)}` },
      ]),
      d.mode === 'CMYK' ? notice('This is a CMYK file for printing. A screen shows RGB, so the colours are converted by approximation and the colour profile is not used. For exact colours use Photoshop.', 'warn') : null,
      d.bits > 8 ? notice(`This file has ${d.bits} bits per channel. It is shown and saved with 8 bits, which is what screens, JPG and most PNG files use.`, 'info') : null,
      !d.nodes.length && !merged ? notice('This file holds no picture that can be shown.', 'error') : null,
    );
    side.hidden = !d.nodes.length;
    zipBtn.hidden = !d.nodes.length;
    const texts = list.filter((n) => n.text);
    setChildren(
      textsEl,
      texts.length
        ? [
            h('div', { class: 'ps-go' }, copyButton(() => texts.map((n) => n.text!.text).join('\n\n'), 'Copy all'), button('Download TXT', { size: 'sm', icon: 'download', onClick: () => downloadText(`\ufeff${texts.map((n) => n.text!.text).join('\r\n\r\n')}`, `${base()}-texts.txt`) })),
            texts.map((n) => h('div', { class: 'tk-col', style: 'gap:6px' }, h('div', { class: 'ps-text', 'data-no-translate': '' }, n.text!.text), h('div', { class: 'ps-go' }, copyButton(() => n.text!.text), n.text!.font ? h('span', { class: 'tk-hint', 'data-no-translate': '' }, `${n.text!.font}${n.text!.size ? `, ${Math.round(n.text!.size * 10) / 10} pt` : ''}`) : null))),
          ]
        : h('div', { class: 'tk-hint' }, 'This file has no text layers. Text that was turned into a picture can not be copied.'),
    );
    tab.value = 'layers';
    layersEl.hidden = false;
    textsEl.hidden = true;
    setChildren(more);
    showList();
    work.hidden = false;
    void paint();
  }

  work.append(sideLayout(side, main));
  const drop = dropzone({
    accept: '.psd,.psb,image/vnd.adobe.photoshop,application/x-photoshop,application/octet-stream,image/*',
    ctx,
    label: 'Choose a PSD or PSB file',
    hint: 'It is opened on your device and not uploaded.',
    onFiles: ([f]) => {
      drop.classList.add('compact');
      void open(f);
    },
  });
  root.append(stack(drop, status, progress, head, work));
  return () => {
    job?.abort();
    drawing?.abort();
    kill();
  };
};
export default mount;
