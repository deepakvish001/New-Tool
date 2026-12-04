// HTML/CSS/JS playground, CSS playground and JavaScript playground (all sandboxed).
import { tools } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, stack, panel, button, checkbox, segmented, select, setChildren, debounce, persisted, downloadText, notice } from '../../lib/ui';
import { ensureStyles, injectStyle, editorKeys } from './_dev';
import { createSandbox, buildDocument, consoleView } from './_sandbox';

const CSS = `.dv-pg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:stretch}
@media (max-width:980px){.dv-pg{grid-template-columns:1fr}}
.dv-pg-ed{display:flex;flex-direction:column;min-width:0}
.dv-pg-ed textarea{flex:1;min-height:420px;font-family:var(--mono);font-size:13px;line-height:1.55;tab-size:2;white-space:pre;overflow:auto;resize:vertical;font-variant-ligatures:none}
.dv-pg-preview{border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden;background:#fff;height:440px;margin:0 auto;transition:width .2s}
.dv-pg-right{display:flex;flex-direction:column;gap:12px;min-width:0}
.dv-pg-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.dv-pg-bar .sp{flex:1}`;

function editor(value: string, label: string, onInput: () => void, onRun: () => void) {
  const ta = h('textarea', { class: 'tk-textarea tk-mono', spellcheck: false, 'aria-label': label, wrap: 'off', autocapitalize: 'off', autocomplete: 'off' });
  ta.value = value;
  ta.addEventListener('input', onInput);
  editorKeys(ta, onRun);
  return ta;
}

// ---------------------------------------------------------------------------
const HTML_DEFAULT = {
  html: `<main class="card">
  <h1>Hello, playground 👋</h1>
  <p>Edit the HTML, CSS and JavaScript tabs. The preview updates as you type.</p>
  <button id="btn">Click me</button>
  <p id="out" class="muted">Clicked 0 times</p>
</main>`,
  css: `body {
  font-family: system-ui, sans-serif;
  display: grid;
  place-items: center;
  min-height: 100vh;
  margin: 0;
  background: linear-gradient(135deg, #eef2ff, #fdf2f8);
}
.card {
  background: white;
  padding: 24px 28px;
  border-radius: 16px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, .08);
  max-width: 360px;
}
button {
  font: inherit;
  padding: 8px 16px;
  border: 0;
  border-radius: 999px;
  background: #6d5efc;
  color: white;
  cursor: pointer;
}
.muted { color: #666; }`,
  js: `let clicks = 0;
document.getElementById('btn').addEventListener('click', () => {
  clicks++;
  document.getElementById('out').textContent = \`Clicked \${clicks} time\${clicks === 1 ? '' : 's'}\`;
  console.log('Button clicked', { clicks });
});
console.info('Page ready at', new Date().toLocaleTimeString());`,
};

const htmlPlayground: ToolMount = (root, ctx) => {
  ensureStyles();
  injectStyle('dv-pg', CSS);
  const store = persisted('html-playground', HTML_DEFAULT);
  const st = { ...HTML_DEFAULT, ...store.get() };
  const con = consoleView({ onEval: (c) => sb.evaluate(c), height: '200px' });
  const sb = createSandbox(ctx.signal, (e) => (e === 'clear' ? con.clear() : con.add(e)));
  const auto = checkbox('Auto-run', { checked: true });
  const network = checkbox('Allow network (CDN scripts, images)', { checked: true, onChange: () => run() });
  const save = debounce(() => store.set({ html: htmlEd.value, css: cssEd.value, js: jsEd.value }), 400);
  const changed = debounce(() => {
    save();
    if (auto.input.checked) run();
  }, 600);
  const runNow = () => run();
  const htmlEd = editor(st.html, 'HTML', changed, runNow);
  const cssEd = editor(st.css, 'CSS', changed, runNow);
  const jsEd = editor(st.js, 'JavaScript', changed, runNow);
  const eds: Record<string, HTMLTextAreaElement> = { html: htmlEd, css: cssEd, js: jsEd };
  const edBox = h('div', { class: 'dv-pg-ed', style: 'flex:1' }, htmlEd);
  let current = 'html';
  const tabBar = h('div', { class: 'tk-tabs', role: 'tablist' });
  function renderTabs() {
    setChildren(
      tabBar,
      (['html', 'css', 'js'] as const).map((id) =>
        h('button', { type: 'button', role: 'tab', 'aria-selected': String(id === current), onClick: () => { current = id; renderTabs(); setChildren(edBox, eds[id]); eds[id].focus(); } }, id === 'js' ? 'JavaScript' : id.toUpperCase(), h('span', { class: 'tk-hint', style: 'margin-left:6px;font-size:11px' }, `${eds[id].value.split('\n').length}`)),
      ),
    );
  }
  renderTabs();
  const width = segmented([{ value: '100%', label: 'Full' }, { value: '768px', label: 'Tablet' }, { value: '375px', label: 'Phone' }], { value: '100%', onChange: (v) => (previewWrap.style.width = v) });
  const previewWrap = h('div', { class: 'dv-pg-preview' }, sb.frame);
  function run() {
    con.clear();
    sb.run(buildDocument({ token: sb.token, html: htmlEd.value, css: cssEd.value, js: jsEd.value, network: network.input.checked, title: 'Playground' }));
  }
  const fullDoc = () => {
    const html = htmlEd.value;
    if (/<html[\s>]/i.test(html)) return html;
    return `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Playground</title>\n<style>\n${cssEd.value}\n</style>\n</head>\n<body>\n${html}\n<script>\n${jsEd.value}\n</script>\n</body>\n</html>\n`;
  };
  root.append(
    stack(
      h(
        'div',
        { class: 'dv-pg-bar' },
        button('Run', { variant: 'primary', icon: 'play', onClick: run, title: 'Run (Ctrl+Enter)' }),
        button('Stop', { icon: 'square', onClick: () => sb.stop() }),
        auto,
        network,
        h('span', { class: 'sp' }),
        button('Reset', { variant: 'ghost', icon: 'rotate-ccw', onClick: () => { htmlEd.value = HTML_DEFAULT.html; cssEd.value = HTML_DEFAULT.css; jsEd.value = HTML_DEFAULT.js; save(); renderTabs(); run(); } }),
        button('Download .html', { icon: 'download', onClick: () => downloadText(fullDoc(), 'playground.html', 'text/html') }),
      ),
      h(
        'div',
        { class: 'dv-pg' },
        panel(null, h('div', { class: 'dv-pg-ed', style: 'gap:10px;height:100%' }, tabBar, edBox)),
        h('div', { class: 'dv-pg-right' }, panel({ title: 'Preview', actions: [width] }, previewWrap), con.el),
      ),
      notice('Your code runs in a sandboxed frame that cannot access this site, your cookies or storage. Your work is saved in this browser only. Press Ctrl+Enter to run.', 'info'),
    ),
  );
  run();
};

