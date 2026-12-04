import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, notice, kv, table, statGrid, copyText, toast, grid2, badge } from '../../lib/ui';
import { ensureStyles, n3 } from './_css';
import { svgInput, sanitizeSvg, parseSvg, svgBlobUrl, bytes, formatBytes } from './_svg';
import { parseColor, toHex } from './_color';

const COLOR_ATTRS = ['fill', 'stroke', 'stop-color', 'color', 'flood-color', 'lighting-color'];
const SHAPES = ['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon'];

function analyze(text: string) {
  const info = parseSvg(text);
  const all = [...info.doc.getElementsByTagName('*')];
  const tags = new Map<string, number>();
  const colors = new Map<string, number>();
  const fonts = new Map<string, number>();
  const warnings: string[] = [];
  const editorNs = new Set<string>();
  let pathData = 0;
  let maxDepth = 0;
  const ids: string[] = [];
  const images: { kind: string; size: number }[] = [];
  const external = new Set<string>();
  const texts: string[] = [];
  const addColor = (raw: string) => {
    const v = raw.trim();
    if (!v || v === 'none' || v === 'currentColor' || v === 'currentcolor' || v === 'inherit' || v.startsWith('url(')) return;
    const c = parseColor(v);
    if (c) colors.set(toHex(c), (colors.get(toHex(c)) ?? 0) + 1);
  };
  const scanCss = (css: string) => {
    for (const m of css.matchAll(/(?:^|[;{\s])(fill|stroke|stop-color|color|flood-color|lighting-color)\s*:\s*([^;}"]+)/g)) addColor(m[2]);
    for (const m of css.matchAll(/font-family\s*:\s*([^;}"]+)/g)) fonts.set(m[1].trim(), (fonts.get(m[1].trim()) ?? 0) + 1);
  };
  for (const el of all) {
    const tag = el.localName;
    tags.set(tag, (tags.get(tag) ?? 0) + 1);
    let d = 0;
    for (let p = el.parentElement; p; p = p.parentElement) d++;
    maxDepth = Math.max(maxDepth, d);
    if (el.id) ids.push(el.id);
    for (const a of [...el.attributes]) {
      const n = a.name.toLowerCase();
      if (COLOR_ATTRS.includes(n)) addColor(a.value);
      if (n === 'style') scanCss(a.value);
      if (n === 'font-family') fonts.set(a.value, (fonts.get(a.value) ?? 0) + 1);
      if (n.startsWith('on')) warnings.push(`Event handler attribute “${a.name}” on <${tag}>`);
      if ((n === 'href' || n === 'xlink:href') && /^\s*javascript:/i.test(a.value)) warnings.push(`JavaScript link on <${tag}>`);
      if ((n === 'href' || n === 'xlink:href') && /^\s*(https?:)?\/\//i.test(a.value)) external.add(a.value);
      if (/^(inkscape|sodipodi|sketch|figma|serif|xmlns:(inkscape|sodipodi|sketch|figma|serif|i|x|graph|a))/.test(n)) editorNs.add(n.split(':')[n.startsWith('xmlns:') ? 1 : 0]);
    }
    if (tag === 'path') pathData += (el.getAttribute('d') ?? '').length;
    if (tag === 'style') scanCss(el.textContent ?? '');
    if (tag === 'script') warnings.push('Contains a <script> element');
    if (tag === 'foreignobject' || tag === 'foreignObject') warnings.push('Contains <foreignObject> (embedded HTML)');
    if (tag === 'image') {
      const href = el.getAttribute('href') ?? el.getAttribute('xlink:href') ?? '';
      const m = /^data:(image\/[\w+.-]+)?(;base64)?,/.exec(href);
      if (m) images.push({ kind: m[1] ?? 'image', size: Math.round((href.length - m[0].length) * (m[2] ? 0.75 : 1)) });
      else if (href) images.push({ kind: 'linked file', size: 0 });
    }
    if (tag === 'text' || tag === 'tspan') {
      const t = el.textContent?.trim();
      if (t && tag === 'text') texts.push(t.slice(0, 80));
    }
  }
  const metadata = (tags.get('metadata') ?? 0) > 0;
  return { info, tags, colors, fonts, warnings: [...new Set(warnings)], editorNs, pathData, maxDepth, ids, images, external, texts, metadata, total: all.length };
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles({
    id: 'svginspect',
    css: `.si-prev{display:grid;place-items:center;min-height:260px;border-radius:var(--radius);border:1px solid var(--border);background:var(--checker);padding:16px}
.si-prev img{max-width:100%;max-height:300px}
.si-colors{display:flex;flex-wrap:wrap;gap:8px}
.si-color{display:flex;align-items:center;gap:8px;padding:5px 10px 5px 5px;border:1px solid var(--border);border-radius:10px;background:var(--surface);cursor:pointer;font:inherit;font-family:var(--mono);font-size:.78rem;color:var(--text)}
.si-color i{width:24px;height:24px;border-radius:6px;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--text) 15%,transparent)}
.si-color small{color:var(--text-3)}`,
  });
  let url = '';
  const out = h('div', { class: 'tk-col' });
  async function load(text: string, name: string) {
    try {
      const a = analyze(text);
      const s = await sanitizeSvg(text);
      if (url) URL.revokeObjectURL(url);
      url = svgBlobUrl(s.svg);
      const sortedTags = [...a.tags].sort((x, y) => y[1] - x[1]);
      const shapes = SHAPES.reduce((n, t) => n + (a.tags.get(t) ?? 0), 0);
      const colorEls = [...a.colors].sort((x, y) => y[1] - x[1]);
      setChildren(
        out,
        a.warnings.length
          ? notice(h('div', null, h('b', null, 'Security warnings: '), a.warnings.join(' · '), '. Only use this SVG inline on your site if you trust its source.'), 'warn')
          : notice('No scripts, event handlers or embedded HTML found.', 'success'),
        statGrid([
          { label: 'File size', value: formatBytes(bytes(text)) },
          { label: 'Elements', value: String(a.total) },
          { label: 'Shapes', value: String(shapes) },
          { label: 'Colors', value: String(a.colors.size) },
          { label: 'Path data', value: `${a.pathData.toLocaleString()} chars` },
          { label: 'Max nesting', value: String(a.maxDepth) },
        ]),
        grid2(
          panel('Preview (sanitized)', h('div', { class: 'si-prev' }, h('img', { src: url, alt: 'SVG preview' }))),
          panel(
            'Document',
            kv([
              ['File', name],
              ['width', a.info.widthAttr ?? '— (not set)'],
              ['height', a.info.heightAttr ?? '— (not set)'],
              ['viewBox', a.info.viewBox ? a.info.viewBox.join(' ') : '— (missing: the SVG may not scale)'],
              ['Aspect ratio', a.info.viewBox ? n3(a.info.viewBox[2] / a.info.viewBox[3], 4) : n3(a.info.width / a.info.height, 4)],
              ['preserveAspectRatio', a.info.root.getAttribute('preserveAspectRatio') ?? 'default (xMidYMid meet)'],
              ['Namespaces', [...a.info.root.attributes].filter((x) => x.name.startsWith('xmlns')).map((x) => x.name).join(', ') || '—'],
              ['IDs', a.ids.length ? `${a.ids.length} (${a.ids.slice(0, 8).join(', ')}${a.ids.length > 8 ? '…' : ''})` : 'none'],
              ['Editor data', a.editorNs.size || a.metadata ? `yes (${[...a.editorNs].join(', ') || 'metadata'}) — an optimizer can remove it` : 'none'],
            ]),
          ),
        ),
        panel(
          `Colors used (${a.colors.size})`,
          colorEls.length
            ? h(
                'div',
                { class: 'si-colors' },
                colorEls.map(([hx, n]) => h('button', { type: 'button', class: 'si-color', title: 'Copy', onClick: async () => (await copyText(hx), toast(`Copied ${hx}`)) }, h('i', { style: { background: hx } }), hx, h('small', null, `×${n}`))),
              )
            : h('div', { class: 'tk-hint' }, 'No explicit colors (the SVG may use currentColor or default black).'),
        ),
        grid2(
          panel('Elements', table(['Element', 'Count'], sortedTags.map(([t, n]) => [`<${t}>`, n]))),
          h(
            'div',
            { class: 'tk-col' },
            panel('Fonts', a.fonts.size ? h('div', { class: 'tk-row' }, [...a.fonts.keys()].map((f) => badge(f))) : h('div', { class: 'tk-hint' }, 'No fonts referenced.')),
            panel('Text content', a.texts.length ? h('div', { class: 'tk-col', style: 'gap:4px' }, a.texts.slice(0, 12).map((t) => h('div', { style: 'font-size:.85rem' }, `“${t}”`))) : h('div', { class: 'tk-hint' }, 'No <text> elements (text may be converted to paths).')),
            panel(
              'Embedded & external resources',
              a.images.length || a.external.size
                ? h(
                    'div',
                    { class: 'tk-col', style: 'gap:4px;font-size:.85rem' },
                    a.images.map((i) => h('div', null, `Image: ${i.kind}${i.size ? ` (${formatBytes(i.size)})` : ''}`)),
                    [...a.external].slice(0, 10).map((u) => h('div', { style: 'overflow-wrap:anywhere' }, `External link: ${u}`)),
                  )
                : h('div', { class: 'tk-hint' }, 'No embedded raster images or external references.'),
            ),
          ),
        ),
      );
    } catch (e: any) {
      setChildren(out, notice(e?.message ?? String(e), 'error'));
    }
  }
  const input = svgInput({ ctx, onSvg: (items) => load(items[0].text, items[0].name) });
  root.append(stack(panel(null, input.el), out));
  return () => url && URL.revokeObjectURL(url);
};

export default mount;
