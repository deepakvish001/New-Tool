// HTTP client: send requests from the browser and inspect the response.
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  button,
  notice,
  setChildren,
  copyButton,
  table,
  tabs,
  badge,
  formatBytes,
  persisted,
  downloadBlob,
  checkbox,
  toast,
  copyText,
} from '../../lib/ui';
import { ensureStyles, injectStyle, looksLikeText, utf8Decode } from './_dev';
import { requestEditor, defaultState, generate, emptyReq, type EditorState, type Req } from './_http';
import { statusName } from './_status-data';

const FORBIDDEN = /^(accept-charset|accept-encoding|access-control-request-headers|access-control-request-method|connection|content-length|cookie|cookie2|date|dnt|expect|host|keep-alive|origin|referer|te|trailer|transfer-encoding|upgrade|via|user-agent|proxy-.*|sec-.*)$/i;
const SENSITIVE = /authorization|cookie|token|secret|api[-_]?key|password/i;

interface HistoryItem {
  t: number;
  method: string;
  url: string;
  status: number;
  state: EditorState;
}

function initialState(): EditorState {
  const s = defaultState();
  s.method = 'GET';
  s.url = 'https://jsonplaceholder.typicode.com/todos/1';
  s.headers = [{ on: true, k: 'Accept', v: 'application/json' }];
  s.bodyKind = 'none';
  s.authKind = 'none';
  s.token = '';
  s.multipart = [{ on: true, k: 'file', v: '', isFile: true }];
  s.follow = true;
  s.timeout = 30;
  return s;
}

