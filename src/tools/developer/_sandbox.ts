/**
 * Sandboxed code runner for the playgrounds.
 * User code runs only inside <iframe sandbox="allow-scripts" srcdoc> (opaque origin, no access to this site),
 * and talks to the page only through postMessage (console output).
 */
import { h, button, setChildren } from '../../lib/ui';
import { injectStyle } from './_dev';

export interface LogEntry {
  type: 'log' | 'info' | 'warn' | 'error' | 'debug' | 'result' | 'system';
  text: string;
}

const SHIM = String.raw`(function(){
var T = "__TOKEN__";
function fmt(v, d, seen) {
  d = d || 0; seen = seen || [];
  var t = typeof v;
  if (v === null) return 'null';
  if (t === 'undefined') return 'undefined';
  if (t === 'string') return d ? JSON.stringify(v) : v;
  if (t === 'number' || t === 'boolean') return String(v);
  if (t === 'bigint') return v + 'n';
  if (t === 'symbol') return v.toString();
  if (t === 'function') return 'ƒ ' + (v.name || 'anonymous') + '()';
  if (v instanceof Error) return (v.name || 'Error') + ': ' + v.message + (d ? '' : (v.stack ? '\n' + String(v.stack).split('\n').filter(function(l){return /playground\.js/.test(l);}).map(function(l){return l.replace(/\(?[^\s(]*playground\.js:(\d+):(\d+)\)?/, '(line $1:$2)');}).join('\n') : ''));
  if (typeof Node !== 'undefined' && v instanceof Node) {
    if (v.nodeType === 1) return '<' + v.tagName.toLowerCase() + (v.id ? '#' + v.id : '') + (v.className && typeof v.className === 'string' ? '.' + v.className.trim().split(/\s+/).join('.') : '') + '>';
    return '#' + v.nodeName;
  }
  if (seen.indexOf(v) >= 0) return '[Circular]';
  if (d > 4) return Array.isArray(v) ? '[…]' : '{…}';
  seen = seen.concat([v]);
  try {
    if (v instanceof Map) return 'Map(' + v.size + ') {' + Array.from(v.entries()).slice(0, 50).map(function(e){return fmt(e[0], d+1, seen) + ' => ' + fmt(e[1], d+1, seen);}).join(', ') + '}';
    if (v instanceof Set) return 'Set(' + v.size + ') {' + Array.from(v).slice(0, 50).map(function(x){return fmt(x, d+1, seen);}).join(', ') + '}';
    if (v instanceof Date) return isNaN(v) ? 'Invalid Date' : v.toISOString();
    if (v instanceof RegExp) return String(v);
    if (typeof Promise !== 'undefined' && v instanceof Promise) return 'Promise {…}';
    if (ArrayBuffer.isView(v)) return v.constructor.name + '(' + v.length + ') [' + Array.prototype.slice.call(v, 0, 50).join(', ') + (v.length > 50 ? ', …' : '') + ']';
    if (Array.isArray(v)) return '[' + v.slice(0, 100).map(function(x){return fmt(x, d+1, seen);}).join(', ') + (v.length > 100 ? ', … ' + (v.length - 100) + ' more' : '') + ']';
    var keys = Object.keys(v);
    var name = v.constructor && v.constructor.name && v.constructor.name !== 'Object' ? v.constructor.name + ' ' : '';
    return name + '{' + keys.slice(0, 60).map(function(k){return (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)) + ': ' + fmt(v[k], d+1, seen);}).join(', ') + (keys.length > 60 ? ', …' : '') + '}';
  } catch (e) { return String(v); }
}
function send(type, args) {
  var text = Array.prototype.map.call(args, function(a){ return fmt(a); }).join(' ');
  if (text.length > 20000) text = text.slice(0, 20000) + ' …';
  try { parent.postMessage({ __tn: T, type: type, text: text }, '*'); } catch (e) {}
}
['log','info','warn','error','debug'].forEach(function(m){
  var orig = console[m];
  console[m] = function(){ send(m, arguments); try { orig.apply(console, arguments); } catch (e) {} };
});
var counts = {}, timers = {};
console.table = function(data){ send('log', [data]); };
console.dir = function(o){ send('log', [o]); };
console.clear = function(){ try { parent.postMessage({ __tn: T, type: 'clear', text: '' }, '*'); } catch (e) {} };
console.assert = function(c){ if (!c) send('error', ['Assertion failed:'].concat(Array.prototype.slice.call(arguments, 1))); };
console.count = function(l){ l = l === undefined ? 'default' : l; counts[l] = (counts[l] || 0) + 1; send('log', [l + ': ' + counts[l]]); };
console.time = function(l){ timers[l === undefined ? 'default' : l] = performance.now(); };
console.timeEnd = function(l){ l = l === undefined ? 'default' : l; if (timers[l] !== undefined) { send('log', [l + ': ' + (performance.now() - timers[l]).toFixed(2) + ' ms']); delete timers[l]; } };
console.timeLog = function(l){ l = l === undefined ? 'default' : l; if (timers[l] !== undefined) send('log', [l + ': ' + (performance.now() - timers[l]).toFixed(2) + ' ms']); };
window.alert = function(m){ send('info', ['[alert] ' + String(m)]); };
window.confirm = function(m){ send('info', ['[confirm] ' + String(m) + ' → false']); return false; };
window.prompt = function(m){ send('info', ['[prompt] ' + String(m) + ' → null']); return null; };
window.addEventListener('error', function(e){
  var where = e.filename && /playground\.js/.test(e.filename) ? ' (line ' + e.lineno + ':' + e.colno + ')' : (e.lineno ? ' (line ' + e.lineno + ')' : '');
  send('error', ['Uncaught ' + (e.error ? (e.error.name || 'Error') + ': ' + e.error.message : e.message) + where]);
});
window.addEventListener('unhandledrejection', function(e){ send('error', ['Uncaught (in promise) ', e.reason]); });
window.addEventListener('message', function(e){
  if (e.source !== parent || !e.data || e.data.__tn !== T || typeof e.data.evalCode !== 'string') return;
  try { var r = (0, eval)(e.data.evalCode + '\n//# sourceURL=playground.js'); send('result', [r]); } catch (err) { send('error', [err]); }
});
window.__tnRun = function(code) {
  try { (0, eval)(code + '\n//# sourceURL=playground.js'); }
  catch (err) {
    if (err && err.name === 'SyntaxError' && /await|module/.test(err.message)) {
      try { (0, eval)('(async () => {' + code + '\n})().catch(function(e){ console.error(e); })\n//# sourceURL=playground.js'); return; }
      catch (err2) { send('error', [err2]); return; }
    }
    send('error', [err]);
  }
};
})();`;

