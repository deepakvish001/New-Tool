// Markdown Editor: toolbar, keyboard shortcuts, live sanitized preview with syntax highlighting,
// synced scrolling, autosave, and export to .md / .html / PDF (print).
import type { ToolMount } from '../types';
import { h, button, segmented, checkbox, debounce, downloadText, copyText, toast, readText, persisted, fmt, icon } from '../../lib/ui';
import { injectCss } from '../data/_kit';
import { renderMarkdown, highlightIn, htmlDocument, SAMPLE_MD } from './_md';
import { words } from './_text';

injectCss(
  'md-editor',
  `
.mde{border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--surface);overflow:hidden;box-shadow:var(--shadow-sm)}
.mde.full{position:fixed;inset:0;z-index:200;border-radius:0;display:flex;flex-direction:column}
.mde-bar{display:flex;flex-wrap:wrap;gap:2px;align-items:center;padding:6px 8px;border-bottom:1px solid var(--border);background:var(--surface-2)}
.mde-bar .sep{width:1px;height:22px;background:var(--border);margin:0 4px}
.mde-b{display:inline-flex;align-items:center;justify-content:center;min-width:32px;height:32px;padding:0 7px;border:0;border-radius:7px;background:transparent;color:var(--text-2);font:inherit;font-size:.85rem;font-weight:700;cursor:pointer}
.mde-b:hover{background:var(--surface-3);color:var(--text)}
.mde-b .icon{font-size:16px}
.mde-panes{display:grid;grid-template-columns:1fr 1fr;height:min(70vh,720px);min-height:380px}
.mde.full .mde-panes{height:auto;flex:1}
.mde-panes.editor{grid-template-columns:1fr}
.mde-panes.editor .mde-prev{display:none}
.mde-panes.preview{grid-template-columns:1fr}
.mde-panes.preview .mde-ta{display:none}
@media (max-width:860px){.mde-panes{grid-template-columns:1fr;grid-template-rows:1fr 1fr;height:auto}.mde-panes>*{min-height:320px}}
.mde-ta{border:0;resize:none;padding:16px 18px;font-family:var(--mono);font-size:.9rem;line-height:1.65;background:var(--surface);color:var(--text);outline:none;border-right:1px solid var(--border);tab-size:2}
.mde-prev{overflow:auto;padding:16px 22px}
.mde-status{display:flex;flex-wrap:wrap;gap:14px;padding:6px 12px;border-top:1px solid var(--border);background:var(--surface-2);font-size:.76rem;color:var(--text-3);align-items:center}
.mde-status .grow{flex:1}
.mde-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:12px}
`,
);

