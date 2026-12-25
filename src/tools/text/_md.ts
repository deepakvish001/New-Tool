/**
 * Markdown rendering: marked (GFM) -> DOMPurify sanitized HTML, GitHub-style heading ids,
 * optional highlight.js syntax colouring, and a theme-aware stylesheet (.md-body).
 */
import { injectCss } from '../data/_kit';

export const MD_CSS = `
.md-body{font-size:.98rem;line-height:1.7;color:var(--text);overflow-wrap:break-word}
.md-body>*:first-child{margin-top:0}
.md-body h1,.md-body h2,.md-body h3,.md-body h4,.md-body h5,.md-body h6{line-height:1.3;margin:1.4em 0 .6em;font-weight:700}
.md-body h1{font-size:1.8em;padding-bottom:.25em;border-bottom:1px solid var(--border)}
.md-body h2{font-size:1.45em;padding-bottom:.2em;border-bottom:1px solid var(--border)}
.md-body h3{font-size:1.2em}
.md-body p,.md-body ul,.md-body ol,.md-body blockquote,.md-body pre,.md-body table{margin:0 0 1em}
.md-body a{color:var(--accent)}
.md-body ul,.md-body ol{padding-left:1.6em}
.md-body li+li{margin-top:.25em}
.md-body li>input[type=checkbox]{margin:0 .4em 0 -1.3em;vertical-align:middle}
.md-body li:has(>input[type=checkbox]){list-style:none}
.md-body blockquote{border-left:4px solid var(--border-strong);padding:.2em 1em;color:var(--text-2);margin-left:0}
.md-body code{font-family:var(--mono);font-size:.86em;background:var(--surface-2);border:1px solid var(--border);border-radius:5px;padding:.1em .35em}
.md-body pre{background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px 14px;overflow:auto;line-height:1.5}
.md-body pre code{background:none;border:0;padding:0;font-size:.85em}
.md-body table{border-collapse:collapse;display:block;overflow:auto;max-width:100%}
.md-body th,.md-body td{border:1px solid var(--border);padding:6px 12px}
.md-body th{background:var(--surface-2);font-weight:650}
.md-body img{max-width:100%;height:auto;border-radius:6px}
.md-body hr{border:0;border-top:2px solid var(--border);margin:1.6em 0}
.md-body del{color:var(--text-3)}
.md-body .hljs-keyword,.md-body .hljs-selector-tag,.md-body .hljs-literal,.md-body .hljs-built_in{color:#d73a49}
.md-body .hljs-string,.md-body .hljs-attr,.md-body .hljs-template-variable{color:#22863a}
.md-body .hljs-number,.md-body .hljs-variable{color:#005cc5}
.md-body .hljs-comment,.md-body .hljs-quote{color:#6a737d;font-style:italic}
.md-body .hljs-title,.md-body .hljs-section,.md-body .hljs-function{color:#6f42c1}
.md-body .hljs-tag,.md-body .hljs-name{color:#22863a}
[data-theme=dark] .md-body .hljs-keyword,[data-theme=dark] .md-body .hljs-selector-tag,[data-theme=dark] .md-body .hljs-literal,[data-theme=dark] .md-body .hljs-built_in{color:#ff7b72}
[data-theme=dark] .md-body .hljs-string,[data-theme=dark] .md-body .hljs-attr{color:#a5d6ff}
[data-theme=dark] .md-body .hljs-number,[data-theme=dark] .md-body .hljs-variable{color:#79c0ff}
[data-theme=dark] .md-body .hljs-comment{color:#8b949e}
[data-theme=dark] .md-body .hljs-title,[data-theme=dark] .md-body .hljs-function,[data-theme=dark] .md-body .hljs-section{color:#d2a8ff}
[data-theme=dark] .md-body .hljs-tag,[data-theme=dark] .md-body .hljs-name{color:#7ee787}
`;
injectCss('md-body', MD_CSS);

/** GitHub-style heading anchor. */
export function slugAnchor(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{M}\p{Nd}\p{Nl}\p{Pc}\s-]/gu, '')
    .replace(/\s/g, '-');
}

