/**
 * Video Frame Extractor: current frame, every N seconds, N evenly spaced frames, or N per second;
 * PNG/JPG/WebP, scaling, gallery + ZIP.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, busy, notice, dropzone, setChildren, formatBytes, baseName, progressBar, downloadBlob, downloadZip, canvasToBlob, input, toast } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { VIDEO_ACCEPT, fmtTime, parseTime } from './_audio';
import { disposeVideo, loadVideo, seekTo } from './_video';
import { ensureStyle } from './_style';

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  let file: File | null = null;
  let meta: HTMLVideoElement | null = null;
  let url = '';
  const frames: { name: string; blob: Blob; url: string }[] = [];
  ctx.signal.addEventListener('abort', () => {
    if (url) URL.revokeObjectURL(url);
    disposeVideo(meta);
    frames.forEach((f) => URL.revokeObjectURL(f.url));
  });
  const opts = renderOptions(
    [
      { key: 'mode', label: 'Extract', type: 'select', default: 'count', options: [{ value: 'current', label: 'Only the current frame' }, { value: 'interval', label: 'One frame every N seconds' }, { value: 'count', label: 'A number of evenly spaced frames' }, { value: 'fps', label: 'N frames per second' }] },
      { key: 'interval', label: 'Every (seconds)', type: 'number', default: 1, min: 0.04, max: 3600, showIf: (v) => v.mode === 'interval' },
      { key: 'count', label: 'Number of frames', type: 'number', default: 12, min: 1, max: 500, showIf: (v) => v.mode === 'count' },
      { key: 'fps', label: 'Frames per second', type: 'number', default: 5, min: 1, max: 60, showIf: (v) => v.mode === 'fps' },
      { key: 'format', label: 'Image format', type: 'segmented', default: 'jpeg', options: [{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPG' }, { value: 'webp', label: 'WebP' }] },
      { key: 'quality', label: 'Quality', type: 'range', min: 50, max: 100, default: 92, unit: '%', showIf: (v) => v.format !== 'png' },
      { key: 'scale', label: 'Size', type: 'select', default: '1', options: [{ value: '1', label: 'Original size' }, { value: '0.75', label: '75%' }, { value: '0.5', label: '50%' }, { value: '0.25', label: '25%' }] },
    ],
    () => updateCount(),
    { stack: true },
  );
  const startIn = input({ mono: true, attrs: { 'aria-label': 'From' } });
  const endIn = input({ mono: true, attrs: { 'aria-label': 'To' } });
  const range = h('div', { class: 'tk-grid-2' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'From'), startIn), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'To'), endIn));
  startIn.addEventListener('change', () => updateCount());
  endIn.addEventListener('change', () => updateCount());
  const countEl = h('div', { class: 'tk-hint' });
  function bounds(): [number, number] {
    const d = meta?.duration ?? 0;
    let s = parseTime(startIn.value);
    let e = parseTime(endIn.value);
    if (!Number.isFinite(s)) s = 0;
    if (!Number.isFinite(e)) e = d;
    s = Math.max(0, Math.min(d, s));
    e = Math.max(s, Math.min(d, e));
    return [s, e];
  }
  function times(): number[] {
    const o = opts.values;
    const [s, e] = bounds();
    const span = e - s;
    if (o.mode === 'current') return [video.currentTime];
    if (o.mode === 'count') {
      const n = Math.max(1, Math.min(500, Math.round(o.count) || 1));
      return Array.from({ length: n }, (_, i) => s + ((i + 0.5) / n) * span);
    }
    const step = o.mode === 'interval' ? Math.max(0.04, Number(o.interval) || 1) : 1 / Math.max(1, Math.min(60, Number(o.fps) || 1));
    const out: number[] = [];
    for (let t = s; t < e - 1e-6 && out.length < 1000; t += step) out.push(t);
    return out.length ? out : [s];
  }
  function updateCount() {
    range.hidden = opts.values.mode === 'current';
    if (!meta) return;
    const n = times().length;
    countEl.textContent = opts.values.mode === 'current' ? `Frame at ${fmtTime(video.currentTime, 3)} (pause the video where you want it)` : `${n} frame${n === 1 ? '' : 's'}${n >= 1000 ? ' (limit reached)' : ''}`;
  }
  const video = h('video', { controls: true, playsInline: true, muted: true, preload: 'auto', style: 'max-width:100%;max-height:50vh;display:block' }) as HTMLVideoElement;
  video.addEventListener('timeupdate', () => opts.values.mode === 'current' && updateCount());
  const gallery = h('div', { class: 'mx-grid-frames' });
  const prog = progressBar();
  const progWrap = h('div', { hidden: true }, prog);
  const zipBtn = button('Download all (ZIP)', { variant: 'primary', icon: 'file-archive', onClick: () => busy(zipBtn, () => downloadZip(frames.map((f) => ({ name: f.name, data: f.blob })), `${baseName(file?.name ?? 'video')}-frames.zip`)) });
  const clearBtn = button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { frames.forEach((f) => URL.revokeObjectURL(f.url)); frames.length = 0; setChildren(gallery); syncGallery(); } });
  const galleryPanel = panel({ title: 'Frames', actions: [clearBtn] }, gallery, h('div', { style: 'margin-top:12px' }, row(zipBtn)));
  const syncGallery = () => {
    galleryPanel.hidden = !frames.length;
    zipBtn.hidden = frames.length < 2;
  };
  syncGallery();
  const err = h('div');
  const runBtn = button('Extract frames', {
    variant: 'primary',
    size: 'lg',
    icon: 'image',
    onClick: () =>
      busy(runBtn, async () => {
        if (!file || !meta) return;
        setChildren(err);
        video.pause();
        const list = times();
        const o = opts.values;
        const mime = `image/${o.format}`;
        const ext = o.format === 'jpeg' ? 'jpg' : o.format;
        const scale = Number(o.scale);
        const w = Math.max(1, Math.round(meta.videoWidth * scale));
        const hh = Math.max(1, Math.round(meta.videoHeight * scale));
        let src: HTMLVideoElement | null = null;
        progWrap.hidden = false;
        try {
          src = await loadVideo(file);
          const c = h('canvas', { width: w, height: hh });
          const g = c.getContext('2d')!;
          for (let i = 0; i < list.length; i++) {
            if (ctx.signal.aborted) return;
            await seekTo(src, list[i]);
            if (o.format === 'jpeg') {
              g.fillStyle = '#000';
              g.fillRect(0, 0, w, hh);
            }
            g.drawImage(src, 0, 0, w, hh);
            let blob = await canvasToBlob(c, mime, o.quality / 100);
            if (blob.type !== mime) blob = await canvasToBlob(c, 'image/png');
            const realExt = blob.type === 'image/png' ? 'png' : ext;
            const name = `${baseName(file.name)}-${fmtTime(list[i], 3).replace(/[:.]/g, '-')}.${realExt}`;
            addFrame(name, blob, list[i]);
            prog.set((i + 1) / list.length);
          }
          if (o.format === 'webp' && frames.some((f) => f.name.endsWith('.png'))) toast('WebP is not supported by this browser; saved PNG instead', 'error', 4000);
        } catch (e: any) {
          setChildren(err, notice(e?.message ?? String(e), 'error'));
        } finally {
          disposeVideo(src);
          progWrap.hidden = true;
        }
      }, 'Extracting…'),
  });
  function addFrame(name: string, blob: Blob, t: number) {
    const u = URL.createObjectURL(blob);
    frames.push({ name, blob, url: u });
    gallery.append(
      h(
        'div',
        { class: 'mx-frame' },
        h('img', { src: u, alt: name, loading: 'lazy' }),
        h('div', null, h('span', null, fmtTime(t, 2)), h('span', null, formatBytes(blob.size), ' ', button('', { size: 'sm', variant: 'ghost', icon: 'download', title: 'Download', onClick: () => downloadBlob(blob, name) }))),
      ),
    );
    syncGallery();
  }
  const workspace = h(
    'div',
    { class: 'tk-col', hidden: true },
    h('div', { class: 'tk-side' }, panel('Settings', opts.el, h('div', { style: 'margin-top:12px' }, range), h('div', { style: 'margin-top:12px' }, countEl), h('div', { style: 'margin-top:12px' }, runBtn), h('div', { style: 'margin-top:10px' }, progWrap), err), panel(null, h('div', { class: 'mx-stage' }, video), h('div', { class: 'mx-sub', style: 'margin-top:8px' }))),
    galleryPanel,
  );
  const status = h('div');
  const drop = dropzone({ accept: VIDEO_ACCEPT, ctx, label: 'Drop a video here or click to choose', hint: 'MP4, WebM, MOV… · Frames are extracted on your device', onFiles: (f) => void load(f[0]) });
  async function load(f: File) {
    setChildren(status, notice('Opening video…', 'info'));
    try {
      const m = await loadVideo(f);
      disposeVideo(meta);
      meta = m;
      file = f;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(f);
      video.src = url;
      startIn.value = fmtTime(0, 2);
      endIn.value = fmtTime(m.duration, 2);
      (workspace.querySelector('.mx-stage + .mx-sub') as HTMLElement).textContent = `${f.name} · ${m.videoWidth}×${m.videoHeight} · ${fmtTime(m.duration)} · ${formatBytes(f.size)}`;
      workspace.hidden = false;
      drop.classList.add('compact');
      setChildren(status);
      updateCount();
    } catch (e: any) {
      setChildren(status, notice(e?.message ?? String(e), 'error'));
    }
  }
  root.append(stack(drop, status, workspace));
};
export default mount;
