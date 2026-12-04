import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, setChildren, textarea, select, field, input, checkbox, range, button, busy, downloadBlob, canvasToBlob, createCanvas, toast, readText, persisted, debounce, segmented } from '../../lib/ui';
import { ensureStyles } from './_css';
import { defaultGradient, paintGradient, gradientCss, GRADIENT_PRESETS, type Gradient } from './_gradient';

interface Theme {
  name: string;
  bg: string;
  fg: string;
  comment: string;
  keyword: string;
  string: string;
  number: string;
  title: string;
  type: string;
  attr: string;
  variable: string;
  meta: string;
  tag: string;
  dark: boolean;
}
const T = (name: string, dark: boolean, c: string[]): Theme => {
  const [bg, fg, comment, keyword, string, number, title, type, attr, variable, meta, tag] = c;
  return { name, dark, bg, fg, comment, keyword, string, number, title, type, attr, variable, meta, tag };
};
const THEMES: Theme[] = [
  T('One Dark', true, ['#282c34', '#abb2bf', '#7f848e', '#c678dd', '#98c379', '#d19a66', '#61afef', '#e5c07b', '#d19a66', '#e06c75', '#56b6c2', '#e06c75']),
  T('Dracula', true, ['#282a36', '#f8f8f2', '#6272a4', '#ff79c6', '#f1fa8c', '#bd93f9', '#50fa7b', '#8be9fd', '#50fa7b', '#ffb86c', '#ff79c6', '#ff79c6']),
  T('Monokai', true, ['#272822', '#f8f8f2', '#75715e', '#f92672', '#e6db74', '#ae81ff', '#a6e22e', '#66d9ef', '#a6e22e', '#fd971f', '#f92672', '#f92672']),
  T('Nord', true, ['#2e3440', '#d8dee9', '#616e88', '#81a1c1', '#a3be8c', '#b48ead', '#88c0d0', '#8fbcbb', '#8fbcbb', '#d8dee9', '#5e81ac', '#81a1c1']),
  T('Night Owl', true, ['#011627', '#d6deeb', '#637777', '#c792ea', '#ecc48d', '#f78c6c', '#82aaff', '#ffcb8b', '#addb67', '#addb67', '#82aaff', '#7fdbca']),
  T('Tokyo Night', true, ['#1a1b26', '#a9b1d6', '#565f89', '#bb9af7', '#9ece6a', '#ff9e64', '#7aa2f7', '#2ac3de', '#73daca', '#c0caf5', '#7dcfff', '#f7768e']),
  T('GitHub Dark', true, ['#0d1117', '#e6edf3', '#8b949e', '#ff7b72', '#a5d6ff', '#79c0ff', '#d2a8ff', '#ffa657', '#79c0ff', '#ffa657', '#79c0ff', '#7ee787']),
  T('GitHub Light', false, ['#ffffff', '#24292f', '#6e7781', '#cf222e', '#0a3069', '#0550ae', '#8250df', '#953800', '#0550ae', '#953800', '#0550ae', '#116329']),
  T('One Light', false, ['#fafafa', '#383a42', '#a0a1a7', '#a626a4', '#50a14f', '#986801', '#4078f2', '#c18401', '#986801', '#e45649', '#0184bc', '#e45649']),
  T('Solarized Light', false, ['#fdf6e3', '#657b83', '#93a1a1', '#859900', '#2aa198', '#d33682', '#268bd2', '#b58900', '#b58900', '#cb4b16', '#cb4b16', '#268bd2']),
];

const ROLE: Record<string, keyof Theme> = {
  comment: 'comment',
  quote: 'comment',
  keyword: 'keyword',
  'selector-tag': 'keyword',
  doctag: 'keyword',
  'meta-keyword': 'keyword',
  string: 'string',
  regexp: 'string',
  link: 'string',
  addition: 'string',
  'template-tag': 'string',
  number: 'number',
  literal: 'number',
  symbol: 'number',
  bullet: 'number',
  title: 'title',
  section: 'title',
  'title.function_': 'title',
  type: 'type',
  'title.class_': 'type',
  built_in: 'type',
  class: 'type',
  attr: 'attr',
  attribute: 'attr',
  property: 'attr',
  'selector-attr': 'attr',
  'selector-class': 'attr',
  'selector-id': 'attr',
  'template-variable': 'attr',
  variable: 'variable',
  params: 'variable',
  meta: 'meta',
  tag: 'tag',
  name: 'tag',
  'selector-pseudo': 'tag',
  deletion: 'variable',
};

