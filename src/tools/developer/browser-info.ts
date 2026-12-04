// Browser info: screen, viewport, hardware, network, locale and supported web features.
import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, badge, copyText, toast, button, downloadText, input, debounce } from '../../lib/ui';
import { ensureStyles, injectStyle, copyRows } from './_dev';

type Row = [string, string, string?];

function mq(q: string) {
  try {
    return matchMedia(q).matches;
  } catch {
    return false;
  }
}

function webglInfo(): { renderer: string; vendor: string; webgl2: boolean } {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return { renderer: 'Not available', vendor: '', webgl2: false };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const vendor = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    const webgl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { renderer: String(renderer), vendor: String(vendor), webgl2 };
  } catch {
    return { renderer: 'Not available', vendor: '', webgl2: false };
  }
}

function features(): [string, boolean, string][] {
  const w = window as any;
  const n = navigator as any;
  const cssOk = (p: string) => {
    try {
      return CSS.supports(p);
    } catch {
      return false;
    }
  };
  const canvas = document.createElement('canvas');
  const enc = (t: string) => {
    try {
      return canvas.toDataURL(t).startsWith(`data:${t}`);
    } catch {
      return false;
    }
  };
  return [
    ['WebAssembly', typeof w.WebAssembly === 'object', 'Run compiled code at near-native speed'],
    ['WebGL 2', !!document.createElement('canvas').getContext('webgl2'), '3D graphics'],
    ['WebGPU', !!n.gpu, 'Modern GPU compute and graphics'],
    ['Service Workers', 'serviceWorker' in n, 'Offline support and PWAs'],
    ['Web Workers', typeof w.Worker === 'function', 'Background threads'],
    ['SharedArrayBuffer', typeof w.SharedArrayBuffer === 'function' && w.crossOriginIsolated, 'Needs cross-origin isolation'],
    ['WebSocket', typeof w.WebSocket === 'function', 'Real-time connections'],
    ['WebRTC', typeof w.RTCPeerConnection === 'function', 'Video calls and peer-to-peer'],
    ['WebTransport', typeof w.WebTransport === 'function', 'HTTP/3 streams'],
    ['IndexedDB', !!w.indexedDB, 'Client-side database'],
    ['Local storage', (() => { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return true; } catch { return false; } })(), 'Key/value storage'],
    ['Cookies enabled', n.cookieEnabled, ''],
    ['Notifications', 'Notification' in w, 'System notifications'],
    ['Push API', 'PushManager' in w, 'Push messages'],
    ['Geolocation', 'geolocation' in n, 'Location (asks permission)'],
    ['Clipboard API', !!n.clipboard, 'Copy and paste'],
    ['Web Share', typeof n.share === 'function', 'Native share sheet'],
    ['Web Bluetooth', !!n.bluetooth, 'Bluetooth devices'],
    ['WebUSB', !!n.usb, 'USB devices'],
    ['Web Serial', !!n.serial, 'Serial ports'],
    ['WebHID', !!n.hid, 'Human interface devices'],
    ['Web MIDI', typeof n.requestMIDIAccess === 'function', 'Musical instruments'],
    ['Gamepad API', typeof n.getGamepads === 'function', 'Game controllers'],
    ['Speech synthesis', 'speechSynthesis' in w, 'Text to speech'],
    ['Speech recognition', !!(w.SpeechRecognition || w.webkitSpeechRecognition), 'Voice input'],
    ['Media devices', !!n.mediaDevices?.getUserMedia, 'Camera and microphone'],
    ['Screen capture', !!n.mediaDevices?.getDisplayMedia, 'Share your screen'],
    ['MediaRecorder', typeof w.MediaRecorder === 'function', 'Record audio and video'],
    ['WebCodecs', typeof w.VideoEncoder === 'function', 'Low-level video encoding'],
    ['Picture-in-Picture', 'pictureInPictureEnabled' in document, 'Floating video'],
    ['Fullscreen', !!document.fullscreenEnabled, ''],
    ['Wake Lock', 'wakeLock' in n, 'Keep the screen on'],
    ['Vibration', typeof n.vibrate === 'function', ''],
    ['Battery status', typeof n.getBattery === 'function', ''],
    ['File System Access', typeof w.showOpenFilePicker === 'function', 'Open and save local files'],
    ['Payment Request', typeof w.PaymentRequest === 'function', 'Browser checkout'],
    ['WebAuthn / passkeys', !!w.PublicKeyCredential, 'Passwordless login'],
    ['EyeDropper', typeof w.EyeDropper === 'function', 'Pick colours from the screen'],
    ['Compression Streams', typeof w.CompressionStream === 'function', 'gzip in the browser'],
    ['View Transitions', typeof (document as any).startViewTransition === 'function', 'Animated page transitions'],
    ['Popover API', typeof (HTMLElement.prototype as any).showPopover === 'function', ''],
    ['CSS :has()', cssOk('selector(:has(a))'), ''],
    ['CSS container queries', cssOk('container-type: inline-size'), ''],
    ['CSS subgrid', cssOk('grid-template-columns: subgrid'), ''],
    ['CSS nesting', cssOk('selector(&)'), ''],
    ['WebP encoding', enc('image/webp'), 'canvas.toBlob WebP'],
    ['AVIF encoding', enc('image/avif'), 'canvas.toBlob AVIF'],
  ];
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles();
  injectStyle('dv-feat', `.dv-feat{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px}.dv-feat div{display:flex;gap:8px;align-items:center;padding:6px 10px;border:1px solid var(--border);border-radius:8px;font-size:13px}.dv-feat .y{color:var(--success);font-weight:700}.dv-feat .n{color:var(--text-3);font-weight:700}`);
  const sections = h('div', { class: 'tk-col' });
  const featBox = h('div');
  const featSearch = input({ placeholder: 'Filter features', attrs: { type: 'search', 'aria-label': 'Filter features' } });
  let report: Record<string, Row[]> = {};
  let featList: [string, boolean, string][] = [];

  async function collect() {
    const n = navigator as any;
    const gl = webglInfo();
    const conn = n.connection;
    let storage = '';
    try {
      const est = await n.storage?.estimate?.();
      if (est) storage = `${(est.usage / 1048576).toFixed(1)} MB used of ~${(est.quota / 1073741824).toFixed(1)} GB available`;
    } catch {
      /* ignore */
    }
    const tz = Intl.DateTimeFormat().resolvedOptions();
    report = {
      Browser: [
        ['User agent', navigator.userAgent],
        ['Languages', (navigator.languages ?? [navigator.language]).join(', ')],
        ['Platform', n.userAgentData?.platform ?? navigator.platform ?? ''],
        ['Online', navigator.onLine ? 'Yes' : 'No'],
        ['Cookies enabled', navigator.cookieEnabled ? 'Yes' : 'No'],
        ['Do Not Track', n.doNotTrack === '1' ? 'On' : 'Off / not set'],
        ['Global Privacy Control', n.globalPrivacyControl ? 'On' : 'Off / not supported'],
        ['PDF viewer built in', n.pdfViewerEnabled ? 'Yes' : 'No'],
        ['Storage', storage],
      ],
      'Screen & display': [
        ['Screen resolution', `${screen.width} × ${screen.height}`],
        ['Available screen', `${screen.availWidth} × ${screen.availHeight}`],
        ['Viewport (window)', `${innerWidth} × ${innerHeight}`, 'Updates when you resize'],
        ['Device pixel ratio', String(devicePixelRatio), `Physical pixels: ${Math.round(screen.width * devicePixelRatio)} × ${Math.round(screen.height * devicePixelRatio)}`],
        ['Colour depth', `${screen.colorDepth}-bit`],
        ['Orientation', (screen.orientation?.type ?? '').replace('-', ' ')],
        ['Colour gamut', mq('(color-gamut: rec2020)') ? 'Rec. 2020' : mq('(color-gamut: p3)') ? 'Display P3 (wide)' : 'sRGB'],
        ['HDR', mq('(dynamic-range: high)') ? 'Yes' : 'No'],
        ['Colour scheme preference', mq('(prefers-color-scheme: dark)') ? 'Dark' : 'Light'],
        ['Reduced motion', mq('(prefers-reduced-motion: reduce)') ? 'Requested' : 'No preference'],
        ['Contrast preference', mq('(prefers-contrast: more)') ? 'More' : 'No preference'],
        ['Pointer', mq('(pointer: coarse)') ? 'Coarse (touch)' : mq('(pointer: fine)') ? 'Fine (mouse)' : 'None'],
        ['Hover', mq('(hover: hover)') ? 'Supported' : 'Not supported'],
        ['Touch points', String(navigator.maxTouchPoints ?? 0)],
      ],
      Hardware: [
        ['CPU cores (logical)', String(navigator.hardwareConcurrency ?? 'Unknown')],
        ['Memory (approx.)', n.deviceMemory ? `${n.deviceMemory} GB or more` : 'Not reported'],
        ['GPU', gl.renderer],
        ['GPU vendor', gl.vendor],
        ['WebGL 2', gl.webgl2 ? 'Yes' : 'No'],
      ],
      Network: [
        ['Connection type', conn?.type ?? 'Not reported'],
        ['Effective type', conn?.effectiveType ?? 'Not reported'],
        ['Downlink (estimate)', conn?.downlink ? `${conn.downlink} Mbit/s` : 'Not reported'],
        ['Round-trip time', conn?.rtt !== undefined ? `${conn.rtt} ms` : 'Not reported'],
        ['Data saver', conn?.saveData ? 'On' : 'Off / not reported'],
        ['Page protocol', location.protocol.replace(':', '')],
      ],
      'Time & locale': [
        ['Time zone', tz.timeZone],
        ['UTC offset', (() => { const o = -new Date().getTimezoneOffset(); return `UTC${o >= 0 ? '+' : '-'}${String(Math.floor(Math.abs(o) / 60)).padStart(2, '0')}:${String(Math.abs(o) % 60).padStart(2, '0')}`; })()],
        ['Locale', tz.locale],
        ['Calendar / numbering', `${tz.calendar} / ${tz.numberingSystem}`],
        ['Local time', new Date().toLocaleString()],
        ['Number format', (1234567.891).toLocaleString()],
      ],
    };
    setChildren(sections, Object.entries(report).map(([title, rows]) => panel(title, copyRows(rows))));
    featList = features();
    renderFeatures();
  }
  function renderFeatures() {
    const q = featSearch.value.trim().toLowerCase();
    const list = featList.filter(([n, , d]) => !q || `${n} ${d}`.toLowerCase().includes(q));
    const yes = featList.filter(([, ok]) => ok).length;
    setChildren(
      featBox,
      h('div', { class: 'dv-flex', style: 'margin-bottom:10px' }, badge(`${yes} of ${featList.length} supported`, 'ok')),
      h('div', { class: 'dv-feat' }, list.map(([name, ok, desc]) => h('div', { title: desc }, h('span', { class: ok ? 'y' : 'n' }, ok ? '✓' : '✗'), h('span', null, name)))),
    );
  }
  featSearch.addEventListener('input', debounce(renderFeatures, 60));
  const asText = () =>
    Object.entries(report)
      .map(([t, rows]) => `## ${t}\n` + rows.map(([k, v]) => `${k}: ${v}`).join('\n'))
      .join('\n\n') + '\n\n## Features\n' + featList.map(([n, ok]) => `${ok ? '[x]' : '[ ]'} ${n}`).join('\n');
  const onResize = debounce(() => void collect(), 200);
  addEventListener('resize', onResize);
  ctx.signal.addEventListener('abort', () => removeEventListener('resize', onResize));
  root.append(
    stack(
      h(
        'div',
        { class: 'dv-flex' },
        button('Copy report', { icon: 'copy', onClick: async () => { await copyText(asText()); toast('Report copied'); } }),
        button('Download report', { icon: 'download', onClick: () => downloadText(asText(), 'browser-info.txt') }),
        h('span', { class: 'tk-hint' }, 'Everything is read locally. Share the report with support teams to help them debug.'),
      ),
      sections,
      panel({ title: 'Supported features', actions: [featSearch] }, featBox),
    ),
  );
  void collect();
};

export default mount;
