/**
 * Webcam Test: preview, resolution and frame rate (reported + measured), capabilities, mirror, snapshot.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, button, notice, checkbox, select, kv, setChildren, icon, statGrid, downloadBlob, canvasToBlob } from '../../lib/ui';
import { deviceSelect, hasGetUserMedia, mediaError, stopStream, unsupportedNotice } from './_rec';
import { ensureStyle } from './_style';

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasGetUserMedia()) return void root.append(stack(unsupportedNotice('camera access (getUserMedia)')));
  let stream: MediaStream | null = null;
  const video = h('video', { muted: true, playsInline: true, autoplay: true, style: 'max-width:100%;max-height:60vh;display:block' }) as HTMLVideoElement;
  video.muted = true;
  const placeholder = h('div', { class: 'mx-center', style: 'color:#aaa;padding:60px 20px' }, icon('webcam'), h('div', null, 'Click "Test my camera" and allow access.'));
  const stage = h('div', { class: 'mx-stage' }, placeholder, video);
  video.hidden = true;
  const err = h('div');
  const dev = deviceSelect('videoinput', () => stream && void start());
  const res = select(
    [
      { value: 'auto', label: 'Camera default' },
      { value: '640x480', label: '640×480 (VGA)' },
      { value: '1280x720', label: '1280×720 (HD)' },
      { value: '1920x1080', label: '1920×1080 (Full HD)' },
      { value: '3840x2160', label: '3840×2160 (4K)' },
    ],
    { value: '1280x720', onChange: () => stream && void start() },
  );
  const mirror = checkbox('Mirror preview', { checked: true, onChange: () => (video.style.transform = mirror.input.checked ? 'scaleX(-1)' : '') });
  video.style.transform = 'scaleX(-1)';
  const stats = statGrid([
    { label: 'Resolution', value: '—' },
    { label: 'Reported frame rate', value: '—' },
    { label: 'Measured frame rate', value: '—' },
    { label: 'Aspect ratio', value: '—' },
  ]);
  const capsBox = h('div', { class: 'tk-hint' }, 'Shown after the test starts.');
  let fpsTimer: ReturnType<typeof setInterval> | undefined;
  let frames = 0;
  let measured = 0;
  let rvfcActive = false;

  function countFrames() {
    const rvfc = (video as any).requestVideoFrameCallback?.bind(video);
    if (!rvfc) return;
    rvfcActive = true;
    const cb = () => {
      if (!rvfcActive) return;
      frames++;
      rvfc(cb);
    };
    rvfc(cb);
  }
  function update() {
    const t = stream?.getVideoTracks()[0];
    if (!t) return;
    const s = t.getSettings();
    const w = video.videoWidth || s.width || 0;
    const hh = video.videoHeight || s.height || 0;
    const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
    const d = w && hh ? g(w, hh) : 1;
    stats.update([
      { label: 'Resolution', value: w ? `${w} × ${hh}` : '—', hint: w >= 3840 ? '4K' : w >= 1920 ? 'Full HD' : w >= 1280 ? 'HD' : w ? 'SD' : undefined },
      { label: 'Reported frame rate', value: s.frameRate ? `${Math.round(s.frameRate)} fps` : '—' },
      { label: 'Measured frame rate', value: measured ? `${measured.toFixed(1)} fps` : (video as any).requestVideoFrameCallback ? 'measuring…' : 'not available' },
      { label: 'Aspect ratio', value: w ? `${w / d}:${hh / d} (${(w / hh).toFixed(2)})` : '—' },
    ]);
  }
  async function start() {
    setChildren(err);
    stop();
    const [w, hh] = res.value === 'auto' ? [0, 0] : res.value.split('x').map(Number);
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: dev.value() ? { exact: dev.value() } : undefined, ...(w ? { width: { ideal: w }, height: { ideal: hh } } : {}) }, audio: false });
    } catch (e) {
      setChildren(err, notice(mediaError(e, 'camera'), 'error'));
      return;
    }
    void dev.refresh();
    video.srcObject = stream;
    video.hidden = false;
    placeholder.hidden = true;
    await video.play().catch(() => {});
    frames = 0;
    measured = 0;
    countFrames();
    let last = performance.now();
    fpsTimer = setInterval(() => {
      const now = performance.now();
      if (frames) measured = (frames * 1000) / (now - last);
      frames = 0;
      last = now;
      update();
    }, 1000);
    const t = stream.getVideoTracks()[0];
    const caps: any = t.getCapabilities?.() ?? null;
    const s: any = t.getSettings();
    const fmtRange = (r: any) => (r && typeof r === 'object' && 'max' in r ? `${Math.round(r.min ?? 0)} – ${Math.round(r.max)}` : r === undefined ? '—' : Array.isArray(r) ? r.join(', ') || '—' : String(r));
    const pairs: [string, string][] = [
      ['Camera', t.label || '—'],
      ['Facing', s.facingMode ?? '—'],
    ];
    if (caps) {
      pairs.push(['Width range', fmtRange(caps.width)], ['Height range', fmtRange(caps.height)], ['Frame rate range', fmtRange(caps.frameRate)]);
      for (const k of ['zoom', 'focusMode', 'exposureMode', 'whiteBalanceMode', 'torch', 'brightness', 'contrast', 'saturation', 'sharpness', 'resizeMode']) if (k in caps) pairs.push([k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()), fmtRange(caps[k])]);
    } else pairs.push(['Capabilities', 'Not reported by this browser']);
    setChildren(capsBox, kv(pairs));
    capsBox.className = '';
    video.onresize = update;
    update();
    sync();
  }
  function stop() {
    clearInterval(fpsTimer);
    rvfcActive = false;
    stopStream(stream);
    stream = null;
    video.srcObject = null;
    video.hidden = true;
    placeholder.hidden = false;
    sync();
  }
  ctx.signal.addEventListener('abort', stop);
  const startBtn = button('Test my camera', { variant: 'primary', size: 'lg', icon: 'webcam', onClick: () => (stream ? stop() : void start()) });
  const snapBtn = button('Snapshot', {
    icon: 'camera',
    onClick: async () => {
      if (!stream || !video.videoWidth) return;
      const c = h('canvas', { width: video.videoWidth, height: video.videoHeight });
      c.getContext('2d')!.drawImage(video, 0, 0);
      downloadBlob(await canvasToBlob(c), `webcam-test-${video.videoWidth}x${video.videoHeight}.png`);
    },
  });
  const fsBtn = button('Fullscreen', { icon: 'fullscreen', onClick: () => void stage.requestFullscreen?.().catch(() => {}) });
  const sync = () => {
    setChildren(startBtn, icon(stream ? 'square' : 'webcam'), h('span', null, stream ? 'Stop camera' : 'Test my camera'));
    snapBtn.disabled = fsBtn.disabled = !stream;
  };
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side', style: 'grid-template-columns:minmax(0,1fr) minmax(260px,360px)' },
        panel(null, stage, h('div', { class: 'tk-row', style: 'margin-top:12px' }, startBtn, snapBtn, fsBtn), err, h('div', { style: 'margin-top:12px' }, stats)),
        h('div', { class: 'tk-col' }, panel('Camera', h('div', { class: 'tk-col' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Device'), dev.el), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Requested resolution'), res), mirror)), panel('Capabilities', capsBox)),
      ),
      notice('The video stays on your device. Nothing is recorded or uploaded.', 'info'),
    ),
  );
  sync();
};
export default mount;