const LANGS = ['auto', 'javascript', 'typescript', 'python', 'java', 'c', 'cpp', 'csharp', 'go', 'rust', 'php', 'ruby', 'kotlin', 'swift', 'sql', 'bash', 'shell', 'json', 'yaml', 'xml', 'css', 'scss', 'less', 'markdown', 'graphql', 'lua', 'perl', 'r', 'objectivec', 'vbnet', 'diff', 'ini', 'makefile', 'plaintext'];
const LANG_LABEL: Record<string, string> = { auto: 'Auto-detect', javascript: 'JavaScript', typescript: 'TypeScript', python: 'Python', java: 'Java', c: 'C', cpp: 'C++', csharp: 'C#', go: 'Go', rust: 'Rust', php: 'PHP', ruby: 'Ruby', kotlin: 'Kotlin', swift: 'Swift', sql: 'SQL', bash: 'Bash', shell: 'Shell session', json: 'JSON', yaml: 'YAML', xml: 'HTML / XML', css: 'CSS', scss: 'SCSS', less: 'Less', markdown: 'Markdown', graphql: 'GraphQL', lua: 'Lua', perl: 'Perl', r: 'R', objectivec: 'Objective-C', vbnet: 'VB.NET', diff: 'Diff', ini: 'INI / TOML', makefile: 'Makefile', plaintext: 'Plain text' };

const SAMPLE = `// Fetch a user and greet them
async function greet(id: number): Promise<string> {
  const res = await fetch(\`/api/users/\${id}\`);
  if (!res.ok) throw new Error('User not found');
  const { name, visits = 0 } = await res.json();
  return \`Hello, \${name}! Visit #\${visits + 1}\`;
}

greet(42).then(console.log);`;

const BG_PRESETS: { name: string; g: Partial<Gradient> }[] = [GRADIENT_PRESETS[0], GRADIENT_PRESETS[1], GRADIENT_PRESETS[2], GRADIENT_PRESETS[3], GRADIENT_PRESETS[6], GRADIENT_PRESETS[7], GRADIENT_PRESETS[4], GRADIENT_PRESETS[14]];

interface Run {
  text: string;
  role: keyof Theme | 'fg';
  italic?: boolean;
}

let hljsP: Promise<any> | null = null;
const hljs = () => (hljsP ??= import('highlight.js/lib/common').then((m) => m.default ?? m));