const mount: ToolMount = (root, ctx) => {
  const store = persisted('markdown-editor:doc', SAMPLE_MD);
  const prefs = persisted('markdown-editor:prefs', { view: 'split', sync: true, breaks: false });
  const p = prefs.get();
  const ta = h('textarea', { class: 'mde-ta', spellcheck: true, 'aria-label': 'Markdown source', placeholder: 'Write Markdown here…' }) as HTMLTextAreaElement;
  ta.value = store.get();
  const prev = h('div', { class: 'mde-prev md-body', 'aria-label': 'Preview' });
  const panes = h('div', { class: 'mde-panes ' + (p.view === 'split' ? '' : p.view) }, ta, prev);
  const stats = h('span');
  const saved = h('span');
  let html = '';

  // ---- editing helpers (keep native undo where possible)
  function replaceSel(text: string, selectFrom?: number, selectTo?: number) {
    ta.focus();
    const s = ta.selectionStart;
    const ok = document.queryCommandSupported?.('insertText') && document.execCommand('insertText', false, text);
    if (!ok) {
      ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
      ta.dispatchEvent(new Event('input'));
    }
    if (selectFrom !== undefined) ta.setSelectionRange(s + selectFrom, s + (selectTo ?? selectFrom));
  }
  function wrap(before: string, after = before, placeholder = 'text') {
    const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    if (sel && sel.startsWith(before) && sel.endsWith(after) && sel.length >= before.length + after.length) return replaceSel(sel.slice(before.length, sel.length - after.length));
    const body = sel || placeholder;
    replaceSel(before + body + after, before.length, before.length + body.length);
  }
  function linePrefix(prefix: string | ((i: number) => string)) {
    const v = ta.value;
    const a = v.lastIndexOf('\n', ta.selectionStart - 1) + 1;
    let b = v.indexOf('\n', ta.selectionEnd);
    if (b < 0) b = v.length;
    ta.setSelectionRange(a, b);
    const lines = v.slice(a, b).split('\n');
    const pre = (i: number) => (typeof prefix === 'function' ? prefix(i) : prefix);
    const all = lines.every((l, i) => l.startsWith(pre(i)));
    replaceSel(lines.map((l, i) => (all ? l.slice(pre(i).length) : pre(i) + l.replace(/^(#{1,6} |> |- \[[ x]\] |- |\* |\d+\. )/, ''))).join('\n'));
  }
  function block(text: string) {
    const v = ta.value;
    const s = ta.selectionStart;
    const needNl = s > 0 && v[s - 1] !== '\n' ? '\n\n' : s > 1 && v[s - 2] !== '\n' ? '\n' : '';
    replaceSel(needNl + text + '\n');
  }
  const actions: Record<string, () => void> = {
    h1: () => linePrefix('# '),
    h2: () => linePrefix('## '),
    h3: () => linePrefix('### '),
    bold: () => wrap('**'),
    italic: () => wrap('*'),
    strike: () => wrap('~~'),
    code: () => wrap('`', '`', 'code'),
    link: () => {
      const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd) || 'link text';
      const isUrl = /^https?:\/\//.test(sel);
      replaceSel(isUrl ? `[link text](${sel})` : `[${sel}](https://)`, isUrl ? 1 : sel.length + 3, isUrl ? 10 : sel.length + 11);
    },
    image: () => replaceSel('![alt text](https://example.com/image.png)', 2, 10),
    quote: () => linePrefix('> '),
    ul: () => linePrefix('- '),
    ol: () => linePrefix((i) => `${i + 1}. `),
    task: () => linePrefix('- [ ] '),
    codeblock: () => {
      const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
      block('```js\n' + (sel || 'code here') + '\n```');
    },
    table: () => block('| Column 1 | Column 2 | Column 3 |\n| -------- | -------- | -------- |\n| Cell     | Cell     | Cell     |\n| Cell     | Cell     | Cell     |'),
    hr: () => block('---'),
  };
  const tb = (label: string, act: string, title: string, ic?: string) => {
    const b = h('button', { type: 'button', class: 'mde-b', title, 'aria-label': title }, ic ? icon(ic) : label);
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => actions[act]());
    return b;
  };
  const sep = () => h('span', { class: 'sep' });
  const bar = h(
    'div',
    { class: 'mde-bar', role: 'toolbar', 'aria-label': 'Formatting' },
    tb('H1', 'h1', 'Heading 1'),
    tb('H2', 'h2', 'Heading 2'),
    tb('H3', 'h3', 'Heading 3'),
    sep(),
    tb('B', 'bold', 'Bold (Ctrl+B)'),
    tb('', 'italic', 'Italic (Ctrl+I)', 'italic'),
    h('button', { type: 'button', class: 'mde-b', title: 'Strikethrough', style: 'text-decoration:line-through', onClick: () => actions.strike(), onMousedown: (e: Event) => e.preventDefault() }, 'S'),
    tb('', 'code', 'Inline code (Ctrl+E)', 'code-xml'),
    sep(),
    tb('', 'link', 'Link (Ctrl+K)', 'link'),
    tb('', 'image', 'Image', 'image'),
    tb('❝', 'quote', 'Quote'),
    sep(),
    tb('', 'ul', 'Bulleted list', 'list'),
    tb('1.', 'ol', 'Numbered list'),
    tb('☑', 'task', 'Task list'),
    sep(),
    tb('{ }', 'codeblock', 'Code block'),
    tb('', 'table', 'Table', 'table'),
    tb('—', 'hr', 'Horizontal rule'),
  );

  // ---- keyboard
  ta.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.shiftKey && !e.altKey) {
      const k = e.key.toLowerCase();
      const map: Record<string, string> = { b: 'bold', i: 'italic', k: 'link', e: 'code' };
      if (map[k]) {
        e.preventDefault();
        actions[map[k]]();
        return;
      }
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const v = ta.value;
      const a = v.lastIndexOf('\n', ta.selectionStart - 1) + 1;
      if (ta.selectionStart === ta.selectionEnd && !e.shiftKey && !/^\s*([-*+]|\d+\.)\s/.test(v.slice(a))) return replaceSel('  ');
      let b = v.indexOf('\n', ta.selectionEnd);
      if (b < 0) b = v.length;
      ta.setSelectionRange(a, b);
      const ls = v.slice(a, b).split('\n');
      replaceSel(ls.map((l) => (e.shiftKey ? l.replace(/^ {1,2}|^\t/, '') : '  ' + l)).join('\n'));
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && ta.selectionStart === ta.selectionEnd) {
      const v = ta.value;
      const a = v.lastIndexOf('\n', ta.selectionStart - 1) + 1;
      const line = v.slice(a, ta.selectionStart);
      const m = line.match(/^(\s*)([-*+] \[[ x]\] |[-*+] |(\d+)\. |> )/);
      if (m) {
        e.preventDefault();
        if (line.trim() === m[2].trim()) {
          // empty list item: end the list
          ta.setSelectionRange(a, ta.selectionStart);
          replaceSel('');
          return;
        }
        const next = m[3] ? `${Number(m[3]) + 1}. ` : m[2].replace('[x]', '[ ]');
        replaceSel('\n' + m[1] + next);
      }
    }
  });

  // ---- render
  let seq = 0;
  async function render() {
    const my = ++seq;
    const md = ta.value;
    const out = await renderMarkdown(md, { breaks: breaks.input.checked });
    if (my !== seq) return;
    html = out;
    prev.innerHTML = out; // sanitized by DOMPurify in renderMarkdown
    highlightIn(prev);
    const ws = words(md).length;
    stats.textContent = `${fmt(ws)} words · ${fmt([...md].length)} characters · ${fmt(md.split('\n').length)} lines · ${Math.max(1, Math.round(ws / 238))} min read`;
  }
  const save = debounce(() => {
    store.set(ta.value);
    saved.textContent = 'Saved in this browser';
  }, 600);
  ta.addEventListener('input', () => {
    saved.textContent = 'Editing…';
    save();
    renderSoon();
  });
  const renderSoon = debounce(render, 120);

  // ---- synced scrolling
  let lock = false;
  const syncFrom = (src: HTMLElement, dst: HTMLElement) => () => {
    if (!syncChk.input.checked || lock || panes.classList.contains('editor') || panes.classList.contains('preview')) return;
    lock = true;
    const f = src.scrollTop / Math.max(1, src.scrollHeight - src.clientHeight);
    dst.scrollTop = f * (dst.scrollHeight - dst.clientHeight);
    requestAnimationFrame(() => (lock = false));
  };
  ta.addEventListener('scroll', syncFrom(ta, prev));
  prev.addEventListener('scroll', syncFrom(prev, ta));

  // ---- top controls
  const view = segmented(
    [
      { value: 'split', label: 'Split' },
      { value: 'editor', label: 'Write' },
      { value: 'preview', label: 'Preview' },
    ],
    {
      value: p.view,
      onChange: (v) => {
        panes.className = 'mde-panes ' + (v === 'split' ? '' : v);
        savePrefs();
      },
    },
  );
  const syncChk = checkbox('Sync scroll', { checked: p.sync, onChange: () => savePrefs() });
  const breaks = checkbox('Line breaks as <br>', { checked: p.breaks, onChange: () => (savePrefs(), render()) });
  const savePrefs = () => prefs.set({ view: view.value, sync: syncChk.input.checked, breaks: breaks.input.checked });
  const title = () => (ta.value.match(/^#\s+(.+)$/m)?.[1] ?? 'document').trim();
  const fname = () => title().toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'document';
  const fi = h('input', { type: 'file', accept: '.md,.markdown,.txt,text/markdown,text/plain', style: 'display:none' }) as HTMLInputElement;
  fi.addEventListener('change', async () => {
    const f = fi.files?.[0];
    if (f) {
      ta.value = await f.text();
      ta.dispatchEvent(new Event('input'));
    }
    fi.value = '';
  });
  const box = h('div', { class: 'mde' }, bar, panes, h('div', { class: 'mde-status' }, stats, h('span', { class: 'grow' }), saved));
  const fullBtn = button('', {
    size: 'sm',
    variant: 'ghost',
    icon: 'maximize',
    title: 'Full screen (Esc to exit)',
    onClick: () => {
      box.classList.toggle('full');
      document.body.style.overflow = box.classList.contains('full') ? 'hidden' : '';
    },
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && box.classList.contains('full')) {
      box.classList.remove('full');
      document.body.style.overflow = '';
    }
  }, { signal: ctx.signal });
  bar.append(h('span', { style: 'flex:1' }), fullBtn);
  const top = h(
    'div',
    { class: 'mde-top' },
    h('div', { class: 'tk-row' }, view, syncChk, breaks),
    h(
      'div',
      { class: 'tk-row' },
      fi,
      button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fi.click() }),
      button('New', { size: 'sm', variant: 'ghost', icon: 'file', onClick: () => { if (ta.value.trim() && !confirm('Start a new empty document? The current text will be cleared.')) return; ta.value = ''; ta.dispatchEvent(new Event('input')); ta.focus(); } }),
      button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((ta.value = SAMPLE_MD), ta.dispatchEvent(new Event('input'))) }),
      button('Copy HTML', { size: 'sm', icon: 'copy', onClick: () => copyText(html).then(() => toast('HTML copied')) }),
      button('.md', { size: 'sm', icon: 'download', onClick: () => downloadText(ta.value, fname() + '.md', 'text/markdown;charset=utf-8') }),
      button('.html', { size: 'sm', icon: 'download', onClick: () => downloadText(htmlDocument(html, title()), fname() + '.html', 'text/html;charset=utf-8') }),
      button('PDF', { size: 'sm', icon: 'printer', title: 'Print or save as PDF', onClick: () => printHtml(htmlDocument(html, title())) }),
    ),
  );
  root.append(h('div', { class: 'tk' }, h('div', null, top, box)));
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => ((ta.value = t), ta.dispatchEvent(new Event('input'))));
  saved.textContent = 'Autosaves in this browser';
  render();
  return () => (document.body.style.overflow = '');
};

function printHtml(doc: string) {
  const frame = h('iframe', { style: 'position:fixed;right:0;bottom:0;width:0;height:0;border:0', 'aria-hidden': 'true' }) as HTMLIFrameElement;
  document.body.append(frame);
  frame.srcdoc = doc; // sanitized body, no scripts
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 60_000);
  };
}

export default mount;
