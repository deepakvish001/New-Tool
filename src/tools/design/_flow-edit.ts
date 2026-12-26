/** Flowchart maker: the drawing board. Works with mouse, finger and keyboard. */
import alignLeft from 'lucide-static/dist/esm/icons/align-start-vertical.mjs';
import alignMid from 'lucide-static/dist/esm/icons/align-center-vertical.mjs';
import alignTop from 'lucide-static/dist/esm/icons/align-start-horizontal.mjs';
import alignRow from 'lucide-static/dist/esm/icons/align-center-horizontal.mjs';
import spreadX from 'lucide-static/dist/esm/icons/align-horizontal-space-between.mjs';
import spreadY from 'lucide-static/dist/esm/icons/align-vertical-space-between.mjs';
import connectIcon from 'lucide-static/dist/esm/icons/waypoints.mjs';
import { button, clamp, field, h, select, setChildren, textarea, toggleFullscreen, checkbox } from '../../lib/ui';
import { injectStyle } from '../utilities/_kit';
import {
  COLOURS, DIR, FAMILY, KINDS, MAX_NODES, MAX_LINES, box, clean, frame, label, labelPrims, lengthOf, linePrims, nodePrims, outline, paint, pathD, port, routes, tidy, trace, uid,
  type Box, type Chart, type Kind, type Ln, type Nd, type P, type Prim, type Side, type Way,
} from './_flow-core';

injectStyle(
  'flow',
  `
.fl-work{display:flex;flex-direction:column;gap:10px;min-width:0}
.fl-work:fullscreen{padding:10px;background:var(--surface);overflow:auto}
.fl-pal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
.fl-pal button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:60px;padding:6px 3px;border:0;border-radius:14px;background:var(--card);color:var(--text);font:600 .88rem/1.15 var(--font);cursor:pointer}
.fl-pal button:hover{background:var(--tint);color:var(--ink)}
.fl-pal svg{width:42px;height:22px;overflow:visible}
.fl-stage{position:relative;height:clamp(380px,66vh,680px);border-radius:16px;background:#fff;box-shadow:inset 0 0 0 1.5px var(--border);overflow:hidden}
.fl-work:fullscreen .fl-stage,.fl-work[style*="fixed"] .fl-stage{flex:1 0 auto;height:auto;min-height:52vh}
.fl-work>*{flex:none}
.fl-stage>svg{position:absolute;inset:0;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:grab;outline:0;border-radius:16px}
.fl-stage>svg:focus-visible{box-shadow:inset 0 0 0 3px var(--accent)}
.fl-stage>svg.many,.fl-stage>svg.link{cursor:crosshair}
.fl-stage>svg.pan{cursor:grabbing}
.fl-stage svg text{font-family:${FAMILY.replace(/"/g, "'")};pointer-events:none}
.fl-n{cursor:move}.fl-l{cursor:pointer}.fl-h{cursor:crosshair}
.fl-bar{position:absolute;display:flex;gap:4px;padding:4px;border-radius:14px;background:color-mix(in srgb,var(--surface) 92%,transparent);box-shadow:0 1px 6px rgb(23 48 59/.22)}
.fl-bar .tk-btn{background:none;color:var(--text)}
.fl-bar .tk-btn:hover{background:var(--tint)}
.fl-bar .tk-btn[aria-pressed=true]{background:var(--pick);color:var(--pick-ink)}
.fl-bar .tk-btn:disabled{opacity:.35}
.fl-bar .fl-zoom{min-width:62px;padding:0 6px;font-variant-numeric:tabular-nums}
.fl-tl{top:8px;left:8px}.fl-tr{top:8px;right:8px}.fl-br{right:8px;bottom:8px}
.fl-edit{position:absolute;z-index:2;padding:6px 8px;border:2px solid var(--accent);border-radius:8px;background:#fff;color:#17303b;font:16px/1.36 var(--font);text-align:center;resize:none;outline:0}
.fl-say{min-height:1.4em;color:var(--text-2);font-size:.95rem;line-height:1.4}
.fl-sel{display:grid;gap:12px;padding:12px;border-radius:16px;background:var(--card)}
.fl-sel .tk-textarea{min-height:62px;padding:8px 12px;background:var(--surface)}
.fl-sel .tk-select{background-color:var(--surface)}
.fl-sel .tk-btn{background:var(--surface);color:var(--text)}
.fl-sel .tk-btn:hover{background:var(--tint);color:var(--ink)}
.fl-sel .tk-btn.danger{color:var(--danger)}
.fl-sel .tk-btn[aria-pressed=true]{background:var(--pick);color:var(--pick-ink)}
.fl-cols{display:flex;flex-wrap:wrap;gap:6px}
.fl-cols button{width:36px;height:36px;padding:0;border:2px solid var(--b);border-radius:11px;background:var(--g);cursor:pointer}
.fl-cols button[aria-pressed=true]{outline:3px solid var(--accent);outline-offset:1px}
.fl-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}
@media (max-width:700px){
.fl-pal{grid-template-columns:repeat(3,minmax(0,1fr))}
.fl-pal button{min-height:54px;font-size:.84rem}
.fl-stage{height:min(62vh,560px)}
.fl-two{grid-template-columns:minmax(0,1fr)}
.fl-cols button{width:44px;height:44px}
.fl-bar{gap:0;padding:2px}
.fl-work .tk-btn{min-height:44px}
}
`,
);

const NS = 'http://www.w3.org/2000/svg';
function s(tag: string, at: Record<string, string | number | undefined>, ...kids: Node[]): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(at)) if (v !== undefined) el.setAttribute(k, String(v));
  el.append(...kids);
  return el;
}
/** Words become text nodes, never markup. */
export function primEl(p: Prim): SVGElement {
  if (p.k === 'p') return s('path', { d: pathD(p.d), fill: p.fill ?? 'none', stroke: p.stroke, 'stroke-width': p.lw, 'stroke-dasharray': p.dash?.join(' '), 'stroke-linejoin': 'round' });
  return s('text', { x: p.x, y: p.y, 'font-size': p.px, 'font-weight': p.b ? 700 : undefined, fill: p.c, 'text-anchor': 'middle' }, document.createTextNode(p.s));
}
const NAMES: Record<Kind, string> = { start: 'Start or end', step: 'Step', choice: 'Decision', data: 'Input or output', doc: 'Document', note: 'Note', round: 'Box' };
const hindi = () => document.documentElement.lang === 'hi';
const word = (en: string, hi: string) => (hindi() ? hi : en);