/** Strip secrets and files before saving a request to history. */
function sanitize(s: EditorState): EditorState {
  return {
    ...s,
    headers: s.headers.filter((x) => !SENSITIVE.test(x.k)).map((x) => ({ ...x })),
    authKind: 'none',
    user: '',
    pass: '',
    token: '',
    multipart: s.multipart.map((x) => ({ on: x.on, k: x.k, v: x.isFile ? '' : x.v, isFile: x.isFile })),
  };
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles();
  injectStyle(
    'dv-http',
    `.dv-status{font-size:15px;font-weight:600;padding:4px 10px;border-radius:8px;font-family:var(--mono)}
.dv-status.s2{background:var(--success-soft);color:var(--success)}
.dv-status.s3{background:var(--info-soft);color:var(--info)}
.dv-status.s4{background:var(--warning-soft);color:var(--warning)}
.dv-status.s5,.dv-status.s0{background:var(--danger-soft);color:var(--danger)}
.dv-hist{display:flex;flex-direction:column;gap:4px;max-height:260px;overflow:auto}
.dv-hist button{display:flex;gap:8px;align-items:center;text-align:left;border:1px solid var(--border);background:var(--surface);border-radius:8px;padding:6px 10px;cursor:pointer;font:inherit;color:var(--text);font-size:13px}
.dv-hist button:hover{border-color:var(--accent)}
.dv-hist .m{font-family:var(--mono);font-weight:700;font-size:11.5px;min-width:56px;color:var(--accent)}
.dv-hist .u{font-family:var(--mono);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}`,
  );
  const history = persisted<HistoryItem[]>('http-client-history', []);
  let state = initialState();
  const editorBox = h('div');
  let editor = requestEditor(state, (s) => (state = s), { files: 'file' });
  editorBox.append(editor.el);
  const withCreds = checkbox('Send cookies (credentials: include)');
  const sendBtn = button('Send', { variant: 'primary', icon: 'play', size: 'lg' });
  const cancelBtn = button('Cancel', { icon: 'x' });
  cancelBtn.hidden = true;
  const resBox = h('div', { class: 'tk-col' });
  const histBox = h('div', { class: 'dv-hist' });
  let ctrl: AbortController | null = null;

  function curlOf(): string {
    try {
      const s = state;
      const r: Req = { ...emptyReq(), method: s.method, url: s.url };
      r.headers = s.headers.filter((x) => x.on && x.k).map((x) => [x.k, x.v]);
      if (s.authKind === 'bearer' && s.token) r.headers.push(['Authorization', `Bearer ${s.token}`]);
      if (s.authKind === 'basic') r.auth = { user: s.user, pass: s.pass };
      if (s.bodyKind === 'json' || s.bodyKind === 'text') r.body = s.bodyText;
      if (s.bodyKind === 'json' && !r.headers.some(([k]) => /^content-type$/i.test(k))) r.headers.push(['Content-Type', 'application/json']);
      if (s.bodyKind === 'form') {
        r.body = new URLSearchParams(s.form.filter((x) => x.on && x.k).map((x) => [x.k, x.v])).toString();
        r.headers.push(['Content-Type', 'application/x-www-form-urlencoded']);
      }
      if (s.bodyKind === 'multipart') r.multipart = s.multipart.filter((x) => x.on && x.k).map((x) => (x.isFile ? { name: x.k, value: '', file: x.file?.name ?? 'file' } : { name: x.k, value: x.v }));
      r.follow = s.follow;
      return generate(r, 'curl');
    } catch {
      return '';
    }
  }

  function renderHistory() {
    const list = history.get();
    setChildren(
      histBox,
      list.length
        ? list.map((it) =>
            h(
              'button',
              {
                type: 'button',
                title: new Date(it.t).toLocaleString(),
                onClick: () => {
                  state = { ...initialState(), ...it.state };
                  editor = requestEditor(state, (s) => (state = s), { files: 'file' });
                  setChildren(editorBox, editor.el);
                },
              },
              h('span', { class: 'm' }, it.method),
              h('span', { class: 'u' }, it.url),
              h('span', { class: `dv-status s${Math.floor(it.status / 100)}`, style: 'font-size:11px;padding:1px 6px' }, it.status ? String(it.status) : 'ERR'),
            ),
          )
        : [h('div', { class: 'tk-hint' }, 'Requests you send appear here (secrets and files are not saved).')],
    );
  }

  function explainNetworkError(url: URL, e: any): HTMLElement {
    const items: string[] = [];
    if (location.protocol === 'https:' && url.protocol === 'http:') items.push('Mixed content: this page is served over HTTPS, so browsers block requests to plain http:// URLs. Use https:// if the server supports it.');
    items.push(
      'CORS: the server did not allow requests from this website. Browsers only let web pages read responses from other origins when the server sends an Access-Control-Allow-Origin header (and answers the OPTIONS preflight for non-simple requests). This is enforced by the browser, not by this tool.',
      'Network: the host name may not exist, the server may be down or unreachable, or the TLS certificate may be invalid.',
      'Blockers: an ad blocker or privacy extension may have blocked the request.',
    );
    return h(
      'div',
      { class: 'tk-col' },
      notice(h('div', null, h('strong', null, 'The request failed before a response could be read. '), String(e?.message ?? e)), 'error'),
      panel(
        'Why this happens',
        h('ul', { style: 'margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px' }, items.map((t) => h('li', null, t))),
        h('p', { class: 'tk-hint', style: 'margin:10px 0 6px' }, 'Tip: the same request usually works from a terminal, where CORS does not apply. Copy it as cURL:'),
        h('div', { class: 'dv-flex' }, copyButton(curlOf, 'Copy as cURL')),
        h('p', { class: 'tk-hint', style: 'margin:10px 0 0' }, 'If you control the server, add for example: Access-Control-Allow-Origin: * (or this site\'s origin) and allow the methods and headers you use.'),
      ),
    );
  }

  async function send() {
    const s = state;
    let url: URL;
    try {
      url = new URL(s.url.trim());
      if (!/^https?:$/.test(url.protocol)) throw new Error('Only http:// and https:// URLs are supported.');
    } catch (e: any) {
      setChildren(resBox, notice(e.message.startsWith('Only') ? e.message : 'Enter a full URL starting with https://', 'error'));
      return;
    }
    const headers = new Headers();
    const ignored: string[] = [];
    for (const x of s.headers) {
      if (!x.on || !x.k.trim()) continue;
      if (FORBIDDEN.test(x.k.trim())) {
        ignored.push(x.k.trim());
        continue;
      }
      try {
        headers.append(x.k.trim(), x.v);
      } catch {
        ignored.push(x.k.trim());
      }
    }
    if (s.authKind === 'bearer' && s.token) headers.set('Authorization', `Bearer ${s.token}`);
    if (s.authKind === 'basic') headers.set('Authorization', 'Basic ' + btoa(unescape(encodeURIComponent(`${s.user}:${s.pass}`))));
    let body: BodyInit | undefined;
    if (!['GET', 'HEAD'].includes(s.method)) {
      if (s.bodyKind === 'json') {
        body = s.bodyText;
        if (!headers.has('content-type')) headers.set('Content-Type', 'application/json');
      } else if (s.bodyKind === 'text') body = s.bodyText;
      else if (s.bodyKind === 'form') body = new URLSearchParams(s.form.filter((x) => x.on && x.k).map((x) => [x.k, x.v]));
      else if (s.bodyKind === 'multipart') {
        const fd = new FormData();
        for (const x of s.multipart) if (x.on && x.k) {
          if (x.isFile) {
            if (x.file) fd.append(x.k, x.file, x.file.name);
          } else fd.append(x.k, x.v);
        }
        body = fd;
        headers.delete('content-type');
      }
    } else if (s.bodyKind !== 'none' && (s.bodyText || s.form.length)) ignored.push(`body (not allowed with ${s.method})`);

    ctrl?.abort();
    const my = new AbortController();
    ctrl = my;
    const timer = s.timeout > 0 ? setTimeout(() => my.abort(new DOMException('Timed out', 'TimeoutError')), s.timeout * 1000) : null;
    const onUnload = () => my.abort();
    ctx.signal.addEventListener('abort', onUnload);
    sendBtn.disabled = true;
    cancelBtn.hidden = false;
    setChildren(resBox, h('div', { class: 'dv-flex' }, h('span', { class: 'spinner', style: 'width:16px;height:16px' }), h('span', { class: 'tk-hint' }, `Sending ${s.method} ${url.host}…`)));
    const t0 = performance.now();
    let status = 0;
    try {
      const res = await fetch(url.href, {
        method: s.method,
        headers,
        body,
        redirect: s.follow ? 'follow' : 'manual',
        credentials: withCreds.input.checked ? 'include' : 'omit',
        cache: 'no-store',
        signal: my.signal,
      });
      const tHead = performance.now();
      const buf = new Uint8Array(await res.arrayBuffer());
      const tEnd = performance.now();
      status = res.status;
      renderResponse(res, buf, tHead - t0, tEnd - t0, ignored);
    } catch (e: any) {
      if (my.signal.aborted) {
        const reason = my.signal.reason;
        setChildren(resBox, notice(reason?.name === 'TimeoutError' ? `No response within ${s.timeout} seconds; the request was cancelled.` : 'Request cancelled.', 'warn'));
      } else setChildren(resBox, explainNetworkError(url, e));
    } finally {
      if (timer) clearTimeout(timer);
      ctx.signal.removeEventListener('abort', onUnload);
      if (ctrl === my) {
        sendBtn.disabled = false;
        cancelBtn.hidden = true;
      }
    }
    const list = history.get().filter((x) => !(x.method === s.method && x.url === s.url));
    list.unshift({ t: Date.now(), method: s.method, url: s.url, status, state: sanitize(s) });
    history.set(list.slice(0, 15));
    renderHistory();
  }

  let objectUrl: string | null = null;
  function renderResponse(res: Response, buf: Uint8Array, ttfb: number, total: number, ignored: string[]) {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = null;
    const ct = res.headers.get('content-type') ?? '';
    const name = res.statusText || statusName(res.status);
    const cls = res.type === 'opaqueredirect' ? 's3' : `s${Math.floor(res.status / 100)}`;
    const statusEl = h('span', { class: `dv-status ${cls}` }, res.type === 'opaqueredirect' ? 'Redirect' : `${res.status} ${name}`);
    const meta = h(
      'div',
      { class: 'dv-flex', style: 'gap:14px' },
      statusEl,
      h('span', { class: 'tk-hint' }, `Time ${Math.round(total)} ms (first byte ${Math.round(ttfb)} ms)`),
      h('span', { class: 'tk-hint' }, `Size ${formatBytes(buf.length)}`),
      res.redirected ? badge('Redirected', 'warn') : null,
      ct ? badge(ct.split(';')[0]) : null,
    );
    const isText = looksLikeText(buf) || /json|text|xml|javascript|html|csv|yaml/.test(ct);
    let pretty = '';
    let raw = '';
    if (isText) {
      raw = utf8Decode(buf);
      pretty = raw;
      if (/json/.test(ct) || /^\s*[[{]/.test(raw)) {
        try {
          pretty = JSON.stringify(JSON.parse(raw), null, 2);
        } catch {
          /* not json */
        }
      }
    }
    const ext = /json/.test(ct) ? 'json' : /html/.test(ct) ? 'html' : /xml/.test(ct) ? 'xml' : /csv/.test(ct) ? 'csv' : isText ? 'txt' : (ct.split('/')[1]?.split(/[;+]/)[0] || 'bin');
    const dl = button('Download', { size: 'sm', icon: 'download', onClick: () => downloadBlob(new Blob([buf as BlobPart], { type: ct || 'application/octet-stream' }), `response.${ext}`) });
    let bodyView: HTMLElement;
    if (res.type === 'opaqueredirect') bodyView = notice('The server answered with a redirect. Browsers hide redirect responses from web pages when "Follow redirects" is off.', 'info');
    else if (!buf.length) bodyView = h('div', { class: 'tk-hint' }, 'Empty body.');
    else if (isText) bodyView = h('pre', { class: 'tk-code', style: 'max-height:520px;overflow:auto;margin:0' }, pretty.length > 2_000_000 ? pretty.slice(0, 2_000_000) + '\n… (truncated)' : pretty);
    else if (ct.startsWith('image/')) {
      objectUrl = URL.createObjectURL(new Blob([buf as BlobPart], { type: ct }));
      bodyView = h('div', { class: 'tk-preview' }, h('img', { src: objectUrl, alt: 'Response image', style: 'max-height:400px' }));
    } else bodyView = notice(`Binary response (${ct || 'unknown type'}). Use Download to save it.`, 'info');
    const hdrRows = [...res.headers.entries()].map(([k, v]) => [h('code', null, k), h('code', { style: 'word-break:break-all' }, v)]);
    const headersView = h(
      'div',
      { class: 'tk-col' },
      hdrRows.length ? table(['Header', 'Value'], hdrRows) : h('div', { class: 'tk-hint' }, 'No readable headers.'),
      h('p', { class: 'tk-hint', style: 'margin:0' }, 'Browsers only expose CORS-safelisted response headers plus those listed in Access-Control-Expose-Headers, so some headers may be missing here.'),
    );
    let htmlPreview: HTMLElement | null = null;
    if (/html/.test(ct) && isText) htmlPreview = h('iframe', { sandbox: '', srcdoc: raw, title: 'HTML preview', style: 'width:100%;height:420px;border:1px solid var(--border);border-radius:8px;background:#fff' });
    const views: Record<string, HTMLElement> = { body: bodyView, headers: headersView, ...(htmlPreview ? { preview: htmlPreview } : {}), raw: h('pre', { class: 'tk-code', style: 'max-height:520px;overflow:auto;margin:0' }, isText ? raw : '(binary)') };
    const viewBox = h('div', { style: 'margin-top:10px' }, views.body);
    const tabBar = tabs(
      [
        { id: 'body', label: 'Body' },
        { id: 'headers', label: `Headers (${hdrRows.length})` },
        ...(htmlPreview ? [{ id: 'preview', label: 'Preview' }] : []),
        { id: 'raw', label: 'Raw' },
      ],
      { value: 'body', onChange: (id) => setChildren(viewBox, views[id]) },
    );
    setChildren(
      resBox,
      ignored.length ? notice(`Browsers do not let web pages set these, so they were not sent: ${ignored.join(', ')}.`, 'warn') : null,
      panel(
        { title: 'Response', actions: [isText ? button('Copy body', { size: 'sm', icon: 'copy', onClick: async () => { await copyText(pretty); toast('Copied'); } }) : null, dl].filter(Boolean) as HTMLElement[] },
        meta,
        h('div', { style: 'margin-top:12px' }, tabBar),
        viewBox,
      ),
    );
  }

  sendBtn.addEventListener('click', () => void send());
  cancelBtn.addEventListener('click', () => ctrl?.abort());
  editorBox.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || (e.target as HTMLElement).getAttribute('aria-label') === 'Request URL')) {
      e.preventDefault();
      void send();
    }
  });

  root.append(
    stack(
      panel(
        { title: 'Request', actions: [copyButton(curlOf, 'Copy as cURL')] },
        editorBox,
        h('div', { class: 'dv-flex', style: 'margin-top:14px;justify-content:space-between' }, h('div', { class: 'dv-flex' }, sendBtn, cancelBtn), withCreds),
      ),
      resBox,
      panel(
        { title: 'History', actions: [button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { history.set([]); renderHistory(); } })] },
        histBox,
      ),
      notice('Requests go directly from your browser to the URL you enter, and nowhere else. Press Enter in the URL box or Ctrl+Enter to send.', 'info'),
    ),
  );
  renderHistory();
  setChildren(resBox, h('div', { class: 'tk-hint' }, 'Press Send to make the request. The response appears here.'));
};

export default mount;
