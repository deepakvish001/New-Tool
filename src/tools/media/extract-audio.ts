/**
 * Extract Audio from Video: decode the soundtrack, show it as a waveform, trim/fade/mono/normalize, export.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, row, grid2, button, busy, notice, dropzone, setChildren, formatBytes, baseName, input, checkbox, toast, progressBar } from '../../lib/ui';
import {
  BufferPlayer,
  VIDEO_ACCEPT,
  applyFades,
  channelsOf,
  decodeAudioFile,
  describeBuffer,
  fmtTime,
  fromDb,
  hasWebAudio,
  makeBuffer,
  mixDown,
  parseTime,
  releaseAudioOn,
  scaleChannels,
} from './_audio';
import { integratedLoudness, limit } from './_dsp';
import { Waveform } from './_wave';
import { exportPanel, unsupportedAudioNotice } from './_audio-ui';
import { captureAudioRealtime } from './_video';
import { ensureStyle } from './_style';

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  let file: File | null = null;
  let buf: AudioBuffer | null = null;
  let videoUrl = '';
  ctx.signal.addEventListener('abort', () => videoUrl && URL.revokeObjectURL(videoUrl));

  const video = h('video', { class: 'mx-video', controls: true, muted: true, playsInline: true, preload: 'metadata', style: 'max-height:320px' }) as HTMLVideoElement;
  video.muted = true;
  const player = new BufferPlayer(ctx.signal);
  const wave = new Waveform({
    height: 150,
    selectable: true,
    zoomable: true,
    dimOutside: true,
    signal: ctx.signal,
    onSelect: () => syncInputs(),
    onSeek: (t) => {
      player.seek(t);
      wave.setPlayhead(t);
      if (Math.abs(video.currentTime - t) > 0.05) video.currentTime = t;
    },
  });
  player.onTime = (t) => {
    wave.setPlayhead(t);
    timeEl.textContent = fmtTime(t);
    if (Math.abs(video.currentTime - t) > 0.3) video.currentTime = t;
  };
  player.onState = (p) => {
    setChildren(playBtn, h('span', null, p ? '❚❚ Pause' : '▶ Play selection'));
    if (p) {
      video.currentTime = player.currentTime;
      void video.play().catch(() => {});
    } else video.pause();
  };
  const timeEl = h('span', { class: 'mx-time' }, '0:00.00');
  const playBtn = button('▶ Play selection', {
    variant: 'primary',
    onClick: () => {
      if (!buf) return;
      if (player.playing) return player.pause();
      const s = wave.sel ?? { start: 0, end: buf.duration };
      const pos = player.currentTime;
      player.play(pos >= s.start && pos < s.end - 0.05 ? pos : s.start, s.end);
    },
  });

  const startIn = input({ mono: true, attrs: { 'aria-label': 'Start' } });
  const endIn = input({ mono: true, attrs: { 'aria-label': 'End' } });
  const lenEl = h('div', { class: 'tk-hint' });
  const commit = () => {
    if (!buf) return;
    const s = parseTime(startIn.value);
    const e = parseTime(endIn.value);
    if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) {
      toast('Enter times like 1:05.5 (end after start)', 'error');
      return syncInputs();
    }
    wave.setSelection(s, e);
    syncInputs();
  };
  for (const el of [startIn, endIn]) el.addEventListener('change', commit);
  function syncInputs() {
    if (!buf) return;
    const s = wave.sel ?? { start: 0, end: buf.duration };
    startIn.value = fmtTime(s.start, 3);
    endIn.value = fmtTime(s.end, 3);
    lenEl.textContent = `Length: ${fmtTime(s.end - s.start)} of ${fmtTime(buf.duration)}`;
  }
  const fin = h('input', { type: 'range', class: 'tk-range', min: 0, max: 10, step: 0.1, value: 0 });
  const fout = h('input', { type: 'range', class: 'tk-range', min: 0, max: 10, step: 0.1, value: 0 });
  const finV = h('span', { class: 'tk-val' }, '0.0 s');
  const foutV = h('span', { class: 'tk-val' }, '0.0 s');
  fin.addEventListener('input', () => (finV.textContent = `${Number(fin.value).toFixed(1)} s`));
  fout.addEventListener('input', () => (foutV.textContent = `${Number(fout.value).toFixed(1)} s`));
  const mono = checkbox('Convert to mono');
  const norm = checkbox('Normalize loudness (−14 LUFS)');

  function build(): AudioBuffer | null {
    if (!buf) return null;
    const s = wave.sel ?? { start: 0, end: buf.duration };
    const a = Math.floor(s.start * buf.sampleRate);
    const z = Math.min(buf.length, Math.ceil(s.end * buf.sampleRate));
    let ch: Float32Array[] = channelsOf(buf).map((c) => c.slice(a, z));
    if (mono.input.checked && ch.length > 1) ch = [mixDown(makeBuffer(ch, buf.sampleRate))];
    if (norm.input.checked) {
      const l = integratedLoudness(ch, buf.sampleRate);
      if (Number.isFinite(l)) {
        scaleChannels(ch, fromDb(-14 - l));
        limit(ch, buf.sampleRate, fromDb(-1));
      }
    }
    applyFades(ch, buf.sampleRate, Number(fin.value), Number(fout.value), 'scurve');
    return makeBuffer(ch, buf.sampleRate);
  }

  const exp = exportPanel({ getBuffer: build, getName: () => `${baseName(file?.name ?? 'video')}-audio`, key: 'extract', default: 'mp3', signal: ctx.signal });
  const titleEl = h('span', null, 'Video');
  const infoEl = h('div', { class: 'mx-sub', style: 'margin:-6px 0 10px' });
  const audioInfo = h('div', { class: 'mx-sub', style: 'margin:10px 0 8px' });
  const editor = panel(
    null,
    h('div', { class: 'tk-panel-title' }, titleEl),
    infoEl,
    video,
    audioInfo,
    wave.el,
    h('div', { class: 'tk-row between', style: 'margin-top:12px' }, row(playBtn, button('Select all', { size: 'sm', variant: 'ghost', icon: 'maximize', onClick: () => { if (buf) { wave.setSelection(0, buf.duration); syncInputs(); } } })), timeEl),
    h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Drag on the waveform to keep only part of the soundtrack.'),
  );
  const opts = panel(
    'Options',
    h(
      'div',
      { class: 'tk-col' },
      h('div', { class: 'tk-grid-2' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Start'), startIn), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'End'), endIn)),
      lenEl,
      h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Fade in', finV), fin),
      h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Fade out', foutV), fout),
      mono,
      norm,
    ),
  );
  const workspace = h('div', { class: 'tk-col', hidden: true }, editor, grid2(opts, exp.el));
  const status = h('div');
  const prog = progressBar();
  const drop = dropzone({ accept: VIDEO_ACCEPT, ctx, label: 'Drop a video here or click to choose', hint: 'MP4, WebM, MOV, MKV… · The audio is extracted on your device', onFiles: (f) => void load(f[0]) });

  function ready(f: File, b: AudioBuffer) {
    file = f;
    buf = b;
    player.setBuffer(b);
    wave.setBuffer(b);
    wave.setSelection(0, b.duration);
    syncInputs();
    titleEl.textContent = f.name;
    audioInfo.textContent = `Soundtrack: ${describeBuffer(b)}`;
    workspace.hidden = false;
    drop.classList.add('compact');
    setChildren(status);
  }
  async function load(f: File) {
    player.stop();
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    videoUrl = URL.createObjectURL(f);
    video.src = videoUrl;
    video.onloadedmetadata = () => {
      infoEl.textContent = `${video.videoWidth ? `${video.videoWidth}×${video.videoHeight} · ` : ''}${Number.isFinite(video.duration) ? fmtTime(video.duration) + ' · ' : ''}${formatBytes(f.size)}`;
    };
    infoEl.textContent = formatBytes(f.size);
    setChildren(status, notice('Extracting the soundtrack…', 'info'));
    try {
      ready(f, await decodeAudioFile(f, f.name));
    } catch (e: any) {
      const rt = button('Try real-time extraction', {
        icon: 'play',
        onClick: () =>
          busy(rt, async () => {
            prog.set(0);
            try {
              const b = await captureAudioRealtime(f, (x) => prog.set(x), ctx.signal);
              if (b.duration < 0.05) throw new Error('No sound was captured. The video may not have an audio track.');
              ready(f, b);
            } catch (err: any) {
              setChildren(status, notice(err?.message ?? String(err), 'error'));
            }
          }, 'Capturing… (plays silently in real time)'),
      });
      setChildren(
        status,
        notice(
          h('div', { class: 'tk-col', style: 'gap:8px' }, h('div', null, e?.message ?? String(e)), h('div', null, 'If the video plays in your browser, real-time extraction can still capture its sound (takes as long as the video).'), row(rt), prog),
          'warn',
        ),
      );
    }
  }
  root.append(stack(drop, status, workspace));
};
export default mount;
