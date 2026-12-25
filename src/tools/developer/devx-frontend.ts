// HTML/SVG to JSX, CSS converters, SVG data URIs and the SVG path viewer.
import { textTool, type OptionSpec, type OptionValues } from '../../lib/factories';
import { h, stack, panel, textarea, notice, table, setChildren, debounce, statGrid, button, copyButton, downloadButton, previewBox, fmt, readText, pickFiles } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { parseCss, parseDecls, camelProp, styleValue, jsStr, jsKey, splitTop, type Decl } from './_devx-css';
import { pascal } from './_devx-infer';
import { twClasses } from './_devx-tailwind';

// --- DOM -> JSX ------------------------------------------------------------------------
const ATTR: Record<string, string> = { class: 'className', for: 'htmlFor', 'accept-charset': 'acceptCharset', 'http-equiv': 'httpEquiv', 'xlink:href': 'xlinkHref', 'xml:space': 'xmlSpace', 'xml:lang': 'xmlLang', 'xmlns:xlink': 'xmlnsXlink' };
for (const a of 'accessKey allowFullScreen autoCapitalize autoComplete autoCorrect autoFocus autoPlay cellPadding cellSpacing charSet colSpan contentEditable controlsList crossOrigin dateTime encType enterKeyHint fetchPriority formAction formEncType formMethod formNoValidate formTarget frameBorder hrefLang inputMode itemID itemProp itemRef itemScope itemType marginHeight marginWidth maxLength minLength noModule noValidate playsInline popoverTarget popoverTargetAction readOnly referrerPolicy rowSpan spellCheck srcDoc srcLang srcSet tabIndex useMap'.split(' ')) ATTR[a.toLowerCase()] = a;
const NUMERIC = new Set(['tabIndex', 'colSpan', 'rowSpan', 'maxLength', 'minLength', 'rows', 'cols', 'size', 'span', 'start']);
const BOOL = new Set(['allowfullscreen', 'async', 'autofocus', 'autoplay', 'checked', 'controls', 'default', 'defer', 'disabled', 'formnovalidate', 'hidden', 'inert', 'itemscope', 'loop', 'multiple', 'muted', 'nomodule', 'novalidate', 'open', 'playsinline', 'readonly', 'required', 'reversed', 'selected']);
const EVENTS: Record<string, string> = {};
for (const e of 'onClick onDoubleClick:ondblclick onChange onInput onSubmit onReset onFocus onBlur onKeyDown onKeyUp onKeyPress onMouseDown onMouseUp onMouseMove onMouseEnter onMouseLeave onMouseOver onMouseOut onLoad onError onScroll onWheel onTouchStart onTouchMove onTouchEnd onPaste onCopy onCut onDrag onDragStart onDragEnd onDragEnter onDragLeave onDragOver onDrop onContextMenu onSelect onInvalid onToggle onPlay onPause onEnded onPointerDown onPointerUp onPointerMove onPointerEnter onPointerLeave onPointerOver onPointerOut onPointerCancel onTouchCancel onAuxClick onBeforeInput onAnimationStart onAnimationEnd onAnimationIteration onTransitionEnd onTimeUpdate onVolumeChange onCanPlay onLoadedData onLoadedMetadata'.split(' ')) {
  const [r, n] = e.split(':');
  EVENTS[n ?? r.toLowerCase()] = r;
}
const INLINE = new Set('a abbr b bdi bdo br button cite code data dfn em i img input kbd label mark q s samp select small span strong sub sup svg time u var tspan textPath'.split(' '));