const escScript = (s: string) => s.replace(/<\/script/gi, '<\\/script');

export function buildDocument(o: { token: string; html?: string; css?: string; js?: string; network: boolean; title?: string }): string {
  const csp = o.network
    ? "default-src * data: blob: 'unsafe-inline' 'unsafe-eval'; script-src * data: blob: 'unsafe-inline' 'unsafe-eval'"
    : "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:";
  const shim = `<script>${SHIM.replace('__TOKEN__', o.token)}</script>`;
  const head = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width, initial-scale=1">${shim}${o.css ? `<style>\n${o.css.replace(/<\/style/gi, '<\\/style')}\n</style>` : ''}`;
  const runner = o.js?.trim() ? `<script type="text/plain" id="__tn_code">${escScript(o.js)}</script><script>window.__tnRun(document.getElementById('__tn_code').textContent);</script>` : '';
  const html = o.html ?? '';
  // If the user wrote a full document, inject our head content into it.
  if (/<html[\s>]/i.test(html) || /<!doctype/i.test(html)) {
    let doc = html;
    if (/<head[^>]*>/i.test(doc)) doc = doc.replace(/<head[^>]*>/i, (m) => m + head);
    else doc = doc.replace(/<html[^>]*>/i, (m) => m + `<head>${head}</head>`);
    if (/<\/body>/i.test(doc)) doc = doc.replace(/<\/body>/i, runner + '</body>');
    else doc += runner;
    return doc;
  }
  return `<!DOCTYPE html><html><head>${head}<title>${o.title ?? 'Preview'}</title></head><body>\n${html}\n${runner}</body></html>`;
}

