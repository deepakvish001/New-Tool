// Code beautifiers and minifiers for HTML, CSS and JavaScript.
import { textTool, tools, type OptionValues } from '../../lib/factories';
import { h, formatBytes } from '../../lib/ui';
import { utf8 } from './_dev';

async function beautifier(): Promise<{ html: any; css: any; js: any }> {
  const mod: any = await import('js-beautify');
  const b = mod.default ?? mod;
  return { html: b.html ?? b.html_beautify, css: b.css ?? b.css_beautify, js: b.js ?? b.js_beautify };
}

async function gzipSize(s: string): Promise<number | null> {
  try {
    const cs = new (window as any).CompressionStream('gzip');
    const stream = new Blob([s]).stream().pipeThrough(cs);
    return (await new Response(stream).arrayBuffer()).byteLength;
  } catch {
    return null;
  }
}

/** Savings line under minifier output (gzip computed asynchronously). */
function savings(input: string, output: string): HTMLElement {
  const a = utf8(input).length;
  const b = utf8(output).length;
  const gz = h('span');
  const el = h(
    'div',
    { class: 'tk-stats', style: 'margin-top:10px' },
    h('div', { class: 'tk-stat' }, h('div', { class: 'tk-stat-label' }, 'Original'), h('div', { class: 'tk-stat-value' }, formatBytes(a))),
    h('div', { class: 'tk-stat' }, h('div', { class: 'tk-stat-label' }, 'Minified'), h('div', { class: 'tk-stat-value' }, formatBytes(b))),
    h('div', { class: 'tk-stat big' }, h('div', { class: 'tk-stat-label' }, 'Saved'), h('div', { class: 'tk-stat-value' }, a ? `${Math.max(0, Math.round((1 - b / a) * 1000) / 10)}%` : '—')),
    h('div', { class: 'tk-stat' }, h('div', { class: 'tk-stat-label' }, 'Gzipped'), h('div', { class: 'tk-stat-value' }, gz)),
  );
  gz.textContent = '…';
  if (output) gzipSize(output).then((n) => (gz.textContent = n === null ? 'n/a' : formatBytes(n)));
  else gz.textContent = '—';
  return el;
}

const indentOpt = { key: 'indent', label: 'Indent', type: 'select' as const, options: [{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'tab', label: 'Tabs' }], default: '2' };
const indentOf = (o: OptionValues) => (o.indent === 'tab' ? { indent_size: 1, indent_char: '\t', indent_with_tabs: true } : { indent_size: Number(o.indent), indent_char: ' ' });

// ---------------------------------------------------------------------------
const SAMPLE_HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Demo</title><style>body{font-family:system-ui;margin:0}.card{padding:16px;border-radius:12px}</style></head><body><!-- main card --><div class="card"><h1>Hello <em>world</em></h1><p>Some   text with   extra spaces.</p><ul><li>One</li><li>Two</li></ul><button type="button" disabled="disabled" onclick="alert('hi')">Click</button></div><script type="text/javascript">document.querySelector('h1').addEventListener('click', function () { console.log("clicked"); });</script></body></html>`;

const htmlFormatter = textTool({
  options: [
    indentOpt,
    { key: 'wrap', label: 'Wrap lines at', type: 'select', options: [{ value: '0', label: 'No wrapping' }, { value: '80', label: '80' }, { value: '120', label: '120' }], default: '0' },
    { key: 'wrapAttrs', label: 'Attributes', type: 'select', options: [{ value: 'auto', label: 'Keep on one line' }, { value: 'force-expand-multiline', label: 'One per line' }, { value: 'aligned-multiple', label: 'Aligned when wrapping' }], default: 'auto' },
    { key: 'innerHead', label: 'Indent <head> and <body>', type: 'checkbox', default: true },
    { key: 'preserve', label: 'Keep blank lines', type: 'checkbox', default: true },
    { key: 'extraLiners', label: 'Blank line before head/body', type: 'checkbox' },
  ],
  transform: async (s, o) => {
    if (!s.trim()) return '';
    const b = await beautifier();
    return b.html(s, {
      ...indentOf(o),
      wrap_line_length: Number(o.wrap),
      wrap_attributes: o.wrapAttrs,
      indent_inner_html: o.innerHead,
      preserve_newlines: o.preserve,
      max_preserve_newlines: 2,
      extra_liners: o.extraLiners ? ['head', 'body', '/html'] : [],
      indent_scripts: 'normal',
      end_with_newline: true,
    });
  },
  initial: SAMPLE_HTML,
  mono: true,
  swap: true,
  downloadName: 'formatted.html',
  acceptFile: '.html,.htm,.xhtml,.vue,.svelte,.php,.txt,text/*',
});

// ---------------------------------------------------------------------------
const CSS_HOLD = `"(?:\\\\[\\s\\S]|[^"\\\\])*"|'(?:\\\\[\\s\\S]|[^'\\\\])*'|url\\(\\s*[^"'\\s)](?:\\\\[\\s\\S]|[^)\\\\])*\\)`;
const CSS_COMMENT = '\\/\\*[\\s\\S]*?(?:\\*\\/|$)';

