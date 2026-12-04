/**
 * Trim Video: thumbnail timeline with draggable range, looped preview, precise times,
 * real-time re-encode or optional lossless ffmpeg stream copy.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, row, grid2, button, notice, dropzone, setChildren, formatBytes, baseName, input, checkbox, segmented, toast, icon } from '../../lib/ui';
import { VIDEO_ACCEPT, fmtTime, parseTime } from './_audio';
import { canReencode, disposeVideo, loadVideo, reencodeVideo } from './_video';
import { RangeTimeline, outputControls, encodeRunner, resultCard, REALTIME_NOTE } from './_video-ui';
import { ffmpegNotice, runFfmpeg } from './_ffmpeg';
import { ensureStyle } from './_style';

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  let file: File | null = null;
  let meta: HTMLVideoElement | null = null;
  let url = '';
  ctx.signal.addEventListener('abort', () => {
    if (url) URL.revokeObjectURL(url);
    disposeVideo(meta);
  });
  const video = h('video', { playsInline: true, preload: 'auto', style: 'max-width:100%;max-height:56vh;display:block;cursor:pointer' }) as HTMLVideoElement;
  const stage = h('div', { class: 'mx-stage' }, video);
  let looping = false;
  let raf = 0;
  const timeEl = h('span', { class: 'mx-time' }, '0:00.00');
  const durEl = h('span', { class: 'mx-sub' });
  const tl = new RangeTimeline({
    height: 68,
    minLen: 0.1,
    onSeek: (t) => {
      video.currentTime = t;
      tl.setPlayhead(t);
      timeEl.textContent = fmtTime(t);
    },
    onChange: () => syncInputs(),
  });
  const tick = () => {
    const t = video.currentTime;
    if (looping && !video.paused && t >= tl.end - 0.03) video.currentTime = tl.start;
    else if (!looping && !video.paused && playingSel && t >= tl.end - 0.03) {
      video.pause();
      playingSel = false;
    }
    tl.setPlayhead(t);
    timeEl.textContent = fmtTime(t);
    raf = requestAnimationFrame(tick);
  };
  let playingSel = false;
  video.addEventListener('play', () => {
    cancelAnimationFrame(raf);
    tick();
    syncBtns();
  });
  video.addEventListener('pause', () => {
    cancelAnimationFrame(raf);
    tl.setPlayhead(video.currentTime);
    syncBtns();
  });
  video.addEventListener('click', () => (video.paused ? void video.play() : video.pause()));
  ctx.signal.addEventListener('abort', () => cancelAnimationFrame(raf));
  const selBtn = button('Play selection', { variant: 'primary', icon: 'play', onClick: () => playSelection() });
  const playBtn = button('Play', { icon: 'play', onClick: () => (video.paused ? void video.play() : video.pause()) });
  const loop = checkbox('Loop selection', { checked: true, onChange: (v) => (looping = v && playingSel) });
  function playSelection() {
    if (!video.paused && playingSel) return video.pause();
    playingSel = true;
    looping = loop.input.checked;
    if (video.currentTime < tl.start || video.currentTime >= tl.end - 0.05) video.currentTime = tl.start;
    void video.play();
  }
  function syncBtns() {
    const p = !video.paused;
    setChildren(selBtn, icon(p && playingSel ? 'pause' : 'play'), h('span', null, p && playingSel ? 'Pause' : 'Play selection'));
    setChildren(playBtn, icon(p && !playingSel ? 'pause' : 'play'), h('span', null, p && !playingSel ? 'Pause' : 'Play'));
    if (!p) playingSel = false;
  }
  playBtn.addEventListener('click', () => (playingSel = false), true);
  const markStart = button('Start here', { size: 'sm', variant: 'ghost', icon: 'arrow-right', onClick: () => { tl.setRange(Math.min(video.currentTime, tl.end - 0.1), tl.end); syncInputs(); } });
  const markEnd = button('End here', { size: 'sm', variant: 'ghost', icon: 'arrow-left', onClick: () => { tl.setRange(tl.start, Math.max(video.currentTime, tl.start + 0.1)); syncInputs(); } });

  const startIn = input({ mono: true, attrs: { 'aria-label': 'Start time' } });
  const endIn = input({ mono: true, attrs: { 'aria-label': 'End time' } });
  const lenEl = h('div', { class: 'tk-big-result', style: 'font-size:1.5rem' }, '—');
  const commit = () => {
    const s = parseTime(startIn.value);
    const e = parseTime(endIn.value);
    if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) {
      toast('Enter times like 1:05.5 (end after start)', 'error');
      return syncInputs();
    }
    tl.setRange(s, e);
    syncInputs();
    video.currentTime = tl.start;
  };
  for (const el of [startIn, endIn]) {
    el.addEventListener('change', commit);
    el.addEventListener('keydown', (e) => e.key === 'Enter' && commit());
  }
  function syncInputs() {
    startIn.value = fmtTime(tl.start, 2);
    endIn.value = fmtTime(tl.end, 2);
    lenEl.textContent = fmtTime(tl.end - tl.start, 2);
  }

  const out = outputControls();
  const audio = checkbox('Keep sound', { checked: true });
  const mode = segmented(
    [
      { value: 'reencode', label: 'Precise (re-encode)' },
      { value: 'copy', label: 'Fast, lossless (ffmpeg)' },
    ],
    { value: canReencode() ? 'reencode' : 'copy', onChange: () => syncMode() },
  );
  const modeHint = h('div', { class: 'tk-hint' });
  const ffHint = ffmpegNotice();
  function syncMode() {
    const copy = mode.value === 'copy';
    out.el.hidden = copy;
    ffHint.hidden = !copy;
    modeHint.textContent = copy
      ? 'Cuts without re-encoding, so it is quick even for long videos and keeps the original quality and format. The start snaps to the nearest keyframe, so it may begin up to a few seconds early.'
      : REALTIME_NOTE;
  }
  syncMode();
  const runner = encodeRunner(ctx.signal);
  const resultHost = h('div');
  const errHost = h('div');
  const runBtn = button('Trim video', { variant: 'primary', size: 'lg', icon: 'scissors', onClick: () => void go() });

  async function go() {
    if (!file || !meta) return;
    video.pause();
    setChildren(errHost);
    setChildren(resultHost);
    const s = tl.start;
    const e = tl.end;
    runBtn.disabled = true;
    try {
      if (mode.value === 'copy') {
        const ext = (file.name.split('.').pop() || 'mp4').toLowerCase();
        const status = h('div');
        setChildren(resultHost, status);
        const args = ['-ss', s.toFixed(3), '-i', 'input.' + ext, '-t', (e - s).toFixed(3), '-c', 'copy', '-avoid_negative_ts', 'make_zero'];
        if (!audio.input.checked) args.push('-an');
        args.push('out.' + ext);
        const blob = await runFfmpeg({ button: runBtn, status, signal: ctx.signal, input: { name: 'input.' + ext, data: file }, args, output: 'out.' + ext, mime: file.type || 'video/mp4' });
        if (blob) setChildren(resultHost, resultCard(blob, `${baseName(file.name)}-trimmed.${ext}`, file.size, ctx.signal));
        return;
      }
      if (!canReencode()) throw new Error('Your browser cannot re-encode video. Use the fast ffmpeg mode instead.');
      const f = out.format();
      if (!f) throw new Error('Your browser cannot record video in any supported format.');
      const W = meta.videoWidth;
      const H = meta.videoHeight;
      const keep = audio.input.checked;
      const blob = await runner.run(({ signal, progress }) =>
        reencodeVideo({
          file: file!,
          start: s,
          end: e,
          width: W,
          height: H,
          audio: keep,
          mime: keep ? f.mime : f.mime.replace(/,\s*(opus|mp4a[^"]*)/, ''),
          videoBitsPerSecond: out.bitrate(W, H, 30, (file!.size * 8) / meta!.duration),
          signal,
          previewHost: runner.previewHost,
          onProgress: (x) => progress(x, `Trimming… ${Math.round(x * 100)}% · ${fmtTime((e - s) * (1 - x), 0)} left`),
        }),
      );
      if (blob) setChildren(resultHost, resultCard(blob, `${baseName(file.name)}-trimmed.${f.ext}`, file.size, ctx.signal));
    } catch (err: any) {
      setChildren(errHost, notice(err?.message ?? String(err), 'error'));
    } finally {
      runBtn.disabled = false;
    }
  }

  const titleEl = h('span', null, 'Video');
  const infoEl = h('div', { class: 'mx-sub', style: 'margin:-6px 0 10px' });
  const editor = panel(
    null,
    h('div', { class: 'tk-panel-title' }, titleEl),
    infoEl,
    stage,
    h('div', { style: 'margin-top:12px' }, tl.el),
    h('div', { class: 'tk-row between', style: 'margin-top:12px' }, h('div', { class: 'mx-transport' }, selBtn, playBtn, loop), h('div', null, timeEl, durEl)),
    h('div', { class: 'tk-row', style: 'margin-top:6px' }, markStart, markEnd),
    h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Drag the purple handles to set the start and end. Click the timeline to jump; arrow keys move a focused handle (Shift = 1 s).'),
  );
  const selPanel = panel('Selection', h('div', { class: 'tk-col' }, h('div', { class: 'tk-grid-2' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Start'), startIn), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'End'), endIn)), h('div', null, h('div', { class: 'tk-label' }, 'Clip length'), lenEl), audio));
  const outPanel = panel('Output', h('div', { class: 'tk-col' }, mode, modeHint, ffHint, out.el, h('div', { class: 'tk-row' }, runBtn), runner.el, errHost));
  const workspace = h('div', { class: 'tk-col', hidden: true }, editor, grid2(selPanel, outPanel), resultHost);
  const status = h('div');
  const drop = dropzone({ accept: VIDEO_ACCEPT, ctx, label: 'Drop a video here or click to choose', hint: 'MP4, WebM, MOV, MKV… · Trimmed on your device, never uploaded', onFiles: (f) => void load(f[0]) });
  async function load(f: File) {
    setChildren(status, notice('Opening video…', 'info'));
    setChildren(resultHost);
    try {
      const m = await loadVideo(f);
      disposeVideo(meta);
      meta = m;
      file = f;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(f);
      video.src = url;
      titleEl.textContent = f.name;
      infoEl.textContent = `${m.videoWidth}×${m.videoHeight} · ${fmtTime(m.duration)} · ${formatBytes(f.size)}`;
      durEl.textContent = ' / ' + fmtTime(m.duration);
      tl.setDuration(m.duration);
      tl.setRange(0, m.duration);
      tl.setPlayhead(0);
      syncInputs();
      workspace.hidden = false;
      drop.classList.add('compact');
      setChildren(status);
      void tl.thumbnails(f, ctx.signal);
    } catch (e: any) {
      setChildren(status, notice(e?.message ?? String(e), 'error'));
    }
  }
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (!file || workspace.hidden || (t && /INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName))) return;
    if (e.code === 'Space') {
      e.preventDefault();
      playSelection();
    } else if (e.key === 'i' || e.key === 'I') markStart.click();
    else if (e.key === 'o' || e.key === 'O') markEnd.click();
  };
  document.addEventListener('keydown', onKey);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', onKey));
  root.append(stack(drop, status, workspace));
  void row;
};
export default mount;
