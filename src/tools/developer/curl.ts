// cURL converter and request-to-code generators (curl, fetch, axios, HTTPie, …).
import { tools } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, stack, panel, textarea, select, button, notice, setChildren, copyButton, downloadButton, debounce, table, segmented, toast } from '../../lib/ui';
import { ensureStyles, editorKeys } from './_dev';
import { parseCurl, generate, TARGETS, requestEditor, defaultState, stateToReq, reqToState, type Target, type Req } from './_http';

const EXT: Record<string, string> = { curl: 'sh', fetch: 'js', axios: 'js', node: 'mjs', python: 'py', go: 'go', php: 'php', java: 'java', csharp: 'cs', ruby: 'rb', rust: 'rs', powershell: 'ps1', httpie: 'sh', wget: 'sh' };

const SAMPLE = `curl -X POST 'https://api.example.com/v1/orders?notify=true' \\
  -H 'Authorization: Bearer YOUR_TOKEN' \\
  -H 'Content-Type: application/json' \\
  -H 'Accept: application/json' \\
  -d '{"item":"Notebook","quantity":2,"gift":true,"tags":["paper","a5"]}' \\
  --compressed -L`;

function summary(r: Req): HTMLElement {
  return h(
    'div',
    { class: 'tk-col' },
    table(
      ['Part', 'Value'],
      [
        ['Method', h('code', null, r.method)],
        ['URL', h('code', { style: 'word-break:break-all' }, r.url)],
        ...r.headers.map(([k, v]) => ['Header', h('code', { style: 'word-break:break-all' }, `${k}: ${v}`)] as [string, HTMLElement]),
        ...(r.auth ? [['Basic auth', h('code', null, `${r.auth.user}:${'•'.repeat(Math.min(8, r.auth.pass.length))}`)] as [string, HTMLElement]] : []),
        ...(r.body !== null ? [['Body', h('code', { style: 'white-space:pre-wrap;word-break:break-all' }, r.body.length > 600 ? r.body.slice(0, 600) + '…' : r.body)] as [string, HTMLElement]] : []),
        ...(r.multipart ?? []).map((f) => ['Form field', h('code', null, f.file ? `${f.name} = file ${f.file}` : `${f.name} = ${f.value}`)] as [string, HTMLElement]),
        ...(r.follow || r.insecure || r.timeout ? [['Options', [r.follow && 'follow redirects', r.insecure && 'insecure TLS', r.timeout && `timeout ${r.timeout}s`].filter(Boolean).join(', ')] as [string, string]] : []),
      ],
    ),
  );
}

function codePanel(getCode: () => string, getName: () => string, toolbar: HTMLElement[] = []) {
  const pre = h('pre', { class: 'tk-code', style: 'max-height:560px;overflow:auto;white-space:pre;margin:0' });
  const el = panel(
    { title: 'Code', actions: [copyButton(getCode), downloadButton('Download', getCode, getName)] },
    toolbar.length ? h('div', { class: 'dv-flex', style: 'margin-bottom:10px' }, ...toolbar) : null,
    pre,
  );
  return { el, set: (code: string) => (pre.textContent = code) };
}

const converter: ToolMount = (root) => {
  ensureStyles();
  const inp = textarea({ rows: 9, mono: true, value: SAMPLE, placeholder: "curl https://api.example.com -H 'Accept: application/json'" });
  editorKeys(inp);
  let target: Target = 'fetch';
  const targetSel = select(TARGETS.filter((t) => t.value !== 'curl').map((t) => ({ value: t.value, label: t.label })), { value: target, onChange: (v) => { target = v as Target; run(); } });
  targetSel.style.width = 'auto';
  const err = h('div');
  const warns = h('div');
  const sum = h('div');
  let code = '';
  const out = codePanel(() => code, () => `request.${EXT[target]}`, [h('span', { class: 'tk-hint' }, 'Language'), targetSel]);
  function run() {
    setChildren(err);
    try {
      const r = parseCurl(inp.value);
      code = generate(r, target);
      out.set(code);
      setChildren(sum, summary(r));
      setChildren(warns, r.warnings.length ? notice(h('div', null, h('strong', null, 'Notes: '), r.warnings.join(' ')), 'warn') : null);
    } catch (e: any) {
      code = '';
      out.set('');
      setChildren(sum);
      setChildren(warns);
      setChildren(err, notice(e.message, 'error'));
    }
  }
  inp.addEventListener('input', debounce(run, 150));
  const quick = h(
    'div',
    { class: 'dv-flex' },
    ...TARGETS.filter((t) => ['fetch', 'axios', 'python', 'go', 'php', 'node'].includes(t.value)).map((t) =>
      button(t.label.replace(/ \(.*\)/, ''), { size: 'sm', variant: 'ghost', onClick: () => { target = t.value; targetSel.value = t.value; run(); } }),
    ),
  );
  root.append(
    stack(
      panel(
        {
          title: 'cURL command',
          actions: [
            button('Sample', { size: 'sm', variant: 'ghost', onClick: () => { inp.value = SAMPLE; run(); } }),
            button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => { inp.value = ''; run(); } }),
          ],
        },
        inp,
        h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Tip: in browser DevTools, right-click a request in the Network tab and choose "Copy as cURL (bash)".'),
      ),
      err,
      h('div', { class: 'dv-flex' }, h('span', { class: 'tk-hint' }, 'Convert to:'), quick),
      out.el,
      warns,
      panel('What this request does', sum),
    ),
  );
  run();
};