/** Cut a stylesheet after each top-level rule. */
function cssStatements(src: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (const m of src.matchAll(new RegExp(`${CSS_COMMENT}|${CSS_HOLD}|\\\\[\\s\\S]|[{};]`, 'gi'))) {
    if (m[0] === '{') depth++;
    else if (m[0] === '}') depth = Math.max(0, depth - 1);
    else if (m[0] !== ';') continue;
    if (depth || m[0] === '{') continue;
    out.push(src.slice(from, m.index + 1));
    from = m.index + 1;
  }
  if (src.slice(from).trim()) out.push(src.slice(from));
  return out;
}

/** Remove only comments and spaces, for rules csso cannot read. */
function squeezeCss(src: string, keepLicense: boolean): string {
  const held: string[] = [];
  return src
    .replace(new RegExp(`(${CSS_COMMENT})|${CSS_HOLD}`, 'gi'), (m, comment, at: number) => {
      if (comment && !(keepLicense && m.startsWith('/*!'))) return /[\s{};:,]/.test(src[at - 1] ?? ' ') || /[\s{};:,]/.test(src[at + m.length] ?? ' ') ? '' : '/**/';
      return `\u0000${held.push(m) - 1}\u0000`;
    })
    .replace(/\s+/g, ' ')
    .replace(/ ?([{};,]) ?/g, '$1')
    .replace(/: (?![;}])/g, ':')
    .replace(/ !important/gi, '!important')
    .replace(/;+}/g, '}')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => held[Number(i)])
    .trim();
}

/** csso drops nested rules and media queries like (width >= 600px), so those rules only lose their spaces. */
async function minifyCss(src: string, opts: { restructure?: boolean; comments?: 'exclamation' | false } = {}): Promise<string> {
  const mod: any = await import('csso');
  const csso = mod.minify ? mod : mod.default;
  const reads = (css: string) => {
    let ok = true;
    csso.syntax.parse(css, { onParseError: () => (ok = false) });
    return ok;
  };
  if (reads(src)) return csso.minify(src, opts).css;
  const parts: { css: string; ok: boolean }[] = [];
  for (const css of cssStatements(src)) {
    const ok = reads(css);
    const last = parts[parts.length - 1];
    if (last?.ok && ok) last.css += css;
    else parts.push({ css, ok });
  }
  return parts.map((p) => (p.ok ? csso.minify(p.css, opts).css : squeezeCss(p.css, opts.comments !== false))).filter(Boolean).reduce((a, b) => a + (/[^;}]$/.test(a) ? ';' : '') + b, '');
}

// ---------------------------------------------------------------------------
// svg, select, iframe, video, audio and canvas sit in a line of text, so the spaces around them stay.
const BLOCK = 'html|head|body|div|p|ul|ol|li|table|thead|tbody|tfoot|tr|td|th|caption|colgroup|col|section|article|header|footer|nav|main|aside|h[1-6]|meta|link|title|base|br|hr|form|fieldset|legend|option|optgroup|figure|figcaption|blockquote|dl|dt|dd|address|details|summary|dialog|template|noscript|source|track|!doctype';
const BLOCK_RE = new RegExp(`\\s*(<\\/?(?:${BLOCK})\\b[^>]*>)\\s*`, 'gi');