const picto = (k: Kind) => {
  const w = k === 'choice' ? 34 : 40;
  const b = { x: 21, y: 11, w, h: 20, l: 21 - w / 2, t: 1, r: 21 + w / 2, b: 21, lines: [] } as Box;
  const d: Record<string, string> = { data: 'M8 1H41L34 21H1Z', note: 'M1 1H33L41 9V21H1Z', doc: 'M1 1H41V18C31 11 14 25 1 19Z', start: 'M11 1H31A10 10 0 0 1 31 21H11A10 10 0 0 1 11 1Z' };
  return s('svg', { viewBox: '0 0 42 22', 'aria-hidden': 'true' }, s('path', { d: d[k] ?? pathD(outline(k, b)), fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
};
const svgBtn = (svg: string, title: string, onClick: () => void) => {
  const b = button('', { icon: 'circle', title, onClick });
  b.firstElementChild!.replaceWith(Object.assign(h('span', { html: svg }).firstElementChild!, {}) as Element);
  b.querySelector('svg')!.setAttribute('class', 'icon');
  return b;
};

export interface Editor {
  el: HTMLElement;
  chart: Chart;
  /** Show another chart; `fresh` forgets the steps to undo. */
  open(c: Chart, fresh?: boolean): void;
  /** Redraw after a change of the look and note it as one step. */
  changed(): void;
  tidy(): void;
  fit(): void;
  /** Draw again without a step, for example when the letters were loaded. */
  redraw(): void;
  /** Note a change that is still waiting. `leave`: the page is going, take the words that are being typed too. */
  flush(leave: boolean): void;
}

export function flowEditor(o: { chart: Chart; onChange: (c: Chart) => void; signal: AbortSignal }): Editor {
  let c = o.chart;
  let ways = new Map<string, Way>();
  let view = { x: 0, y: 0, z: 1 };
  const sel = new Set<string>();
  let line: string | null = null;
  let many = false;
  let linkFrom: string | null = null;
  let grid = true;
  let hover: string | null = null;
  let clip: { nodes: Nd[]; lines: Ln[] } | null = null;

  // ---- undo
  let past: string[] = [];
  let at = -1;
  const dump = () => JSON.stringify({ ...c, at: 0, name: '' });
  const commit = () => {
    const d = dump();
    if (d !== past[at]) {
      if (past.length) c.at = Date.now();
      past = [...past.slice(Math.max(0, at - 98), at + 1), d];
      at = past.length - 1;
    }
    bars();
    o.onChange(c);
  };
  const travel = (n: number) => {
    if (wait) commitNow();
    if (!past[at + n]) return;
    at += n;
    const back = clean(JSON.parse(past[at]))!;
    Object.assign(c, { ...back, id: c.id, name: c.name, at: Date.now() });
    for (const id of [...sel]) if (!c.nodes.some((x) => x.id === id)) sel.delete(id);
    if (line && !c.lines.some((l) => l.id === line)) line = null;
    draw();
    side();
    bars();
    o.onChange(c);
  };

  // ---- page
  const world = s('g', {});
  const gGrid = s('rect', { x: -20000, y: -20000, width: 40000, height: 40000, fill: 'url(#fl-dots)' });
  const gLines = s('g', {});
  const gNodes = s('g', {});
  const gWords = s('g', {});
  const gOver = s('g', {});
  world.append(gGrid, gLines, gNodes, gWords, gOver);
  const svg = s('svg', { tabindex: 0, role: 'application', 'aria-label': 'Drawing board. N goes to the next shape, Enter changes its words, the arrow keys move it, Delete removes it.', 'data-no-translate': '' }, s('defs', {}, s('pattern', { id: 'fl-dots', width: 20, height: 20, patternUnits: 'userSpaceOnUse' }, s('circle', { cx: 10, cy: 10, r: 1, fill: '#c9d5db' }))), world) as SVGSVGElement;
  const say = h('div', { class: 'fl-say', role: 'status' });
  const panelBox = h('div', { class: 'fl-sel' });
  const undoB = button('', { icon: 'undo-2', title: 'Undo', onClick: () => travel(-1) });
  const redoB = button('', { icon: 'redo-2', title: 'Redo', onClick: () => travel(1) });
  const manyB = button('', { icon: 'square-dashed', title: 'Select several', onClick: () => setMany(!many) });
  const gridB = button('', { icon: 'grid-3x3', title: 'Align to the grid', onClick: () => ((grid = !grid), bars()) });
  const tidyB = button('Tidy up', { icon: 'wand-sparkles', title: 'Put all shapes in order', onClick: () => api.tidy() });
  const zoomB = button('100%', { title: 'Show the whole chart', onClick: () => fit(), attrs: { class: 'tk-btn fl-zoom' } });
  const stage = h(
    'div',
    { class: 'fl-stage' },
    svg,
    h('div', { class: 'fl-bar fl-tl' }, undoB, redoB, manyB, gridB),
    h('div', { class: 'fl-bar fl-tr' }, tidyB),
    h('div', { class: 'fl-bar fl-br' }, button('', { icon: 'zoom-out', title: 'Smaller', onClick: () => zoom(1 / 1.25) }), zoomB, button('', { icon: 'zoom-in', title: 'Larger', onClick: () => zoom(1.25) }), button('', { icon: 'maximize', title: 'Full screen', onClick: () => (toggleFullscreen(work), setTimeout(fit, 350)) })),
  );
  const pal = h('div', { class: 'fl-pal', role: 'group', 'aria-label': 'Add a shape' });
  const work = h('div', { class: 'fl-work' }, pal, stage, say, panelBox);
  const palette = () => {
    const list = KINDS.filter((k) => (c.type === 'flow' ? k !== 'round' : k !== 'start'));
    if (pal.dataset.t === c.type) return;
    pal.dataset.t = c.type;
    setChildren(pal, (c.type === 'flow' ? list : ['round', ...list.filter((k) => k !== 'round')] as Kind[]).map((k) => h('button', { type: 'button', onClick: () => addShape(k) }, picto(k) as any, h('span', null, NAMES[k]))));
    pal.style.gridTemplateColumns = innerWidth > 700 ? `repeat(${list.length},minmax(0,1fr))` : '';
  };
  const bars = () => {
    undoB.disabled = at <= 0;
    redoB.disabled = at >= past.length - 1;
    manyB.setAttribute('aria-pressed', String(many));
    gridB.setAttribute('aria-pressed', String(grid));
    zoomB.querySelector('span')!.textContent = `${Math.round(view.z * 100)}%`;
    svg.classList.toggle('many', many);
    svg.classList.toggle('link', !!linkFrom);
  };
  // Finger or mouse? The last thing used counts, so a laptop with a touch screen works with both.
  const touch = { matches: matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && innerWidth < 900) };
  document.addEventListener('pointerdown', (e) => void (touch.matches = e.pointerType !== 'mouse'), { capture: true, signal: o.signal });
  const hint = () => {
    if (linkFrom) return void (say.textContent = 'Now tap the shape where the line should end.');
    if (many) return void (say.textContent = 'Tap shapes to choose them, or pull a frame around them.');
    if (!c.nodes.length) return void (say.textContent = 'Tap a shape above to begin.');
    if (line) return void (say.textContent = 'Pull the square to bend the line, or an end to join another shape.');
    if (sel.size === 1) return void (say.textContent = 'Tap a dot to add the next step, or pull it to another shape. Tap twice to change the words.');
    say.textContent = touch.matches ? 'Tap a shape or line to change it. Move the page with one finger, zoom with two.' : 'Click a shape or line to change it. Pull the empty ground to move around, Ctrl and the wheel zoom.';
  };
  const setMany = (v: boolean) => {
    many = v;
    linkFrom = null;
    bars();
    hint();
  };

  // ---- view
  const applyView = () => {
    world.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.z})`);
    bars();
  };
  const toWorld = (x: number, y: number): P => {
    const r = svg.getBoundingClientRect();
    return [(x - r.left - view.x) / view.z, (y - r.top - view.y) / view.z];
  };
  const zoomAt = (k: number, sx: number, sy: number) => {
    const z = clamp(view.z * k, 0.12, 3);
    view = { x: sx - ((sx - view.x) * z) / view.z, y: sy - ((sy - view.y) * z) / view.z, z };
    applyView();
    over();
  };
  const zoom = (k: number) => zoomAt(k, svg.clientWidth / 2, svg.clientHeight / 2);
  function fit() {
    const w = svg.clientWidth;
    const hh = svg.clientHeight;
    if (!w || !hh) return;
    const f = frame(c, ways, 20);
    // The bars at the top and, on a phone, at the bottom stay free.
    const top = 54;
    const low = w < 520 ? 54 : 8;
    const z = clamp(Math.min(w / f.w, (hh - top - low) / f.h), 0.12, 1.15);
    view = { z, x: (w - f.w * z) / 2 - f.x * z, y: top + (hh - top - low - f.h * z) / 2 - f.y * z };
    applyView();
    over();
  }
  /** Moves the page when the box is out of sight. */
  const reveal = (b: Box) => {
    const w = svg.clientWidth;
    const hh = svg.clientHeight;
    const l = b.l * view.z + view.x;
    const r = b.r * view.z + view.x;
    const t = b.t * view.z + view.y;
    const d = b.b * view.z + view.y;
    if (l < 12) view.x += 12 - l + 20;
    else if (r > w - 12) view.x -= r - w + 40;
    if (t < 60) view.y += 60 - t + 10;
    else if (d > hh - 104) view.y -= d - hh + 116;
    applyView();
  };

  // ---- drawing: only what changed is made again
  const nEls = new Map<string, { key: string; g: SVGElement }>();
  const lEls = new Map<string, { key: string; g: SVGElement; w: SVGElement | null }>();
  const drawNode = (n: Nd) => {
    const b = box(n, c.size);
    const key = [n.x, n.y, b.w, b.h, n.k, n.t, n.c, c.look, c.size].join('|');
    const old = nEls.get(n.id);
    if (old?.key === key) return;
    const g = s('g', { class: 'fl-n', 'data-n': n.id }, ...nodePrims(c, n).map(primEl));
    if (old) old.g.replaceWith(g);
    else gNodes.append(g);
    nEls.set(n.id, { key, g });
  };
  const drawLine = (l: Ln) => {
    const w = ways.get(l.id);
    if (!w) return;
    const key = JSON.stringify([w.pts, w.as, w.bs, l.t, l.p, l.dash, l.ar, c.look, c.size, c.route, c.type]);
    const old = lEls.get(l.id);
    if (old?.key === key) return;
    const pts = trace(c, w);
    const g = s('g', { class: 'fl-l', 'data-l': l.id }, s('path', { d: 'M' + pts.map((p) => p.join(' ')).join('L'), fill: 'none', stroke: 'transparent', 'stroke-width': 24, 'pointer-events': 'stroke' }), ...linePrims(c, l, w).map(primEl));
    const b = label(c, l, w);
    const t = b ? s('g', { class: 'fl-l', 'data-l': l.id, 'data-w': '1' }, ...labelPrims(c, b).map(primEl)) : null;
    old?.g.remove();
    old?.w?.remove();
    gLines.append(g);
    if (t) gWords.append(t);
    lEls.set(l.id, { key, g, w: t });
  };
  const paintAll = () => {
    for (const [id, e] of nEls) if (!c.nodes.some((n) => n.id === id)) e.g.remove(), nEls.delete(id);
    for (const [id, e] of lEls) if (!c.lines.some((l) => l.id === id)) e.g.remove(), e.w?.remove(), lEls.delete(id);
    c.lines.forEach(drawLine);
    c.nodes.forEach(drawNode);
    over();
  };
  function draw(only?: Set<string>) {
    ways = routes(c, only, only ? ways : undefined);
    paintAll();
  }
  const node = (id: string) => c.nodes.find((n) => n.id === id)!;
  const BLUE = '#0a7355';
  const guide: { x?: number; y?: number } = {};
  let pull: { from: P; to: P } | null = null;
  let frameBox: [P, P] | null = null;
  /** Frames, dots and handles. */
  function over() {
    const out: SVGElement[] = [];
    const k = 1 / view.z;
    const big = touch.matches ? 21 : 13;
    const dot = (x: number, y: number, name: string, look: SVGElement, cursor = '') => out.push(s('g', { class: 'fl-h', 'data-h': name, style: cursor ? `cursor:${cursor}` : undefined }, s('circle', { cx: x, cy: y, r: big * k, fill: 'transparent' }), look));
    for (const id of sel) {
      const n = node(id);
      if (!n) continue;
      const b = box(n, c.size);
      out.push(s('rect', { x: b.l - 5 * k, y: b.t - 5 * k, width: b.w + 10 * k, height: b.h + 10 * k, rx: 7 * k, fill: 'none', stroke: BLUE, 'stroke-width': 2 * k, 'pointer-events': 'none' }));
    }
    const dots = !pull && !many && !linkFrom ? (sel.size === 1 ? [...sel][0] : !sel.size && hover) : null;
    if (dots && node(dots)) {
      const b = box(node(dots), c.size);
      for (const d of ['t', 'r', 'b', 'l'] as Side[]) {
        const p = port(b, d);
        const gap = (touch.matches ? 22 : 17) * k;
        const x = p[0] + DIR[d][0] * gap;
        const y = p[1] + DIR[d][1] * gap;
        const r = 8 * k;
        dot(x, y, `dot:${d}:${dots}`, s('g', {}, s('circle', { cx: x, cy: y, r, fill: BLUE }), s('path', { d: `M${x - r / 2} ${y}H${x + r / 2}M${x} ${y - r / 2}V${y + r / 2}`, stroke: '#fff', 'stroke-width': 2 * k })));
      }
      if (sel.size === 1) {
        const [x, y] = [b.r + 5 * k, b.b + 5 * k];
        dot(x, y, 'size', s('rect', { x: x - 6 * k, y: y - 6 * k, width: 12 * k, height: 12 * k, rx: 3 * k, fill: '#fff', stroke: BLUE, 'stroke-width': 2 * k }), 'nwse-resize');
      }
    }
    if (line && ways.has(line) && !pull) {
      const w = ways.get(line)!;
      const pts = trace(c, w);
      out.push(s('path', { d: 'M' + pts.map((p) => p.join(' ')).join('L'), fill: 'none', stroke: BLUE, 'stroke-width': 4 * k, 'stroke-opacity': 0.45, 'pointer-events': 'none' }));
      const end = pts[pts.length - 1];
      const ring = (p: P) => s('circle', { cx: p[0], cy: p[1], r: 7 * k, fill: '#fff', stroke: BLUE, 'stroke-width': 2.5 * k });
      dot(...pts[0], 'end:a', ring(pts[0]));
      dot(...end, 'end:b', ring(end));
      if (w.move && c.route === 'elbow') {
        const a = w.pts[w.move.i];
        const b = w.pts[w.move.i + 1];
        const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        dot(x, y, 'bend', s('rect', { x: x - 6 * k, y: y - 6 * k, width: 12 * k, height: 12 * k, rx: 2 * k, fill: BLUE, stroke: '#fff', 'stroke-width': 1.5 * k }), w.move.axis === 'x' ? 'ew-resize' : 'ns-resize');
      }
    }
    if (pull) out.push(s('path', { d: `M${pull.from.join(' ')}L${pull.to.join(' ')}`, stroke: BLUE, 'stroke-width': 2.5 * k, 'stroke-dasharray': `${6 * k} ${4 * k}`, fill: 'none', 'pointer-events': 'none' }));
    if (frameBox) {
      const [a, b] = frameBox;
      out.push(s('rect', { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), width: Math.abs(a[0] - b[0]), height: Math.abs(a[1] - b[1]), fill: BLUE, 'fill-opacity': 0.08, stroke: BLUE, 'stroke-width': 1.5 * k }));
    }
    for (const [ax, v] of Object.entries(guide)) if (v !== undefined) out.push(s('path', { d: ax === 'x' ? `M${v} -20000V20000` : `M-20000 ${v}H20000`, stroke: '#e0457b', 'stroke-width': k, 'pointer-events': 'none' }));
    gOver.replaceChildren(...out);
  }

  // ---- actions
  const choose = (ids: string[], l: string | null = null) => {
    sel.clear();
    ids.forEach((i) => sel.add(i));
    line = l;
    over();
    side();
  };
  const free = (x: number, y: number, w: number, hh: number, dx: number, dy: number): P => {
    for (let i = 0; i < 40; i++) {
      const X = x + dx * i;
      const Y = y + dy * i;
      if (!c.nodes.some((n) => {
        const b = box(n, c.size);
        return X - w / 2 < b.r + 12 && X + w / 2 > b.l - 12 && Y - hh / 2 < b.b + 12 && Y + hh / 2 > b.t - 12;
      })) return [X, Y];
    }
    return [x, y];
  };
  const snap = (v: number) => (grid ? Math.round(v / 10) * 10 : Math.round(v));
  const defaultWords = (k: Kind): string => {
    if (k === 'start') return c.nodes.some((n) => n.k === 'start') ? word('End', 'समाप्त') : word('Start', 'शुरू');
    return { step: word('Step', 'कदम'), choice: word('Question?', 'सवाल?'), data: word('Input', 'इनपुट'), doc: word('Document', 'दस्तावेज़'), note: word('Note', 'नोट'), round: word('Name', 'नाम') }[k];
  };
  const full = () => {
    if (c.nodes.length < MAX_NODES) return false;
    say.textContent = `A chart can have up to ${MAX_NODES} shapes.`;
    return true;
  };
  const answer = (from: string) => {
    if (node(from)?.k !== 'choice') return undefined;
    const have = c.lines.filter((l) => l.a === from);
    const [yes, no] = [word('Yes', 'हाँ'), word('No', 'नहीं')];
    return have.length === 0 ? yes : have.length === 1 && have[0].t === yes ? no : have.length === 1 && have[0].t === no ? yes : undefined;
  };
  const join = (a: string, b: string, as?: Side) => {
    if (a === b || c.lines.length >= MAX_LINES) return null;
    if (c.lines.some((l) => l.a === a && l.b === b)) return (say.textContent = 'These two shapes are joined already.'), null;
    const t = c.type === 'flow' && node(b).k !== 'note' ? answer(a) : undefined;
    const note = node(a).k === 'note' || node(b).k === 'note';
    const l: Ln = { id: uid(), a, b, ...(as ? { as } : {}), ...(t ? { t } : {}), ...(note ? { dash: true, ar: 0 } : {}) };
    c.lines.push(l);
    return l;
  };
  /** Org charts and mind maps that nobody moved by hand are put in order again when a box is added. */
  const inOrder = () => {
    if (c.type === 'flow' || c.nodes.length < 2) return false;
    const t = structuredClone(c);
    tidy(t);
    const [dx, dy] = [c.nodes[0].x - t.nodes[0].x, c.nodes[0].y - t.nodes[0].y];
    return c.nodes.every((n, i) => Math.abs(n.x - t.nodes[i].x - dx) < 2 && Math.abs(n.y - t.nodes[i].y - dy) < 2);
  };
  /** A new shape next to another one, joined to it. */
  const addNext = (from: string, d: Side, k: Kind) => {
    if (full()) return;
    const b = box(node(from), c.size);
    const n: Nd = { id: uid(), k, x: 0, y: 0, t: defaultWords(k) };
    if (c.type !== 'flow') n.c = node(from).c === 'green' ? 'blue' : node(from).c;
    const m = box(n, c.size);
    const gap = 50;
    const x = b.x + DIR[d][0] * (b.w / 2 + gap + m.w / 2);
    const y = b.y + DIR[d][1] * (b.h / 2 + gap + m.h / 2);
    const sideways = d === 't' || d === 'b';
    [n.x, n.y] = free(x, y, m.w, m.h, sideways ? m.w + 30 : 0, sideways ? 0 : m.h + 30);
    const again = inOrder();
    c.nodes.push(n);
    const l = join(from, n.id, c.type === 'flow' ? undefined : d);
    if (l && c.type !== 'flow') l.bs = ({ t: 'b', b: 't', l: 'r', r: 'l' } as Record<Side, Side>)[d];
    if (again) {
      const { x: x0, y: y0 } = node(from);
      tidy(c);
      const [dx, dy] = [x0 - node(from).x, y0 - node(from).y];
      for (const m2 of c.nodes) (m2.x += dx), (m2.y += dy);
    }
    done(n);
  };
  const done = (n: Nd) => {
    choose([n.id]);
    draw();
    reveal(box(n, c.size));
    over();
    commit();
    side();
    if (!touch.matches) editNode(n.id, true);
  };
  function addShape(k: Kind) {
    if (full()) return;
    stopEdit();
    const from = sel.size === 1 ? [...sel][0] : null;
    if (from && (node(from).k !== 'note' || k === 'note')) {
      const outs = c.lines.filter((l) => l.a === from && node(l.b).k !== 'note').length;
      const flow: Side[] = c.type === 'mind' ? [node(from).x < 0 ? 'l' : 'r'] : c.dir === 'TB' || c.type === 'org' ? ['b', 'r', 'l'] : ['r', 'b', 't'];
      return addNext(from, k === 'note' ? (c.dir === 'TB' ? 'r' : 't') : c.type === 'flow' ? flow[Math.min(outs, 2)] : flow[0], k);
    }
    const n: Nd = { id: uid(), k, x: 0, y: 0, t: defaultWords(k) };
    const m = box(n, c.size);
    const [x, y] = toWorld(svg.getBoundingClientRect().left + svg.clientWidth / 2, svg.getBoundingClientRect().top + svg.clientHeight / 2);
    [n.x, n.y] = c.nodes.length ? free(snap(x), snap(y), m.w, m.h, 0, m.h + 30) : [snap(x), snap(y)];
    c.nodes.push(n);
    done(n);
  }
  const remove = () => {
    if (line) c.lines = c.lines.filter((l) => l.id !== line);
    else if (sel.size) {
      c.nodes = c.nodes.filter((n) => !sel.has(n.id));
      c.lines = c.lines.filter((l) => !sel.has(l.a) && !sel.has(l.b));
    } else return;
    choose([]);
    draw();
    commit();
    hint();
  };
  const copy = () => {
    if (sel.size) clip = structuredClone({ nodes: c.nodes.filter((n) => sel.has(n.id)), lines: c.lines.filter((l) => sel.has(l.a) && sel.has(l.b)) });
  };
  const paste = () => {
    if (!clip) return;
    if (c.nodes.length + clip.nodes.length > MAX_NODES) return void (say.textContent = `A chart can have up to ${MAX_NODES} shapes.`);
    const map = new Map<string, string>();
    const nodes = clip.nodes.map((n) => (map.set(n.id, uid()), { ...n, id: map.get(n.id)!, x: n.x + 30, y: n.y + 30 }));
    c.nodes.push(...nodes);
    c.lines.push(...clip.lines.map((l) => ({ ...l, id: uid(), a: map.get(l.a)!, b: map.get(l.b)! })));
    clip.nodes.forEach((n) => ((n.x += 30), (n.y += 30)));
    choose(nodes.map((n) => n.id));
    draw();
    commit();
  };
  const near = (only: Iterable<string>) => {
    const set = new Set(only);
    return new Set(c.lines.filter((l) => set.has(l.a) || set.has(l.b)).map((l) => l.id));
  };
  const arrange = (how: 'left' | 'mid' | 'top' | 'row' | 'x' | 'y') => {
    const ns = c.nodes.filter((n) => sel.has(n.id));
    const bs = ns.map((n) => box(n, c.size));
    const l = Math.min(...bs.map((b) => b.l));
    const t = Math.min(...bs.map((b) => b.t));
    const r = Math.max(...bs.map((b) => b.r));
    const d = Math.max(...bs.map((b) => b.b));
    if (how === 'x' || how === 'y') {
      const X = how === 'x';
      const order = ns.map((n, i) => ({ n, b: bs[i] })).sort((a, b) => (X ? a.n.x - b.n.x : a.n.y - b.n.y));
      const room = (X ? r - l : d - t) - bs.reduce((a, b) => a + (X ? b.w : b.h), 0);
      const gap = Math.max(16, room / (ns.length - 1));
      let p = X ? l : t;
      for (const { n, b } of order) {
        if (X) n.x = Math.round(p + b.w / 2);
        else n.y = Math.round(p + b.h / 2);
        p += (X ? b.w : b.h) + gap;
      }
    } else
      ns.forEach((n, i) => {
        if (how === 'left') n.x = l + bs[i].w / 2;
        if (how === 'mid') n.x = Math.round((l + r) / 2);
        if (how === 'top') n.y = t + bs[i].h / 2;
        if (how === 'row') n.y = Math.round((t + d) / 2);
      });
    draw();
    commit();
  };

  // ---- words on the board
  let typing: HTMLTextAreaElement | null = null;
  let stopEdit = (_keep = true) => {};
  const editWords = (b: { x: number; y: number; w: number; h: number }, value: string, all: boolean, save: (v: string) => void) => {
    stopEdit();
    const w = Math.max(150, Math.min(b.w * view.z + 16, svg.clientWidth - 16));
    const hh = Math.max(46, b.h * view.z + 8);
    const ta = h('textarea', { class: 'fl-edit', 'aria-label': 'Words', 'data-no-translate': '', maxlength: 500, style: `width:${w}px;height:${hh}px;left:${clamp(b.x * view.z + view.x - w / 2, 4, Math.max(4, svg.clientWidth - w - 4))}px;top:${clamp(b.y * view.z + view.y - hh / 2, 4, Math.max(4, svg.clientHeight - hh - 4))}px` });
    ta.value = value;
    stage.append(ta);
    typing = ta;
    let open = true;
    stopEdit = (keep = true) => {
      if (!open) return;
      open = false;
      typing = null;
      const v = ta.value;
      ta.remove();
      if (keep && v !== value) save(v);
    };
    ta.addEventListener('blur', () => stopEdit());
    ta.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if ((e.key === 'Enter' && !e.shiftKey && !e.isComposing) || e.key === 'Escape') {
        e.preventDefault();
        stopEdit(e.key === 'Enter');
        svg.focus({ preventScroll: true });
      }
    });
    ta.focus({ preventScroll: true });
    if (all) ta.select();
  };
  function editNode(id: string, all = false) {
    const n = node(id);
    const b = box(n, c.size);
    editWords(b, n.t, all, (v) => {
      n.t = v.trim();
      draw();
      commit();
      side();
    });
  }
  const editLine = (id: string) => {
    const l = c.lines.find((x) => x.id === id)!;
    const w = ways.get(id)!;
    const pts = trace(c, w);
    const b = label(c, l, w) ?? { x: (pts[0][0] + pts[pts.length - 1][0]) / 2, y: (pts[0][1] + pts[pts.length - 1][1]) / 2, w: 90, h: 24 };
    editWords(b, l.t ?? '', true, (v) => {
      if (v.trim()) l.t = v.trim().slice(0, 200);
      else delete l.t;
      draw();
      commit();
      side();
    });
  };

  // ---- pointer
  type Drag =
    | { t: 'pan'; x: number; y: number; vx: number; vy: number }
    | { t: 'move'; start: P; ids: Map<string, P>; lead: string }
    | { t: 'frame'; start: P; had: string[] }
    | { t: 'link'; from: string; d: Side; at: P }
    | { t: 'end'; which: 'a' | 'b'; at: P }
    | { t: 'bend'; start: P; m: number }
    | { t: 'label'; id: string }
    | { t: 'size'; n: Nd; b: Box };
  const fingers = new Map<number, P>();
  let drag: Drag | null = null;
  let moved = false;
  let down: { x: number; y: number; id?: string; line?: string; multi: boolean } | null = null;
  let pinch: { d: number; x: number; y: number } | null = null;
  let last = { t: 0, id: '' };
  const under = (e: PointerEvent, skip?: string) => {
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      const id = el.closest?.('[data-n]')?.getAttribute('data-n');
      if (id && id !== skip) return id;
    }
    // A finger is thick: take a shape close to it too.
    const [x, y] = toWorld(e.clientX, e.clientY);
    const m = 12 / view.z;
    return c.nodes.find((n) => {
      const b = box(n, c.size);
      return n.id !== skip && x > b.l - m && x < b.r + m && y > b.t - m && y < b.b + m;
    })?.id;
  };
  const cancel = () => {
    drag = null;
    pull = null;
    frameBox = null;
    guide.x = guide.y = undefined;
    svg.classList.remove('pan');
  };
  svg.addEventListener('pointerdown', (e: PointerEvent) => {
    if (e.button > 1) return;
    stopEdit();
    svg.focus({ preventScroll: true });
    svg.setPointerCapture?.(e.pointerId);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) {
      // A second finger: put back what the first one began to move.
      if (drag?.t === 'move') for (const [id, p] of drag.ids) [node(id).x, node(id).y] = p;
      const was = drag;
      cancel();
      if (was?.t === 'move' && moved) draw();
      const [a, b] = [...fingers.values()];
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
      down = null;
      over();
      return;
    }
    if (fingers.size > 2) return;
    moved = false;
    const el = e.target as Element;
    const hd = el.closest('[data-h]')?.getAttribute('data-h');
    const id = el.closest('[data-n]')?.getAttribute('data-n') ?? undefined;
    const ln = el.closest('[data-l]')?.getAttribute('data-l') ?? undefined;
    const p = toWorld(e.clientX, e.clientY);
    const multi = many || e.shiftKey || e.ctrlKey || e.metaKey;
    down = { x: e.clientX, y: e.clientY, id, line: ln, multi };
    if (hd?.startsWith('dot:')) {
      const [, d, from] = hd.split(':');
      down.id = undefined;
      drag = { t: 'link', from, d: d as Side, at: port(box(node(from), c.size), d as Side) };
    } else if (hd?.startsWith('end:') && line) {
      const w = trace(c, ways.get(line)!);
      drag = { t: 'end', which: hd[4] as 'a' | 'b', at: hd[4] === 'a' ? w[w.length - 1] : w[0] };
    } else if (hd === 'bend' && line) drag = { t: 'bend', start: p, m: c.lines.find((l) => l.id === line)!.m ?? 0 };
    else if (hd === 'size') drag = { t: 'size', n: node([...sel][0]), b: box(node([...sel][0]), c.size) };
    else if (linkFrom) drag = null;
    else if (id && e.button === 0) {
      const ids = sel.has(id) ? [...sel] : [id];
      drag = { t: 'move', start: p, ids: new Map(ids.map((i) => [i, [node(i).x, node(i).y]])), lead: id };
    } else if (ln && el.closest('[data-w]')) drag = { t: 'label', id: ln };
    else if (multi && !ln && e.button === 0) drag = { t: 'frame', start: p, had: [...sel] };
    else drag = { t: 'pan', x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
  });
  let tick = 0;
  svg.addEventListener('pointermove', (e: PointerEvent) => {
    if (!fingers.has(e.pointerId)) {
      if (e.pointerType === 'mouse') {
        const el = e.target as Element;
        const id = el.closest('[data-n]')?.getAttribute('data-n') ?? (el.closest('[data-h]') ? hover : null);
        if (id !== hover) {
          hover = id;
          if (!sel.size) over();
        }
      }
      return;
    }
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && fingers.size === 2) {
      const [a, b] = [...fingers.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const x = (a[0] + b[0]) / 2;
      const y = (a[1] + b[1]) / 2;
      const r = svg.getBoundingClientRect();
      view.x += x - pinch.x;
      view.y += y - pinch.y;
      zoomAt(d / Math.max(1, pinch.d), x - r.left, y - r.top);
      pinch = { d, x, y };
      return;
    }
    if (!drag || !down) return;
    if (!moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < (e.pointerType === 'mouse' ? 4 : 9)) return;
    moved = true;
    const { clientX, clientY } = e;
    cancelAnimationFrame(tick);
    tick = requestAnimationFrame(() => step(clientX, clientY));
  });
  function step(cx: number, cy: number) {
    const g = drag;
    if (!g) return;
    const p = toWorld(cx, cy);
    if (g.t === 'pan') {
      svg.classList.add('pan');
      view.x = g.vx + cx - g.x;
      view.y = g.vy + cy - g.y;
      return applyView();
    }
    if (g.t === 'move') {
      if (!sel.has(g.lead)) choose([g.lead]);
      const from = g.ids.get(g.lead)!;
      let x = snap(from[0] + p[0] - g.start[0]);
      let y = snap(from[1] + p[1] - g.start[1]);
      guide.x = guide.y = undefined;
      if (grid) {
        // Line up with another shape when it is close.
        const rx = from[0] + p[0] - g.start[0];
        const ry = from[1] + p[1] - g.start[1];
        const reach = 7 / view.z;
        for (const n of c.nodes) {
          if (g.ids.has(n.id)) continue;
          if (guide.x === undefined && Math.abs(n.x - rx) < reach) guide.x = x = n.x;
          if (guide.y === undefined && Math.abs(n.y - ry) < reach) guide.y = y = n.y;
        }
      }
      for (const [id, q] of g.ids) {
        const n = node(id);
        n.x = q[0] + x - from[0];
        n.y = q[1] + y - from[1];
      }
      return draw(near(g.ids.keys()));
    }
    if (g.t === 'frame') {
      frameBox = [g.start, p];
      const [l, r] = [g.start[0], p[0]].sort((a, b) => a - b);
      const [t, b] = [g.start[1], p[1]].sort((a, b2) => a - b2);
      sel.clear();
      g.had.forEach((i) => sel.add(i));
      for (const n of c.nodes) if (n.x > l && n.x < r && n.y > t && n.y < b) sel.add(n.id);
      return over();
    }
    if (g.t === 'link' || g.t === 'end') {
      pull = { from: g.at, to: p };
      return over();
    }
    if (g.t === 'size') {
      g.n.w = Math.round(clamp(snap((p[0] - g.n.x) * 2), 60, 900));
      g.n.h = Math.round(clamp(snap((p[1] - g.n.y) * 2), 30, 900));
      return draw(near([g.n.id]));
    }
    const l = c.lines.find((x) => x.id === (g.t === 'label' ? g.id : line));
    if (!l) return;
    const w = ways.get(l.id)!;
    if (g.t === 'bend' && w.move) {
      // Keep the way as it is and move only its middle part.
      l.as = w.as;
      l.bs = w.bs;
      l.va = w.va;
      l.m = Math.round((g.m + (w.move.axis === 'x' ? p[0] - g.start[0] : p[1] - g.start[1])) / 2) * 2;
      return draw(new Set([l.id]));
    }
    if (g.t === 'label') {
      const pts = trace(c, w);
      const len = lengthOf(pts);
      let best = [0.5, Infinity];
      let sum = 0;
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]];
        const q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const t = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (q * q), 0, 1);
        const d = Math.hypot(a[0] + (b[0] - a[0]) * t - p[0], a[1] + (b[1] - a[1]) * t - p[1]);
        if (d < best[1]) best = [(sum + q * t) / len, d];
        sum += q;
      }
      l.p = Math.round(best[0] * 100) / 100;
      return draw(new Set([l.id]));
    }
  }
  const up = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId)) return;
    cancelAnimationFrame(tick);
    if (pinch) {
      if (fingers.size < 2) pinch = null;
      if (!fingers.size) down = null;
      drag = null;
      return;
    }
    const g = drag;
    const d = down;
    if (moved && g && e.type === 'pointerup') step(e.clientX, e.clientY);
    cancel();
    down = null;
    if (!d || e.type !== 'pointerup') return void draw();
    if (moved && g) {
      if (g.t === 'move' || g.t === 'size' || g.t === 'bend' || g.t === 'label') {
        draw();
        commit();
        side();
      } else if (g.t === 'frame') {
        over();
        side();
      } else if (g.t === 'link') {
        const to = under(e, g.from);
        if (to) {
          const l = join(g.from, to, g.d);
          if (l) {
            choose([], l.id);
            draw();
            commit();
            side();
          }
        } else if (!full()) {
          const [x, y] = toWorld(e.clientX, e.clientY);
          const k: Kind = c.type === 'flow' ? 'step' : 'round';
          const n: Nd = { id: uid(), k, x: snap(x), y: snap(y), t: defaultWords(k) };
          if (c.type !== 'flow') n.c = node(g.from).c;
          c.nodes.push(n);
          join(g.from, n.id, g.d);
          done(n);
        }
        over();
      } else if (g.t === 'end') {
        const l = c.lines.find((x) => x.id === line)!;
        const to = under(e, g.which === 'a' ? l.b : l.a);
        if (to) {
          l[g.which] = to;
          for (const k of ['as', 'bs', 'va', 'm'] as const) delete l[k];
          draw();
          commit();
        }
        over();
      }
      return;
    }
    // ---- a tap
    if (g?.t === 'link') return addNext(g.from, g.d, c.type === 'flow' ? 'step' : 'round');
    if (linkFrom) {
      const from = linkFrom;
      const to = under(e, from);
      linkFrom = null;
      if (to) {
        const l = join(from, to);
        if (l) {
          choose([], l.id);
          draw();
          commit();
        }
      }
      side();
      return bars();
    }
    const key = d.id ?? d.line ?? '';
    const twice = key && last.id === key && e.timeStamp - last.t < 420;
    last = { t: e.timeStamp, id: key };
    if (g && !['move', 'pan', 'label', 'frame'].includes(g.t)) return;
    if (d.id) {
      if (d.multi) {
        if (sel.has(d.id)) sel.delete(d.id);
        else sel.add(d.id);
        line = null;
        over();
        side();
      } else {
        choose([d.id]);
        if (twice) editNode(d.id);
      }
    } else if (d.line) {
      choose([], d.line);
      if (twice) editLine(d.line);
    } else if (!d.multi) choose([]);
  };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  svg.addEventListener('wheel', (e: WheelEvent) => {
    const wide = !!document.fullscreenElement;
    if (!e.ctrlKey && !e.metaKey && !wide) return; // the page scrolls as usual
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      const r = svg.getBoundingClientRect();
      zoomAt(Math.exp(-clamp(e.deltaY, -120, 120) * 0.0035), e.clientX - r.left, e.clientY - r.top);
    } else {
      view.x -= e.shiftKey ? e.deltaY : e.deltaX;
      view.y -= e.shiftKey ? 0 : e.deltaY;
      applyView();
    }
  }, { passive: false });

  // ---- keyboard
  svg.addEventListener('keydown', (e: KeyboardEvent) => {
    const cmd = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    const arrow = ({ arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] } as Record<string, P>)[k];
    const act = () => {
      if (cmd && k === 'z') return travel(e.shiftKey ? 1 : -1), true;
      if (cmd && k === 'y') return travel(1), true;
      if (cmd && k === 'a') return choose(c.nodes.map((n) => n.id)), true;
      if (cmd && k === 'c') return sel.size ? (copy(), true) : false;
      if (cmd && k === 'x') return sel.size ? (copy(), remove(), true) : false;
      if (cmd && k === 'v') return clip ? (paste(), true) : false;
      if (cmd && k === 'd') return sel.size ? (copy(), paste(), true) : false;
      if (cmd || e.altKey) return false;
      if (k === 'delete' || k === 'backspace') return remove(), true;
      if (k === 'escape') return (linkFrom = null), setMany(false), choose([]), true;
      if (k === 'enter' && linkFrom && sel.size === 1) {
        const l = join(linkFrom, [...sel][0]);
        linkFrom = null;
        if (l) choose([], l.id), draw(), commit();
        return side(), bars(), true;
      }
      if (k === 'enter' || k === 'f2') return sel.size === 1 ? (editNode([...sel][0]), true) : line ? (editLine(line), true) : false;
      if (k === 'n' && c.nodes.length) {
        const i = c.nodes.findIndex((n) => sel.has(n.id));
        const n = c.nodes[(i + (e.shiftKey ? -1 : 1) + c.nodes.length) % c.nodes.length];
        choose([n.id]);
        reveal(box(n, c.size));
        over();
        say.textContent = n.t; // read out by a screen reader
        return true;
      }
      if (k === '+' || k === '=') return zoom(1.25), true;
      if (k === '-') return zoom(0.8), true;
      if (k === '0') return fit(), true;
      if (arrow) {
        if (!sel.size) return (view.x -= arrow[0] * 40), (view.y -= arrow[1] * 40), applyView(), true;
        const by = e.shiftKey ? 1 : 10;
        for (const n of c.nodes) if (sel.has(n.id)) (n.x += arrow[0] * by), (n.y += arrow[1] * by);
        return draw(), later(), true;
      }
      return false;
    };
    if (act()) {
      e.preventDefault();
      e.stopPropagation();
    }
  });
  let wait: ReturnType<typeof setTimeout> | undefined;
  function commitNow() {
    clearTimeout(wait);
    wait = undefined;
    commit();
  }
  const later = () => {
    clearTimeout(wait);
    wait = setTimeout(commitNow, 400);
  };

  // ---- what is chosen
  const swatches = (now: string | undefined, set: (v: string | undefined) => void) => {
    const el = h('div', { class: 'fl-cols' });
    const NAMES_: Record<string, string> = { green: 'Green', blue: 'Blue', amber: 'Yellow', violet: 'Violet', teal: 'Turquoise', red: 'Red', grey: 'Grey', white: 'White' };
    for (const [id, [g, b]] of Object.entries(COLOURS))
      el.append(h('button', { type: 'button', title: NAMES_[id], 'aria-label': NAMES_[id], 'aria-pressed': String(now === id), style: `--g:${g};--b:${b}`, onClick: () => (set(id), el.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x.title === NAMES_[id]) )), side()) }));
    return el;
  };
  function side() {
    palette();
    hint();
    panelBox.hidden = !sel.size && !line;
    if (line) {
      const l = c.lines.find((x) => x.id === line);
      if (!l) return;
      const ta = textarea({ rows: 2, value: l.t ?? '', attrs: { maxlength: 200, 'data-no-translate': '' }, onInput: (v) => {
        if (v.trim()) l.t = v;
        else delete l.t;
        draw(new Set([l.id]));
      } });
      ta.addEventListener('change', commit);
      const quick = (t: string) => button(t, { size: 'sm', attrs: { 'data-no-translate': '' }, onClick: () => ((l.t = t), draw(), commit(), side()) });
      const change = (fn: () => void) => () => (fn(), draw(), commit(), side());
      setChildren(
        panelBox,
        h('div', { class: 'fl-two' },
          h('div', { class: 'tk-col' }, field('Words on the line', ta), h('div', { class: 'tk-row' }, quick(word('Yes', 'हाँ')), quick(word('No', 'नहीं')))),
          h('div', { class: 'tk-col' },
            field('Arrow', select([{ value: '1', label: 'At the end' }, { value: '2', label: 'At both ends' }, { value: '0', label: 'No arrow' }], { value: String(l.ar ?? (c.type === 'flow' ? 1 : 0)), onChange: (v) => change(() => (l.ar = Number(v)))() })),
            checkbox('Dashed line', { checked: !!l.dash, onChange: (v) => change(() => (v ? (l.dash = true) : delete l.dash))() }))),
        h('div', { class: 'tk-row' },
          button('Turn around', { icon: 'arrow-left-right', onClick: change(() => { [l.a, l.b] = [l.b, l.a]; [l.as, l.bs] = [l.bs, l.as]; delete l.va; delete l.m; }) }),
          l.as || l.bs || l.m || l.p !== undefined ? button('Find the way again', { icon: 'refresh-cw', onClick: change(() => { for (const k of ['as', 'bs', 'va', 'm', 'p'] as const) delete l[k]; }) }) : null,
          button('Delete', { icon: 'trash', variant: 'danger', onClick: remove })),
      );
      return;
    }
    if (sel.size === 1) {
      const n = node([...sel][0]);
      if (!n) return;
      const ta = textarea({ rows: 2, value: n.t, attrs: { maxlength: 500, 'data-no-translate': '' }, onInput: (v) => {
        n.t = v;
        draw(near([n.id]));
      } });
      ta.addEventListener('change', commit);
      setChildren(
        panelBox,
        h('div', { class: 'fl-two' },
          field('Words in the shape', ta),
          h('div', { class: 'tk-col' },
            field('Shape', select(KINDS.map((k) => ({ value: k, label: NAMES[k] })), { value: n.k, onChange: (v) => ((n.k = v as Kind), draw(), commit()) })),
            c.look === 'colour' ? field('Colour', swatches(n.c ?? Object.keys(COLOURS).find((k) => COLOURS[k][0] === paint(c, n)[0]), (v) => ((n.c = v), draw(), commit()))) : null)),
        h('div', { class: 'tk-row' },
          svgBtnText(connectIcon, 'Join to another shape', () => ((linkFrom = n.id), bars(), hint(), over(), stage.scrollIntoView({ block: 'nearest' }))),
          button('Copy', { icon: 'copy', onClick: () => (copy(), paste()) }),
          n.w || n.h ? button('Size by the words', { icon: 'minimize', onClick: () => (delete n.w, delete n.h, draw(), commit(), side()) }) : null,
          button('Delete', { icon: 'trash', variant: 'danger', onClick: remove })),
      );
      return;
    }
    if (sel.size > 1)
      setChildren(
        panelBox,
        h('div', { class: 'tk-label' }, `${sel.size} shapes chosen`),
        h('div', { class: 'tk-row' },
          svgBtn(alignLeft, 'Same left edge', () => arrange('left')), svgBtn(alignMid, 'In one column', () => arrange('mid')), svgBtn(alignTop, 'Same top edge', () => arrange('top')), svgBtn(alignRow, 'In one row', () => arrange('row')),
          sel.size > 2 ? svgBtn(spreadX, 'Same room side by side', () => arrange('x')) : null, sel.size > 2 ? svgBtn(spreadY, 'Same room one below the other', () => arrange('y')) : null),
        c.look === 'colour' ? field('Colour', swatches(undefined, (v) => (c.nodes.forEach((n) => sel.has(n.id) && (n.c = v)), draw(), commit()))) : null,
        h('div', { class: 'tk-row' }, button('Copy', { icon: 'copy', onClick: () => (copy(), paste()) }), button('Delete', { icon: 'trash', variant: 'danger', onClick: remove })),
      );
  }
  const svgBtnText = (svg_: string, text: string, onClick: () => void) => {
    const b = button(text, { icon: 'plus', onClick });
    const i = h('span', { html: svg_ }).firstElementChild!;
    i.setAttribute('class', 'icon');
    b.querySelector('svg')!.replaceWith(i);
    return b;
  };

  const ro = new ResizeObserver(() => {
    if (!typing) applyView();
    if (first && svg.clientWidth) {
      first = false;
      fit();
    }
  });
  let first = true;
  ro.observe(stage);
  document.addEventListener('fullscreenchange', () => setTimeout(fit, 60), { signal: o.signal });
  o.signal.addEventListener('abort', () => ro.disconnect());

  const api: Editor = {
    el: work,
    get chart() {
      return c;
    },
    set chart(v) {
      c = v;
    },
    open(next, fresh = true) {
      stopEdit(false);
      clearTimeout(wait);
      wait = undefined;
      c = next;
      sel.clear();
      line = null;
      linkFrom = null;
      many = false;
      if (fresh) {
        past = [];
        at = -1;
      }
      gNodes.replaceChildren();
      gLines.replaceChildren();
      gWords.replaceChildren();
      nEls.clear();
      lEls.clear();
      draw();
      commit();
      side();
      fit();
    },
    changed() {
      draw();
      commit();
      side();
    },
    tidy() {
      tidy(c);
      draw();
      commit();
      side();
      fit();
    },
    fit,
    redraw: () => draw(),
    flush(leave) {
      if (leave) stopEdit();
      commitNow();
    },
  };
  api.open(c);
  return api;
}
