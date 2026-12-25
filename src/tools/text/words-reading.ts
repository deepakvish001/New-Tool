/** Reading aids: bold-start text and an adjustable, dyslexia-friendly reader. */
import { tools } from '../../lib/factories';
import { h, stack, panel, textarea, button, escapeHtml, copyButton, downloadButton, downloadBlob, setChildren, debounce, toast, readText, pickFiles, persisted } from '../../lib/ui';
import { renderOptions, type OptionValues } from '../../lib/options';
import type { ToolMount } from '../types';
import { STOP_WORDS } from './_text';
import { ACCEPT_TEXT, graphemesOf } from './_words-ui';

const SAMPLE = `Reading on a screen can be tiring, especially when lines are long and letters are close together. Small changes help: a larger size, more space between lines, and shorter lines.

Paste an article, a chapter or your study notes here. Then adjust the settings until the page feels comfortable. Your choices are remembered for next time.`;
const FONTS: Record<string, string> = {
  site: 'var(--font)',
  od: 'OpenDyslexic, "OpenDyslexic 3", OpenDyslexic3, "Atkinson Hyperlegible", Lexend, Verdana, sans-serif',
  verdana: 'Verdana, Geneva, sans-serif',
  comic: '"Comic Sans MS", "Comic Neue", "Chalkboard SE", cursive, sans-serif',
  arial: 'Arial, Helvetica, sans-serif',
  tahoma: 'Tahoma, Geneva, sans-serif',
  georgia: 'Georgia, serif',
};
const paras = (t: string) => t.replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/).map((p) => p.trim()).filter(Boolean);
const saved = (k: string) => { const p = persisted<OptionValues>(k, {}); const v = p.get(); return { initial: v && typeof v === 'object' && !Array.isArray(v) ? v : {}, set: p.set }; };

function inputPanel(value: string, onChange: () => void, handoff: File[]) {
  const area = textarea({ rows: 7, value, onInput: debounce(onChange, 150) });
  const load = async (f: File) => { area.value = await readText(f); onChange(); };
  if (handoff.length) void load(handoff.splice(0)[0]);
  const el = panel(
    { title: 'Your text', actions: [button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: async () => { const [f] = await pickFiles(ACCEPT_TEXT); if (f) await load(f); } }), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => { area.value = ''; onChange(); area.focus(); } })] },
    area,
  );
  return { el, area };
}

// ---------------------------------------------------------------- bold-start
/** Split into [bold part, rest] for each word; other text has an empty bold part. */
function boldParts(t: string, o: OptionValues): [string, string][] {
  const out: [string, string][] = [];
  let last = 0;
  let n = 0;
  for (const m of t.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu)) {
    if (m.index! > last) out.push(['', t.slice(last, m.index!)]);
    last = m.index! + m[0].length;
    const g = graphemesOf(m[0]);
    if ((o.skip && STOP_WORDS.has(m[0].toLowerCase())) || (n++ % o.every !== 0) || /^\p{N}+$/u.test(m[0])) { out.push(['', m[0]]); continue; }
    const k = g.length <= 1 ? 1 : Math.min(g.length, Math.max(1, Math.round((g.length * o.fix) / 100)));
    out.push([g.slice(0, k).join(''), g.slice(k).join('')]);
  }
  if (last < t.length) out.push(['', t.slice(last)]);
  return out;
}
const bionic: ToolMount = (root, ctx) => {
  const st = saved('bionic-reading');
  const view = h('div', { style: 'max-height:640px;overflow:auto;padding:22px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);color:var(--text)', tabindex: '0' });
  const opts = renderOptions(
    [
      { key: 'fix', label: 'Bold part of each word', type: 'range', min: 20, max: 80, step: 5, default: 45, unit: '%' },
      { key: 'every', label: 'Apply to', type: 'select', options: [{ value: '1', label: 'Every word' }, { value: '2', label: 'Every 2nd word' }, { value: '3', label: 'Every 3rd word' }] },
      { key: 'skip', label: 'Skip small words (the, of, and)', type: 'checkbox' },
      { key: 'size', label: 'Text size', type: 'range', min: 14, max: 34, default: 19, unit: 'px' },
      { key: 'lh', label: 'Line spacing', type: 'range', min: 1.2, max: 2.6, step: 0.1, default: 1.8 },
      { key: 'width', label: 'Line length', type: 'range', min: 35, max: 100, default: 68, unit: ' characters' },
      { key: 'dim', label: 'Fade the rest of the word', type: 'range', min: 0, max: 60, step: 5, default: 15, unit: '%' },
    ],
    (v) => { st.set(v); draw(); },
    { initial: st.initial },
  );
  const inp = inputPanel(SAMPLE, () => draw(), ctx.handoff);
  const o = () => ({ ...opts.values, every: Number(opts.values.every) || 1 });
  function draw() {
    const v: OptionValues = o();
    const wrap = h('div', { style: `font-size:${v.size}px;line-height:${v.lh};max-width:${v.width}ch;margin:0 auto` });
    for (const p of paras(inp.area.value)) {
      const el = h('p', { style: 'margin:0 0 1em;white-space:pre-line;overflow-wrap:anywhere' });
      for (const [a, b] of boldParts(p, v)) {
        if (a) el.append(h('b', { style: 'font-weight:750' }, a), h('span', { style: `opacity:${1 - v.dim / 100}` }, b));
        else el.append(b);
      }
      wrap.append(el);
    }
    setChildren(view, wrap.childNodes.length ? wrap : h('div', { class: 'tk-hint' }, 'Paste text above to read it here.'));
  }
  const html = () => paras(inp.area.value).map((p) => `<p>${boldParts(p, o()).map(([a, b]) => (a ? `<b>${escapeHtml(a)}</b>` : '') + escapeHtml(b).replace(/\n/g, '<br>')).join('')}</p>`).join('\n');
  const md = () => paras(inp.area.value).map((p) => boldParts(p, o()).map(([a, b]) => (a ? `**${a}**` : '') + b).join('')).join('\n\n');
  const copyRich = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html()], { type: 'text/html' }), 'text/plain': new Blob([inp.area.value], { type: 'text/plain' }) })]);
      toast('Copied with bold text. Paste into Word, Docs or an email.');
    } catch {
      toast('This browser cannot copy formatted text. Download the HTML instead.', 'error');
    }
  };
  const page = () => `<!DOCTYPE html>\n<html lang="en">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Reading copy</title>\n<style>body{font:${opts.values.size}px/${opts.values.lh} system-ui,sans-serif;max-width:${opts.values.width}ch;margin:40px auto;padding:0 20px}</style>\n${html()}\n</html>`;
  root.append(
    stack(
      inp.el,
      panel('Settings', opts.el),
      panel({ title: 'Reading view', actions: [button('Copy formatted', { size: 'sm', icon: 'copy', onClick: () => void copyRich() }), copyButton(md, 'Copy Markdown'), downloadButton('HTML', page, 'reading-copy.html', 'text/html')] }, view),
    ),
  );
  draw();
};