function generatorTool(defaultTarget: Target): ToolMount {
  return (root) => {
    ensureStyles();
    let target: Target = defaultTarget;
    let style: 'bash' | 'cmd' = 'bash';
    let code = '';
    const targetSel = select(TARGETS.map((t) => ({ value: t.value, label: t.label })), { value: target, onChange: (v) => { target = v as Target; syncStyle(); render(); } });
    targetSel.style.width = 'auto';
    const styleSeg = segmented([{ value: 'bash', label: 'Bash / macOS' }, { value: 'cmd', label: 'Windows CMD' }], { value: 'bash', onChange: (v) => { style = v as 'bash' | 'cmd'; render(); } });
    const syncStyle = () => (styleSeg.hidden = target !== 'curl');
    const out = codePanel(() => code, () => (target === 'curl' ? 'request.sh' : `request.${EXT[target]}`), [h('span', { class: 'tk-hint' }, 'Language'), targetSel, styleSeg]);
    const err = h('div');
    let state = defaultState();
    let editor = requestEditor(state, (s) => { state = s; render(); }, { files: 'path' });
    const editorBox = h('div', null, editor.el);
    function render() {
      setChildren(err);
      try {
        const r = stateToReq(state);
        if (!r.url) throw new Error('Enter a URL.');
        if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(r.url)) setChildren(err, notice('The URL should start with http:// or https://', 'warn'));
        code = generate(r, target, { curlStyle: style });
        out.set(code);
      } catch (e: any) {
        code = '';
        out.set('');
        setChildren(err, notice(e.message, 'warn'));
      }
    }
    const importBox = textarea({ rows: 4, mono: true, placeholder: "Paste a curl command to fill the form, e.g. curl -X POST https://… -H 'Content-Type: application/json' -d '{…}'" });
    const importPanel = panel(
      'Import from cURL',
      importBox,
      h(
        'div',
        { class: 'dv-flex', style: 'margin-top:8px' },
        button('Import', {
          size: 'sm',
          variant: 'primary',
          icon: 'arrow-down',
          onClick: () => {
            try {
              const r = parseCurl(importBox.value);
              state = reqToState(r);
              editor = requestEditor(state, (s) => { state = s; render(); }, { files: 'path' });
              setChildren(editorBox, editor.el);
              render();
              toast(r.warnings.length ? `Imported with ${r.warnings.length} note(s)` : 'Imported');
            } catch (e: any) {
              toast(e.message, 'error', 4000);
            }
          },
        }),
      ),
    );
    importPanel.hidden = true;
    root.append(
      stack(
        panel({ title: 'Request', actions: [button('Import cURL', { size: 'sm', variant: 'ghost', icon: 'clipboard-paste', onClick: () => { importPanel.hidden = !importPanel.hidden; } })] }, editorBox),
        importPanel,
        err,
        out.el,
      ),
    );
    syncStyle();
    render();
  };
}

export default tools({
  'curl-converter': converter,
  'curl-generator': generatorTool('curl'),
  'fetch-generator': generatorTool('fetch'),
  'axios-generator': generatorTool('axios'),
  'httpie-generator': generatorTool('httpie'),
});
