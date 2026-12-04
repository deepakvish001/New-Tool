/**
 * Waveform Viewer: zoomable interactive waveform + styled PNG/SVG export.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, notice, dropzone, setChildren, formatBytes, baseName, downloadBlob, canvasToBlob, previewBox, debounce } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { AUDIO_ACCEPT, BufferPlayer, decodeAudioFile, describeBuffer, fmtTime, hasWebAudio, releaseAudioOn } from './_audio';
import { Waveform } from './_wave';
import { playButton, unsupportedAudioNotice } from './_audio-ui';
import { ensureStyle } from './_style';

interface Peaks {
  hi: Float32Array;
  lo: Float32Array;
  rms: Float32Array;
}
function columnPeaks(buf: AudioBuffer, cols: number, channel: string, t0: number, t1: number): Peaks {
  const chans = channel === 'left' ? [buf.getChannelData(0)] : channel === 'right' ? [buf.getChannelData(Math.min(1, buf.numberOfChannels - 1))] : Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i));
  const s0 = Math.floor(t0 * buf.sampleRate);
  const s1 = Math.min(buf.length, Math.ceil(t1 * buf.sampleRate));
  const per = (s1 - s0) / cols;
  const hi = new Float32Array(cols);
  const lo = new Float32Array(cols);
  const rms = new Float32Array(cols);
  for (let x = 0; x < cols; x++) {
    const a = s0 + Math.floor(x * per);
    const z = Math.max(a + 1, s0 + Math.floor((x + 1) * per));
    let mx = 0,
      mn = 0,
      sq = 0,
      n = 0;
    const stride = Math.max(1, Math.floor((z - a) / 2000));
    for (const c of chans)
      for (let i = a; i < z && i < s1; i += stride) {
        const v = c[i];
        if (v > mx) mx = v;
        if (v < mn) mn = v;
        sq += v * v;
        n++;
      }
    hi[x] = mx;
    lo[x] = mn;
    rms[x] = n ? Math.sqrt(sq / n) : 0;
  }
  return { hi, lo, rms };
}

function render(buf: AudioBuffer, o: Record<string, any>, t0: number, t1: number): { canvas: HTMLCanvasElement; svg: string } {
  const W = Math.max(50, Math.min(8000, Math.round(o.width) || 1600));
  const H = Math.max(20, Math.min(4000, Math.round(o.height) || 300));
  const c = h('canvas', { width: W, height: H });
  const g = c.getContext('2d')!;
  const bg = o.transparent ? null : o.bg;
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
  }
  g.fillStyle = o.color;
  g.strokeStyle = o.color;
  const mid = H / 2;
  const svg: string[] = [];
  const pad = Math.round(H * 0.04);
  const amp = H / 2 - pad;
  if (o.style === 'bars') {
    const bw = Math.max(1, o.bar);
    const gap = Math.max(0, o.gap);
    const n = Math.max(1, Math.floor((W + gap) / (bw + gap)));
    const pk = columnPeaks(buf, n, o.channel, t0, t1);
    let norm = 1;
    if (o.normalize) norm = 1 / Math.max(1e-6, ...pk.hi, ...pk.lo.map((v) => -v));
    const r = o.rounded ? Math.min(bw / 2, 6) : 0;
    for (let i = 0; i < n; i++) {
      const v = Math.min(1, Math.max(pk.hi[i], -pk.lo[i]) * norm);
      const bh = Math.max(Math.max(1, bw * 0.6), v * amp * 2);
      const x = i * (bw + gap);
      const y = mid - bh / 2;
      g.beginPath();
      if (r && (g as any).roundRect) (g as any).roundRect(x, y, bw, bh, r);
      else g.rect(x, y, bw, bh);
      g.fill();
      svg.push(`<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${bh.toFixed(1)}"${r ? ` rx="${r}"` : ''}/>`);
    }
  } else {
    const pk = columnPeaks(buf, W, o.channel, t0, t1);
    let norm = 1;
    if (o.normalize) {
      let m = 1e-6;
      for (let i = 0; i < W; i++) m = Math.max(m, pk.hi[i], -pk.lo[i]);
      norm = 1 / m;
    }
    const top: string[] = [];
    const bottom: string[] = [];
    g.beginPath();
    for (let x = 0; x < W; x++) {
      const vh = o.style === 'mirror' ? Math.max(pk.hi[x], -pk.lo[x]) : pk.hi[x];
      const y = mid - Math.min(1, vh * norm) * amp;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
      top.push(`${x},${y.toFixed(1)}`);
    }
    for (let x = W - 1; x >= 0; x--) {
      const vl = o.style === 'mirror' ? -Math.max(pk.hi[x], -pk.lo[x]) : pk.lo[x];
      const y = mid - Math.max(-1, vl * norm) * amp;
      g.lineTo(x, y);
      bottom.push(`${x},${y.toFixed(1)}`);
    }
    g.closePath();
    g.fill();
    if (o.style === 'classic') {
      // inner RMS band in a lighter tone
      g.globalAlpha = 0.45;
      g.fillStyle = bg ? bg : '#ffffff';
      g.beginPath();
      for (let x = 0; x < W; x++) g.lineTo(x, mid - Math.min(1, pk.rms[x] * norm) * amp);
      for (let x = W - 1; x >= 0; x--) g.lineTo(x, mid + Math.min(1, pk.rms[x] * norm) * amp);
      g.closePath();
      g.fill();
      g.globalAlpha = 1;
    }
    svg.push(`<polygon points="${top.join(' ')} ${bottom.join(' ')}"/>`);
  }
  const svgText = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ''}<g fill="${o.color}">${svg.join('')}</g></svg>`;
  return { canvas: c, svg: svgText };
}

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  let file: File | null = null;
  let buf: AudioBuffer | null = null;
  const player = new BufferPlayer(ctx.signal);
  const wave = new Waveform({ height: 200, zoomable: true, signal: ctx.signal, onSeek: (t) => player.seek(t) });
  player.onTime = (t) => {
    wave.setPlayhead(t);
    timeEl.textContent = fmtTime(t);
  };
  const timeEl = h('span', { class: 'mx-time' }, '0:00.00');
  const splitBox = h('input', { type: 'checkbox' });
  splitBox.addEventListener('change', () => {
    wave.setSplit(splitBox.checked);
  });

  const opts = renderOptions(
    [
      { key: 'style', label: 'Style', type: 'segmented', default: 'bars', options: [{ value: 'bars', label: 'Bars' }, { value: 'mirror', label: 'Mirrored' }, { value: 'classic', label: 'Classic' }] },
      { key: 'width', label: 'Width (px)', type: 'number', default: 1600, min: 50, max: 8000, width: 'sm' },
      { key: 'height', label: 'Height (px)', type: 'number', default: 320, min: 20, max: 4000, width: 'sm' },
      { key: 'bar', label: 'Bar width', type: 'range', min: 1, max: 30, default: 6, unit: ' px', showIf: (v) => v.style === 'bars' },
      { key: 'gap', label: 'Bar gap', type: 'range', min: 0, max: 20, default: 3, unit: ' px', showIf: (v) => v.style === 'bars' },
      { key: 'rounded', label: 'Rounded bars', type: 'checkbox', default: true, showIf: (v) => v.style === 'bars' },
      { key: 'color', label: 'Wave color', type: 'color', default: '#6d5efc' },
      { key: 'bg', label: 'Background', type: 'color', default: '#ffffff', showIf: (v) => !v.transparent },
      { key: 'transparent', label: 'Transparent background', type: 'checkbox', default: false },
      { key: 'channel', label: 'Channel', type: 'select', default: 'mix', options: [{ value: 'mix', label: 'All channels' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
      { key: 'range', label: 'Range', type: 'select', default: 'all', options: [{ value: 'all', label: 'Whole file' }, { value: 'view', label: 'Current zoomed view' }] },
      { key: 'normalize', label: 'Fill the height (normalize)', type: 'checkbox', default: true },
    ],
    debounce(() => update(), 120),
  );
  const preview = previewBox();
  const out = { canvas: null as HTMLCanvasElement | null, svg: '' };
  function range(): [number, number] {
    if (!buf) return [0, 0];
    return opts.values.range === 'view' ? [wave.viewStart, wave.viewEnd] : [0, buf.duration];
  }
  function update() {
    if (!buf) return;
    const [a, b] = range();
    const r = render(buf, opts.values, a, b);
    out.canvas = r.canvas;
    out.svg = r.svg;
    r.canvas.style.maxWidth = '100%';
    setChildren(preview, r.canvas);
  }
  const name = () => `${baseName(file?.name ?? 'audio')}-waveform`;
  const dlPng = button('PNG', { variant: 'primary', icon: 'download', onClick: async () => out.canvas && downloadBlob(await canvasToBlob(out.canvas), name() + '.png') });
  const dlSvg = button('SVG', { icon: 'download', onClick: () => out.svg && downloadBlob(new Blob([out.svg], { type: 'image/svg+xml' }), name() + '.svg') });

  const titleEl = h('span', null, 'Audio');
  const infoEl = h('div', { class: 'mx-sub', style: 'margin:-6px 0 10px' });
  const viewer = panel(
    null,
    h('div', { class: 'tk-panel-title' }, titleEl),
    infoEl,
    wave.el,
    h('div', { class: 'tk-row between', style: 'margin-top:10px' }, row(playButton(player, { label: 'Play', size: 'md' }), h('label', { class: 'tk-check' }, splitBox, h('span', null, 'Show channels separately'))), timeEl),
    h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Ctrl + scroll (or the buttons) to zoom, Shift + scroll to move. Click to set the playhead.'),
  );
  const exportPanel = panel({ title: 'Export image', actions: [dlPng, dlSvg] }, opts.el, h('div', { style: 'margin-top:14px' }, preview));
  const workspace = h('div', { class: 'tk-col', hidden: true }, viewer, exportPanel);
  const status = h('div');
  const drop = dropzone({ accept: AUDIO_ACCEPT, ctx, label: 'Drop an audio file here or click to choose', hint: 'MP3, WAV, M4A, OGG, FLAC… · Stays on your device', onFiles: (f) => void load(f[0]) });
  async function load(f: File) {
    setChildren(status, notice('Decoding audio…', 'info'));
    player.stop();
    try {
      const b = await decodeAudioFile(f, f.name);
      file = f;
      buf = b;
      player.setBuffer(b);
      wave.setBuffer(b);
      titleEl.textContent = f.name;
      infoEl.textContent = `${describeBuffer(b)} · ${formatBytes(f.size)}`;
      workspace.hidden = false;
      drop.classList.add('compact');
      setChildren(status);
      update();
    } catch (e: any) {
      setChildren(status, notice(e?.message ?? String(e), 'error'));
    }
  }
  // keep "current view" exports in sync with zooming
  wave.wrap.addEventListener('wheel', debounce(() => opts.values.range === 'view' && update(), 200));
  wave.el.addEventListener('click', debounce(() => opts.values.range === 'view' && update(), 200));
  root.append(stack(drop, status, workspace));
};
export default mount;
