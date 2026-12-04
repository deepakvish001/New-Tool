/**
 * Webcam Photo: countdown, mirror, filters, burst, flash; gallery with PNG/JPG download and ZIP.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, button, notice, checkbox, select, segmented, setChildren, icon, persisted, sleep, downloadBlob, downloadZip, canvasToBlob, busy } from '../../lib/ui';
import { deviceSelect, hasGetUserMedia, mediaError, stopStream, unsupportedNotice } from './_rec';
import { ensureStyle } from './_style';

const FILTERS: { id: string; label: string; css: string }[] = [
  { id: 'none', label: 'Normal', css: 'none' },
  { id: 'bw', label: 'B&W', css: 'grayscale(1)' },
  { id: 'noir', label: 'Noir', css: 'grayscale(1) contrast(1.5) brightness(.95)' },
  { id: 'sepia', label: 'Sepia', css: 'sepia(1)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(.45) contrast(1.1) saturate(.85) brightness(1.05)' },
  { id: 'warm', label: 'Warm', css: 'sepia(.25) saturate(1.35) hue-rotate(-8deg)' },
  { id: 'cool', label: 'Cool', css: 'saturate(1.1) hue-rotate(18deg) brightness(1.03)' },
  { id: 'vivid', label: 'Vivid', css: 'saturate(1.7) contrast(1.15)' },
  { id: 'fade', label: 'Faded', css: 'contrast(.85) saturate(.7) brightness(1.1)' },
  { id: 'invert', label: 'Invert', css: 'invert(1)' },
];
const canvasFilter = (() => {
  try {
    const g = document.createElement('canvas').getContext('2d') as any;
    if (!g || !('filter' in g)) return false;
    g.filter = 'grayscale(1)';
    return g.filter === 'grayscale(1)';
  } catch {
    return false;
  }
})();

/** Pixel fallback for browsers without canvas filters (grayscale, sepia, invert only). */
function pixelFilter(c: HTMLCanvasElement, id: string) {
  const g = c.getContext('2d')!;
  const d = g.getImageData(0, 0, c.width, c.height);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i],
      gg = p[i + 1],
      b = p[i + 2];
    if (id === 'invert') {
      p[i] = 255 - r;
      p[i + 1] = 255 - gg;
      p[i + 2] = 255 - b;
    } else if (id === 'sepia' || id === 'vintage' || id === 'warm') {
      p[i] = Math.min(255, r * 0.393 + gg * 0.769 + b * 0.189);
      p[i + 1] = Math.min(255, r * 0.349 + gg * 0.686 + b * 0.168);
      p[i + 2] = Math.min(255, r * 0.272 + gg * 0.534 + b * 0.131);
    } else if (id === 'bw' || id === 'noir') {
      const y = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
      p[i] = p[i + 1] = p[i + 2] = y;
    }
  }
  g.putImageData(d, 0, 0);
}

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasGetUserMedia()) return void root.append(stack(unsupportedNotice('camera access (getUserMedia)')));
  const store = persisted('media-photo', { mirror: true, filter: 'none', timer: '0', burst: '1', format: 'jpeg', res: 'hd' });
  const st = store.get();
  let filter = st.filter;
  let stream: MediaStream | null = null;
  const shots: { blob: Blob; url: string; name: string }[] = [];
  ctx.signal.addEventListener('abort', () => {
    stopStream(stream);
    shots.forEach((s) => URL.revokeObjectURL(s.url));
  });

  const video = h('video', { muted: true, playsInline: true, autoplay: true, style: 'max-width:100%;max-height:60vh;display:block' }) as HTMLVideoElement;
  video.muted = true;
  const flash = h('div', { class: 'mx-flash' });
  const count = h('div', { class: 'mx-count', hidden: true });
  const placeholder = h('div', { class: 'mx-center', style: 'color:#aaa;padding:60px 20px' }, icon('camera'), h('div', null, 'Click "Turn on camera" and allow access.'));
  const stage = h('div', { class: 'mx-stage' }, placeholder, video, count, flash);
  video.hidden = true;
  const err = h('div');
  const camDev = deviceSelect('videoinput', () => stream && void open());
  const resSel = select(
    [
      { value: 'vga', label: 'Standard (640×480)' },
      { value: 'hd', label: 'HD (1280×720)' },
      { value: 'fhd', label: 'Full HD (1920×1080)' },
      { value: 'max', label: 'Highest available' },
    ],
    { value: st.res, onChange: () => { save(); if (stream) void open(); } },
  );
  const mirror = checkbox('Mirror (like a mirror selfie)', { checked: st.mirror, onChange: () => { save(); applyPreview(); } });
  const timerSel = segmented(
    [
      { value: '0', label: 'Off' },
      { value: '3', label: '3 s' },
      { value: '5', label: '5 s' },
      { value: '10', label: '10 s' },
    ],
    { value: st.timer, onChange: () => save() },
  );
  const burstSel = segmented(
    [
      { value: '1', label: '1 photo' },
      { value: '3', label: '3' },
      { value: '5', label: '5' },
      { value: '10', label: '10' },
    ],
    { value: st.burst, onChange: () => save() },
  );
  const fmtSel = segmented(
    [
      { value: 'jpeg', label: 'JPG' },
      { value: 'png', label: 'PNG' },
    ],
    { value: st.format, onChange: () => save() },
  );
  const save = () => store.set({ mirror: mirror.input.checked, filter, timer: timerSel.value, burst: burstSel.value, format: fmtSel.value, res: resSel.value });
  const filterPills = h(
    'div',
    { class: 'mx-pills' },
    FILTERS.filter((f) => canvasFilter || ['none', 'bw', 'sepia', 'invert'].includes(f.id)).map((f) =>
      h('button', { type: 'button', dataset: { id: f.id }, 'aria-pressed': String(f.id === filter), onClick: () => { filter = f.id; save(); applyPreview(); } }, f.label),
    ),
  );
  function applyPreview() {
    video.style.transform = mirror.input.checked ? 'scaleX(-1)' : '';
    video.style.filter = FILTERS.find((f) => f.id === filter)?.css ?? 'none';
    filterPills.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === filter)));
  }
  applyPreview();

  async function open() {
    setChildren(err);
    stopStream(stream);
    const r = resSel.value;
    const size = r === 'vga' ? [640, 480] : r === 'hd' ? [1280, 720] : r === 'fhd' ? [1920, 1080] : [4096, 2160];
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: camDev.value() ? { exact: camDev.value() } : undefined, width: { ideal: size[0] }, height: { ideal: size[1] } }, audio: false });
    } catch (e) {
      stream = null;
      setChildren(err, notice(mediaError(e, 'camera'), 'error'));
      sync();
      return false;
    }
    void camDev.refresh();
    video.srcObject = stream;
    video.hidden = false;
    placeholder.hidden = true;
    await video.play().catch(() => {});
    sync();
    return true;
  }
  function close() {
    stopStream(stream);
    stream = null;
    video.srcObject = null;
    video.hidden = true;
    placeholder.hidden = false;
    sync();
  }
  function capture(): Promise<Blob> {
    const w = video.videoWidth;
    const hh = video.videoHeight;
    const c = h('canvas', { width: w, height: hh });
    const g = c.getContext('2d')!;
    const f = FILTERS.find((x) => x.id === filter)!;
    if (canvasFilter && f.css !== 'none') (g as any).filter = f.css;
    if (mirror.input.checked) {
      g.translate(w, 0);
      g.scale(-1, 1);
    }
    g.drawImage(video, 0, 0, w, hh);
    if (!canvasFilter && f.id !== 'none') pixelFilter(c, f.id);
    const fmt = fmtSel.value === 'png' ? 'image/png' : 'image/jpeg';
    return canvasToBlob(c, fmt, 0.92);
  }
  let busyShoot = false;
  async function shoot() {
    if (busyShoot) return;
    if (!stream && !(await open())) return;
    busyShoot = true;
    sync();
    try {
      for (let i = Number(timerSel.value); i > 0; i--) {
        count.hidden = false;
        count.textContent = String(i);
        await sleep(1000);
        if (!stream) return;
      }
      count.hidden = true;
      const n = Number(burstSel.value);
      for (let k = 0; k < n; k++) {
        flash.classList.add('on');
        const blob = await capture();
        setTimeout(() => flash.classList.remove('on'), 60);
        addShot(blob);
        if (k < n - 1) await sleep(450);
      }
    } finally {
      count.hidden = true;
      busyShoot = false;
      sync();
    }
  }
  const gallery = h('div', { class: 'mx-grid-frames' });
  const galleryEmpty = h('div', { class: 'tk-hint' }, 'Photos you take appear here.');
  function addShot(blob: Blob) {
    const d = new Date();
    const ext = blob.type === 'image/png' ? 'png' : 'jpg';
    const name = `photo-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}-${shots.length + 1}.${ext}`;
    const url = URL.createObjectURL(blob);
    const shot = { blob, url, name };
    shots.push(shot);
    const card = h(
      'div',
      { class: 'mx-frame' },
      h('img', { src: url, alt: name, style: 'aspect-ratio:auto' }),
      h(
        'div',
        null,
        h('span', null, `#${shots.length}`),
        h('span', { class: 'tk-row', style: 'gap:2px' },
          button('', { size: 'sm', variant: 'ghost', icon: 'download', title: 'Download', onClick: () => downloadBlob(blob, name) }),
          button('', { size: 'sm', variant: 'ghost', icon: 'trash', title: 'Delete', onClick: () => { card.remove(); URL.revokeObjectURL(url); shots.splice(shots.indexOf(shot), 1); syncGallery(); } }),
        ),
      ),
    );
    gallery.prepend(card);
    syncGallery();
  }
  const zipBtn = button('Download all (ZIP)', { size: 'sm', icon: 'file-archive', onClick: () => busy(zipBtn, () => downloadZip(shots.map((s) => ({ name: s.name, data: s.blob })), 'webcam-photos.zip')) });
  const syncGallery = () => {
    galleryEmpty.hidden = shots.length > 0;
    zipBtn.hidden = shots.length < 2;
  };
  syncGallery();
  const camBtn = button('Turn on camera', { icon: 'camera', onClick: () => (stream ? close() : void open()) });
  const shootBtn = button('Take photo', { variant: 'primary', size: 'lg', icon: 'camera', onClick: () => void shoot() });
  function sync() {
    setChildren(camBtn, icon('camera'), h('span', null, stream ? 'Turn off camera' : 'Turn on camera'));
    shootBtn.disabled = busyShoot;
  }
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t && /INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName)) return;
    if (e.code === 'Space' && stream) {
      e.preventDefault();
      void shoot();
    }
  };
  document.addEventListener('keydown', onKey);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', onKey));

  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side', style: 'grid-template-columns:minmax(0,1fr) minmax(260px,340px)' },
        panel(null, stage, h('div', { class: 'tk-row between', style: 'margin-top:12px' }, h('div', { class: 'mx-transport' }, shootBtn, camBtn), h('span', { class: 'mx-sub' }, 'Space = take photo')), h('div', { style: 'margin-top:12px' }, filterPills), err),
        panel(
          'Settings',
          h(
            'div',
            { class: 'tk-col' },
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Camera'), camDev.el),
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Resolution'), resSel),
            mirror,
            h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Self-timer'), timerSel),
            h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Burst'), burstSel),
            h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Format'), fmtSel),
          ),
        ),
      ),
      panel({ title: 'Photos', actions: [zipBtn] }, galleryEmpty, gallery),
    ),
  );
  sync();
};
export default mount;
