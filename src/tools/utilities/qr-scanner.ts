/** QR code scanner: images, screenshots, clipboard paste or live camera (jsQR). */
import type { ToolMount } from '../types';
import { h, stack, panel, button, dropzone, setChildren, notice, kv, copyButton, loadImage, toast, select, badge } from '../../lib/ui';
import { injectStyle } from './_kit';

injectStyle(
  'qrscan',
  `
.ub-scanimg{position:relative;display:inline-block;max-width:100%}
.ub-scanimg canvas{max-width:100%;height:auto;border-radius:10px;display:block}
.ub-video{position:relative;border-radius:var(--radius);overflow:hidden;background:#000;max-width:560px;margin:0 auto;width:100%}
.ub-video video{width:100%;display:block}
.ub-video .ub-frame{position:absolute;inset:14%;border:3px solid rgba(255,255,255,.85);border-radius:18px;box-shadow:0 0 0 9999px rgba(0,0,0,.35)}
.ub-decoded{font-family:var(--mono);font-size:.95rem;background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:12px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:260px;overflow:auto}
`,
);

type JsQR = typeof import('jsqr').default;
let jsqrP: Promise<JsQR> | null = null;
const getJsQR = () => (jsqrP ??= import('jsqr').then((m) => (m.default ?? (m as any)) as JsQR));

/** Try to decode a canvas at a few scales. */
async function decodeCanvas(src: HTMLCanvasElement) {
  const jsQR = await getJsQR();
  const tries = [1, 0.5, 0.75, 1.5, 0.25];
  for (const s of tries) {
    const w = Math.round(src.width * s);
    const hh = Math.round(src.height * s);
    if (w < 40 || hh < 40 || w * hh > 9e6) continue;
    let c = src;
    if (s !== 1) {
      c = document.createElement('canvas');
      c.width = w;
      c.height = hh;
      const g = c.getContext('2d')!;
      g.imageSmoothingEnabled = s < 1;
      g.drawImage(src, 0, 0, w, hh);
    }
    const data = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, hh);
    const r = jsQR(data.data, w, hh, { inversionAttempts: 'attemptBoth' });
    if (r && r.data !== undefined) {
      const loc = r.location;
      const k = 1 / s;
      const pts = [loc.topLeftCorner, loc.topRightCorner, loc.bottomRightCorner, loc.bottomLeftCorner].map((p) => ({ x: p.x * k, y: p.y * k }));
      return { text: r.data, bytes: r.binaryData, pts, version: r.version };
    }
  }
  return null;
}