function styleObj(css: string): string {
  const seen = new Map<string, string>();
  for (const d of parseDecls(css)) {
    const v = styleValue(d, false);
    seen.set(camelProp(d.prop), typeof v === 'number' ? String(v) : jsStr(v));
  }
  return `{{ ${[...seen].map(([k, v]) => `${jsKey(k)}: ${v}`).join(', ')} }}`;
}
const tpl = (s: string) => '`' + s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${') + '`';
/** One-line form, so re-indenting the output cannot change the text. */
const tplLine = (s: string) => tpl(s).replace(/\r?\n/g, '\\n');
const jsxText = (s: string) => s.replace(/&(?=#?\w+;)/g, '&amp;').replace(/[{}<>]/g, (c) => `{'${c}'}`).replace(/\u00a0/g, '&nbsp;');

interface JsxCtx {
  svg?: boolean;
  /** Extra attributes for the outermost element, already in JSX form. */
  rootAttrs?: string[];
  comments?: boolean;
}
function attrs(el: Element, c: JsxCtx): string[] {
  const out: string[] = [];
  const tag = el.localName;
  for (const { name: raw, value } of Array.from(el.attributes)) {
    const lower = raw.toLowerCase();
    if (lower === 'style') {
      if (parseDecls(value).length) out.push(`style=${styleObj(value)}`);
      continue;
    }
    if (/^on[a-z]+$/.test(lower)) {
      const code = value.trim();
      if (code) out.push(`${EVENTS[lower] ?? 'on' + lower[2].toUpperCase() + lower.slice(3)}={(event) => { ${code} }}`);
      continue;
    }
    let name = ATTR[lower] ?? raw;
    if (!/^(data|aria)-/.test(lower) && !ATTR[lower]) name = raw.replace(/[-:]([a-z])/g, (_, ch) => ch.toUpperCase());
    if (tag === 'input' || tag === 'textarea') {
      if (lower === 'value' && !/^(hidden|submit|button|reset|checkbox|radio)$/i.test(el.getAttribute('type') ?? '')) name = 'defaultValue';
      if (lower === 'checked') name = 'defaultChecked';
    }
    if (!/^[A-Za-z_][\w.:-]*$/.test(name)) continue;
    if (BOOL.has(lower)) out.push(name);
    else if (NUMERIC.has(name) && /^-?\d+$/.test(value)) out.push(`${name}={${value}}`);
    else if (/[\n"\\]/.test(value)) out.push(`${name}={${jsStr(value)}}`);
    else out.push(`${name}="${value.replace(/&/g, '&amp;')}"`);
  }
  return out;
}

/** Children of <pre>, where every space and line break counts. */
function verbatim(nodes: Node[], c: JsxCtx): string {
  return nodes
    .map((n) => {
      if (n.nodeType === Node.TEXT_NODE) {
        const t = n.textContent ?? '';
        return /[\t\r\n{}<>&\u00a0]|^ | $| {2}/.test(t) ? `{${tplLine(t)}}` : t;
      }
      if (n.nodeType !== Node.ELEMENT_NODE) return '';
      const el = n as Element;
      const open = [`<${el.localName}`, ...attrs(el, c)].join(' ');
      return el.childNodes.length ? `${open}>${verbatim(Array.from(el.childNodes), c)}</${el.localName}>` : `${open} />`;
    })
    .join('');
}

function toJsx(node: Node, ind: number, c: JsxCtx, isRoot = false): string {
  const pad = '  '.repeat(ind);
  if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.CDATA_SECTION_NODE) {
    const t = (node.textContent ?? '').replace(/[ \t\r\n\f]+/g, ' ');
    return pad + jsxText(t.trim());
  }
  if (node.nodeType === Node.COMMENT_NODE) return `${pad}{/* ${(node.textContent ?? '').trim().replace(/\*\//g, '* /')} */}`;
  const el = node as Element;
  const tag = el.localName;
  const at = attrs(el, c);
  if (isRoot && c.rootAttrs) at.push(...c.rootAttrs);
  const kids = Array.from(el.childNodes).filter((n) => n.nodeType === Node.ELEMENT_NODE || n.nodeType === Node.TEXT_NODE || n.nodeType === Node.CDATA_SECTION_NODE || (c.comments && n.nodeType === Node.COMMENT_NODE));
  if (tag === 'textarea' && el.textContent) {
    at.push(`defaultValue={${tplLine(el.textContent)}}`);
    kids.length = 0;
  }
  const one = `${pad}<${tag}${at.length ? ' ' + at.join(' ') : ''}`;
  const long = one.length > 110 && at.length > 1;
  const open = long ? `${pad}<${tag}\n${at.map((a) => `${pad}  ${a}`).join('\n')}\n${pad}` : one;
  const text = el.textContent ?? '';
  if (['script', 'style'].includes(tag)) return text.trim() ? `${open}>{${tpl(text)}}</${tag}>` : `${open}${long ? '' : ' '}/>`;
  if (tag === 'pre' && text) return `${open}>${verbatim(Array.from(el.childNodes), c)}</${tag}>`;
  const body = children(kids, ind + 1, c);
  if (!body) return `${open}${long ? '' : ' '}/>`;
  return body.inline ? `${open}>${body.s}</${tag}>` : `${open}>\n${body.s}\n${pad}</${tag}>`;
}

function children(kids: Node[], ind: number, c: JsxCtx): { s: string; inline: boolean } | null {
  const blank = (n: Node) => (n.nodeType === Node.TEXT_NODE || n.nodeType === Node.CDATA_SECTION_NODE) && !/[^ \t\r\n\f]/.test(n.textContent ?? '');
  const real = kids.filter((n) => !blank(n));
  if (!real.length) return null;
  const isText = (n: Node) => n.nodeType === Node.TEXT_NODE || n.nodeType === Node.CDATA_SECTION_NODE;
  const isInline = (n?: Node | null) => !!n && n.nodeType === Node.ELEMENT_NODE && INLINE.has((n as Element).localName);
  const mixed = real.some(isText) && real.every((n) => isText(n) || isInline(n) || n.nodeType === Node.COMMENT_NODE);
  if (mixed || (real.length === 1 && isText(real[0]))) {
    // Keep mixed text on one line so the spaces between words survive.
    let s = kids
      .map((n) => (isText(n) ? jsxText((n.textContent ?? '').replace(/[ \t\r\n\f]+/g, ' ')) : toJsx(n, 0, c).replace(/\n\s*/g, ' ')))
      .join('');
    if (kids.some((n) => /\n/.test(n.textContent ?? '')) || c.svg) s = s.trim();
    return { s, inline: true };
  }
  const pad = '  '.repeat(ind);
  const rows: string[] = [];
  kids.forEach((n, i) => {
    if (blank(n)) {
      if (!c.svg && isInline(kids[i - 1]) && isInline(kids[i + 1])) rows.push(`${pad}{' '}`);
      return;
    }
    const t = !c.svg && isText(n) ? (n.textContent ?? '') : '';
    // Text next to an inline element on its own line would lose the space between them.
    if (/^[ \t\r\n\f]/.test(t) && isInline(kids[i - 1])) rows.push(`${pad}{' '}`);
    rows.push(toJsx(n, ind, c));
    if (/[ \t\r\n\f]$/.test(t) && isInline(kids[i + 1])) rows.push(`${pad}{' '}`);
  });
  return { s: rows.join('\n'), inline: false };
}

const compOpts: OptionSpec[] = [
  { key: 'comp', label: 'Wrap in a component', type: 'checkbox', default: true },
  { key: 'name', label: 'Component name', type: 'text', default: 'MyComponent', width: 'sm', showIf: (v) => v.comp },
];
const indent = (s: string, n: number) => s.split('\n').map((l) => (l ? '  '.repeat(n) + l : l)).join('\n');

const HTML = `<!-- Sign-up card -->
<div class="card" style="padding: 16px; background-color: #fff; --gap: 8px">
  <label for="email">Email <b>address</b></label>
  <input type="email" id="email" class="input" tabindex="1" maxlength="80" required>
  <button type="submit" onclick="submitForm()" disabled>Join {now}</button>
  <br>
  <img src="logo.png" alt="Logo">
</div>`;
const htmlToJsx = textTool({
  mono: true,
  rows: 18,
  inputLabel: 'HTML',
  outputLabel: 'JSX',
  initial: HTML,
  sample: HTML,
  acceptFile: '.html,.htm,.svg,.txt,text/html',
  downloadName: (o) => (o.comp ? `${pascal(String(o.name || 'MyComponent'))}.jsx` : 'markup.jsx'),
  options: [...compOpts, { key: 'comments', label: 'Keep comments', type: 'checkbox', default: true }],
  transform: (s, o) => {
    if (!s.trim()) return '';
    const p = new DOMParser();
    let frag: ParentNode;
    if (/<(!doctype|html|body|head)\b/i.test(s)) frag = p.parseFromString(s, 'text/html').body;
    // A template keeps fragments such as a bare <tr>, and nothing inside it runs or loads.
    else frag = p.parseFromString(`<template>${s}</template>`, 'text/html').querySelector('template')!.content;
    const c: JsxCtx = { comments: o.comments };
    const kids = Array.from(frag.childNodes).filter((n) => n.nodeType !== Node.COMMENT_NODE || o.comments);
    const real = kids.filter((n) => n.nodeType !== Node.TEXT_NODE || (n.textContent ?? '').trim());
    if (!real.length) throw new Error('No HTML elements were found in the input.');
    let out: string;
    if (real.length === 1 && real[0].nodeType === Node.ELEMENT_NODE) out = toJsx(real[0], 0, c);
    else {
      const b = children(kids, 1, c)!;
      out = b.inline ? `<>${b.s}</>` : `<>\n${b.s}\n</>`;
    }
    if (!o.comp) return out + '\n';
    return `export default function ${pascal(String(o.name || 'MyComponent'))}() {\n  return (\n${indent(out, 2)}\n  );\n}\n`;
  },
});

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 1 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z"/>
</svg>`;
function parseSvg(s: string): Element {
  const m = /<svg[\s\S]*<\/svg\s*>|<svg[^>]*\/>/i.exec(s);
  if (!m) throw new Error('No <svg> element was found. Paste the full SVG code.');
  let src = m[0];
  // Older Illustrator files declare their namespaces as entities in the DOCTYPE.
  for (const e of s.matchAll(/<!ENTITY\s+([\w.-]+)\s+(?:"([^"]*)"|'([^']*)')\s*>/g)) src = src.split(`&${e[1]};`).join(e[2] ?? e[3]);
  if (/xlink:/.test(src) && !/xmlns:xlink=/.test(src)) src = src.replace(/<svg/i, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
  if (!/^<svg[^>]*\sxmlns=/i.test(src)) src = src.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  const doc = new DOMParser().parseFromString(src, 'image/svg+xml');
  if (doc.querySelector('parsererror')) throw new Error('This SVG is not well-formed XML. Check for unclosed tags or missing quotes.');
  return doc.documentElement;
}
const svgToJsx = textTool({
  mono: true,
  rows: 18,
  inputLabel: 'SVG',
  outputLabel: 'React component',
  initial: SVG,
  sample: SVG,
  acceptFile: '.svg,image/svg+xml',
  downloadName: (o) => `${pascal(String(o.name || 'Icon'))}.${o.lang === 'ts' ? 'tsx' : 'jsx'}`,
  options: [
    { key: 'lang', label: 'Language', type: 'segmented', options: [{ value: 'ts', label: 'TypeScript' }, { value: 'js', label: 'JavaScript' }] },
    { key: 'comp', label: 'Wrap in a component', type: 'checkbox', default: true },
    { key: 'name', label: 'Component name', type: 'text', default: 'HeartIcon', width: 'sm', showIf: (v) => v.comp },
    { key: 'props', label: 'Pass props to <svg>', type: 'checkbox', default: true, showIf: (v) => v.comp },
    { key: 'size', label: 'Remove width and height', type: 'checkbox' },
    { key: 'cur', label: 'Replace colours with currentColor', type: 'checkbox' },
    { key: 'title', label: 'Hide from screen readers (decorative)', type: 'checkbox' },
  ],
  transform: (s, o) => {
    if (!s.trim()) return '';
    const el = parseSvg(s);
    el.querySelectorAll('metadata').forEach((x) => x.remove());
    for (const n of [el, ...Array.from(el.querySelectorAll('*'))]) {
      // Editor-only data (Inkscape, Sketch, Illustrator) is not valid in JSX.
      if (n !== el && n.prefix && n.prefix !== 'svg') {
        n.remove();
        continue;
      }
      for (const a of Array.from(n.attributes)) if ((a.prefix && !['xlink', 'xml'].includes(a.prefix)) || (/^xmlns:/.test(a.name) && a.name !== 'xmlns:xlink')) n.removeAttribute(a.name);
      if (o.cur)
        for (const k of ['fill', 'stroke']) {
          const v = n.getAttribute(k);
          if (v && !/^(none|currentcolor|transparent|inherit|url\()/i.test(v)) n.setAttribute(k, 'currentColor');
          const st = n.getAttribute('style');
          if (st) n.setAttribute('style', st.replace(new RegExp(`(^|[;\\s])(${k}\\s*:\\s*)(?!none|currentcolor|transparent|inherit|url\\()[^;]+`, 'gi'), '$1$2currentColor'));
        }
    }
    // Shapes without a fill are black by default, so the root needs one to follow the text colour.
    if (o.cur && !el.getAttribute('fill') && !/(^|[;\s])fill\s*:/i.test(el.getAttribute('style') ?? '')) el.setAttribute('fill', 'currentColor');
    if (o.size) {
      const w = parseFloat(el.getAttribute('width') ?? '');
      const hh = parseFloat(el.getAttribute('height') ?? '');
      if (!el.getAttribute('viewBox') && w > 0 && hh > 0) el.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      el.removeAttribute('width');
      el.removeAttribute('height');
    }
    const extra: string[] = [];
    if (o.title && !el.getAttribute('aria-hidden')) extra.push('aria-hidden="true"');
    if (o.comp && o.props) extra.push('{...props}');
    const jsx = toJsx(el, 0, { svg: true, rootAttrs: extra }, true);
    if (!o.comp) return jsx + '\n';
    const name = pascal(String(o.name || 'Icon'));
    const ts = o.lang === 'ts' && o.props;
    return `${ts ? "import type { SVGProps } from 'react';\n\n" : ''}export default function ${name}(${o.props ? 'props' + (ts ? ': SVGProps<SVGSVGElement>' : '') : ''}) {\n  return (\n${indent(jsx, 2)}\n  );\n}\n`;
  },
});

// --- SVG -> data URI ----------------------------------------------------------------------
const uri = (svg: string, o: OptionValues) => {
  if (o.enc === 'b64') {
    let bin = '';
    for (const b of new TextEncoder().encode(svg)) bin += String.fromCharCode(b);
    return 'data:image/svg+xml;base64,' + btoa(bin);
  }
  if (o.enc === 'full') return 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27');
  // Compact form: double quotes become single ones, unless the SVG already uses single quotes itself.
  const t = svg.replace(/%/g, '%25').replace(/"/g, svg.includes("'") ? '%22' : "'").replace(/'/g, svg.includes("'") ? '%27' : "'");
  return 'data:image/svg+xml,' + t.replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/\{/g, '%7B').replace(/\}/g, '%7D').replace(/[^\x20-\x7e]+/g, (c) => encodeURIComponent(c));
};
const cleanSvg = (s: string, o: OptionValues) => {
  let t = new XMLSerializer().serializeToString(parseSvg(s));
  // Spaces between tags are visible inside <text>, so they stay in that case.
  if (o.min) t = t.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, /<(text|style|script)\b/i.test(t) ? '> <' : '><').replace(/\s+/g, ' ').trim();
  else t = t.replace(/\r?\n/g, ' ');
  return t;
};
const svgToUri = textTool({
  mono: true,
  rows: 12,
  inputLabel: 'SVG',
  outputLabel: 'Data URI',
  initial: SVG,
  sample: SVG,
  acceptFile: '.svg,image/svg+xml',
  downloadName: (o) => (o.wrap === 'raw' || o.wrap === 'img' ? 'svg-data-uri.txt' : 'svg-data-uri.css'),
  options: [
    { key: 'enc', label: 'Encoding', type: 'segmented', options: [{ value: 'mini', label: 'Compact' }, { value: 'full', label: 'Full percent' }, { value: 'b64', label: 'Base64' }] },
    { key: 'wrap', label: 'Output', type: 'select', options: [{ value: 'css', label: 'CSS background-image' }, { value: 'mask', label: 'CSS mask' }, { value: 'img', label: 'HTML <img>' }, { value: 'raw', label: 'Data URI only' }] },
    { key: 'min', label: 'Collapse whitespace', type: 'checkbox', default: true },
  ],
  transform: (s, o) => {
    if (!s.trim()) return '';
    const u = uri(cleanSvg(s, o), o);
    if (o.wrap === 'css') return `background-image: url("${u}");`;
    if (o.wrap === 'mask') return `-webkit-mask: url("${u}") no-repeat center / contain;\nmask: url("${u}") no-repeat center / contain;`;
    if (o.wrap === 'img') return `<img src="${u.replace(/&/g, '&amp;')}" alt="">`;
    return u;
  },
  stats: (i, out) => (out ? [{ label: 'SVG', value: `${new Blob([i]).size} B` }, { label: 'Output', value: `${out.length} B` }] : []),
  extra: (out, o, inp) => {
    if (!out) return null;
    // Shown through <img>, where scripts in an SVG never run.
    return previewBox(h('img', { src: uri(cleanSvg(inp, o), o), alt: 'Preview of the SVG', style: 'max-width:100%;max-height:220px;min-width:64px' }));
  },
});

// --- CSS -> JS object ------------------------------------------------------------------------
const CSS1 = `.card {
  display: flex;
  padding: 16px 24px;
  margin-top: 0;
  background-color: #ffffff;
  border-radius: 12px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  --accent: #4f46e5;
}

.card:hover {
  transform: translateY(-2px);
}`;
const cssToJs = textTool({
  mono: true,
  rows: 18,
  inputLabel: 'CSS',
  outputLabel: 'JavaScript',
  initial: CSS1,
  sample: CSS1,
  acceptFile: '.css,.txt,text/css',
  downloadName: (o) => (o.quote === 'json' ? 'styles.json' : 'styles.js'),
  options: [
    { key: 'quote', label: 'Output', type: 'select', options: [{ value: "'", label: 'JavaScript, single quotes' }, { value: '"', label: 'JavaScript, double quotes' }, { value: 'json', label: 'JSON' }] },
    { key: 'px', label: 'px values as numbers', type: 'checkbox', hint: 'React adds px to plain numbers.' },
    { key: 'decl', label: 'Add const styles =', type: 'checkbox', default: true, showIf: (v) => v.quote !== 'json' },
  ],
  transform: (s, o) => {
    if (!s.trim()) return '';
    const rules = parseCss(s);
    if (!rules.length) throw new Error('No CSS declarations were found. Paste something like "color: red;" or a full rule.');
    const obj = (ds: Decl[]) => Object.fromEntries(ds.map((d) => [camelProp(d.prop), d.important ? `${d.value} !important` : styleValue(d, o.px)]));
    const single = rules.length === 1 && !rules[0].at.length;
    const res: Record<string, any> = {};
    if (single) Object.assign(res, obj(rules[0].decls));
    else
      for (const r of rules) {
        const simple = /^[.#]([\w-]+)$/.exec(r.selector);
        const key = simple ? camelProp(simple[1]) : r.selector || 'root';
        let t = res;
        for (const a of r.at.filter((a) => a !== r.selector)) t = t[a] ??= {};
        t[key] = { ...(t[key] ?? {}), ...obj(r.decls) };
      }
    if (o.quote === 'json') return JSON.stringify(res, null, 2);
    const print = (v: any, d: number): string =>
      v && typeof v === 'object'
        ? `{\n${Object.entries(v).map(([k, x]) => `${'  '.repeat(d + 1)}${jsKey(k, o.quote)}: ${print(x, d + 1)},`).join('\n')}\n${'  '.repeat(d)}}`
        : typeof v === 'number'
          ? String(v)
          : jsStr(v, o.quote);
    return (o.decl ? `const ${single ? 'style' : 'styles'} = ` : '') + print(res, 0) + (o.decl ? ';' : '') + '\n';
  },
});

// --- CSS -> Tailwind ----------------------------------------------------------------------------
const CSS2 = `.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  font-size: 14px;
  font-weight: 600;
  color: #ffffff;
  background-color: #2563eb;
  border-radius: 8px;
  transition: background-color 150ms;
}

.button:hover {
  background-color: #1d4ed8;
}

@media (min-width: 768px) {
  .button {
    font-size: 16px;
    padding: 12px 24px;
  }
}`;
const cssToTw = textTool({
  mono: true,
  rows: 20,
  inputLabel: 'CSS',
  outputLabel: 'Tailwind classes',
  initial: CSS2,
  sample: CSS2,
  acceptFile: '.css,.txt,text/css',
  downloadName: 'tailwind-classes.txt',
  options: [
    { key: 'v', label: 'Tailwind version', type: 'segmented', options: ['v4', 'v3'] },
    { key: 'arb', label: 'Use [arbitrary] values when nothing matches', type: 'checkbox', default: true },
    { key: 'apply', label: 'Output as @apply rules', type: 'checkbox' },
  ],
  transform: (s, o) => {
    if (!s.trim()) return '';
    const rules = parseCss(s);
    if (!rules.length) throw new Error('No CSS declarations were found. Paste something like "padding: 16px;" or a full rule.');
    const groups = new Map<string, string[]>();
    const missed: string[] = [];
    const PSEUDO: Record<string, string> = { ':hover': 'hover', ':focus': 'focus', ':focus-visible': 'focus-visible', ':focus-within': 'focus-within', ':active': 'active', ':disabled': 'disabled', ':checked': 'checked', ':visited': 'visited', ':first-child': 'first', ':last-child': 'last', ':nth-child(odd)': 'odd', ':nth-child(even)': 'even', '::before': 'before', ':before': 'before', '::after': 'after', ':after': 'after', '::placeholder': 'placeholder', '::selection': 'selection' };
    const BP: Record<string, string> = { '640px': 'sm', '768px': 'md', '1024px': 'lg', '1280px': 'xl', '1536px': '2xl', '40rem': 'sm', '48rem': 'md', '64rem': 'lg', '80rem': 'xl', '96rem': '2xl' };
    for (const r of rules) {
      const pre: string[] = [];
      let skip = false;
      for (const a of r.at) {
        const cond = a.replace(/^@media\s*/i, '');
        const min = /^(?:(?:only )?screen and )?\(min-width:\s*([^)]+)\)$/i.exec(cond);
        const max = /^(?:(?:only )?screen and )?\(max-width:\s*([^)]+)\)$/i.exec(cond);
        if (min) pre.push(BP[min[1].trim()] ?? `min-[${min[1].trim()}]`);
        else if (max) pre.push(`max-[${max[1].trim()}]`);
        else if (/prefers-color-scheme:\s*dark/i.test(cond)) pre.push('dark');
        else if (/prefers-reduced-motion:\s*reduce/i.test(cond)) pre.push('motion-reduce');
        else if (/^print$/i.test(cond)) pre.push('print');
        else skip = true;
      }
      if (skip || r.selector[0] === '@') {
        missed.push(`${r.at[r.at.length - 1] ?? r.selector} { ... }`);
        continue;
      }
      for (const selRaw of r.selector ? splitTop(r.selector, ',') : ['']) {
        let sel = selRaw.trim();
        const variants = [...pre];
        const tail: string[] = [];
        for (let m; (m = /(::?[a-z-]+(?:\([^()]*\))?)$/i.exec(sel)) && PSEUDO[m[1].toLowerCase()] && sel !== m[1]; ) {
          tail.unshift(PSEUDO[m[1].toLowerCase()]);
          sel = sel.slice(0, -m[1].length);
        }
        const prefix = [...variants, ...tail].map((x) => x + ':').join('');
        const list = groups.get(sel) ?? [];
        for (const d of r.decls) {
          const cls = twClasses(d, { v4: o.v === 'v4', arbitrary: o.arb });
          if (!cls) missed.push(`${r.selector ? r.selector + ' ' : ''}{ ${d.prop}: ${d.value} }`);
          else list.push(...cls.map((c) => (d.important ? (o.v === 'v4' ? `${prefix}${c}!` : `${prefix}!${c}`) : prefix + c)));
        }
        groups.set(sel, list);
      }
    }
    const out = [...groups]
      .filter(([, l]) => l.length)
      .map(([sel, l]) => {
        const c = [...new Set(l)].join(' ');
        if (o.apply) return `${sel || '.component'} {\n  @apply ${c};\n}`;
        return groups.size > 1 ? `/* ${sel || 'root'} */\n${c}` : c;
      });
    if (missed.length) out.push(`/* No Tailwind class found for:\n${[...new Set(missed)].map((x) => '   ' + x.replace(/\*\//g, '')).join('\n')}\n*/`);
    return out.join('\n\n');
  },
  stats: (_, out) => (out ? [{ label: 'Characters', value: out.length }] : []),
});

// --- SVG path viewer ----------------------------------------------------------------------------
type Seg = { c: string; a: number[] };
const ARGS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
const NAMES: Record<string, string> = { M: 'Move to', L: 'Line to', H: 'Horizontal line', V: 'Vertical line', C: 'Cubic curve', S: 'Smooth cubic', Q: 'Quadratic curve', T: 'Smooth quadratic', A: 'Arc', Z: 'Close path' };
function parsePath(d: string): Seg[] {
  const out: Seg[] = [];
  let i = 0;
  const ws = () => {
    while (i < d.length && /[\s,]/.test(d[i])) i++;
  };
  const num = (flag: boolean): number => {
    ws();
    if (flag) {
      if (d[i] !== '0' && d[i] !== '1') throw new Error(`Arc flags must be 0 or 1 (character ${i + 1}).`);
      return Number(d[i++]);
    }
    const m = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(d.slice(i, i + 40));
    if (!m) throw new Error(i >= d.length ? 'The path ends in the middle of a command.' : `Expected a number but found "${d[i]}" (character ${i + 1}).`);
    i += m[0].length;
    return Number(m[0]);
  };
  ws();
  while (i < d.length) {
    let c = d[i];
    if (!/[a-z]/i.test(c) || ARGS[c.toUpperCase()] === undefined) throw new Error(`"${c}" is not a path command (character ${i + 1}).`);
    if (!out.length && c.toUpperCase() !== 'M') throw new Error('A path must start with M or m.');
    i++;
    const n = ARGS[c.toUpperCase()];
    do {
      const a: number[] = [];
      for (let k = 0; k < n; k++) a.push(num(n === 7 && (k === 3 || k === 4)));
      out.push({ c, a });
      if (c === 'M') c = 'L';
      if (c === 'm') c = 'l';
      ws();
    } while (n && i < d.length && /[\d.+-]/.test(d[i]));
  }
  return out;
}
interface Abs extends Seg {
  from: [number, number];
  to: [number, number];
  ctrl: [number, number][];
}
function absolute(segs: Seg[]): Abs[] {
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let pc: [number, number] | null = null;
  let prev = '';
  return segs.map(({ c, a }) => {
    const C = c.toUpperCase();
    const rel = c !== C;
    const from: [number, number] = [x, y];
    let v = [...a];
    if (rel) v = C === 'H' ? [a[0] + x] : C === 'V' ? [a[0] + y] : C === 'A' ? [...a.slice(0, 5), a[5] + x, a[6] + y] : a.map((n, k) => n + (k % 2 ? y : x));
    const ctrl: [number, number][] = [];
    if (C === 'H') x = v[0];
    else if (C === 'V') y = v[0];
    else if (C === 'Z') [x, y] = [sx, sy];
    else {
      x = v[v.length - 2];
      y = v[v.length - 1];
    }
    if (C === 'M') [sx, sy] = [x, y];
    const mirror = (ok: string): [number, number] => (pc && ok.includes(prev) ? [2 * from[0] - pc[0], 2 * from[1] - pc[1]] : from);
    if (C === 'C') ctrl.push([v[0], v[1]], [v[2], v[3]]);
    if (C === 'S') ctrl.push(mirror('CS'), [v[0], v[1]]);
    if (C === 'Q') ctrl.push([v[0], v[1]]);
    if (C === 'T') ctrl.push(mirror('QT'));
    pc = ctrl.length ? ctrl[ctrl.length - 1] : null;
    prev = C;
    return { c: C, a: v, from, to: [x, y], ctrl };
  });
}
function printPath(abs: Abs[], rel: boolean, dp: number): string {
  // Relative output tracks the rounded position, so rounding errors do not add up.
  const r = (n: number) => String(Number(n.toFixed(dp)) || 0);
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  return abs
    .map((s) => {
      let v = s.a;
      if (rel) v = s.c === 'H' ? [s.a[0] - x] : s.c === 'V' ? [s.a[0] - y] : s.c === 'A' ? [...s.a.slice(0, 5), s.a[5] - x, s.a[6] - y] : s.a.map((n, k) => n - (k % 2 ? y : x));
      const t = v.map(r);
      const at = (k: number) => Number(t[k]);
      if (s.c === 'Z') [x, y] = [sx, sy];
      else if (s.c === 'H') x = rel ? x + at(0) : at(0);
      else if (s.c === 'V') y = rel ? y + at(0) : at(0);
      else {
        x = (rel ? x : 0) + at(t.length - 2);
        y = (rel ? y : 0) + at(t.length - 1);
      }
      if (s.c === 'M') [sx, sy] = [x, y];
      return (rel ? s.c.toLowerCase() : s.c) + t.join(' ');
    })
    .join(' ');
}
const NSV = 'http://www.w3.org/2000/svg';
const s = (tag: string, at: Record<string, string | number>) => {
  const e = document.createElementNS(NSV, tag);
  for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v));
  return e;
};
const PATH = 'M10 80 C 40 10, 65 10, 95 80 S 150 150, 180 80 L 180 120 A 20 20 0 0 1 140 120 Q 95 160 50 120 H 10 Z';
const pathViewer: ToolMount = (root, ctx) => {
  const src = textarea({ rows: 6, mono: true, value: PATH, placeholder: 'Paste path data, a <path> tag or a whole SVG', onInput: debounce(() => draw(), 100) });
  const err = h('div');
  const stage = previewBox(null, true);
  const info = h('div', { class: 'tk-col' });
  const list = h('div');
  const outTa = textarea({ rows: 5, mono: true, readonly: true });
  let svgOut = '';
  const opts = renderOptions(
    [
      { key: 'pts', label: 'Show points', type: 'checkbox', default: true },
      { key: 'handles', label: 'Show curve handles', type: 'checkbox', default: true },
      { key: 'grid', label: 'Grid', type: 'checkbox', default: true },
      { key: 'fill', label: 'Fill', type: 'checkbox' },
      { key: 'sw', label: 'Stroke width', type: 'number', default: 2, min: 0, step: 0.5 },
      { key: 'rel', label: 'Output commands', type: 'segmented', options: [{ value: 'abs', label: 'Absolute' }, { value: 'rel', label: 'Relative' }] },
      { key: 'dp', label: 'Decimals', type: 'range', min: 0, max: 6, default: 2 },
    ],
    () => draw(),
  );
  function draw() {
    const raw = src.value.trim();
    // Markup is reduced to its d attributes, so nothing from the input is ever inserted as HTML.
    const ds = raw.includes('<') ? [...raw.matchAll(/\sd\s*=\s*("([^"]*)"|'([^']*)')/g)].map((m) => m[2] ?? m[3]) : [raw];
    try {
      if (!raw) throw new Error('Paste SVG path data such as "M0 0 L10 10".');
      if (!ds.length) throw new Error('No path with a d attribute was found in this markup.');
      const segs = parsePath(ds.join(' '));
      if (segs.length > 20000) throw new Error('This path has more than 20,000 commands, which is too many to inspect here.');
      const abs = absolute(segs);
      const o = opts.values;
      const d = printPath(abs, false, 6);
      const sw = Number.isFinite(o.sw) && o.sw >= 0 ? o.sw : 1;
      const path = s('path', { d, fill: o.fill ? 'var(--accent)' : 'none', 'fill-opacity': 0.25, 'fill-rule': 'evenodd', stroke: 'var(--accent)', 'stroke-width': sw, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }) as SVGPathElement;
      const svg = s('svg', { width: '100%', role: 'img', 'aria-label': 'Path preview' }) as SVGSVGElement;
      svg.style.cssText = 'display:block;width:100%;max-height:460px';
      svg.append(path);
      setChildren(stage, svg);
      const bb = path.getBBox();
      const len = path.getTotalLength();
      const size = Math.max(bb.width, bb.height, 1e-6);
      const pad = size * 0.08 + sw;
      // Curve handles can lie outside the shape, so make room for them too.
      let [x0, y0, x1, y1] = [bb.x, bb.y, bb.x + bb.width, bb.y + bb.height];
      if (o.handles)
        for (const [cx, cy] of abs.slice(0, 1500).flatMap((a) => a.ctrl)) {
          x0 = Math.min(x0, cx);
          y0 = Math.min(y0, cy);
          x1 = Math.max(x1, cx);
          y1 = Math.max(y1, cy);
        }
      const vb = [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2];
      svg.setAttribute('viewBox', vb.join(' '));
      const u = Math.max(vb[2] / 700, vb[3] / 440);
      if (o.grid) {
        // Based on the visible area: a path without size still shows its stroke width around it.
        const span = Math.max(vb[2], vb[3]);
        const unit = 10 ** Math.floor(Math.log10(span));
        const step = unit / (span / unit < 3 ? 5 : 1);
        const g = s('g', { stroke: 'var(--border)', 'stroke-width': u });
        for (let x = Math.ceil(vb[0] / step) * step; x <= vb[0] + vb[2]; x += step) g.append(s('line', { x1: x, x2: x, y1: vb[1], y2: vb[1] + vb[3], ...(Math.abs(x) < step / 1e3 ? { stroke: 'var(--text-2)' } : {}) }));
        for (let y = Math.ceil(vb[1] / step) * step; y <= vb[1] + vb[3]; y += step) g.append(s('line', { y1: y, y2: y, x1: vb[0], x2: vb[0] + vb[2], ...(Math.abs(y) < step / 1e3 ? { stroke: 'var(--text-2)' } : {}) }));
        svg.prepend(g);
      }
      const shown = abs.slice(0, 1500);
      if (o.handles)
        for (const a of shown) {
          if (!a.ctrl.length) continue;
          const [c1, c2] = [a.ctrl[0], a.ctrl[a.ctrl.length - 1]];
          for (const [p, q] of [[a.from, c1], [c2, a.to]]) svg.append(s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: 'var(--text-2)', 'stroke-width': u, 'stroke-dasharray': `${4 * u} ${3 * u}` }));
          for (const c of a.ctrl) svg.append(s('circle', { cx: c[0], cy: c[1], r: 3 * u, fill: 'var(--surface)', stroke: 'var(--text-2)', 'stroke-width': u }));
        }
      if (o.pts)
        shown.forEach((a, n) => {
          if (a.c === 'Z') return;
          const dot = s('circle', { cx: a.to[0], cy: a.to[1], r: (n ? 4 : 6) * u, fill: 'var(--text)', stroke: 'var(--surface)', 'stroke-width': u });
          const t = s('title', {});
          t.textContent = `${n + 1}. ${NAMES[a.c]} (${fmt(a.to[0], 2)}, ${fmt(a.to[1], 2)})`;
          dot.append(t);
          svg.append(dot);
        });
      outTa.value = printPath(abs, o.rel === 'rel', o.dp);
      const n = (x: number) => Number(x.toFixed(3));
      svgOut = `<svg xmlns="${NSV}" viewBox="${n(bb.x - sw / 2)} ${n(bb.y - sw / 2)} ${n(bb.width + sw)} ${n(bb.height + sw)}">\n  <path d="${outTa.value}" fill="${o.fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${sw}"/>\n</svg>\n`;
      setChildren(
        info,
        statGrid([
          { label: 'Width', value: fmt(bb.width, 2) },
          { label: 'Height', value: fmt(bb.height, 2) },
          { label: 'Bounding box starts at', value: `${fmt(bb.x, 2)}, ${fmt(bb.y, 2)}` },
          { label: 'Length', value: fmt(len, 2) },
          { label: 'Commands', value: abs.length },
          { label: 'Sub-paths', value: abs.filter((a) => a.c === 'M').length },
        ]),
      );
      setChildren(list, table(['#', 'Command', 'As written', 'Ends at'], segs.map((x, k) => [k + 1, NAMES[x.c.toUpperCase()], h('code', null, `${x.c} ${x.a.join(' ')}`.trim()), `${fmt(abs[k].to[0], 3)}, ${fmt(abs[k].to[1], 3)}`]), { maxRows: 500 }));
      setChildren(err);
    } catch (e: any) {
      setChildren(err, notice(e?.message ?? String(e), 'warn'));
      setChildren(stage);
      setChildren(info);
      setChildren(list);
      outTa.value = '';
      svgOut = '';
    }
  }
  const load = async (f?: File) => {
    if (!f) return;
    src.value = await readText(f);
    draw();
  };
  root.append(
    stack(
      panel({ title: 'Path data', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => { src.value = PATH; draw(); } }), button('Open SVG', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: async () => load((await pickFiles('.svg,image/svg+xml'))[0]) })] }, src, err),
      panel('Options', opts.el),
      panel({ title: 'Preview', actions: [downloadButton('SVG', () => svgOut, 'path.svg', 'image/svg+xml')] }, stage, info),
      panel({ title: 'Converted path', actions: [copyButton(() => outTa.value)] }, outTa),
      panel('Commands', list),
    ),
  );
  if (ctx.handoff.length) load(ctx.handoff.splice(0)[0]);
  draw();
};

export default {
  'html-to-jsx': htmlToJsx,
  'svg-to-jsx': svgToJsx,
  'svg-to-data-uri': svgToUri,
  'css-to-js-object': cssToJs,
  'css-to-tailwind': cssToTw,
  'svg-path-viewer': pathViewer,
} as Record<string, ToolMount>;