// ---------------------------------------------------------------------------
const CSS_DEFAULT = {
  html: `<div class="wrap">
  <div class="box a">A</div>
  <div class="box b">B</div>
  <div class="box c">C</div>
  <button class="btn">Hover me</button>
</div>`,
  css: `.wrap {
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  min-height: 100vh;
  font-family: system-ui, sans-serif;
  background: #f8fafc;
}
.box {
  width: 80px;
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  color: white;
  font-weight: 700;
  border-radius: 16px;
  animation: float 3s ease-in-out infinite;
}
.a { background: #6d5efc; }
.b { background: #ec4899; animation-delay: .3s; }
.c { background: #14b8a6; animation-delay: .6s; }
@keyframes float {
  50% { transform: translateY(-12px) rotate(6deg); }
}
.btn {
  padding: 10px 18px;
  border: 2px solid #0f172a;
  background: white;
  border-radius: 10px;
  transition: transform .15s, box-shadow .15s;
}
.btn:hover {
  transform: translate(-3px, -3px);
  box-shadow: 3px 3px 0 #0f172a;
}`,
};

const cssPlayground: ToolMount = (root, ctx) => {
  ensureStyles();
  injectStyle('dv-pg', CSS);
  const store = persisted('css-playground', CSS_DEFAULT);
  const st = { ...CSS_DEFAULT, ...store.get() };
  const sb = createSandbox(ctx.signal, () => {});
  const save = debounce(() => store.set({ html: htmlEd.value, css: cssEd.value }), 400);
  const changed = debounce(() => {
    save();
    run();
  }, 250);
  const htmlEd = editor(st.html, 'HTML', changed, () => run());
  const cssEd = editor(st.css, 'CSS', changed, () => run());
  htmlEd.style.minHeight = '160px';
  const width = segmented([{ value: '100%', label: 'Full' }, { value: '768px', label: 'Tablet' }, { value: '375px', label: 'Phone' }], { value: '100%', onChange: (v) => (previewWrap.style.width = v) });
  const bg = select([{ value: '#ffffff', label: 'White background' }, { value: '#0f172a', label: 'Dark background' }, { value: 'checker', label: 'Checkerboard' }], {
    value: '#ffffff',
    onChange: (v) => {
      previewWrap.style.background = v === 'checker' ? 'var(--checker)' : v;
    },
  });
  bg.style.width = 'auto';
  const previewWrap = h('div', { class: 'dv-pg-preview', style: 'height:520px' }, sb.frame);
  sb.frame.style.background = 'transparent';
  function run() {
    sb.run(buildDocument({ token: sb.token, html: htmlEd.value, css: `html,body{background:transparent}\n${cssEd.value}`, network: true, title: 'CSS playground' }));
  }
  root.append(
    stack(
      h(
        'div',
        { class: 'dv-pg' },
        h('div', { class: 'tk-col' }, panel({ title: 'CSS', actions: [button('Reset', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: () => { htmlEd.value = CSS_DEFAULT.html; cssEd.value = CSS_DEFAULT.css; save(); run(); } })] }, h('div', { class: 'dv-pg-ed' }, cssEd)), panel('HTML', h('div', { class: 'dv-pg-ed' }, htmlEd))),
        h('div', { class: 'dv-pg-right' }, panel({ title: 'Live preview', actions: [bg, width, button('Download', { size: 'sm', icon: 'download', onClick: () => downloadText(`<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<style>\n${cssEd.value}\n</style>\n</head>\n<body>\n${htmlEd.value}\n</body>\n</html>\n`, 'css-playground.html', 'text/html') })] }, previewWrap)),
      ),
      notice('The preview runs in a sandboxed frame. Your CSS and HTML are saved in this browser only.', 'info'),
    ),
  );
  run();
};