function unesc(s: string) {
  return s.replace(/\\([\\;,:"])/g, '$1');
}
/** Describe the decoded content in a friendly way. */
export function describe(text: string): { kind: string; pairs: [string, string][]; link?: string } {
  const t = text.trim();
  if (/^WIFI:/i.test(t)) {
    const get = (k: string) => {
      const m = new RegExp(`(?:^WIFI:|;)${k}:((?:\\\\.|[^;])*)`, 'i').exec(t);
      return m ? unesc(m[1]) : '';
    };
    return { kind: 'Wi-Fi network', pairs: [['Network (SSID)', get('S')], ['Password', get('P') || '(none)'], ['Security', get('T') || 'nopass'], ['Hidden', /;H:true/i.test(t) ? 'Yes' : 'No']] };
  }
  if (/^BEGIN:VCARD/i.test(t)) {
    const pairs: [string, string][] = [];
    for (const line of t.split(/\r?\n/)) {
      const m = /^([A-Z-]+)(?:;[^:]*)?:(.*)$/i.exec(line);
      if (!m) continue;
      const key = m[1].toUpperCase();
      const val = m[2].replace(/\\n/g, ' ').replace(/\\([,;\\])/g, '$1');
      const label: Record<string, string> = { FN: 'Name', ORG: 'Company', TITLE: 'Title', TEL: 'Phone', EMAIL: 'Email', URL: 'Website', ADR: 'Address', NOTE: 'Note' };
      if (label[key]) pairs.push([label[key], key === 'ADR' ? val.split(';').filter(Boolean).join(', ') : val]);
    }
    return { kind: 'Contact (vCard)', pairs };
  }
  if (/^MECARD:/i.test(t)) return { kind: 'Contact (MeCard)', pairs: t.slice(7).split(';').filter(Boolean).map((p) => [p.split(':')[0], p.split(':').slice(1).join(':')] as [string, string]) };
  if (/^mailto:/i.test(t)) {
    const u = new URL(t);
    return { kind: 'Email', pairs: [['To', decodeURIComponent(u.pathname)], ['Subject', u.searchParams.get('subject') ?? ''], ['Message', u.searchParams.get('body') ?? '']], link: t };
  }
  if (/^tel:/i.test(t)) return { kind: 'Phone number', pairs: [['Number', t.slice(4)]], link: t };
  if (/^(SMSTO|sms):/i.test(t)) {
    const [, num, ...msg] = t.split(':');
    return { kind: 'Text message', pairs: [['Number', num], ['Message', msg.join(':')]] };
  }
  if (/^geo:/i.test(t)) return { kind: 'Location', pairs: [['Coordinates', t.slice(4)]] };
  if (/^upi:\/\//i.test(t)) {
    try {
      const u = new URL(t);
      return { kind: 'UPI payment', pairs: [['Payee', u.searchParams.get('pn') ?? ''], ['UPI ID', u.searchParams.get('pa') ?? ''], ['Amount', u.searchParams.get('am') ?? '(any)'], ['Note', u.searchParams.get('tn') ?? '']] };
    } catch {
      /* fall through */
    }
  }
  if (/^https?:\/\//i.test(t)) {
    try {
      const u = new URL(t);
      return { kind: 'Web link', pairs: [['Domain', u.hostname], ['Secure (HTTPS)', u.protocol === 'https:' ? 'Yes' : 'No']], link: u.toString() };
    } catch {
      /* fall through */
    }
  }
  if (/^otpauth:\/\//i.test(t)) return { kind: '2FA secret (otpauth)', pairs: [['Note', 'Keep this private: it can generate your login codes.']] };
  return { kind: 'Text', pairs: [['Characters', String(t.length)]] };
}

const mount: ToolMount = (root, ctx) => {
  const out = h('div', { class: 'tk-col' });
  const camBox = h('div', { class: 'tk-col' });
  let stream: MediaStream | null = null;
  let scanTimer: ReturnType<typeof setTimeout> | undefined;
  const history: string[] = [];

  function showResult(text: string, source: string, imgCanvas?: HTMLCanvasElement) {
    const d = describe(text);
    if (!history.includes(text)) history.unshift(text);
    const actions: HTMLElement[] = [copyButton(() => text, 'Copy text')];
    if (d.link)
      actions.push(
        h(
          'a',
          { class: 'tk-btn sm primary', href: d.link, target: '_blank', rel: 'noopener noreferrer nofollow' },
          d.kind === 'Web link' ? 'Open link' : d.kind === 'Email' ? 'Write email' : 'Call',
        ),
      );
    const wifiPass = d.kind === 'Wi-Fi network' ? d.pairs.find((p) => p[0] === 'Password')?.[1] : undefined;
    if (wifiPass && wifiPass !== '(none)') actions.push(copyButton(() => wifiPass, 'Copy password'));
    setChildren(
      out,
      panel(
        { title: 'QR code found', actions },
        h('div', { class: 'tk-row' }, badge(d.kind, 'ok'), h('span', { class: 'tk-hint' }, `from ${source}`)),
        h('div', { class: 'ub-decoded' }, text),
        d.pairs.length ? kv(d.pairs) : null,
        d.link && d.kind === 'Web link' ? h('div', { class: 'tk-hint' }, 'Check the address before opening links from QR codes you don’t trust.') : null,
        imgCanvas ? h('div', { class: 'ub-scanimg' }, imgCanvas) : null,
      ),
      history.length > 1
        ? panel(
            'Earlier scans this session',
            h(
              'div',
              { class: 'tk-col', style: 'gap:6px' },
              history.slice(1, 10).map((t) => h('div', { class: 'tk-row', style: 'justify-content:space-between' }, h('span', { class: 'tk-mono', style: 'font-size:.82rem;overflow-wrap:anywhere;flex:1' }, t.slice(0, 200)), copyButton(() => t))),
            ),
          )
        : null,
    );
  }

  async function handleImage(file: File | Blob, name: string) {
    setChildren(out, notice('Reading image…', 'info'));
    try {
      const img = await loadImage(file);
      const max = 2000;
      const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * s));
      c.height = Math.max(1, Math.round(img.naturalHeight * s));
      const g = c.getContext('2d')!;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      const r = await decodeCanvas(c);
      URL.revokeObjectURL(img.src);
      if (!r) {
        setChildren(out, notice('No QR code was found in this image. Try a sharper or closer image, or crop around the code.', 'warn'));
        return;
      }
      // outline the code on a preview copy
      const prev = document.createElement('canvas');
      const ps = Math.min(1, 520 / Math.max(c.width, c.height));
      prev.width = Math.round(c.width * ps);
      prev.height = Math.round(c.height * ps);
      const pg = prev.getContext('2d')!;
      pg.drawImage(c, 0, 0, prev.width, prev.height);
      pg.strokeStyle = '#10b981';
      pg.lineWidth = 4;
      pg.beginPath();
      r.pts.forEach((p, i) => (i ? pg.lineTo(p.x * ps, p.y * ps) : pg.moveTo(p.x * ps, p.y * ps)));
      pg.closePath();
      pg.stroke();
      showResult(r.text, name, prev);
    } catch (e: any) {
      setChildren(out, notice(e?.message ?? 'Could not read this image.', 'error'));
    }
  }

  const drop = dropzone({
    accept: 'image/*',
    ctx,
    label: 'Drop an image with a QR code, or click to choose',
    hint: 'Screenshots work too: paste with Ctrl+V · Images never leave your device',
    onFiles: (files) => handleImage(files[0], files[0].name || 'pasted image'),
  });

  const pasteBtn = button('Paste from clipboard', {
    icon: 'clipboard-paste',
    onClick: async () => {
      try {
        const items = await navigator.clipboard.read();
        for (const it of items) {
          const type = it.types.find((t) => t.startsWith('image/'));
          if (type) return handleImage(await it.getType(type), 'clipboard');
        }
        toast('There is no image on the clipboard', 'error');
      } catch {
        toast('Press Ctrl+V (or Cmd+V) to paste the image instead', 'error', 3000);
      }
    },
  });

  function stopCamera() {
    clearTimeout(scanTimer);
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    setChildren(camBox);
    camBtn.hidden = false;
  }
  async function startCamera(deviceId?: string) {
    if (!navigator.mediaDevices?.getUserMedia) {
      setChildren(camBox, notice('Camera access is not available in this browser or page (it needs HTTPS).', 'error'));
      return;
    }
    stopCamera();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: 'environment' } }, audio: false });
    } catch (e: any) {
      setChildren(camBox, notice(e?.name === 'NotAllowedError' ? 'Camera permission was denied. Allow camera access in your browser to scan live.' : 'Could not open a camera on this device.', 'error'));
      return;
    }
    camBtn.hidden = true;
    const video = h('video', { playsInline: true, muted: true, autoplay: true }) as HTMLVideoElement;
    video.srcObject = stream;
    const status = h('div', { class: 'tk-hint', style: 'text-align:center' }, 'Point the camera at a QR code…');
    const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
    const camSel =
      devices.length > 1
        ? select(
            devices.map((d, i) => ({ value: d.deviceId, label: d.label || `Camera ${i + 1}` })),
            { value: stream.getVideoTracks()[0]?.getSettings().deviceId, onChange: (id) => startCamera(id) },
          )
        : null;
    setChildren(
      camBox,
      panel(
        { title: 'Camera', actions: [button('Stop camera', { size: 'sm', variant: 'danger', icon: 'square', onClick: stopCamera })] },
        camSel,
        h('div', { class: 'ub-video' }, video, h('div', { class: 'ub-frame' })),
        status,
      ),
    );
    const c = document.createElement('canvas');
    const loop = async () => {
      if (!stream) return;
      if (video.readyState >= 2 && video.videoWidth) {
        const s = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
        c.width = Math.round(video.videoWidth * s);
        c.height = Math.round(video.videoHeight * s);
        c.getContext('2d', { willReadFrequently: true })!.drawImage(video, 0, 0, c.width, c.height);
        const jsQR = await getJsQR();
        const data = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height);
        const r = jsQR(data.data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
        if (r && r.data) {
          try {
            navigator.vibrate?.(80);
          } catch {
            /* ignore */
          }
          showResult(r.data, 'camera');
          status.textContent = 'Found! Keep scanning or stop the camera.';
        }
      }
      scanTimer = setTimeout(loop, 180);
    };
    loop();
  }
  const camBtn = button('Scan with camera', { variant: 'primary', icon: 'camera', onClick: () => startCamera() });
  ctx.signal.addEventListener('abort', stopCamera);

  root.append(stack(drop, h('div', { class: 'tk-row' }, camBtn, pasteBtn), camBox, out));
  return stopCamera;
};

export default mount;