export async function minifyHtml(src: string, o: OptionValues): Promise<string> {
  const keep: string[] = [];
  const hold = (s: string) => `\u0000${keep.push(s) - 1}\u0000`;
  let s = src.replace(/<(pre|textarea|script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, (m) => hold(m));
  if (o.comments) s = s.replace(/<!--(?!\[if|<!|\s*!)[\s\S]*?-->/g, '');
  if (o.whitespace) {
    s = s.replace(/\s+/g, ' ');
    s = s.replace(BLOCK_RE, '$1');
    s = s.replace(/\s*(\u0000\d+\u0000)\s*/g, (m, ph) => {
      const block = keep[Number(ph.slice(1, -1))];
      return /^<(script|style)/i.test(block) ? ph : m.replace(/\s+/g, ' ');
    });
  }
  if (o.booleans) s = s.replace(/\s(checked|disabled|selected|readonly|required|multiple|autofocus|hidden|async|defer|novalidate|open|controls|loop|muted|autoplay|playsinline)=(["'])(?:\1)?\2/gi, ' $1');
  // Restore preserved blocks, minifying inline CSS/JS when requested.
  const restored: string[] = [];
  for (const block of keep) {
    let b = block;
    if (o.redundant) b = b.replace(/^<script\s+type=(["'])(?:text|application)\/javascript\1/i, '<script').replace(/^<style\s+type=(["'])text\/css\1/i, '<style');
    const sm = /^(<script\b[^>]*>)([\s\S]*?)(<\/script\s*>)$/i.exec(b);
    if (sm && o.js && sm[2].trim() && !/\bsrc=/i.test(sm[1]) && !/type=["'](?!module|text\/javascript|application\/javascript)/i.test(sm[1])) {
      try {
        const { minify } = await import('terser');
        const r = await minify(sm[2], { compress: true, mangle: true, module: /type=["']module/i.test(sm[1]) });
        b = sm[1] + (r.code ?? sm[2]) + sm[3];
      } catch {
        /* keep original script if it does not parse */
      }
    }
    const st = /^(<style\b[^>]*>)([\s\S]*?)(<\/style\s*>)$/i.exec(b);
    if (st && o.css && st[2].trim()) {
      try {
        b = st[1] + (await minifyCss(st[2])) + st[3];
      } catch {
        /* keep */
      }
    }
    restored.push(b);
  }
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => restored[Number(i)]);
  if (o.redundant) s = s.replace(/<link\b([^>]*?)\stype=(["'])text\/css\2/gi, '<link$1');
  if (o.style) s = s.replace(/\sstyle=(["'])([^"']*)\1/gi, (_m, q, css) => ` style=${q}${css.replace(/\s*([:;,])\s*/g, '$1').replace(/;\s*$/, '').trim()}${q}`);
  return s.trim();
}

const htmlMinifier = textTool({
  options: [
    { key: 'comments', label: 'Remove comments', type: 'checkbox', default: true },
    { key: 'whitespace', label: 'Collapse whitespace', type: 'checkbox', default: true },
    { key: 'css', label: 'Minify <style> CSS', type: 'checkbox', default: true },
    { key: 'js', label: 'Minify <script> JS', type: 'checkbox', default: true },
    { key: 'style', label: 'Tidy style="…" attributes', type: 'checkbox', default: true },
    { key: 'booleans', label: 'Shorten boolean attributes', type: 'checkbox', default: true },
    { key: 'redundant', label: 'Remove default type attributes', type: 'checkbox', default: true },
  ],
  transform: (s, o) => (s.trim() ? minifyHtml(s, o) : ''),
  initial: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Demo page</title>
    <!-- Styles -->
    <style type="text/css">
      body { font-family: system-ui, sans-serif; margin: 0; }
      .card  { padding: 16px;  border-radius: 12px; }
    </style>
  </head>
  <body>
    <div class="card" style="color: #333; margin : 8px ;">
      <h1>Hello <em>world</em></h1>
      <p>Some   text   with   spaces.</p>
      <pre>  preformatted
     text is kept  </pre>
      <input type="checkbox" checked="checked">
    </div>
    <script type="text/javascript">
      // greet the user
      function greet(name) { const message = "Hello, " + name; console.log(message); }
      greet("Tuloza");
    </script>
  </body>
</html>`,
  mono: true,
  swap: true,
  downloadName: 'index.min.html',
  extra: (out, _o, inp) => savings(inp, out),
});

// ---------------------------------------------------------------------------
const SAMPLE_CSS = `/* Buttons */
.btn{display:inline-flex;align-items:center;padding:8px 14px;border-radius:8px;background:#6d5efc;color:#fff}
.btn:hover,.btn:focus-visible{background:#5a4af0}
@media (max-width:600px){.btn{width:100%;justify-content:center}}
:root{--gap:12px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:var(--gap)}`;

const cssFormatter = textTool({
  options: [
    indentOpt,
    { key: 'newlineRules', label: 'Blank line between rules', type: 'checkbox', default: true },
    { key: 'selectorLines', label: 'Each selector on its own line', type: 'checkbox', default: true },
    { key: 'spaceComb', label: 'Spaces around combinators (> + ~)', type: 'checkbox', default: true },
  ],
  transform: async (s, o) => {
    if (!s.trim()) return '';
    const b = await beautifier();
    return b.css(s, {
      ...indentOf(o),
      newline_between_rules: o.newlineRules,
      selector_separator_newline: o.selectorLines,
      space_around_combinator: o.spaceComb,
      end_with_newline: true,
    });
  },
  initial: SAMPLE_CSS,
  mono: true,
  swap: true,
  downloadName: 'styles.css',
  acceptFile: '.css,.scss,.less,.txt,text/*',
});

const cssMinifier = textTool({
  options: [
    { key: 'restructure', label: 'Restructure (merge rules, more savings)', type: 'checkbox', default: true },
    { key: 'comments', label: 'Keep /*! license */ comments', type: 'checkbox', default: true },
  ],
  transform: async (s, o) => {
    if (!s.trim()) return '';
    try {
      return await minifyCss(s, { restructure: o.restructure, comments: o.comments ? 'exclamation' : false });
    } catch (e: any) {
      throw new Error(`CSS error${e.line ? ` at line ${e.line}, column ${e.column}` : ''}: ${e.message?.split('\n')[0] ?? e}`);
    }
  },
  initial: `/*! Theme v1.0 | MIT */\n${SAMPLE_CSS}\n.btn { margin: 0px 0px 0px 0px; color: #ffffff; }\n.card { color: rgb(255, 0, 0); }`,
  mono: true,
  swap: true,
  downloadName: 'styles.min.css',
  acceptFile: '.css,.txt,text/*',
  extra: (out, _o, inp) => savings(inp, out),
});

// ---------------------------------------------------------------------------
const SAMPLE_JS = `import {debounce} from './utils.js';
const API="https://api.example.com";
export async function search(query,{limit=10,signal}={}){if(!query)return [];const res=await fetch(\`\${API}/search?q=\${encodeURIComponent(query)}&limit=\${limit}\`,{signal});if(!res.ok){throw new Error("Search failed: "+res.status)}const data=await res.json();return data.items.map(item=>({id:item.id,title:item.title.trim(),score:Math.round(item.score*100)/100}))}
const onInput=debounce(e=>search(e.target.value).then(console.log),200);document.querySelector('#q')?.addEventListener('input',onInput);`;

const jsFormatter = textTool({
  options: [
    indentOpt,
    { key: 'brace', label: 'Braces', type: 'select', options: [{ value: 'collapse', label: 'Same line' }, { value: 'expand', label: 'Next line' }, { value: 'end-expand', label: 'Same line, else on new line' }], default: 'collapse' },
    { key: 'preserve', label: 'Keep blank lines', type: 'checkbox', default: true },
    { key: 'spaceParens', label: 'Space in empty () after function', type: 'checkbox' },
    { key: 'unescape', label: 'Decode \\xNN escapes in strings', type: 'checkbox' },
    { key: 'breakChain', label: 'Break chained methods', type: 'checkbox' },
    { key: 'wrap', label: 'Wrap lines at', type: 'select', options: [{ value: '0', label: 'No wrapping' }, { value: '80', label: '80' }, { value: '100', label: '100' }, { value: '120', label: '120' }], default: '0' },
  ],
  transform: async (s, o) => {
    if (!s.trim()) return '';
    const b = await beautifier();
    const out: string = b.js(s, {
      ...indentOf(o),
      brace_style: o.brace,
      preserve_newlines: o.preserve,
      max_preserve_newlines: 2,
      space_after_anon_function: o.spaceParens,
      unescape_strings: o.unescape,
      break_chained_methods: o.breakChain,
      wrap_line_length: Number(o.wrap),
      end_with_newline: true,
      e4x: true,
    });
    // js-beautify reads the ?: of a TypeScript optional field as a ternary.
    return out.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`|\/\/.*|\/\*[\s\S]*?\*\/| \? :/g, (m) => (m === ' ? :' ? '?:' : m));
  },
  initial: SAMPLE_JS,
  mono: true,
  swap: true,
  downloadName: 'formatted.js',
  acceptFile: '.js,.mjs,.cjs,.ts,.jsx,.tsx,.json,.txt,text/*',
});

const jsMinifier = textTool({
  options: [
    { key: 'compress', label: 'Compress (dead code, constants)', type: 'checkbox', default: true },
    { key: 'mangle', label: 'Shorten variable names', type: 'checkbox', default: true },
    { key: 'module', label: 'ES module', type: 'checkbox', hint: 'Used by itself when the code has import or export. Unused top-level code is removed.' },
    { key: 'comments', label: 'Keep license comments (/*! … */, @license)', type: 'checkbox', default: true },
    { key: 'drop', label: 'Remove console.* calls', type: 'checkbox' },
    { key: 'ecma', label: 'Output syntax', type: 'select', options: [{ value: '2020', label: 'ES2020+' }, { value: '2015', label: 'ES2015' }, { value: '5', label: 'ES5' }], default: '2020' },
  ],
  transform: async (s, o) => {
    if (!s.trim()) return '';
    const { minify } = await import('terser');
    const run = (module: boolean) =>
      minify(s, {
        compress: o.compress ? { drop_console: o.drop, passes: 2 } : false,
        mangle: o.mangle,
        module,
        ecma: Number(o.ecma) as any,
        format: { comments: o.comments ? 'some' : false },
      });
    try {
      const isModule = o.module || /(?:^|[;}])\s*(?:import(?:\s+[\w$]|\s*[{*"'])|export(?:\s+[\w$]|\s*[{*]))/m.test(s);
      // Code with a top-level await and no import or export only parses as a module.
      const r = await run(isModule).catch((e) => {
        if (isModule) throw e;
        return run(true);
      });
      return r.code ?? '';
    } catch (e: any) {
      const where = e?.line ? ` at line ${e.line}, column ${(e.col ?? 0) + 1}` : '';
      throw new Error(`JavaScript syntax error${where}: ${e?.message ?? e}`);
    }
  },
  initial: `/*! Search widget v1.2 | MIT */\n${SAMPLE_JS}\nfunction unused() { return 42; }\nconsole.debug("loaded");`,
  mono: true,
  swap: true,
  downloadName: 'script.min.js',
  acceptFile: '.js,.mjs,.cjs,.txt,text/*',
  extra: (out, _o, inp) => savings(inp, out),
});

export default tools({
  'html-formatter': htmlFormatter,
  'html-minifier': htmlMinifier,
  'css-formatter': cssFormatter,
  'css-minifier': cssMinifier,
  'js-formatter': jsFormatter,
  'js-minifier': jsMinifier,
});