function tokenize(html: string): Run[][] {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const lines: Run[][] = [[]];
  const walk = (node: Node, role: Run['role'], italic: boolean) => {
    if (node.nodeType === 3) {
      const parts = (node.textContent ?? '').split('\n');
      parts.forEach((p, i) => {
        if (i > 0) lines.push([]);
        if (p) lines[lines.length - 1].push({ text: p, role, italic });
      });
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    let r = role;
    let it = italic;
    const cls = [...el.classList].map((c) => c.replace(/^hljs-/, ''));
    const key = cls.join('.');
    const found = ROLE[key] ?? cls.map((c) => ROLE[c]).find(Boolean);
    if (found) r = found;
    if (cls.includes('comment') || cls.includes('quote') || cls.includes('emphasis')) it = true;
    node.childNodes.forEach((c) => walk(c, r, it));
  };
  doc.body.firstChild!.childNodes.forEach((n) => walk(n, 'fg', false));
  return lines;
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, hh: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, hh, r);
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles({
    id: 'code2img',
    css: `.ci-prev{display:grid;place-items:center;padding:16px;border-radius:var(--radius);border:1px solid var(--border);background:var(--checker);overflow:auto;min-height:280px}
.ci-prev canvas{max-width:100%;height:auto;display:block}
.ci-bgs{display:flex;flex-wrap:wrap;gap:6px}
.ci-bg{width:34px;height:34px;border-radius:9px;border:2px solid transparent;cursor:pointer;padding:0;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}
.ci-bg[aria-pressed=true]{border-color:var(--text);box-shadow:0 0 0 2px var(--surface) inset}`,
  });
  const saved = persisted<Record<string, any>>('code2img:settings', {});
  const s0 = saved.get();
  const code = textarea({ rows: 10, mono: true, value: SAMPLE, placeholder: 'Paste your code here' });
  code.setAttribute('wrap', 'off');
  const lang = select(LANGS.map((l) => ({ value: l, label: LANG_LABEL[l] ?? l })), { value: s0.lang ?? 'auto', onChange: () => update() });
  const theme = select(THEMES.map((t, i) => ({ value: String(i), label: t.name })), { value: s0.theme ?? '0', onChange: () => update() });
  const title = input({ value: s0.title ?? 'greet.ts', placeholder: 'File name or title (optional)' });
  const chrome = segmented(
    [
      { value: 'dots', label: 'Colored dots' },
      { value: 'grey', label: 'Grey dots' },
      { value: 'none', label: 'No frame' },
    ],
    { value: s0.chrome ?? 'dots', onChange: () => update() },
  );
  const lineNums = checkbox('Line numbers', { checked: s0.lineNums ?? false, onChange: () => update() });
  const shadow = checkbox('Drop shadow', { checked: s0.shadow ?? true, onChange: () => update() });
  const wrapLong = checkbox('Wrap lines longer than 80 characters', { checked: s0.wrap ?? false, onChange: () => update() });
  const fontSize = range({ min: 10, max: 28, value: s0.fontSize ?? 15, onInput: () => update() });
  const padding = range({ min: 0, max: 128, step: 8, value: s0.padding ?? 56, onInput: () => update() });
  const radius = range({ min: 0, max: 24, value: s0.radius ?? 12, onInput: () => update() });
  const tabSize = select(['2', '4', '8'], { value: s0.tab ?? '2', onChange: () => update() });
  const scale = segmented(['1x', '2x', '3x'], { value: s0.scale ?? '2x', onChange: () => update() });
  let bgIndex: number = s0.bg ?? 0; // -1 = solid, -2 = transparent
  const solid = h('input', { type: 'color', value: s0.solid ?? '#e2e8f0', class: 'tk-input', style: 'width:54px;height:34px', title: 'Solid background color' }) as HTMLInputElement;
  solid.addEventListener('input', () => ((bgIndex = -1), renderBgs(), update()));
  const bgs = h('div', { class: 'ci-bgs' });
  const prev = h('div', { class: 'ci-prev' });
  const info = h('div', { class: 'tk-hint' });
  const detected = h('span', { class: 'tk-hint' });
  for (const el of [code, title]) el.addEventListener('input', () => update());

  function renderBgs() {
    setChildren(
      bgs,
      BG_PRESETS.map((p, i) => h('button', { type: 'button', class: 'ci-bg', title: p.name, 'aria-label': p.name + ' background', 'aria-pressed': String(i === bgIndex), style: { background: gradientCss({ ...defaultGradient(), ...p.g } as Gradient) }, onClick: () => ((bgIndex = i), renderBgs(), update()) })),
      h('button', { type: 'button', class: 'ci-bg', title: 'Solid color', 'aria-label': 'Solid color background', 'aria-pressed': String(bgIndex === -1), style: { background: solid.value }, onClick: () => ((bgIndex = -1), renderBgs(), update()) }),
      h('button', { type: 'button', class: 'ci-bg', title: 'Transparent', 'aria-label': 'Transparent background', 'aria-pressed': String(bgIndex === -2), style: { background: 'var(--checker)' }, onClick: () => ((bgIndex = -2), renderBgs(), update()) }),
      solid,
    );
  }

  async function render(sc: number): Promise<HTMLCanvasElement> {
    const H = await hljs();
    const th = THEMES[Number(theme.value)] ?? THEMES[0];
    const tab = ' '.repeat(Number(tabSize.value));
    const src = (code.value || ' ').replace(/\r\n?/g, '\n').replace(/\t/g, tab).replace(/\s+$/, '');
    let html: string;
    if (lang.value === 'auto') {
      const r = H.highlightAuto(src);
      html = r.value;
      detected.textContent = r.language ? `Detected: ${LANG_LABEL[r.language] ?? r.language}` : '';
    } else {
      html = H.highlight(src, { language: lang.value, ignoreIllegals: true }).value;
      detected.textContent = '';
    }
    let lines = tokenize(html);
    if (wrapLong.input.checked) {
      const out: Run[][] = [];
      for (const ln of lines) {
        let cur: Run[] = [];
        let col = 0;
        for (const run of ln) {
          let t = run.text;
          while (col + t.length > 80) {
            const take = 80 - col;
            if (take > 0) cur.push({ ...run, text: t.slice(0, take) });
            out.push(cur);
            cur = [];
            col = 0;
            t = t.slice(take);
          }
          if (t) {
            cur.push({ ...run, text: t });
            col += t.length;
          }
        }
        out.push(cur);
      }
      lines = out;
    }
    const fs = Number(fontSize.value);
    const family = `"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace`;
    try {
      await document.fonts.load(`${fs}px "JetBrains Mono Variable"`);
      await document.fonts.load(`italic ${fs}px "JetBrains Mono Variable"`);
    } catch {
      /* fall back to system mono */
    }
    const m = createCanvas(10, 10).getContext('2d')!;
    m.font = `${fs}px ${family}`;
    const lh = Math.round(fs * 1.6);
    const gutter = lineNums.input.checked ? m.measureText(String(lines.length)).width + fs * 1.4 : 0;
    let maxW = 0;
    for (const ln of lines) maxW = Math.max(maxW, m.measureText(ln.map((r) => r.text).join('')).width);
    const innerX = fs * 1.4;
    const innerY = fs * 1.2;
    const hasChrome = chrome.value !== 'none';
    const titleH = hasChrome ? fs * 2.6 : 0;
    const winW = Math.max(fs * 22, gutter + maxW + innerX * 2);
    const winH = titleH + lines.length * lh + innerY * 2;
    const pad = Number(padding.value);
    const W = Math.ceil(winW + pad * 2);
    const Hh = Math.ceil(winH + pad * 2);
    const c = createCanvas(W * sc, Hh * sc);
    const g = c.getContext('2d')!;
    g.scale(sc, sc);
    // Background
    if (bgIndex >= 0) paintGradient(g, { ...defaultGradient(), ...BG_PRESETS[bgIndex].g } as Gradient, 0, 0, W, Hh);
    else if (bgIndex === -1) {
      g.fillStyle = solid.value;
      g.fillRect(0, 0, W, Hh);
    }
    // Window
    const r = Number(radius.value);
    g.save();
    if (shadow.input.checked && pad > 0) {
      g.shadowColor = 'rgba(0,0,0,0.38)';
      g.shadowBlur = 40;
      g.shadowOffsetY = 18;
    }
    g.fillStyle = th.bg;
    roundRect(g, pad, pad, winW, winH, r);
    g.fill();
    g.restore();
    if (!th.dark || bgIndex === -2) {
      g.strokeStyle = th.dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)';
      g.lineWidth = 1;
      roundRect(g, pad + 0.5, pad + 0.5, winW - 1, winH - 1, r);
      g.stroke();
    }
    if (hasChrome) {
      const cols = chrome.value === 'grey' ? [th.comment, th.comment, th.comment] : ['#ff5f57', '#febc2e', '#28c840'];
      const dr = fs * 0.42;
      cols.forEach((cc, i) => {
        g.fillStyle = cc;
        g.globalAlpha = chrome.value === 'grey' ? 0.6 : 1;
        g.beginPath();
        g.arc(pad + innerX + dr + i * dr * 3.2, pad + titleH / 2 + 2, dr, 0, Math.PI * 2);
        g.fill();
      });
      g.globalAlpha = 1;
      if (title.value.trim()) {
        g.font = `${Math.round(fs * 0.9)}px ${family}`;
        g.fillStyle = th.comment;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const maxTitle = winW - innerX * 2 - dr * 12;
        let t = title.value.trim();
        while (t.length > 3 && g.measureText(t).width > maxTitle) t = t.slice(0, -2);
        if (t !== title.value.trim()) t += '…';
        g.fillText(t, pad + winW / 2, pad + titleH / 2 + 2);
        g.textAlign = 'left';
      }
    }
    g.textBaseline = 'alphabetic';
    const top = pad + titleH + innerY;
    lines.forEach((ln, i) => {
      const y = top + i * lh + lh * 0.72;
      let x = pad + innerX;
      if (gutter) {
        g.font = `${fs}px ${family}`;
        g.fillStyle = th.comment;
        g.globalAlpha = 0.55;
        g.textAlign = 'right';
        g.fillText(String(i + 1), x + gutter - fs * 1.2, y);
        g.textAlign = 'left';
        g.globalAlpha = 1;
        x += gutter;
      }
      for (const run of ln) {
        g.font = `${run.italic ? 'italic ' : ''}${fs}px ${family}`;
        g.fillStyle = run.role === 'fg' ? th.fg : (th[run.role] as string) ?? th.fg;
        g.fillText(run.text, x, y);
        x += g.measureText(run.text).width;
      }
    });
    return c;
  }

  let seq = 0;
  const update = debounce(async () => {
    const my = ++seq;
    saved.set({ lang: lang.value, theme: theme.value, title: title.value, chrome: chrome.value, lineNums: lineNums.input.checked, shadow: shadow.input.checked, wrap: wrapLong.input.checked, fontSize: Number(fontSize.value), padding: Number(padding.value), radius: Number(radius.value), tab: tabSize.value, scale: scale.value, bg: bgIndex, solid: solid.value });
    try {
      const c = await render(Math.max(1, Math.min(2, window.devicePixelRatio || 1)));
      if (my !== seq) return;
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      c.style.width = c.width / dpr + 'px';
      setChildren(prev, c);
      const sc = Number(scale.value[0]);
      info.textContent = `Export size: ${Math.round((c.width / dpr) * sc)} × ${Math.round((c.height / dpr) * sc)} px (${scale.value})`;
    } catch (e: any) {
      setChildren(prev, h('div', { class: 'tk-notice error' }, e?.message ?? String(e)));
    }
  }, 120);

  const fileName = () => (title.value.trim() || 'code').replace(/[^\w.-]+/g, '-').replace(/\.\w+$/, '') + '.png';
  const dl = button('Download PNG', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(dl, async () => {
        const c = await render(Number(scale.value[0]));
        downloadBlob(await canvasToBlob(c), fileName());
      }),
  });
  const cp = button('Copy image', {
    icon: 'copy',
    onClick: () =>
      busy(cp, async () => {
        try {
          const c = await render(Number(scale.value[0]));
          const blob = await canvasToBlob(c);
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          toast('Image copied to clipboard');
        } catch {
          toast('Your browser blocked copying images. Use Download instead.', 'error', 3500);
        }
      }),
  });
  const open = h('input', { type: 'file', accept: '.txt,.js,.ts,.tsx,.jsx,.py,.java,.c,.cpp,.h,.cs,.go,.rs,.php,.rb,.kt,.swift,.sql,.sh,.json,.yml,.yaml,.xml,.html,.css,.scss,.md,.lua,.r,.pl,text/*', style: 'display:none' }) as HTMLInputElement;
  open.addEventListener('change', async () => {
    const f = open.files?.[0];
    if (f) {
      code.value = await readText(f);
      title.value = f.name;
      update();
    }
    open.value = '';
  });
  if (ctx.handoff.length) {
    const f = ctx.handoff.splice(0)[0];
    readText(f).then((t) => ((code.value = t), (title.value = f.name), update()));
  }
  const lbl = (t: string, el: HTMLElement) => h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, t), el);
  root.append(
    stack(
      sideLayout(
        h(
          'div',
          { class: 'tk-col' },
          panel('Style', h('div', { class: 'tk-col' }, field('Language', lang), field('Theme', theme), field('Title', title), lbl('Window', chrome), lbl('Font size', fontSize), lbl('Padding', padding), lbl('Corner radius', radius), field('Tab width', tabSize), lineNums, shadow, wrapLong)),
          panel('Background', bgs),
        ),
        h(
          'div',
          { class: 'tk-col' },
          panel({ title: 'Code', actions: [open, button('Open file', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => open.click() }), button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((code.value = SAMPLE), (title.value = 'greet.ts'), update()) })] }, code, h('div', { class: 'tk-row between', style: 'margin-top:8px' }, detected)),
          panel('Preview', prev, h('div', { style: 'margin-top:8px' }, info)),
          panel('Export', h('div', { class: 'tk-row', style: 'align-items:flex-end' }, lbl('Resolution', scale), dl, cp), h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Highlighting runs locally with highlight.js. Your code never leaves this page.')),
        ),
      ),
    ),
  );
  renderBgs();
  update();
};

export default mount;