// ---------------------------------------------------------------------------
const JS_EXAMPLES: Record<string, string> = {
  'Array methods': `const orders = [
  { id: 1, customer: 'Asha', total: 1200, paid: true },
  { id: 2, customer: 'Ben', total: 450, paid: false },
  { id: 3, customer: 'Asha', total: 300, paid: true },
  { id: 4, customer: 'Chen', total: 980, paid: true },
];

const paid = orders.filter((o) => o.paid);
const revenue = paid.reduce((sum, o) => sum + o.total, 0);
const byCustomer = Object.groupBy(orders, (o) => o.customer);

console.log('Paid orders:', paid.map((o) => o.id));
console.log('Revenue:', revenue.toLocaleString('en-IN', { style: 'currency', currency: 'INR' }));
console.table(byCustomer);`,
  'Async / await': `const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function countdown(from) {
  for (let i = from; i > 0; i--) {
    console.log(i);
    await sleep(300);
  }
  return 'Lift off! 🚀';
}

console.time('countdown');
const result = await countdown(3);
console.timeEnd('countdown');
console.info(result);`,
  'Classes': `class Account {
  #balance = 0;
  constructor(owner) { this.owner = owner; }
  deposit(amount) {
    if (amount <= 0) throw new RangeError('Amount must be positive');
    this.#balance += amount;
    return this;
  }
  get balance() { return this.#balance; }
}

const acc = new Account('Dara').deposit(500).deposit(250);
console.log(acc.owner, 'has', acc.balance);
try {
  acc.deposit(-5);
} catch (err) {
  console.error(err);
}`,
  'Map, Set & dates': `const words = 'the quick brown fox jumps over the lazy dog the end'.split(' ');
const freq = new Map();
for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);
console.log(freq);
console.log(new Set(words).size, 'unique words');

const fmt = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
console.log('Now in India:', fmt.format(new Date()));`,
  'Errors': `function parse(json) {
  return JSON.parse(json);
}
console.log(parse('{"ok": true}'));
console.warn('About to fail…');
parse('{oops}');`,
};

const jsPlayground: ToolMount = (root, ctx) => {
  ensureStyles();
  injectStyle('dv-pg', CSS);
  const store = persisted('js-playground', { code: JS_EXAMPLES['Array methods'] });
  const con = consoleView({ onEval: (c) => sb.evaluate(c), height: '100%' });
  con.el.style.minHeight = '440px';
  const sb = createSandbox(ctx.signal, (e) => (e === 'clear' ? con.clear() : con.add(e)));
  const save = debounce(() => store.set({ code: ed.value }), 400);
  const auto = checkbox('Run as I type', { onChange: () => auto.input.checked && run() });
  const changed = debounce(() => {
    save();
    if (auto.input.checked) run();
  }, 800);
  const ed = editor(store.get().code, 'JavaScript', changed, () => run());
  const examples = select([{ value: '', label: 'Examples…' }, ...Object.keys(JS_EXAMPLES).map((k) => ({ value: k, label: k }))], {
    value: '',
    onChange: (k) => {
      if (!k) return;
      ed.value = JS_EXAMPLES[k];
      examples.value = '';
      save();
      run();
    },
  });
  examples.style.width = 'auto';
  // Hidden frame: the JS playground only needs the console.
  const frameHolder = h('div', { style: 'position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none', 'aria-hidden': 'true' }, sb.frame);
  let started = 0;
  function run() {
    con.clear();
    started = performance.now();
    con.add({ type: 'system', text: `Running at ${new Date().toLocaleTimeString()}…` });
    sb.run(buildDocument({ token: sb.token, js: ed.value, network: false, title: 'JS' }));
    void started;
  }
  root.append(
    stack(
      h(
        'div',
        { class: 'dv-pg-bar' },
        button('Run', { variant: 'primary', icon: 'play', onClick: run, title: 'Run (Ctrl+Enter)' }),
        button('Stop', { icon: 'square', onClick: () => { sb.stop(); con.add({ type: 'system', text: 'Stopped.' }); } }),
        auto,
        examples,
        h('span', { class: 'sp' }),
        button('Download .js', { icon: 'download', onClick: () => downloadText(ed.value, 'playground.js', 'text/javascript') }),
      ),
      h('div', { class: 'dv-pg' }, panel('Code', h('div', { class: 'dv-pg-ed' }, ed)), h('div', { class: 'dv-pg-right' }, con.el)),
      frameHolder,
      notice('Code runs in an isolated sandbox with network access blocked. Top-level await works. Use the console input to evaluate expressions after running.', 'info'),
    ),
  );
  run();
};

export default tools({
  'html-playground': htmlPlayground,
  'css-playground': cssPlayground,
  'javascript-playground': jsPlayground,
});