/** Iframe + console wiring. */
export function createSandbox(signal: AbortSignal, onLog: (e: LogEntry | 'clear') => void) {
  const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const frame = h('iframe', {
    sandbox: 'allow-scripts',
    title: 'Sandboxed preview',
    referrerpolicy: 'no-referrer',
    style: 'width:100%;height:100%;border:0;background:#fff;display:block',
  }) as HTMLIFrameElement;
  const onMsg = (e: MessageEvent) => {
    if (e.source !== frame.contentWindow || !e.data || e.data.__tn !== token) return;
    if (e.data.type === 'clear') onLog('clear');
    else onLog({ type: e.data.type, text: String(e.data.text ?? '') });
  };
  window.addEventListener('message', onMsg);
  signal.addEventListener('abort', () => window.removeEventListener('message', onMsg));
  return {
    frame,
    token,
    run(doc: string) {
      frame.srcdoc = doc;
    },
    stop() {
      frame.srcdoc = '<!DOCTYPE html><html><body style="font:14px system-ui;color:#666;padding:12px">Stopped.</body></html>';
    },
    evaluate(code: string) {
      frame.contentWindow?.postMessage({ __tn: token, evalCode: code }, '*');
    },
  };
}

/** Console panel UI. */
export function consoleView(o: { onEval?: (code: string) => void; height?: string } = {}) {
  injectStyle(
    'dv-console',
    `.dv-console{display:flex;flex-direction:column;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface);overflow:hidden;min-height:0}
.dv-console-bar{display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid var(--border);background:var(--surface-2);font-size:12.5px;font-weight:600;color:var(--text-2)}
.dv-console-bar .sp{flex:1}
.dv-console-log{overflow:auto;font-family:var(--mono);font-size:12.5px;line-height:1.5;flex:1;min-height:60px}
.dv-console-log div{padding:3px 10px;border-bottom:1px solid var(--border);white-space:pre-wrap;word-break:break-word}
.dv-console-log .warn{background:var(--warning-soft);color:var(--warning)}
.dv-console-log .error{background:var(--danger-soft);color:var(--danger)}
.dv-console-log .info{color:var(--info)}
.dv-console-log .debug{color:var(--text-3)}
.dv-console-log .result{color:var(--accent)}
.dv-console-log .result::before{content:'← ';opacity:.6}
.dv-console-log .system{color:var(--text-3);font-style:italic;font-family:var(--font)}
.dv-console-in{display:flex;border-top:1px solid var(--border)}
.dv-console-in span{padding:6px 0 6px 10px;color:var(--accent);font-family:var(--mono);font-size:13px}
.dv-console-in input{flex:1;border:0;background:transparent;font-family:var(--mono);font-size:12.5px;padding:6px 8px;color:var(--text);outline:none}`,
  );
  const log = h('div', { class: 'dv-console-log', role: 'log', 'aria-live': 'polite' });
  const count = h('span', { class: 'tk-badge' }, '0');
  let n = 0;
  const clearBtn = button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => clear() });
  const inp = h('input', { placeholder: 'Type an expression and press Enter', spellcheck: false, 'aria-label': 'Console input' });
  const history: string[] = [];
  let hi = 0;
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && inp.value.trim()) {
      add({ type: 'system', text: '> ' + inp.value });
      o.onEval?.(inp.value);
      history.push(inp.value);
      hi = history.length;
      inp.value = '';
    } else if (e.key === 'ArrowUp' && hi > 0) {
      inp.value = history[--hi];
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      inp.value = hi < history.length - 1 ? history[++hi] : ((hi = history.length), '');
      e.preventDefault();
    }
  });
  const el = h(
    'div',
    { class: 'dv-console', style: o.height ? `height:${o.height}` : undefined },
    h('div', { class: 'dv-console-bar' }, 'Console', count, h('span', { class: 'sp' }), clearBtn),
    log,
    o.onEval ? h('div', { class: 'dv-console-in' }, h('span', null, '›'), inp) : null,
  );
  function add(e: LogEntry) {
    if (n >= 1000) {
      log.firstElementChild?.remove();
    }
    n++;
    count.textContent = String(n);
    log.append(h('div', { class: e.type }, e.text || (e.type === 'log' ? '' : e.type)));
    log.scrollTop = log.scrollHeight;
  }
  function clear() {
    n = 0;
    count.textContent = '0';
    setChildren(log);
  }
  return { el, add, clear, get count() { return n; } };
}
