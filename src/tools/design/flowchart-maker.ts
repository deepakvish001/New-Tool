/** Flowchart maker: draw a chart with the finger or mouse, or write it as a list or as Mermaid code. */
import {
  button, busy, canvasFits, canvasToBlob, checkbox, copyImage, createCanvas, debounce, downloadBlob, downloadText, field, h, input, notice, panel, persisted, pickFiles, readText, segmented, select, setChildren, stack, tabs, textarea, toast, copyButton,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { injectStyle } from '../utilities/_kit';
import { CanvasSurf } from '../documents/_docs-draw';
import { hindiFont } from '../pdf/_textpic';
import { MM, blank, clean, drawOn, frame, remeasure, routes, toSvg, uid, type Chart, type Type } from './_flow-core';
import { EXAMPLES, fromList, fromMermaid, toMermaid } from './_flow-text';
import { flowEditor } from './_flow-edit';
import { sanitizeSvg, svgToCanvas } from './_svg';

injectStyle(
  'flow-page',
  `
.fl-chips{display:flex;flex-wrap:wrap;gap:8px}
.fl-name{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;margin-bottom:2px}
.fl-shot{display:grid;place-items:center;min-height:300px;max-height:72vh;padding:12px;border-radius:16px;background:#fff;box-shadow:inset 0 0 0 1.5px var(--border);overflow:auto}
.fl-shot img{display:block;max-width:100%;height:auto}
.fl-write .tk-textarea{min-height:320px;white-space:pre;overflow:auto;font-size:16px}
.fl-write .tk-seg,.fl-look .tk-seg{display:flex}
.fl-write .tk-seg button,.fl-look .tk-seg button{flex:1 1 auto}
.fl-help{border-radius:16px;background:var(--card);padding:2px 14px}
.fl-help summary{min-height:44px;align-content:center;font-weight:600}
.fl-help ul{margin:0;padding:0 0 12px 20px;color:var(--text-2);line-height:1.5}
.fl-file{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:center}
.fl-file+.fl-file{margin-top:6px}
.fl-file>button:first-child{display:block;min-height:48px;padding:8px 14px;border:0;border-radius:14px;background:var(--card);color:var(--text);font:600 1rem/1.25 var(--font);text-align:left;overflow-wrap:anywhere;cursor:pointer}
.fl-file>button[aria-pressed=true]{background:var(--pick);color:var(--pick-ink)}
.fl-file small{font-weight:400;opacity:.85}
@media (max-width:700px){.fl-chips{flex-wrap:nowrap;margin-inline:-14px;padding-inline:14px;overflow-x:auto;scrollbar-width:none}.fl-chips>*{flex:none;white-space:nowrap}.fl-chips .ub-chip,.fl-file .tk-btn,.fl-help .tk-btn{min-height:44px}.fl-out .tk-btn{flex:1 1 40%;padding-inline:8px}.fl-write .tk-textarea{min-height:240px}}
`,
);

const APP = 'tuloza-flowchart';
const MAX_CHARTS = 40;
interface Store {
  open: string;
  charts: Chart[];
}
interface Out {
  name: string;
  size: [number, number];
  /** White ground unless `clear`. */
  canvas(k: number, clear: boolean): Promise<HTMLCanvasElement>;
  svg(clear: boolean): string;
  pdf(page: 'a4' | 'fit'): Promise<Blob>;
  json?: () => string;
}
const deva = /[\u0900-\u097f]/;
let lettersReady: Promise<void> | null = null;
/** Loads the Hindi letters once, on devices that have none. Without internet the page works on with what is there. */
function letters(text: string): Promise<void> {
  if (!lettersReady && !deva.test(text)) return Promise.resolve();
  return (lettersReady ??= hindiFont().then(remeasure, () => void (lettersReady = null)));
}
const allWords = (c: Chart) => JSON.stringify([c.name, c.nodes, c.lines]);
const fileName = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'flowchart';

function chartOut(c: Chart): Out {
  const f = frame(c, routes(c));
  const need = () => {
    if (!c.nodes.length) throw new Error('The drawing is empty. Add a shape first.');
  };
  return {
    name: fileName(c.name),
    size: [f.w, f.h],
    async canvas(k, clear) {
      need();
      const cv = createCanvas(f.w * k, f.h * k);
      const g = cv.getContext('2d')!;
      if (!clear) {
        g.fillStyle = '#fff';
        g.fillRect(0, 0, cv.width, cv.height);
      }
      drawOn(new CanvasSurf(g, f.w * MM, f.h * MM, k / MM), c);
      return cv;
    },
    svg(clear) {
      need();
      return toSvg(c, { clear });
    },
    async pdf(page) {
      need();
      const { makePdf } = await import('../documents/_docs-studio');
      return makePdf(pdfPage(f.w * MM, f.h * MM, page, c.name, (q, x, y, k) => drawOn(q, c, x, y, MM * k)));
    },
    json: () => JSON.stringify({ app: APP, version: 1, charts: [c] }, null, 1),
  };
}
function pdfPage(w: number, hh: number, page: 'a4' | 'fit', title: string, draw: (q: any, x: number, y: number, k: number) => void) {
  if (page === 'fit') {
    // PDF pages stop at 5080 mm.
    const k = Math.min(1, 5000 / Math.max(w, hh));
    return { w: Math.max(30, w * k), h: Math.max(30, hh * k), file: title, pages: [(q: any) => draw(q, 0, 0, k)] };
  }
  const [W, H] = w > hh * 1.05 ? [297, 210] : [210, 297];
  const top = title.trim() ? 22 : 10;
  const k = Math.min(1.25, (W - 20) / w, (H - top - 10) / hh);
  if (k < 0.45) toast('This chart is large for one A4 page, so the words get small. Choose "As large as the chart" for a larger page.', 'info', 6000);
  return {
    w: W,
    h: H,
    file: title,
    pages: [
      (q: any) => {
        if (title.trim()) q.text(title, W / 2, 15, { z: 16, b: true, c: '#17303b', al: 'c', max: W - 24 });
        draw(q, (W - w * k) / 2, top, k);
      },
    ],
  };
}

let engine: Promise<any> | null = null;
/** Mermaid in its strict mode: no scripts, no links, and words stay words. */
function mermaid(): Promise<any> {
  engine ??= import('mermaid').then(
    ({ default: m }) => {
      m.initialize({
        startOnLoad: false, securityLevel: 'strict', suppressErrorRendering: true, htmlLabels: false, theme: 'default', maxTextSize: 60000, maxEdges: 800,
        fontFamily: 'Arial, "Liberation Sans", "Noto Sans Devanagari", "Nirmala UI", "Kohinoor Devanagari", sans-serif',
        flowchart: { useMaxWidth: false, htmlLabels: false },
        gantt: { useMaxWidth: false, useWidth: 960 }, // otherwise as narrow as the phone, with the dates on top of each other
      } as any);
      return m;
    },
    (e) => {
      engine = null;
      throw e;
    },
  );
  return engine;
}
const MERMAID_SAMPLE = {
  en: `flowchart TD
  A([Start]) --> B[/Phone number/]
  B --> C{Is it 10 digits?}
  C -->|Yes| D[Send the OTP]
  C -->|No| E[Show an error]
  E --> B
  D --> F([End])`,
  hi: `flowchart TD
  A([शुरू]) --> B[/मोबाइल नंबर/]
  B --> C{10 अंक का है?}
  C -->|हाँ| D[OTP भेजें]
  C -->|नहीं| E[गलती दिखाएँ]
  E --> B
  D --> F([समाप्त])`,
};

const mount: ToolMount = async (root, ctx) => {
  const lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
  // ---- saved charts
  const saved = persisted<any>('flowchart', null);
  const store: Store = { open: '', charts: [] };
  const raw = saved.get();
  for (const x of Array.isArray(raw?.charts) ? raw.charts.slice(0, MAX_CHARTS) : []) {
    const c = clean(x);
    if (c && !store.charts.some((y) => y.id === c.id)) store.charts.push(c);
  }
  let fresh = '';
  const same = (c: Chart) => JSON.stringify([c.nodes, c.lines, c.name]);
  const example = (id: string): Chart => {
    const e = EXAMPLES.find((x) => x.id === id)!;
    return fromList(e[lang][1], e.type, e[lang][0]);
  };
  await letters(lang === 'hi' ? 'क' : JSON.stringify(store.charts));
  if (!store.charts.length) {
    store.charts.push(example('admission'));
    fresh = same(store.charts[0]);
  }
  const now = () => store.charts.find((c) => c.id === store.open) ?? store.charts[0];
  store.open = store.charts.some((c) => c.id === raw?.open) ? raw.open : store.charts[0].id;
  let warned = false;
  let unsaved = false;
  const KEY = 'tn:tool:flowchart';
  /** What this tab last read or wrote, and the charts in it. */
  let seen: string | null = null;
  let known = new Set<string>(store.charts.map((c) => c.id));
  try {
    seen = localStorage.getItem(KEY);
    if (raw === null) known.clear();
  } catch {
    /* private window */
  }
  /** Another tab may have saved in the meantime: keep its newer and its new charts, and drop what it deleted. */
  const merge = () => {
    let there: Chart[];
    try {
      const text = localStorage.getItem(KEY);
      if (text === null || text === seen) return;
      const j = JSON.parse(text);
      if (!Array.isArray(j?.charts)) return;
      there = j.charts.map((x: unknown) => clean(x)).filter(Boolean);
    } catch {
      return;
    }
    const ids = new Set(there.map((c) => c.id));
    store.charts = store.charts.filter((c) => c.id === store.open || ids.has(c.id) || !known.has(c.id));
    let again: Chart | null = null;
    for (const y of there) {
      const i = store.charts.findIndex((c) => c.id === y.id);
      if (i < 0) {
        if (!known.has(y.id) && store.charts.length < MAX_CHARTS) store.charts.push(y);
      } else if (y.at > store.charts[i].at) {
        store.charts[i] = y;
        if (y.id === store.open) again = y;
      }
    }
    if (again) {
      nameIn.value = again.name;
      ed.open(again);
      drawLook();
    }
    files();
  };
  const saveNow = () => {
    if (!unsaved) return;
    merge();
    unsaved = false;
    saved.set(store);
    known = new Set(store.charts.map((c) => c.id));
    try {
      seen = localStorage.getItem(KEY);
      if (!warned && seen !== JSON.stringify(store)) {
        warned = true;
        toast('There is no more room in this browser to save. Download the file with your charts.', 'error', 6000);
      }
    } catch {
      /* private window: nothing can be saved */
    }
  };
  const saveSoon = debounce(saveNow, 300);
  const save = () => {
    unsaved = true;
    saveSoon();
  };

  // ---- Mermaid text of the drawing
  const code = h('pre', { class: 'tk-code' });
  const codeBox = h('details', { class: 'fl-help' }, h('summary', null, 'Mermaid text of this drawing'), h('p', { class: 'tk-hint', style: 'margin-top:0' }, 'For GitHub, Notion and other places that read Mermaid. Positions and colours are not in it.'), code, h('div', { class: 'tk-row', style: 'padding:10px 0 12px' }, copyButton(() => code.textContent ?? '', 'Copy the text')));
  const codeLater = debounce(() => (code.textContent = toMermaid(ed.chart)), 200);

  // ---- draw
  const nameIn = input({ value: now().name, placeholder: 'Name of the chart', attrs: { maxlength: 80, 'aria-label': 'Name of the chart', 'data-no-translate': lang === 'en' ? '' : undefined }, onInput: (v) => ((ed.chart.name = v), (ed.chart.at = Date.now()), save(), files()) });
  const ed = flowEditor({
    chart: now(),
    signal: ctx.signal,
    onChange: (c) => {
      save();
      codeLater();
      if (!lettersReady && deva.test(allWords(c))) void letters('क').then(() => ed.redraw());
    },
  });
  // The tab is closed, reloaded or put away: save at once.
  const leave = () => {
    ed.flush(true);
    saveNow();
  };
  const away = () => {
    if (document.visibilityState !== 'hidden') return;
    ed.flush(false);
    saveNow();
  };
  addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', away);
  const look = panel({ title: 'Look', class: 'fl-look' });
  const drawLook = () => {
    const c = ed.chart;
    const set = <K extends keyof Chart>(k: K, v: Chart[K]) => ((c[k] = v), ed.changed());
    setChildren(
      look,
      h('div', { class: 'tk-panel-title' }, h('span', null, 'Look')),
      field('Lines', segmented([{ value: 'elbow', label: 'Right angles' }, { value: 'straight', label: 'Straight' }, { value: 'curve', label: 'Curved' }], { value: c.route, onChange: (v) => set('route', v as Chart['route']) })),
      c.type === 'flow' ? field('Direction', segmented([{ value: 'TB', label: 'Downwards' }, { value: 'LR', label: 'Sideways' }], { value: c.dir, onChange: (v) => ((c.dir = v as Chart['dir']), ed.tidy()) })) : null,
      field('Colours', segmented([{ value: 'colour', label: 'Colour' }, { value: 'plain', label: 'Black and white' }], { value: c.look, onChange: (v) => set('look', v as Chart['look']) })),
      field('Letters', segmented([{ value: '12', label: 'Small' }, { value: '14', label: 'Medium' }, { value: '17', label: 'Large' }], { value: String(c.size), onChange: (v) => set('size', Number(v)) })),
    );
  };
  const start = (c: Chart): boolean => {
    // An example that was only looked at is not kept.
    const old = now();
    if (old && fresh && same(old) === fresh) store.charts = store.charts.filter((x) => x !== old);
    if (store.charts.length >= MAX_CHARTS) return toast(`Up to ${MAX_CHARTS} charts can be saved here. Delete one first.`, 'error', 4000), false;
    store.charts.unshift(c);
    fresh = same(c);
    show(c);
    return true;
  };
  const show = (c: Chart) => {
    store.open = c.id;
    nameIn.value = c.name;
    ed.open(c);
    drawLook();
    files();
    save();
  };
  const newBlank = (type: Type) => {
    const c = blank();
    c.type = type;
    return c;
  };
  const chip = (label: string, onClick: () => void) => h('button', { type: 'button', class: 'ub-chip', onClick }, label);
  const LABELS: Record<string, string> = { admission: 'Admission process', order: 'Order process', login: 'Login', largest: 'Largest of three numbers', org: 'Org chart', mind: 'Mind map' };
  const startPanel = panel(
    null,
    h('div', { class: 'fl-chips' }, h('span', { class: 'tk-label', style: 'align-self:center' }, 'Start with'), chip('Empty page', () => start(newBlank('flow'))), ...EXAMPLES.map((e) => chip(LABELS[e.id], () => start(example(e.id))))),
  );
  const list = h('div', { 'data-no-translate': '' });
  const files = () =>
    setChildren(
      list,
      store.charts.map((c) =>
        h('div', { class: 'fl-file' },
          h('button', { type: 'button', 'aria-pressed': String(c.id === store.open), onClick: () => c.id !== store.open && ((fresh = ''), show(c)) }, c.name.trim() || (lang === 'hi' ? 'बिना नाम का चार्ट' : 'Chart without a name'), ' ', h('small', null, new Date(c.at).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }))),
          button('', { icon: 'trash', title: lang === 'hi' ? 'हटाएँ' : 'Delete', onClick: () => {
            if (!confirm('Delete this chart from this device?')) return;
            store.charts = store.charts.filter((x) => x !== c);
            if (!store.charts.length) store.charts.push(newBlank('flow'));
            if (c.id === store.open) {
              fresh = '';
              show(store.charts[0]);
            } else files(), save();
          } }))),
    );
  const openFile = async () => {
    const [f] = await pickFiles('.json,application/json');
    if (!f) return;
    try {
      let j: any;
      try {
        j = JSON.parse(await readText(f));
      } catch {
        throw new Error('This file can not be read. Choose a JSON file that was saved here.');
      }
      if (j?.app !== APP || !Array.isArray(j.charts)) throw new Error('This file was not made with this flowchart maker.');
      const got = j.charts.map(clean).filter(Boolean) as Chart[];
      if (!got.length) throw new Error('There is no chart in this file.');
      const room = MAX_CHARTS - store.charts.length;
      if (got.length > room) throw new Error(`Up to ${MAX_CHARTS} charts can be saved here. Delete one first.`);
      got.forEach((c, i) => {
        if (store.charts.some((x) => x.id === c.id) || got.slice(0, i).some((x) => x.id === c.id)) c.id = uid();
      });
      await letters(JSON.stringify(got));
      store.charts.unshift(...got);
      fresh = '';
      show(store.charts[0]);
      toast(got.length === 1 ? 'The chart is open' : `${got.length} charts added`);
    } catch (e: any) {
      toast(e.message, 'error', 5000);
    }
  };
  const mine = panel(
    'My charts',
    list,
    h('div', { class: 'tk-row' },
      button('Open a file', { icon: 'folder-open', onClick: openFile }),
      button('Save all in one file', { icon: 'save', onClick: () => downloadText(JSON.stringify({ app: APP, version: 1, charts: store.charts }), 'my-flowcharts.json', 'application/json') })),
    h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, 'The charts are saved only in this browser on this device. Save the file to keep them or to open them on another device.'),
  );

  // ---- write
  const notes = persisted<any>('flowchart-text', null);
  const old = notes.get() ?? {};
  const str = (v: unknown, d: string) => (typeof v === 'string' && v.trim() ? v.slice(0, 60000) : d);
  const ex0 = EXAMPLES.find((e) => e.id === 'login')!;
  const w = {
    kind: old.kind === 'mermaid' ? 'mermaid' : 'list',
    type: (['flow', 'org', 'mind'].includes(old.type) ? old.type : 'flow') as Type,
    list: str(old.list, ex0[lang][1]),
    code: str(old.code, MERMAID_SAMPLE[lang]),
  };
  let written: { out: Out; chart?: Chart; db?: any } | null = null;
  const shot = h('div', { class: 'fl-shot', 'data-no-translate': '' });
  const msg = h('div', { role: 'status' });
  const area = textarea({ rows: 14, mono: true, wrap: false, attrs: { 'aria-label': 'Text of the chart', 'data-no-translate': '' }, onInput: (v) => {
    if (w.kind === 'list') w.list = v;
    else w.code = v;
    notes.set(w);
    renderLater();
  } });
  const toBoard = button('Put it on the drawing board', { icon: 'pen-line', variant: 'primary', onClick: () => {
    if (!written) return;
    try {
      let c = written.chart && clean({ ...written.chart, id: uid() });
      let left: string[] = [];
      if (!c && written.db) {
        const r = fromMermaid(written.db);
        c = r.chart;
        left = r.left;
      }
      if (!c) return;
      fresh = '';
      if (!start(c)) return;
      fresh = '';
      tab.value = 'draw';
      swap('draw');
      if (left.length) setTimeout(() => left.forEach((x) => toast(x, 'info', 5000)), 100);
    } catch (e: any) {
      toast(e.message, 'error', 5000);
    }
  } });
  let run = 0;
  let url = '';
  const showSvg = (svg: string, width: number) => {
    const next = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    // A picture can not run anything, whatever is written in the text.
    setChildren(shot, h('img', { src: next, alt: '', style: `width:${Math.round(width)}px` }));
    URL.revokeObjectURL(url);
    url = next;
  };
  const render = async () => {
    const mine_ = ++run;
    const kind = w.kind;
    try {
      if (kind === 'list') {
        await letters(w.list);
        const c = fromList(w.list, w.type);
        written = { out: chartOut(c), chart: c };
        showSvg(toSvg(c), written.out.size[0]);
      } else {
        const text = w.code.trim();
        if (!text) throw new Error('Write or paste Mermaid text.');
        if (/@\{[^}]*\bimg\s*:/.test(text)) throw new Error('Pictures from the internet are not loaded here. Take the "img" part out of the text.');
        if (!written && !shot.childElementCount) setChildren(shot, h('div', { class: 'spinner' }));
        let m: any;
        try {
          m = await mermaid();
        } catch {
          throw new Error('The Mermaid part could not be loaded. Check your internet connection and try again.');
        }
        await letters(text);
        const { svg } = await m.render(`flm${mine_}`, text);
        // Mermaid codes some signs twice when it writes plain SVG words.
        const safe = (await sanitizeSvg(svg)).svg
          .replace(/&amp;(quot|lt|gt|amp|#\d+);/g, '&$1;')
          .replace(/<a\b[^>]*>/g, '<a>') // no links in the saved file, and nothing that is fetched from elsewhere
          .replace(/url\(\s*(?!\s|["']?#|&quot;#)[^)]*\)/gi, 'none');
        const db = /^\s*(?:---[\s\S]*?---\s*)?(?:%%[^\n]*\n\s*)*(flowchart|graph)\b/.test(text) ? (await m.mermaidAPI.getDiagramFromText(text)).db : undefined;
        if (mine_ !== run) return;
        const box_ = /viewBox="([-\d.e]+)[ ,]+([-\d.e]+)[ ,]+([-\d.e]+)[ ,]+([-\d.e]+)"/.exec(safe);
        const [W, H] = box_ ? [Number(box_[3]), Number(box_[4])] : [800, 600];
        const file = safe.replace(/^<svg\b[^>]*>/, (t) => t.replace(/\s(?:width|height)="[^"]*"/g, '').replace(/max-width:[^;"]*;?/g, '').replace('<svg', `<svg width="${W}" height="${H}"`));
        const white = file.replace(/^(<svg\b[^>]*>)/, `$1<rect x="${box_?.[1] ?? 0}" y="${box_?.[2] ?? 0}" width="${W}" height="${H}" fill="#ffffff"/>`);
        const canvas = (k: number, clear: boolean) => svgToCanvas(file, W * k, H * k, clear ? undefined : '#ffffff');
        written = {
          db,
          out: {
            name: 'mermaid-chart', size: [W, H], canvas, svg: (clear) => (clear ? file : white),
            async pdf(page) {
              const { makePdf } = await import('../documents/_docs-studio');
              let k = 3;
              while (k > 0.3 && !canvasFits(W * k, H * k)) k *= 0.8;
              const cv = await canvas(k, false);
              return makePdf(pdfPage(W * MM, H * MM, page, '', (q, x, y, z) => q.img(cv, x, y, W * MM * z, H * MM * z, { fit: 'contain' })));
            },
          },
        };
        showSvg(white, W);
      }
      if (mine_ !== run) return;
      setChildren(msg);
      shot.style.opacity = '';
    } catch (e: any) {
      if (mine_ !== run) return;
      written = null;
      shot.style.opacity = '0.35';
      const text = String(e?.message ?? e).split('\n');
      const at = /line (\d+)/i.exec(text[0]);
      setChildren(msg, notice(kind === 'list' || !/parse|lexical|syntax|diagram|expect/i.test(text[0]) ? text.join(' ').slice(0, 300) : at ? `Mermaid does not understand line ${at[1]}.` : 'Mermaid does not understand this text. The first line says the kind of chart, for example "flowchart TD".', 'error'));
    }
    toBoard.hidden = !(written && (written.chart || written.db));
    document.getElementById(`dflm${mine_}`)?.remove();
  };
  const renderLater = debounce(render, 350);
  const HELP = {
    list: [
      'One line is one shape, joined to the line before.',
      'A line that ends with a question mark is a decision. Move its answers in with spaces: "  Yes: Pay the fee" and "  No: Ask again".',
      '"-> Name of a shape" goes back or ahead to a shape that is there already.',
      'Start, End, Input, Output, Print, Document: and Note: get their own shape.',
      'The sign | starts a new line inside a shape.',
    ],
    tree: ['One line is one box. A line that is moved in with spaces hangs below the line before it.', 'The sign | starts a new line inside a box.'],
    mermaid: ['Mermaid is a small language for charts, used on GitHub and in Notion. AI chat tools can write it for you.', 'All kinds are drawn here: flowchart, sequenceDiagram, gantt, pie, mindmap, classDiagram and more.', 'Only a flowchart can be put on the drawing board.', 'Links and scripts in the text are switched off.'],
  };
  const helpList = h('ul');
  const typeSeg = segmented([{ value: 'flow', label: 'Flowchart' }, { value: 'org', label: 'Org chart' }, { value: 'mind', label: 'Mind map' }], { value: w.type, onChange: (v) => {
    const before = EXAMPLES.some((e) => e[lang][1] === w.list) || !w.list.trim();
    w.type = v as Type;
    if (before) w.list = EXAMPLES.find((e) => e.id === { flow: 'login', org: 'org', mind: 'mind' }[w.type])![lang][1];
    form();
  } });
  const typeField = field('Kind of chart', typeSeg);
  const exSel = select([{ value: '', label: 'Choose…' }, ...EXAMPLES.map((e) => ({ value: e.id, label: LABELS[e.id] }))], { onChange: (v) => {
    const e = EXAMPLES.find((x) => x.id === v);
    if (!e) return;
    w.list = e[lang][1];
    w.type = e.type;
    exSel.value = '';
    form();
  } });
  const exField = field('Fill in an example', exSel);
  const form = () => {
    typeField.hidden = exField.hidden = w.kind === 'mermaid';
    typeSeg.value = w.type;
    area.value = w.kind === 'list' ? w.list : w.code;
    setChildren(helpList, HELP[w.kind === 'mermaid' ? 'mermaid' : w.type === 'flow' ? 'list' : 'tree'].map((x) => h('li', null, x)));
    written = null;
    setChildren(shot);
    notes.set(w);
    void render();
  };
  const kindSeg = segmented([{ value: 'list', label: 'Plain list' }, { value: 'mermaid', label: 'Mermaid code' }], { value: w.kind, onChange: (v) => ((w.kind = v), form()) });
  const writeView = h(
    'div',
    { class: 'tk-grid-2 fl-write' },
    panel('Write the chart', field('How do you write it?', kindSeg), typeField, exField, area, h('details', { class: 'fl-help' }, h('summary', null, 'How to write it'), helpList)),
    panel('Result', shot, msg, h('div', { class: 'tk-row' }, toBoard)),
  );

  // ---- out
  let view: 'draw' | 'write' = 'draw';
  let clear = false;
  let page: 'a4' | 'fit' = 'a4';
  const out = async (): Promise<Out> => {
    if (view === 'draw') {
      // First the letters, then the size of the picture.
      await letters(allWords(ed.chart));
      return chartOut(ed.chart);
    }
    if (!written) throw new Error('Fix the text first, then save.');
    return written.out;
  };
  const png = async (o: Out): Promise<Blob> => {
    let k = 2;
    while (k > 0.2 && !canvasFits(o.size[0] * k, o.size[1] * k)) k *= 0.8;
    if (k < 2) toast('This chart is very large, so the picture was made smaller.');
    return canvasToBlob(await o.canvas(k, clear));
  };
  const act = (fn: () => Promise<unknown>) => async (e: MouseEvent) => {
    try {
      await busy((e.target as Element).closest('button')!, fn);
    } catch (x: any) {
      if (x?.name !== 'AbortError') toast(x?.message ?? String(x), 'error', 5000);
    }
  };
  const jsonB = button('File to edit later (JSON)', { icon: 'file-text', onClick: act(async () => {
    const o = await out();
    if (o.json) downloadText(o.json(), `${o.name}.json`, 'application/json');
  }) });
  const outPanel = panel(
    { title: 'Save and share', class: 'fl-out' },
    h('div', { class: 'tk-row' },
      button('PNG picture', { icon: 'image', variant: 'primary', onClick: act(async () => { const o = await out(); downloadBlob(await png(o), `${o.name}.png`); }) }),
      button('PDF', { icon: 'file', onClick: act(async () => { const o = await out(); downloadBlob(await o.pdf(page), `${o.name}.pdf`); }) }),
      button('SVG', { icon: 'download', onClick: act(async () => { const o = await out(); downloadText(o.svg(clear), `${o.name}.svg`, 'image/svg+xml'); }) }),
      typeof ClipboardItem !== 'undefined' ? button('Copy picture', { icon: 'copy', onClick: act(async () => { await copyImage(png(await out())); toast('Picture copied'); }) }) : null,
      typeof navigator.share === 'function' ? button('Share', { icon: 'share-2', onClick: act(async () => {
        const o = await out();
        const f = new File([await png(o)], `${o.name}.png`, { type: 'image/png' });
        if (!navigator.canShare?.({ files: [f] })) throw new Error('This browser can not share pictures. Save the PNG and send that.');
        await navigator.share({ files: [f] }).catch((e) => {
          if (e?.name !== 'AbortError') throw new Error('Sharing did not work here. Save the PNG and send that.');
        });
      }) }) : null,
      jsonB),
    h('div', { class: 'tk-options' },
      field('PDF page', select([{ value: 'a4', label: 'A4, ready to print' }, { value: 'fit', label: 'As large as the chart' }], { value: page, onChange: (v) => (page = v as 'a4' | 'fit') })),
      checkbox('See-through ground (PNG and SVG)', { onChange: (v) => (clear = v) })),
    h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, 'The PNG is twice as large as on the screen, so it stays sharp. In the PDF, Hindi words are a sharp picture: they print well, but can not be searched or copied.'),
    codeBox,
  );

  const drawView = h('div', { class: 'tk-col' }, startPanel, panel(null, h('div', { class: 'fl-name' }, nameIn), ed.el));
  const swap = (v: string) => {
    view = v as 'draw' | 'write';
    drawView.hidden = view !== 'draw';
    writeView.hidden = view !== 'write';
    leftCol.hidden = codeBox.hidden = view !== 'draw';
    bottom.style.gridTemplateColumns = view === 'draw' ? '' : 'minmax(0,1fr)';
    jsonB.hidden = view !== 'draw';
    if (view === 'draw') ed.fit();
    else form();
  };
  const tab = tabs([{ id: 'draw', label: 'Draw' }, { id: 'write', label: 'Write' }], { value: 'draw', onChange: swap });
  const leftCol = h('div', { class: 'tk-col' }, look, mine);
  const bottom = h('div', { class: 'tk-grid-2', style: 'align-items:start' }, leftCol, outPanel);
  root.append(stack(tab, drawView, writeView, bottom));
  drawLook();
  files();
  swap('draw');
  return () => {
    removeEventListener('pagehide', leave);
    document.removeEventListener('visibilitychange', away);
    URL.revokeObjectURL(url);
  };
};
export default mount;