let libs: Promise<{ Marked: typeof import('marked').Marked; purify: any }> | null = null;
function load() {
  libs ??= Promise.all([import('marked'), import('dompurify')]).then(([m, d]) => {
    const purify = (d.default as any)(window);
    purify.addHook('afterSanitizeAttributes', (node: Element) => {
      if (node.tagName === 'A' && node.getAttribute('href') && !node.getAttribute('href')!.startsWith('#')) {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer nofollow');
      }
    });
    return { Marked: m.Marked, purify };
  });
  return libs;
}

export interface MdOpts {
  gfm?: boolean;
  breaks?: boolean;
  ids?: boolean;
}
/** Render Markdown to sanitized HTML (safe to assign to innerHTML). */
export async function renderMarkdown(md: string, o: MdOpts = {}): Promise<string> {
  const { Marked, purify } = await load();
  const used = new Map<string, number>();
  const marked = new Marked({ gfm: o.gfm !== false, breaks: !!o.breaks, async: false });
  if (o.ids !== false)
    marked.use({
      renderer: {
        heading(this: any, { tokens, depth }: any) {
          const inner = this.parser.parseInline(tokens);
          let id = slugAnchor(inner.replace(/<[^>]+>/g, '')) || 'section';
          const n = used.get(id) ?? 0;
          used.set(id, n + 1);
          if (n) id = `${id}-${n}`;
          return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
        },
      },
    });
  const raw = marked.parse(md) as string;
  return purify.sanitize(raw, { USE_PROFILES: { html: true }, ADD_ATTR: ['target'], FORBID_TAGS: ['style', 'form', 'button', 'textarea', 'select'] }) as string;
}

/** Sanitize arbitrary HTML. */
export async function sanitizeHtml(html: string): Promise<string> {
  const { purify } = await load();
  return purify.sanitize(html, { USE_PROFILES: { html: true } }) as string;
}

let hl: Promise<any> | null = null;
/** Colour code blocks inside an element (highlight.js escapes everything it outputs). */
export async function highlightIn(el: HTMLElement) {
  const blocks = el.querySelectorAll('pre code');
  if (!blocks.length) return;
  hl ??= import('highlight.js/lib/common').then((m) => m.default);
  const hljs = await hl;
  blocks.forEach((b) => {
    try {
      hljs.highlightElement(b as HTMLElement);
    } catch {
      /* unknown language */
    }
  });
}

/** A complete standalone HTML document for export. */
export function htmlDocument(body: string, title = 'Document'): string {
  const css = MD_CSS.replace(/var\(--text\)/g, '#1f2328')
    .replace(/var\(--text-2\)/g, '#4b4b58')
    .replace(/var\(--text-3\)/g, '#6e7781')
    .replace(/var\(--border-strong\)/g, '#d0d7de')
    .replace(/var\(--border\)/g, '#d8dee4')
    .replace(/var\(--surface-2\)/g, '#f6f8fa')
    .replace(/var\(--accent\)/g, '#0969da')
    .replace(/var\(--mono\)/g, 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace')
    .replace(/\[data-theme=dark\][^}]*\}/g, '');
  const esc = title.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!);
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${esc}</title>\n<style>\nbody{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Noto Sans",Helvetica,Arial,sans-serif;max-width:860px;margin:40px auto;padding:0 20px;background:#fff}\n${css}\n</style>\n</head>\n<body>\n<article class="md-body">\n${body}\n</article>\n</body>\n</html>\n`;
}

export const SAMPLE_MD = `# Markdown Guide

Write **bold**, *italic*, ~~strikethrough~~ and \`inline code\`. Links look like [Tuloza](https://example.com).

## Lists

- Bullet one
- Bullet two
  - Nested item
1. First
2. Second

### Task list

- [x] Write the draft
- [ ] Review it
- [ ] Publish

## Table

| Tool | Category | Free |
|:-----|:--------:|-----:|
| CSV Studio | Data | Yes |
| Text Diff | Text | Yes |

## Code

\`\`\`js
function greet(name) {
  return \`Hello, \${name}!\`;
}
\`\`\`

> Tip: everything you type stays in your browser.

---

![Placeholder image](data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='320' height='80'><rect width='320' height='80' rx='10' fill='%236d5efc'/><text x='160' y='48' font-size='20' text-anchor='middle' fill='white' font-family='sans-serif'>Your image here</text></svg>)
`;