// ---------------------------------------------------------------- dyslexia-friendly reader
const THEMES: Record<string, [string, string]> = {
  cream: ['#fdf6e3', '#1f1b16'], peach: ['#fde5d0', '#1f1b16'], blue: ['#dcecf7', '#14202b'], green: ['#e0f0e1', '#16241a'], yellow: ['#fbf3b0', '#22200d'], grey: ['#e6e6e6', '#1c1c1c'], dark: ['#1f2430', '#e8e6df'], site: ['var(--surface)', 'var(--text)'],
};
const reader: ToolMount = (root, ctx) => {
  const st = saved('dyslexia-reader');
  const content = h('div');
  const ruler = h('div', { 'aria-hidden': 'true', style: 'position:absolute;left:0;right:0;pointer-events:none;display:none;border-top:2px solid var(--accent);border-bottom:2px solid var(--accent);z-index:2' });
  const shadeTop = h('div', { 'aria-hidden': 'true', style: 'position:absolute;left:0;right:0;top:0;pointer-events:none;display:none;z-index:1' });
  const shadeBottom = h('div', { 'aria-hidden': 'true', style: 'position:absolute;left:0;right:0;bottom:0;pointer-events:none;display:none;z-index:1' });
  const inner = h('div', { style: 'position:relative;min-height:100%' }, content, shadeTop, ruler, shadeBottom);
  const view = h('div', { tabindex: '0', style: 'max-height:680px;overflow:auto;border:1px solid var(--border);border-radius:var(--radius)' }, inner);
  const opts = renderOptions(
    [
      { key: 'font', label: 'Font', type: 'select', options: [{ value: 'verdana', label: 'Verdana' }, { value: 'comic', label: 'Comic Sans' }, { value: 'arial', label: 'Arial' }, { value: 'tahoma', label: 'Tahoma' }, { value: 'od', label: 'OpenDyslexic (if installed)' }, { value: 'site', label: 'Inter' }, { value: 'georgia', label: 'Georgia (serif)' }] },
      { key: 'theme', label: 'Background', type: 'select', options: [{ value: 'cream', label: 'Cream' }, { value: 'peach', label: 'Peach' }, { value: 'blue', label: 'Soft blue' }, { value: 'green', label: 'Soft green' }, { value: 'yellow', label: 'Yellow' }, { value: 'grey', label: 'Grey' }, { value: 'dark', label: 'Dark' }, { value: 'site', label: 'Plain' }] },
      { key: 'size', label: 'Text size', type: 'range', min: 14, max: 40, default: 20, unit: 'px' },
      { key: 'ls', label: 'Letter spacing', type: 'range', min: 0, max: 0.35, step: 0.01, default: 0.1, unit: 'em' },
      { key: 'ws', label: 'Word spacing', type: 'range', min: 0, max: 1, step: 0.05, default: 0.3, unit: 'em' },
      { key: 'lh', label: 'Line spacing', type: 'range', min: 1.2, max: 3, step: 0.1, default: 1.9 },
      { key: 'width', label: 'Line length', type: 'range', min: 25, max: 90, default: 58, unit: ' characters' },
      { key: 'ps', label: 'Space between paragraphs', type: 'range', min: 0.5, max: 3, step: 0.25, default: 1.25, unit: 'em' },
      { key: 'ruler', label: 'Reading ruler (follows the pointer)', type: 'checkbox', default: false },
      { key: 'sentence', label: 'Start each sentence on a new line', type: 'checkbox', default: false },
    ],
    (v) => { st.set(v); draw(); },
    { initial: st.initial },
  );
  const inp = inputPanel(SAMPLE, () => draw(), ctx.handoff);
  let y = 40;
  const place = () => {
    const on = !!opts.values.ruler;
    for (const e of [ruler, shadeTop, shadeBottom]) e.style.display = on ? 'block' : 'none';
    if (!on) return;
    const hgt = opts.values.size * opts.values.lh * 1.15;
    const top = Math.max(0, y - hgt / 2);
    ruler.style.top = `${top}px`;
    ruler.style.height = `${hgt}px`;
    shadeTop.style.height = `${top}px`;
    shadeBottom.style.top = `${top + hgt}px`;
    const dim = opts.values.theme === 'dark' ? 'rgba(0,0,0,.45)' : 'rgba(40,40,50,.16)';
    shadeTop.style.background = dim;
    shadeBottom.style.background = dim;
  };
  inner.addEventListener('pointermove', (e) => { y = e.clientY - inner.getBoundingClientRect().top; place(); });
  view.addEventListener('keydown', (e) => {
    if (!opts.values.ruler || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    const line = opts.values.size * opts.values.lh;
    y = Math.min(inner.offsetHeight - line / 2, Math.max(line / 2, y + (e.key === 'ArrowDown' ? line : -line)));
    place();
    view.scrollTop = Math.max(0, y - view.clientHeight / 2);
  });
  function draw() {
    const v = opts.values;
    const [bg, fg] = THEMES[v.theme] ?? THEMES.cream;
    inner.style.background = bg;
    inner.style.color = fg;
    content.style.cssText = `font-family:${FONTS[v.font] ?? FONTS.verdana};font-size:${v.size}px;letter-spacing:${v.ls}em;word-spacing:${v.ws}em;line-height:${v.lh};max-width:calc(${v.width} * ${(0.56 + Number(v.ls)).toFixed(2)}em);margin:0 auto;padding:28px 22px;text-align:left;hyphens:none`;
    const ps = paras(inp.area.value);
    setChildren(
      content,
      ps.length
        ? ps.map((p) => h('p', { style: `margin:0 0 ${v.ps}em;white-space:pre-line;overflow-wrap:break-word` }, v.sentence ? p.replace(/\s*\n\s*/g, ' ').replace(/([.!?।]["'”’)]*)\s+(?=\S)/g, '$1\n') : p.replace(/[ \t]*\n[ \t]*/g, ' ')))
        : h('p', { style: 'margin:0' }, 'Paste text above to read it here.'),
    );
    place();
  }
  const page = () => {
    const v = opts.values;
    const [bg, fg] = v.theme === 'site' ? ['#ffffff', '#15151c'] : (THEMES[v.theme] ?? THEMES.cream);
    const font = v.font === 'site' ? 'system-ui, sans-serif' : (FONTS[v.font] ?? FONTS.verdana);
    return `<!DOCTYPE html>\n<html lang="en">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Easy reading copy</title>\n<style>body{background:${bg};color:${fg};font-family:${font};font-size:${v.size}px;line-height:${v.lh};letter-spacing:${v.ls}em;word-spacing:${v.ws}em;max-width:calc(${v.width} * ${(0.56 + Number(v.ls)).toFixed(2)}em);margin:40px auto;padding:0 20px}p{margin:0 0 ${v.ps}em;white-space:pre-line}</style>\n${[...content.children].map((p) => `<p>${escapeHtml(p.textContent ?? '')}</p>`).join('\n')}\n</html>`;
  };
  const full = button('Full screen', { size: 'sm', icon: 'fullscreen', onClick: () => { view.style.maxHeight = 'none'; view.requestFullscreen?.().catch(() => { view.style.maxHeight = '680px'; toast('Full screen is not available here', 'error'); }); } });
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement !== view) view.style.maxHeight = '680px'; }, { signal: ctx.signal });
  root.append(
    stack(
      inp.el,
      panel('Comfort settings', opts.el),
      panel({ title: 'Reading view', actions: [full, button('Save as HTML', { size: 'sm', icon: 'download', onClick: () => downloadBlob(new Blob([page()], { type: 'text/html' }), 'easy-reading.html') })] }, view, h('div', { class: 'tk-hint' }, 'With the ruler on, click the reading view and use the up and down arrow keys to move one line at a time.')),
    ),
  );
  draw();
};

export default tools({ 'bionic-reading': bionic, 'dyslexia-friendly-reader': reader });
