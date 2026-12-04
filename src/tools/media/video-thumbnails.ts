/**
 * Video Thumbnail Sheet (contact sheet): grid of frames with timestamps and a file-info header.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, button, busy, notice, dropzone, setChildren, formatBytes, baseName, progressBar, downloadBlob, canvasToBlob } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { VIDEO_ACCEPT, fmtTime } from './_audio';
import { disposeVideo, loadVideo, seekTo } from './_video';
import { ensureStyle } from './_style';

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  let file: File | null = null;
  let meta: HTMLVideoElement | null = null;
  let sheet: HTMLCanvasElement | null = null;
  ctx.signal.addEventListener('abort', () => disposeVideo(meta));
  const opts = renderOptions(
    [
      { key: 'cols', label: 'Columns', type: 'range', min: 1, max: 10, default: 4 },
      { key: 'rows', label: 'Rows', type: 'range', min: 1, max: 20, default: 4 },
      { key: 'tw', label: 'Thumbnail width', type: 'range', min: 120, max: 640, step: 20, default: 320, unit: ' px' },
      { key: 'gap', label: 'Spacing', type: 'range', min: 0, max: 40, default: 8, unit: ' px' },
      { key: 'bg', label: 'Background', type: 'color', default: '#111111' },
      { key: 'stamps', label: 'Show timestamps', type: 'checkbox', default: true },
      { key: 'header', label: 'Show file info header', type: 'checkbox', default: true },
      { key: 'title', label: 'Title (optional)', type: 'text', default: '', placeholder: 'Defaults to the file name', showIf: (v) => v.header },
      { key: 'format', label: 'Image format', type: 'segmented', default: 'jpeg', options: [{ value: 'jpeg', label: 'JPG' }, { value: 'png', label: 'PNG' }] },
    ],
    () => (preview.dataset.stale = '1'),
    { stack: true },
  );
  const preview = h('div', { class: 'tk-preview plain', style: 'min-height:200px' }, h('div', { class: 'tk-hint' }, 'Click "Create sheet" to build the contact sheet.'));
  const prog = progressBar();
  const progWrap = h('div', { hidden: true }, prog);
  const err = h('div');
  const isLight = (hex: string) => {
    const n = parseInt(hex.replace('#', ''), 16);
    return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 150;
  };
  async function build() {
    if (!file || !meta) return;
    setChildren(err);
    const o = opts.values;
    const cols = o.cols;
    const rows = o.rows;
    const n = cols * rows;
    const tw = o.tw;
    const th = Math.round((tw * meta.videoHeight) / meta.videoWidth);
    const gap = o.gap;
    const headerH = o.header ? 86 : 0;
    const W = cols * tw + (cols + 1) * gap;
    const H = headerH + rows * th + (rows + 1) * gap;
    const c = h('canvas', { width: W, height: H });
    const g = c.getContext('2d')!;
    g.fillStyle = o.bg;
    g.fillRect(0, 0, W, H);
    const fg = isLight(o.bg) ? '#111' : '#f3f3f3';
    const sub = isLight(o.bg) ? '#555' : '#aaa';
    if (o.header) {
      g.fillStyle = fg;
      g.font = '700 22px system-ui, sans-serif';
      g.textBaseline = 'top';
      g.fillText(String(o.title || file.name).slice(0, 120), gap + 6, 16, W - 2 * gap);
      g.fillStyle = sub;
      g.font = '15px system-ui, sans-serif';
      g.fillText(`Size: ${formatBytes(file.size)}   ·   Resolution: ${meta.videoWidth}×${meta.videoHeight}   ·   Duration: ${fmtTime(meta.duration, 0)}   ·   ${n} frames`, gap + 6, 50, W - 2 * gap);
    }
    let src: HTMLVideoElement | null = null;
    progWrap.hidden = false;
    try {
      src = await loadVideo(file);
      for (let i = 0; i < n; i++) {
        if (ctx.signal.aborted) return;
        const t = ((i + 0.5) / n) * src.duration;
        await seekTo(src, t);
        const x = gap + (i % cols) * (tw + gap);
        const y = headerH + gap + Math.floor(i / cols) * (th + gap);
        g.drawImage(src, x, y, tw, th);
        if (o.stamps) {
          const label = fmtTime(t, 0);
          g.font = `600 ${Math.max(11, Math.round(tw / 22))}px ui-monospace, Menlo, monospace`;
          const m = g.measureText(label);
          const pad = 4;
          const bh = Math.max(16, Math.round(tw / 16));
          g.fillStyle = 'rgba(0,0,0,.65)';
          g.fillRect(x + tw - m.width - pad * 3, y + th - bh - pad, m.width + pad * 2, bh);
          g.fillStyle = '#fff';
          g.textBaseline = 'middle';
          g.fillText(label, x + tw - m.width - pad * 2, y + th - bh / 2 - pad);
        }
        prog.set((i + 1) / n);
      }
      sheet = c;
      c.style.maxWidth = '100%';
      setChildren(preview, c);
      preview.dataset.stale = '';
    } catch (e: any) {
      setChildren(err, notice(e?.message ?? String(e), 'error'));
    } finally {
      disposeVideo(src);
      progWrap.hidden = true;
    }
  }
  const buildBtn = button('Create sheet', { variant: 'primary', size: 'lg', icon: 'grid-3x3', onClick: () => busy(buildBtn, build, 'Capturing…') });
  const dlBtn = button('Download', {
    icon: 'download',
    onClick: () =>
      busy(dlBtn, async () => {
        if (!sheet || preview.dataset.stale) await build();
        if (!sheet || !file) return;
        const jpg = opts.values.format === 'jpeg';
        downloadBlob(await canvasToBlob(sheet, jpg ? 'image/jpeg' : 'image/png', 0.9), `${baseName(file.name)}-thumbnails.${jpg ? 'jpg' : 'png'}`);
      }),
  });
  const workspace = h('div', { class: 'tk-side', hidden: true }, panel('Layout', opts.el, h('div', { class: 'tk-row', style: 'margin-top:14px' }, buildBtn, dlBtn), h('div', { style: 'margin-top:10px' }, progWrap), err), panel('Contact sheet', preview));
  const status = h('div');
  const drop = dropzone({ accept: VIDEO_ACCEPT, ctx, label: 'Drop a video here or click to choose', hint: 'MP4, WebM, MOV… · Processed on your device', onFiles: (f) => void load(f[0]) });
  async function load(f: File) {
    setChildren(status, notice('Opening video…', 'info'));
    try {
      const m = await loadVideo(f);
      disposeVideo(meta);
      meta = m;
      file = f;
      sheet = null;
      workspace.hidden = false;
      drop.classList.add('compact');
      setChildren(status);
      await busy(buildBtn, build, 'Capturing…');
    } catch (e: any) {
      setChildren(status, notice(e?.message ?? String(e), 'error'));
    }
  }
  root.append(stack(drop, status, workspace));
};
export default mount;
